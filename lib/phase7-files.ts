import type { ReportSnapshotData } from "./supabase-rows";
import type { MaterialRecapItem } from "./material-recap.ts";
import { materialLabelOrFallback } from "./material-label.ts";
import { categorizeScore } from "./scoring.ts";
import { scoreOutOf100 } from "./score-derivation.ts";
import { decisionLabel } from "./decision-labels.ts";
import { evidenceSummaryBullets } from "./evidence-summary.ts";

export type ReportFileData = {
  participantId?: string | null;
  participant: {
    display_name: string;
    student_number?: string | null;
    group_name?: string | null;
    major?: string | null;
    commissariat?: string | null;
  };
  event: {
    name: string;
    theme?: string | null;
    organizer?: string | null;
    commissariat?: string | null;
    location?: string | null;
    starts_on?: string | null;
    ends_on?: string | null;
  };
  publishedAt?: string | null;
  evaluatorNames?: string | null;
  approverName?: string | null;
  observerNames?: string | null;
  penilaiNames?: string | null;
  instructorNames?: string | null;
  approvedAt?: string | null;
  /** Dipakai hanya untuk mengambil snapshot penuh saat ekspor. */
  snapshotId?: string | null;
  snapshotData: ReportSnapshotData;
  indicatorNames?: Record<string, string>;
  /** Snapshot Published lain untuk peserta yang sama, dipakai grafik perkembangan. */
  materialHistory?: {
    label: string;
    score: number | null;
    aspects: { name: string; score: number | null }[];
  }[];
  /** Rekap semua materi aktif; Final atau Sementara. */
  materialRecap?: MaterialRecapItem[];
  eventSummary?: boolean;
  summaryText?: string;
  versionInfo?: string[];
};

const MAROON = "0.545 0.118 0.247";
const MAROON_DARK = "0.392 0.078 0.176";
const MAROON_SOFT = "0.965 0.925 0.937";
const INK = "0.118 0.141 0.173";
const MUTED = "0.431 0.459 0.498";
const SURFACE = "0.976 0.973 0.976";
const HEAD_BG = "0.957 0.941 0.945";
const TRACK = "0.878 0.894 0.914";
const PASS_TEXT = "0.165 0.435 0.286";
const PASS_BG = "0.918 0.961 0.933";
const WARN_TEXT = "0.541 0.353 0.114";
const WARN_BG = "0.992 0.957 0.902";

const X_LEFT = 40;
const X_RIGHT = 555;
const CONTENT_W = X_RIGHT - X_LEFT;

const ascii = (value: unknown) =>
  String(value ?? "")
    .normalize("NFKD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/[–—]/g, "-")
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[^\x20-\x7E\n]/g, " ")
    .replace(/[ \t]+/g, " ")
    .trim();

const pdfEscape = (value: string) =>
  ascii(value)
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)")
    .replace(/\n/g, " ");

function charWidthUnits(ch: string, bold: boolean): number {
  if (ch === " ") return 278;
  if ("ijlItfr.,:;'|!()[]/-".includes(ch)) return bold ? 295 : 275;
  if ("mwMWGOQDHNU@%".includes(ch)) return bold ? 780 : 750;
  if ("ABCEFKPRSVXYZ&".includes(ch)) return bold ? 680 : 655;
  if (ch >= "A" && ch <= "Z") return bold ? 690 : 667;
  if (ch >= "0" && ch <= "9") return 556;
  return bold ? 570 : 540;
}

function measureText(value: string, size: number, bold = false): number {
  const clean = ascii(value);
  let units = 0;
  for (const ch of clean) units += charWidthUnits(ch, bold);
  return (units * size) / 1000;
}

function wrapWidth(
  text: string,
  maxWidth: number,
  size: number,
  bold = false,
): string[] {
  const paragraphs = ascii(text).split(/\n+/).filter(Boolean);
  const lines: string[] = [];
  for (const paragraph of paragraphs) {
    let current = "";
    for (const word of paragraph.split(" ").filter(Boolean)) {
      if (measureText(word, size, bold) > maxWidth) {
        if (current) {
          lines.push(current);
          current = "";
        }
        let chunk = "";
        for (const ch of word) {
          if (measureText(chunk + ch, size, bold) > maxWidth && chunk) {
            lines.push(chunk);
            chunk = ch;
          } else {
            chunk += ch;
          }
        }
        if (chunk) current = chunk;
        continue;
      }
      const next = current ? `${current} ${word}` : word;
      if (measureText(next, size, bold) <= maxWidth) {
        current = next;
      } else {
        if (current) lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

function truncateWidth(
  text: string,
  maxWidth: number,
  size: number,
  bold = false,
): string {
  const clean = ascii(text);
  if (measureText(clean, size, bold) <= maxWidth) return clean;
  let result = "";
  for (const ch of clean) {
    if (measureText(`${result}${ch}...`, size, bold) > maxWidth) break;
    result += ch;
  }
  return `${result.trimEnd()}...`;
}

/** Buang pembukaan draf otomatis agar PDF hanya memuat tindak lanjutnya. */
function shortenRecommendation(value: string): string {
  const text = ascii(value).trim();
  if (!/^Draf otomatis untuk indikator/i.test(text)) return text;
  return text
    .replace(/^Draf otomatis untuk indikator[^:]*:\s*/i, "")
    .replace(/^[“"][^”"]*[”"]\s*\(aspek\s+[^)]*\)\s*[.:]?\s*/i, "")
    .trim();
}

const moneyDate = (value?: string | null) =>
  value ? new Date(value).toLocaleDateString("id-ID") : "Belum diisi";

const fullDate = (value: string) =>
  new Date(`${value}T00:00:00`).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

const dateRange = (start?: string | null, end?: string | null) => {
  if (!start && !end) return "Tanggal belum diisi";
  if (!start || !end) return fullDate(start ?? end!);
  const first = new Date(`${start}T00:00:00`);
  const last = new Date(`${end}T00:00:00`);
  if (
    first.getFullYear() === last.getFullYear() &&
    first.getMonth() === last.getMonth()
  )
    return `${first.getDate()} - ${fullDate(end)}`;
  return `${fullDate(start)} - ${fullDate(end)}`;
};

const category = (value: number | null) =>
  value === null
    ? "Belum tersedia"
    : (categorizeScore(value)?.label ?? "Belum tersedia");

type PillTone = "maroon" | "muted" | "green" | "amber";
type TableCol = {
  x: number;
  lines: string[];
  align?: "left" | "right";
  bold?: boolean;
  color?: string;
  pill?: { text: string; tone: PillTone };
  meter5?: number | null;
};

type DrawRow =
  | {
      kind: "masthead";
      org: string;
      title: string;
      eventName: string;
      dateLine: string;
      keepWithNext?: boolean;
    }
  | {
      kind: "heroSplit";
      leftTitle: string;
      profileRows?: { label: string; valueLines: string[]; bold?: boolean }[];
      summaryLines?: string[];
      versionLines: string[];
      rightTitle: string;
      overallScore: number | null;
      categoryText: string;
      decisionText?: string;
      decisionTone?: PillTone;
      statusText: string;
      publishedText: string;
      keepWithNext?: boolean;
    }
  | { kind: "scoreBand"; value: number | null }
  | {
      kind: "aspectAndRadar";
      aspects: { name: string; value: number | null }[];
      radarItems: { label: string; value: number | null }[];
    }
  | { kind: "aspectScore"; name: string; value: number | null }
  | { kind: "heading"; text: string; keepWithNext?: boolean }
  | { kind: "text"; text: string; size?: number; color?: string; x?: number }
  | {
      kind: "callout";
      title: string;
      lines: string[];
      accent: string;
      keepWithNext?: boolean;
    }
  | {
      kind: "tableHead";
      cols: { x: number; lines: string[]; align?: "left" | "right" }[];
      keepWithNext?: boolean;
      repeatable?: boolean;
    }
  | { kind: "tableRow"; cols: TableCol[]; zebra?: boolean }
  | {
      kind: "materialTrend";
      items: { label: string; value: number | null }[];
      keepWithNext?: boolean;
    }
  | { kind: "approvalCard"; items: { label: string; valueLines: string[] }[] }
  | { kind: "pageBreak" }
  | { kind: "space"; height: number };

const cell = (
  text: string,
  maxWidth: number,
  x = X_LEFT,
  maxLines = 3,
): TableCol => ({
  x,
  lines: wrapWidth(text, maxWidth, 8.5, false).slice(0, maxLines),
});

function pillColors(tone: PillTone): {
  bg: string;
  fg: string;
  border: string;
} {
  switch (tone) {
    case "green":
      return { bg: PASS_BG, fg: PASS_TEXT, border: PASS_TEXT };
    case "amber":
      return { bg: WARN_BG, fg: WARN_TEXT, border: WARN_TEXT };
    case "maroon":
      return { bg: MAROON_SOFT, fg: MAROON_DARK, border: MAROON };
    case "muted":
      return { bg: SURFACE, fg: MUTED, border: TRACK };
  }
}

function decisionToneFor(decision: string | null | undefined): PillTone {
  if (decision === "pass") return "green";
  if (decision === "not_pass") return "maroon";
  if (decision === "further_discussion") return "amber";
  return "muted";
}

function heroHeight(row: Extract<DrawRow, { kind: "heroSplit" }>): number {
  let leftHeight = 24;
  if (row.profileRows) {
    for (const item of row.profileRows) {
      leftHeight += Math.max(1, item.valueLines.length) * 12 + 5;
    }
  }
  if (row.summaryLines) {
    leftHeight += row.summaryLines.length * 12 + 6;
  }
  leftHeight += Math.max(1, row.versionLines.length) * 12 + 8;
  const rightHeight = row.decisionText ? 132 : 114;
  return Math.max(leftHeight, rightHeight);
}

function aspectPanelHeight(
  row: Extract<DrawRow, { kind: "aspectAndRadar" }>,
): number {
  const leftHeight = 36 + row.aspects.length * 28;
  const radarHeight = 216;
  return Math.max(leftHeight, radarHeight);
}

function approvalHeight(
  row: Extract<DrawRow, { kind: "approvalCard" }>,
): number {
  const maxLines = Math.max(
    1,
    ...row.items.map((item) => item.valueLines.length),
  );
  return 24 + 28 + maxLines * 12 + 12;
}

function rowHeight(row: DrawRow): number {
  switch (row.kind) {
    case "masthead": {
      const sameLine =
        measureText(row.eventName, 11, true) +
          measureText(row.dateLine, 8.5, false) +
          20 <=
        CONTENT_W;
      return sameLine ? 66 : 79;
    }
    case "heroSplit":
      return heroHeight(row);
    case "scoreBand":
      return 60;
    case "aspectAndRadar":
      return aspectPanelHeight(row);
    case "aspectScore":
      return 27;
    case "heading":
      return 24;
    case "text":
      return row.size && row.size > 9 ? 18 : 15;
    case "callout":
      return 24 + Math.max(1, row.lines.length) * 13 + 11;
    case "tableHead":
      return 22;
    case "tableRow": {
      const maxLines = Math.max(
        1,
        ...row.cols.map((col) => col.lines.length || 1),
      );
      return maxLines * 12 + 10;
    }
    case "materialTrend":
      return 144;
    case "approvalCard":
      return approvalHeight(row);
    case "pageBreak":
      return 0;
    case "space":
      return row.height;
  }
}

function reportRows(report: ReportFileData): DrawRow[] {
  const data = report.snapshotData ?? {};
  const aspects = Array.isArray(data.aspects) ? data.aspects : [];
  const indicators = Array.isArray(data.indicators) ? data.indicators : [];
  const collective = data.collective ?? {};
  const overallScore =
    typeof data.overall?.score === "number" ? data.overall.score : null;
  const rows: DrawRow[] = [];
  const heading = (text: string) =>
    rows.push({ kind: "heading", text, keepWithNext: true });
  const text = (value: string, size?: number, color?: string, x?: number) =>
    rows.push({ kind: "text", text: value, size, color, x });

  const score100Of = (aspect: {
    score?: unknown;
    scoreOutOf100?: unknown;
    score_out_of_100?: unknown;
  }): number | null => {
    const raw = aspect.score;
    const score = raw == null ? null : Number(raw);
    const out = aspect.scoreOutOf100 ?? aspect.score_out_of_100;
    if (out == null && score === null) return null;
    return Number(out ?? scoreOutOf100(score) ?? 0);
  };

  rows.push({
    kind: "masthead",
    org: "Pimpinan Cabang Ikatan Mahasiswa Muhammadiyah Kota Bandung",
    title: report.eventSummary
      ? "LAPORAN KESELURUHAN KEGIATAN DAD"
      : "RAPOR PERKEMBANGAN PESERTA DAD IMM",
    eventName: report.event.name,
    dateLine: `Tanggal kegiatan: ${dateRange(report.event.starts_on, report.event.ends_on)}`,
    keepWithNext: true,
  });
  rows.push({ kind: "space", height: 10 });
  if (!report.eventSummary)
    text("Laporan hasil pengamatan selama proses Darul Arqam Dasar", 9, MUTED);

  const versionLines: string[] = [];

  rows.push({
    kind: "heroSplit",
    leftTitle: report.eventSummary ? "RINGKASAN EKSEKUTIF" : "PROFIL PESERTA",
    profileRows: report.eventSummary
      ? undefined
      : [
          {
            label: "Nama",
            valueLines: wrapWidth(
              report.participant.display_name || "Belum diisi",
              198,
              9.5,
              true,
            ).slice(0, 2),
            bold: true,
          },
          {
            label: "NIM",
            valueLines: [report.participant.student_number || "Belum diisi"],
          },
          {
            label: "Komisariat/Unit",
            valueLines: wrapWidth(
              report.participant.commissariat ||
                report.event.commissariat ||
                "Belum diisi",
              198,
              8.5,
              false,
            ).slice(0, 2),
          },
          {
            label: "Nama DAD",
            valueLines: wrapWidth(
              report.event.name || "Belum diisi",
              198,
              8.5,
              false,
            ).slice(0, 2),
          },
        ],
    summaryLines: report.eventSummary
      ? wrapWidth(
          report.summaryText ||
            "Laporan menggunakan data snapshot final yang tersedia.",
          292,
          8.5,
          false,
        ).slice(0, 5)
      : undefined,
    versionLines,
    rightTitle: report.eventSummary
      ? "RATA-RATA KESELURUHAN"
      : "RINGKASAN NILAI",
    overallScore,
    categoryText: category(overallScore),
    decisionText: report.eventSummary
      ? undefined
      : decisionLabel(collective.decision),
    decisionTone: decisionToneFor(collective.decision),
    statusText: report.publishedAt ? "Diterbitkan" : "Belum diterbitkan",
    publishedText: moneyDate(report.publishedAt),
    keepWithNext: true,
  });
  rows.push({ kind: "space", height: 8 });
  rows.push({ kind: "scoreBand", value: overallScore });
  if (data.aggregationMode === "material_average") {
    const hasPeribadahan = (report.materialHistory ?? []).some((item) =>
      materialLabelOrFallback(item.label).includes("Peribadahan"),
    );
    const summaryText = `Nilai akhir gabungan adalah rata-rata ${data.materialScores?.length ?? 0} materi Pelatihan yang memiliki penilaian${hasPeribadahan ? ", termasuk Peribadahan. Aspek Peribadahan tetap ditampilkan terpisah." : "."}`;
    wrapWidth(summaryText, CONTENT_W, 8, false).forEach((line) =>
      text(line, 8, MUTED),
    );
    rows.push({ kind: "space", height: 6 });
  }
  rows.push({ kind: "space", height: 10 });

  const aspectItems = aspects.map((aspect) => ({
    name: aspect.aspectName ?? aspect.aspect_name ?? "Aspek",
    value: score100Of(aspect),
  }));

  if (!report.eventSummary) {
    heading("RINGKASAN HASIL OBSERVASI");
    const materialSummary = (report.materialHistory ?? []).filter(
      (item) => typeof item.score === "number",
    );
    // Nama materi bersih (tanpa awalan "Pelatihan v1 ·" dari label beku lama,
    // tanpa label posisional). Fallback jujur bila nama tidak tercatat.
    const shortMaterialLabel = (label: string) =>
      materialLabelOrFallback(label);
    const score5 = (value: number | null) =>
      value === null ? null : Number(value) / 20;
    rows.push({
      kind: "tableHead",
      cols: [
        { x: 46, lines: ["ASPEK PENILAIAN"] },
        { x: 250, lines: ["SKOR (1-5)"], align: "right" },
        { x: 330, lines: ["INTERPRETASI"] },
        { x: 400, lines: ["NAMA MATERI"] },
        { x: 549, lines: ["SKOR (1-5)"], align: "right" },
      ],
      keepWithNext: true,
      repeatable: true,
    });
    const rowCount = Math.max(aspectItems.length, materialSummary.length);
    for (let index = 0; index < rowCount; index += 1) {
      const aspect = aspectItems[index];
      const material = materialSummary[index];
      const aspect5 = aspect ? score5(aspect.value) : null;
      const material5 = material ? score5(material.score) : null;
      rows.push({
        kind: "tableRow",
        zebra: index % 2 === 1,
        cols: [
          cell(aspect?.name ?? "", 150, 46, 2),
          {
            x: 250,
            align: "right",
            lines: [aspect5 === null ? "-" : aspect5.toFixed(2)],
          },
          cell(aspect ? category(aspect.value) : "", 65, 330, 2),
          cell(material ? shortMaterialLabel(material.label) : "", 130, 400, 2),
          {
            x: 549,
            align: "right",
            lines: [material5 === null ? "-" : material5.toFixed(2)],
          },
        ],
      });
    }
    const aspectValues = aspectItems
      .map((item) => item.value)
      .filter((value): value is number => typeof value === "number");
    const aspectAverage = aspectValues.length
      ? aspectValues.reduce((sum, value) => sum + value, 0) /
        aspectValues.length /
        20
      : null;
    const materialValues = materialSummary
      .map((item) => Number(item.score))
      .filter((value) => Number.isFinite(value));
    const materialAverage = materialValues.length
      ? materialValues.reduce((sum, value) => sum + value, 0) /
        materialValues.length /
        20
      : null;
    rows.push({
      kind: "tableRow",
      cols: [
        cell("Rata-rata keseluruhan", 150, 46, 2),
        {
          x: 250,
          align: "right",
          bold: true,
          lines: [aspectAverage === null ? "-" : aspectAverage.toFixed(2)],
        },
        cell(
          aspectAverage === null ? "-" : category(aspectAverage * 20),
          65,
          330,
          2,
        ),
        cell("Rata-rata keseluruhan", 130, 400, 2),
        {
          x: 549,
          align: "right",
          bold: true,
          lines: [materialAverage === null ? "-" : materialAverage.toFixed(2)],
        },
      ],
    });
    rows.push({ kind: "space", height: 12 });
  } else {
    heading("ASPEK PENILAIAN");
    rows.push({
      kind: "tableHead",
      cols: [
        { x: 46, lines: ["ASPEK"] },
        { x: 549, lines: ["HASIL SKOR (0-100)"], align: "right" },
      ],
      keepWithNext: true,
    });
    for (const item of aspectItems) {
      rows.push({ kind: "aspectScore", name: item.name, value: item.value });
    }
    rows.push({ kind: "space", height: 10 });
  }

  const materialChart = (report.materialHistory ?? []).filter(
    (item) => item.score !== null,
  );
  const publishedCombined =
    report.snapshotData?.aggregationMode === "material_average" &&
    Boolean(report.publishedAt);
  const hasMaterialRecap =
    !report.eventSummary && Boolean(report.materialRecap?.length);
  if (materialChart.length >= 2 && !report.eventSummary) {
    rows.push({ kind: "pageBreak" });
    heading("LAMPIRAN — GRAFIK DAN REKAP MATERI");
  }
  if (materialChart.length >= 2) {
    heading("GRAFIK RATA-RATA NILAI PER MATERI");
    rows.push({
      kind: "materialTrend",
      items: materialChart.map((item) => ({
        label: materialLabelOrFallback(item.label),
        value: item.score,
      })),
      keepWithNext: true,
    });
    // Legenda menyebut nama asli tiap titik dalam urutan yang sama dengan
    // sumbu grafik dan tabel; tanpa awalan posisional "M1 =".
    const legend = materialChart
      .map((item) => materialLabelOrFallback(item.label))
      .join("; ");
    wrapWidth(legend, CONTENT_W, 8, false).forEach((line) =>
      text(line, 8, MUTED),
    );
    rows.push({ kind: "space", height: 10 });

    if (!hasMaterialRecap) {
      heading("RINGKASAN PER MATERI");
      rows.push({
        kind: "tableHead",
        cols: [
          { x: 46, lines: ["MATERI"] },
          { x: 455, lines: ["NILAI"], align: "right" },
          { x: 549, lines: ["PERUBAHAN"], align: "right" },
        ],
        keepWithNext: true,
        repeatable: true,
      });
      materialChart.forEach((item, index) => {
        const previous = materialChart[index - 1];
        const delta =
          index === 0 || item.score === null || previous?.score == null
            ? null
            : Number(item.score) - Number(previous.score);
        rows.push({
          kind: "tableRow",
          zebra: index % 2 === 1,
          cols: [
            cell(materialLabelOrFallback(item.label), 320, 46, 2),
            {
              x: 455,
              align: "right",
              bold: item.score !== null,
              color: item.score === null ? MUTED : INK,
              lines: [
                item.score === null
                  ? "Belum tersedia"
                  : `${Number(item.score).toFixed(1)}/100`,
              ],
            },
            {
              x: 549,
              align: "right",
              bold: delta !== null,
              color: delta === null ? MUTED : delta >= 0 ? PASS_TEXT : MAROON,
              lines: [
                delta === null
                  ? "-"
                  : `${delta >= 0 ? "+" : ""}${delta.toFixed(1)}`,
              ],
            },
          ],
        });
      });
      rows.push({ kind: "space", height: 12 });
    }
  } else if ((report.materialHistory ?? []).length === 1 && hasMaterialRecap) {
    wrapWidth(
      "Grafik rata-rata per materi belum tersedia karena hanya satu materi yang diterbitkan. Lihat REKAP NILAI PER MATERI di bawah.",
      CONTENT_W,
      8.5,
      false,
    ).forEach((line) => text(line, 8.5, MUTED));
    rows.push({ kind: "space", height: 8 });
  }

  if (!report.eventSummary && report.materialRecap?.length) {
    heading("REKAP NILAI PER MATERI");
    rows.push({
      kind: "tableHead",
      cols: [
        { x: 46, lines: ["MATERI"] },
        { x: 194, lines: ["NILAI (0-100)"] },
        { x: 264, lines: ["PERUBAHAN"] },
        { x: 326, lines: ["STATUS"] },
        { x: 390, lines: ["ASPEK"] },
      ],
      keepWithNext: true,
      repeatable: true,
    });
    let previousRecapScore: number | null = null;
    report.materialRecap.forEach((item, index) => {
      const statusFinal = publishedCombined || item.status === "final";
      const delta =
        item.score === null || previousRecapScore === null
          ? null
          : item.score - previousRecapScore;
      if (item.score !== null) previousRecapScore = item.score;
      rows.push({
        kind: "tableRow",
        zebra: index % 2 === 1,
        cols: [
          cell(materialLabelOrFallback(item.label), 140, 46, 3),
          {
            x: 194,
            bold: item.score !== null,
            color: item.score === null ? MUTED : INK,
            lines: [
              item.score === null
                ? "Belum tersedia"
                : `${item.score.toFixed(1)}/100`,
            ],
          },
          {
            x: 264,
            bold: delta !== null,
            color: delta === null ? MUTED : delta >= 0 ? PASS_TEXT : MAROON,
            lines: [
              delta === null
                ? "-"
                : `${delta >= 0 ? "+" : ""}${delta.toFixed(1)}`,
            ],
          },
          {
            x: 326,
            lines: [statusFinal ? "Final" : "Sementara"],
            pill: {
              text: statusFinal ? "Final" : "Sementara",
              tone: statusFinal ? "maroon" : "muted",
            },
          },
          {
            x: 390,
            lines: item.aspects.length
              ? item.aspects
                  .slice(0, 2)
                  .map((aspect) =>
                    truncateWidth(
                      `${aspect.name}: ${
                        aspect.score === null
                          ? "-"
                          : `${aspect.score.toFixed(1)}/100`
                      }`,
                      159,
                      8,
                      false,
                    ),
                  )
              : ["-"],
          },
        ],
      });
    });
    rows.push({ kind: "space", height: 4 });
    wrapWidth(
      publishedCombined
        ? "Rekap ini berasal dari snapshot gabungan yang sudah diterbitkan; snapshot tetap tidak diubah. Perubahan adalah selisih terhadap materi sebelumnya yang memiliki nilai."
        : "Nilai sementara dihitung dari penilaian terkini; bukan hasil resmi dan tidak mengubah snapshot. Perubahan adalah selisih terhadap materi sebelumnya yang memiliki nilai.",
      CONTENT_W,
      8,
      false,
    ).forEach((line) => text(line, 8, MUTED));
    rows.push({ kind: "space", height: 12 });
  }

  if (report.eventSummary) {
    heading("RINGKASAN ASPEK");
    for (const aspect of aspects) {
      const aspectScore = score100Of(aspect);
      text(
        `${aspect.aspectName ?? aspect.aspect_name ?? "Aspek"} - ${aspectScore === null ? "-" : `${aspectScore.toFixed(1)}/100`} · bobot ${aspect.weight == null ? "Belum tercatat" : `${Number(aspect.weight)}%`}`,
        9,
        INK,
      );
    }
    rows.push({ kind: "space", height: 12 });
  }

  if (report.eventSummary) {
    heading("STATUS CAKUPAN DATA");
    wrapWidth(
      collective.strengths || "Belum ada catatan kekuatan yang disahkan.",
      CONTENT_W,
      9,
      false,
    ).forEach((line) => text(line, 9, INK));
    rows.push({ kind: "space", height: 8 });
    heading("KETERBATASAN DATA");
    wrapWidth(
      collective.developmentAreas ||
        "Belum ada area pengembangan yang disahkan.",
      CONTENT_W,
      9,
      false,
    ).forEach((line) => text(line, 9, INK));
    rows.push({ kind: "space", height: 10 });
  } else {
    const priorityNames = indicators
      .filter((item) => item.average != null)
      .sort((first, second) => Number(first.average) - Number(second.average))
      .slice(0, 3)
      .map(
        (item) =>
          report.indicatorNames?.[item.indicatorId ?? ""] ??
          item.indicatorId ??
          "Indikator",
      );
    const developmentText = [
      collective.developmentAreas ||
        "Belum ada area pengembangan yang disahkan.",
      priorityNames.length
        ? `Indikator prioritas: ${priorityNames.join("; ")}.`
        : "",
    ]
      .filter(Boolean)
      .join(" ");
    rows.push({
      kind: "callout",
      title: "RINGKASAN PERKEMBANGAN",
      lines: wrapWidth(
        collective.summary ||
          collective.decisionRationale ||
          "Belum ada ringkasan perkembangan yang disahkan.",
        490,
        9,
        false,
      ),
      accent: MAROON,
    });
    rows.push({ kind: "space", height: 10 });
    rows.push({
      kind: "callout",
      title: "KEKUATAN UTAMA",
      lines: wrapWidth(
        collective.strengths || "Belum ada catatan kekuatan yang disahkan.",
        490,
        9,
        false,
      ),
      accent: PASS_TEXT,
    });
    rows.push({ kind: "space", height: 10 });
    rows.push({
      kind: "callout",
      title: "AREA PENGEMBANGAN",
      lines: wrapWidth(developmentText, 490, 9, false),
      accent: WARN_TEXT,
    });
    rows.push({ kind: "space", height: 12 });
  }

  const evidenceBullets = report.eventSummary
    ? []
    : evidenceSummaryBullets(collective.evidenceSummary);
  if (
    !report.eventSummary &&
    evidenceBullets.length &&
    collective.evidenceSummaryApprovedAt
  ) {
    rows.push({
      kind: "callout",
      title: "RINGKASAN BUKTI OBSERVASI (DISETUJUI)",
      // Tiap poin dibungkus terpisah dan diawali "- "; teks lama digabung
      // sebagai poin yang sama, bukan satu paragraf wrapWidth panjang.
      lines: evidenceBullets.flatMap((bullet) =>
        wrapWidth(`- ${bullet}`, 478, 9, false),
      ),
      accent: MAROON,
    });
    rows.push({ kind: "space", height: 12 });
  }

  heading("REKOMENDASI PENDAMPINGAN");
  const recommendations = Array.isArray(data.approvedRecommendations)
    ? [
        ...new Set(
          data.approvedRecommendations
            .map((item) => shortenRecommendation(item.recommendation))
            .filter(Boolean),
        ),
      ]
    : [];
  if (recommendations.length) {
    recommendations.forEach((item, index) =>
      wrapWidth(`${index + 1}. ${item}`, CONTENT_W - 8, 9, false).forEach(
        (line, lineIdx) =>
          text(line, 9, INK, lineIdx === 0 ? X_LEFT : X_LEFT + 12),
      ),
    );
  } else if (!collective.recommendationSummary) {
    text(
      report.eventSummary
        ? "Belum cukup pola rekomendasi yang berulang untuk dirangkum."
        : "Belum ada rekomendasi yang disahkan.",
      9,
      MUTED,
    );
  }
  if (collective.recommendationSummary) {
    wrapWidth(collective.recommendationSummary, CONTENT_W, 9, false).forEach(
      (line) => text(line, 9, INK),
    );
  }
  rows.push({ kind: "space", height: 10 });

  if (report.eventSummary) {
    heading("CATATAN METODOLOGI");
    wrapWidth(
      "Skor dan distribusi dihitung dari snapshot final. Data Draft/Submitted dan catatan internal penilai tidak digunakan.",
      CONTENT_W,
      9,
      false,
    ).forEach((line) => text(line, 9, INK));
    rows.push({ kind: "space", height: 10 });
  }

  if (report.eventSummary) {
    heading("ALASAN KEPUTUSAN");
    wrapWidth(
      collective.decisionRationale ||
        "Belum ada alasan yang tercatat di snapshot.",
      CONTENT_W,
      9,
      false,
    ).forEach((line) => text(line, 9, INK));
    rows.push({ kind: "space", height: 14 });
    rows.push({
      kind: "approvalCard",
      items: [
        {
          label: "Dinilai oleh",
          valueLines: wrapWidth(
            report.evaluatorNames || "Belum tercatat",
            152,
            9,
            true,
          ).slice(0, 3),
        },
        {
          label: "Disahkan oleh",
          valueLines: wrapWidth(
            report.approverName || "Belum tercatat",
            152,
            9,
            true,
          ).slice(0, 3),
        },
        {
          label: "Tanggal disahkan",
          valueLines: [moneyDate(report.approvedAt ?? report.publishedAt)],
        },
      ],
    });
  } else {
    wrapWidth(
      "Catatan: hasil ini menggambarkan perilaku yang teramati selama DAD, bukan label permanen atas privasi peserta. N/O tidak dihitung sebagai nilai nol.",
      CONTENT_W,
      8,
      false,
    ).forEach((line) => text(line, 8, MUTED));
    rows.push({ kind: "space", height: 14 });
    text(
      `Disahkan tanggal: ${moneyDate(report.approvedAt ?? report.publishedAt)}`,
      9,
      INK,
    );
    rows.push({ kind: "space", height: 8 });
    rows.push({
      kind: "approvalCard",
      items: [
        {
          label: "Observer",
          valueLines: wrapWidth(
            report.observerNames || report.evaluatorNames || "Belum tercatat",
            152,
            9,
            true,
          ).slice(0, 3),
        },
        {
          label: "Penilai",
          valueLines: wrapWidth(
            report.penilaiNames || report.approverName || "Belum tercatat",
            152,
            9,
            true,
          ).slice(0, 3),
        },
        {
          label: "Instruktur",
          valueLines: wrapWidth(
            report.instructorNames || "Belum tercatat",
            152,
            9,
            true,
          ).slice(0, 3),
        },
      ],
    });
  }

  return rows;
}

function paginate(rows: DrawRow[]): DrawRow[][] {
  const pages: DrawRow[][] = [];
  let page: DrawRow[] = [];
  let used = 0;
  const limit = 716;
  let activeTableHead: Extract<DrawRow, { kind: "tableHead" }> | null = null;

  const blockHeight = (start: number) => {
    let height = 0;
    for (let index = start; index < rows.length; index += 1) {
      const row = rows[index];
      height += rowHeight(row);
      if (!("keepWithNext" in row && row.keepWithNext === true)) break;
    }
    return height;
  };

  rows.forEach((row, index) => {
    if (row.kind === "tableHead") {
      activeTableHead = row.repeatable ? row : null;
    } else if (row.kind !== "tableRow") {
      activeTableHead = null;
    }
    if (row.kind === "pageBreak") {
      if (page.length) {
        pages.push(page);
        page = [];
        used = 0;
      }
      return;
    }

    const needed = blockHeight(index);
    if (used + needed > limit && page.length) {
      pages.push(page);
      page = [];
      used = 0;
      if (row.kind === "tableRow" && activeTableHead) {
        const continued: Extract<DrawRow, { kind: "tableHead" }> = {
          ...activeTableHead,
          cols: activeTableHead.cols.map((col, colIndex) =>
            colIndex === 0 && col.lines[0]
              ? { ...col, lines: [`${col.lines[0]} (lanjutan)`] }
              : col,
          ),
        };
        page.push(continued);
        used += rowHeight(continued);
      }
    }
    if (page.length === 0 && row.kind === "space") return;
    page.push(row);
    used += rowHeight(row);
  });
  if (page.length) pages.push(page);
  return pages;
}

function drawText(
  stream: string[],
  value: string,
  x: number,
  y: number,
  size: number,
  color: string,
  bold: boolean,
) {
  stream.push(
    `${color} rg BT /${bold ? "F2" : "F1"} ${size} Tf 1 0 0 1 ${x.toFixed(1)} ${y.toFixed(1)} Tm (${pdfEscape(value)}) Tj ET`,
  );
}

function drawTextRight(
  stream: string[],
  value: string,
  rightX: number,
  y: number,
  size: number,
  color: string,
  bold: boolean,
) {
  const width = measureText(value, size, bold);
  drawText(stream, value, rightX - width, y, size, color, bold);
}

function drawTextCenter(
  stream: string[],
  value: string,
  centerX: number,
  y: number,
  size: number,
  color: string,
  bold: boolean,
) {
  const width = measureText(value, size, bold);
  drawText(stream, value, centerX - width / 2, y, size, color, bold);
}

function fillRect(
  stream: string[],
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
) {
  stream.push(
    `${color} rg ${x.toFixed(1)} ${y.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)} re f`,
  );
}

function strokeRect(
  stream: string[],
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  lineWidth = 0.5,
) {
  stream.push(
    `${color} RG ${lineWidth} w ${x.toFixed(1)} ${y.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)} re S`,
  );
}

function drawLine(
  stream: string[],
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  lineWidth = 0.5,
  dashed = false,
) {
  if (dashed) {
    stream.push(
      `${color} RG ${lineWidth} w [3 3] 0 d ${x1.toFixed(1)} ${y1.toFixed(1)} m ${x2.toFixed(1)} ${y2.toFixed(1)} l S [] 0 d`,
    );
  } else {
    stream.push(
      `${color} RG ${lineWidth} w ${x1.toFixed(1)} ${y1.toFixed(1)} m ${x2.toFixed(1)} ${y2.toFixed(1)} l S`,
    );
  }
}

function drawCircle(
  stream: string[],
  cx: number,
  cy: number,
  r: number,
  fillColor: string,
  strokeColor?: string,
  lineWidth = 0.8,
) {
  const k = 0.55228475 * r;
  const path = [
    `${(cx + r).toFixed(2)} ${cy.toFixed(2)} m`,
    `${(cx + r).toFixed(2)} ${(cy + k).toFixed(2)} ${(cx + k).toFixed(2)} ${(cy + r).toFixed(2)} ${cx.toFixed(2)} ${(cy + r).toFixed(2)} c`,
    `${(cx - k).toFixed(2)} ${(cy + r).toFixed(2)} ${(cx - r).toFixed(2)} ${(cy + k).toFixed(2)} ${(cx - r).toFixed(2)} ${cy.toFixed(2)} c`,
    `${(cx - r).toFixed(2)} ${(cy - k).toFixed(2)} ${(cx - k).toFixed(2)} ${(cy - r).toFixed(2)} ${cx.toFixed(2)} ${(cy - r).toFixed(2)} c`,
    `${(cx + k).toFixed(2)} ${(cy - r).toFixed(2)} ${(cx + r).toFixed(2)} ${(cy - k).toFixed(2)} ${(cx + r).toFixed(2)} ${cy.toFixed(2)} c`,
  ].join(" ");
  stream.push(`${fillColor} rg ${path} f`);
  if (strokeColor) {
    stream.push(`${strokeColor} RG ${lineWidth} w ${path} S`);
  }
}

function drawPill(
  stream: string[],
  label: string,
  x: number,
  baselineY: number,
  size: number,
  tone: PillTone,
  bold = true,
): number {
  const { bg, fg, border } = pillColors(tone);
  const padX = 6;
  const textW = measureText(label, size, bold);
  const w = textW + padX * 2;
  const h = size + 6;
  const rectY = baselineY - 3.5;
  fillRect(stream, x, rectY, w, h, bg);
  strokeRect(stream, x, rectY, w, h, border, 0.45);
  drawText(stream, label, x + padX, baselineY, size, fg, bold);
  return w;
}

function drawRadar(
  stream: string[],
  items: { label: string; value: number | null }[],
  centerX: number,
  centerY: number,
  radius: number,
  minX: number,
  maxX: number,
) {
  const count = items.length;
  const pointAt = (index: number, ratio: number) => {
    const angle = Math.PI / 2 - (index * 2 * Math.PI) / count;
    return {
      x: centerX + Math.cos(angle) * radius * ratio,
      y: centerY + Math.sin(angle) * radius * ratio,
    };
  };
  const closedPath = (points: { x: number; y: number }[]) =>
    `${points
      .map(
        (point, index) =>
          `${point.x.toFixed(1)} ${point.y.toFixed(1)} ${index === 0 ? "m" : "l"}`,
      )
      .join(" ")} ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)} l`;

  for (const ratio of [0.25, 0.5, 0.75, 1]) {
    stream.push(
      `${TRACK} RG 0.45 w ${closedPath(items.map((_, index) => pointAt(index, ratio)))} S`,
    );
  }
  items.forEach((_, index) => {
    const point = pointAt(index, 1);
    drawLine(stream, centerX, centerY, point.x, point.y, TRACK, 0.45);
  });

  if (count >= 3) {
    const shape = items.map((item, index) =>
      pointAt(index, Math.max(0, Math.min(1, (item.value ?? 0) / 100))),
    );
    stream.push(`${MAROON_SOFT} rg ${closedPath(shape)} f`);
    stream.push(`${MAROON} RG 1.3 w ${closedPath(shape)} S`);
    shape.forEach((pt) => drawCircle(stream, pt.x, pt.y, 2.2, MAROON));
  }

  drawText(
    stream,
    "50",
    centerX + 2.5,
    centerY + radius * 0.5 - 2,
    5.5,
    MUTED,
    false,
  );
  drawText(
    stream,
    "100",
    centerX + 2.5,
    centerY + radius - 4,
    5.5,
    MUTED,
    false,
  );

  items.forEach((item, index) => {
    const angle = Math.PI / 2 - (index * 2 * Math.PI) / count;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const anchor = pointAt(index, 1.15);
    const lines = wrapWidth(item.label, 66, 6.5, false).slice(0, 2);
    lines.forEach((line, lineIndex) => {
      const lineY =
        sin > 0.7
          ? anchor.y + (lines.length - 1 - lineIndex) * 7.5
          : sin < -0.7
            ? anchor.y - 4 - lineIndex * 7.5
            : anchor.y + 3 - lineIndex * 7.5;
      const w = measureText(line, 6.5, false);
      let drawX = anchor.x;
      if (Math.abs(cos) < 0.25) {
        drawX = centerX - w / 2;
      } else if (cos < 0) {
        drawX = anchor.x - w;
      }
      drawX = Math.max(minX, Math.min(maxX - w, drawX));
      drawText(stream, line, drawX, lineY, 6.5, INK, false);
    });
  });
}

function drawRow(stream: string[], row: DrawRow, topY: number) {
  const height = rowHeight(row);

  if (row.kind === "pageBreak") return;

  if (row.kind === "masthead") {
    drawText(stream, row.org, X_LEFT, topY - 10, 8.5, MUTED, false);
    drawText(stream, row.title, X_LEFT, topY - 32, 20, MAROON, true);
    const sameLine =
      measureText(row.eventName, 11, true) +
        measureText(row.dateLine, 8.5, false) +
        20 <=
      CONTENT_W;
    drawText(stream, row.eventName, X_LEFT, topY - 49, 11, INK, true);
    if (sameLine) {
      drawTextRight(
        stream,
        row.dateLine,
        X_RIGHT,
        topY - 49,
        8.5,
        MUTED,
        false,
      );
    } else {
      drawText(stream, row.dateLine, X_LEFT, topY - 62, 8.5, MUTED, false);
    }
    const ruleY = topY - height + 4;
    drawLine(stream, X_LEFT, ruleY, X_RIGHT, ruleY, MAROON, 1.2);
    drawLine(stream, X_LEFT, ruleY - 2.5, X_RIGHT, ruleY - 2.5, TRACK, 0.45);
    return;
  }

  if (row.kind === "heroSplit") {
    const leftRight = 336;
    const cardLeft = 352;
    const cardW = X_RIGHT - cardLeft;
    const cardBottom = topY - height;

    drawText(stream, row.leftTitle, X_LEFT, topY - 11, 9.5, MAROON, true);
    drawLine(stream, X_LEFT, topY - 16, leftRight, topY - 16, MAROON, 0.6);

    let ly = topY - 30;
    if (row.profileRows) {
      for (const item of row.profileRows) {
        drawText(stream, item.label, X_LEFT, ly, 8, MUTED, false);
        item.valueLines.forEach((line, idx) =>
          drawText(
            stream,
            line,
            136,
            ly - idx * 12,
            item.bold ? 9.5 : 8.5,
            INK,
            Boolean(item.bold),
          ),
        );
        ly -= Math.max(1, item.valueLines.length) * 12 + 5;
      }
    }
    if (row.summaryLines) {
      row.summaryLines.forEach((line) => {
        drawText(stream, line, X_LEFT, ly, 8.5, INK, false);
        ly -= 12;
      });
      ly -= 4;
    }
    if (row.versionLines.length) {
      drawText(stream, "Framework / rubrik", X_LEFT, ly, 8, MUTED, false);
      row.versionLines.forEach((line, idx) =>
        drawText(stream, line, 136, ly - idx * 12, 8.5, INK, false),
      );
    }

    fillRect(stream, cardLeft, cardBottom, cardW, height, SURFACE);
    strokeRect(stream, cardLeft, cardBottom, cardW, height, TRACK, 0.5);
    fillRect(stream, cardLeft, cardBottom, 3, height, MAROON);

    const cx = cardLeft + 12;
    const cRight = X_RIGHT - 12;
    drawText(stream, row.rightTitle, cx, topY - 14, 8.5, MAROON, true);

    if (row.overallScore !== null) {
      const scoreStr = row.overallScore.toFixed(1);
      drawText(stream, scoreStr, cx, topY - 43, 25, MAROON, true);
      const sw = measureText(scoreStr, 25, true);
      drawText(stream, "/ 100", cx + sw + 4, topY - 41, 10, MUTED, false);
    } else {
      drawText(stream, "Belum tersedia", cx, topY - 39, 12, MUTED, true);
    }

    let ry = topY - 62;
    drawText(stream, "Kategori", cx, ry, 7.5, MUTED, false);
    const catW = measureText(row.categoryText, 7.5, true) + 12;
    drawPill(
      stream,
      row.categoryText,
      cRight - catW,
      ry,
      7.5,
      row.overallScore === null ? "muted" : "maroon",
    );
    ry -= 18;

    if (row.decisionText) {
      drawText(stream, "Keputusan", cx, ry, 7.5, MUTED, false);
      const decW = measureText(row.decisionText, 7.5, true) + 12;
      drawPill(
        stream,
        row.decisionText,
        cRight - decW,
        ry,
        7.5,
        row.decisionTone ?? "muted",
      );
      ry -= 14;
    } else {
      ry -= 4;
    }

    drawLine(stream, cx, ry, cRight, ry, TRACK, 0.45);
    ry -= 12;
    drawText(stream, "Status", cx, ry, 7.5, MUTED, false);
    drawTextRight(stream, row.statusText, cRight, ry, 8, INK, true);
    ry -= 13;
    drawText(stream, "Diterbitkan", cx, ry, 7.5, MUTED, false);
    drawTextRight(stream, row.publishedText, cRight, ry, 8, INK, false);
    return;
  }

  if (row.kind === "scoreBand") {
    const left = X_LEFT;
    const right = X_RIGHT;
    const barW = right - left;
    const barTop = topY - 24;
    const barH = 12;
    const barBottom = barTop - barH;
    const bands = [
      { at: 0, label: "Perlu pengembangan", bg: "0.910 0.918 0.933" },
      { at: 60, label: "Cukup", bg: "0.882 0.894 0.914" },
      { at: 75, label: "Baik", bg: "0.855 0.871 0.898" },
      { at: 90, label: "Sangat baik", bg: "0.827 0.847 0.882" },
    ];

    drawText(
      stream,
      "Posisi skor pada skala 0-100",
      left,
      topY - 10,
      8.5,
      INK,
      true,
    );
    const rightHint =
      row.value === null
        ? "Belum tersedia"
        : `Skor: ${row.value.toFixed(1)}/100 (${category(row.value)})`;
    drawTextRight(
      stream,
      rightHint,
      right,
      topY - 10,
      8,
      row.value === null ? MUTED : MAROON,
      row.value !== null,
    );

    bands.forEach((band, index) => {
      const next = bands[index + 1]?.at ?? 100;
      const sx = left + (barW * band.at) / 100;
      const sw = (barW * (next - band.at)) / 100;
      fillRect(stream, sx, barBottom, sw, barH, band.bg);
    });

    if (row.value !== null) {
      const clamped = Math.max(0, Math.min(100, row.value));
      const filled = (barW * clamped) / 100;
      fillRect(stream, left, barBottom, filled, barH, MAROON);
      const markerX = left + filled;
      bands.slice(1).forEach((band) => {
        const divX = left + (barW * band.at) / 100;
        drawLine(stream, divX, barBottom, divX, barTop, "1 1 1", 1.2);
      });
      fillRect(stream, markerX - 1.5, barBottom - 3, 3, barH + 6, INK);
      const valText = clamped.toFixed(1);
      const valW = measureText(valText, 7.5, true);
      const labelX = Math.max(
        left + valW / 2,
        Math.min(right - valW / 2, markerX),
      );
      drawTextCenter(stream, valText, labelX, barTop + 4.5, 7.5, INK, true);
    } else {
      bands.slice(1).forEach((band) => {
        const divX = left + (barW * band.at) / 100;
        drawLine(stream, divX, barBottom, divX, barTop, "1 1 1", 1.2);
      });
    }

    drawText(stream, "0", left, barBottom - 8.5, 6.5, MUTED, false);
    for (const tick of [60, 75, 90]) {
      const tx = left + (barW * tick) / 100;
      drawLine(stream, tx, barBottom - 2, tx, barBottom, MUTED, 0.5);
      drawTextCenter(
        stream,
        String(tick),
        tx,
        barBottom - 8.5,
        6.5,
        MUTED,
        false,
      );
    }
    drawTextRight(stream, "100", right, barBottom - 8.5, 6.5, MUTED, false);

    bands.forEach((band, index) => {
      const next = bands[index + 1]?.at ?? 100;
      const center = left + (barW * (band.at + next)) / 200;
      const active =
        row.value !== null &&
        row.value >= band.at &&
        (index === bands.length - 1 || row.value < next);
      drawTextCenter(
        stream,
        band.label,
        center,
        barBottom - 18.5,
        7,
        active ? MAROON_DARK : MUTED,
        active,
      );
    });
    return;
  }

  if (row.kind === "aspectAndRadar") {
    const leftRight = 336;
    const barW = leftRight - X_LEFT;
    const rightLeft = 352;
    const rightW = X_RIGHT - rightLeft;

    drawText(stream, "ASPEK PENILAIAN", X_LEFT, topY - 11, 10, MAROON, true);
    drawLine(stream, X_LEFT, topY - 16, leftRight, topY - 16, MAROON, 0.6);
    drawText(stream, "ASPEK", X_LEFT, topY - 28, 7.5, MAROON, true);
    drawTextRight(
      stream,
      "HASIL SKOR (0-100)",
      leftRight,
      topY - 28,
      7.5,
      MAROON,
      true,
    );
    drawLine(stream, X_LEFT, topY - 33, leftRight, topY - 33, TRACK, 0.6);

    let ay = topY - 46;
    for (const aspect of row.aspects) {
      const name = truncateWidth(aspect.name, 224, 8.5, true);
      drawText(stream, name, X_LEFT, ay, 8.5, INK, true);
      const valLabel =
        aspect.value === null
          ? "Belum tersedia"
          : `${aspect.value.toFixed(1)}/100`;
      drawTextRight(
        stream,
        valLabel,
        leftRight,
        ay,
        8.5,
        aspect.value === null ? MUTED : MAROON_DARK,
        aspect.value !== null,
      );
      const barY = ay - 10;
      fillRect(stream, X_LEFT, barY, barW, 6.5, TRACK);
      if (aspect.value !== null) {
        const clamped = Math.max(0, Math.min(100, aspect.value));
        fillRect(stream, X_LEFT, barY, (barW * clamped) / 100, 6.5, MAROON);
      }
      for (const threshold of [60, 75]) {
        const tx = X_LEFT + (barW * threshold) / 100;
        drawLine(stream, tx, barY, tx, barY + 6.5, "1 1 1", 0.7);
      }
      ay -= 28;
    }

    drawText(
      stream,
      "PETA KOMPETENSI ASPEK",
      rightLeft,
      topY - 11,
      10,
      MAROON,
      true,
    );
    drawLine(stream, rightLeft, topY - 16, X_RIGHT, topY - 16, MAROON, 0.6);

    const cardTop = topY - 22;
    const cardBottom = topY - height + 16;
    const cardH = cardTop - cardBottom;
    fillRect(stream, rightLeft, cardBottom, rightW, cardH, SURFACE);
    strokeRect(stream, rightLeft, cardBottom, rightW, cardH, TRACK, 0.5);

    const centerX = rightLeft + rightW / 2;
    const centerY = cardBottom + cardH / 2 - 2;
    drawRadar(
      stream,
      row.radarItems,
      centerX,
      centerY,
      46,
      rightLeft + 6,
      X_RIGHT - 6,
    );

    drawText(
      stream,
      "Gambaran bentuk profil; angka pasti di samping.",
      rightLeft,
      topY - height + 4,
      7,
      MUTED,
      false,
    );
    return;
  }

  if (row.kind === "aspectScore") {
    const barW = CONTENT_W;
    const name = truncateWidth(row.name, 420, 8.5, true);
    drawText(stream, name, X_LEFT, topY - 10, 8.5, INK, true);
    drawTextRight(
      stream,
      row.value === null ? "Belum tersedia" : `${row.value.toFixed(1)}/100`,
      X_RIGHT,
      topY - 10,
      8.5,
      row.value === null ? MUTED : MAROON_DARK,
      row.value !== null,
    );
    const barY = topY - 20;
    fillRect(stream, X_LEFT, barY, barW, 6.5, TRACK);
    if (row.value !== null) {
      const clamped = Math.max(0, Math.min(100, row.value));
      fillRect(stream, X_LEFT, barY, (barW * clamped) / 100, 6.5, MAROON);
    }
    for (const threshold of [60, 75]) {
      const tx = X_LEFT + (barW * threshold) / 100;
      drawLine(stream, tx, barY, tx, barY + 6.5, "1 1 1", 0.7);
    }
    return;
  }

  if (row.kind === "heading") {
    drawText(stream, row.text, X_LEFT, topY - 13, 10.5, MAROON, true);
    drawLine(stream, X_LEFT, topY - 19, X_RIGHT, topY - 19, MAROON, 0.7);
    return;
  }

  if (row.kind === "text") {
    drawText(
      stream,
      row.text,
      row.x ?? X_LEFT,
      topY - 11,
      row.size ?? 9,
      row.color ?? INK,
      false,
    );
    return;
  }

  if (row.kind === "callout") {
    drawText(stream, row.title, X_LEFT, topY - 12, 10, MAROON, true);
    drawLine(stream, X_LEFT, topY - 17, X_RIGHT, topY - 17, MAROON, 0.6);
    const boxBottom = topY - height;
    const boxH = height - 22;
    fillRect(stream, X_LEFT, boxBottom, CONTENT_W, boxH, SURFACE);
    fillRect(stream, X_LEFT, boxBottom, 2.5, boxH, row.accent);
    row.lines.forEach((line, index) =>
      drawText(
        stream,
        line,
        X_LEFT + 12,
        topY - 36 - index * 13,
        9,
        INK,
        false,
      ),
    );
    return;
  }

  if (row.kind === "tableHead") {
    fillRect(stream, X_LEFT, topY - 20, CONTENT_W, 19, HEAD_BG);
    drawLine(stream, X_LEFT, topY - 20, X_RIGHT, topY - 20, MAROON, 0.8);
    row.cols.forEach((col) => {
      const label = col.lines[0] ?? "";
      if (col.align === "right") {
        drawTextRight(stream, label, col.x, topY - 13, 7.5, MAROON_DARK, true);
      } else {
        drawText(stream, label, col.x, topY - 13, 7.5, MAROON_DARK, true);
      }
    });
    return;
  }

  if (row.kind === "tableRow") {
    const bottom = topY - height;
    if (row.zebra) fillRect(stream, X_LEFT, bottom, CONTENT_W, height, SURFACE);
    drawLine(stream, X_LEFT, bottom, X_RIGHT, bottom, TRACK, 0.35);

    row.cols.forEach((col) => {
      if (col.pill) {
        drawPill(
          stream,
          col.pill.text,
          col.x,
          topY - 13,
          7.5,
          col.pill.tone,
          true,
        );
        return;
      }
      if (col.meter5 !== undefined) {
        const label = col.lines[0] ?? "Belum tersedia";
        drawTextRight(
          stream,
          label,
          col.x,
          topY - 13,
          8.5,
          col.color ?? INK,
          Boolean(col.bold),
        );
        if (col.meter5 !== null) {
          const scoreW = measureText(label, 8.5, Boolean(col.bold));
          const meterRight = col.x - scoreW - 10;
          const segW = 8;
          const gap = 2;
          const startX = meterRight - (5 * segW + 4 * gap);
          const filledSegs = Math.round(Math.max(0, Math.min(5, col.meter5)));
          for (let seg = 0; seg < 5; seg += 1) {
            fillRect(
              stream,
              startX + seg * (segW + gap),
              topY - 13,
              segW,
              5,
              seg < filledSegs ? MAROON : TRACK,
            );
          }
        }
        return;
      }
      col.lines.forEach((line, index) => {
        const ly = topY - 13 - index * 12;
        if (col.align === "right") {
          drawTextRight(
            stream,
            line,
            col.x,
            ly,
            8.5,
            col.color ?? INK,
            Boolean(col.bold),
          );
        } else {
          drawText(
            stream,
            line,
            col.x,
            ly,
            8.5,
            col.color ?? INK,
            Boolean(col.bold),
          );
        }
      });
    });
    return;
  }

  if (row.kind === "materialTrend") {
    const axisX = 78;
    const axisRight = 532;
    const baseline = topY - 110;
    const plotHeight = 86;

    fillRect(stream, axisX, baseline, axisRight - axisX, plotHeight, SURFACE);
    drawLine(stream, axisX, baseline, axisX, baseline + plotHeight, MUTED, 0.6);
    drawLine(stream, axisX, baseline, axisRight, baseline, MUTED, 0.6);

    for (const tick of [0, 20, 40, 60, 80, 100]) {
      const tickY = baseline + (tick / 100) * plotHeight;
      drawLine(stream, axisX, tickY, axisRight, tickY, TRACK, 0.4);
      drawTextRight(
        stream,
        String(tick),
        axisX - 6,
        tickY - 2.5,
        7,
        MUTED,
        false,
      );
    }

    const values = row.items.map((item) =>
      item.value === null ? null : Math.max(0, Math.min(100, item.value)),
    );
    const valid = values.filter((value): value is number => value !== null);
    const average = valid.length
      ? valid.reduce((sum, value) => sum + value, 0) / valid.length
      : null;

    if (average !== null) {
      const averageY = baseline + (average / 100) * plotHeight;
      drawLine(stream, axisX, averageY, axisRight, averageY, MUTED, 0.6, true);
      const avgText = `Rata-rata ${average.toFixed(1)}`;
      const avgW = measureText(avgText, 7, true) + 8;
      fillRect(stream, axisRight - avgW - 4, averageY + 3, avgW, 10, SURFACE);
      drawTextRight(
        stream,
        avgText,
        axisRight - 8,
        averageY + 5,
        7,
        MUTED,
        true,
      );
    }

    const slot = (axisRight - axisX) / row.items.length;
    const points = row.items.map((_, index) => ({
      x: axisX + slot * (index + 0.5),
      y: baseline + ((values[index] ?? 0) / 100) * plotHeight,
      value: values[index],
    }));
    const plotted = points.filter((point) => point.value !== null);
    if (plotted.length >= 2) {
      stream.push(
        `${MAROON} RG 1.5 w ${plotted
          .map(
            (point, index) =>
              `${point.x.toFixed(1)} ${point.y.toFixed(1)} ${index === 0 ? "m" : "l"}`,
          )
          .join(" ")} S`,
      );
    }
    points.forEach((point, index) => {
      if (point.value !== null) {
        drawCircle(stream, point.x, point.y, 3.2, MAROON, "1 1 1", 0.8);
        const label = `${point.value.toFixed(1)}/100`;
        const lw = measureText(label, 8, true) + 6;
        const placeBelow =
          average !== null &&
          point.value < average &&
          average - point.value <= 12;
        const labelY = placeBelow ? point.y - 13 : point.y + 7;
        fillRect(stream, point.x - lw / 2, labelY - 2, lw, 10, SURFACE);
        drawTextCenter(stream, label, point.x, labelY, 8, MAROON_DARK, true);
      } else {
        drawTextCenter(
          stream,
          "Belum tersedia",
          point.x,
          baseline + 10,
          7.5,
          MUTED,
          false,
        );
      }
      // Nama asli materi pada titik yang sama (bukan "Materi N" posisional).
      // Dibungkus dalam lebar slot sampai tiga baris (ruang di bawah sumbu
      // pada tinggi baris yang ada); nama penuh tetap utuh di legenda dan
      // tabel rekap bila masih lebih panjang.
      wrapWidth(
        materialLabelOrFallback(row.items[index]?.label),
        Math.max(28, slot - 6),
        7,
        false,
      )
        .slice(0, 3)
        .forEach((line, lineIndex) => {
          drawTextCenter(
            stream,
            line,
            point.x,
            baseline - 9 - lineIndex * 9,
            7,
            INK,
            false,
          );
        });
    });
    return;
  }

  if (row.kind === "approvalCard") {
    drawText(stream, "PENGESAHAN", X_LEFT, topY - 12, 10.5, MAROON, true);
    drawLine(stream, X_LEFT, topY - 18, X_RIGHT, topY - 18, MAROON, 0.7);
    const boxBottom = topY - height;
    const boxTop = topY - 24;
    const boxH = boxTop - boxBottom;
    fillRect(stream, X_LEFT, boxBottom, CONTENT_W, boxH, SURFACE);
    strokeRect(stream, X_LEFT, boxBottom, CONTENT_W, boxH, TRACK, 0.5);
    fillRect(stream, X_LEFT, boxTop - 2, CONTENT_W, 2, MAROON);

    const cols = [52, 224, 396];
    drawLine(stream, 212, boxBottom + 8, 212, boxTop - 8, TRACK, 0.45);
    drawLine(stream, 384, boxBottom + 8, 384, boxTop - 8, TRACK, 0.45);

    row.items.forEach((item, index) => {
      const cx = cols[index] ?? X_LEFT + 12;
      drawText(stream, item.label, cx, boxTop - 16, 7.5, MUTED, false);
      item.valueLines.forEach((line, lineIdx) =>
        drawText(stream, line, cx, boxTop - 30 - lineIdx * 12, 9, INK, true),
      );
    });
    return;
  }

  if (row.kind === "space") return;
}

function buildPdf(report: ReportFileData) {
  const pages = paginate(reportRows(report));
  const objects: string[] = [];
  const pageIds = pages.map((_, index) => 5 + index * 2);
  objects[1] = "<< /Type /Catalog /Pages 2 0 R >>";
  objects[2] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pages.length} >>`;
  objects[3] =
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>";
  objects[4] =
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>";

  const rightBanner = report.eventSummary
    ? "LAPORAN KEGIATAN"
    : "RAPOR RESMI KADER";

  pages.forEach((rows, index) => {
    const pageId = 5 + index * 2;
    const contentId = pageId + 1;
    const stream: string[] = [
      `${MAROON} rg 0 805 595 37 re f`,
      `BT /F2 9.5 Tf 1 1 1 rg 1 0 0 1 40 819 Tm (IMM OBSERVER  |  DAD IMM KOTA BANDUNG) Tj ET`,
    ];
    drawTextRight(stream, rightBanner, X_RIGHT, 819, 8, "0.96 0.89 0.91", true);

    let y = 786;
    rows.forEach((row) => {
      drawRow(stream, row, y);
      y -= rowHeight(row);
    });

    drawLine(stream, X_LEFT, 38, X_RIGHT, 38, TRACK, 0.6);
    drawText(
      stream,
      `Rapor resmi IMM Observer | halaman ${index + 1} dari ${pages.length}`,
      X_LEFT,
      24,
      8,
      MUTED,
      false,
    );
    drawTextRight(
      stream,
      report.participant.display_name && !report.eventSummary
        ? report.participant.display_name
        : report.event.name,
      X_RIGHT,
      24,
      8,
      MUTED,
      false,
    );

    const content = `${stream.join("\n")}\n`;
    objects[pageId] =
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentId} 0 R >>`;
    objects[contentId] =
      `<< /Length ${new TextEncoder().encode(content).length} >>\nstream\n${content}endstream`;
  });

  const maxId = objects.length - 1;
  let body = "%PDF-1.4\n";
  const offsets = [0];
  for (let id = 1; id <= maxId; id++) {
    offsets[id] = new TextEncoder().encode(body).length;
    body += `${id} 0 obj\n${objects[id]}\nendobj\n`;
  }
  const xrefOffset = new TextEncoder().encode(body).length;
  body += `xref\n0 ${maxId + 1}\n0000000000 65535 f \n`;
  for (let id = 1; id <= maxId; id++)
    body += `${String(offsets[id]).padStart(10, "0")} 00000 n \n`;
  body += `trailer\n<< /Size ${maxId + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  return new Blob([new TextEncoder().encode(body).buffer as ArrayBuffer], {
    type: "application/pdf",
  });
}

export const createReportPdf = buildPdf;

function crc32(bytes: Uint8Array) {
  let crc = -1;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++)
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return (crc ^ -1) >>> 0;
}

function zipStored(files: { name: string; bytes: Uint8Array }[]) {
  const encoder = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let localOffset = 0;
  for (const file of files) {
    const name = encoder.encode(file.name);
    const crc = crc32(file.bytes);
    const local = new Uint8Array(30 + name.length + file.bytes.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true);
    lv.setUint16(8, 0, true);
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 33, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, file.bytes.length, true);
    lv.setUint32(22, file.bytes.length, true);
    lv.setUint16(26, name.length, true);
    local.set(name, 30);
    local.set(file.bytes, 30 + name.length);
    localParts.push(local);
    const central = new Uint8Array(46 + name.length);
    const cv = new DataView(central.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 33, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, file.bytes.length, true);
    cv.setUint32(24, file.bytes.length, true);
    cv.setUint16(28, name.length, true);
    cv.setUint32(42, localOffset, true);
    central.set(name, 46);
    centralParts.push(central);
    localOffset += local.length;
  }
  const centralSize = centralParts.reduce((sum, part) => sum + part.length, 0);
  const end = new Uint8Array(22);
  const ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, localOffset, true);
  return new Blob(
    [...localParts, ...centralParts, end].map(
      (part) => new Uint8Array(part).buffer as ArrayBuffer,
    ),
    { type: "application/zip" },
  );
}

export const createReportZip = zipStored;

export function downloadIndividualReport(report: ReportFileData) {
  const blob = buildPdf(report);
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `Rapor_DAD_${ascii(report.participant.display_name).replace(/[^a-zA-Z0-9]+/g, "_")}_${new Date().getFullYear()}.pdf`;
  link.click();
  URL.revokeObjectURL(link.href);
}

export async function downloadBulkReports(
  reports: ReportFileData[],
  onProgress: (done: number, total: number) => void,
) {
  const files: { name: string; bytes: Uint8Array }[] = [];
  for (let index = 0; index < reports.length; index++) {
    const report = reports[index];
    const blob = buildPdf(report);
    files.push({
      name: `Rapor_DAD_${ascii(report.participant.display_name).replace(/[^a-zA-Z0-9]+/g, "_")}_${new Date().getFullYear()}.pdf`,
      bytes: new Uint8Array(await blob.arrayBuffer()),
    });
    onProgress(index + 1, reports.length);
  }
  const zip = zipStored(files);
  const link = document.createElement("a");
  link.href = URL.createObjectURL(zip);
  link.download = `Rapor_DAD_Bulk_${new Date().getFullYear()}.zip`;
  link.click();
  URL.revokeObjectURL(link.href);
}
