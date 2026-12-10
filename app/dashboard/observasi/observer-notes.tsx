"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { saveObserverNote } from "../penilaian/assessment-actions";
import { asRow } from "@/lib/relations";
import { canScheduleAutosave } from "@/lib/autosave-policy";
import { announceSave } from "@/lib/autosave-announcer";

type NoteType = "observation" | "strength" | "development" | "special";
type NoteRevision = {
  id: number;
  content_before: string;
  content_after: string;
  revision: number;
  actor_name: string;
  changed_at: string;
};
export type NoteRecord = {
  id: string;
  participant_id: string;
  rubric_version_id: string;
  indicator_id: string | null;
  author_id: string;
  author_name: string;
  note_type: NoteType;
  content: string;
  revision: number;
  updated_at: string;
  observer_note_revisions?: NoteRevision[];
};
type Props = {
  participantId: string;
  rubricVersionId: string;
  currentUserId: string;
  notes: NoteRecord[];
  locked?: boolean;
};

const noteTypes: { id: NoteType; label: string; hint: string }[] = [
  {
    id: "observation",
    label: "Observasi / bukti",
    hint: "Tulis perilaku atau ucapan yang benar-benar teramati.",
  },
  {
    id: "strength",
    label: "Kekuatan",
    hint: "Catat kekuatan peserta yang didukung bukti.",
  },
  {
    id: "development",
    label: "Area pengembangan",
    hint: "Catat hal yang dapat dikembangkan dengan cara yang spesifik dan membangun.",
  },
  {
    id: "special",
    label: "Catatan khusus",
    hint: "Informasi kontekstual privat yang relevan untuk tim penilai.",
  },
];

function NoteEditor({
  participantId,
  rubricVersionId,
  currentUserId,
  noteType,
  record,
  onSaved,
  locked,
}: {
  participantId: string;
  rubricVersionId: string;
  currentUserId: string;
  noteType: NoteType;
  record: NoteRecord | null;
  onSaved: (record: NoteRecord) => void;
  locked?: boolean;
}) {
  const storageKey = `dad-observer-note:${rubricVersionId}:${participantId}:${noteType}`;
  const [initialDraft] = useState(() => {
    if (typeof window === "undefined") return null;
    try {
      const stored = window.localStorage.getItem(storageKey);
      if (!stored) return null;
      const draft = JSON.parse(stored) as {
        content: string;
        savedRevision: number;
      };
      if (draft.savedRevision === (record?.revision ?? 0)) return draft;
      window.localStorage.removeItem(storageKey);
    } catch {
      window.localStorage.removeItem(storageKey);
    }
    return null;
  });
  const [content, setContent] = useState(
    initialDraft?.content ?? record?.content ?? "",
  );
  const [syncedContent, setSyncedContent] = useState(record?.content ?? "");
  const [revision, setRevision] = useState(record?.revision ?? 0);
  const [latest, setLatest] = useState({
    content: record?.content ?? "",
    revision: record?.revision ?? 0,
    author_name: record?.author_name ?? "Anda",
  });
  const [conflict, setConflict] = useState<typeof latest | null>(null);
  const [status, setStatus] = useState(() =>
    initialDraft
      ? typeof navigator !== "undefined" && !navigator.onLine
        ? "Offline · draf disimpan di perangkat ini"
        : "Draf lokal belum tersinkron"
      : "Belum ada perubahan",
  );
  const announcedOnce = useRef(false);
  useEffect(() => {
    if (!announcedOnce.current) {
      announcedOnce.current = true;
      return;
    }
    announceSave(`Catatan penilaian: ${status}`);
  }, [status]);
  const [pending, startTransition] = useTransition();
  const [saveFailed, setSaveFailed] = useState(false);
  const [online, setOnline] = useState(
    () => typeof navigator === "undefined" || navigator.onLine,
  );
  const dirty = content !== syncedContent;
  const displayedStatus =
    dirty && !online ? "Offline · draf disimpan di perangkat ini" : status;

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

  // Terima revisi dari perangkat lain tanpa menimpa draf lokal yang belum tersimpan.
  const [prevRecord, setPrevRecord] = useState(record);
  if (record !== prevRecord) {
    setPrevRecord(record);
    if (record && record.revision > revision) {
      const next = {
        content: record.content,
        revision: record.revision,
        author_name: record.author_name,
      };
      if (record.author_id === currentUserId && record.content === content) {
        setContent(next.content);
        setSyncedContent(next.content);
        setRevision(next.revision);
        setLatest(next);
        setStatus("Tersimpan dan tersinkron ke perangkat lain");
        setConflict(null);
      } else if (content !== syncedContent || pending) {
        setLatest(next);
        setConflict(next);
        setStatus(
          "Catatan berubah di perangkat lain. Pilih versi yang akan dipakai.",
        );
      } else {
        setContent(next.content);
        setSyncedContent(next.content);
        setRevision(next.revision);
        setLatest(next);
        setStatus(`Diperbarui di perangkat lain oleh ${next.author_name}`);
      }
    }
  }

  useEffect(() => {
    if (dirty && !online) {
      try {
        window.localStorage.setItem(
          storageKey,
          JSON.stringify({ content, savedRevision: revision }),
        );
      } catch {
        // Penyimpanan lokal tidak tersedia; status tetap diberitahu.
      }
      return;
    }
    if (
      locked ||
      !canScheduleAutosave({
        dirty,
        conflict: !!conflict,
        pending,
        failed: saveFailed,
        online,
      })
    )
      return;
    const timer = window.setTimeout(() => {
      setStatus("Menyimpan…");
      startTransition(async () => {
        const result = await saveObserverNote({
          participantId,
          rubricVersionId,
          noteType,
          content,
          expectedRevision: revision,
        });
        if (!result.ok) {
          if ("conflict" in result && result.conflict && "latest" in result) {
            const server = result.latest as {
              content: string;
              revision: number;
              author_name: string;
            };
            const next = {
              content: server.content,
              revision: server.revision,
              author_name: server.author_name,
            };
            setLatest(next);
            setConflict(next);
            onSaved(result.latest as NoteRecord);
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
        const saved = result.record as NoteRecord;
        setRevision(saved.revision);
        setLatest({
          content: saved.content,
          revision: saved.revision,
          author_name: saved.author_name,
        });
        setSyncedContent(saved.content);
        onSaved(saved);
        try {
          window.localStorage.removeItem(storageKey);
        } catch {
          // Draf lokal sudah tersinkron; gagal menghapus tidak mengubah data.
        }
        setStatus("Tersimpan");
      });
    }, 700);
    return () => window.clearTimeout(timer);
  }, [
    content,
    syncedContent,
    dirty,
    revision,
    conflict,
    pending,
    saveFailed,
    online,
    participantId,
    rubricVersionId,
    noteType,
    storageKey,
    onSaved,
    locked,
  ]);

  const acceptLatest = () => {
    if (!conflict) return;
    setSaveFailed(false);
    setContent(conflict.content);
    setSyncedContent(conflict.content);
    setRevision(conflict.revision);
    setLatest(conflict);
    setConflict(null);
    setStatus("Menggunakan catatan terbaru");
  };
  const applyMine = () => {
    if (!conflict) return;
    setSaveFailed(false);
    setRevision(conflict.revision);
    setLatest(conflict);
    setConflict(null);
    setStatus("Menerapkan catatan Anda setelah konflik dikonfirmasi…");
  };

  return (
    <div className="observer-note-editor">
      <label>
        {noteTypes.find((type) => type.id === noteType)?.label}
        <textarea
          value={content}
          maxLength={3000}
          rows={3}
          onChange={(event) => {
            setSaveFailed(false);
            setContent(event.target.value);
          }}
          disabled={locked || !!conflict}
          readOnly={pending}
          placeholder={noteTypes.find((type) => type.id === noteType)?.hint}
        />
      </label>
      {/* Sama seperti sel penilaian: teks visual saja, pengumuman tunggal
          lewat wilayah global. */}
      <small aria-busy={pending}>
        {locked
          ? "Terkunci setelah dikirim; buka kembali untuk revisi."
          : displayedStatus}
        {latest.revision ? ` · versi catatan ${latest.revision}` : ""}
      </small>
      {saveFailed && !conflict && !locked && (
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
      {conflict && (
        <div className="observation-conflict" role="alert">
          <strong>Konflik catatan</strong>
          <p>
            Versi server: “{conflict.content || "kosong"}”. Pilihan Anda: “
            {content || "kosong"}”.
          </p>
          <button type="button" onClick={acceptLatest} disabled={pending}>
            Gunakan catatan terbaru
          </button>
          <button type="button" onClick={applyMine} disabled={pending}>
            Terapkan ulang tulisan saya
          </button>
        </div>
      )}
      {record?.observer_note_revisions?.length ? (
        <details className="observation-history">
          <summary>
            Riwayat catatan ({record.observer_note_revisions.length})
          </summary>
          {[...record.observer_note_revisions]
            .sort((a, b) => b.revision - a.revision)
            .slice(0, 8)
            .map((item) => (
              <p key={item.id}>
                <strong>{item.actor_name}</strong> · “
                {item.content_before || "kosong"}” → “
                {item.content_after || "kosong"}” ·{" "}
                {new Date(item.changed_at).toLocaleString("id-ID")}
              </p>
            ))}
        </details>
      ) : null}
    </div>
  );
}

export function ObserverNotes(props: Props) {
  const [notes, setNotes] = useState(props.notes);
  const [prevNotes, setPrevNotes] = useState(props.notes);
  if (props.notes !== prevNotes) {
    setPrevNotes(props.notes);
    setNotes(props.notes);
  }
  useEffect(() => {
    const listener = (event: Event) => {
      const detail = (
        event as CustomEvent<{ table: string; row: Record<string, unknown> }>
      ).detail;
      const row = detail?.row;
      if (
        detail?.table !== "observer_notes" ||
        row.participant_id !== props.participantId ||
        row.rubric_version_id !== props.rubricVersionId
      )
        return;
      setNotes((current) => {
        const next = asRow<NoteRecord>(
          row,
          (item) =>
            typeof item.id === "string" &&
            typeof item.author_id === "string" &&
            typeof item.content === "string" &&
            typeof item.revision === "number" &&
            typeof item.note_type === "string",
        );
        if (!next) return current;
        const index = current.findIndex(
          (item) =>
            item.id === next.id ||
            (item.author_id === next.author_id &&
              item.note_type === next.note_type &&
              item.indicator_id === (next.indicator_id ?? null)),
        );
        if (index < 0) return [...current, next];
        const copy = [...current];
        copy[index] = {
          ...copy[index],
          ...next,
          observer_note_revisions: copy[index].observer_note_revisions,
        };
        return copy;
      });
    };
    window.addEventListener("assessment-realtime-change", listener);
    return () =>
      window.removeEventListener("assessment-realtime-change", listener);
  }, [props.participantId, props.rubricVersionId]);

  const update = (saved: NoteRecord) =>
    setNotes((current) => {
      const index = current.findIndex(
        (item) =>
          item.id === saved.id ||
          (item.author_id === saved.author_id &&
            item.note_type === saved.note_type &&
            item.indicator_id === null),
      );
      if (index < 0) return [...current, saved];
      const copy = [...current];
      copy[index] = {
        ...copy[index],
        ...saved,
        observer_note_revisions: copy[index].observer_note_revisions,
      };
      return copy;
    });
  const legacy = notes.filter(
    (note) => note.indicator_id && note.content.trim(),
  );
  const shared = notes.filter(
    (note) => note.content.trim() && note.author_id !== props.currentUserId,
  );

  return (
    <details className="observer-notes">
      <summary>
        Catatan privat tiap penulis (
        {notes.filter((note) => note.content.trim()).length})
      </summary>
      <p>
        Catatan tetap dipisah per penulis dan hanya dapat dibaca tim berwenang.
        Setiap observer menyimpan penilaian dan bukti miliknya sendiri.
      </p>
      <div className="observer-notes-grid">
        {noteTypes.map((type) => (
          <NoteEditor
            key={type.id}
            participantId={props.participantId}
            rubricVersionId={props.rubricVersionId}
            currentUserId={props.currentUserId}
            noteType={type.id}
            record={
              notes.find(
                (note) =>
                  note.author_id === props.currentUserId &&
                  note.note_type === type.id &&
                  !note.indicator_id,
              ) ?? null
            }
            onSaved={update}
            locked={props.locked}
          />
        ))}
      </div>
      {shared.length > 0 && (
        <div className="observer-notes-readonly">
          <h4>Catatan penulis lain</h4>
          {shared.map((note) => (
            <article key={note.id}>
              <strong>
                {note.author_name} ·{" "}
                {noteTypes.find((type) => type.id === note.note_type)?.label ??
                  "Catatan"}
              </strong>
              <p>{note.content}</p>
              <small>{new Date(note.updated_at).toLocaleString("id-ID")}</small>
            </article>
          ))}
        </div>
      )}
      {legacy.length > 0 && (
        <div className="observer-notes-readonly">
          <h4>Catatan lama per indikator</h4>
          {legacy.map((note) => (
            <article key={note.id}>
              <strong>
                {note.author_name} ·{" "}
                {noteTypes.find((type) => type.id === note.note_type)?.label ??
                  "Catatan"}
              </strong>
              <p>{note.content}</p>
            </article>
          ))}
        </div>
      )}
    </details>
  );
}
