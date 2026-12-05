"use client";

import { useMemo, useSyncExternalStore } from "react";
import Link from "next/link";
import type { ReadinessNotice } from "@/lib/readiness-notices";

type Props = {
  notices: ReadinessNotice[];
  /** Kunci sesi, misalnya `evaluasi:<eventId>`. */
  scopeKey: string;
};

const CHANGE_EVENT = "imm:readiness-change";

function subscribe(callback: () => void) {
  window.addEventListener(CHANGE_EVENT, callback);
  return () => window.removeEventListener(CHANGE_EVENT, callback);
}

function readSession(key: string): string {
  try {
    return window.sessionStorage.getItem(key) ?? "";
  } catch {
    return "";
  }
}

export function ReadinessNotices({ notices, scopeKey }: Props) {
  const sessionKey = `readiness:${scopeKey}`;
  const stored = useSyncExternalStore(
    subscribe,
    () => readSession(sessionKey),
    () => "",
  );
  const hidden = useMemo(() => {
    if (!stored) return [];
    try {
      const parsed: unknown = JSON.parse(stored);
      return Array.isArray(parsed)
        ? parsed.filter((item): item is string => typeof item === "string")
        : [];
    } catch {
      return [];
    }
  }, [stored]);

  function dismiss(id: string) {
    const next = [...hidden, id];
    try {
      window.sessionStorage.setItem(sessionKey, JSON.stringify(next));
    } catch {
      // Penyimpanan sesi tidak tersedia; pengingat tetap hilang di halaman ini.
    }
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }

  const visible = notices.filter((notice) => !hidden.includes(notice.id));
  if (!visible.length) return null;

  return (
    <section
      className="panel readiness-panel"
      aria-label="Pengingat kesiapan data"
    >
      <h2>Yang perlu ditindaklanjuti</h2>
      <p className="data-caption">
        Data belum muncul karena ada langkah yang belum selesai. Pengingat ini
        tidak menghalangi pekerjaan lain.
      </p>
      {visible.map((notice) => (
        <div className="readiness-notice" role="status" key={notice.id}>
          <div>
            <strong>{notice.title}</strong>
            <p>{notice.message}</p>
          </div>
          <div className="readiness-actions">
            {notice.href && notice.actionLabel && (
              <Link href={notice.href} className="btn btn--quiet btn--sm">
                {notice.actionLabel}
              </Link>
            )}
            <button
              type="button"
              className="btn btn--quiet btn--sm"
              onClick={() => dismiss(notice.id)}
              aria-label={`Tutup pengingat ${notice.title}`}
            >
              Tutup
            </button>
          </div>
        </div>
      ))}
    </section>
  );
}
