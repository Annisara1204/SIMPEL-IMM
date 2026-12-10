"use client";

import { useState } from "react";
import { EVIDENCE_SUMMARY_MAX_CHARS } from "@/lib/evidence-summary";

export function EvidenceDraftTextarea({
  defaultValue,
}: {
  defaultValue: string;
}) {
  const [value, setValue] = useState(defaultValue);
  return (
    <>
      <textarea
        name="editedText"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        rows={5}
        maxLength={EVIDENCE_SUMMARY_MAX_CHARS}
        aria-describedby="evidence-draft-count"
      />
      <span id="evidence-draft-count" className="data-caption">
        {value.length} / {EVIDENCE_SUMMARY_MAX_CHARS} karakter (anggaran final
        per peserta lintas semua materi)
      </span>
    </>
  );
}
