import { buildEvaluationPlan } from "./evaluation-planning.ts";
import { asRows } from "./relations.ts";
import { isAssessmentSummaryRow } from "./row-guards.ts";
import type {
  AssessmentSummaryRow,
  ReportSnapshotData,
  SnapshotAspect,
  SnapshotIndicator,
} from "./supabase-rows.ts";
import type { MaterialRecapItem } from "./material-recap.ts";
import { materialLabelOrFallback } from "./material-label.ts";

/**
 * Menyusun isi snapshot gabungan dari rekap seluruh materi Pelatihan.
 * Nilai akhir adalah rata-rata sederhana materi yang benar-benar memiliki
 * penilaian. Aspek disatukan berdasarkan nama untuk keperluan tampilan;
 * bobot aspek tidak dipakai sebagai penentu nilai gabungan.
 */
export function buildCombinedEvaluation({
  summaryRows,
  recaps,
  participantId,
}: {
  summaryRows: unknown[];
  recaps: MaterialRecapItem[];
  participantId: string;
}): Pick<
  ReportSnapshotData,
  "aggregationMode" | "materialScores" | "aspects" | "indicators" | "overall"
> {
  const rows = asRows<AssessmentSummaryRow>(
    summaryRows,
    isAssessmentSummaryRow,
  );
  const versionIds = recaps.map((item) => item.versionId);
  const scoped = rows.filter((row) => {
    if (row.participant_id !== participantId) return false;
    const sessionKey = row.assessment_scope_key.startsWith("session:")
      ? row.assessment_scope_key.slice("session:".length)
      : null;
    return versionIds.some(
      (id) =>
        sessionKey === id ||
        (row.assessment_scope === "cross_session" &&
          Array.isArray(row.source_rubric_version_ids) &&
          row.source_rubric_version_ids.includes(id)),
    );
  });
  const { aggregates } = buildEvaluationPlan(scoped, {
    keyPrefix: "combined",
  });
  const indicators: SnapshotIndicator[] = [...aggregates.values()].map(
    (item) => ({
      participantId: item.participantId,
      indicatorId: item.indicatorId,
      scope: item.scope,
      scopeKey: item.scopeKey,
      sourceRubricVersionIds: item.sourceRubricVersionIds,
      average: item.average,
      validRatings: item.validRatings,
      minimum: item.minimum,
      maximum: item.maximum,
      range: item.range,
      notObserved: item.notObserved,
      pending: item.pending,
      reviewStatus: item.reviewStatus,
      observerScores: item.observerScores,
    }),
  );

  const aspectStats = new Map<string, { sum: number; count: number }>();
  for (const recap of recaps)
    for (const aspect of recap.aspects) {
      if (typeof aspect.score !== "number" || !Number.isFinite(aspect.score))
        continue;
      const name = aspect.name.trim() || "Aspek";
      const entry = aspectStats.get(name) ?? { sum: 0, count: 0 };
      entry.sum += aspect.score;
      entry.count++;
      aspectStats.set(name, entry);
    }
  const aspects: SnapshotAspect[] = [...aspectStats.entries()].map(
    ([aspectName, entry]) => {
      const scoreOutOf100 = Number((entry.sum / entry.count).toFixed(2));
      return {
        aspectName,
        scoreOutOf100,
        score: Number((scoreOutOf100 / 20).toFixed(3)),
      };
    },
  );

  const scored = recaps.filter(
    (item): item is MaterialRecapItem & { score: number } =>
      typeof item.score === "number" && Number.isFinite(item.score),
  );
  const score = scored.length
    ? Number(
        (
          scored.reduce((sum, item) => sum + item.score, 0) / scored.length
        ).toFixed(2),
      )
    : null;
  const incomplete = scored
    .filter((item) => !item.ready)
    .map((item) => materialLabelOrFallback(item.label));
  const ready = scored.length > 0 && incomplete.length === 0;
  const reasons = [
    ...(scored.length
      ? []
      : ["Belum ada materi Pelatihan dengan nilai yang dapat digabung."]),
    ...incomplete.map((label) => `${label}: cakupan indikator belum lengkap.`),
  ];

  return {
    aggregationMode: "material_average",
    materialScores: recaps.map((item) => ({
      versionId: item.versionId,
      // Snapshot baru menyimpan nama bersih; snapshot lama dibersihkan saat
      // render, tidak ditulis ulang (lihat resolveMaterialLabel).
      label: materialLabelOrFallback(item.label),
      score: item.score,
      status: item.status,
      ready: item.ready,
      aspects: item.aspects,
    })),
    aspects,
    indicators,
    overall: {
      score,
      status: ready ? "ready_for_collective_evaluation" : "provisional",
      reasons,
    },
  };
}
