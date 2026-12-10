"use client";
import { useRouter } from "next/navigation";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  auditReportExport,
  loadMaterialRecaps,
  loadReportSnapshots,
} from "@/app/dashboard/laporan/actions";
import {
  downloadBulkReports,
  downloadIndividualReport,
  type ReportFileData,
} from "@/lib/phase7-files";
import type {
  EventRow,
  ParticipantReport,
  PrivateSourcePayload,
  ReportSnapshotData,
  SnapshotAspect,
} from "@/lib/supabase-rows";
import { categorizeScore } from "@/lib/scoring";
import { decisionLabel } from "@/lib/decision-labels";
import { summarizeParticipants } from "@/lib/participant-summary";
import {
  MATERIAL_NAME_FALLBACK,
  cleanMaterialLabel,
  resolveMaterialLabel,
  versionIdFromScopeKey,
} from "@/lib/material-label";
import { Phase7ReportTable } from "@/components/phase7-report-table";
import { ConfirmFormAction } from "@/components/confirm-form-action";
import { BlockedActionButton } from "@/components/blocked-action-button";
import { evidenceSummaryBullets } from "@/lib/evidence-summary";

export type ReportRow = {
  participant_id: string;
  display_name: string;
  student_number: string | null;
  group_name: string | null;
  major: string | null;
  commissariat: string;
  snapshot_id: string | null;
  snapshot_data: ReportSnapshotData | null;
  rubric_version_ids?: string[] | null;
  finalized_at: string | null;
  published_at: string | null;
  publication_revision: number | null;
  evaluator_names?: string | null;
  approver_name?: string | null;
  approved_at?: string | null;
  account_linked?: boolean;
};
type ProgressRow = {
  evaluator_count: number;
  expected_submissions: number;
  draft_count: number;
  submitted_count: number;
  finalized_count: number;
  incomplete_count: number;
};
type Action = (formData: FormData) => void | Promise<void>;
type Props = {
  role: string;
  event?: EventRow | null;
  events?: EventRow[];
  rows?: ReportRow[];
  participantId?: string | null;
  indicatorNames?: Record<string, string>;
  instructorNames?: string | null;
  versionInfoBySnapshot?: Record<string, string[]>;
  /** Nama materi per kegiatan terkini, dipetakan dari ID versi rubrik. */
  materialNameByVersionId?: Record<string, string>;
  canManage?: boolean;
  canViewPrivate?: boolean;
  canAssignAccounts?: boolean;
  candidateAccounts?: { id: string; display_name: string | null }[];
  privateSources?: {
    snapshot_id: string;
    private_payload: PrivateSourcePayload | null;
  }[];
  observerProgress?: ProgressRow[];
  participantReport?: ParticipantReport | null;
  reportError?: string | null;
  publishAction?: Action;
  unpublishAction?: Action;
  assignAction?: Action;
  /** Snapshot yang baru diterbitkan; PDF-nya diunduh sekali setelah halaman siap. */
  autoDownloadSnapshotId?: string | null;
};

const aspects = (data?: ReportSnapshotData | null) =>
  Array.isArray(data?.aspects) ? data.aspects : [];
const aspectNameOf = (aspect: SnapshotAspect) =>
  String(aspect.aspectName ?? aspect.aspect_name ?? "Aspek").trim() || "Aspek";
const indicators = (data?: ReportSnapshotData | null) =>
  Array.isArray(data?.indicators) ? data.indicators : [];
const decisionOf = (row: ReportRow) =>
  row.snapshot_data?.collective?.decision ?? "";
const category = (score: number | null) => categorizeScore(score)?.label ?? "—";
const scoreOf = (row: ReportRow) =>
  typeof row.snapshot_data?.overall?.score === "number"
    ? Number(row.snapshot_data.overall.score)
    : null;
const coverageOf = (row: ReportRow) => {
  const values = aspects(row.snapshot_data).filter(
    (item) => typeof item.coverage === "number",
  );
  const weight = values.reduce(
    (sum: number, item) => sum + Number(item.weight ?? 0),
    0,
  );
  return weight
    ? values.reduce(
        (sum: number, item) =>
          sum + Number(item.coverage) * Number(item.weight ?? 0),
        0,
      ) / weight
    : null;
};
/**
 * Snapshot gabungan menyimpan rekap materi di dalam dirinya sendiri.
 * Label beku lama (mis. "Pelatihan v1 · AIK") diresolusi di lapisan
 * tampilan ke nama materi saat ini lewat versionId; snapshot_data di
 * basis data tidak pernah ditulis ulang.
 */
function combinedMaterialData(
  data?: ReportSnapshotData | null,
  materialNameByVersionId?: Record<string, string>,
) {
  if (
    data?.aggregationMode !== "material_average" ||
    !Array.isArray(data.materialScores)
  )
    return null;
  const items = data.materialScores;
  const resolvedLabel = (item: (typeof items)[number]) =>
    resolveMaterialLabel({
      versionId: item.versionId,
      label: item.label,
      nameByVersionId: materialNameByVersionId,
    });
  return {
    materialHistory: items
      .filter((item) => typeof item.score === "number")
      .map((item) => ({
        label: resolvedLabel(item),
        score: item.score,
        aspects: item.aspects,
      })),
    materialRecap: items.map((item) => ({
      versionId: item.versionId ?? "",
      label: resolvedLabel(item),
      score: item.score,
      status: item.status,
      ready: item.ready ?? false,
      aspects: item.aspects,
    })),
  };
}

export function Phase7ReportWorkspace(props: Props) {
  const router = useRouter();
  const {
    role,
    event,
    events = [],
    rows = [],
    participantId,
    indicatorNames = {},
    instructorNames = null,
    versionInfoBySnapshot = {},
    materialNameByVersionId = {},
    canManage = false,
    canViewPrivate = false,
    canAssignAccounts = false,
    candidateAccounts = [],
    privateSources = [],
    observerProgress = [],
    participantReport,
    reportError,
    publishAction,
    unpublishAction,
    assignAction,
    autoDownloadSnapshotId,
  } = props;
  const fullSnapshots = useRef<Record<string, ReportSnapshotData>>({});
  const loadSnapshots = useCallback(async (ids: string[]) => {
    const missing = [
      ...new Set(ids.filter((id) => id && !fullSnapshots.current[id])),
    ];
    if (missing.length) {
      const loaded = await loadReportSnapshots(missing);
      fullSnapshots.current = { ...fullSnapshots.current, ...loaded };
    }
    return fullSnapshots.current;
  }, []);
  const [groupFilter, setGroupFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [scopeFilter, setScopeFilter] = useState("all");
  const [observerFilter, setObserverFilter] = useState("all");
  const [selectedBulkIds, setSelectedBulkIds] = useState<string[]>([]);
  const [progress, setProgress] = useState<{
    done: number;
    total: number;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const allGroups = useMemo(
    () =>
      [
        ...new Set(
          rows
            .map((row) => row.group_name)
            .filter((value): value is string => !!value),
        ),
      ].sort(),
    [rows],
  );
  // Nama materi terkini per versi rubrik: sumber utama dari halaman Laporan
  // (rubric_materials.name), dilengkapi label beku materialScores snapshot
  // gabungan untuk versi yang tidak ikut terpetakan.
  const nameByVersionId = useMemo(() => {
    const map: Record<string, string> = { ...materialNameByVersionId };
    for (const row of rows)
      for (const item of row.snapshot_data?.materialScores ?? [])
        if (item.versionId && !map[item.versionId])
          map[item.versionId] = cleanMaterialLabel(item.label);
    return map;
  }, [rows, materialNameByVersionId]);
  const scopeLabel = useCallback(
    (scope: string): string => {
      const versionId = versionIdFromScopeKey(scope);
      if (versionId)
        return resolveMaterialLabel({
          versionId,
          nameByVersionId,
        });
      if (scope === "cross_session") return "Lintas sesi";
      return cleanMaterialLabel(scope) || MATERIAL_NAME_FALLBACK;
    },
    [nameByVersionId],
  );
  const allScopes = useMemo(
    () =>
      [
        ...new Set(
          rows
            .flatMap((row) => {
              const keys = indicators(row.snapshot_data).map(
                (item) => item.scopeKey ?? item.scope ?? "",
              );
              // Versi pada materialScores juga sesi yang sah untuk filter.
              for (const item of row.snapshot_data?.materialScores ?? [])
                if (item.versionId) keys.push(`session:${item.versionId}`);
              return keys;
            })
            .filter(Boolean),
        ),
      ].sort(),
    [rows],
  );
  const observerNames = useMemo(
    () =>
      [
        ...new Set(
          privateSources.flatMap((source) =>
            Array.isArray(source.private_payload?.ratings)
              ? source.private_payload.ratings
                  .map((rating) => rating.observer_name)
                  .filter((name): name is string => !!name)
              : [],
          ),
        ),
      ].sort(),
    [privateSources],
  );
  const filteredRows = useMemo(
    () =>
      rows.filter((row) => {
        const status = row.published_at
          ? "published"
          : row.snapshot_id
            ? "finalized"
            : "provisional";
        return (
          (groupFilter === "all" || row.group_name === groupFilter) &&
          (statusFilter === "all" || status === statusFilter)
        );
      }),
    [rows, groupFilter, statusFilter],
  );
  const publishedRows = useMemo(
    () =>
      filteredRows.filter((row) => !!row.published_at && !!row.snapshot_data),
    [filteredRows],
  );
  const selectedPublishedRows = useMemo(
    () =>
      publishedRows.filter(
        (row) =>
          row.snapshot_id !== null && selectedBulkIds.includes(row.snapshot_id),
      ),
    [publishedRows, selectedBulkIds],
  );
  const bulkRows = selectedPublishedRows.length
    ? selectedPublishedRows
    : publishedRows;
  const selectedRow = participantId
    ? rows.find((row) => row.participant_id === participantId)
    : null;
  const currentPreview = useMemo(
    () =>
      selectedRow?.snapshot_id
        ? toReport(
            selectedRow,
            event,
            indicatorNames,
            versionInfoBySnapshot[selectedRow.snapshot_id] ?? [],
            instructorNames,
          )
        : null,
    [
      selectedRow,
      event,
      indicatorNames,
      instructorNames,
      versionInfoBySnapshot,
    ],
  );
  const finalized = useMemo(
    () => filteredRows.filter((row) => row.snapshot_id),
    [filteredRows],
  );
  const provisionalCount = filteredRows.length - finalized.length;
  const participantSummaries = useMemo(
    () => summarizeParticipants(finalized),
    [finalized],
  );
  const decisionsCount = useMemo(
    () => ({
      pass: participantSummaries.filter((item) => item.decision === "pass")
        .length,
      not_pass: participantSummaries.filter(
        (item) => item.decision === "not_pass",
      ).length,
      further: participantSummaries.filter(
        (item) => item.decision === "further_discussion",
      ).length,
    }),
    [participantSummaries],
  );
  const averageOverall = useMemo(() => {
    const avgScore = participantSummaries
      .map((item) => item.finalScore)
      .filter((score): score is number => score !== null);
    return avgScore.length
      ? avgScore.reduce((sum, score) => sum + score, 0) / avgScore.length
      : null;
  }, [participantSummaries]);
  const aspectColumns: { id: string; name: string; weight: number | null }[] =
    useMemo(() => {
      const columns = new Map<
        string,
        { name: string; weight: number | null }
      >();
      for (const row of finalized)
        for (const aspect of aspects(row.snapshot_data)) {
          const name = aspectNameOf(aspect);
          if (!columns.has(name))
            columns.set(name, {
              name,
              weight: typeof aspect.weight === "number" ? aspect.weight : null,
            });
        }
      return [...columns.values()].map((item) => ({
        id: item.name,
        name: item.name,
        weight: item.weight,
      }));
    }, [finalized]);
  const aspectSummary = useMemo(() => {
    const weightByName = new Map(
      aspectColumns.map((column) => [column.name, column.weight]),
    );
    const aspectStats = new Map<
      string,
      { name: string; weight: number | null; sum: number; count: number }
    >();
    for (const person of participantSummaries)
      for (const [name, score] of person.aspectScores) {
        const entry = aspectStats.get(name) ?? {
          name,
          weight: weightByName.get(name) ?? null,
          sum: 0,
          count: 0,
        };
        entry.sum += score;
        entry.count++;
        aspectStats.set(name, entry);
      }
    return [...aspectStats.values()].map((item) => ({
      ...item,
      average: item.sum / item.count,
    }));
  }, [aspectColumns, participantSummaries]);
  const attentionRows = useMemo(
    () =>
      filteredRows
        .flatMap((row) =>
          indicators(row.snapshot_data)
            .filter((item) => item.reviewStatus === "needs_review")
            .map((item) => ({
              participant: row.display_name,
              indicator:
                indicatorNames[item.indicatorId ?? ""] ??
                item.indicatorId ??
                "",
              average: item.average,
              range: item.range,
              status: row.snapshot_id ? "Snapshot final" : "Provisional",
            })),
        )
        .slice(0, 30),
    [filteredRows, indicatorNames],
  );

  const eventHref = (eventId: string) =>
    `/dashboard/laporan?eventId=${encodeURIComponent(eventId)}`;
  const doAudit = async (
    exportType:
      | "individual_pdf"
      | "bulk_pdf"
      | "assessment_excel"
      | "observer_excel"
      | "event_report_pdf",
    filters: Record<string, string> = {},
  ) => {
    if (!event) throw new Error("Pilih kegiatan terlebih dahulu.");
    await auditReportExport({ eventId: event.id, exportType, filters });
  };
  async function buildReportFiles(): Promise<ReportFileData[]> {
    await loadSnapshots(
      bulkRows.map((row) => row.snapshot_id).filter((id): id is string => !!id),
    );
    const eventId = event?.id ?? String(participantReport?.event?.id ?? "");
    const recaps = eventId
      ? await loadMaterialRecaps(
          eventId,
          bulkRows.map((row) => row.participant_id),
        )
      : {};
    return bulkRows
      .map((row) => {
        const report = toReport(
          row,
          event,
          indicatorNames,
          versionInfoBySnapshot[row.snapshot_id ?? ""] ?? [],
          instructorNames,
        );
        if (!report || !row.snapshot_id) return report;
        const full = fullSnapshots.current[row.snapshot_id];
        const combined = combinedMaterialData(
          full ?? row.snapshot_data,
          nameByVersionId,
        );
        const materialRecap =
          combined?.materialRecap ?? recaps[row.participant_id] ?? [];
        return full
          ? {
              ...report,
              snapshotData: full,
              materialRecap,
              ...(combined
                ? { materialHistory: combined.materialHistory }
                : {}),
            }
          : {
              ...report,
              materialRecap,
              ...(combined
                ? { materialHistory: combined.materialHistory }
                : {}),
            };
      })
      .filter((item): item is ReportFileData => !!item);
  }

  const performIndividualExport = useCallback(
    async (report: ReportFileData) => {
      let finalReport = report;
      if (report.snapshotId && role !== "peserta") {
        const historyRows = rows.filter(
          (row) =>
            row.display_name === report.participant.display_name &&
            row.snapshot_id &&
            row.published_at,
        );
        await loadSnapshots([
          report.snapshotId,
          ...historyRows.map((row) => row.snapshot_id!),
        ]);
        const full = fullSnapshots.current[report.snapshotId];
        if (full) finalReport = { ...report, snapshotData: full };
        const combined = combinedMaterialData(
          full ?? report.snapshotData,
          nameByVersionId,
        );
        if (combined) {
          finalReport = {
            ...finalReport,
            materialHistory: combined.materialHistory,
            materialRecap: combined.materialRecap,
          };
        } else {
          const seen = new Set<string>();
          const materialHistory = historyRows.flatMap((row) => {
            const labels = versionInfoBySnapshot[row.snapshot_id!] ?? [];
            const label = labels[labels.length - 1] ?? "Materi tidak tercatat";
            if (seen.has(label)) return [];
            seen.add(label);
            const snapshot = fullSnapshots.current[row.snapshot_id!];
            if (!snapshot) return [];
            return [
              {
                label,
                score:
                  typeof snapshot.overall?.score === "number"
                    ? Number(snapshot.overall.score)
                    : null,
                aspects: aspects(snapshot).map((aspect) => ({
                  name: aspectNameOf(aspect),
                  score:
                    aspect.scoreOutOf100 == null &&
                    aspect.score_out_of_100 == null &&
                    aspect.score == null
                      ? null
                      : Number(
                          aspect.scoreOutOf100 ??
                            aspect.score_out_of_100 ??
                            Number(aspect.score) * 20,
                        ),
                })),
              },
            ];
          });
          finalReport = { ...finalReport, materialHistory };
          const eventIdForRecap =
            event?.id ?? String(participantReport?.event?.id ?? "");
          if (eventIdForRecap && report.participantId) {
            const recaps = await loadMaterialRecaps(eventIdForRecap, [
              report.participantId,
            ]);
            finalReport = {
              ...finalReport,
              materialRecap: recaps[report.participantId] ?? [],
            };
          }
        }
      }
      const reportEventId =
        event?.id ?? String(participantReport?.event?.id ?? "");
      await auditReportExport({
        eventId: reportEventId,
        exportType: "individual_pdf",
      });
      downloadIndividualReport(finalReport);
    },
    [
      event,
      participantReport,
      role,
      loadSnapshots,
      rows,
      versionInfoBySnapshot,
      nameByVersionId,
    ],
  );

  const exportIndividual = useCallback(
    async (report: ReportFileData) => {
      // toReport bisa null saat snapshot_data kosong (mis. DTO rekap Kader);
      // tanpa guard ini pesan mentah "Cannot read properties of null" tampil.
      if (!report) {
        setMessage("Data rapor tidak tersedia untuk diunduh.");
        return;
      }
      setBusy(true);
      setMessage("");
      try {
        await performIndividualExport(report);
      } catch (error) {
        setMessage(
          error instanceof Error ? error.message : "PDF gagal dibuat.",
        );
      } finally {
        setBusy(false);
      }
    },
    [performIndividualExport],
  );
  const autoDownloadedRef = useRef<string | null>(null);
  useEffect(() => {
    const snapshotId = autoDownloadSnapshotId;
    if (!snapshotId || autoDownloadedRef.current === snapshotId) return;
    const row = publishedRows.find((item) => item.snapshot_id === snapshotId);
    if (!row) return;
    const report = toReport(
      row,
      event,
      indicatorNames,
      versionInfoBySnapshot[snapshotId] ?? [],
      instructorNames,
    );
    if (!report) return;
    autoDownloadedRef.current = snapshotId;
    void performIndividualExport(report).catch((error: unknown) => {
      console.error("Unduhan rapor otomatis gagal", error);
    });
  }, [
    autoDownloadSnapshotId,
    publishedRows,
    event,
    indicatorNames,
    instructorNames,
    versionInfoBySnapshot,
    performIndividualExport,
  ]);
  async function exportBulk() {
    const reportFiles = await buildReportFiles();
    setBusy(true);
    setProgress({ done: 0, total: reportFiles.length });
    setMessage("");
    try {
      await doAudit("bulk_pdf", {
        group: groupFilter,
        status: statusFilter,
        participantIds: selectedPublishedRows.length
          ? [
              ...new Set(
                selectedPublishedRows.map((row) => row.participant_id),
              ),
            ].join(",")
          : "all_published",
      });
      const skipped = filteredRows.filter((row) => !row.published_at);
      const unselected = selectedPublishedRows.length
        ? publishedRows.filter(
            (row) =>
              row.snapshot_id === null ||
              !selectedBulkIds.includes(row.snapshot_id),
          )
        : [];
      const notices = [
        skipped.length
          ? `Tidak disertakan (${skipped.length} belum Diterbitkan): ${skipped.map((row) => row.display_name).join(", ")}`
          : "",
        unselected.length
          ? `${unselected.length} rapor Diterbitkan tidak dipilih.`
          : "",
      ].filter(Boolean);
      if (notices.length) setMessage(notices.join(" "));
      if (reportFiles.length)
        await downloadBulkReports(reportFiles, (done, total) =>
          setProgress({ done, total }),
        );
      else setMessage("Tidak ada rapor Diterbitkan pada filter ini.");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Ekspor PDF massal gagal.",
      );
    } finally {
      setBusy(false);
      setProgress(null);
    }
  }
  async function exportExcel(
    kind: "summary" | "material" | "evaluation" | "observer",
  ) {
    setBusy(true);
    setMessage("");
    try {
      await doAudit(
        kind === "observer" ? "observer_excel" : "assessment_excel",
        {
          kind,
          group: groupFilter,
          status: statusFilter,
          scope: scopeFilter,
          observer: observerFilter,
        },
      );
      const XLSX = await import("xlsx");
      let records: Record<string, unknown>[] = [];
      let sheet = "Rekap Peserta";
      if (kind === "summary") {
        records = filteredRows.map((row, index) => ({
          Nomor: index + 1,
          Nama: row.display_name,
          NIM: row.student_number ?? "",
          Kelompok: row.group_name ?? "",
          Komisariat: row.commissariat,
          ...Object.fromEntries(
            aspects(row.snapshot_data).map((aspect) => [
              String(aspect.aspectName ?? aspect.aspect_name ?? "Aspek"),
              aspect.score ?? "",
            ]),
          ),
          "Skor Akhir": scoreOf(row) ?? "",
          "Coverage (%)": coverageOf(row) ?? "",
          "Status Keputusan": decisionLabel(decisionOf(row)),
          "Status Rapor": row.published_at
            ? "Diterbitkan"
            : row.snapshot_id
              ? "Final"
              : "Sementara",
        }));
      } else if (kind === "material") {
        sheet = "Rekap Materi";
        records = filteredRows.flatMap((row) =>
          indicators(row.snapshot_data)
            .filter(
              (item) =>
                scopeFilter === "all" ||
                item.scopeKey === scopeFilter ||
                item.scope === scopeFilter,
            )
            .map((item) => ({
              Nama: row.display_name,
              Kelompok: row.group_name ?? "",
              Materi: scopeLabel(item.scopeKey ?? item.scope ?? ""),
              Indikator:
                indicatorNames[item.indicatorId ?? ""] ??
                item.indicatorId ??
                "",
              Rata_rata: item.average ?? "",
              Jumlah_penilai: item.validRatings ?? 0,
              Jumlah_N_O: item.notObserved ?? 0,
              Status_review: item.reviewStatus ?? "normal",
            })),
        );
      } else if (kind === "evaluation") {
        sheet = "Evaluasi Akhir";
        records = filteredRows
          .filter((row) => row.snapshot_id)
          .map((row) => ({
            Nama: row.display_name,
            Kelompok: row.group_name ?? "",
            Skor_Akhir: scoreOf(row) ?? "",
            Keputusan: decisionLabel(decisionOf(row)),
            Kekuatan: row.snapshot_data?.collective?.strengths ?? "",
            Area_pengembangan:
              row.snapshot_data?.collective?.developmentAreas ?? "",
            Rekomendasi: (row.snapshot_data?.approvedRecommendations ?? [])
              .map((item) => item.recommendation)
              .join(" | "),
            Alasan_keputusan:
              row.snapshot_data?.collective?.decisionRationale ?? "",
          }));
      } else {
        if (!canViewPrivate)
          throw new Error(
            "Rekap penilaian Observer hanya tersedia untuk Admin Sistem dan koordinator.",
          );
        sheet = "Internal Observer";
        records = filteredRows.flatMap((row) => {
          const source = privateSources.find(
            (item) => item.snapshot_id === row.snapshot_id,
          );
          return (
            Array.isArray(source?.private_payload?.ratings)
              ? source.private_payload.ratings
              : []
          )
            .filter(
              (rating) =>
                observerFilter === "all" ||
                rating.observer_name === observerFilter,
            )
            .map((rating) => ({
              Observer: rating.observer_name,
              Peserta: row.display_name,
              Kelompok: row.group_name ?? "",
              Materi: resolveMaterialLabel({
                versionId: rating.rubric_version_id,
                nameByVersionId,
              }),
              Indikator:
                indicatorNames[rating.indicator_id ?? ""] ??
                rating.indicator_id ??
                "",
              Skor: rating.response_status === "scored" ? rating.score : "",
              Status: rating.response_status,
              Evidence: rating.evidence ?? "",
              Waktu: rating.updated_at ?? "",
            }));
        });
      }
      const worksheet = XLSX.utils.json_to_sheet(records);
      const columns = Object.keys(records[0] ?? {});
      worksheet["!cols"] = columns.map((key) => ({
        wch: Math.min(
          42,
          Math.max(
            12,
            key.length,
            ...records
              .slice(0, 100)
              .map((row) => String(row[key] ?? "").length),
          ),
        ),
      }));
      if (records.length && columns.length) {
        const ref =
          worksheet["!ref"] ??
          `A1:${XLSX.utils.encode_col(columns.length - 1)}1`;
        worksheet["!autofilter"] = { ref };
      }
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, sheet);
      XLSX.writeFile(
        workbook,
        `DAD_${sheet.replaceAll(" ", "_")}_${new Date().getFullYear()}.xlsx`,
      );
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Excel gagal dibuat.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function exportEventPdf() {
    if (!event) return;
    setBusy(true);
    setMessage("");
    try {
      await doAudit("event_report_pdf", { group: groupFilter });
      const aspectsAgg = aspectSummary.map((aspect) => ({
        aspectName: aspect.name,
        weight: aspect.weight ?? undefined,
        score: aspect.average,
        scoreOutOf100: (aspect.average / 5) * 100,
      }));
      const publishedRecommended = new Map<string, number>();
      for (const row of publishedRows)
        for (const rec of row.snapshot_data?.approvedRecommendations ?? []) {
          const text = String(rec.recommendation ?? "").trim();
          if (text)
            publishedRecommended.set(
              text,
              (publishedRecommended.get(text) ?? 0) + 1,
            );
        }
      const recurringRecommendations = [...publishedRecommended]
        .filter(([, count]) => count >= 2)
        .map(([recommendation]) => ({ recommendation }));
      const reportSummary = `Total peserta ${filteredRows.length}; peserta dengan snapshot final ${participantSummaries.length}; rapor Diterbitkan ${publishedRows.length}; sementara ${provisionalCount}; keputusan terbaru per peserta: Lulus ${decisionsCount.pass}, Tidak Lulus ${decisionsCount.not_pass}, Perlu Pembahasan ${decisionsCount.further}. Nilai akhir peserta adalah rata-rata sederhana dari seluruh snapshot finalnya. Analisis hanya mencakup peserta dengan snapshot final.`;
      const eventReport: ReportFileData = {
        participant: { display_name: "Ringkasan keseluruhan kegiatan" },
        event,
        publishedAt: new Date().toISOString(),
        eventSummary: true,
        summaryText: reportSummary,
        snapshotData: {
          schemaVersion: 1,
          aspects: aspectsAgg,
          indicators: [],
          overall: {
            score: averageOverall,
            status: "ready_for_collective_evaluation",
          },
          collective: {
            summary: reportSummary,
            strengths: `Snapshot final tersedia untuk ${participantSummaries.length} dari ${filteredRows.length} peserta.`,
            developmentAreas: provisionalCount
              ? `${provisionalCount} peserta masih sementara dan tidak dimasukkan ke rata-rata resmi.`
              : "Seluruh peserta dalam filter memiliki snapshot final.",
          },
          approvedRecommendations: recurringRecommendations,
        },
      };
      downloadIndividualReport(eventReport);
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Laporan kegiatan gagal dibuat.",
      );
    } finally {
      setBusy(false);
    }
  }

  if (role === "peserta") {
    if (!participantReport)
      return (
        <div className="users-page">
          <h1>Laporan &amp; Rapor</h1>
          <p className="notice">
            {reportError ??
              "Rapor belum diterbitkan. Setelah diterbitkan, rapor akan tampil di sini."}
          </p>
        </div>
      );
    const report: ReportFileData = {
      participant: participantReport.participant,
      event: participantReport.event,
      publishedAt: participantReport.published_at,
      snapshotId: participantReport.snapshot_id,
      snapshotData: participantReport.snapshot_data,
      indicatorNames: participantReport.indicator_names ?? {},
      versionInfo: participantReport.version_info ?? [],
    };
    return (
      <div className="users-page">
        <div className="users-heading">
          <div>
            <p className="login-eyebrow">RAPOR PESERTA · PUBLISHED</p>
            <h1>{report.participant.display_name}</h1>
            <p>
              {report.event.name} · {report.event.starts_on} —{" "}
              {report.event.ends_on}
            </p>
          </div>
          <button
            type="button"
            className="btn btn--primary"
            disabled={busy}
            onClick={() => void exportIndividual(report)}
          >
            Unduh PDF
          </button>
        </div>
        <ReportPreview report={report} />
        {message && (
          <p className="notice notice--danger" role="alert">
            {message}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="users-page">
      <div className="users-heading">
        <div>
          <p className="login-eyebrow">LAPORAN, RAPOR & EKSPOR</p>
          <h1>Laporan &amp; Rapor</h1>
          <p>
            Hasil resmi berasal dari snapshot final. Rapor web ini ringkas; PDF
            tetap lengkap.
          </p>
        </div>
      </div>
      {events.length > 0 && (
        <section className="panel event-manage-card">
          <label>
            Pilih kegiatan
            <select
              value={event?.id ?? ""}
              onChange={(change) =>
                router.push(`/dashboard/laporan?eventId=${change.target.value}`)
              }
            >
              {events.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name} · {item.starts_on}
                </option>
              ))}
            </select>
          </label>
        </section>
      )}
      {reportError && (
        <p className="notice notice--danger">
          Laporan belum dapat dibaca: {reportError}
        </p>
      )}
      {event && (
        <>
          <section className="panel event-manage-card">
            <h2>{event.name}</h2>
            <p>
              {event.theme || "Tema belum diisi"} ·{" "}
              {event.organizer || "Penyelenggara belum diisi"} ·{" "}
              {event.location} · {event.starts_on} — {event.ends_on}
            </p>
            <div className="rubric-editor-grid">
              <label>
                Filter kelompok
                <select
                  value={groupFilter}
                  onChange={(change) => setGroupFilter(change.target.value)}
                >
                  <option value="all">Semua kelompok</option>
                  {allGroups.map((group) => (
                    <option key={group} value={group}>
                      {group}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Filter status
                <select
                  value={statusFilter}
                  onChange={(change) => setStatusFilter(change.target.value)}
                >
                  <option value="all">Semua status</option>
                  <option value="provisional">Sementara</option>
                  <option value="finalized">Final</option>
                  <option value="published">Diterbitkan</option>
                </select>
              </label>
            </div>
            <div className="users-metrics-grid">
              <article>
                <small>Peserta terfilter</small>
                <strong>{filteredRows.length}</strong>
              </article>
              <article>
                <small>Asesmen final</small>
                <strong>{finalized.length}</strong>
              </article>
              <article>
                <small>Rata-rata final</small>
                <strong>
                  {averageOverall === null ? "—" : averageOverall.toFixed(1)}
                </strong>
              </article>
              <article>
                <small>Keputusan</small>
                <strong>
                  {decisionsCount.pass} / {decisionsCount.not_pass} /{" "}
                  {decisionsCount.further}
                </strong>
                <small>Lulus / tidak lulus / pembahasan</small>
              </article>
            </div>
            <p className="data-caption">
              Masih sementara: {provisionalCount} peserta.
              {role === "bidang_kader" && (
                <>
                  {" "}
                  Nilai akhir, keputusan, dan grafik aspek tidak ditampilkan
                  untuk peran Bidang Kader.
                </>
              )}
            </p>
          </section>
          <section className="panel event-manage-card">
            <h2>Rata-rata aspek</h2>
            {aspectSummary.length ? (
              aspectSummary.map((aspect) => (
                <div className="report-aspect-row" key={aspect.name}>
                  <span>
                    {aspect.name}
                    {aspect.weight === null
                      ? " · Bobot belum tersedia"
                      : ` · ${aspect.weight}%`}
                  </span>
                  <b>{aspect.average.toFixed(1)}/5</b>
                  <div className="bar-track">
                    <i
                      style={{
                        width: `${Math.max(0, Math.min(100, aspect.average * 20))}%`,
                      }}
                    />
                  </div>
                </div>
              ))
            ) : (
              <p>
                {role === "bidang_kader"
                  ? "Grafik aspek tidak ditampilkan untuk peran Bidang Kader."
                  : "Belum cukup data snapshot final untuk menampilkan grafik aspek."}
              </p>
            )}
          </section>
          {aspectColumns.length > 0 && (
            <section className="panel event-manage-card">
              <h2>Peta kompetensi peserta</h2>
              <div
                className="competency-matrix-scroll"
                role="region"
                aria-label="Tabel peta kompetensi peserta"
                tabIndex={0}
              >
                <table className="competency-matrix">
                  <thead>
                    <tr>
                      <th scope="col">Peserta</th>
                      {aspectColumns.map((aspect) => (
                        <th key={aspect.id} scope="col">
                          {aspect.name}
                          <small>
                            {aspect.weight === null
                              ? "Bobot belum tersedia"
                              : `Bobot ${aspect.weight}%`}
                          </small>
                        </th>
                      ))}
                      <th scope="col">Nilai akhir</th>
                      <th scope="col">Keputusan</th>
                    </tr>
                  </thead>
                  <tbody>
                    {participantSummaries.map((person) => (
                      <tr key={person.key}>
                        <th scope="row">{person.displayName}</th>
                        {aspectColumns.map((column) => {
                          const score =
                            person.aspectScores.get(column.name) ?? null;
                          const heatClass =
                            score === null
                              ? "heat-none"
                              : score < 2
                                ? "heat-low"
                                : score < 3
                                  ? "heat-mid"
                                  : "heat-high";
                          return (
                            <td key={column.id} className={heatClass}>
                              {score === null ? "—" : score.toFixed(1)}
                            </td>
                          );
                        })}
                        <td>
                          {person.finalScore === null
                            ? "—"
                            : person.finalScore.toFixed(1)}
                        </td>
                        <td>{decisionLabel(person.decision)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
          <section className="panel event-manage-card">
            <h2>Indikator yang perlu perhatian</h2>
            {attentionRows.length ? (
              <div
                className="competency-matrix-scroll"
                role="region"
                aria-label="Tabel indikator yang perlu perhatian"
                tabIndex={0}
              >
                <table className="competency-matrix">
                  <thead>
                    <tr>
                      <th scope="col">Peserta</th>
                      <th scope="col">Indikator</th>
                      <th scope="col">Rata-rata</th>
                      <th scope="col">Rentang</th>
                      <th scope="col">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {attentionRows.map((item, index) => (
                      <tr
                        key={`${item.participant}:${item.indicator}:${index}`}
                      >
                        <th scope="row">{item.participant}</th>
                        <td>{item.indicator}</td>
                        <td>
                          {item.average == null
                            ? "—"
                            : Number(item.average).toFixed(1)}
                        </td>
                        <td>{item.range ?? "—"}</td>
                        <td>{item.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p>
                Tidak ada indikator yang ditandai perlu review pada snapshot
                final.
              </p>
            )}
          </section>
          {canManage && (
            <section className="panel event-manage-card">
              <h2>Progres penilaian</h2>
              <p>
                Cukup satu peran yang mengisi, Observer atau Instruktur. Satu
                materi peserta dihitung sekali bila sudah ada nilai dari penilai
                mana pun yang ditugaskan.
              </p>
              {observerProgress.length ? (
                <div
                  className="competency-matrix-scroll"
                  role="region"
                  aria-label="Tabel progres penilaian peserta"
                  tabIndex={0}
                >
                  <table className="competency-matrix">
                    <thead>
                      <tr>
                        <th scope="col">Penilaian peserta</th>
                        <th scope="col">Target</th>
                        <th scope="col">Draf</th>
                        <th scope="col">Terkirim</th>
                        <th scope="col">Final</th>
                        <th scope="col">Belum mulai</th>
                        <th scope="col">Progres kiriman</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <th scope="row">
                          {observerProgress[0].evaluator_count} penilai
                          ditugaskan
                        </th>
                        <td>{observerProgress[0].expected_submissions}</td>
                        <td>{observerProgress[0].draft_count}</td>
                        <td>{observerProgress[0].submitted_count}</td>
                        <td>{observerProgress[0].finalized_count}</td>
                        <td>{observerProgress[0].incomplete_count}</td>
                        <td>
                          {observerProgress[0].expected_submissions
                            ? // submitted_count dari RPC sudah termasuk slot finalized.
                              `${Math.round(((observerProgress[0].draft_count + observerProgress[0].submitted_count) / observerProgress[0].expected_submissions) * 100)}%`
                            : "—"}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              ) : (
                <p>
                  Data belum dapat dibaca. Hubungi Admin sistem bila masalah
                  berulang.
                </p>
              )}
            </section>
          )}
          {
            <Phase7ReportTable
              event={event}
              rows={rows}
              publishedRows={publishedRows}
              selectedPublishedRows={selectedPublishedRows}
              selectedRow={selectedRow}
              indicatorNames={indicatorNames}
              instructorNames={instructorNames}
              versionInfoBySnapshot={versionInfoBySnapshot}
              canManage={canManage}
              canAssignAccounts={canAssignAccounts}
              candidateAccounts={candidateAccounts}
              assignAction={assignAction}
              publishAction={publishAction}
              unpublishAction={unpublishAction}
              busy={busy}
              progress={progress}
              eventHref={eventHref}
              exportBulk={exportBulk}
              exportIndividual={exportIndividual}
              currentPreview={currentPreview}
              selectedBulkIds={selectedBulkIds}
              setSelectedBulkIds={setSelectedBulkIds}
              coverageOf={coverageOf}
              scoreOf={scoreOf}
              decisionOf={decisionOf}
              scoreHiddenForRole={role === "bidang_kader"}
              toReport={toReport}
            />
          }
          {canManage && (
            <section className="panel event-manage-card">
              <h2>Ekspor dan laporan</h2>
              <div className="report-export-groups">
                <div className="report-export-group">
                  <p className="report-export-title">Rekap peserta</p>
                  <div className="report-export-controls">
                    <button
                      className="btn btn--outline"
                      type="button"
                      disabled={busy}
                      onClick={() => void exportExcel("summary")}
                    >
                      Unduh Excel rekap peserta
                    </button>
                    <label className="export-filter">
                      Materi/sesi
                      <select
                        value={scopeFilter}
                        onChange={(change) =>
                          setScopeFilter(change.target.value)
                        }
                      >
                        <option value="all">Semua sesi</option>
                        {allScopes.map((scope) => {
                          const label = scopeLabel(scope);
                          return (
                            <option key={scope} value={scope}>
                              {label === MATERIAL_NAME_FALLBACK
                                ? `${label} (${scope})`
                                : label}
                            </option>
                          );
                        })}
                      </select>
                    </label>
                    <button
                      className="btn btn--outline"
                      type="button"
                      disabled={busy}
                      onClick={() => void exportExcel("material")}
                    >
                      Unduh Excel rekap per materi
                    </button>
                  </div>
                </div>
                {canViewPrivate && (
                  <div className="report-export-group">
                    <p className="report-export-title">
                      Data internal Observer
                    </p>
                    <div className="report-export-controls">
                      <label className="export-filter">
                        Observer
                        <select
                          value={observerFilter}
                          onChange={(change) =>
                            setObserverFilter(change.target.value)
                          }
                        >
                          <option value="all">Semua Observer</option>
                          {observerNames.map((name) => (
                            <option key={name} value={name}>
                              {name}
                            </option>
                          ))}
                        </select>
                      </label>
                      <button
                        className="btn btn--outline"
                        type="button"
                        disabled={busy}
                        onClick={() => void exportExcel("observer")}
                      >
                        Unduh Excel internal Observer
                      </button>
                    </div>
                  </div>
                )}
                <div className="report-export-group">
                  <p className="report-export-title">Hasil akhir</p>
                  <div className="report-export-controls">
                    <button
                      className="btn btn--outline"
                      type="button"
                      disabled={busy || !finalized.length}
                      onClick={() => void exportExcel("evaluation")}
                    >
                      Unduh Excel evaluasi akhir
                    </button>
                    <BlockedActionButton
                      className={
                        busy || !finalized.length
                          ? "btn btn--primary btn--blocked"
                          : "btn btn--primary"
                      }
                      type="button"
                      blocked={busy || !finalized.length}
                      reason="Unduhan PDF laporan kegiatan belum tersedia sampai ada rapor Diterbitkan."
                      onClick={() => void exportEventPdf()}
                    >
                      Unduh PDF laporan kegiatan
                    </BlockedActionButton>
                  </div>
                </div>
              </div>
              <p className="privacy-note">
                Excel internal hanya mencakup sumber penilaian pada snapshot
                final, dan hanya tersedia bagi Admin Sistem/koordinator. PDF
                massal hanya berisi rapor Diterbitkan.
              </p>
            </section>
          )}
          {participantId && selectedRow && (
            <section className="panel event-manage-card">
              <h2>Preview rapor · {selectedRow.display_name}</h2>
              {currentPreview ? (
                <>
                  <p>
                    {selectedRow.published_at
                      ? "Rapor Diterbitkan"
                      : "Preview staf — belum dapat diunduh sebagai rapor resmi"}
                  </p>
                  <ReportPreview report={currentPreview} />
                  {!selectedRow.published_at && canManage && publishAction && (
                    <ConfirmFormAction
                      action={publishAction}
                      message={`Terbitkan rapor ${selectedRow.display_name}? Rapor resmi dan unduhan PDF akan tersedia setelah diterbitkan.`}
                    >
                      <input
                        type="hidden"
                        name="snapshotId"
                        value={selectedRow.snapshot_id!}
                      />
                      <button type="submit" className="btn btn--primary">
                        Terbitkan rapor ini
                      </button>
                    </ConfirmFormAction>
                  )}
                </>
              ) : (
                <p className="notice">
                  PROVISIONAL — asesmen belum memiliki snapshot final. Preview
                  dan ekspor resmi dinonaktifkan.
                </p>
              )}
            </section>
          )}
          {message && (
            <p
              className="notice"
              role={/gagal|error/i.test(message) ? "alert" : "status"}
            >
              {message}
            </p>
          )}
        </>
      )}
    </div>
  );
}

function toReport(
  row: ReportRow,
  event?: EventRow | null,
  indicatorNames: Record<string, string> = {},
  versionInfo: string[] = [],
  instructorNames: string | null = null,
): ReportFileData | null {
  if (!row.snapshot_data) return null;
  const isCombined = row.snapshot_data.aggregationMode === "material_average";
  const combinedInfo = isCombined
    ? [
        `Gabungan ${row.snapshot_data.materialScores?.length ?? 0} materi Pelatihan`,
      ]
    : versionInfo;
  return {
    participantId: row.participant_id,
    participant: {
      display_name: row.display_name,
      student_number: row.student_number,
      group_name: row.group_name,
      major: row.major,
      commissariat: row.commissariat,
    },
    event: {
      name: event?.name ?? "Kegiatan DAD",
      theme: event?.theme,
      organizer: event?.organizer,
      commissariat: event?.commissariat,
      location: event?.location,
      starts_on: event?.starts_on,
      ends_on: event?.ends_on,
    },
    publishedAt: row.published_at,
    evaluatorNames: row.evaluator_names,
    approverName: row.approver_name,
    penilaiNames: row.approver_name,
    instructorNames,
    approvedAt: row.approved_at,
    snapshotId: row.snapshot_id,
    snapshotData: row.snapshot_data,
    indicatorNames,
    versionInfo: combinedInfo,
  };
}

function ReportPreview({ report }: { report: ReportFileData }) {
  const data = report.snapshotData;
  const final =
    typeof data?.overall?.score === "number"
      ? Number(data.overall.score)
      : null;
  return (
    <article className="panel event-manage-card report-preview">
      <h2>Rapor Kompetensi DAD</h2>
      <p>
        <strong>{report.event.name}</strong> · {report.event.starts_on}—
        {report.event.ends_on}
      </p>
      <p>
        {report.participant.display_name} ·{" "}
        {report.participant.group_name ?? "Kelompok tidak tersedia"} ·{" "}
        {report.participant.commissariat ?? "Komisariat tidak tersedia"}
      </p>
      <h3>
        Nilai akhir:{" "}
        {final === null ? "Belum tersedia" : `${final.toFixed(1)}/100`} ·{" "}
        {category(final)}
      </h3>
      <div className="report-aspect-grid">
        {aspects(data).map((aspect) => (
          <div key={aspect.aspectId ?? aspect.aspectName}>
            <span>
              {aspect.aspectName ?? aspect.aspect_name}
              {aspect.weight == null ? "" : ` · ${aspect.weight}%`}
            </span>
            <strong>
              {aspect.score == null
                ? "—"
                : `${Number(aspect.score).toFixed(1)}/5`}
            </strong>
            <div className="bar-track">
              <i
                style={{
                  width: `${Math.max(0, Math.min(100, Number(aspect.score ?? 0) * 20))}%`,
                }}
              />
            </div>
          </div>
        ))}
      </div>
      <details className="report-narrative">
        <summary>Kekuatan</summary>
        <p>{data.collective?.strengths || "Belum ada catatan."}</p>
      </details>
      <details className="report-narrative">
        <summary>Area pengembangan</summary>
        <p>{data.collective?.developmentAreas || "Belum ada catatan."}</p>
      </details>
      {data.collective?.evidenceSummary &&
        data.collective.evidenceSummaryApprovedAt &&
        evidenceSummaryBullets(data.collective.evidenceSummary).length > 0 && (
          <details className="report-narrative">
            <summary>Ringkasan bukti observasi (disetujui)</summary>
            <ul>
              {evidenceSummaryBullets(data.collective.evidenceSummary).map(
                (bullet, index) => (
                  <li key={`${index}-${bullet}`}>{bullet}</li>
                ),
              )}
            </ul>
          </details>
        )}
      <details className="report-narrative">
        <summary>Rekomendasi yang disetujui</summary>
        {(data.approvedRecommendations ?? []).length ? (
          <ul>
            {(data.approvedRecommendations ?? []).map((item, index: number) => (
              <li key={item.id ?? index}>{item.recommendation}</li>
            ))}
          </ul>
        ) : (
          <p>Belum ada rekomendasi yang disetujui.</p>
        )}
      </details>
      <h3>Keputusan: {decisionLabel(data.collective?.decision)}</h3>
      <details className="report-narrative">
        <summary>Alasan keputusan</summary>
        <p>{data.collective?.decisionRationale || "Belum ada alasan."}</p>
      </details>
      <p className="privacy-note">
        Preview ini bersumber dari snapshot final dan tidak memuat skor
        individual Observer, bukti mentah, atau catatan deliberasi. Ringkasan
        bukti hanya tampil bila sudah disetujui koordinator.
      </p>
    </article>
  );
}
