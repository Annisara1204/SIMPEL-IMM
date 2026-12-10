import { AUTOFILL_MARKER, stripAutofillMarker } from "./evaluation-autofill.ts";

/**
 * Anggaran final ringkasan bukti per peserta lintas semua materi (bukan per
 * materi). 900 karakter ≈ 9 baris teks PDF pada lebar callout 490 pt dengan
 * huruf 9 pt (sekitar 95 karakter per baris), jauh lebih pendek dari dinding
 * teks lama yang mengisi belasan baris, tetapi masih di atas callout lain
 * yang biasanya 3-5 baris. Konstanta ini dipakai bersama oleh generator
 * draf, validasi persetujuan, finalisasi, dan renderer web/PDF.
 */
export const EVIDENCE_SUMMARY_MAX_CHARS = 900;
/** Jumlah poin final maksimum per peserta lintas semua materi. */
export const EVIDENCE_SUMMARY_MAX_BULLETS = 6;
/** Kutipan pada teks final jauh lebih pendek daripada kutipan verifikasi (240). */
export const EVIDENCE_FINAL_QUOTE_MAX_CHARS = 90;
/** Target panjang draf satu materi sebelum digabung lintas materi. */
export const EVIDENCE_DRAFT_MAX_CHARS = 450;

const BOILERPLATE_PATTERN =
  /belum disetujui|bukan kesimpulan akhir|koordinator wajib memeriksa|belum diperiksa koordinator|teks ini belum/i;

export function normalizeForDedupe(text: string): string {
  return text
    .trim()
    .replace(/^[-•]\s*/, "")
    .replace(/[“”"]/g, "")
    .replace(/\s+/g, " ")
    .replace(/[.]+$/, "")
    .toLowerCase();
}

/** Potong di batas kata; hasil tetap awal verbatim dari teks sumber. */
export function truncateAtWord(text: string, maxChars: number): string {
  const clean = text.trim();
  if (clean.length <= maxChars) return clean;
  const cut = clean.slice(0, maxChars);
  const lastSpace = cut.lastIndexOf(" ");
  return (lastSpace > 0 ? cut.slice(0, lastSpace) : cut).trim();
}

/** Potong di akhir kalimat bila ada, selain itu di batas kata. */
export function truncateAtSentenceOrWord(
  text: string,
  maxChars: number,
): string {
  const clean = text.trim();
  if (clean.length <= maxChars) return clean;
  const cut = clean.slice(0, maxChars);
  const sentenceEnd = Math.max(
    cut.lastIndexOf(". "),
    cut.lastIndexOf("! "),
    cut.lastIndexOf("? "),
  );
  if (sentenceEnd > maxChars * 0.5) return cut.slice(0, sentenceEnd + 1).trim();
  return truncateAtWord(clean, maxChars);
}

/** Kutipan final: potongan asli teredaksi, dipotong di batas kata. */
export function shortenQuoteForFinal(
  excerpt: string,
  maxChars = EVIDENCE_FINAL_QUOTE_MAX_CHARS,
): string {
  return truncateAtWord(excerpt.trim(), maxChars);
}

function sentencesOf(line: string): string[] {
  return (line.match(/[^.!?]+(?:[.!?]+|$)/g) ?? [])
    .map((item) => item.trim())
    .filter(Boolean);
}

/**
 * Urai teks bukti (baru, lama, atau hasil suntingan koordinator) menjadi
 * poin. Penanda draf dan boilerplate persetujuan dibuang; template lama
 * "...berkaitan dengan X, Y. Contoh kutipan: ..." diubah menjadi poin
 * label dan satu kutipan pendek. Baris berpoin (`- ...`) dipertahankan
 * utuh sebagai satu poin.
 */
export function parseEvidenceBullets(raw: string): string[] {
  const withoutMarker = String(raw ?? "")
    .split(AUTOFILL_MARKER.trim())
    .join("")
    .replace(/\[DRAF OTOMATIS\]\s*/gi, "");
  const bullets: string[] = [];
  for (const rawLine of withoutMarker.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    if (/^[-•]\s+/.test(line)) {
      const bullet = line.replace(/^[-•]\s+/, "").trim();
      if (bullet && !BOILERPLATE_PATTERN.test(bullet)) bullets.push(bullet);
      continue;
    }
    for (const sentence of sentencesOf(line)) {
      if (BOILERPLATE_PATTERN.test(sentence)) continue;
      const related = sentence.match(/berkaitan dengan\s+(.+?)\.?$/i);
      if (/draf otomatis dari pencocokan kata/i.test(sentence) && related) {
        for (const label of related[1].split(", ")) {
          const cleanLabel = label.trim().replace(/[.]+$/, "");
          if (cleanLabel) bullets.push(cleanLabel);
        }
        continue;
      }
      if (/^contoh kutipan\b/i.test(sentence)) {
        const quoted = [...sentence.matchAll(/[“"]([^”"]{3,})[”"]/g)].map(
          (match) => match[1].trim(),
        );
        const first = quoted[0] ? shortenQuoteForFinal(quoted[0]) : "";
        if (first) bullets.push(`Contoh bukti: “${first}”`);
        continue;
      }
      bullets.push(sentence);
    }
  }
  return bullets;
}

function dedupeBullets(bullets: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const bullet of bullets) {
    const key = normalizeForDedupe(bullet);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    result.push(bullet.trim());
  }
  return result;
}

function bulletsToLimitedText(
  bullets: string[],
  maxChars: number,
  maxBullets: number,
): string {
  const lines: string[] = [];
  for (const bullet of bullets.slice(0, maxBullets)) {
    const line = `- ${bullet}`;
    const nextLength =
      lines.reduce((sum, item) => sum + item.length, 0) +
      (lines.length ? 1 : 0) +
      line.length;
    if (nextLength <= maxChars) {
      lines.push(line);
      continue;
    }
    if (!lines.length) {
      lines.push(
        `- ${truncateAtSentenceOrWord(bullet, Math.max(0, maxChars - 2))}`,
      );
    }
    break;
  }
  return lines.join("\n");
}

/**
 * Bersihkan teks bukti untuk disimpan/ditampilkan sebagai teks final:
 * penanda dan boilerplate dibuang, poin digabung tanpa duplikat.
 * Batas karakter ditegakkan di batas poin/kata/kalimat, tidak di tengah kata.
 */
export function cleanEvidenceSummaryText(
  raw: string,
  maxChars: number = EVIDENCE_SUMMARY_MAX_CHARS,
): string {
  const cleaned = stripAutofillMarker(String(raw ?? "").trim());
  const bullets = dedupeBullets(parseEvidenceBullets(cleaned));
  // Tanpa batas (Infinity, dipakai saat persetujuan) jumlah poin tidak
  // dipotong diam-diam; kelebihan panjang ditolak pemanggilnya.
  const maxBullets = Number.isFinite(maxChars)
    ? EVIDENCE_SUMMARY_MAX_BULLETS
    : bullets.length;
  return bulletsToLimitedText(bullets, maxChars, maxBullets);
}

/** Poin final siap tampil: teks lama dibaca sebagai poin, bukan satu blok. */
export function evidenceSummaryBullets(
  raw: string | undefined | null,
): string[] {
  if (!raw?.trim()) return [];
  const clean = cleanEvidenceSummaryText(raw);
  return clean
    .split("\n")
    .map((line) => line.replace(/^-\s+/, "").trim())
    .filter(Boolean);
}

export type ApprovedEvidenceEntry = {
  rubricVersionId: string;
  runId?: string | null;
  approvedBy?: string | null;
  approvedAt?: string | null;
  materialLabel?: string | null;
  text: string;
};

export type EvidenceSummarySource = {
  rubricVersionId: string;
  runId: string | null;
  approvedBy: string | null;
  approvedAt: string | null;
  materialLabel: string | null;
};

/**
 * Gabung draf tersetujui lintas materi menjadi satu ringkasan final
 * per peserta dalam anggaran bersama. Label/kutipan identik antar-materi
 * digabung; poin yang muncul di banyak materi (tema terkuat) didahulukan.
 * Provenance tiap materi dikembalikan terpisah, tidak ditimpa run terakhir.
 */
export function buildFinalEvidenceSummary(entries: ApprovedEvidenceEntry[]): {
  text: string;
  sources: EvidenceSummarySource[];
} {
  const byKey = new Map<
    string,
    { text: string; materials: Set<number>; first: number }
  >();
  let order = 0;
  entries.forEach((entry, entryIndex) => {
    for (const bullet of parseEvidenceBullets(entry.text)) {
      const key = normalizeForDedupe(bullet);
      if (!key || BOILERPLATE_PATTERN.test(bullet)) continue;
      const existing = byKey.get(key);
      if (existing) {
        existing.materials.add(entryIndex);
      } else {
        byKey.set(key, {
          text: bullet,
          materials: new Set([entryIndex]),
          first: order++,
        });
      }
    }
  });
  const ranked = [...byKey.values()].sort(
    (a, b) => b.materials.size - a.materials.size || a.first - b.first,
  );
  const text = bulletsToLimitedText(
    ranked.map((item) => item.text),
    EVIDENCE_SUMMARY_MAX_CHARS,
    EVIDENCE_SUMMARY_MAX_BULLETS,
  );
  const sources: EvidenceSummarySource[] = [];
  const seenVersions = new Set<string>();
  for (const entry of entries) {
    if (!entry.text.trim() || seenVersions.has(entry.rubricVersionId)) continue;
    seenVersions.add(entry.rubricVersionId);
    sources.push({
      rubricVersionId: entry.rubricVersionId,
      runId: entry.runId ?? null,
      approvedBy: entry.approvedBy ?? null,
      approvedAt: entry.approvedAt ?? null,
      materialLabel: entry.materialLabel ?? null,
    });
  }
  return { text, sources };
}
