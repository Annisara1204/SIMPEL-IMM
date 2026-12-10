import { STOPWORDS, type AnalysisCode } from "./evidence-analysis-codebook.ts";
import {
  EVIDENCE_DRAFT_MAX_CHARS,
  normalizeForDedupe,
  shortenQuoteForFinal,
  truncateAtSentenceOrWord,
} from "./evidence-summary.ts";

export {
  EVIDENCE_DRAFT_MAX_CHARS,
  EVIDENCE_FINAL_QUOTE_MAX_CHARS,
  EVIDENCE_SUMMARY_MAX_BULLETS,
  EVIDENCE_SUMMARY_MAX_CHARS,
  buildFinalEvidenceSummary,
  cleanEvidenceSummaryText,
  evidenceSummaryBullets,
  parseEvidenceBullets,
  shortenQuoteForFinal,
  truncateAtSentenceOrWord,
  truncateAtWord,
  type ApprovedEvidenceEntry,
  type EvidenceSummarySource,
} from "./evidence-summary.ts";

export type EvidenceItem = {
  ratingId: string;
  participantId: string;
  participantName: string;
  studentNumber: string | null;
  observerName: string;
  indicatorId: string;
  text: string;
};

export type AnalysisQuote = {
  ratingId: string;
  participantId: string;
  participantName: string;
  observerName: string;
  code: string;
  excerptRaw: string;
  excerptRedacted: string;
  uncertain: boolean;
  redacted: boolean;
};

export type CodeRecap = {
  code: string;
  label: string;
  kind: "aspect" | "indicator";
  occurrences: number;
  participants: number;
  observers: number;
};

export type AnalysisRecap = {
  itemCount: number;
  matchedCount: number;
  unmatchedCount: number;
  codes: CodeRecap[];
  quotes: AnalysisQuote[];
};

export function normalizeText(text: string): string {
  return text
    .toLocaleLowerCase("id-ID")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function tokenize(text: string): string[] {
  return normalizeText(text)
    .split(" ")
    .filter((word) => word.length >= 3 && !STOPWORDS.has(word));
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Potongan asli dari teks sumber; tidak pernah menulis ulang kalimat. */
export function excerptAround(
  text: string,
  token: string,
  maxChars = 240,
): string | null {
  const index = text.toLocaleLowerCase("id-ID").indexOf(token.toLowerCase());
  if (index < 0) return null;
  let start = Math.max(0, index - 60);
  let end = Math.min(text.length, index + token.length + 120);
  if (start > 0) {
    const space = text.indexOf(" ", start);
    if (space >= 0 && space < index) start = space + 1;
  }
  if (end - start > maxChars) end = start + maxChars;
  if (end < text.length) {
    const space = text.lastIndexOf(" ", end);
    if (space > index + token.length) end = space;
  }
  const excerpt = text.slice(start, end).trim();
  return excerpt && text.includes(excerpt) ? excerpt : null;
}

/**
 * Redaksi token utuh untuk rekap. `excerptRaw` tetap disimpan terpisah supaya
 * koordinator bisa membandingkan dengan bukti aslinya.
 */
export function redactNames(
  excerpt: string,
  names: string[],
  studentNumber: string | null,
): { text: string; redacted: boolean } {
  let result = excerpt;
  const uniqueNames = [
    ...new Set(names.filter((name) => name.trim().length >= 3)),
  ].sort((a, b) => b.length - a.length);
  for (const name of uniqueNames) {
    const pattern = new RegExp(
      `(?<![\\p{L}\\p{N}])${escapeRegExp(name.trim())}(?![\\p{L}\\p{N}])`,
      "giu",
    );
    result = result.replace(pattern, "[Peserta]");
  }
  if (studentNumber && studentNumber.trim()) {
    const pattern = new RegExp(
      `(?<![\\p{L}\\p{N}])${escapeRegExp(studentNumber.trim())}(?![\\p{L}\\p{N}])`,
      "giu",
    );
    result = result.replace(pattern, "[NIM]");
  }
  return { text: result, redacted: result !== excerpt };
}

/** Analisis deduktif: kode berasal dari rubrik, bukan dihasilkan dari teks. */
export function analyzeEvidence(
  items: EvidenceItem[],
  codes: AnalysisCode[],
): AnalysisRecap {
  const counts = new Map<
    string,
    { participants: Set<string>; observers: Set<string>; occurrences: number }
  >();
  const quotes: AnalysisQuote[] = [];
  let matchedCount = 0;

  for (const item of items) {
    const text = item.text.trim();
    if (!text) continue;
    const tokens = new Set(tokenize(text));
    let matched = false;
    for (const code of codes) {
      const canonicalHits = code.canonicalTerms.filter((term) =>
        tokens.has(term),
      );
      const synonymHits = code.allTerms.filter(
        (term) => !code.canonicalTerms.includes(term) && tokens.has(term),
      );
      if (!canonicalHits.length && !synonymHits.length) continue;
      matched = true;
      const uncertain = canonicalHits.length === 0;
      const token = canonicalHits[0] ?? synonymHits[0];
      const excerptRaw = excerptAround(text, token);
      if (excerptRaw) {
        const redaction = redactNames(
          excerptRaw,
          [item.participantName],
          item.studentNumber,
        );
        quotes.push({
          ratingId: item.ratingId,
          participantId: item.participantId,
          participantName: item.participantName,
          observerName: item.observerName,
          code: code.code,
          excerptRaw,
          excerptRedacted: redaction.text,
          uncertain,
          redacted: redaction.redacted,
        });
      }
      const current = counts.get(code.code) ?? {
        participants: new Set<string>(),
        observers: new Set<string>(),
        occurrences: 0,
      };
      current.occurrences += 1;
      current.participants.add(item.participantId);
      current.observers.add(item.observerName || "Observer");
      counts.set(code.code, current);
    }
    if (matched) matchedCount += 1;
  }

  const codesById = new Map(codes.map((code) => [code.code, code]));
  const codeRecaps: CodeRecap[] = [...counts.entries()]
    .map(([code, value]) => {
      const source = codesById.get(code);
      return {
        code,
        label: source?.label ?? code,
        kind: source?.kind ?? "indicator",
        occurrences: value.occurrences,
        participants: value.participants.size,
        observers: value.observers.size,
      };
    })
    .sort(
      (a, b) => b.occurrences - a.occurrences || a.code.localeCompare(b.code),
    );

  return {
    itemCount: items.filter((item) => item.text.trim()).length,
    matchedCount,
    unmatchedCount:
      items.filter((item) => item.text.trim()).length - matchedCount,
    codes: codeRecaps,
    quotes,
  };
}

/**
 * Draf per peserta untuk satu materi. Layar verifikasi tetap memakai
 * kutipan penuh dari tabel kutipan; draf ini hanya poin tema kanonik
 * terkuat dan paling banyak satu kutipan pendek yang sudah diredaksi.
 * Tidak memuat penanda draf, boilerplate persetujuan, skor, angka
 * kelulusan, atau penilaian karakter.
 */
export function buildParticipantDraft(
  participantId: string,
  recap: AnalysisRecap,
  maxLabels = 3,
  maxQuotes = 1,
): string {
  const relevant = recap.quotes.filter(
    (quote) => quote.participantId === participantId,
  );
  type CodeStat = {
    label: string;
    canonical: number;
    total: number;
  };
  const stats = new Map<string, CodeStat>();
  for (const quote of relevant) {
    const code = recap.codes.find((item) => item.code === quote.code);
    if (!code) continue;
    const current = stats.get(code.code) ?? {
      label: code.label,
      canonical: 0,
      total: 0,
    };
    current.total += 1;
    if (!quote.uncertain) current.canonical += 1;
    stats.set(code.code, current);
  }
  const ranked = [...stats.values()].sort(
    (a, b) =>
      b.canonical - a.canonical ||
      b.total - a.total ||
      a.label.localeCompare(b.label, "id-ID"),
  );
  const labels: string[] = [];
  const seenLabels = new Set<string>();
  for (const pass of ["canonical", "uncertain"] as const) {
    for (const item of ranked) {
      if (labels.length >= maxLabels) break;
      if (pass === "canonical" && item.canonical === 0) continue;
      if (pass === "uncertain" && item.canonical > 0) continue;
      const key = normalizeForDedupe(item.label);
      if (seenLabels.has(key)) continue;
      seenLabels.add(key);
      labels.push(item.label);
    }
    if (labels.length >= maxLabels) break;
  }
  const bullets: string[] = labels.length
    ? [...labels]
    : ["Belum ada kode rubrik yang cocok pada materi ini"];
  if (maxQuotes > 0 && relevant.length) {
    const candidate = [...relevant].sort(
      (a, b) =>
        Number(a.uncertain) - Number(b.uncertain) ||
        a.excerptRedacted.length - b.excerptRedacted.length ||
        a.excerptRedacted.localeCompare(b.excerptRedacted, "id-ID"),
    )[0];
    const shortQuote = shortenQuoteForFinal(candidate.excerptRedacted);
    if (shortQuote && !seenLabels.has(normalizeForDedupe(shortQuote)))
      bullets.push(`Contoh bukti: “${shortQuote}”`);
  }
  let text = bullets.map((bullet) => `- ${bullet}`).join("\n");
  while (text.length > EVIDENCE_DRAFT_MAX_CHARS && bullets.length > 1) {
    bullets.pop();
    text = bullets.map((bullet) => `- ${bullet}`).join("\n");
  }
  if (text.length > EVIDENCE_DRAFT_MAX_CHARS)
    text = `- ${truncateAtSentenceOrWord(bullets[0] ?? "", EVIDENCE_DRAFT_MAX_CHARS - 2)}`;
  return text;
}
