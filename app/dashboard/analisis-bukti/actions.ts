"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { runAction } from "@/lib/action-error";
import { requireModerator } from "@/lib/authorization";
import { asRow, asRows, relatedRows } from "@/lib/relations";
import { uuidPattern } from "@/lib/validation";
import {
  CODEBOOK_VERSION,
  buildRubricCodes,
  codebookHash,
  type RubricCodeInput,
} from "@/lib/evidence-analysis-codebook";
import {
  analyzeEvidence,
  buildParticipantDraft,
  type EvidenceItem,
} from "@/lib/evidence-analysis";
import {
  EVIDENCE_SUMMARY_MAX_CHARS,
  cleanEvidenceSummaryText,
} from "@/lib/evidence-summary";

const PAGE = "/dashboard/analisis-bukti";

function draftWorkspaceUrl(
  eventId: string,
  versionId: string,
  draftId?: string,
): string {
  const params = new URLSearchParams({ eventId, versionId });
  if (draftId) params.set("draftId", draftId);
  return `${PAGE}?${params.toString()}`;
}

function advanceToNextDraft(formData: FormData, eventId: string): never {
  const versionId = String(formData.get("versionId") ?? "");
  const nextDraftId = String(formData.get("nextDraftId") ?? "");
  redirect(
    draftWorkspaceUrl(
      eventId,
      versionId,
      uuidPattern.test(nextDraftId) ? nextDraftId : undefined,
    ),
  );
}

type AspectRow = {
  id: string;
  name: string;
  position: number;
  rubric_indicators: { id: string; name: string; position: number }[];
};

type RubricRow = {
  id: string;
  event_id: string;
  rubric_aspects: AspectRow[];
};

type SubmissionRow = { id: string };
type ParticipantRow = {
  id: string;
  display_name: string | null;
  student_number: string | null;
};
type RatingRow = {
  id: string;
  participant_id: string;
  indicator_id: string;
  evidence: string | null;
  observer_name: string | null;
  submission_id: string;
};

function isRubricRow(value: Record<string, unknown>): value is RubricRow {
  return typeof value.id === "string" && typeof value.event_id === "string";
}
function isSubmissionRow(
  value: Record<string, unknown>,
): value is SubmissionRow {
  return typeof value.id === "string";
}
function isParticipantRow(
  value: Record<string, unknown>,
): value is ParticipantRow {
  return typeof value.id === "string";
}
function isRatingRow(value: Record<string, unknown>): value is RatingRow {
  return (
    typeof value.id === "string" &&
    typeof value.participant_id === "string" &&
    typeof value.submission_id === "string"
  );
}

/** Jalankan analisis deterministik dan simpan sebagai run baru. */
export async function runEvidenceAnalysis(formData: FormData) {
  const eventId = String(formData.get("eventId") ?? "");
  const rubricVersionId = String(formData.get("rubricVersionId") ?? "");
  return runAction(
    PAGE,
    formData,
    async () => {
      if (!uuidPattern.test(eventId) || !uuidPattern.test(rubricVersionId))
        throw new Error("Kegiatan atau versi rubrik tidak valid.");
      const { supabase, userId } = await requireModerator(eventId);

      const version = await supabase
        .from("rubric_versions")
        .select(
          "id,event_id,rubric_aspects(id,name,position,rubric_indicators(id,name,position))",
        )
        .eq("id", rubricVersionId)
        .maybeSingle();
      const rubric = asRow<RubricRow>(version.data, isRubricRow);
      if (!rubric || rubric.event_id !== eventId)
        throw new Error("Versi rubrik tidak cocok dengan kegiatan.");

      const aspectRows = relatedRows(rubric.rubric_aspects);
      const codeInputs: RubricCodeInput[] = [];
      for (const aspect of aspectRows) {
        if (!aspect || typeof aspect.name !== "string") continue;
        codeInputs.push({
          id: String(aspect.id),
          name: aspect.name,
          kind: "aspect",
          position: Number(aspect.position ?? 0),
        });
        for (const indicator of relatedRows(aspect.rubric_indicators)) {
          if (!indicator || typeof indicator.name !== "string") continue;
          codeInputs.push({
            id: String(indicator.id),
            name: indicator.name,
            kind: "indicator",
            position: Number(indicator.position ?? 0),
          });
        }
      }
      if (!codeInputs.length)
        throw new Error("Rubrik belum memiliki aspek atau indikator.");

      const [
        { data: submissionData },
        { data: participantData },
        { data: ratingData },
      ] = await Promise.all([
        supabase
          .from("assessment_submissions")
          .select("id")
          .eq("rubric_version_id", rubricVersionId)
          .in("status", ["submitted", "finalized"]),
        supabase
          .from("participants")
          .select("id,display_name,student_number")
          .eq("event_id", eventId),
        supabase
          .from("assessment_ratings")
          .select(
            "id,participant_id,indicator_id,evidence,observer_name,submission_id",
          )
          .eq("rubric_version_id", rubricVersionId),
      ]);
      const submittedIds = new Set(
        asRows<SubmissionRow>(submissionData, isSubmissionRow).map(
          (row) => row.id,
        ),
      );
      const names = new Map(
        asRows<ParticipantRow>(participantData, isParticipantRow).map((row) => [
          row.id,
          row,
        ]),
      );
      const items: EvidenceItem[] = asRows<RatingRow>(ratingData, isRatingRow)
        .filter((row) => submittedIds.has(row.submission_id))
        .map((row) => ({
          ratingId: row.id,
          participantId: row.participant_id,
          participantName: names.get(row.participant_id)?.display_name ?? "",
          studentNumber: names.get(row.participant_id)?.student_number ?? null,
          observerName: row.observer_name ?? "",
          indicatorId: row.indicator_id,
          text: row.evidence ?? "",
        }));

      const codes = buildRubricCodes(codeInputs);
      const recap = analyzeEvidence(items, codes);
      const configHash = codebookHash(rubricVersionId, codes);

      const { error: deactivateError } = await supabase
        .from("evidence_analysis_runs")
        .update({ is_active: false })
        .eq("event_id", eventId)
        .eq("rubric_version_id", rubricVersionId)
        .eq("is_active", true);
      if (deactivateError)
        throw new Error("Run analisis sebelumnya gagal dinonaktifkan.");
      // Persetujuan lama tidak boleh terbawa ke run baru.
      const { error: clearError } = await supabase
        .from("collective_evaluations")
        .update({
          updated_by: userId,
          evidence_summary: "",
          evidence_summary_run_id: null,
          evidence_summary_approved_by: null,
          evidence_summary_approved_at: null,
        })
        .eq("event_id", eventId)
        .eq("rubric_version_id", rubricVersionId);
      if (clearError)
        throw new Error("Persetujuan lama gagal dibersihkan untuk run baru.");

      const { data: runData, error: runError } = await supabase
        .from("evidence_analysis_runs")
        .insert({
          event_id: eventId,
          rubric_version_id: rubricVersionId,
          codebook_version: CODEBOOK_VERSION,
          config_hash: configHash,
          item_count: recap.itemCount,
          matched_count: recap.matchedCount,
          unmatched_count: recap.unmatchedCount,
          created_by: userId,
        })
        .select("id")
        .single();
      if (runError || !runData?.id)
        throw new Error("Run analisis bukti gagal disimpan.");
      const runId = String(runData.id);

      if (recap.codes.length) {
        const { error: codeError } = await supabase
          .from("evidence_analysis_codes")
          .insert(
            recap.codes.map((code, index) => ({
              run_id: runId,
              code: code.code,
              label: code.label,
              kind: code.kind,
              occurrences: code.occurrences,
              participants: code.participants,
              observers: code.observers,
              position: index,
            })),
          );
        if (codeError) throw new Error("Rekap kode gagal disimpan.");
      }
      if (recap.quotes.length) {
        const { error: quoteError } = await supabase
          .from("evidence_analysis_quotes")
          .insert(
            recap.quotes.map((quote) => ({
              run_id: runId,
              code: quote.code,
              rating_id: quote.ratingId,
              participant_id: quote.participantId,
              observer_name: quote.observerName,
              excerpt_raw: quote.excerptRaw,
              excerpt_redacted: quote.excerptRedacted,
              uncertain: quote.uncertain,
              redacted: quote.redacted,
            })),
          );
        if (quoteError) throw new Error("Kutipan bukti gagal disimpan.");
      }

      const drafts = [...new Set(items.map((item) => item.participantId))].map(
        (participantId) => ({
          run_id: runId,
          participant_id: participantId,
          rubric_version_id: rubricVersionId,
          draft_text: buildParticipantDraft(participantId, recap),
        }),
      );
      if (drafts.length) {
        const { error: draftError } = await supabase
          .from("evidence_analysis_participant_drafts")
          .insert(drafts);
        if (draftError) throw new Error("Draf per peserta gagal disimpan.");
      }

      revalidatePath(PAGE);
      return;
    },
    ["eventId", "rubricVersionId", "versionId"],
  );
}

/** Setujui draf. Teks yang dipakai adalah hasil suntingan koordinator. */
export async function approveEvidenceDraft(formData: FormData) {
  const draftId = String(formData.get("draftId") ?? "");
  const eventId = String(formData.get("eventId") ?? "");
  return runAction(
    PAGE,
    formData,
    async () => {
      if (!uuidPattern.test(draftId) || !uuidPattern.test(eventId))
        throw new Error("Draf atau kegiatan tidak valid.");
      const { supabase, userId } = await requireModerator(eventId);
      const edited = String(formData.get("editedText") ?? "");
      const { data: current } = await supabase
        .from("evidence_analysis_participant_drafts")
        .select("draft_text,participant_id,rubric_version_id,run_id")
        .eq("id", draftId)
        .maybeSingle();
      const rawText = edited.trim() || String(current?.draft_text ?? "").trim();
      if (!rawText) throw new Error("Teks draf tidak boleh kosong.");
      // Penanda draf dan kalimat boilerplate persetujuan tidak boleh masuk
      // ke teks terpilih. Bersihkan dulu, lalu tolak bila masih melebihi
      // anggaran final; jangan potong diam-diam.
      const text = cleanEvidenceSummaryText(rawText, Number.POSITIVE_INFINITY);
      if (!text) throw new Error("Teks draf tidak boleh kosong.");
      if (text.length > EVIDENCE_SUMMARY_MAX_CHARS)
        throw new Error(
          `Teks ringkasan bukti melebihi anggaran final ${EVIDENCE_SUMMARY_MAX_CHARS} karakter (${text.length} karakter). Ringkas poinnya sebelum disetujui.`,
        );
      const { error } = await supabase
        .from("evidence_analysis_participant_drafts")
        .update({
          edited_text: text,
          status: "approved",
          approved_by: userId,
          approved_at: new Date().toISOString(),
        })
        .eq("id", draftId)
        .eq("status", "draft");
      if (error) throw new Error("Draf gagal disetujui.");
      if (current?.participant_id && current?.rubric_version_id) {
        const { error: provenanceError } = await supabase
          .from("collective_evaluations")
          .upsert(
            {
              event_id: eventId,
              participant_id: current.participant_id,
              rubric_version_id: current.rubric_version_id,
              updated_by: userId,
              evidence_summary: text,
              evidence_summary_run_id: current.run_id,
              evidence_summary_approved_by: userId,
              evidence_summary_approved_at: new Date().toISOString(),
            },
            { onConflict: "event_id,participant_id,rubric_version_id" },
          );
        if (provenanceError)
          throw new Error("Ringkasan bukti gagal dicatat pada evaluasi.");
      }
      revalidatePath(PAGE);
      advanceToNextDraft(formData, eventId);
    },
    ["draftId", "eventId", "versionId"],
  );
}

/** Tolak draf tanpa memasukkan teksnya ke rapor. */
export async function rejectEvidenceDraft(formData: FormData) {
  const draftId = String(formData.get("draftId") ?? "");
  const eventId = String(formData.get("eventId") ?? "");
  return runAction(
    PAGE,
    formData,
    async () => {
      if (!uuidPattern.test(draftId) || !uuidPattern.test(eventId))
        throw new Error("Draf atau kegiatan tidak valid.");
      const { supabase, userId } = await requireModerator(eventId);
      const { error } = await supabase
        .from("evidence_analysis_participant_drafts")
        .update({
          status: "rejected",
          approved_by: userId,
          approved_at: new Date().toISOString(),
        })
        .eq("id", draftId)
        .eq("status", "draft");
      if (error) throw new Error("Draf gagal ditolak.");
      revalidatePath(PAGE);
      advanceToNextDraft(formData, eventId);
    },
    ["draftId", "eventId", "versionId"],
  );
}
