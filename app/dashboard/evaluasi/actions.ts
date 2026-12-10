"use server";
import { actionErrorUrl, runAction } from "@/lib/action-error";
import { uuidPattern } from "@/lib/validation";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  calculateAspectAggregates,
  calculateOverallScore,
} from "@/lib/phase6-scoring";
import { buildEvaluationPlan } from "@/lib/evaluation-planning";
import { buildLowScoreRecommendations } from "@/lib/phase6-recommendations";
import {
  planAutofillUpdates,
  stripAutofillMarker,
  stripAutofillMarkers,
} from "@/lib/evaluation-autofill";
import { asRow, asRows, firstRelated, relatedRows } from "@/lib/relations";
import { requireModerator } from "@/lib/authorization";
import { validateDecisionRationale } from "@/lib/finalize-validation";
import { isAssessmentSummaryRow } from "@/lib/supabase-rows";
import type {
  AssessmentSummaryRow,
  ReportSnapshotData,
  RubricVersionJoined,
} from "@/lib/supabase-rows";
import {
  buildMaterialRecap,
  type MaterialRecapVersion,
} from "@/lib/material-recap";
import { buildCombinedEvaluation } from "@/lib/combined-evaluation";
import {
  buildFinalEvidenceSummary,
  cleanEvidenceSummaryText,
  type EvidenceSummarySource,
} from "@/lib/evidence-summary";

type ActionResult<T> = { ok: true; value: T } | { ok: false; message: string };

function failed(message: string): { ok: false; message: string } {
  return { ok: false, message };
}

function actionError(error: unknown): string {
  return error instanceof Error && error.message
    ? error.message
    : "Operasi gagal. Muat ulang halaman dan coba lagi.";
}

function isNextControlError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "digest" in error &&
    typeof (error as { digest?: unknown }).digest === "string" &&
    (error as { digest: string }).digest.startsWith("NEXT_")
  );
}

function evaluationErrorUrl(message: string, formData: FormData): string {
  return actionErrorUrl("/dashboard/evaluasi", message, formData, [
    "eventId",
    "participantId",
    "versionId",
  ] as const);
}

/**
 * Filter rekap indikator ke satu jenis penilaian (satu rubrik versi aktif
 * per kegiatan). Baris `cross_session` masuk hanya bila versi ini memuat
 * indikator tersebut; seluruh baris `session:<id>` cocok persis.
 */
function scopedSummaryRows(
  rows: AssessmentSummaryRow[],
  rubricVersionIds: string[],
  participantId: string,
): AssessmentSummaryRow[] {
  return rows.filter((row) => {
    if (row.participant_id !== participantId) return false;
    const sessionKey = row.assessment_scope_key.startsWith("session:")
      ? row.assessment_scope_key.slice("session:".length)
      : null;
    return rubricVersionIds.some(
      (id) =>
        sessionKey === id ||
        (row.assessment_scope_key === "cross_session" &&
          Array.isArray(row.source_rubric_version_ids) &&
          row.source_rubric_version_ids.includes(id)),
    );
  });
}

function asRowSnapshot(value: unknown): ReportSnapshotData | null {
  return asRow<ReportSnapshotData>(
    value,
    (item) => "schemaVersion" in item || "aspects" in item,
  );
}

type EvaluationTarget = {
  scope: "material" | "combined";
  versionId: string | null;
};

/** Aksi per satu materi atau untuk gabungan seluruh materi Pelatihan. */
function evaluationTarget(formData: FormData): EvaluationTarget {
  const scope =
    String(formData.get("evaluationScope") ?? "") === "combined"
      ? "combined"
      : "material";
  if (scope === "combined") return { scope, versionId: null };
  const versionId = String(formData.get("rubricVersionId") ?? "");
  if (!uuidPattern.test(versionId))
    throw new Error("Jenis penilaian belum dipilih.");
  return { scope, versionId };
}

async function activeTrainingVersionIds(
  supabase: Awaited<ReturnType<typeof createClient>>,
  eventId: string,
): Promise<string[]> {
  const { data } = await supabase
    .from("rubric_versions")
    .select("id")
    .eq("event_id", eventId)
    .eq("status", "active")
    .eq("stage", "training");
  return (data ?? [])
    .map((item) => String(item.id))
    .filter((id) => uuidPattern.test(id));
}

/**
 * Satu baris evaluasi disimpan sekali. Baris material memakai versi rubrik,
 * baris combined memakai evaluation_scope tanpa rubric_version_id.
 */
type EvaluationResult = {
  data: {
    id: string;
    status: string;
    strengths?: string | null;
    development_areas?: string | null;
    evidence_references?: unknown;
    discussion_notes?: string | null;
    collective_summary?: string | null;
    recommendation_summary?: string | null;
  } | null;
  error: { message: string } | null;
};

async function upsertEvaluation(
  supabase: Awaited<ReturnType<typeof createClient>>,
  fields: Record<string, unknown>,
  target: EvaluationTarget,
  select = "id,status",
): Promise<EvaluationResult> {
  let query = supabase
    .from("collective_evaluations")
    .select("id")
    .eq("event_id", String(fields.event_id))
    .eq("participant_id", String(fields.participant_id));
  query =
    target.scope === "combined"
      ? query.eq("evaluation_scope", "combined")
      : query
          .eq("evaluation_scope", "material")
          .eq("rubric_version_id", target.versionId ?? "");
  const { data: existing } = await query.maybeSingle();
  const result = existing
    ? await supabase
        .from("collective_evaluations")
        .update(fields)
        .eq("id", existing.id)
        .select(select)
        .single()
    : await supabase
        .from("collective_evaluations")
        .insert(fields)
        .select(select)
        .single();
  return result as unknown as EvaluationResult;
}

async function saveAssessmentModerationImpl(formData: FormData) {
  const eventId = String(formData.get("eventId") ?? "");
  const participantId = String(formData.get("participantId") ?? "");
  const rubricVersionId = String(formData.get("rubricVersionId") ?? "");
  const indicatorId = String(formData.get("indicatorId") ?? "");
  if (
    [eventId, participantId, rubricVersionId, indicatorId].some(
      (id) => !uuidPattern.test(id),
    )
  )
    throw new Error("Referensi moderasi tidak valid.");
  const { supabase, userId } = await requireModerator(eventId);
  const sourceVersionsRaw = String(
    formData.get("sourceRubricVersionIds") ?? "",
  );
  let sourceVersionIds: string[] = [rubricVersionId];
  if (sourceVersionsRaw) {
    try {
      const parsed = JSON.parse(sourceVersionsRaw);
      if (
        !Array.isArray(parsed) ||
        parsed.some((id) => typeof id !== "string" || !uuidPattern.test(id))
      )
        throw new Error();
      sourceVersionIds = [...new Set(parsed)];
    } catch {
      throw new Error("Referensi cakupan moderasi tidak valid.");
    }
  }
  if (!sourceVersionIds.includes(rubricVersionId))
    throw new Error(
      "Versi rubrik yang dimoderasi tidak termasuk dalam cakupan ini.",
    );
  const competencyIndicatorId = String(
    formData.get("competencyIndicatorId") ?? indicatorId,
  );
  if (!uuidPattern.test(competencyIndicatorId))
    throw new Error("Referensi indikator master tidak valid.");
  const [{ data: participant }, { data: versions }] = await Promise.all([
    supabase
      .from("participants")
      .select("id,event_id")
      .eq("id", participantId)
      .maybeSingle(),
    supabase
      .from("rubric_versions")
      .select(
        "id,event_id,status,rubric_aspects(rubric_indicator_aspects(rubric_indicators(id,competency_indicator_id)))",
      )
      .eq("event_id", eventId)
      .eq("status", "active")
      .in("id", sourceVersionIds),
  ]);
  if (
    participant?.event_id !== eventId ||
    versions?.length !== sourceVersionIds.length
  )
    throw new Error("Peserta atau versi rubrik tidak sesuai kegiatan.");
  const typedVersions = asRows<RubricVersionJoined>(
    versions,
    (row) => typeof row.id === "string" && "rubric_aspects" in row,
  );
  const localIndicators = typedVersions.flatMap((version) =>
    relatedRows(version.rubric_aspects).flatMap((aspect) =>
      relatedRows(aspect.rubric_indicator_aspects).flatMap((mapping) =>
        relatedRows(mapping.rubric_indicators)
          .filter(
            (indicator) =>
              (indicator.competency_indicator_id ?? indicator.id) ===
              competencyIndicatorId,
          )
          .map((indicator) => ({
            versionId: version.id,
            id: indicator.id,
          })),
      ),
    ),
  );
  if (
    !localIndicators.some(
      (indicator) =>
        indicator.versionId === rubricVersionId && indicator.id === indicatorId,
    )
  )
    throw new Error("Indikator tidak cocok dengan versi rubrik sumber.");
  const localIndicatorIds = [
    ...new Set(localIndicators.map((item) => item.id)),
  ];
  const { data: submissions } = await supabase
    .from("assessment_submissions")
    .select("id,status")
    .eq("participant_id", participantId)
    .in("rubric_version_id", sourceVersionIds)
    .in("status", ["submitted", "finalized"]);
  const submissionIds = (submissions ?? []).map((item) => item.id);
  const { data: ratingRows } = submissionIds.length
    ? await supabase
        .from("assessment_ratings")
        .select("score,response_status")
        .eq("participant_id", participantId)
        .in("submission_id", submissionIds)
        .in("indicator_id", localIndicatorIds)
    : { data: [] };
  const scores = (ratingRows ?? [])
    .filter(
      (rating) =>
        rating.response_status === "scored" && typeof rating.score === "number",
    )
    .map((rating) => rating.score!);
  const range = scores.length ? Math.max(...scores) - Math.min(...scores) : 0;
  if (range < 2)
    throw new Error(
      "Moderasi hanya dibuat untuk indikator dengan selisih skor minimal 2.",
    );
  const status = String(formData.get("status") ?? "needs_review");
  if (
    ![
      "needs_review",
      "clarification_requested",
      "discussion_scheduled",
      "reviewed",
      "resolved",
    ].includes(status)
  )
    throw new Error("Status moderasi tidak valid.");
  const discussionValue = String(formData.get("discussionScheduledFor") ?? "");
  const parsedDiscussionDate = discussionValue
    ? new Date(discussionValue)
    : null;
  if (parsedDiscussionDate && !Number.isFinite(parsedDiscussionDate.getTime()))
    throw new Error("Jadwal pembahasan tidak valid.");
  const discussionScheduledFor = parsedDiscussionDate
    ? parsedDiscussionDate.toISOString()
    : null;
  if (status === "discussion_scheduled" && !discussionScheduledFor)
    throw new Error("Tanggal dan waktu pembahasan wajib diisi.");
  const payload = {
    event_id: eventId,
    participant_id: participantId,
    rubric_version_id: rubricVersionId,
    indicator_id: indicatorId,
    status,
    score_range: range,
    moderator_id: userId,
    reason: String(formData.get("reason") ?? "")
      .trim()
      .slice(0, 3000),
    outcome: String(formData.get("outcome") ?? "")
      .trim()
      .slice(0, 5000),
    discussion_scheduled_for: discussionScheduledFor,
    decision: formData.get("decision")
      ? String(formData.get("decision"))
      : null,
    consensus_score: formData.get("consensusScore")
      ? Number(formData.get("consensusScore"))
      : null,
    additional_notes: String(formData.get("additionalNotes") ?? "")
      .trim()
      .slice(0, 5000),
  };
  if (
    payload.decision &&
    !["retain_average", "consensus"].includes(payload.decision)
  )
    throw new Error("Pilihan keputusan moderasi tidak valid.");
  if (
    payload.decision === "consensus" &&
    !(
      payload.consensus_score &&
      payload.consensus_score >= 1 &&
      payload.consensus_score <= 5
    )
  )
    throw new Error("Nilai konsensus 1–5 wajib diisi.");
  const { data: existing } = await supabase
    .from("assessment_moderations")
    .select("id")
    .eq("participant_id", participantId)
    .eq("rubric_version_id", rubricVersionId)
    .eq("indicator_id", indicatorId)
    .maybeSingle();
  const result = existing
    ? await supabase
        .from("assessment_moderations")
        .update(payload)
        .eq("id", existing.id)
    : await supabase.from("assessment_moderations").insert(payload);
  if (result.error)
    throw new Error(
      "Catatan moderasi gagal disimpan. Pastikan seluruh migrasi basis data sudah diterapkan.",
    );
  revalidatePath("/dashboard/evaluasi");
}

async function saveCollectiveEvaluationImpl(formData: FormData) {
  const eventId = String(formData.get("eventId") ?? "");
  const participantId = String(formData.get("participantId") ?? "");
  if (![eventId, participantId].every((id) => uuidPattern.test(id)))
    throw new Error("Peserta atau kegiatan tidak valid.");
  const target = evaluationTarget(formData);
  const { supabase, userId } = await requireModerator(eventId);
  const currentQuery = supabase
    .from("collective_evaluations")
    .select("id,status")
    .eq("event_id", eventId)
    .eq("participant_id", participantId);
  const [{ data: participant }, { data: current }] = await Promise.all([
    supabase
      .from("participants")
      .select("id,event_id")
      .eq("id", participantId)
      .maybeSingle(),
    target.scope === "combined"
      ? currentQuery.eq("evaluation_scope", "combined").maybeSingle()
      : currentQuery
          .eq("evaluation_scope", "material")
          .eq("rubric_version_id", target.versionId ?? "")
          .maybeSingle(),
  ]);
  if (participant?.event_id !== eventId)
    throw new Error("Peserta tidak ditemukan pada kegiatan ini.");
  if (current?.status === "finalized")
    throw new Error("Evaluasi telah difinalisasi dan dikunci.");
  const evidenceReferences = stripAutofillMarkers(
    String(formData.get("evidenceReferencesText") ?? "")
      .split(/\r?\n/)
      .map((value) => value.trim())
      .filter(Boolean)
      .slice(0, 30),
  );
  const fields = {
    event_id: eventId,
    participant_id: participantId,
    evaluation_scope: target.scope,
    rubric_version_id: target.versionId,
    updated_by: userId,
    strengths: stripAutofillMarker(
      String(formData.get("strengths") ?? "").trim(),
    ).slice(0, 5000),
    development_areas: stripAutofillMarker(
      String(formData.get("developmentAreas") ?? "").trim(),
    ).slice(0, 5000),
    discussion_notes: stripAutofillMarker(
      String(formData.get("discussionNotes") ?? "").trim(),
    ).slice(0, 10000),
    collective_summary: stripAutofillMarker(
      String(formData.get("collectiveSummary") ?? "").trim(),
    ).slice(0, 10000),
    recommendation_summary: stripAutofillMarker(
      String(formData.get("recommendationSummary") ?? "").trim(),
    ).slice(0, 5000),
    evidence_references: evidenceReferences,
  };
  const decision = String(formData.get("decision") ?? "").trim();
  const rationale = String(formData.get("decisionRationale") ?? "").trim();
  if (decision) {
    if (!["pass", "not_pass", "further_discussion"].includes(decision))
      throw new Error("Keputusan kelulusan tidak dikenali.");
    if (rationale.length < 10)
      throw new Error("Alasan keputusan minimal 10 karakter.");
    Object.assign(fields, {
      graduation_decision: decision,
      decision_rationale: rationale,
    });
  }
  const { error } = await upsertEvaluation(supabase, fields, target);
  if (error) throw new Error("Draf evaluasi kolektif gagal disimpan.");
  revalidatePath("/dashboard/evaluasi");
}

async function updateDevelopmentRecommendationImpl(formData: FormData) {
  const recommendationId = String(formData.get("recommendationId") ?? "");
  const recommendation = String(formData.get("recommendation") ?? "").trim();
  if (!uuidPattern.test(recommendationId))
    throw new Error("Rekomendasi tidak valid.");
  if (recommendation.length < 10)
    throw new Error("Teks rekomendasi terlalu singkat.");
  const supabase = await createClient();
  const { data: row } = await supabase
    .from("development_recommendations")
    .select("id,evaluation_id,status")
    .eq("id", recommendationId)
    .eq("is_active", true)
    .maybeSingle();
  if (!row || row.status !== "draft")
    throw new Error("Hanya draf rekomendasi aktif yang dapat disunting.");
  const { data: evaluation } = await supabase
    .from("collective_evaluations")
    .select("event_id,status")
    .eq("id", row.evaluation_id)
    .maybeSingle();
  if (!evaluation || evaluation.status !== "draft")
    throw new Error("Evaluasi sudah difinalisasi.");
  await requireModerator(evaluation.event_id);
  const { error } = await supabase
    .from("development_recommendations")
    .update({ recommendation })
    .eq("id", recommendationId)
    .eq("status", "draft");
  if (error) throw new Error("Rekomendasi gagal diperbarui.");
  revalidatePath("/dashboard/evaluasi");
}

async function generateAutomaticRecommendationsImpl(formData: FormData) {
  const eventId = String(formData.get("eventId") ?? "");
  const participantId = String(formData.get("participantId") ?? "");
  if (!uuidPattern.test(eventId) || !uuidPattern.test(participantId))
    throw new Error("Kegiatan atau peserta tidak valid.");
  const target = evaluationTarget(formData);
  const { supabase, userId } = await requireModerator(eventId);
  const versionIds =
    target.scope === "combined"
      ? await activeTrainingVersionIds(supabase, eventId)
      : [target.versionId ?? ""];
  const [
    { data: participant },
    { data: summaryRows, error: summaryError },
    { data: versions },
  ] = await Promise.all([
    supabase
      .from("participants")
      .select("id,event_id")
      .eq("id", participantId)
      .maybeSingle(),
    supabase.rpc("get_event_assessment_summary", {
      target_event_id: eventId,
      target_participant_id: participantId,
    }),
    supabase
      .from("rubric_versions")
      .select(
        "rubric_aspects(rubric_indicator_aspects(rubric_indicators(id,name,competency_indicator_id)))",
      )
      .eq("event_id", eventId)
      .in("id", versionIds)
      .eq("status", "active"),
  ]);
  if (participant?.event_id !== eventId)
    throw new Error("Peserta tidak ditemukan pada kegiatan ini.");
  if (summaryError)
    throw new Error(
      "Rekap skor belum tersedia. Jalankan seluruh migrasi basis data terlebih dahulu.",
    );
  const { data: evaluation, error: evaluationError } = await upsertEvaluation(
    supabase,
    {
      event_id: eventId,
      participant_id: participantId,
      evaluation_scope: target.scope,
      rubric_version_id: target.versionId,
      updated_by: userId,
    },
    target,
  );
  if (evaluationError || !evaluation || evaluation.status !== "draft")
    throw new Error("Draf evaluasi belum tersedia atau sudah difinalisasi.");

  const nameById = new Map<string, string>();
  const nameVersions = asRows<RubricVersionJoined>(
    versions,
    (row) => typeof row.id === "string" && typeof row.version === "number",
  );
  for (const version of nameVersions)
    for (const aspect of relatedRows(version.rubric_aspects))
      for (const mapping of relatedRows(aspect.rubric_indicator_aspects))
        for (const indicator of relatedRows(mapping.rubric_indicators))
          nameById.set(
            indicator.competency_indicator_id ?? indicator.id,
            indicator.name,
          );
  const summary = asRows<AssessmentSummaryRow>(
    summaryRows,
    isAssessmentSummaryRow,
  );
  const lowIndicators = scopedSummaryRows(summary, versionIds, participantId)
    .filter((row) => Number(row.valid_rating_count) > 0)
    .map((row) => ({
      indicatorId: row.indicator_id,
      indicatorName: nameById.get(row.indicator_id) ?? "indikator kompetensi",
      aspectName: row.aspect_name,
      scopeKey: row.assessment_scope_key,
      score: row.average_score === null ? null : Number(row.average_score),
    }));
  const draft = buildLowScoreRecommendations(lowIndicators, 3);
  const { data: existing, error: existingError } = await supabase
    .from("development_recommendations")
    .select("id")
    .eq("evaluation_id", evaluation.id)
    .eq("is_active", true);
  if (existingError) throw new Error("Rekomendasi terdahulu gagal dibaca.");
  const existingId = existing?.[0]?.id as string | undefined;

  if (!draft) {
    if (existingId) {
      const { error } = await supabase
        .from("development_recommendations")
        .update({ is_active: false })
        .eq("id", existingId);
      if (error) throw new Error("Rekomendasi lama gagal dinonaktifkan.");
    }
    revalidatePath("/dashboard/evaluasi");
    return;
  }

  if (existingId) {
    const { error } = await supabase
      .from("development_recommendations")
      .update({
        recommendation: draft.recommendation,
        evidence_references: draft.evidenceReferences,
        status: "draft",
        approved_by: null,
        approved_at: null,
      })
      .eq("id", existingId);
    if (error) throw new Error("Draf rekomendasi otomatis gagal diperbarui.");
  } else {
    const { error } = await supabase
      .from("development_recommendations")
      .insert({
        evaluation_id: evaluation.id,
        participant_id: participantId,
        recommendation: draft.recommendation,
        evidence_references: draft.evidenceReferences,
        created_by: userId,
        status: "draft",
      });
    if (error) throw new Error("Draf rekomendasi otomatis gagal disimpan.");
  }
  revalidatePath("/dashboard/evaluasi");
}

async function approveDevelopmentRecommendationImpl(formData: FormData) {
  const recommendationId = String(formData.get("recommendationId") ?? "");
  if (!uuidPattern.test(recommendationId))
    throw new Error("Rekomendasi tidak valid.");
  const supabase = await createClient();
  const { data: recommendation } = await supabase
    .from("development_recommendations")
    .select("id,evaluation_id")
    .eq("id", recommendationId)
    .eq("is_active", true)
    .maybeSingle();
  if (!recommendation) throw new Error("Rekomendasi tidak ditemukan.");
  const { data: evaluation } = await supabase
    .from("collective_evaluations")
    .select("event_id,status")
    .eq("id", recommendation.evaluation_id)
    .maybeSingle();
  if (!evaluation || evaluation.status !== "draft")
    throw new Error("Evaluasi telah dikunci.");
  const { userId } = await requireModerator(evaluation.event_id);
  const { error } = await supabase
    .from("development_recommendations")
    .update({
      status: "approved",
      approved_by: userId,
      approved_at: new Date().toISOString(),
    })
    .eq("id", recommendationId);
  if (error) throw new Error("Persetujuan rekomendasi gagal disimpan.");
  revalidatePath("/dashboard/evaluasi");
}

type FinalizeInput = {
  eventId: string;
  participantId: string;
  scope: "material" | "combined";
  rubricVersionId: string | null;
  evidenceReferences: string[];
  strengths: string;
  developmentAreas: string;
  discussionNotes: string;
  collectiveSummary: string;
  recommendationSummary: string;
  decision: string;
  rationale: string;
};

function parseFinalizeFormData(
  formData: FormData,
): ActionResult<FinalizeInput> {
  let target: EvaluationTarget;
  try {
    target = evaluationTarget(formData);
  } catch (error) {
    return failed(actionError(error));
  }
  const eventId = String(formData.get("eventId") ?? "");
  const participantId = String(formData.get("participantId") ?? "");
  if (![eventId, participantId].every((id) => uuidPattern.test(id)))
    return failed("Peserta atau kegiatan tidak valid.");
  return {
    ok: true,
    value: {
      eventId,
      participantId,
      scope: target.scope,
      rubricVersionId: target.versionId,
      evidenceReferences: stripAutofillMarkers(
        String(formData.get("evidenceReferencesText") ?? "")
          .split(/\r?\n/)
          .map((value) => value.trim())
          .filter(Boolean)
          .slice(0, 30),
      ),
      strengths: stripAutofillMarker(
        String(formData.get("strengths") ?? "").trim(),
      ).slice(0, 5000),
      developmentAreas: stripAutofillMarker(
        String(formData.get("developmentAreas") ?? "").trim(),
      ).slice(0, 5000),
      discussionNotes: stripAutofillMarker(
        String(formData.get("discussionNotes") ?? "").trim(),
      ).slice(0, 10000),
      collectiveSummary: stripAutofillMarker(
        String(formData.get("collectiveSummary") ?? "").trim(),
      ).slice(0, 10000),
      recommendationSummary: stripAutofillMarker(
        String(formData.get("recommendationSummary") ?? "").trim(),
      ).slice(0, 5000),
      decision: String(formData.get("decision") ?? ""),
      rationale: String(formData.get("decisionRationale") ?? "").trim(),
    },
  };
}

async function runFinalize(
  input: FinalizeInput,
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  approveRecommendation: boolean,
): Promise<ActionResult<string>> {
  const { eventId, participantId } = input;
  const invalidDecision = validateDecisionRationale(
    input.decision,
    input.rationale,
  );
  if (invalidDecision) return failed(invalidDecision);
  const { data: participant } = await supabase
    .from("participants")
    .select("id,event_id")
    .eq("id", participantId)
    .maybeSingle();
  if (participant?.event_id !== eventId)
    return failed("Peserta tidak ditemukan pada kegiatan ini.");
  const currentQuery = supabase
    .from("collective_evaluations")
    .select("id,status")
    .eq("event_id", eventId)
    .eq("participant_id", participantId);
  const [
    { data: current },
    { data: summaryRows, error: summaryError },
    { data: policy },
  ] = await Promise.all([
    input.scope === "combined"
      ? currentQuery.eq("evaluation_scope", "combined").maybeSingle()
      : currentQuery
          .eq("evaluation_scope", "material")
          .eq("rubric_version_id", input.rubricVersionId ?? "")
          .maybeSingle(),
    supabase.rpc("get_event_assessment_summary", {
      target_event_id: eventId,
      target_participant_id: participantId,
    }),
    supabase
      .from("assessment_scoring_policies")
      .select("minimum_coverage,review_score_delta")
      .eq("id", true)
      .maybeSingle(),
  ]);
  if (current?.status === "finalized")
    return failed("Evaluasi untuk penilaian ini sudah difinalisasi.");
  if (summaryError || !policy)
    return failed(
      "Rekap skor belum tersedia. Jalankan seluruh migrasi basis data terlebih dahulu.",
    );
  const summaryRowsTyped = asRows<AssessmentSummaryRow>(
    summaryRows,
    isAssessmentSummaryRow,
  );
  const versionIds =
    input.scope === "combined"
      ? await activeTrainingVersionIds(supabase, eventId)
      : [input.rubricVersionId ?? ""];
  const rows = scopedSummaryRows(summaryRowsTyped, versionIds, participantId);
  const { planned, aggregates } = buildEvaluationPlan(rows, {
    keyPrefix: "aggregate",
    participantId,
  });
  const aspectAggregates = calculateAspectAggregates(
    planned,
    aggregates,
    Number(policy.minimum_coverage),
  );
  const materialOverall = calculateOverallScore(aspectAggregates);

  // Gabungan memakai rata-rata nilai materi, termasuk aspek Peribadahan.
  let combinedSnapshot: Pick<
    ReportSnapshotData,
    "aggregationMode" | "materialScores" | "aspects" | "indicators" | "overall"
  > | null = null;
  if (input.scope === "combined") {
    const { data: versionsRaw } = await supabase
      .from("rubric_versions")
      .select("id,version,rubric_materials(name),rubric_assessment_types(name)")
      .eq("event_id", eventId)
      .eq("status", "active")
      .eq("stage", "training");
    type VersionRow = {
      id: string;
      version: number;
      rubric_materials?: { name: string } | { name: string }[] | null;
      rubric_assessment_types?: { name: string } | { name: string }[] | null;
    };
    const versions: MaterialRecapVersion[] = asRows<VersionRow>(
      versionsRaw,
      (row) => typeof row.id === "string" && typeof row.version === "number",
    ).map((row) => ({
      id: row.id,
      version: Number(row.version),
      name: firstRelated(row.rubric_materials)?.name ?? "Materi",
      typeName: firstRelated(row.rubric_assessment_types)?.name ?? null,
    }));
    const { data: publications } = await supabase
      .from("assessment_report_publications")
      .select("snapshot_id")
      .eq("event_id", eventId)
      .eq("participant_id", participantId);
    const snapshotIds = [
      ...new Set(
        (publications ?? [])
          .map((item) => String(item.snapshot_id ?? ""))
          .filter((id) => uuidPattern.test(id)),
      ),
    ];
    const { data: publishedSnapshots } = snapshotIds.length
      ? await supabase
          .from("assessment_snapshots")
          .select("id,rubric_version_ids,snapshot_data")
          .in("id", snapshotIds)
      : { data: [] };
    const finalSnapshots = (publishedSnapshots ?? []).map((row) => ({
      rubric_version_ids: Array.isArray(row.rubric_version_ids)
        ? row.rubric_version_ids.map(String)
        : null,
      snapshot_data: asRowSnapshot(row.snapshot_data),
    }));
    const recaps = buildMaterialRecap({
      summaryRows: summaryRowsTyped,
      versions,
      minimumCoverage: Number(policy.minimum_coverage),
      finalSnapshots,
    });
    combinedSnapshot = buildCombinedEvaluation({
      summaryRows: summaryRowsTyped,
      recaps,
      participantId,
    });
  }
  const aspects = combinedSnapshot?.aspects ?? aspectAggregates;
  const overall = combinedSnapshot?.overall ?? materialOverall;
  if (overall.status !== "ready_for_collective_evaluation")
    return failed(
      `Coverage belum memadai. Hasil tetap provisional. ${overall.reasons?.join("; ") || "Periksa aspek dan indikator yang direncanakan."}`,
    );
  const moderationQuery = supabase
    .from("assessment_moderations")
    .select("id,status")
    .eq("event_id", eventId)
    .eq("participant_id", participantId)
    .not("status", "in", "(reviewed,resolved)");
  const { data: openModerations } =
    input.scope === "combined"
      ? await moderationQuery
      : await moderationQuery.eq(
          "rubric_version_id",
          input.rubricVersionId ?? "",
        );
  if (openModerations?.length)
    return failed(
      "Selesaikan moderasi untuk semua selisih skor sebelum finalisasi.",
    );
  const evidenceReferences = input.evidenceReferences;
  const fields = {
    event_id: eventId,
    participant_id: participantId,
    evaluation_scope: input.scope,
    rubric_version_id: input.rubricVersionId,
    updated_by: userId,
    strengths: input.strengths,
    development_areas: input.developmentAreas,
    evidence_references: evidenceReferences,
    discussion_notes: input.discussionNotes,
    collective_summary: input.collectiveSummary,
    recommendation_summary: input.recommendationSummary,
  };
  const { data: evaluation, error: saveError } = await upsertEvaluation(
    supabase,
    fields,
    { scope: input.scope, versionId: input.rubricVersionId },
  );
  if (saveError || !evaluation || evaluation.status !== "draft")
    return failed("Draf evaluasi kolektif gagal disimpan atau sudah terkunci.");

  // Ringkasan bukti hanya masuk snapshot bila koordinator menyetujui drafnya.
  // Bila belum ada run analisis, evaluasi lama tetap bisa difinalisasi.
  let evidenceSummary = "";
  let evidenceSummaryRunId: string | null = null;
  let evidenceSummaryApprovedBy: string | null = null;
  let evidenceSummaryApprovedAt: string | null = null;
  let evidenceSummarySources: EvidenceSummarySource[] = [];
  const { data: activeRuns } = await supabase
    .from("evidence_analysis_runs")
    .select("id,rubric_version_id")
    .eq("event_id", eventId)
    .eq("is_active", true)
    .in("rubric_version_id", versionIds);
  if (activeRuns?.length) {
    const { data: materialRows } = await supabase
      .from("rubric_versions")
      .select("id,rubric_materials(name)")
      .in("id", versionIds);
    const materialLabelByVersion = new Map<string, string>();
    for (const row of materialRows ?? []) {
      const label = firstRelated<{ name?: unknown }>(
        (row as { rubric_materials?: unknown }).rubric_materials as
          { name?: unknown } | { name?: unknown }[] | null | undefined,
      )?.name;
      if (row.id && label)
        materialLabelByVersion.set(String(row.id), String(label));
    }
    const sortedRuns = [...(activeRuns ?? [])].sort((a, b) =>
      (
        materialLabelByVersion.get(String(a.rubric_version_id)) ?? ""
      ).localeCompare(
        materialLabelByVersion.get(String(b.rubric_version_id)) ?? "",
        "id-ID",
      ),
    );
    const entries = [];
    for (const run of sortedRuns) {
      const { data: approvedDraft } = await supabase
        .from("evidence_analysis_participant_drafts")
        .select("edited_text,draft_text,approved_by,approved_at")
        .eq("run_id", run.id)
        .eq("participant_id", participantId)
        .eq("rubric_version_id", run.rubric_version_id)
        .eq("status", "approved")
        .maybeSingle();
      if (!approvedDraft)
        return failed(
          "Setujui draf ringkasan bukti untuk peserta ini sebelum finalisasi.",
        );
      entries.push({
        rubricVersionId: String(run.rubric_version_id),
        runId: String(run.id),
        approvedBy: approvedDraft.approved_by as string | null,
        approvedAt: approvedDraft.approved_at as string | null,
        materialLabel:
          materialLabelByVersion.get(String(run.rubric_version_id)) ?? null,
        text: String(
          approvedDraft.edited_text ?? approvedDraft.draft_text ?? "",
        ),
      });
    }
    // Gabung terstruktur lintas materi: duplikat dibuang, tema yang berulang
    // didahulukan, total dibatasi anggaran final per peserta. Provenance
    // lengkap per materi disimpan di snapshot; kolom run lama hanya
    // menunjuk sumber pertama untuk kompatibilitas, bukan run terakhir.
    const built = buildFinalEvidenceSummary(entries);
    evidenceSummary = built.text;
    evidenceSummarySources = built.sources;
    const latestSource = [...built.sources].sort((a, b) =>
      String(b.approvedAt ?? "").localeCompare(String(a.approvedAt ?? "")),
    )[0];
    evidenceSummaryRunId = built.sources[0]?.runId ?? null;
    evidenceSummaryApprovedBy = latestSource?.approvedBy ?? null;
    evidenceSummaryApprovedAt = latestSource?.approvedAt ?? null;
  } else {
    const { data: stored } = await supabase
      .from("collective_evaluations")
      .select(
        "evidence_summary,evidence_summary_run_id,evidence_summary_approved_by,evidence_summary_approved_at",
      )
      .eq("id", evaluation.id)
      .maybeSingle();
    evidenceSummary = cleanEvidenceSummaryText(
      String(stored?.evidence_summary ?? ""),
    );
    evidenceSummaryRunId =
      (stored?.evidence_summary_run_id as string | null) ?? null;
    evidenceSummaryApprovedBy =
      (stored?.evidence_summary_approved_by as string | null) ?? null;
    evidenceSummaryApprovedAt =
      (stored?.evidence_summary_approved_at as string | null) ?? null;
    if (evidenceSummary && evidenceSummaryRunId) {
      evidenceSummarySources = [
        {
          rubricVersionId: input.rubricVersionId ?? versionIds[0] ?? "",
          runId: evidenceSummaryRunId,
          approvedBy: evidenceSummaryApprovedBy,
          approvedAt: evidenceSummaryApprovedAt,
          materialLabel: null,
        },
      ];
    }
  }
  const { error: provenanceError } = await supabase
    .from("collective_evaluations")
    .update({
      evidence_summary: evidenceSummary,
      evidence_summary_run_id: evidenceSummaryRunId,
      evidence_summary_approved_by: evidenceSummaryApprovedBy,
      evidence_summary_approved_at: evidenceSummaryApprovedAt,
    })
    .eq("id", evaluation.id);
  if (provenanceError)
    return failed("Catatan asal-usul ringkasan bukti gagal disimpan.");

  // Persetujuan terjadi setelah semua gate lolos, sebelum snapshot dibuat,
  // sehingga snapshot memuat rekomendasi yang benar-benar disetujui.
  if (approveRecommendation) {
    const { data: recommendation } = await supabase
      .from("development_recommendations")
      .select("id")
      .eq("evaluation_id", evaluation.id)
      .eq("is_active", true)
      .eq("status", "draft")
      .maybeSingle();
    if (recommendation) {
      const { error: approveError } = await supabase
        .from("development_recommendations")
        .update({
          status: "approved",
          approved_by: userId,
          approved_at: new Date().toISOString(),
        })
        .eq("id", recommendation.id)
        .eq("status", "draft");
      if (approveError)
        return failed("Rekomendasi gagal disetujui sebelum finalisasi.");
    }
  }
  const { decision, rationale } = input;
  const { data: versions } = await supabase
    .from("rubric_versions")
    .select("id,competency_framework_version_id")
    .in("id", versionIds);
  const [{ data: submissions }, { data: ratings }, { data: recommendations }] =
    await Promise.all([
      versionIds.length
        ? supabase
            .from("assessment_submissions")
            .select("id,status")
            .eq("participant_id", participantId)
            .in("rubric_version_id", versionIds)
            .in("status", ["submitted", "finalized"])
        : Promise.resolve({ data: [] }),
      versionIds.length
        ? supabase
            .from("assessment_ratings")
            .select(
              "id,submission_id,indicator_id,score,response_status,evidence,observer_name,observer_id,rubric_version_id,updated_at",
            )
            .eq("participant_id", participantId)
            .in("rubric_version_id", versionIds)
        : Promise.resolve({ data: [] }),
      supabase
        .from("development_recommendations")
        .select("id,recommendation,evidence_references,approved_by,approved_at")
        .eq("evaluation_id", evaluation.id)
        .eq("status", "approved")
        .eq("is_active", true),
    ]);
  const submittedIds = new Set((submissions ?? []).map((item) => item.id));
  const sourceRatings = (ratings ?? []).filter((item) =>
    submittedIds.has(item.submission_id),
  );
  const moderationBase = supabase
    .from("assessment_moderations")
    .select(
      "indicator_id,status,score_range,reason,outcome,decision,consensus_score,additional_notes,revision,reviewed_at",
    )
    .eq("event_id", eventId)
    .eq("participant_id", participantId);
  const moderationResult =
    input.scope === "combined"
      ? await moderationBase.in("rubric_version_id", versionIds)
      : await moderationBase.eq(
          "rubric_version_id",
          input.rubricVersionId ?? "",
        );
  const moderationRows = moderationResult.data ?? [];
  const snapshot = {
    schemaVersion: 1,
    createdAt: new Date().toISOString(),
    participantId,
    eventId,
    ...combinedSnapshot,
    aspects,
    indicators: combinedSnapshot?.indicators ?? [...aggregates.values()],
    overall: {
      ...overall,
      score:
        typeof overall.score === "number"
          ? Number(overall.score.toFixed(2))
          : null,
      status: overall.status,
    },
    collective: {
      summary: fields.collective_summary,
      strengths: fields.strengths,
      developmentAreas: fields.development_areas,
      recommendationSummary: fields.recommendation_summary,
      evidenceSummary,
      evidenceSummaryApprovedAt,
      evidenceSummarySources,
      decision,
      decisionRationale: rationale,
    },
    approvedRecommendations: recommendations ?? [],
  };
  const privateSources = {
    ratings: sourceRatings,
    moderations: moderationRows,
    collective: {
      strengths: fields.strengths,
      developmentAreas: fields.development_areas,
      evidenceReferences,
      discussionNotes: fields.discussion_notes,
    },
  };
  const { data: snapshotId, error: finalizeError } = await supabase.rpc(
    "finalize_collective_evaluation",
    {
      target_evaluation_id: evaluation.id,
      target_decision: decision,
      target_rationale: rationale,
      target_framework_versions: [
        ...new Set(
          (versions ?? []).flatMap((version) =>
            version.competency_framework_version_id
              ? [version.competency_framework_version_id]
              : [],
          ),
        ),
      ],
      target_rubric_versions: versionIds,
      target_rating_ids: sourceRatings.map((item) => item.id),
      target_snapshot: snapshot,
      target_private_sources: privateSources,
    },
  );
  if (finalizeError)
    return failed(
      finalizeError.message || "Snapshot hasil final gagal disimpan.",
    );
  if (!snapshotId)
    return failed("Finalisasi berhasil tetapi ID snapshot tidak dikembalikan.");
  return { ok: true, value: snapshotId as string };
}

async function finalizeFromForm(
  formData: FormData,
  publish: boolean,
): Promise<ActionResult<string>> {
  const parsed = parseFinalizeFormData(formData);
  if (!parsed.ok) return parsed;
  const input = parsed.value;
  let supabase: Awaited<ReturnType<typeof createClient>>;
  let userId: string;
  try {
    ({ supabase, userId } = await requireModerator(input.eventId));
  } catch (error) {
    if (isNextControlError(error)) throw error;
    return failed(actionError(error));
  }
  const finalized = await runFinalize(input, supabase, userId, publish);
  if (!finalized.ok) return finalized;
  if (!publish) return finalized;
  const { error: publishError } = await supabase.rpc(
    "publish_assessment_report",
    { target_snapshot_id: finalized.value },
  );
  if (publishError) return failed("Rapor gagal diterbitkan.");
  return finalized;
}

export async function finalizeCollectiveEvaluation(formData: FormData) {
  const outcome = await finalizeFromForm(formData, false);
  if (!outcome.ok) redirect(evaluationErrorUrl(outcome.message, formData));
  revalidatePath("/dashboard/evaluasi");
}

export async function approveFinalizePublishReport(formData: FormData) {
  const outcome = await finalizeFromForm(formData, true);
  if (!outcome.ok) redirect(evaluationErrorUrl(outcome.message, formData));
  revalidatePath("/dashboard/evaluasi");
  revalidatePath("/dashboard/laporan");
  const eventId = String(formData.get("eventId") ?? "");
  redirect(`/dashboard/laporan?eventId=${eventId}&snapshotId=${outcome.value}`);
}

async function finalizeAllEvaluationsImpl(formData: FormData) {
  const eventId = String(formData.get("eventId") ?? "");
  if (!uuidPattern.test(eventId)) throw new Error("Kegiatan tidak valid.");
  const { supabase, userId } = await requireModerator(eventId);
  const [{ data: evaluations }, { count: participantCount }] =
    await Promise.all([
      supabase
        .from("collective_evaluations")
        .select(
          "id,participant_id,rubric_version_id,status,graduation_decision,decision_rationale,strengths,development_areas,evidence_references,discussion_notes,collective_summary,recommendation_summary",
        )
        .eq("event_id", eventId)
        .eq("evaluation_scope", "combined")
        .eq("status", "draft"),
      supabase
        .from("participants")
        .select("id", { count: "exact", head: true })
        .eq("event_id", eventId),
    ]);
  const missingEvaluations = Math.max(
    0,
    (participantCount ?? 0) - (evaluations ?? []).length,
  );

  let finalized = 0;
  let skipped = 0;
  let failed = 0;
  let firstFailure: string | null = null;
  for (const evaluation of evaluations ?? []) {
    const decision = String(evaluation.graduation_decision ?? "");
    const rationale = String(evaluation.decision_rationale ?? "").trim();
    if (
      !["pass", "not_pass", "further_discussion"].includes(decision) ||
      rationale.length < 10
    ) {
      skipped += 1;
      continue;
    }
    const input: FinalizeInput = {
      eventId,
      participantId: evaluation.participant_id as string,
      scope: "combined",
      rubricVersionId: null,
      evidenceReferences: stripAutofillMarkers(
        Array.isArray(evaluation.evidence_references)
          ? evaluation.evidence_references.filter(
              (item): item is string => typeof item === "string",
            )
          : [],
      ),
      strengths: String(evaluation.strengths ?? ""),
      developmentAreas: String(evaluation.development_areas ?? ""),
      discussionNotes: String(evaluation.discussion_notes ?? ""),
      collectiveSummary: String(evaluation.collective_summary ?? ""),
      recommendationSummary: String(evaluation.recommendation_summary ?? ""),
      decision,
      rationale,
    };
    try {
      const outcome = await runFinalize(input, supabase, userId, false);
      if (!outcome.ok) {
        skipped += 1;
        continue;
      }
      finalized += 1;
    } catch (error) {
      failed += 1;
      if (!firstFailure) firstFailure = actionError(error);
    }
  }
  revalidatePath("/dashboard/evaluasi");
  revalidatePath("/dashboard/laporan");
  const failureQuery = failed
    ? `&batchFailed=${failed}&batchError=${encodeURIComponent((firstFailure ?? "").slice(0, 200))}`
    : "";
  redirect(
    `/dashboard/evaluasi?eventId=${eventId}&versionId=combined&batchOk=${finalized}&batchSkipped=${skipped}&batchMissing=${missingEvaluations}${failureQuery}`,
  );
}

export async function saveAssessmentModeration(formData: FormData) {
  return runAction(
    "/dashboard/evaluasi",
    formData,
    (data) => saveAssessmentModerationImpl(data),
    ["eventId", "participantId", "versionId", "rubricVersionId"],
  );
}

const DRAFT_EVALUATION_FIELDS =
  "id,status,strengths,development_areas,evidence_references,discussion_notes,collective_summary,recommendation_summary";

async function autofillEvaluationNotesImpl(formData: FormData) {
  const eventId = String(formData.get("eventId") ?? "");
  const participantId = String(formData.get("participantId") ?? "");
  if (![eventId, participantId].every((id) => uuidPattern.test(id)))
    throw new Error("Kegiatan atau peserta tidak valid.");
  const target = evaluationTarget(formData);
  const { supabase, userId } = await requireModerator(eventId);
  const existingQuery = supabase
    .from("collective_evaluations")
    .select(DRAFT_EVALUATION_FIELDS)
    .eq("event_id", eventId)
    .eq("participant_id", participantId);
  const [{ data: participant }, { data: existing, error: readError }] =
    await Promise.all([
      supabase
        .from("participants")
        .select("id,event_id")
        .eq("id", participantId)
        .maybeSingle(),
      target.scope === "combined"
        ? existingQuery.eq("evaluation_scope", "combined").maybeSingle()
        : existingQuery
            .eq("evaluation_scope", "material")
            .eq("rubric_version_id", target.versionId ?? "")
            .maybeSingle(),
    ]);
  if (participant?.event_id !== eventId)
    throw new Error("Peserta tidak ditemukan pada kegiatan ini.");
  if (readError) throw new Error("Draf evaluasi gagal dibaca.");
  if (existing && existing.status !== "draft")
    throw new Error(
      "Evaluasi sudah difinalisasi dan tidak dapat diisi otomatis.",
    );

  // Saran tombol dihitung dari agregat, jadi baris draf mungkin belum ada.
  // Buat draf kosong lebih dulu; RLS hanya mengizinkan penulisan oleh
  // koordinator berwenang dan hanya pada baris berstatus draft.
  let current: EvaluationResult["data"] = existing ?? null;
  if (!current) {
    const { data: created, error: createError } = await upsertEvaluation(
      supabase,
      {
        event_id: eventId,
        participant_id: participantId,
        evaluation_scope: target.scope,
        rubric_version_id: target.versionId,
        status: "draft",
        updated_by: userId,
      },
      target,
      DRAFT_EVALUATION_FIELDS,
    );
    if (createError || !created) throw new Error("Draf evaluasi gagal dibuat.");
    if (created.status !== "draft")
      throw new Error(
        "Evaluasi sudah difinalisasi dan tidak dapat diisi otomatis.",
      );
    current = created;
  }
  if (!current) throw new Error("Draf evaluasi gagal dibuat.");

  const values = current as unknown as Record<string, unknown>;
  const columnUpdates = planAutofillUpdates(values, {
    strengths: String(formData.get("strengths") ?? ""),
    developmentAreas: String(formData.get("developmentAreas") ?? ""),
    evidenceReferences: String(formData.get("evidenceReferences") ?? ""),
    discussionNotes: String(formData.get("discussionNotes") ?? ""),
    collectiveSummary: String(formData.get("collectiveSummary") ?? ""),
    recommendationSummary: String(formData.get("recommendationSummary") ?? ""),
  });
  if (!Object.keys(columnUpdates).length) return;
  const { error } = await supabase
    .from("collective_evaluations")
    .update({ ...columnUpdates, updated_by: userId })
    .eq("id", current.id);
  if (error) throw new Error("Draf otomatis gagal disimpan.");
  revalidatePath("/dashboard/evaluasi");
}

export async function autofillEvaluationNotes(formData: FormData) {
  return runAction(
    "/dashboard/evaluasi",
    formData,
    (data) => autofillEvaluationNotesImpl(data),
    ["eventId", "participantId", "versionId", "rubricVersionId"],
  );
}

export async function saveCollectiveEvaluation(formData: FormData) {
  return runAction(
    "/dashboard/evaluasi",
    formData,
    (data) => saveCollectiveEvaluationImpl(data),
    ["eventId", "participantId", "versionId", "rubricVersionId"],
  );
}

export async function updateDevelopmentRecommendation(formData: FormData) {
  return runAction(
    "/dashboard/evaluasi",
    formData,
    (data) => updateDevelopmentRecommendationImpl(data),
    ["eventId", "participantId", "versionId", "rubricVersionId"],
  );
}

export async function generateAutomaticRecommendations(formData: FormData) {
  return runAction(
    "/dashboard/evaluasi",
    formData,
    (data) => generateAutomaticRecommendationsImpl(data),
    ["eventId", "participantId", "versionId", "rubricVersionId"],
  );
}

export async function approveDevelopmentRecommendation(formData: FormData) {
  return runAction(
    "/dashboard/evaluasi",
    formData,
    (data) => approveDevelopmentRecommendationImpl(data),
    ["eventId", "participantId", "versionId", "rubricVersionId"],
  );
}

export async function finalizeAllEvaluations(formData: FormData) {
  return runAction(
    "/dashboard/evaluasi",
    formData,
    (data) => finalizeAllEvaluationsImpl(data),
    ["eventId", "participantId", "versionId", "rubricVersionId"],
  );
}
