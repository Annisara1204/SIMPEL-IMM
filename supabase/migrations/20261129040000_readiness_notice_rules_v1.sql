-- Aturan pengingat kesiapan data yang dapat diatur Admin Sistem.
-- Teks aturan umum, bukan data privat. Data tetap dicek di RLS/RPC saat
-- pengguna mengikuti tautan.

create table if not exists public.readiness_notice_rules (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  title text not null check (char_length(trim(title)) between 2 and 120),
  message text not null check (char_length(trim(message)) between 5 and 500),
  action_label text not null default '' check (char_length(action_label) <= 60),
  action_href_template text not null default '' check (char_length(action_href_template) <= 300),
  roles text[] not null default '{}',
  surfaces text[] not null default '{}',
  priority integer not null default 100,
  enabled boolean not null default true,
  created_by uuid references auth.users(id),
  updated_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.readiness_notice_rules enable row level security;

drop policy if exists readiness_rules_read on public.readiness_notice_rules;
create policy readiness_rules_read on public.readiness_notice_rules for select to authenticated
  using (true);
drop policy if exists readiness_rules_write_admin on public.readiness_notice_rules;
create policy readiness_rules_write_admin on public.readiness_notice_rules for all to authenticated
  using ((select public.is_admin_system()))
  with check ((select public.is_admin_system()));

revoke all on public.readiness_notice_rules from anon, authenticated;
grant select on public.readiness_notice_rules to authenticated;
grant insert, update, delete on public.readiness_notice_rules to authenticated;

insert into public.readiness_notice_rules
  (code, title, message, action_label, action_href_template, roles, surfaces, priority)
values
  ('no_event_assignment', 'Belum ada kegiatan yang ditugaskan', 'Akun Anda belum memiliki kegiatan aktif. Hubungi Admin Sistem agar penugasan ditetapkan sebelum mengisi penilaian.', 'Lihat dashboard', '/dashboard', array['observer','instruktur'], array['dashboard'], 10),
  ('evaluation_waiting_finalize', 'Evaluasi menunggu finalisasi', 'Ada evaluasi dengan keputusan yang belum difinalisasi. Nilai belum masuk rapor sampai finalisasi dilakukan.', 'Buka evaluasi', '/dashboard/evaluasi', array['admin_system','instruktur'], array['dashboard'], 20),
  ('report_waiting_publish', 'Rapor belum diterbitkan', 'Snapshot final sudah tersedia tetapi belum diterbitkan. Rapor baru dapat diunduh setelah tombol terbit ditekan.', 'Buka laporan', '/dashboard/laporan', array['admin_system','instruktur'], array['dashboard'], 30),
  ('evaluation_not_saved', 'Draf evaluasi belum disimpan', 'Evaluasi untuk peserta ini belum memiliki draf. Simpan draf atau gunakan tombol isi otomatis sebelum finalisasi.', 'Buka evaluasi', '/dashboard/evaluasi?eventId={eventId}&participantId={participantId}&versionId={versionId}', array['admin_system','instruktur'], array['evaluasi'], 10),
  ('coverage_below_minimum', 'Cakupan penilaian belum memadai', 'Sebagian aspek belum mencapai cakupan minimal 80%. Finalisasi ditunda sampai indikator yang kurang dinilai.', 'Periksa penilaian', '/dashboard/evaluasi?eventId={eventId}&participantId={participantId}&versionId={versionId}', array['admin_system','instruktur'], array['evaluasi'], 20),
  ('recommendation_unapproved', 'Rekomendasi belum disetujui', 'Draf rekomendasi otomatis sudah dibuat tetapi belum disetujui koordinator, sehingga belum masuk rapor.', 'Tinjau rekomendasi', '/dashboard/evaluasi?eventId={eventId}&participantId={participantId}&versionId={versionId}', array['admin_system','instruktur'], array['evaluasi'], 30),
  ('evidence_summary_unapproved', 'Ringkasan bukti belum disetujui', 'Analisis bukti sudah dijalankan tetapi ringkasan peserta ini belum disetujui. Finalisasi evaluasi menunggu persetujuan.', 'Tinjau bukti', '/dashboard/analisis-bukti?eventId={eventId}', array['admin_system','instruktur'], array['evaluasi'], 40),
  ('report_not_published', 'Ada rapor final yang belum diterbitkan', 'Snapshot final belum diterbitkan, sehingga PDF rapor belum tersedia untuk diunduh.', 'Buka laporan', '/dashboard/laporan?eventId={eventId}', array['admin_system','instruktur'], array['laporan'], 10),
  ('ranking_min_materials', 'Sebagian peserta belum masuk peringkat', 'Peserta dengan kurang dari dua nilai materi final belum ditampilkan. Lengkapi penilaian atau finalisasi materi terkait.', 'Lihat evaluasi', '/dashboard/evaluasi?eventId={eventId}', array['admin_system','observer','instruktur'], array['peringkat'], 10),
  ('no_final_snapshot', 'Belum ada snapshot final', 'Peringkat memakai nilai materi yang sudah final. Belum ada snapshot final untuk kegiatan ini.', 'Buka evaluasi', '/dashboard/evaluasi?eventId={eventId}', array['admin_system','observer','instruktur'], array['peringkat'], 20)
on conflict (code) do nothing;

comment on table public.readiness_notice_rules is
  'Admin-editable non-blocking readiness reminders; generic text only, no private data.';
