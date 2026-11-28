import { createHash } from "node:crypto";

/** Versi aturan normalisasi dan daftar sinonim. Naik bila aturan diubah. */
export const CODEBOOK_VERSION = "1";

/** Kata umum yang tidak dipakai sebagai penentu kode. */
export const STOPWORDS = new Set([
  "yang",
  "di",
  "ke",
  "dari",
  "untuk",
  "dengan",
  "dan",
  "atau",
  "adalah",
  "ini",
  "itu",
  "pada",
  "saat",
  "ketika",
  "lebih",
  "sangat",
  "belum",
  "tidak",
  "dapat",
  "juga",
  "telah",
  "sudah",
  "oleh",
  "karena",
  "bila",
  "jika",
  "maka",
  "bagi",
  "para",
  "setiap",
  "setelah",
  "sebelum",
  "serta",
  "dalam",
  "antara",
  "menjadi",
  "ada",
  "terlihat",
  "terdapat",
  "memang",
  "saja",
  "nya",
  "dia",
  "jadi",
  "yah",
  "ya",
  "nggak",
  "ga",
  "gak",
  "dan",
  "dari",
  "satu",
  "dua",
  "tiga",
  "empat",
  "lima",
  "sekali",
]);

/**
 * Sinonim tambahan per kunci aspek. Kunci dicocokkan dengan nama aspek yang
 * sudah dihurufkecilkan. Bukan daftar aspek tetap: rubrik menentukan kode,
 * peta ini hanya menambah kata yang sering dipakai Observer.
 */
export const SYNONYMS: Record<string, string[]> = {
  intelektualitas: [
    "pikir",
    "berpikir",
    "alasan",
    "argumen",
    "analisis",
    "pengetahuan",
    "belajar",
    "materi",
    "pemateri",
    "pendapat",
    "bertanya",
    "menjawab",
    "diskusi",
    "pertanyaan",
  ],
  religiusitas: [
    "agama",
    "islam",
    "akhlak",
    "ibadah",
    "sholat",
    "shalat",
    "doa",
    "quran",
    "alquran",
    "hadits",
    "akidah",
    "moral",
    "nilai",
    "takwa",
    "ruhiyah",
    "pematerian",
  ],
  humanitas: [
    "empati",
    "menghargai",
    "sopan",
    "teman",
    "mendengarkan",
    "perhatian",
    "peduli",
    "ramah",
    "senyum",
    "toleran",
    "menerima",
    "menghormati",
  ],
  partisipasi: [
    "aktif",
    "kelompok",
    "kontribusi",
    "menyampaikan",
    "menanggapi",
    "mencatat",
    "nyatet",
    "berbagi",
    "mendengarkan",
    "berbicara",
    "menulis",
  ],
  keaktifan: [
    "aktif",
    "nyatet",
    "mencatat",
    "menulis",
    "berbicara",
    "berpartisipasi",
    "kontribusi",
    "menanggapi",
  ],
  kedisiplinan: [
    "disiplin",
    "tepat",
    "waktu",
    "hadir",
    "datang",
    "konsisten",
    "komitmen",
    "tugas",
    "tenggat",
    "tertib",
    "rapi",
    "duduk",
    "fokus",
  ],
  komitmen: [
    "tindak",
    "lanjut",
    "target",
    "rencana",
    "evaluasi",
    "perbaikan",
    "janji",
    "implementasi",
    "tindakan",
    "komitmen",
  ],
};

export type RubricCodeInput = {
  id: string;
  name: string;
  kind: "aspect" | "indicator";
  position: number;
};

export type AnalysisCode = RubricCodeInput & {
  code: string;
  label: string;
  canonicalTerms: string[];
  allTerms: string[];
};

export function codePrefix(kind: "aspect" | "indicator"): string {
  return kind === "aspect" ? "aspect" : "indicator";
}

/** Kata kunci kanonik berasal dari nama rubrik, bukan dari daftar tetap. */
export function buildRubricCodes(input: RubricCodeInput[]): AnalysisCode[] {
  return input.map((item) => {
    const label = item.name.trim();
    const canonicalTerms = canonicalTermsFor(label);
    const synonymTerms: string[] = [];
    const lower = label.toLocaleLowerCase("id-ID");
    for (const [key, words] of Object.entries(SYNONYMS)) {
      if (lower.includes(key)) synonymTerms.push(...words);
    }
    const allTerms = [...new Set([...canonicalTerms, ...synonymTerms])];
    return {
      ...item,
      code: `${codePrefix(item.kind)}:${item.id}`,
      label,
      canonicalTerms,
      allTerms,
    };
  });
}

/** Kata dari nama rubrik yang layak dipakai sebagai penentu kode. */
export function canonicalTermsFor(label: string): string[] {
  return [
    ...new Set(
      label
        .toLocaleLowerCase("id-ID")
        .normalize("NFKD")
        .replace(/[\u0300-\u036f]/g, "")
        .split(/[^a-z0-9]+/)
        .filter((word) => word.length >= 3 && !STOPWORDS.has(word)),
    ),
  ];
}

/** Sidik jari konfigurasi: rubrik + versi aturan + isi sinonim. */
export function codebookHash(
  rubricVersionId: string,
  codes: AnalysisCode[],
): string {
  const material = JSON.stringify({
    rubricVersionId,
    codebookVersion: CODEBOOK_VERSION,
    synonyms: SYNONYMS,
    codes: codes.map((item) => ({
      code: item.code,
      label: item.label,
      canonicalTerms: item.canonicalTerms,
    })),
  });
  return createHash("sha256").update(material).digest("hex");
}
