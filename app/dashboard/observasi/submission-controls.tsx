"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { setAssessmentSubmissionStatus } from "../penilaian/assessment-actions";
import {
  observationSubmissionStatusLabel,
  type ObservationSubmissionDisplayStatus,
} from "@/lib/observation-summary";

export function SubmissionControls({
  participantId,
  rubricVersionId,
  ownStatus,
  role,
  progressLabel,
  progressNote,
}: {
  participantId: string;
  rubricVersionId: string;
  ownStatus: ObservationSubmissionDisplayStatus | null;
  role: string;
  progressLabel: string;
  progressNote: string | null;
}) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();
  const run = (next: "submitted" | "draft") =>
    startTransition(async () => {
      const result = await setAssessmentSubmissionStatus({
        participantId,
        rubricVersionId,
        status: next,
      });
      setMessage(
        result.ok
          ? next === "submitted"
            ? "Penilaian peserta ini telah dikirim."
            : "Penilaian dibuka kembali untuk revisi."
          : result.message,
      );
      if (result.ok) router.refresh();
    });
  const canSubmit = ownStatus === "draft" || ownStatus === "not_started";
  const canReopen = ownStatus === "submitted" && role !== "admin_system";
  return (
    <div className="observer-completion" aria-busy={pending}>
      <p>
        {ownStatus === null ? (
          <>
            <strong>Ringkasan kiriman:</strong> {progressLabel}.
          </>
        ) : (
          <>
            Status Anda untuk peserta ini:{" "}
            <strong>{observationSubmissionStatusLabel(ownStatus)}</strong>.{" "}
            {progressLabel}.
          </>
        )}{" "}
        Informasi ini tidak menghalangi finalisasi.
      </p>
      {progressNote && (
        <small className="observer-completion-note">{progressNote}</small>
      )}
      {ownStatus !== null && canSubmit && (
        <button
          className="btn btn--primary btn--lg"
          type="button"
          disabled={pending}
          onClick={() => run("submitted")}
        >
          Kirim penilaian peserta ini
        </button>
      )}
      {canReopen && (
        <button
          className="btn btn--outline btn--sm"
          type="button"
          disabled={pending}
          onClick={() => run("draft")}
        >
          Buka kembali untuk revisi
        </button>
      )}
      <small role="status">{pending ? "Mengirim…" : message}</small>
    </div>
  );
}
