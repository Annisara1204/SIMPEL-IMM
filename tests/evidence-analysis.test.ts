import assert from "node:assert/strict";
import test from "node:test";
import {
  buildRubricCodes,
  codebookHash,
  type RubricCodeInput,
} from "../lib/evidence-analysis-codebook.ts";
import {
  analyzeEvidence,
  buildParticipantDraft,
  excerptAround,
  normalizeText,
  redactNames,
  tokenize,
  type EvidenceItem,
} from "../lib/evidence-analysis.ts";

const aspects: RubricCodeInput[] = [
  {
    id: "a1",
    name: "Kedisiplinan dan Tanggung Jawab",
    kind: "aspect",
    position: 1,
  },
  {
    id: "i1",
    name: "Keaktifan dalam diskusi",
    kind: "indicator",
    position: 1,
  },
];
const codes = buildRubricCodes(aspects);

function item(
  text: string,
  overrides: Partial<EvidenceItem> = {},
): EvidenceItem {
  return {
    ratingId: "r1",
    participantId: "p1",
    participantName: "Ali",
    studentNumber: "2024001",
    observerName: "Observer A",
    indicatorId: "i1",
    text,
    ...overrides,
  };
}

test("normalisasi membuang tanda baca dan kata umum", () => {
  assert.equal(
    normalizeText("Sangat Aktif, mengikuti diskusi!"),
    "sangat aktif mengikuti diskusi",
  );
  assert.deepEqual(tokenize("Dalam diskusi yang aktif"), ["diskusi", "aktif"]);
});

test("kutipan adalah potongan asli dan dipotong di batas kata", () => {
  const text = "Ali terlihat aktif dalam diskusi kelompok dengan baik.";
  const excerpt = excerptAround(text, "aktif");
  assert.ok(excerpt);
  assert.ok(text.includes(excerpt!), "kutipan harus ada di teks sumber");
  assert.ok(
    !excerpt!.endsWith("d"),
    "kutipan tidak boleh terputus di tengah kata",
  );
  assert.ok(excerpt!.length <= 240);
});

test("kode kanonik tidak uncertain, sinonim uncertain, tanpa kecocokan masuk lainnya", () => {
  const recap = analyzeEvidence(
    [
      item("Keaktifan dalam diskusi terlihat jelas."),
      item("Sering nyatet materi.", { ratingId: "r2" }),
      item("Hadir tepat waktu.", { ratingId: "r3" }),
      item("Kursi di ruangan itu berwarna biru.", { ratingId: "r4" }),
    ],
    codes,
  );
  const active = recap.codes.find((code) => code.code === "indicator:i1");
  const discipline = recap.codes.find((code) => code.code === "aspect:a1");
  assert.ok(active, "kode indikator harus cocok");
  assert.ok(discipline, "kode aspek harus cocok");
  assert.equal(recap.matchedCount, 3);
  assert.equal(recap.unmatchedCount, 1);
  assert.ok(
    recap.quotes.some((q) => q.code === "indicator:i1" && !q.uncertain),
  );
  assert.ok(recap.quotes.some((q) => q.code === "indicator:i1" && q.uncertain));
});

test("redaksi nama memakai token utuh dan tidak merusak nama bertumpang tindih", () => {
  const result = redactNames(
    "Ali dan Alif hadir. NIM 2024001 sudah dicek.",
    ["Ali"],
    "2024001",
  );
  assert.ok(result.redacted);
  assert.ok(result.text.includes("[Peserta] dan Alif"));
  assert.ok(result.text.includes("[NIM]"));
});

test("draf tidak memuat skor, keputusan, atau klaim karakter", () => {
  const recap = analyzeEvidence(
    [item("Aktif dalam diskusi dan nyatet materi.")],
    codes,
  );
  const draft = buildParticipantDraft("p1", recap);
  assert.ok(draft.includes("Draf otomatis"));
  assert.ok(draft.includes("belum disetujui"));
  assert.ok(!/(?:^|\s)(?:[1-5]\/5|Lulus|Tidak Lulus|karakter)/i.test(draft));
});

test("hash berubah saat versi rubrik atau nama rubrik berubah", () => {
  const other = buildRubricCodes([
    ...aspects.slice(0, 1),
    { id: "i2", name: "Keterlibatan kelompok", kind: "indicator", position: 1 },
  ]);
  assert.notEqual(codebookHash("v1", codes), codebookHash("v2", codes));
  assert.notEqual(codebookHash("v1", codes), codebookHash("v1", other));
});

test("analisis deterministik untuk input yang sama", () => {
  const items = [item("Aktif dalam diskusi, Ali nyatet materi.")];
  assert.deepEqual(
    analyzeEvidence(items, codes),
    analyzeEvidence(items, codes),
  );
});
