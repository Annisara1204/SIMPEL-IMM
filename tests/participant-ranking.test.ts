import assert from "node:assert/strict";
import test from "node:test";
import {
  buildParticipantRanking,
  type RankingMaterial,
  type RankingSnapshot,
} from "../lib/participant-ranking.ts";

const materials: RankingMaterial[] = [
  { name: "AIIK", versionId: "v1", version: 1 },
  { name: "IMM", versionId: "v2", version: 1 },
];

function snapshot(
  participantId: string,
  versionId: string,
  score: number | null,
  finalizedAt: string | null = "2026-11-28T00:00:00Z",
): RankingSnapshot {
  return {
    participant_id: participantId,
    rubric_version_ids: [versionId],
    finalized_at: finalizedAt,
    snapshot_data: score === null ? null : { overall: { score } },
  };
}

test("peringkat memakai rata-rata nilai materi dan diurutkan menurun", () => {
  const result = buildParticipantRanking({
    participants: [
      { id: "p1", display_name: "Peserta 01", commissariat: "PK A" },
      { id: "p2", display_name: "Peserta 02", commissariat: "PK B" },
    ],
    materials,
    snapshots: [
      snapshot("p1", "v1", 80),
      snapshot("p1", "v2", 60),
      snapshot("p2", "v1", 40),
      snapshot("p2", "v2", 50),
    ],
  });
  assert.deepEqual(
    result.rows.map((row) => [row.displayName, row.average, row.rank]),
    [
      ["Peserta 01", 70, 1],
      ["Peserta 02", 45, 2],
    ],
  );
  assert.equal(result.excluded, 0);
});

test("snapshot sementara dan nilai kosong tidak masuk peringkat", () => {
  const result = buildParticipantRanking({
    participants: [{ id: "p1", display_name: "Peserta 01" }],
    materials,
    snapshots: [snapshot("p1", "v1", 80, null), snapshot("p1", "v2", null)],
  });
  assert.equal(result.rows.length, 0);
  assert.equal(result.excluded, 1);
});

test("peserta dengan satu materi tidak masuk syarat minimum", () => {
  const result = buildParticipantRanking({
    participants: [
      { id: "p1", display_name: "Peserta 01" },
      { id: "p2", display_name: "Peserta 02" },
    ],
    materials,
    snapshots: [snapshot("p1", "v1", 90), snapshot("p2", "v1", 70)],
  });
  assert.equal(result.rows.length, 0);
  assert.equal(result.excluded, 2);
});

test("nilai sama mendapat peringkat yang sama", () => {
  const result = buildParticipantRanking({
    participants: [
      { id: "p1", display_name: "Budi" },
      { id: "p2", display_name: "Andi" },
      { id: "p3", display_name: "Siti" },
    ],
    materials,
    snapshots: [
      snapshot("p1", "v1", 80),
      snapshot("p1", "v2", 80),
      snapshot("p2", "v1", 80),
      snapshot("p2", "v2", 80),
      snapshot("p3", "v1", 40),
      snapshot("p3", "v2", 40),
    ],
  });
  assert.deepEqual(
    result.rows.map((row) => [row.displayName, row.rank]),
    [
      ["Andi", 1],
      ["Budi", 1],
      ["Siti", 3],
    ],
  );
});

test("versi terbesar dipakai bila satu materi punya dua versi aktif", () => {
  const result = buildParticipantRanking({
    participants: [{ id: "p1", display_name: "Peserta 01" }],
    materials: [
      { name: "AIIK", versionId: "v1", version: 1 },
      { name: "AIIK", versionId: "v2", version: 2 },
      { name: "IMM", versionId: "v3", version: 1 },
    ],
    snapshots: [
      snapshot("p1", "v1", 10),
      snapshot("p1", "v2", 80),
      snapshot("p1", "v3", 60),
    ],
  });
  assert.equal(result.rows[0].average, 70);
  assert.equal(result.rows[0].materials, 2);
});

test("beberapa snapshot final untuk satu materi dirata-ratakan", () => {
  const result = buildParticipantRanking({
    participants: [{ id: "p1", display_name: "Peserta 01" }],
    materials,
    snapshots: [
      snapshot("p1", "v1", 80),
      snapshot("p1", "v1", 60),
      snapshot("p1", "v2", 60),
    ],
  });
  assert.equal(result.rows[0].average, 65);
});
