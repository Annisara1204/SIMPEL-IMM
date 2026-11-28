"use client";

import type { ButtonHTMLAttributes, MouseEvent, ReactNode } from "react";

type Props = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "formAction"> & {
  message: string;
  children: ReactNode;
  formAction?: (formData: FormData) => void | Promise<void>;
};

/** Tombol submit yang meminta konfirmasi sebelum aksi berjalan. */
export function ConfirmSubmitButton({
  message,
  children,
  onClick,
  ...rest
}: Props) {
  return (
    <button
      {...rest}
      onClick={(event: MouseEvent<HTMLButtonElement>) => {
        if (!window.confirm(message)) {
          event.preventDefault();
          event.stopPropagation();
          return;
        }
        onClick?.(event);
      }}
    >
      {children}
    </button>
  );
}
