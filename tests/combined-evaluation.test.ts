import assert from "node:assert/strict";
import test from "node:test";
import { buildCombinedEvaluation } from "../lib/combined-evaluation.ts";
import type { MaterialRecapItem } from "../lib/material-recap.ts";
import type { AssessmentSummaryRow } from "../lib/supabase-rows.ts";

const AIK = "11111111-1111-4111-8111-111111111111";
const PERIBADAHAN = "22222222-2222-4222-8222-222222222222";
const PARTICIPANT = "33333333-3333-4333-8333-333333333333";
function recap(
  versionId: string,
  label: string,
  score: number | null,
  aspectName: string,
  ready = true,
): MaterialRecapItem {
  return {
    versionId,
    label,
    score,
    status: "provisional",
    ready,
    aspects: [{ name: aspectName, score: score === null ? null : score }],
  };
}

function row(
  versionId: string,
  indicatorId: string,
  average: number | null,
): AssessmentSummaryRow {
  return {
    participant_id: PARTICIPANT,
    indicator_id: indicatorId,
    assessment_scope: "session",
    assessment_scope_key: `session:${versionId}`,
    source_rubric_version_ids: null,
    average_score: average,
    valid_rating_count: average === null ? 0 : 1,
    minimum_score: average,
    maximum_score: average,
    score_range: 0,
    not_observed_count: 0,
    pending_count: 0,
    review_status: "normal",
    aspect_id: "aspect-1",
    aspect_name: "Komunikasi",
    aspect_weight: 100,
    indicator_weight: 100,
  };
}

test("nilai akhir gabungan adalah rata-rata materi dan memasukkan Peribadahan", () => {
  const result = buildCombinedEvaluation({
    participantId: PARTICIPANT,
    recaps: [
      recap(AIK, "Pelatihan v1 · AIK", 60, "Komunikasi"),
      recap(PERIBADAHAN, "Pelatihan v1 · Peribadahan", 80, "Nilai Hafalan"),
    ],
    summaryRows: [row(AIK, "i1", 3), row(PERIBADAHAN, "i2", 4)],
  });
  assert.equal(result.aggregationMode, "material_average");
  assert.equal(result.overall?.score, 70);
  assert.equal(result.overall?.status, "ready_for_collective_evaluation");
  assert.deepEqual(
    result.aspects?.map((aspect) => aspect.aspectName),
    ["Komunikasi", "Nilai Hafalan"],
  );
  assert.equal(result.materialScores?.length, 2);
  assert.equal(result.indicators?.length, 2);
  // Label snapshot baru adalah nama bersih; bentuk lama "Pelatihan v1 · ..."
  // dari pemanggil mana pun dibersihkan oleh pembangun gabungan.
  assert.deepEqual(
    result.materialScores?.map((item) => item.label),
    ["AIK", "Peribadahan"],
  );
});

test("materi tanpa penilaian tidak menurunkan rata-rata", () => {
  const result = buildCombinedEvaluation({
    participantId: PARTICIPANT,
    recaps: [
      recap(AIK, "Pelatihan v1 · AIK", 60, "Komunikasi"),
      recap(
        PERIBADAHAN,
        "Pelatihan v1 · Peribadahan",
        null,
        "Nilai Hafalan",
        false,
      ),
    ],
    summaryRows: [row(AIK, "i1", 3)],
  });
  assert.equal(result.overall?.score, 60);
  assert.equal(result.overall?.status, "ready_for_collective_evaluation");
  assert.equal(result.materialScores?.[1].score, null);
});

test("belum ada nilai apa pun membuat hasil sementara", () => {
  const result = buildCombinedEvaluation({
    participantId: PARTICIPANT,
    recaps: [recap(AIK, "Pelatihan v1 · AIK", null, "Komunikasi", false)],
    summaryRows: [],
  });
  assert.equal(result.overall?.score, null);
  assert.equal(result.overall?.status, "provisional");
  assert.ok(result.overall?.reasons?.length);
});
