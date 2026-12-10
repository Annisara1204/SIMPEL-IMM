import assert from "node:assert/strict";
import test from "node:test";
import { createReportPdf, createReportZip } from "../lib/phase7-files.ts";

const sample = {
  participant: {
    display_name: "Peserta Simulasi",
    student_number: "2024001",
    major: "Keperawatan",
    commissariat: "PK IMM Unisa Bandung",
  },
  evaluatorNames: "Observer A, Observer B",
  approverName: "Instruktur MoT",
  approvedAt: "2026-11-27T00:00:00Z",
  event: {
    name: "DAD Simulasi",
    theme: "Kaderisasi",
    organizer: "IMM",
    location: "Bandung",
    starts_on: "2026-10-24",
    ends_on: "2026-10-26",
  },
  snapshotData: {
    schemaVersion: 1,
    aspects: [
      {
        aspectName: "Intelektualitas",
        weight: 25,
        score: 4,
        scoreOutOf100: 80,
      },
    ],
    indicators: [],
    overall: { score: 80 },
    collective: {
      decision: "pass",
      decisionRationale: "Telah memenuhi pertimbangan kolektif.",
      strengths: "Aktif berdiskusi.",
      developmentAreas: "Perlu latihan lanjutan.",
    },
    approvedRecommendations: [],
  },
};

test("PDF rapor menghasilkan struktur PDF dan menampilkan isi utama", async () => {
  const bytes = new Uint8Array(await createReportPdf(sample).arrayBuffer());
  const content = new TextDecoder().decode(bytes);
  assert.ok(content.startsWith("%PDF-1.4"));
  assert.ok(content.includes("DAD Simulasi"));
  assert.ok(content.includes("Intelektualitas"));
  assert.ok(content.endsWith("%%EOF"));
});

test("PDF memakai urutan bagian layout baru dan tidak mengarang status", async () => {
  const content = new TextDecoder().decode(
    new Uint8Array(await createReportPdf(sample).arrayBuffer()),
  );
  const sections = [
    "RAPOR PERKEMBANGAN PESERTA DAD IMM",
    "Laporan hasil pengamatan selama proses Darul Arqam Dasar",
    "Pimpinan Cabang Ikatan Mahasiswa Muhammadiyah Kota Bandung",
    "PROFIL PESERTA",
    "Komisariat/Unit",
    "Nama DAD",
    "RINGKASAN NILAI",
    "RINGKASAN HASIL OBSERVASI",
    "ASPEK PENILAIAN",
    "SKOR \\(1-5\\)",
    "INTERPRETASI",
    "NAMA MATERI",
    "Rata-rata keseluruhan",
    "RINGKASAN PERKEMBANGAN",
    "KEKUATAN UTAMA",
    "AREA PENGEMBANGAN",
    "REKOMENDASI PENDAMPINGAN",
    "Catatan: hasil ini menggambarkan perilaku yang teramati selama DAD",
    "PENGESAHAN",
    "Observer",
    "Penilai",
    "Instruktur",
    "Rapor resmi IMM Observer | halaman",
  ];
  for (const section of sections)
    assert.ok(content.includes(section), `Bagian tidak ditemukan: ${section}`);
  assert.ok(!content.includes("RAPOT DAD KADER"));
  assert.ok(!content.includes("NILAI PER INDIKATOR"));
  assert.ok(!content.includes("FOKUS PENGEMBANGAN"));
  assert.ok(!content.includes("PETA KOMPETENSI ASPEK"));
  assert.ok(content.includes("Belum ada rekomendasi yang disahkan."));
  assert.ok(!content.includes("BOBOT"));
  assert.ok(!content.includes("GAMBAR"));
  assert.ok(!content.includes("FINALIZED"));
  assert.ok(
    content.indexOf("PROFIL PESERTA") < content.indexOf("RINGKASAN NILAI"),
  );
  assert.ok(
    content.indexOf("RINGKASAN HASIL OBSERVASI") <
      content.indexOf("RINGKASAN PERKEMBANGAN"),
  );
});

test("PDF memakai bilah skor dan bar aspek tanpa bagian cakupan", async () => {
  const content = new TextDecoder().decode(
    new Uint8Array(await createReportPdf(sample).arrayBuffer()),
  );
  assert.ok(!content.includes("CAKUPAN PENILAIAN"));
  assert.ok(!content.includes("Indikator direncanakan"));
  for (const label of [
    "Posisi skor pada skala 0-100",
    "Perlu pengembangan",
    "Cukup",
    "Baik",
    "Sangat baik",
    "80.0/100",
    "Intelektualitas",
  ])
    assert.ok(content.includes(label), `Visual tidak ditemukan: ${label}`);
  assert.ok(
    content.indexOf("Posisi skor pada skala 0-100") <
      content.indexOf("ASPEK PENILAIAN"),
  );
});

test("PDF tidak memecah blok pengesahan ke halaman berikutnya", async () => {
  const dense = {
    ...sample,
    snapshotData: {
      ...sample.snapshotData,
      indicators: Array.from({ length: 30 }, (_, index) => ({
        indicatorId: `i${index}`,
        average: 3,
      })),
    },
    materialRecap: Array.from({ length: 10 }, (_, index) => ({
      versionId: `materi-${index}`,
      label: `Materi ${index}`,
      score: null,
      status: "provisional" as const,
      ready: false,
      aspects: [{ name: "Aspek", score: 50 }],
    })),
  };
  const content = new TextDecoder().decode(
    new Uint8Array(await createReportPdf(dense).arrayBuffer()),
  );
  const approval = content.slice(
    content.indexOf("PENGESAHAN"),
    content.indexOf("Instruktur"),
  );
  assert.ok(!approval.includes("Rapor resmi IMM Observer"));
});

test("PDF hanya memuat ringkasan bukti yang sudah disetujui", async () => {
  const withSummary = {
    ...sample,
    snapshotData: {
      ...sample.snapshotData,
      collective: {
        ...sample.snapshotData.collective,
        evidenceSummary: "Ringkasan bukti yang telah diperiksa koordinator.",
        evidenceSummaryApprovedAt: "2026-11-28T00:00:00Z",
      },
    },
  };
  const approved = new TextDecoder().decode(
    new Uint8Array(await createReportPdf(withSummary).arrayBuffer()),
  );
  assert.ok(approved.includes("RINGKASAN BUKTI OBSERVASI"));
  assert.ok(
    approved.indexOf("AREA PENGEMBANGAN") <
      approved.indexOf("RINGKASAN BUKTI OBSERVASI"),
  );
  assert.ok(
    approved.indexOf("RINGKASAN BUKTI OBSERVASI") <
      approved.indexOf("REKOMENDASI PENDAMPINGAN"),
  );

  const unapproved = {
    ...sample,
    snapshotData: {
      ...sample.snapshotData,
      collective: {
        ...sample.snapshotData.collective,
        evidenceSummary: "Teks yang belum disetujui.",
      },
    },
  };
  const content = new TextDecoder().decode(
    new Uint8Array(await createReportPdf(unapproved).arrayBuffer()),
  );
  assert.ok(!content.includes("RINGKASAN BUKTI OBSERVASI"));
});

test("PDF menampilkan bukti sebagai poin, menyatukan teks lama, tanpa boilerplate draf", async () => {
  const oldWall = Array.from(
    { length: 8 },
    () =>
      "[DRAF OTOMATIS] Draf otomatis dari pencocokan kata: bukti yang tercatat berkaitan dengan Keaktifan dalam diskusi. Contoh kutipan: “aktif dalam diskusi kelompok”. Teks ini belum disetujui dan bukan kesimpulan akhir; koordinator wajib memeriksanya.",
  ).join("\n\n");
  const withOldWall = {
    ...sample,
    snapshotData: {
      ...sample.snapshotData,
      collective: {
        ...sample.snapshotData.collective,
        evidenceSummary: oldWall,
        evidenceSummaryApprovedAt: "2026-12-01T00:00:00Z",
      },
    },
  };
  const content = new TextDecoder().decode(
    new Uint8Array(await createReportPdf(withOldWall).arrayBuffer()),
  );
  assert.ok(content.includes("RINGKASAN BUKTI OBSERVASI"));
  assert.ok(content.includes("- Keaktifan dalam diskusi"));
  assert.equal(
    (content.match(/Keaktifan dalam diskusi/g) ?? []).length,
    1,
    "label yang sama lintas materi hanya tampil sekali",
  );
  assert.ok(!content.includes("[DRAF OTOMATIS]"));
  assert.ok(!content.includes("belum disetujui"));
  assert.ok(!content.includes("bukan kesimpulan akhir"));

  const withBullets = {
    ...sample,
    snapshotData: {
      ...sample.snapshotData,
      collective: {
        ...sample.snapshotData.collective,
        evidenceSummary:
          "- Keaktifan dalam diskusi\n- Kedisiplinan dan tanggung jawab",
        evidenceSummaryApprovedAt: "2026-12-01T00:00:00Z",
      },
    },
  };
  const bulletContent = new TextDecoder().decode(
    new Uint8Array(await createReportPdf(withBullets).arrayBuffer()),
  );
  assert.ok(bulletContent.includes("- Keaktifan dalam diskusi"));
  assert.ok(bulletContent.includes("- Kedisiplinan dan tanggung jawab"));
  const pagesOf = (text: string) =>
    Number(text.match(/halaman 1 dari (\d+)/)?.[1] ?? 0);
  assert.equal(
    pagesOf(content),
    pagesOf(bulletContent),
    "dinding teks lama yang disatukan tidak menambah halaman dibanding poin final",
  );
});

test("PDF menampilkan placeholder yang jelas untuk data kosong", async () => {
  const empty = {
    ...sample,
    publishedAt: null,
    snapshotData: {
      schemaVersion: 1,
      aspects: [{ aspectName: "Aspek Kosong" }],
      indicators: [],
      overall: { score: null },
      collective: {},
      approvedRecommendations: [],
    },
  };
  const content = new TextDecoder().decode(
    new Uint8Array(await createReportPdf(empty).arrayBuffer()),
  );
  assert.ok(content.includes("Belum tersedia"));
  assert.ok(content.includes("Belum diterbitkan"));
  assert.ok(content.includes("Belum tercatat"));
  assert.ok(
    content.includes("Belum ada ringkasan perkembangan yang disahkan."),
  );
  assert.ok(!content.includes("0.0/100"));
});

test("PDF menampilkan grafik rata-rata nilai per materi", async () => {
  const withCharts = {
    ...sample,
    snapshotData: {
      ...sample.snapshotData,
      indicators: [
        { indicatorId: "i1", average: 4, validRatings: 2, scope: "session" },
        { indicatorId: "i2", average: 3, validRatings: 2, scope: "session" },
      ],
    },
    indicatorNames: { i1: "Pemahaman materi", i2: "Refleksi" },
    materialHistory: [
      {
        label: "AIK",
        score: 70,
        aspects: [
          { name: "Intelektualitas", score: 40 },
          { name: "Religiusitas", score: 60 },
        ],
      },
      {
        label: "Character Building",
        score: 82,
        aspects: [
          { name: "Intelektualitas", score: 55 },
          { name: "Religiusitas", score: 70 },
        ],
      },
    ],
  };
  const content = new TextDecoder().decode(
    new Uint8Array(await createReportPdf(withCharts).arrayBuffer()),
  );
  for (const section of [
    "LAMPIRAN - GRAFIK DAN REKAP MATERI",
    "GRAFIK RATA-RATA NILAI PER MATERI",
    "70.0/100",
    "82.0/100",
    "Rata-rata 76.0",
    "AIK",
    "Character Building",
    "RINGKASAN PER MATERI",
    "PERUBAHAN",
    "+12.0",
  ])
    assert.ok(content.includes(section), `Bagian tidak ditemukan: ${section}`);
  // Sumbu dan legenda memakai nama asli pada titik yang sama, bukan label
  // posisional "Materi 1"/"M1 = ...".
  assert.ok(!content.includes("Materi 1"), "Sumbu tidak boleh posisional");
  assert.ok(!content.includes("M2 ="), "Legenda tidak boleh posisional");
  assert.ok(content.includes("[3 3] 0 d"), "Garis rata-rata tidak digambar");
});

test("PDF memuat rekap semua materi berlabel status", async () => {
  const withRecap = {
    ...sample,
    materialRecap: [
      {
        versionId: "aik",
        label: "Pelatihan v1 · AIK",
        score: 62,
        status: "final" as const,
        ready: true,
        aspects: [{ name: "Disiplin & tanggung jawab", score: 70 }],
      },
      {
        versionId: "peribadahan",
        label: "Pelatihan v1 · Peribadahan",
        score: 70,
        status: "provisional" as const,
        ready: true,
        aspects: [
          { name: "Nilai Hafalan", score: 60 },
          { name: "Nilai Keibadahan", score: 80 },
        ],
      },
    ],
  };
  const content = new TextDecoder().decode(
    new Uint8Array(await createReportPdf(withRecap).arrayBuffer()),
  );
  for (const section of [
    "REKAP NILAI PER MATERI",
    "AIK",
    "Peribadahan",
    "Nilai Hafalan",
    "Nilai Keibadahan",
    "Sementara",
    "Final",
    "62.0/100",
    "70.0/100",
    "bukan hasil resmi",
  ])
    assert.ok(content.includes(section), `Bagian tidak ditemukan: ${section}`);
  // Fixture memakai label beku lama "Pelatihan v1 · ..."; PDF harus
  // menampilkan nama bersihnya, bukan awalan versi mentah.
  assert.ok(
    !content.includes("Pelatihan v"),
    "Awalan versi lama tidak boleh tampil",
  );
});

test("PDF menggabung perubahan ke rekap materi bila rekap tersedia", async () => {
  const merged = {
    ...sample,
    materialHistory: [
      { label: "AIK", score: 62, aspects: [] },
      { label: "IMM", score: 74, aspects: [] },
    ],
    materialRecap: [
      {
        versionId: "aik",
        label: "Pelatihan v1 · AIK",
        score: 62,
        status: "final" as const,
        ready: true,
        aspects: [{ name: "Disiplin & tanggung jawab", score: 70 }],
      },
      {
        versionId: "imm",
        label: "Pelatihan v1 · IMM",
        score: 74,
        status: "provisional" as const,
        ready: true,
        aspects: [{ name: "Disiplin & tanggung jawab", score: 80 }],
      },
    ],
  };
  const content = new TextDecoder().decode(
    new Uint8Array(await createReportPdf(merged).arrayBuffer()),
  );
  for (const section of [
    "GRAFIK RATA-RATA NILAI PER MATERI",
    "REKAP NILAI PER MATERI",
    "PERUBAHAN",
    "+12.0",
    "Final",
    "Sementara",
  ])
    assert.ok(content.includes(section), `Bagian tidak ditemukan: ${section}`);
  assert.ok(
    !content.includes("RINGKASAN PER MATERI"),
    "Ringkasan per materi tidak boleh tampil bila rekap tersedia",
  );
  assert.ok(
    content.indexOf("GRAFIK RATA-RATA NILAI PER MATERI") <
      content.indexOf("REKAP NILAI PER MATERI"),
  );
});

test("PDF delapan materi simulasi menampilkan nama asli panjang tanpa kode posisional", async () => {
  const names = [
    "AIK",
    "Al-Islam Kemuhammadiyahan",
    "IMM",
    "Peribadahan",
    "Kepemimpinan dan Manajemen Organisasi",
    "Keorganisasian",
    "Filsafat Ilmu",
    "Analisis Sosial",
  ];
  const report = {
    ...sample,
    publishedAt: "2026-12-05T00:00:00Z",
    snapshotData: {
      ...sample.snapshotData,
      aggregationMode: "material_average" as const,
      materialScores: [],
    },
    // Label beku lama pada history dan rekap: keduanya harus dibersihkan
    // ke nama yang sama pada titik yang sama.
    materialHistory: names.map((name, index) => ({
      label: `Pelatihan v1 · ${name}`,
      score: 60 + index,
      aspects: [],
    })),
    materialRecap: names.map((name, index) => ({
      versionId: `v${index}`,
      label: `Pelatihan v1 · ${name}`,
      score: 60 + index,
      status: "final" as const,
      ready: true,
      aspects: [{ name: "Aspek", score: 70 }],
    })),
  };
  const content = new TextDecoder().decode(
    new Uint8Array(await createReportPdf(report).arrayBuffer()),
  );
  for (const name of names)
    assert.ok(content.includes(name), `Nama tidak ditemukan: ${name}`);
  assert.ok(!content.includes("Pelatihan v"), "Awalan versi lama tampil");
  assert.ok(!content.includes("Materi 1"), "Label posisional tampil");
  assert.ok(!content.includes("M1 ="), "Legenda posisional tampil");
  assert.ok(!content.includes("M1 -"), "Tabel cadangan posisional tampil");
});

test("PDF snapshot gabungan Published menandai rekap materi sebagai Final", async () => {
  const withCombined = {
    ...sample,
    publishedAt: "2026-12-05T00:00:00Z",
    snapshotData: {
      ...sample.snapshotData,
      aggregationMode: "material_average" as const,
      materialScores: [],
    },
    materialRecap: [
      {
        versionId: "aik",
        label: "Pelatihan v1 · AIK",
        score: 62,
        status: "provisional" as const,
        ready: true,
        aspects: [{ name: "Disiplin & tanggung jawab", score: 70 }],
      },
    ],
  };
  const content = new TextDecoder().decode(
    new Uint8Array(await createReportPdf(withCombined).arrayBuffer()),
  );
  assert.ok(content.includes("Final"));
  assert.ok(!content.includes("Sementara"));
  assert.ok(
    content.includes(
      "Rekap ini berasal dari snapshot gabungan yang sudah diterbitkan",
    ),
  );
});

test("PDF memakai ringkasan aspek dan materi tanpa radar serta tabel indikator", async () => {
  const withIndicators = {
    ...sample,
    snapshotData: {
      ...sample.snapshotData,
      aspects: [
        { aspectName: "Religiusitas", scoreOutOf100: 80 },
        { aspectName: "Intelektualitas", scoreOutOf100: 70 },
        { aspectName: "Sosial", scoreOutOf100: 60 },
        { aspectName: "Emosional", scoreOutOf100: 50 },
        { aspectName: "Kognitif", scoreOutOf100: 40 },
      ],
      indicators: [
        { indicatorId: "i1", average: 2 },
        { indicatorId: "i2", average: 4.5 },
        { indicatorId: "i3", average: 3.2 },
        { indicatorId: "i4", average: 1.5 },
      ],
    },
    indicatorNames: {
      i1: "Indikator satu",
      i2: "Indikator dua",
      i3: "Indikator tiga",
      i4: "Indikator empat",
    },
  };
  const content = new TextDecoder().decode(
    new Uint8Array(await createReportPdf(withIndicators).arrayBuffer()),
  );
  assert.ok(content.includes("RINGKASAN HASIL OBSERVASI"));
  assert.ok(content.includes("Religiusitas"));
  assert.ok(content.includes("Kognitif"));
  assert.ok(content.includes("Indikator prioritas: Indikator empat"));
  assert.ok(!content.includes("Indikator dua"));
  assert.ok(!content.includes("1.5/5"));
  assert.ok(!content.includes("4.5/5"));
  assert.ok(!content.includes("PETA KOMPETENSI ASPEK"));
  assert.ok(!content.includes("NILAI PER INDIKATOR"));
  assert.ok(!content.includes("FOKUS PENGEMBANGAN"));
});

test("PDF tidak membuat tabel indikator walau daftar indikator panjang", async () => {
  const longIndicators = {
    ...sample,
    indicatorNames: Object.fromEntries(
      Array.from({ length: 35 }, (_, i) => [
        `i${i}`,
        `Indikator simulasi ke-${i + 1}`,
      ]),
    ),
    snapshotData: {
      ...sample.snapshotData,
      indicators: Array.from({ length: 35 }, (_, i) => ({
        indicatorId: `i${i}`,
        average: (i % 5) + 1,
      })),
    },
  };
  const content = new TextDecoder().decode(
    new Uint8Array(await createReportPdf(longIndicators).arrayBuffer()),
  );
  assert.ok(!content.includes("NILAI PER INDIKATOR"));
  assert.ok(!content.includes("INDIKATOR (lanjutan)"));
  assert.ok(content.includes("Indikator prioritas: Indikator simulasi ke-1"));
});

test("PDF tidak menulis belum ada rekomendasi jika recommendationSummary terisi", async () => {
  const withSummaryOnly = {
    ...sample,
    snapshotData: {
      ...sample.snapshotData,
      collective: {
        ...sample.snapshotData.collective,
        recommendationSummary: "Latihan kepemimpinan kelompok secara bertahap.",
      },
      approvedRecommendations: [],
    },
  };
  const content = new TextDecoder().decode(
    new Uint8Array(await createReportPdf(withSummaryOnly).arrayBuffer()),
  );
  assert.ok(content.includes("Latihan kepemimpinan kelompok secara bertahap."));
  assert.ok(!content.includes("Belum ada rekomendasi yang disahkan."));
});

test("PDF meringkas rekomendasi otomatis dan menghapus duplikatnya", async () => {
  const verbose = {
    ...sample,
    snapshotData: {
      ...sample.snapshotData,
      approvedRecommendations: [
        {
          recommendation:
            'Draf otomatis untuk indikator "Menjaga etika" (rata-rata 2/5, aspek Sikap & etika): Latihan refleksi bersama.',
        },
        {
          recommendation:
            'Draf otomatis untuk indikator "Menghargai perbedaan" (rata-rata 1/5, aspek Sikap & etika): Latihan refleksi bersama.',
        },
      ],
    },
  };
  const content = new TextDecoder().decode(
    new Uint8Array(await createReportPdf(verbose).arrayBuffer()),
  );
  assert.ok(content.includes("1. Latihan refleksi bersama."));
  assert.ok(!content.includes("Draf otomatis"));
  assert.ok(!content.includes("rata-rata 2/5"));
  assert.ok(!content.includes("aspek Sikap"));
  assert.equal(content.split("Latihan refleksi bersama.").length - 1, 1);
});

test("PDF laporan kegiatan menampilkan skor pada RINGKASAN ASPEK", async () => {
  const eventReport = {
    ...sample,
    eventSummary: true,
    snapshotData: {
      ...sample.snapshotData,
      aspects: [
        {
          aspectName: "Intelektualitas",
          weight: 25,
          score: 4,
          scoreOutOf100: 80,
        },
        {
          aspectName: "Disiplin & tanggung jawab",
          score: 3.5,
          scoreOutOf100: 70,
        },
      ],
    },
  };
  const content = new TextDecoder().decode(
    new Uint8Array(await createReportPdf(eventReport).arrayBuffer()),
  );
  assert.ok(content.includes("RINGKASAN ASPEK"));
  assert.ok(content.includes("Intelektualitas - 80.0/100"));
  assert.ok(content.includes("Disiplin & tanggung jawab - 70.0/100"));
  assert.ok(content.includes("bobot 25%"));
  assert.ok(content.includes("Belum tercatat"));
  assert.ok(!content.includes("bobot 0%"));
});

test("ZIP bulk memakai signature ZIP dan berisi nama PDF", async () => {
  const pdf = new Uint8Array(await createReportPdf(sample).arrayBuffer());
  const zip = new Uint8Array(
    await createReportZip([
      { name: "Rapor_DAD_Peserta_2026.pdf", bytes: pdf },
    ]).arrayBuffer(),
  );
  assert.equal(zip[0], 0x50);
  assert.equal(zip[1], 0x4b);
  assert.equal(zip[2], 0x03);
  assert.equal(zip[3], 0x04);
  assert.ok(
    new TextDecoder().decode(zip).includes("Rapor_DAD_Peserta_2026.pdf"),
  );
});
