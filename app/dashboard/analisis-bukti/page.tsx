import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { sessionLoginUrl } from "@/lib/session-login";
import { DataUnavailable } from "@/components/data-unavailable";
import { MODERATOR_POSITIONS } from "@/lib/phase7-home";
import {
  approveEvidenceDraft,
  rejectEvidenceDraft,
  runEvidenceAnalysis,
} from "./actions";

type Props = {
  searchParams: Promise<{
    eventId?: string | string[];
    versionId?: string | string[];
  }>;
};

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function EvidenceAnalysisPage({ searchParams }: Props) {
  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  )
    return (
      <div className="state-page">
        <h1>Analisis bukti belum dikonfigurasi</h1>
        <DataUnavailable />
      </div>
    );

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (!userId) redirect(await sessionLoginUrl());
  const { data: profile } = await supabase
    .from("profiles")
    .select("role, display_name")
    .eq("id", userId)
    .maybeSingle();
  const role = profile?.role ?? "";
  if (!["admin_system", "instruktur"].includes(role)) redirect("/dashboard");

  const params = await searchParams;
  const requestedEvent = first(params.eventId);
  const requestedVersion = first(params.versionId);

  const { data: eventRows } = await supabase
    .from("events")
    .select("id,name,starts_on")
    .is("archived_at", null)
    .order("starts_on", { ascending: false });
  let events = (eventRows ?? []) as { id: string; name: string | null }[];
  if (role === "instruktur") {
    const { data: assignments } = await supabase
      .from("instructor_event_assignments")
      .select("event_id")
      .eq("instructor_id", userId)
      .in("position", MODERATOR_POSITIONS);
    const allowed = new Set(
      (assignments ?? []).map((item) => String(item.event_id)),
    );
    events = events.filter((event) => allowed.has(event.id));
  }
  const eventId = events.some((event) => event.id === requestedEvent)
    ? requestedEvent!
    : undefined;

  const { data: versionRows } = eventId
    ? await supabase
        .from("rubric_versions")
        .select("id,version,stage,status")
        .eq("event_id", eventId)
        .order("version", { ascending: true })
    : { data: [] };
  const versions = (versionRows ?? []) as {
    id: string;
    version: number;
    stage: string;
    status: string;
  }[];
  const versionId = versions.some((item) => item.id === requestedVersion)
    ? requestedVersion!
    : undefined;

  const { data: runRows } = versionId
    ? await supabase
        .from("evidence_analysis_runs")
        .select(
          "id,codebook_version,config_hash,item_count,matched_count,unmatched_count,is_active,created_at",
        )
        .eq("event_id", eventId)
        .eq("rubric_version_id", versionId)
        .order("created_at", { ascending: false })
    : { data: [] };
  const runs = (runRows ?? []) as {
    id: string;
    codebook_version: string;
    config_hash: string;
    item_count: number;
    matched_count: number;
    unmatched_count: number;
    is_active: boolean;
    created_at: string;
  }[];
  const activeRun = runs.find((run) => run.is_active) ?? runs[0];

  const { data: codeRows } = activeRun
    ? await supabase
        .from("evidence_analysis_codes")
        .select("code,label,kind,occurrences,participants,observers")
        .eq("run_id", activeRun.id)
        .order("position", { ascending: true })
    : { data: [] };
  const codes = (codeRows ?? []) as {
    code: string;
    label: string;
    kind: string;
    occurrences: number;
    participants: number;
    observers: number;
  }[];

  const { data: quoteRows } = activeRun
    ? await supabase
        .from("evidence_analysis_quotes")
        .select(
          "id,code,observer_name,excerpt_redacted,uncertain,redacted,participant_id",
        )
        .eq("run_id", activeRun.id)
        .order("id", { ascending: true })
        .limit(600)
    : { data: [] };
  const quotes = (quoteRows ?? []) as {
    id: string;
    code: string;
    observer_name: string | null;
    excerpt_redacted: string;
    uncertain: boolean;
    redacted: boolean;
    participant_id: string;
  }[];
  const quoteCountByCode = new Map<string, number>();
  const visibleQuotes = quotes.filter((quote) => {
    const count = quoteCountByCode.get(quote.code) ?? 0;
    if (count >= 3) return false;
    quoteCountByCode.set(quote.code, count + 1);
    return true;
  });

  const { data: draftRows } = activeRun
    ? await supabase
        .from("evidence_analysis_participant_drafts")
        .select(
          "id,participant_id,draft_text,edited_text,status,approved_at,approved_by",
        )
        .eq("run_id", activeRun.id)
        .order("participant_id", { ascending: true })
    : { data: [] };
  const drafts = (draftRows ?? []) as {
    id: string;
    participant_id: string;
    draft_text: string;
    edited_text: string | null;
    status: string;
    approved_at: string | null;
    approved_by: string | null;
  }[];
  const { data: participantRows } = eventId
    ? await supabase
        .from("participants")
        .select("id,display_name")
        .eq("event_id", eventId)
    : { data: [] };
  const participantNames = new Map(
    (
      (participantRows ?? []) as { id: string; display_name: string | null }[]
    ).map((row) => [row.id, row.display_name ?? "Peserta"]),
  );

  return (
    <div className="users-page">
      <div className="users-heading">
        <div>
          <p className="login-eyebrow">DATA &amp; LAPORAN</p>
          <h1>Analisis Bukti Observasi</h1>
          <p>
            Rekap kode dari bukti observasi dan draf ringkasan per peserta.
            Hanya Admin Sistem dan koordinator kegiatan yang dapat mengakses.
          </p>
        </div>
        <span className="temporary-pill">PRIVAT · DRAF</span>
      </div>

      <section className="panel" aria-label="Pilih kegiatan dan rubrik">
        <h2>Kegiatan dan versi rubrik</h2>
        {events.length === 0 ? (
          <p className="empty-state">Tidak ada kegiatan yang dapat diakses.</p>
        ) : (
          <form
            action="/dashboard/analisis-bukti"
            method="get"
            className="rubric-add-form"
          >
            <label>
              Kegiatan
              <select name="eventId" defaultValue={eventId ?? ""} required>
                <option value="">Pilih kegiatan</option>
                {events.map((event) => (
                  <option key={event.id} value={event.id}>
                    {event.name ?? "Kegiatan tanpa nama"}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Versi rubrik
              <select name="versionId" defaultValue={versionId ?? ""}>
                <option value="">Pilih versi</option>
                {versions.map((version) => (
                  <option key={version.id} value={version.id}>
                    v{version.version} · {version.stage} · {version.status}
                  </option>
                ))}
              </select>
            </label>
            <button type="submit" className="btn btn--primary">
              Tampilkan
            </button>
          </form>
        )}
        <p className="privacy-note">
          Pilih kegiatan lalu klik Tampilkan untuk memuat daftar versi rubrik.
          Setelah itu pilih versi dan klik Tampilkan lagi.
        </p>
        {eventId && versionId && (
          <form action={runEvidenceAnalysis} className="evaluation-action-form">
            <input type="hidden" name="eventId" value={eventId} />
            <input type="hidden" name="rubricVersionId" value={versionId} />
            <button type="submit" className="btn btn--primary">
              Jalankan analisis
            </button>
          </form>
        )}
        {eventId && (
          <p className="privacy-note">
            <Link href={`/dashboard/evaluasi?eventId=${eventId}`}>
              Buka Evaluasi Kolektif
            </Link>
          </p>
        )}
      </section>

      <section className="panel" aria-label="Batasan analisis">
        <h2>Batasan analisis</h2>
        <p className="privacy-note">
          Analisis ini hanya mencocokkan kata dengan kode yang berasal dari
          rubrik kegiatan. Ia tidak memahami makna, tidak menilai perilaku,
          tidak menghitung skor, dan tidak menentukan kelulusan. Koordinator
          wajib memeriksa hasil sebelum menyetujui. Redaksi nama pada rekap
          bersifat terbaik; kutipan asli tetap tersimpan untuk perbandingan.
        </p>
      </section>

      {activeRun && (
        <section className="panel" aria-label="Hasil analisis">
          <h2>Hasil analisis</h2>
          <p className="data-caption">
            {activeRun.item_count} bukti · {activeRun.matched_count} cocok ·{" "}
            {activeRun.unmatched_count} tidak cocok · aturan v
            {activeRun.codebook_version} · sidik{" "}
            {activeRun.config_hash.slice(0, 12)}
          </p>
          <div className="table-wrap">
            <table className="table">
              <caption className="data-caption">
                Rekap kode per kegiatan
              </caption>
              <thead>
                <tr>
                  <th scope="col">Kode</th>
                  <th scope="col">Jenis</th>
                  <th scope="col">Bukti</th>
                  <th scope="col">Peserta</th>
                  <th scope="col">Observer</th>
                </tr>
              </thead>
              <tbody>
                {codes.map((code) => (
                  <tr key={code.code}>
                    <th scope="row">{code.label}</th>
                    <td>{code.kind}</td>
                    <td>{code.occurrences}</td>
                    <td>{code.participants}</td>
                    <td>{code.observers}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {visibleQuotes.length > 0 && (
            <details className="rubric-score-guide">
              <summary>Contoh kutipan teredaksi</summary>
              {visibleQuotes.map((quote) => (
                <p key={quote.id}>
                  <strong>{quote.observer_name || "Observer"}</strong>: “
                  {quote.excerpt_redacted}”
                  {quote.uncertain ? " · kode lemah" : ""}
                  {quote.redacted ? " · nama diredaksi" : ""}
                </p>
              ))}
            </details>
          )}
        </section>
      )}

      {activeRun && drafts.length > 0 && (
        <section className="panel" aria-label="Draf per peserta">
          <h2>Draf ringkasan per peserta</h2>
          <p className="data-caption">
            Sunting bila perlu, lalu setujui. Hanya draf yang disetujui yang
            ikut ke rapor saat finalisasi evaluasi.
          </p>
          {drafts.map((draft) => (
            <article className="assignment-box" key={draft.id}>
              <h3>{participantNames.get(draft.participant_id) ?? "Peserta"}</h3>
              <p className="data-caption">
                Status: {draft.status}
                {draft.approved_at ? ` · ${draft.approved_at}` : ""}
              </p>
              {draft.status === "draft" ? (
                <form
                  action={approveEvidenceDraft}
                  className="evaluation-notes-form"
                >
                  <input type="hidden" name="draftId" value={draft.id} />
                  <input type="hidden" name="eventId" value={eventId} />
                  <label>
                    Teks draf
                    <textarea
                      name="editedText"
                      defaultValue={draft.edited_text ?? draft.draft_text}
                      rows={4}
                    />
                  </label>
                  <div className="evaluation-actions">
                    <button type="submit" className="btn btn--primary">
                      Setujui
                    </button>
                  </div>
                </form>
              ) : (
                <p className="privacy-note">
                  {draft.edited_text ?? draft.draft_text}
                </p>
              )}
              {draft.status === "draft" && (
                <form
                  action={rejectEvidenceDraft}
                  className="evaluation-action-form"
                >
                  <input type="hidden" name="draftId" value={draft.id} />
                  <input type="hidden" name="eventId" value={eventId} />
                  <button type="submit" className="btn btn--quiet btn--sm">
                    Tolak
                  </button>
                </form>
              )}
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
