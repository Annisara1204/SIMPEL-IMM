"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

type Option = { id: string; label: string };

type Props = {
  eventId?: string;
  versionId?: string;
  events: Option[];
  versions: Option[];
};

/** Pemilih kegiatan dan versi yang langsung memuat ulang daftar terkait. */
export function EvidenceAnalysisFilters({
  eventId,
  versionId,
  events,
  versions,
}: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [selectedEvent, setSelectedEvent] = useState(eventId ?? "");
  const [selectedVersion, setSelectedVersion] = useState(versionId ?? "");

  function navigate(nextEvent: string, nextVersion: string) {
    const params = new URLSearchParams();
    if (nextEvent) params.set("eventId", nextEvent);
    if (nextVersion) params.set("versionId", nextVersion);
    const query = params.toString();
    startTransition(() =>
      router.push(`/dashboard/analisis-bukti${query ? `?${query}` : ""}`),
    );
  }

  return (
    <div className="rubric-add-form" aria-busy={pending}>
      <label>
        Kegiatan
        <select
          value={selectedEvent}
          onChange={(event) => {
            const next = event.target.value;
            setSelectedEvent(next);
            setSelectedVersion("");
            navigate(next, "");
          }}
          disabled={pending}
        >
          <option value="">Pilih kegiatan</option>
          {events.map((event) => (
            <option key={event.id} value={event.id}>
              {event.label}
            </option>
          ))}
        </select>
      </label>
      <label>
        Versi rubrik
        <select
          value={selectedVersion}
          onChange={(event) => {
            const next = event.target.value;
            setSelectedVersion(next);
            navigate(selectedEvent, next);
          }}
          disabled={pending || !selectedEvent}
        >
          <option value="">Pilih versi</option>
          {versions.map((version) => (
            <option key={version.id} value={version.id}>
              {version.label}
            </option>
          ))}
        </select>
      </label>
      <button
        type="button"
        className="btn btn--primary"
        onClick={() => navigate(selectedEvent, selectedVersion)}
        disabled={pending}
      >
        Tampilkan
      </button>
    </div>
  );
}
