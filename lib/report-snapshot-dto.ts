import type { ReportSnapshotData } from "./supabase-rows";
import { resolveMaterialLabel } from "./material-label.ts";

/**
 * Versi ringkas snapshot_data yang dikirim ke komponen Laporan.
 * Berisi hanya field yang dipakai untuk tampilan, filter, dan Excel.
 * Detail penuh seperti observerScores sengaja tidak dikirim; PDF dan ZIP
 * mengambil snapshot penuh lewat Server Action saat tombol ekspor ditekan.
 * Rentang dan jumlah pending ikut dikirim karena dipakai tabel perhatian.
 */
export function compactReportSnapshot(
  data: ReportSnapshotData | null,
  materialNameByVersionId?: Record<string, string>,
): ReportSnapshotData | null {
  if (!data) return null;
  return {
    schemaVersion: data.schemaVersion,
    createdAt: data.createdAt,
    participantId: data.participantId,
    eventId: data.eventId,
    aggregationMode: data.aggregationMode,
    materialScores: Array.isArray(data.materialScores)
      ? data.materialScores.map((item) => ({
          versionId: item.versionId,
          // Resolusi tampilan: nama materi saat ini menang atas label beku
          // snapshot lama. snapshot_data di basis data tidak diubah.
          label: resolveMaterialLabel({
            versionId: item.versionId,
            label: item.label,
            nameByVersionId: materialNameByVersionId,
          }),
          score: item.score,
          status: item.status,
          ready: item.ready,
          aspects: Array.isArray(item.aspects)
            ? item.aspects.map((aspect) => ({
                name: aspect.name,
                score: aspect.score,
              }))
            : [],
        }))
      : undefined,
    aspects: Array.isArray(data.aspects)
      ? data.aspects.map((aspect) => ({
          aspectId: aspect.aspectId ?? aspect.aspect_id ?? undefined,
          aspectName: aspect.aspectName ?? aspect.aspect_name ?? undefined,
          weight: aspect.weight,
          score: aspect.score,
          scoreOutOf100:
            aspect.scoreOutOf100 ?? aspect.score_out_of_100 ?? undefined,
          coverage: aspect.coverage,
        }))
      : undefined,
    indicators: Array.isArray(data.indicators)
      ? data.indicators.map((indicator) => ({
          indicatorId: indicator.indicatorId,
          scope: indicator.scope,
          scopeKey: indicator.scopeKey ?? indicator.scope_key ?? undefined,
          average: indicator.average,
          validRatings: indicator.validRatings,
          minimum: indicator.minimum,
          maximum: indicator.maximum,
          range: indicator.range,
          notObserved: indicator.notObserved,
          pending: indicator.pending,
          reviewStatus: indicator.reviewStatus,
        }))
      : undefined,
    overall: data.overall
      ? { score: data.overall.score, status: data.overall.status }
      : undefined,
    collective: data.collective
      ? {
          summary: data.collective.summary,
          strengths: data.collective.strengths,
          developmentAreas: data.collective.developmentAreas,
          recommendationSummary: data.collective.recommendationSummary,
          evidenceSummary: data.collective.evidenceSummary,
          evidenceSummaryApprovedAt: data.collective.evidenceSummaryApprovedAt,
          evidenceSummarySources: Array.isArray(
            data.collective.evidenceSummarySources,
          )
            ? data.collective.evidenceSummarySources.map((item) => ({
                rubricVersionId: item.rubricVersionId,
                runId: item.runId ?? null,
                approvedBy: item.approvedBy ?? null,
                approvedAt: item.approvedAt ?? null,
                materialLabel: item.materialLabel ?? null,
              }))
            : undefined,
          decision: data.collective.decision,
          decisionRationale: data.collective.decisionRationale,
        }
      : undefined,
    approvedRecommendations: Array.isArray(data.approvedRecommendations)
      ? data.approvedRecommendations.map((item) => ({
          id: item.id,
          recommendation: item.recommendation,
        }))
      : undefined,
  };
}

/**
 * DTO rekap untuk Bidang Kader. Tidak memuat indikator, catatan kolektif,
 * bukti, keputusan rinci, atau rekomendasi yang bersifat privat.
 */
export function compactReportSummarySnapshot(
  data: ReportSnapshotData | null,
  materialNameByVersionId?: Record<string, string>,
): ReportSnapshotData | null {
  const full = compactReportSnapshot(data, materialNameByVersionId);
  if (!full) return null;
  return {
    schemaVersion: full.schemaVersion,
    createdAt: full.createdAt,
    participantId: full.participantId,
    eventId: full.eventId,
    aggregationMode: full.aggregationMode,
    materialScores: full.materialScores,
    aspects: full.aspects,
    overall: full.overall,
  } as ReportSnapshotData;
}
