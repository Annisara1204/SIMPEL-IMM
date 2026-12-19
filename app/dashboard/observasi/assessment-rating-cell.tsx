"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { saveAssessmentRating } from "../penilaian/assessment-actions";
import { SCORE_SCALE_LABELS } from "@/lib/scoring";
import { canScheduleAutosave } from "@/lib/autosave-policy";
import { observationSubmissionStatusLabel } from "@/lib/observation-summary";
import { announceSave } from "@/lib/autosave-announcer";

type ResponseStatus = "unrated" | "scored" | "not_observed";
type Value = {
  score: number | null;
  response_status: ResponseStatus;
  evidence: string;
  revision: number;
  updated_at: string | null;
};
type PeerRating = {
  observer_id: string;
  observer_name: string;
  score: number | null;
  response_status: ResponseStatus;
  evidence: string;
  revision?: number;
  updated_at?: string | null;
};

type Props = {
  participantId: string;
  rubricVersionId: string;
  indicatorId: string;
  indicatorName: string;
  rating: Value | null;
  peerRatings: PeerRating[];
  /** Status submission tiap penilai, dipakai hanya untuk tampilan. */
  peerStatuses?: Record<string, string>;
  descriptors: Record<string, string>;
  guidance?: string | null;
  observerId: string;
  readOnly?: boolean;
  locked?: boolean;
};

export function AssessmentRatingCell(props: Props) {
  const initial: Value = props.rating ?? {
    score: null,
    response_status: "unrated",
    evidence: "",
    revision: 0,
    updated_at: null,
  };
  const storageKey = `dad-assessment:${props.rubricVersionId}:${props.participantId}:${props.indicatorId}`;
  // Pulihkan draf lokal sebelum tampilan pertama agar nilai yang belum terkirim tidak hilang.
  const [initialDraft] = useState(() => {
    const fallback = {
      value: initial,
      conflict: null as Value | null,
      status: "Belum ada perubahan",
    };
    if (typeof window === "undefined") return fallback;
    const stored = localStorage.getItem(storageKey);
    if (!stored) return fallback;
    try {
      const draft = JSON.parse(stored) as {
        value: Value;
        savedRevision: number;
      };
      if (
        draft.savedRevision === initial.revision &&
        JSON.stringify(draft.value) !== JSON.stringify(initial)
      ) {
        return {
          value: draft.value,
          conflict: null,
          status: navigator.onLine
            ? "Draf lokal belum tersinkron"
            : "Offline · draf disimpan di perangkat ini",
        };
      }
      if (draft.savedRevision !== initial.revision) {
        return {
          value: draft.value,
          conflict: initial,
          status:
            "Konflik draf lokal dengan versi server. Pilih salah satu sebelum melanjutkan.",
        };
      }
      return fallback;
    } catch {
      localStorage.removeItem(storageKey);
      return fallback;
    }
  });
  const [value, setValue] = useState(initialDraft.value);
  const [saved, setSaved] = useState(initial);
  const valueRef = useRef(value);
  const savedRef = useRef(saved);
  useEffect(() => {
    valueRef.current = value;
    savedRef.current = saved;
  }, [value, saved]);
  const [conflict, setConflict] = useState<Value | null>(initialDraft.conflict);
  const [status, setStatus] = useState(initialDraft.status);
  const announcedOnce = useRef(false);
  useEffect(() => {
    if (!announcedOnce.current) {
      announcedOnce.current = true;
      return;
    }
    announceSave(`Penilaian ${props.indicatorName}: ${status}`);
  }, [status, props.indicatorName]);
  const [pending, startTransition] = useTransition();
  const [saveFailed, setSaveFailed] = useState(false);
  const [online, setOnline] = useState(
    () => typeof navigator === "undefined" || navigator.onLine,
  );
  // Nilai rekan disimpan sebagai penimpa tampilan. Data utama tetap berasal dari
  // props server, sehingga rotate halaman mengembalikan keadaan terbaru.
  const [peerOverrides, setPeerOverrides] = useState<
    Record<string, PeerRating>
  >({});

  useEffect(() => {
    const onOnline = () => {
      setOnline(true);
      setStatus("Koneksi pulih · memeriksa draf lokal…");
    };
    const onOffline = () => {
      setOnline(false);
      setStatus("Offline · perubahan disimpan di perangkat ini");
    };
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  useEffect(() => {
    const onRemote = (event: Event) => {
      const detail = (
        event as CustomEvent<{ table: string; row: Record<string, unknown> }>
      ).detail;
      const row = detail?.row;
      if (
        detail?.table !== "assessment_ratings" ||
        row?.participant_id !== props.participantId ||
        row?.indicator_id !== props.indicatorId
      )
        return;
      // Penilaian lain hanya memperbarui panel baca-saja. Nilai mereka tidak
      // pernah dipakai sebagai nilai sendiri atau menimpa draf lokal.
      if (row.observer_id !== props.observerId) {
        const observerId = String(row.observer_id ?? "");
        if (!observerId) return;
        const peer: PeerRating = {
          observer_id: observerId,
          observer_name:
            typeof row.observer_name === "string" && row.observer_name
              ? row.observer_name
              : "Observer",
          score: typeof row.score === "number" ? row.score : null,
          response_status: row.response_status as ResponseStatus,
          evidence: String(row.evidence ?? ""),
          revision: typeof row.revision === "number" ? row.revision : undefined,
          updated_at:
            typeof row.updated_at === "string" ? row.updated_at : null,
        };
        setPeerOverrides((current) => ({ ...current, [observerId]: peer }));
        return;
      }
      const next: Value = {
        score: typeof row.score === "number" ? row.score : null,
        response_status: row.response_status as ResponseStatus,
        evidence: String(row.evidence ?? ""),
        revision: Number(row.revision ?? 0),
        updated_at: typeof row.updated_at === "string" ? row.updated_at : null,
      };
      const latestSaved = savedRef.current;
      const latestValue = valueRef.current;
      if (next.revision <= latestSaved.revision) return;
      if (JSON.stringify(latestValue) !== JSON.stringify(latestSaved)) {
        setConflict(next);
        setStatus("Konflik: penilaian Anda berubah di perangkat lain.");
      } else {
        setValue(next);
        setSaved(next);
        setStatus("Pembaruan diterima dari perangkat Anda yang lain");
      }
    };
    window.addEventListener("assessment-realtime-change", onRemote);
    return () =>
      window.removeEventListener("assessment-realtime-change", onRemote);
  }, [props.participantId, props.indicatorId, props.observerId]);

  useEffect(() => {
    const dirty = JSON.stringify(value) !== JSON.stringify(saved);
    if (
      !canScheduleAutosave({
        dirty,
        conflict: !!conflict,
        pending,
        failed: saveFailed,
        online,
      })
    )
      return;
    localStorage.setItem(
      storageKey,
      JSON.stringify({ value, savedRevision: saved.revision }),
    );
    if (!online) {
      const timer = window.setTimeout(
        () => setStatus("Offline · perubahan disimpan di perangkat ini"),
        0,
      );
      return () => window.clearTimeout(timer);
    }
    const timer = window.setTimeout(() => {
      setStatus("Menyimpan…");
      startTransition(async () => {
        const result = await saveAssessmentRating({
          participantId: props.participantId,
          rubricVersionId: props.rubricVersionId,
          indicatorId: props.indicatorId,
          score: value.score,
          responseStatus: value.response_status,
          evidence: value.evidence,
          expectedRevision: saved.revision,
        });
        if (!result.ok) {
          if ("conflict" in result && result.conflict) {
            setConflict(result.latest as Value);
            setStatus(result.message);
          } else {
            setSaveFailed(true);
            setStatus(
              `${result.message} Pilih "Coba lagi" setelah masalah selesai.`,
            );
          }
          return;
        }
        setSaveFailed(false);
        const next = result.record as Value;
        setSaved(next);
        setValue(next);
        localStorage.removeItem(storageKey);
        setStatus(
          `Tersimpan · ${new Date(next.updated_at ?? Date.now()).toLocaleTimeString("id-ID")}`,
        );
      });
    }, 700);
    return () => window.clearTimeout(timer);
  }, [
    value,
    saved,
    conflict,
    pending,
    saveFailed,
    online,
    storageKey,
    props.participantId,
    props.rubricVersionId,
    props.indicatorId,
  ]);

  const chooseScore = (raw: string) => {
    setSaveFailed(false);
    setValue((current) =>
      raw === "no"
        ? { ...current, score: null, response_status: "not_observed" }
        : raw === ""
          ? { ...current, score: null, response_status: "unrated" }
          : { ...current, score: Number(raw), response_status: "scored" },
    );
  };
  const acceptLatest = () => {
    if (!conflict) return;
    setSaveFailed(false);
    setValue(conflict);
    setSaved(conflict);
    setConflict(null);
    localStorage.removeItem(storageKey);
    setStatus("Memakai data terbaru");
  };
  const applyMine = () => {
    if (!conflict) return;
    setSaveFailed(false);
    setSaved(conflict);
    setConflict(null);
    setStatus("Menerapkan ulang draf setelah konflik");
  };

  const peersById = new Map<string, PeerRating>();
  for (const item of props.peerRatings) peersById.set(item.observer_id, item);
  for (const item of Object.values(peerOverrides)) {
    const fromServer = peersById.get(item.observer_id);
    if (
      fromServer &&
      typeof fromServer.revision === "number" &&
      typeof item.revision === "number" &&
      item.revision <= fromServer.revision
    )
      continue;
    peersById.set(item.observer_id, item);
  }
  const visiblePeers = [...peersById.values()].filter(
    (item) => props.readOnly || item.observer_id !== props.observerId,
  );

  return (
    <div
      className="observation-cell assessment-rating-cell"
      aria-busy={pending}
    >
      {props.readOnly ? (
        <p className="assessment-readonly-note">
          Admin Sistem hanya meninjau. Penilaian dan bukti diisi oleh Observer
          atau Instruktur yang ditugaskan.
        </p>
      ) : (
        <>
          <label className="obs-score-field">
            Penilaian Anda
            <span className="sr-only"> — {props.indicatorName}</span>
            <select
              value={
                value.response_status === "not_observed"
                  ? "no"
                  : (value.score?.toString() ?? "")
              }
              onChange={(event) => chooseScore(event.target.value)}
              disabled={props.locked || !!conflict}
            >
              <option value="">Belum dinilai</option>
              <option value="no">N/O · Tidak teramati</option>
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  {n} · {SCORE_SCALE_LABELS[n]}
                </option>
              ))}
            </select>
          </label>
          <label className="obs-evidence-field">
            Bukti observasi
            <textarea
              value={value.evidence}
              maxLength={3000}
              rows={2}
              onChange={(event) => {
                setSaveFailed(false);
                setValue((current) => ({
                  ...current,
                  evidence: event.target.value,
                }));
              }}
              disabled={props.locked || !!conflict}
              readOnly={pending}
              placeholder="Tuliskan perilaku atau bukti konkret yang Anda amati."
            />
          </label>
          {value.score && (
            <p className="rubric-selected-description">
              <strong>Anchor skor {value.score}:</strong>{" "}
              {props.descriptors[String(value.score)]}
            </p>
          )}
        </>
      )}
      {props.guidance && (
        <p className="rubric-selected-description">
          <strong>Panduan observasi:</strong> {props.guidance}
        </p>
      )}
      <details className="rubric-score-guide">
        <summary>Lihat anchor perilaku 1–5</summary>
        {[1, 2, 3, 4, 5].map((n) => (
          <p key={n}>
            <strong>
              {n} · {SCORE_SCALE_LABELS[n]}:
            </strong>{" "}
            {props.descriptors[String(n)]}
          </p>
        ))}
      </details>
      {!props.readOnly && (
        <>
          {/* Status simpan per sel hanya teks visual; pengumuman tunggal lewat
              wilayah global autosave (announceSave), bukan role=status per sel. */}
          <small className="assessment-save-status">{status}</small>
          {saveFailed && !conflict && (
            <button
              type="button"
              className="btn btn--quiet btn--sm"
              onClick={() => {
                setSaveFailed(false);
                setStatus("Menyimpan ulang…");
              }}
            >
              Coba lagi
            </button>
          )}
        </>
      )}
      {visiblePeers.length > 0 && (
        <details className="rubric-score-guide">
          <summary>
            {props.readOnly
              ? `Rincian penilaian penilai (${visiblePeers.length})`
              : `Penilaian penilai lain (${visiblePeers.length})`}
          </summary>
          {visiblePeers.map((item) => {
            const submissionStatus = props.peerStatuses?.[item.observer_id];
            return (
              <article key={item.observer_id}>
                <strong>{item.observer_name}</strong>{" "}
                <span className="peer-submission-status">
                  {observationSubmissionStatusLabel(submissionStatus ?? null)}
                </span>
                <p>
                  {item.response_status === "scored"
                    ? `Skor ${item.score}`
                    : item.response_status === "not_observed"
                      ? "N/O · Tidak teramati"
                      : (item.evidence ?? "").trim()
                        ? "Bukti tanpa skor"
                        : "Belum diisi"}
                </p>
                {item.evidence && <p>{item.evidence}</p>}
              </article>
            );
          })}
        </details>
      )}
      {!props.readOnly && conflict && (
        <div className="observation-conflict" role="alert">
          <strong>Konflik di perangkat Anda</strong>
          <p>
            Nilai server:{" "}
            {conflict.response_status === "not_observed"
              ? "N/O"
              : (conflict.score ?? "Belum dinilai")}
            ; versi {conflict.revision}.
          </p>
          <button type="button" onClick={acceptLatest}>
            Muat data terbaru
          </button>
          <button type="button" onClick={applyMine}>
            Pertahankan draf saya
          </button>
        </div>
      )}
    </div>
  );
}
