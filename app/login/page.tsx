"use client";

import { FormEvent, Suspense, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { SessionExpiredNotice } from "@/components/session-expired-notice";
import { SESSION_COOKIE } from "@/lib/session-login-path";

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    const form = new FormData(event.currentTarget);
    try {
      const supabase = createClient();
      const identity = String(form.get("email") ?? "").trim();
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: identity.includes("@")
          ? identity
          : `${identity.toLowerCase()}@login.imm-observer.invalid`,
        password: String(form.get("password") ?? ""),
      });
      if (signInError) throw signInError;
      document.cookie = `${SESSION_COOKIE}=1; path=/; max-age=${60 * 60 * 24 * 30}; samesite=lax`;
      router.replace("/dashboard");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error && err.message.includes("belum dikonfigurasi")
          ? "Aplikasi belum siap. Silakan coba lagi nanti atau hubungi Admin sistem."
          : "Email atau kata sandi tidak cocok, atau akun belum aktif.",
      );
    } finally {
      setLoading(false);
    }
  }
  return (
    <main id="main-content" tabIndex={-1} className="login-page">
      <a className="skip-link" href="#main-content">
        Lewati ke konten
      </a>
      <Link prefetch={false} href="/" className="login-back">
        ← Kembali ke informasi publik
      </Link>
      <section className="login-card">
        <div className="login-mark">
          i<span>•</span>
        </div>
        <p className="login-eyebrow">IMM OBSERVER · KOTA BANDUNG</p>
        <h1>Masuk ke akun</h1>
        <p className="login-description">
          Gunakan email dan kata sandi akun yang diberikan Admin.
        </p>
        <Suspense fallback={null}>
          <SessionExpiredNotice />
        </Suspense>
        <form onSubmit={submit} className="login-form">
          <label>
            Email atau username
            <input
              name="email"
              autoComplete="username"
              required
              placeholder="nama@email.com atau username"
            />
          </label>
          <div className="password-group">
            <label htmlFor="login-password">Kata sandi</label>
            <span className="password-field">
              <input
                id="login-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                placeholder="Kata sandi"
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword((value) => !value)}
                aria-pressed={showPassword}
                aria-label={
                  showPassword
                    ? "Sembunyikan kata sandi"
                    : "Tampilkan kata sandi"
                }
              >
                {showPassword ? "Sembunyikan" : "Tampilkan"}
              </button>
            </span>
          </div>
          {error && (
            <p className="login-error" role="alert">
              {error}
            </p>
          )}
          <button className="btn btn--primary" disabled={loading}>
            {loading ? "Memeriksa…" : "Masuk"}
          </button>
        </form>
        <p className="login-footnote">
          Instruktur dapat{" "}
          <Link prefetch={false} href="/daftar">
            mengajukan akun permanen
          </Link>
          . Instruktur perbantuan memakai username yang diberikan Superadmin.
        </p>
      </section>
    </main>
  );
}
