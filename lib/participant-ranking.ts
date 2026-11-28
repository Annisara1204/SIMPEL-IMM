import type { ReportSnapshotData } from "./supabase-rows.ts";

export type RankingParticipant = {
  id: string;
  display_name: string;
  commissariat?: string | null;
};

export type RankingMaterial = {
  name: string;
  versionId: string;
  version: number;
};

export type RankingSnapshot = {
  participant_id: string;
  snapshot_data: ReportSnapshotData | null;
  rubric_version_ids: string[] | null;
  finalized_at: string | null;
};

export type RankingRow = {
  rank: number;
  participantId: string;
  displayName: string;
  commissariat: string;
  average: number;
  materials: number;
};

/**
 * Peringkat peserta dari rata-rata nilai materi yang sudah final.
 *
 * Sumbernya snapshot final, bukan agregasi sementara. Bila satu materi punya
 * beberapa versi aktif, versi terbesar yang dipakai, mengikuti aturan tabel
 * rekap Pelatihan. Nilai material adalah rata-rata sederhana dari seluruh
 * snapshot final peserta untuk versi itu; nilai akhir adalah rata-rata
 * sederhana dari nilai material yang tersedia. Peringkat yang sama mendapat
 * nomor yang sama (peringkat kompetisi).
 */
export function buildParticipantRanking({
  participants,
  materials,
  snapshots,
  minimumMaterials = 2,
}: {
  participants: RankingParticipant[];
  materials: RankingMaterial[];
  snapshots: RankingSnapshot[];
  minimumMaterials?: number;
}): { rows: RankingRow[]; excluded: number } {
  const latestByMaterial = new Map<string, RankingMaterial>();
  for (const material of materials) {
    const name = material.name.trim() || "Materi";
    const current = latestByMaterial.get(name);
    if (!current || material.version > current.version)
      latestByMaterial.set(name, { ...material, name });
  }

  const finalSnapshots = snapshots.filter(
    (snapshot) =>
      snapshot.finalized_at &&
      Array.isArray(snapshot.rubric_version_ids) &&
      snapshot.rubric_version_ids.length > 0,
  );

  const scores = new Map<string, Map<string, number>>();
  for (const [name, material] of latestByMaterial) {
    const grouped = new Map<string, number[]>();
    for (const snapshot of finalSnapshots) {
      if (!snapshot.rubric_version_ids!.includes(material.versionId)) continue;
      const score = snapshot.snapshot_data?.overall?.score;
      if (typeof score !== "number" || !Number.isFinite(score)) continue;
      const group = grouped.get(snapshot.participant_id) ?? [];
      group.push(score);
      grouped.set(snapshot.participant_id, group);
    }
    for (const [participantId, values] of grouped) {
      const materialScore =
        values.reduce((sum, value) => sum + value, 0) / values.length;
      const row = scores.get(participantId) ?? new Map<string, number>();
      row.set(name, materialScore);
      scores.set(participantId, row);
    }
  }

  const candidates = participants
    .map((person) => {
      const values = [...(scores.get(person.id)?.values() ?? [])];
      return {
        participantId: person.id,
        displayName: person.display_name,
        commissariat: (person.commissariat ?? "").trim() || "—",
        materials: values.length,
        average: values.length
          ? values.reduce((sum, value) => sum + value, 0) / values.length
          : null,
      };
    })
    .filter(
      (row): row is Omit<RankingRow, "rank"> & { average: number } =>
        row.average !== null && row.materials >= minimumMaterials,
    )
    .sort(
      (a, b) =>
        b.average - a.average ||
        a.displayName.localeCompare(b.displayName, "id-ID") ||
        a.participantId.localeCompare(b.participantId),
    );

  const rows = candidates.map((row, index) => ({
    ...row,
    rank: index + 1,
    average: row.average,
  }));
  // Peringkat kompetisi: nilai yang sama memakai nomor kemunculan pertama.
  const firstByAverage = new Map<number, number>();
  for (const row of rows)
    if (!firstByAverage.has(row.average))
      firstByAverage.set(row.average, row.rank);
  for (const row of rows) row.rank = firstByAverage.get(row.average)!;

  return {
    rows,
    excluded: participants.length - rows.length,
  };
}
