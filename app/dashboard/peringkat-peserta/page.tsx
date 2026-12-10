import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { sessionLoginUrl } from "@/lib/session-login";
import { DataUnavailable } from "@/components/data-unavailable";
import { firstRelated } from "@/lib/relations";
import {
  buildParticipantRanking,
  type RankingMaterial,
  type RankingSnapshot,
} from "@/lib/participant-ranking.ts";
import { ParticipantRankingExport } from "@/components/participant-ranking-export";
import { getReadinessNotices } from "@/lib/readiness-server";
import { ReadinessNotices } from "@/components/readiness-notices";

type Props = {
  searchParams: Promise<{ eventId?: string | string[] }>;
};

type SourceRow = {
  participant_id: string;
  display_name: string;
  commissariat: string | null;
  rubric_version_ids: string[] | null;
  score: number | string | null;
  finalized_at: string | null;
};

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function ParticipantRankingPage({ searchParams }: Props) {
  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  )
    return (
      <div className="state-page">
        <h1>Peringkat belum dikonfigurasi</h1>
        <DataUnavailable />
      </div>
    );

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (!userId) redirect(await sessionLoginUrl());
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .maybeSingle();
  const role = profile?.role ?? "";
  if (!["admin_system", "observer", "instruktur"].includes(role))
    redirect("/dashboard");

  const params = await searchParams;
  const requestedEvent = first(params.eventId);

  const { data: eventRows } = await supabase
    .from("events")
    .select("id,name,starts_on")
    .is("archived_at", null)
    .order("starts_on", { ascending: false });
  let events = (eventRows ?? []) as { id: string; name: string | null }[];
  if (role === "observer") {
    const { data: assignments } = await supabase
      .from("observer_assignments")
      .select("event_id")
      .eq("observer_id", userId);
    const allowed = new Set(
      (assignments ?? []).map((item) => String(item.event_id)),
    );
    events = events.filter((event) => allowed.has(event.id));
  }
  if (role === "instruktur") {
    const { data: assignments } = await supabase
      .from("instructor_event_assignments")
      .select("event_id")
      .eq("instructor_id", userId);
    const allowed = new Set(
      (assignments ?? []).map((item) => String(item.event_id)),
    );
    events = events.filter((event) => allowed.has(event.id));
  }
  const eventId = events.some((event) => event.id === requestedEvent)
    ? requestedEvent!
    : undefined;
  const event = events.find((item) => item.id === eventId) ?? null;

  const { data: versionRows } = eventId
    ? await supabase
        .from("rubric_versions")
        .select("id,version,stage,status,rubric_materials(name)")
        .eq("event_id", eventId)
        .eq("status", "active")
        .eq("stage", "training")
    : { data: [] };
  const materials: RankingMaterial[] = (versionRows ?? []).flatMap((row) => {
    const name = firstRelated(
      (row as { rubric_materials?: { name: string } | { name: string }[] })
        .rubric_materials,
    )?.name;
    return name
      ? [
          {
            name,
            versionId: String(row.id),
            version: Number(row.version) || 0,
          },
        ]
      : [];
  });

  let sourceRows: SourceRow[] = [];
  let rpcError = "";
  if (eventId) {
    const { data, error } = await supabase.rpc("get_ranking_sources", {
      target_event_id: eventId,
    });
    if (error) rpcError = error.message;
    sourceRows = (data ?? []) as SourceRow[];
  }

  const ranking = buildParticipantRanking({
    participants: [
      ...new Map(
        sourceRows.map((row) => [
          row.participant_id,
          {
            id: row.participant_id,
            display_name: row.display_name,
            commissariat: row.commissariat,
          },
        ]),
      ).values(),
    ],
    materials,
    snapshots: sourceRows.map((row): RankingSnapshot => ({
      participant_id: row.participant_id,
      rubric_version_ids: row.rubric_version_ids,
      finalized_at: row.finalized_at,
      snapshot_data:
        row.score === null ? null : { overall: { score: Number(row.score) } },
    })),
    minimumMaterials: 2,
  });

  const readinessNotices = eventId
    ? await getReadinessNotices({
        role,
        surface: "peringkat",
        flags: {
          ranking_min_materials: ranking.excluded > 0,
          no_final_snapshot: ranking.rows.length === 0,
        },
        params: { eventId },
      })
    : [];

  return (
    <div className="users-page">
      <div className="users-heading">
        <div>
          <p className="login-eyebrow">DATA &amp; LAPORAN</p>
          <h1>Peringkat Peserta</h1>
          <p>
            Urutan peserta berdasarkan rata-rata nilai materi Pelatihan yang
            sudah final. Hanya untuk Observer, Instruktur, dan Admin Sistem
            sesuai penugasan kegiatan.
          </p>
        </div>
        <span className="badge badge--warning">SNAPSHOT FINAL</span>
      </div>
      <ReadinessNotices
        notices={readinessNotices}
        scopeKey={`peringkat:${eventId ?? ""}`}
      />

      <section className="panel" aria-label="Pilih kegiatan">
        <h2>Kegiatan</h2>
        {events.length === 0 ? (
          <p className="empty-state">Tidak ada kegiatan yang ditugaskan.</p>
        ) : (
          <form
            action="/dashboard/peringkat-peserta"
            method="get"
            className="rubric-add-form"
          >
            <label>
              Kegiatan DAD
              <select name="eventId" defaultValue={eventId ?? ""} required>
                <option value="">Pilih kegiatan</option>
                {events.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name ?? "Kegiatan tanpa nama"}
                  </option>
                ))}
              </select>
            </label>
            <button type="submit" className="btn btn--primary">
              Tampilkan
            </button>
          </form>
        )}
      </section>

      {rpcError && (
        <p className="notice notice--danger" role="alert">
          {rpcError}
        </p>
      )}

      {eventId && (
        <section className="panel" aria-label="Peringkat peserta">
          <h2>{event?.name ?? "Peringkat peserta"}</h2>
          <p className="data-caption">
            Nilai berasal dari snapshot final per materi versi terpilih. Peserta
            harus memiliki minimal dua nilai materi. Peserta dengan nilai sama
            mendapat peringkat yang sama. {ranking.excluded} peserta belum
            memenuhi syarat atau belum memiliki snapshot final.
          </p>
          {ranking.rows.length === 0 ? (
            <p className="empty-state">
              Belum ada peserta dengan minimal dua nilai materi final.
            </p>
          ) : (
            <>
              <div
                className="table-wrap"
                role="region"
                aria-label="Tabel peringkat peserta"
                tabIndex={0}
              >
                <table className="table">
                  <caption className="data-caption">
                    Peringkat peserta berdasarkan rata-rata nilai materi
                  </caption>
                  <thead>
                    <tr>
                      <th scope="col">Peringkat</th>
                      <th scope="col">Peserta</th>
                      <th scope="col">Komisariat</th>
                      <th scope="col">Rata-rata (0–100)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ranking.rows.map((row) => (
                      <tr key={row.participantId}>
                        <td>{row.rank}</td>
                        <th scope="row">{row.displayName}</th>
                        <td>{row.commissariat}</td>
                        <td>{row.average.toFixed(1)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <ParticipantRankingExport
                eventName={event?.name ?? "DAD"}
                rows={ranking.rows}
              />
            </>
          )}
        </section>
      )}
    </div>
  );
}
