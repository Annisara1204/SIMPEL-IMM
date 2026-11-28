export const AUTOFILL_MARKER = "[DRAF OTOMATIS] ";

export type AutofillInput = {
  aspectAggregates: { aspectName: string; score: number | null }[];
  indicatorAggregates: { indicatorId: string; average: number | null }[];
  indicatorNames: Map<string, string>;
  moderationNotes: {
    reason?: string | null;
    outcome?: string | null;
    additionalNotes?: string | null;
  }[];
  approvedRecommendation: string | null;
  approvedEvidenceSummary: string | null;
  overallStatus: string;
};

export type AutofillSuggestions = {
  strengths: string;
  developmentAreas: string;
  evidenceReferences: string;
  discussionNotes: string;
  collectiveSummary: string;
  recommendationSummary: string;
};

const label = (text: string) => `${AUTOFILL_MARKER}${text}`;

function aspectNames(input: AutofillInput, lowest: boolean): string {
  const valid = input.aspectAggregates
    .filter(
      (item): item is { aspectName: string; score: number } =>
        typeof item.score === "number" && Number.isFinite(item.score),
    )
    .sort((a, b) => (lowest ? a.score - b.score : b.score - a.score));
  return valid
    .slice(0, 2)
    .map((item) => item.aspectName.trim() || "Aspek")
    .join(", ");
}

function lowIndicators(input: AutofillInput): string {
  const items = input.indicatorAggregates
    .filter(
      (item): item is { indicatorId: string; average: number } =>
        typeof item.average === "number" &&
        Number.isFinite(item.average) &&
        item.average < 3,
    )
    .map(
      (item) =>
        input.indicatorNames.get(item.indicatorId) ?? "indikator kompetensi",
    );
  return [...new Set(items)].slice(0, 5).join(", ");
}

/**
 * Draf deterministik untuk enam kolom narratif Evaluasi Kolektif.
 * Tidak menyentuh keputusan kelulusan, alasan keputusan, atau skor.
 */
export function buildAutofillSuggestions(
  input: AutofillInput,
): AutofillSuggestions {
  const high = aspectNames(input, false);
  const low = aspectNames(input, true);
  const lowIndicatorsText = lowIndicators(input);
  const scored = input.indicatorAggregates.filter(
    (item) => typeof item.average === "number" && Number.isFinite(item.average),
  );

  const strengths = high
    ? label(
        `Aspek dengan rata-rata tertinggi: ${high}. Teks ini belum diperiksa koordinator.`,
      )
    : "";
  const developmentAreas = lowIndicatorsText
    ? label(
        `Indikator yang perlu latihan lanjutan: ${lowIndicatorsText}. Teks ini belum diperiksa koordinator.`,
      )
    : "";
  const discussionParts = input.moderationNotes
    .flatMap((note) => [note.reason, note.outcome, note.additionalNotes])
    .map((value) => String(value ?? "").trim())
    .filter(Boolean);
  const discussionNotes = discussionParts.length
    ? label(
        `Dari catatan moderasi yang sudah dicatat: ${[...new Set(discussionParts)].join(" | ")}.`,
      )
    : "";
  const collectiveSummary = label(
    `Ringkasan nilai: ${scored.length} indikator berskor; Status cakupan: ${input.overallStatus}.` +
      (low ? ` Aspek dengan rata-rata terendah: ${low}.` : "") +
      " Teks ini belum diperiksa koordinator dan bukan keputusan kelulusan.",
  );

  return {
    strengths,
    developmentAreas,
    evidenceReferences: input.approvedEvidenceSummary
      ? label(input.approvedEvidenceSummary)
      : "",
    discussionNotes,
    collectiveSummary,
    recommendationSummary: input.approvedRecommendation
      ? label(input.approvedRecommendation)
      : "",
  };
}

/** Tanda draf dibuang saat koordinator menyimpan atau memfinalisasi. */
export function stripAutofillMarker(value: string): string {
  return value.startsWith(AUTOFILL_MARKER)
    ? value.slice(AUTOFILL_MARKER.length)
    : value;
}

/** Bukti pendukung disimpan sebagai daftar baris, bukan satu teks. */
export function stripAutofillMarkers(values: string[]): string[] {
  return values.map(stripAutofillMarker);
}

/** Kolom draf yang boleh disentuh tombol isi otomatis. */
export type EvaluationAutofillTarget = {
  strengths?: string | null;
  development_areas?: string | null;
  evidence_references?: unknown;
  discussion_notes?: string | null;
  collective_summary?: string | null;
  recommendation_summary?: string | null;
};

export type AutofillUpdate = Record<string, string | string[]>;

const TEXT_FIELDS = [
  ["strengths", "strengths", 5000],
  ["development_areas", "developmentAreas", 5000],
  ["discussion_notes", "discussionNotes", 10000],
  ["collective_summary", "collectiveSummary", 10000],
  ["recommendation_summary", "recommendationSummary", 5000],
] as const;

/**
 * Rencana pembaruan draf: hanya kolom kosong yang diisi. Dipakai baik untuk
 * draf yang sudah ada maupun draf baru yang sengaja dibuat kosong.
 * Keputusan kelulusan dan alasannya tidak pernah masuk.
 */
export function planAutofillUpdates(
  current: EvaluationAutofillTarget,
  suggestions: Partial<AutofillSuggestions>,
): AutofillUpdate {
  const updates: AutofillUpdate = {};
  for (const [column, key, limit] of TEXT_FIELDS) {
    if (String(current[column] ?? "").trim()) continue;
    const suggestion = String(suggestions[key] ?? "").trim();
    if (suggestion) updates[column] = suggestion.slice(0, limit);
  }
  const existingReferences = Array.isArray(current.evidence_references)
    ? current.evidence_references.filter(
        (item): item is string =>
          typeof item === "string" && item.trim().length > 0,
      )
    : [];
  if (!existingReferences.length) {
    const references = String(suggestions.evidenceReferences ?? "")
      .split(/\r?\n/)
      .map((item) => item.trim())
      .filter(Boolean)
      .slice(0, 30);
    if (references.length) updates.evidence_references = references;
  }
  return updates;
}
