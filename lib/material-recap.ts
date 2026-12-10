import { buildEvaluationPlan } from "./evaluation-planning.ts";
import {
  calculateAspectAggregates,
  calculateOverallScore,
} from "./phase6-scoring.ts";
import { asRows } from "./relations.ts";
import { isAssessmentSummaryRow } from "./row-guards.ts";
import {
  MATERIAL_NAME_FALLBACK,
  cleanMaterialLabel,
} from "./material-label.ts";
import type {
  AssessmentSummaryRow,
  ReportSnapshotData,
  SnapshotAspect,
} from "./supabase-rows.ts";

export type MaterialRecapVersion = {
  id: string;
  name: string;
  version: number;
  typeName?: string | null;
};

export type MaterialRecapItem = {
  versionId: string;
  label: string;
  score: number | null;
  status: "final" | "provisional";
  /** Coverages lengkap sehingga materi boleh ikut finalisasi gabungan. */
  ready: boolean;
  aspects: { name: string; score: number | null }[];
};

type FinalSnapshot = {
  rubric_version_ids: string[] | null;
  snapshot_data: ReportSnapshotData | null;
};

// Label materi adalah nama per kegiatan itu sendiri (`rubric_materials.name`),
// bukan awalan versi. Snapshot gabungan lama yang masih berlabel
// "Pelatihan v1 · ..." dibersihkan di lapisan tampilan (lib/material-label.ts),
// bukan dengan menulis ulang snapshot_data.
const labelOf = (version: MaterialRecapVersion) =>
  cleanMaterialLabel(version.name) || MATERIAL_NAME_FALLBACK;

function aspectScore(aspect: SnapshotAspect): number | null {
  if (typeof aspect.scoreOutOf100 === "number") return aspect.scoreOutOf100;
  if (typeof aspect.score_out_of_100 === "number")
    return aspect.score_out_of_100;
  if (typeof aspect.score === "number") return aspect.score * 20;
  return null;
}

function fromSnapshot(
  version: MaterialRecapVersion,
  finals: FinalSnapshot[],
): MaterialRecapItem | null {
  for (const snapshot of finals) {
    const versionIds = snapshot.rubric_version_ids ?? [];
    if (!versionIds.includes(version.id)) continue;
    const data = snapshot.snapshot_data;
    // Snapshot gabungan memuat semua versi rubrik, tetapi angkanya adalah
    // nilai akhir gabungan. Untuk satu materi, pakai entri materi di dalam
    // snapshot itu; tanpa entri, jangan klaim materi ini final dari sana.
    if (data?.aggregationMode === "material_average") {
      const entry = (data.materialScores ?? []).find(
        (item) => item.versionId === version.id,
      );
      if (!entry) continue;
      return {
        versionId: version.id,
        label: labelOf(version),
        score: entry.score,
        status: "final",
        ready: entry.ready ?? false,
        aspects: entry.aspects.map((aspect) => ({
          name: aspect.name.trim() || "Aspek",
          score: aspect.score,
        })),
      };
    }
    return {
      versionId: version.id,
      label: labelOf(version),
      score:
        typeof data?.overall?.score === "number"
          ? Number(data.overall.score)
          : null,
      status: "final",
      ready: true,
      aspects: (Array.isArray(data?.aspects) ? data.aspects : []).map(
        (aspect) => ({
          name: String(
            aspect.aspectName ?? aspect.aspect_name ?? "Aspek",
          ).trim(),
          score: aspectScore(aspect),
        }),
      ),
    };
  }
  return null;
}

/**
 * Rekap satu baris per versi rubrik Pelatihan. Versi yang sudah punya snapshot
 * Published memakai angka final; sisanya dihitung dari agregat penilaian dan
 * diberi status sementara. Aspek Peribadahan tidak disatukan dengan aspek umum.
 */
export function buildMaterialRecap({
  summaryRows,
  versions,
  minimumCoverage,
  finalSnapshots,
}: {
  summaryRows: unknown[];
  versions: MaterialRecapVersion[];
  minimumCoverage: number;
  finalSnapshots: FinalSnapshot[];
}): MaterialRecapItem[] {
  const rows = asRows<AssessmentSummaryRow>(
    summaryRows,
    isAssessmentSummaryRow,
  );
  return versions.map((version) => {
    const final = fromSnapshot(version, finalSnapshots);
    if (final) return final;

    const scoped = rows.filter(
      (row) =>
        row.assessment_scope_key === `session:${version.id}` ||
        (row.assessment_scope === "cross_session" &&
          Array.isArray(row.source_rubric_version_ids) &&
          row.source_rubric_version_ids.includes(version.id)),
    );
    const { planned, aggregates } = buildEvaluationPlan(scoped, {
      keyPrefix: "material-recap",
    });
    const aspects = calculateAspectAggregates(
      planned,
      aggregates,
      minimumCoverage,
    );
    const overall = calculateOverallScore(aspects);
    return {
      versionId: version.id,
      label: labelOf(version),
      score: overall.score,
      status: "provisional" as const,
      ready: overall.status === "ready_for_collective_evaluation",
      aspects: aspects.map((aspect) => ({
        name: aspect.aspectName.trim() || "Aspek",
        score: aspect.scoreOutOf100,
      })),
    };
  });
}
