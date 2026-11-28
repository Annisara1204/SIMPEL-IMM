"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { runAction } from "@/lib/action-error";
import { createClient } from "@/lib/supabase/server";
import { sessionLoginUrl } from "@/lib/session-login";
import { uuidPattern } from "@/lib/validation";

const PAGE = "/dashboard/pengaturan-pengingat";
const ROLES = [
  "admin_system",
  "observer",
  "instruktur",
  "bidang_kader",
  "komisariat",
  "peserta",
];
const SURFACES = ["dashboard", "evaluasi", "laporan", "peringkat"];
const CODE_PATTERN = /^[a-z][a-z0-9_]{2,60}$/;

async function requireAdmin() {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (!userId) redirect(await sessionLoginUrl());
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .maybeSingle();
  if (profile?.role !== "admin_system")
    throw new Error("Hanya Admin Sistem yang dapat mengatur pengingat.");
  return { supabase, userId };
}

function parseList(value: string, allowed: string[]): string[] {
  return [
    ...new Set(
      value
        .split(",")
        .map((item) => item.trim())
        .filter((item) => allowed.includes(item)),
    ),
  ];
}

export async function saveReadinessRule(formData: FormData) {
  return runAction(
    PAGE,
    formData,
    async () => {
      const { supabase, userId } = await requireAdmin();
      const id = String(formData.get("id") ?? "").trim();
      const code = String(formData.get("code") ?? "")
        .trim()
        .toLowerCase();
      const title = String(formData.get("title") ?? "").trim();
      const message = String(formData.get("message") ?? "").trim();
      if (!CODE_PATTERN.test(code)) throw new Error("Kode aturan tidak valid.");
      if (title.length < 2 || title.length > 120)
        throw new Error("Judul harus 2–120 karakter.");
      if (message.length < 5 || message.length > 500)
        throw new Error("Pesan harus 5–500 karakter.");
      const roles = parseList(String(formData.get("roles") ?? ""), ROLES);
      const surfaces = parseList(
        String(formData.get("surfaces") ?? ""),
        SURFACES,
      );
      if (!roles.length || !surfaces.length)
        throw new Error("Peran dan halaman wajib diisi.");
      const payload = {
        code,
        title,
        message,
        action_label: String(formData.get("actionLabel") ?? "")
          .trim()
          .slice(0, 60),
        action_href_template: String(formData.get("href") ?? "")
          .trim()
          .slice(0, 300),
        roles,
        surfaces,
        priority: Math.max(
          0,
          Math.min(999, Number(formData.get("priority")) || 100),
        ),
        enabled: formData.get("enabled") === "on",
        updated_by: userId,
      };
      const query =
        id && uuidPattern.test(id)
          ? supabase.from("readiness_notice_rules").update(payload).eq("id", id)
          : supabase
              .from("readiness_notice_rules")
              .insert({ ...payload, created_by: userId });
      const { error } = await query;
      if (error) throw new Error("Aturan pengingat gagal disimpan.");
      revalidatePath(PAGE);
    },
    ["id", "code"],
  );
}

export async function deleteReadinessRule(formData: FormData) {
  return runAction(
    PAGE,
    formData,
    async () => {
      const { supabase } = await requireAdmin();
      const id = String(formData.get("id") ?? "");
      if (!uuidPattern.test(id)) throw new Error("Aturan tidak valid.");
      const { error } = await supabase
        .from("readiness_notice_rules")
        .delete()
        .eq("id", id);
      if (error) throw new Error("Aturan gagal dihapus.");
      revalidatePath(PAGE);
    },
    ["id"],
  );
}
