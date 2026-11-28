"use client";

import { useState } from "react";
import type { RankingRow } from "@/lib/participant-ranking.ts";

type Props = {
  eventName: string;
  rows: RankingRow[];
};

export function ParticipantRankingExport({ eventName, rows }: Props) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function download() {
    setBusy(true);
    setMessage("");
    try {
      const XLSX = await import("xlsx");
      const records = rows.map((row) => ({
        Peringkat: row.rank,
        Peserta: row.displayName,
        Komisariat: row.commissariat,
        "Rata-rata (0-100)": Number(row.average.toFixed(1)),
        "Jumlah materi": row.materials,
      }));
      const worksheet = XLSX.utils.json_to_sheet(records);
      worksheet["!cols"] = [
        { wch: 10 },
        { wch: 40 },
        { wch: 32 },
        { wch: 18 },
        { wch: 14 },
      ];
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Peringkat");
      const safeName =
        eventName
          .replace(/[^a-zA-Z0-9]+/g, "_")
          .replace(/^_+|_+$/g, "")
          .slice(0, 60) || "DAD";
      XLSX.writeFile(workbook, `Peringkat_${safeName}.xlsx`);
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Excel gagal dibuat.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="evaluation-action-form">
      <button
        type="button"
        className="btn btn--primary"
        onClick={download}
        disabled={busy || rows.length === 0}
      >
        {busy ? "Menyusun Excel…" : "Unduh Excel"}
      </button>
      {message && (
        <p className="notice notice--danger" role="alert">
          {message}
        </p>
      )}
    </div>
  );
}
