"use client";

import { useState, type ButtonHTMLAttributes, type MouseEvent } from "react";
import Link from "next/link";

type Props = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "disabled" | "formAction"
> & {
  formAction?: (formData: FormData) => void | Promise<void>;
  blocked?: boolean;
  reason?: string;
  href?: string;
  confirmMessage?: string;
};

/** Tombol yang tetap bisa difokus dan menjelaskan alasan saat belum tersedia. */
export function BlockedActionButton({
  blocked = false,
  reason = "Aksi ini belum tersedia.",
  href,
  confirmMessage,
  onClick,
  formAction,
  children,
  ...rest
}: Props) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        {...rest}
        formAction={formAction}
        aria-disabled={blocked ? true : undefined}
        onClick={(event: MouseEvent<HTMLButtonElement>) => {
          if (blocked) {
            event.preventDefault();
            event.stopPropagation();
            setOpen(true);
            return;
          }
          if (confirmMessage && !window.confirm(confirmMessage)) {
            event.preventDefault();
            event.stopPropagation();
            return;
          }
          onClick?.(event);
        }}
      >
        {children}
      </button>
      {blocked && open && (
        <div className="notice notice--info" role="status">
          <span>{reason}</span>
          {href && (
            <Link href={href} className="btn btn--quiet btn--sm">
              Lihat yang perlu diisi
            </Link>
          )}
          <button
            type="button"
            className="btn btn--quiet btn--sm"
            onClick={() => setOpen(false)}
          >
            Tutup
          </button>
        </div>
      )}
    </>
  );
}
