import assert from "node:assert/strict";
import test from "node:test";
import {
  AUTOFILL_MARKER,
  buildAutofillSuggestions,
  planAutofillUpdates,
  stripAutofillMarker,
  stripAutofillMarkers,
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
  rawEvidence: [{ observerName: "Observer A", evidence: "Aktif berdiskusi." }],
  lowIndicators: [
    {
      indicatorId: "i1",
      indicatorName: "Keaktifan diskusi",
      aspectName: "Partisipasi",
      scopeKey: "session:v1",
      score: 2,
    },
  ],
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
  assert.ok(empty.discussionNotes.includes("Belum ada catatan moderasi"));
});

test("kesimpulan kolektif memuat ringkasan dan penanda draf, bukan keputusan", () => {
  const result = buildAutofillSuggestions(base);
  assert.ok(result.collectiveSummary.includes(AUTOFILL_MARKER));
  assert.ok(result.collectiveSummary.includes("2 indikator berskor"));
  assert.ok(!result.collectiveSummary.includes("Lulus"));
});

test("kolom tanpa sumber tetap terisi dengan teks status yang jujur", () => {
  const result = buildAutofillSuggestions({
    ...base,
    approvedEvidenceSummary: null,
    approvedRecommendation: null,
    rawEvidence: [],
    lowIndicators: [],
    moderationNotes: [],
    indicatorAggregates: [],
    aspectAggregates: [],
  });
  assert.ok(result.evidenceReferences.includes("Belum ada bukti tertulis"));
  assert.ok(result.recommendationSummary.includes("Belum ada nilai indikator"));
  assert.ok(result.discussionNotes.includes("Belum ada catatan moderasi"));
  assert.ok(result.strengths.includes("Belum ada aspek"));
  assert.ok(result.developmentAreas.includes("Belum ada nilai indikator"));
  for (const value of Object.values(result)) assert.ok(value.length > 0);
});

test("bukti mentah Observer dipakai bila belum ada draf tersetujui", () => {
  const result = buildAutofillSuggestions({
    ...base,
    approvedEvidenceSummary: null,
    rawEvidence: Array.from({ length: 35 }, (_, index) => ({
      observerName: `Observer ${index + 1}`,
      evidence: `Bukti ${index + 1}`,
    })),
  });
  const lines = result.evidenceReferences.split("\n");
  assert.equal(lines.length, 30);
  assert.ok(lines[0].includes("Observer 1: Bukti 1"));
});

test("rekomendasi deterministik dipakai bila belum ada yang disetujui", () => {
  const result = buildAutofillSuggestions({
    ...base,
    approvedRecommendation: null,
  });
  assert.ok(result.recommendationSummary.includes("Keaktifan diskusi"));
  assert.ok(!result.recommendationSummary.includes("2/5"));
});

test("penanda draf dihapus saat disimpan", () => {
  assert.equal(
    stripAutofillMarker(`${AUTOFILL_MARKER}Teks siap pakai.`),
    "Teks siap pakai.",
  );
  assert.equal(stripAutofillMarker("Teks koordinator."), "Teks koordinator.");
});

test("draf baru yang kosong menerima seluruh saran", () => {
  const suggestions = buildAutofillSuggestions(base);
  assert.deepEqual(planAutofillUpdates({}, suggestions), {
    strengths: suggestions.strengths,
    development_areas: suggestions.developmentAreas,
    discussion_notes: suggestions.discussionNotes,
    collective_summary: suggestions.collectiveSummary,
    recommendation_summary: suggestions.recommendationSummary,
    evidence_references: [suggestions.evidenceReferences],
  });
});

test("teks koordinator tidak ditimpa saat draf dibuat otomatis", () => {
  const suggestions = buildAutofillSuggestions(base);
  const updates = planAutofillUpdates(
    {
      strengths: "Catatan koordinator",
      evidence_references: ["Bukti lama"],
    },
    suggestions,
  );
  assert.equal(updates.strengths, undefined);
  assert.equal(updates.evidence_references, undefined);
  assert.equal(updates.development_areas, suggestions.developmentAreas);
});

test("referensi bukti dipisah per baris dan dibatasi", () => {
  const references = Array.from({ length: 35 }, (_, i) => `Bukti ${i + 1}`);
  const updates = planAutofillUpdates(
    {},
    { evidenceReferences: `  ${references[0]}  \n\n${references[1]}\n` },
  );
  assert.deepEqual(updates.evidence_references, ["Bukti 1", "Bukti 2"]);
  const limited = planAutofillUpdates(
    {},
    { evidenceReferences: references.join("\n") },
  );
  assert.equal(limited.evidence_references?.length, 30);
});

test("tanpa saran tidak ada kolom yang diubah", () => {
  assert.deepEqual(planAutofillUpdates({}, {}), {});
});

test("penanda pada bukti pendukung ikut dibuang saat disimpan", () => {
  assert.deepEqual(
    stripAutofillMarkers([
      `${AUTOFILL_MARKER}Peserta aktif.`,
      "Catatan koordinator.",
    ]),
    ["Peserta aktif.", "Catatan koordinator."],
  );
});
