import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { sessionLoginUrl } from "@/lib/session-login";
import { asRows } from "@/lib/relations";
import type { ReadinessRule } from "@/lib/readiness-notices";
import { DataUnavailable } from "@/components/data-unavailable";
import { ConfirmFormAction } from "@/components/confirm-form-action";
import { deleteReadinessRule, saveReadinessRule } from "./actions";

function isRule(value: Record<string, unknown>): value is ReadinessRule {
  return (
    typeof value.id === "string" &&
    typeof value.code === "string" &&
    typeof value.title === "string" &&
    typeof value.message === "string" &&
    typeof value.action_label === "string" &&
    typeof value.action_href_template === "string" &&
    typeof value.priority === "number" &&
    typeof value.enabled === "boolean" &&
    Array.isArray(value.roles) &&
    Array.isArray(value.surfaces)
  );
}

export default async function ReadinessSettingsPage() {
  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  )
    return (
      <div className="state-page">
        <h1>Pengaturan belum dikonfigurasi</h1>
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
  if (profile?.role !== "admin_system") redirect("/dashboard");

  const { data, error } = await supabase
    .from("readiness_notice_rules")
    .select(
      "id,code,title,message,action_label,action_href_template,roles,surfaces,priority,enabled",
    )
    .order("priority", { ascending: true });
  const rules = asRows<ReadinessRule>(data, isRule);

  return (
    <div className="users-page">
      <div className="users-heading">
        <div>
          <p className="login-eyebrow">PENGELOLAAN</p>
          <h1>Pengaturan Pengingat</h1>
          <p>
            Atur alasan dan langkah berikutnya yang ditampilkan saat data belum
            muncul. Pengingat tidak menghalangi pekerjaan pengguna.
          </p>
        </div>
        <span className="badge badge--warning">ADMIN SISTEM</span>
      </div>

      {error && (
        <p className="notice notice--danger" role="alert">
          Aturan pengingat belum dapat dibaca. Pastikan migrasi terbaru sudah
          dipasang.
        </p>
      )}

      <section className="panel" aria-label="Daftar aturan pengingat">
        <h2>Daftar aturan</h2>
        {!rules.length ? (
          <p className="empty-state">Belum ada aturan pengingat.</p>
        ) : (
          <div
            className="table-wrap"
            role="region"
            aria-label="Tabel aturan pengingat kesiapan"
            tabIndex={0}
          >
            <table className="table">
              <caption className="data-caption">
                Kode aturan, judul, peran, halaman, dan status
              </caption>
              <thead>
                <tr>
                  <th scope="col">Kode</th>
                  <th scope="col">Judul</th>
                  <th scope="col">Halaman</th>
                  <th scope="col">Status</th>
                </tr>
              </thead>
              <tbody>
                {rules.map((rule) => (
                  <tr key={rule.id}>
                    <th scope="row">{rule.code}</th>
                    <td>{rule.title}</td>
                    <td>{rule.surfaces.join(", ")}</td>
                    <td>{rule.enabled ? "Aktif" : "Nonaktif"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {rules.map((rule) => (
          <details className="rubric-score-guide" key={`edit-${rule.id}`}>
            <summary>Edit {rule.code}</summary>
            <form action={saveReadinessRule} className="rubric-add-form">
              <input type="hidden" name="id" value={rule.id} />
              <label>
                Kode
                <input name="code" defaultValue={rule.code} required />
              </label>
              <label>
                Judul
                <input name="title" defaultValue={rule.title} required />
              </label>
              <label>
                Pesan
                <textarea
                  name="message"
                  defaultValue={rule.message}
                  required
                  rows={3}
                />
              </label>
              <label>
                Label tombol aksi
                <input name="actionLabel" defaultValue={rule.action_label} />
              </label>
              <label>
                Tautan (placeholder: {"{eventId}"}, {"{participantId}"},{" "}
                {"{versionId}"})
                <input name="href" defaultValue={rule.action_href_template} />
              </label>
              <label>
                Peran (pisah koma)
                <input
                  name="roles"
                  defaultValue={rule.roles.join(", ")}
                  required
                />
              </label>
              <label>
                Halaman (pisah koma)
                <input
                  name="surfaces"
                  defaultValue={rule.surfaces.join(", ")}
                  required
                />
              </label>
              <label>
                Prioritas
                <input
                  name="priority"
                  type="number"
                  defaultValue={rule.priority}
                />
              </label>
              <label>
                <input
                  name="enabled"
                  type="checkbox"
                  defaultChecked={rule.enabled}
                />{" "}
                Aktif
              </label>
              <button type="submit" className="btn btn--primary">
                Simpan aturan
              </button>
            </form>
            <ConfirmFormAction
              action={deleteReadinessRule}
              message={`Hapus aturan pengingat "${rule.title}"? Aturan akan hilang dari pengaturan dan tidak dapat dipulihkan.`}
              className="evaluation-action-form"
            >
              <input type="hidden" name="id" value={rule.id} />
              <button type="submit" className="btn btn--quiet btn--sm">
                Hapus aturan
              </button>
            </ConfirmFormAction>
          </details>
        ))}
      </section>

      <section className="panel" aria-label="Tambah aturan pengingat">
        <h2>Tambah aturan</h2>
        <form action={saveReadinessRule} className="rubric-add-form">
          <label>
            Kode
            <input
              name="code"
              placeholder="contoh: rapor_belum_final"
              required
            />
          </label>
          <label>
            Judul
            <input name="title" required />
          </label>
          <label>
            Pesan
            <textarea name="message" rows={3} required />
          </label>
          <label>
            Label tombol aksi
            <input name="actionLabel" />
          </label>
          <label>
            Tautan
            <input name="href" />
          </label>
          <label>
            Peran (pisah koma)
            <input
              name="roles"
              defaultValue="admin_system, instruktur"
              required
            />
          </label>
          <label>
            Halaman (pisah koma)
            <input name="surfaces" defaultValue="dashboard" required />
          </label>
          <label>
            Prioritas
            <input name="priority" type="number" defaultValue={100} />
          </label>
          <label>
            <input name="enabled" type="checkbox" defaultChecked /> Aktif
          </label>
          <button type="submit" className="btn btn--primary">
            Tambah aturan
          </button>
        </form>
      </section>
    </div>
  );
}
