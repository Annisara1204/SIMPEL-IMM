import Link from "next/link";
import { decisionLabel } from "@/lib/decision-labels";
import { statusBadgeClass } from "@/lib/badge-class";
import type { Phase7Home } from "@/lib/phase7-home";

function formatEventDate(value: string | null): string {
  if (!value) return "tanggal belum tercatat";
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
}

function scheduleState(
  startsOn: string | null,
  endsOn: string | null,
  status: string | null,
  today: string,
): { label: string; badgeClass: string } {
  if (startsOn && endsOn) {
    if (today < startsOn)
      return { label: "Akan datang", badgeClass: "badge--neutral" };
    if (today > endsOn)
      return { label: "Selesai", badgeClass: "badge--neutral" };
    return {
      label: startsOn === endsOn ? "Hari ini" : "Berlangsung",
      badgeClass: "badge--success",
    };
  }
  if (status === "ongoing")
    return { label: "Berlangsung", badgeClass: "badge--success" };
  if (status === "completed")
    return { label: "Selesai", badgeClass: "badge--neutral" };
  return { label: "Terencana", badgeClass: "badge--neutral" };
}

export function Phase7DashboardHome({ data }: { data: Phase7Home }) {
  if (data.kind === "staff")
    return (
      <>
        <div className="section-heading role-heading">
          <div>
            <h2>Ringkasan kegiatan dan hasil final</h2>
            <p>
              Data berasal dari peserta dan snapshot evaluasi di basis data.
            </p>
          </div>
        </div>
        <div className="metrics-group-label">Operasional &amp; Partisipasi</div>
        <div className="users-metrics-grid">
          <article className="metric-card metric-card--primary">
            <small>Kegiatan dapat diakses</small>
            <strong>{data.events.length}</strong>
          </article>
          <article className="metric-card">
            <small>Peserta</small>
            <strong>
              {data.events.reduce((sum, item) => sum + item.participants, 0)}
            </strong>
          </article>
          <article className="metric-card">
            <small>Sesi/rubrik aktif</small>
            <strong>
              {data.events.reduce((sum, item) => sum + item.sessions, 0)}
            </strong>
          </article>
          <article className="metric-card">
            <small>Penilai ditugaskan</small>
            <strong>
              {data.events.reduce((sum, item) => sum + item.reviewers, 0)}
            </strong>
          </article>
          <article className="metric-card">
            <small>Kiriman asesmen</small>
            <strong>
              {data.events.some((item) => item.submissionsHidden)
                ? "—"
                : data.events.reduce(
                    (sum, item) => sum + item.assessmentSubmissions,
                    0,
                  )}
            </strong>
          </article>
        </div>
        <div className="metrics-group-label">Progres &amp; Keputusan Rapor</div>
        <div className="users-metrics-grid">
          <article className="metric-card metric-card--info">
            <small>Rapor selesai</small>
            <strong>
              {data.events.reduce((sum, item) => sum + item.finalized, 0)}
            </strong>
          </article>
          <article className="metric-card metric-card--success">
            <small>Rapor diterbitkan</small>
            <strong>
              {data.events.reduce((sum, item) => sum + item.published, 0)}
            </strong>
          </article>
          <article className="metric-card metric-card--warning">
            <small>Sementara</small>
            <strong>
              {data.events.reduce((sum, item) => sum + item.provisional, 0)}
            </strong>
          </article>
          <article className="metric-card metric-card--success">
            <small>Lulus</small>
            <strong>
              {data.events.reduce((sum, item) => sum + item.passed, 0)}
            </strong>
          </article>
          <article className="metric-card metric-card--danger">
            <small>Tidak lulus</small>
            <strong>
              {data.events.reduce((sum, item) => sum + item.notPassed, 0)}
            </strong>
          </article>
          <article className="metric-card metric-card--warning">
            <small>Perlu pembahasan</small>
            <strong>
              {data.events.reduce(
                (sum, item) => sum + item.furtherDiscussion,
                0,
              )}
            </strong>
          </article>
        </div>
        {data.adminSummary && (
          <>
            <div className="metrics-group-label">Pengguna menurut peran</div>
            <div className="users-metrics-grid">
              {data.adminSummary.usersByRole.map((item) => (
                <article className="metric-card" key={item.role}>
                  <small>{item.label}</small>
                  <strong>{item.count}</strong>
                </article>
              ))}
            </div>
            <section className="panel event-manage-card">
              <div className="panel-heading">
                <div>
                  <h2>Status konfigurasi sistem</h2>
                  <p>Hitungan konfigurasi aktif saat ini.</p>
                </div>
              </div>
              {data.adminSummary.configStatus.map((item) => (
                <article
                  className="assignment-row monitoring-event-row"
                  key={item.label}
                >
                  <div className="monitoring-event-info">
                    <strong>{item.label}</strong>
                  </div>
                  <strong>{item.value}</strong>
                </article>
              ))}
            </section>
          </>
        )}
        <section className="panel event-manage-card">
          <div className="panel-heading">
            <div>
              <h2>Monitoring per kegiatan</h2>
              <p>
                Ringkasan progres penilaian dan penerbitan rapor per kegiatan
              </p>
            </div>
          </div>
          {data.events.length ? (
            data.events.map((item) => (
              <article
                className="assignment-row monitoring-event-row"
                key={item.id}
              >
                <div className="monitoring-event-info">
                  <strong>{item.name}</strong>
                  {item.unavailable ? (
                    <small>Data snapshot Fase 6 belum tersedia</small>
                  ) : (
                    <div className="monitoring-pills">
                      <span
                        className={`badge ${scheduleState(item.startsOn, item.endsOn, item.status, new Date().toISOString().slice(0, 10)).badgeClass}`}
                      >
                        {
                          scheduleState(
                            item.startsOn,
                            item.endsOn,
                            item.status,
                            new Date().toISOString().slice(0, 10),
                          ).label
                        }{" "}
                        · {formatEventDate(item.startsOn)} —{" "}
                        {formatEventDate(item.endsOn)}
                      </span>
                      <span className="badge badge--neutral">
                        {item.participants} peserta
                      </span>
                      <span className="badge badge--neutral">
                        {item.sessions} sesi · {item.reviewers} penilai
                      </span>
                      <span className="badge badge--finalized">
                        {item.finalized} selesai
                      </span>
                      <span className="badge badge--published">
                        {item.published} terbit
                      </span>
                      <span className="badge badge--provisional">
                        {item.provisional} sementara
                      </span>
                      <span className="badge badge--neutral">
                        Rata-rata{" "}
                        {item.averageScore === null
                          ? "—"
                          : item.averageScore.toFixed(1)}
                      </span>
                    </div>
                  )}
                  <small>
                    Aktivitas asesmen terakhir:{" "}
                    {item.latestActivity
                      ? new Date(item.latestActivity).toLocaleString("id-ID")
                      : "belum ada"}
                  </small>
                </div>
                <Link
                  prefetch={false}
                  className="btn btn--outline btn--sm"
                  href={`/dashboard/laporan?eventId=${item.id}`}
                >
                  Buka laporan →
                </Link>
              </article>
            ))
          ) : (
            <p>Belum ada kegiatan dengan akses untuk akun ini.</p>
          )}
        </section>
      </>
    );
  if (data.kind === "personal")
    return (
      <>
        <section className="panel event-manage-card">
          <div className="panel-heading">
            <div>
              <h2>Kegiatan yang ditugaskan</h2>
              <p>Kegiatan dari penugasan akun ini, bukan contoh simulasi.</p>
            </div>
          </div>
          {data.assignedEvents?.length ? (
            <>
              {data.assignedEvents.map((event) => {
                const today = new Date().toISOString().slice(0, 10);
                const state = scheduleState(
                  event.startsOn,
                  event.endsOn,
                  event.status,
                  today,
                );
                return (
                  <article
                    className="assignment-row monitoring-event-row"
                    key={event.id}
                  >
                    <div className="monitoring-event-info">
                      <strong>{event.name}</strong>
                      <div className="monitoring-pills">
                        <span className={`badge ${state.badgeClass}`}>
                          {state.label}
                        </span>
                        <span className="badge badge--neutral">
                          {formatEventDate(event.startsOn)} —{" "}
                          {formatEventDate(event.endsOn)}
                        </span>
                        {event.location && (
                          <span className="badge badge--neutral">
                            {event.location}
                          </span>
                        )}
                      </div>
                    </div>
                    <Link
                      prefetch={false}
                      className="btn btn--outline btn--sm"
                      href="/dashboard/observasi"
                    >
                      Buka Observasi →
                    </Link>
                  </article>
                );
              })}
              <h3>Jadwal hari ini</h3>
              {data.assignedEvents.filter((event) => {
                const today = new Date().toISOString().slice(0, 10);
                return (
                  event.startsOn &&
                  event.endsOn &&
                  today >= event.startsOn &&
                  today <= event.endsOn
                );
              }).length ? (
                <ul>
                  {data.assignedEvents
                    .filter((event) => {
                      const today = new Date().toISOString().slice(0, 10);
                      return (
                        event.startsOn &&
                        event.endsOn &&
                        today >= event.startsOn &&
                        today <= event.endsOn
                      );
                    })
                    .map((event) => (
                      <li key={`today-${event.id}`}>
                        {event.name} — {formatEventDate(event.startsOn)} s.d.{" "}
                        {formatEventDate(event.endsOn)}
                        {event.location ? ` · ${event.location}` : ""}
                      </li>
                    ))}
                </ul>
              ) : (
                <p>Tidak ada kegiatan yang berlangsung hari ini.</p>
              )}
            </>
          ) : (
            <p>
              Belum ada kegiatan yang ditugaskan. Minta Admin Sistem menetapkan
              penugasan.
            </p>
          )}
        </section>
        <div className="section-heading role-heading">
          <div>
            <h2>Progres penilaian saya</h2>
            <p>Hanya status kiriman milik akun Anda yang ditampilkan.</p>
          </div>
        </div>
        <div className="users-metrics-grid">
          <article>
            <small>Total form</small>
            <strong>{data.unavailable ? "—" : data.total}</strong>
          </article>
          <article>
            <small>Peserta yang dinilai</small>
            <strong>
              {data.unavailable ? "—" : data.assessedParticipants}
            </strong>
          </article>
          <article>
            <small>Draf</small>
            <strong>{data.unavailable ? "—" : data.draft}</strong>
          </article>
          <article>
            <small>Terkirim</small>
            <strong>{data.unavailable ? "—" : data.submitted}</strong>
          </article>
          <article>
            <small>Final</small>
            <strong>{data.unavailable ? "—" : data.finalized}</strong>
          </article>
        </div>
        <section className="panel event-manage-card">
          <h2>Form yang pernah Anda buka</h2>
          {data.sessions.length ? (
            <div
              className="competency-matrix-scroll"
              role="region"
              aria-label="Tabel form penilaian yang pernah dibuka"
              tabIndex={0}
            >
              <table className="competency-matrix">
                <thead>
                  <tr>
                    <th scope="col">Kegiatan</th>
                    <th scope="col">Sesi/materi</th>
                    <th scope="col">Status</th>
                    <th scope="col">Perubahan terakhir</th>
                  </tr>
                </thead>
                <tbody>
                  {data.sessions.map((item, index) => (
                    <tr key={`${item.eventName}:${item.sessionName}:${index}`}>
                      <th scope="row">{item.eventName}</th>
                      <td>{item.sessionName}</td>
                      <td>{item.status}</td>
                      <td>
                        {item.updatedAt
                          ? new Date(item.updatedAt).toLocaleString("id-ID")
                          : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p>Belum ada form penilaian yang disimpan.</p>
          )}
          <p>
            Untuk melanjutkan atau melengkapi penilaian, buka menu Observasi.
            Dashboard ini tidak menampilkan catatan atau nilai Observer lain.
          </p>
          <Link
            prefetch={false}
            className="btn btn--quiet"
            href="/dashboard/observasi"
          >
            Buka penilaian →
          </Link>
        </section>
      </>
    );
  const report = data.report;
  return (
    <>
      <div className="section-heading role-heading">
        <div>
          <h2>Rapor pribadi</h2>
          <p>
            {report
              ? report.event?.name
              : "Belum ada rapor yang diterbitkan untuk akun ini."}
          </p>
        </div>
        <span
          className={statusBadgeClass(report ? "published" : "provisional")}
        >
          {report ? "Diterbitkan" : "Menunggu hasil"}
        </span>
      </div>
      {report ? (
        <div className="users-metrics-grid">
          <article>
            <small>Skor akhir</small>
            <strong>
              {typeof report.snapshot_data?.overall?.score === "number" &&
              Number.isFinite(report.snapshot_data.overall.score)
                ? `${report.snapshot_data.overall.score.toFixed(1)}/100`
                : "—"}
            </strong>
          </article>
          <article>
            <small>Keputusan</small>
            <strong>
              {decisionLabel(report.snapshot_data?.collective?.decision)}
            </strong>
          </article>
          <article>
            <small>Diterbitkan</small>
            <strong>
              {new Date(report.published_at).toLocaleDateString("id-ID")}
            </strong>
          </article>
          <article>
            <Link prefetch={false} href="/dashboard/laporan">
              Buka rapor dan unduh PDF →
            </Link>
          </article>
        </div>
      ) : (
        <section className="panel event-manage-card">
          <p>
            Rapor akan muncul setelah akun Anda ditautkan ke data peserta dan
            hasil kegiatan diterbitkan. Hubungi Admin Sistem jika akun atau
            identitas kegiatan belum sesuai.
          </p>
        </section>
      )}
    </>
  );
}
