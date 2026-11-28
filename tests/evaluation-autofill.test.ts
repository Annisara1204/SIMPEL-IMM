import assert from "node:assert/strict";
import test from "node:test";
import {
  AUTOFILL_MARKER,
  buildAutofillSuggestions,
  stripAutofillMarker,
  type AutofillInput,
} from "../lib/evaluation-autofill.ts";

const base: AutofillInput = {
  aspectAggregates: [
    { aspectName: "Disiplin", score: 4.5 },
    { aspectName: "Intelektualitas", score: 2.4 },
  ],
  indicatorAggregates: [
    { indicatorId: "i1", average: 2 },
    { indicatorId: "i2", average: 4.5 },
    { indicatorId: "i3", average: null },
  ],
  indicatorNames: new Map([
    ["i1", "Keaktifan diskusi"],
    ["i2", "Ketepatan waktu"],
  ]),
  moderationNotes: [
    {
      reason: "Selisih dua poin",
      outcome: "Dipertahankan rata-rata",
      additionalNotes: "Sudah dibahas",
    },
  ],
  approvedRecommendation:
    "Draf otomatis untuk indikator dengan rata-rata di bawah 3/5.",
  approvedEvidenceSummary: "Peserta aktif menyampaikan pendapat.",
  overallStatus: "ready_for_collective_evaluation",
};

test("kekuatan dan area pengembangan memakai nama aspek/indikator tanpa klaim karakter", () => {
  const result = buildAutofillSuggestions(base);
  assert.ok(result.strengths.includes("Disiplin"));
  assert.ok(result.developmentAreas.includes("Keaktifan diskusi"));
  assert.ok(!result.developmentAreas.includes("2/5"));
  assert.ok(!result.strengths.includes("karakter"));
});

test("bukti pendukung dan rekomendasi berasal dari data yang sudah disetujui", () => {
  const result = buildAutofillSuggestions(base);
  assert.ok(result.evidenceReferences.includes(base.approvedEvidenceSummary!));
  assert.ok(
    result.recommendationSummary.includes(base.approvedRecommendation!),
  );
});

test("catatan pembahasan hanya menggabungkan catatan moderasi yang ada", () => {
  const result = buildAutofillSuggestions(base);
  for (const part of [
    "Selisih dua poin",
    "Dipertahankan rata-rata",
    "Sudah dibahas",
  ])
    assert.ok(result.discussionNotes.includes(part));
  const empty = buildAutofillSuggestions({ ...base, moderationNotes: [] });
  assert.equal(empty.discussionNotes, "");
});

test("kesimpulan kolektif memuat ringkasan dan penanda draf, bukan keputusan", () => {
  const result = buildAutofillSuggestions(base);
  assert.ok(result.collectiveSummary.includes(AUTOFILL_MARKER));
  assert.ok(result.collectiveSummary.includes("2 indikator berskor"));
  assert.ok(!result.collectiveSummary.includes("Lulus"));
});

test("kolom tanpa sumber tetap kosong", () => {
  const result = buildAutofillSuggestions({
    ...base,
    approvedEvidenceSummary: null,
    approvedRecommendation: null,
    indicatorAggregates: [],
    aspectAggregates: [],
  });
  assert.equal(result.evidenceReferences, "");
  assert.equal(result.recommendationSummary, "");
  assert.equal(result.strengths, "");
  assert.equal(result.developmentAreas, "");
});

test("penanda draf dihapus saat disimpan", () => {
  assert.equal(
    stripAutofillMarker(`${AUTOFILL_MARKER}Teks siap pakai.`),
    "Teks siap pakai.",
  );
  assert.equal(stripAutofillMarker("Teks koordinator."), "Teks koordinator.");
});
