import { sessionLoginUrl } from "@/lib/session-login";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  assignUserCommissariat,
  createTemporaryInstructor,
  updateAccountRequest,
  updateUserRole,
} from "./actions";
import { DataUnavailable } from "@/components/data-unavailable";
import { ConfirmFormAction } from "@/components/confirm-form-action";

const roles = [
  ["admin_system", "Admin Sistem"],
  ["bidang_kader", "Bidang Kader"],
  ["observer", "Observer"],
  ["instruktur", "Instruktur"],
  ["komisariat", "Komisariat"],
  ["peserta", "Peserta"],
] as const;

export default async function UsersPage({
  searchParams,
}: {
  searchParams: Promise<{ akun?: string }>;
}) {
  const query = await searchParams;
  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  )
    return (
      <div className="state-page">
        <h1>Supabase belum dikonfigurasi</h1>
        <p>Aplikasi belum siap digunakan. Hubungi Admin sistem.</p>
        <Link prefetch={false} href="/login">
          Kembali ke login
        </Link>
      </div>
    );
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;
  if (!userId) redirect(await sessionLoginUrl());
  const { data: actor } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .maybeSingle();
  if (actor?.role !== "admin_system") redirect("/dashboard");

  const [
    { data: users, error },
    { data: commissariats },
    { data: accountRequests },
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select(
        "id, display_name, role, account_type, username, commissariat_id, created_at",
      )
      .order("created_at", { ascending: true }),
    supabase
      .from("commissariats")
      .select("id, name")
      .eq("is_active", true)
      .order("name"),
    supabase
      .from("account_requests")
      .select("id, email, display_name, status, created_at")
      .order("created_at", { ascending: true }),
  ]);

  return (
    <div className="users-page">
      <div className="users-heading">
        <div>
          <p className="login-eyebrow">PENGELOLAAN AKUN</p>
          <h1>Pengguna</h1>
          <p>
            Kelola akun, tetapkan role, lalu tugaskan subrole Instruktur per
            kegiatan.
          </p>
        </div>
        <span className="tag">ADMIN</span>
      </div>
      <div className="notice">
        <strong>Akun permanen dan sementara</strong>
        <p>
          Instruktur tetap mengajukan akun lewat halaman daftar; Admin yang
          membuat akunnya. Instruktur perbantuan dibuat dari formulir ini. Akun
          baru belum mendapat akses dashboard sampai role ditetapkan.
        </p>
      </div>
      {query.akun === "setup" && (
        <p className="notice notice--danger">
          Pembuatan akun sementara perlu SUPABASE_SERVICE_ROLE_KEY di
          konfigurasi server.
        </p>
      )}
      {query.akun === "failed" && (
        <p className="notice notice--danger">
          Akun gagal dibuat. Periksa username, kata sandi, dan koneksi Supabase.
        </p>
      )}
      {query.akun === "invalid" && (
        <p className="notice notice--danger">
          Periksa nama, username (3–32 karakter), dan kata sandi minimal 10
          karakter.
        </p>
      )}
      <form action={createTemporaryInstructor} className="commission-add-form">
        <label>
          Nama tampilan
          <input
            name="displayName"
            minLength={2}
            maxLength={100}
            required
            placeholder="Nama instruktur"
          />
        </label>
        <label>
          Username
          <input
            name="username"
            minLength={3}
            maxLength={32}
            pattern="[A-Za-z0-9][A-Za-z0-9._-]{2,31}"
            required
            placeholder="contoh: instruktur01"
            autoComplete="off"
          />
        </label>
        <label>
          Kata sandi sementara
          <input
            name="password"
            type="password"
            minLength={10}
            required
            autoComplete="new-password"
            placeholder="Minimal 10 karakter"
          />
        </label>
        <button type="submit" className="btn btn--primary">
          Buat akun perbantuan
        </button>
      </form>
      {error ? (
        <DataUnavailable />
      ) : !users?.length ? (
        <p className="notice notice--empty">Belum ada profil pengguna.</p>
      ) : (
        <div
          className="table-wrap"
          role="region"
          aria-label="Tabel daftar pengguna"
          tabIndex={0}
        >
          <table className="table">
            <thead>
              <tr>
                <th scope="col">Jenis akun</th>
                <th scope="col">Nama / username</th>
                <th scope="col">ID akun</th>
                <th scope="col">Role</th>
                <th scope="col">Tautan Komisariat</th>
                <th scope="col">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id}>
                  <td>
                    {user.account_type === "temporary"
                      ? "Sementara · perbantuan"
                      : "Permanen · tetap"}
                  </td>
                  <td>
                    {user.display_name || "Belum diisi"}
                    {user.username && (
                      <small className="you-label">@{user.username}</small>
                    )}
                    {user.id === userId && (
                      <small className="you-label">Akun Anda</small>
                    )}
                  </td>
                  <td>
                    <code>{user.id}</code>
                  </td>
                  <td>
                    {user.role
                      ? (roles.find(([value]) => value === user.role)?.[1] ??
                        user.role)
                      : "Belum diberi role"}
                  </td>
                  <td>
                    {user.role === "komisariat" ? (
                      user.commissariat_id ? (
                        <form
                          action={assignUserCommissariat}
                          className="role-edit-form"
                        >
                          <input type="hidden" name="userId" value={user.id} />
                          <select
                            name="commissariatId"
                            defaultValue={user.commissariat_id}
                            required
                            aria-label={`Komisariat untuk ${user.display_name || user.id}`}
                          >
                            {commissariats?.map((item) => (
                              <option key={item.id} value={item.id}>
                                {item.name}
                              </option>
                            ))}
                          </select>
                          <button type="submit" className="btn btn--primary">
                            Tautkan
                          </button>
                        </form>
                      ) : (
                        <form
                          action={assignUserCommissariat}
                          className="role-edit-form"
                        >
                          <input type="hidden" name="userId" value={user.id} />
                          <select
                            name="commissariatId"
                            defaultValue=""
                            required
                            aria-label={`Pilih Komisariat untuk ${user.display_name || user.id}`}
                          >
                            <option value="" disabled>
                              Pilih Komisariat
                            </option>
                            {commissariats?.map((item) => (
                              <option key={item.id} value={item.id}>
                                {item.name}
                              </option>
                            ))}
                          </select>
                          <button type="submit" className="btn btn--primary">
                            Tautkan
                          </button>
                        </form>
                      )
                    ) : (
                      <span className="self-role-note">—</span>
                    )}
                  </td>
                  <td>
                    {user.id === userId ? (
                      <span className="self-role-note">
                        Role akun aktif dikunci
                      </span>
                    ) : (
                      <form action={updateUserRole} className="role-edit-form">
                        <input type="hidden" name="userId" value={user.id} />
                        <select
                          name="role"
                          defaultValue={user.role ?? "none"}
                          aria-label={`Role untuk ${user.display_name || user.id}`}
                        >
                          <option value="none">Tanpa akses</option>
                          {roles.map(([value, label]) => (
                            <option value={value} key={value}>
                              {label}
                            </option>
                          ))}
                        </select>
                        <button type="submit" className="btn btn--primary">
                          Simpan role
                        </button>
                      </form>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <section className="panel event-manage-card">
        <h2>Permintaan akun Instruktur</h2>
        <p>
          Permintaan dari halaman daftar. Buat akun permanen setelah permintaan
          disetujui, lalu tetapkan perannya di tabel pengguna.
        </p>
        {accountRequests?.length ? (
          <div
            className="table-wrap"
            role="region"
            aria-label="Tabel permintaan akun Instruktur"
            tabIndex={0}
          >
            <table className="table">
              <thead>
                <tr>
                  <th scope="col">Nama</th>
                  <th scope="col">Email</th>
                  <th scope="col">Status</th>
                  <th scope="col">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {accountRequests.map((request) => (
                  <tr key={request.id}>
                    <td>{request.display_name}</td>
                    <td>{request.email}</td>
                    <td>{request.status}</td>
                    <td>
                      <ConfirmFormAction
                        action={updateAccountRequest}
                        className="role-edit-form"
                        message="Simpan status permintaan akun ini sesuai pilihan di daftar status?"
                      >
                        <input
                          type="hidden"
                          name="requestId"
                          value={request.id}
                        />
                        <select
                          name="status"
                          defaultValue={request.status}
                          aria-label={`Status permintaan ${request.display_name}`}
                        >
                          <option value="approved">Setujui</option>
                          <option value="rejected">Tolak</option>
                          <option value="done">Selesai dibuat</option>
                        </select>
                        <button type="submit" className="btn btn--primary">
                          Simpan
                        </button>
                      </ConfirmFormAction>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="assessment-assignment-empty">
            Belum ada permintaan akun.
          </p>
        )}
      </section>
    </div>
  );
}
