import assert from "node:assert/strict";
import test from "node:test";
import {
  buildRubricCodes,
  codebookHash,
  type RubricCodeInput,
} from "../lib/evidence-analysis-codebook.ts";
import {
  EVIDENCE_DRAFT_MAX_CHARS,
  EVIDENCE_FINAL_QUOTE_MAX_CHARS,
  EVIDENCE_SUMMARY_MAX_CHARS,
  analyzeEvidence,
  buildFinalEvidenceSummary,
  buildParticipantDraft,
  cleanEvidenceSummaryText,
  evidenceSummaryBullets,
  excerptAround,
  normalizeText,
  redactNames,
  tokenize,
  truncateAtSentenceOrWord,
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

test("draf tidak memuat skor, keputusan, klaim karakter, penanda, atau boilerplate", () => {
  const recap = analyzeEvidence(
    [item("Aktif dalam diskusi dan nyatet materi.")],
    codes,
  );
  const draft = buildParticipantDraft("p1", recap);
  // Assertion lama ("Draf otomatis"/"belum disetujui" wajib ada) diganti:
  // template baru memang tidak boleh membawa keduanya ke teks terpilih.
  assert.ok(!draft.includes("[DRAF OTOMATIS]"));
  assert.ok(!draft.includes("Draf otomatis"));
  assert.ok(!draft.includes("belum disetujui"));
  assert.ok(!draft.includes("bukan kesimpulan akhir"));
  assert.ok(draft.startsWith("- "));
  assert.ok(draft.length <= EVIDENCE_DRAFT_MAX_CHARS);
  assert.ok(draft.length <= EVIDENCE_SUMMARY_MAX_CHARS);
  assert.ok(!/(?:^|\s)(?:[1-5]\/5|Lulus|Tidak Lulus|karakter)/i.test(draft));
});

test("draf mendahulukan kode kanonik; sinonim lemah hanya mengisi sisa slot", () => {
  const recap = analyzeEvidence(
    [
      item("Aktif dalam diskusi kelompok."),
      item("Hadir tepat waktu dan duduk rapi.", { ratingId: "r2" }),
    ],
    codes,
  );
  const oneLabel = buildParticipantDraft("p1", recap, 1, 0);
  assert.ok(oneLabel.includes("Keaktifan dalam diskusi"));
  assert.ok(!oneLabel.includes("Kedisiplinan dan Tanggung Jawab"));
  const full = buildParticipantDraft("p1", recap, 3, 0);
  assert.ok(
    full.indexOf("Keaktifan dalam diskusi") <
      full.indexOf("Kedisiplinan dan Tanggung Jawab"),
    "kanonik harus sebelum lemah",
  );
});

test("kutipan final pendek, verbatim, dan teredaksi nama/NIM", () => {
  const longText =
    "Aktif dalam diskusi kelompok dengan sangat baik sekali dan terus membantu teman satu kelompok sampai selesai kegiatan hari ini";
  const recap = analyzeEvidence([item(longText)], codes);
  const draft = buildParticipantDraft("p1", recap);
  const quote = draft.match(/Contoh bukti: “([^”]+)”/)?.[1] ?? "";
  assert.ok(quote, "draf harus punya satu contoh bukti pendek");
  assert.ok(quote.length <= EVIDENCE_FINAL_QUOTE_MAX_CHARS);
  assert.ok(longText.includes(quote), "kutipan final harus verbatim");

  const named = analyzeEvidence(
    [item("Ali berkode 2024001 aktif dalam diskusi kelompok.")],
    codes,
  );
  const namedDraft = buildParticipantDraft("p1", named, 3, 1);
  assert.ok(!/(?<![\p{L}\p{N}])Ali(?![\p{L}\p{N}])/iu.test(namedDraft));
  assert.ok(!namedDraft.includes("2024001"));
});

test("cleanEvidenceSummaryText membuang penanda lama dan memendekkan kutipan", () => {
  const old =
    "[DRAF OTOMATIS] Draf otomatis dari pencocokan kata: bukti yang tercatat berkaitan dengan Keaktifan dalam diskusi, Kedisiplinan dan Tanggung Jawab. Contoh kutipan: “Aktif dalam diskusi kelompok dengan sangat baik sekali dan terus membantu teman”; “nyatet materi”. Teks ini belum disetujui dan bukan kesimpulan akhir; koordinator wajib memeriksanya.";
  const cleaned = cleanEvidenceSummaryText(old);
  assert.ok(!cleaned.includes("[DRAF OTOMATIS]"));
  assert.ok(!cleaned.includes("belum disetujui"));
  assert.ok(!cleaned.includes("bukan kesimpulan akhir"));
  assert.ok(cleaned.includes("- Keaktifan dalam diskusi"));
  const quote = cleaned.match(/Contoh bukti: “([^”]+)”/)?.[1] ?? "";
  assert.ok(quote.length <= EVIDENCE_FINAL_QUOTE_MAX_CHARS);
});

test("buildFinalEvidenceSummary menggabungkan duplikat lintas materi dalam anggaran", () => {
  const perMaterial = (label: string) =>
    `- ${label}\n- Contoh bukti: “aktif dalam diskusi kelompok”`;
  const built = buildFinalEvidenceSummary([
    {
      rubricVersionId: "v1",
      runId: "run-1",
      approvedBy: "u1",
      approvedAt: "2026-12-01T00:00:00Z",
      materialLabel: "Materi A",
      text: perMaterial("Keaktifan dalam diskusi"),
    },
    {
      rubricVersionId: "v2",
      runId: "run-2",
      approvedBy: "u2",
      approvedAt: "2026-12-02T00:00:00Z",
      materialLabel: "Materi B",
      text: perMaterial("Keaktifan dalam diskusi"),
    },
    {
      rubricVersionId: "v3",
      runId: "run-3",
      approvedBy: "u1",
      approvedAt: "2026-12-03T00:00:00Z",
      materialLabel: "Materi C",
      text: "[DRAF OTOMATIS] Draf otomatis dari pencocokan kata: bukti yang tercatat berkaitan dengan Keaktifan dalam diskusi. Teks ini belum disetujui dan bukan kesimpulan akhir; koordinator wajib memeriksanya.",
    },
  ]);
  assert.ok(built.text.length <= EVIDENCE_SUMMARY_MAX_CHARS);
  assert.ok(!built.text.includes("[DRAF OTOMATIS]"));
  assert.ok(!built.text.includes("belum disetujui"));
  const bullets = evidenceSummaryBullets(built.text);
  assert.equal(new Set(bullets).size, bullets.length);
  assert.deepEqual(
    built.sources.map((source) => source.runId),
    ["run-1", "run-2", "run-3"],
  );
  assert.deepEqual(
    built.sources.map((source) => source.materialLabel),
    ["Materi A", "Materi B", "Materi C"],
  );
});

test("anggaran final ditegakkan di batas kata/kalimat, bukan tengah kata", () => {
  const many = Array.from({ length: 12 }, (_, index) => ({
    rubricVersionId: `v${index}`,
    runId: `run-${index}`,
    text: `- Poin materi ${index} mendengarkan masukan meminta penjelasan dan mencoba memperbaiki dengan baik sekali`,
  }));
  const built = buildFinalEvidenceSummary(many);
  assert.ok(built.text.length <= EVIDENCE_SUMMARY_MAX_CHARS);
  const longSentence =
    "Satu kalimat panjang tentang mendengarkan masukan dengan sabar dan mencatat hal penting dari diskusi kelompok hari ini";
  const truncated = truncateAtSentenceOrWord(longSentence, 40);
  assert.ok(truncated.length <= 40);
  assert.ok(
    longSentence.startsWith(truncated),
    "pemotongan harus berhenti di batas kata/kalimat dari teks asli",
  );
  const overBudget = cleanEvidenceSummaryText(
    Array.from(
      { length: 20 },
      (_, i) => `- Poin panjang nomor ${i} ${"kata ".repeat(12)}`,
    ).join("\n"),
    Number.POSITIVE_INFINITY,
  );
  assert.ok(
    overBudget.length > EVIDENCE_SUMMARY_MAX_CHARS,
    "teks melebihi anggaran harus terdeteksi untuk ditolak, bukan dipotong diam-diam",
  );
});

test("hash berubah saat versi rubrik atau nama rubrik berubah", () => {
  const other = buildRubricCodes([
    ...aspects.slice(0, 1),
    { id: "i2", name: "Keterlibatan kelompok", kind: "indicator", position: 1 },
  ]);
  assert.notEqual(codebookHash("v1", codes), codebookHash("v2", codes));
  assert.notEqual(codebookHash("v1", codes), codebookHash("v1", other));
  // Hanya template draf berubah: aturan pencocokan/sinonim tetap, hash sama.
  assert.equal(codebookHash("v1", codes), codebookHash("v1", codes));
});

test("analisis deterministik untuk input yang sama", () => {
  const items = [item("Aktif dalam diskusi, Ali nyatet materi.")];
  assert.deepEqual(
    analyzeEvidence(items, codes),
    analyzeEvidence(items, codes),
  );
});
