import { createClient } from "./supabase/server";
import { asRows } from "./relations";
import {
  buildReadinessNotices,
  type NoticeParams,
  type ReadinessNotice,
  type ReadinessRule,
} from "./readiness-notices";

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

/** Satu jalur baca aturan pengingat untuk semua halaman. */
export async function getReadinessNotices({
  role,
  surface,
  flags,
  params,
}: {
  role: string;
  surface: string;
  flags: Record<string, boolean>;
  params?: NoticeParams;
}): Promise<ReadinessNotice[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("readiness_notice_rules")
    .select(
      "id,code,title,message,action_label,action_href_template,roles,surfaces,priority,enabled",
    );
  const rules = asRows<ReadinessRule>(data, isRule);
  return buildReadinessNotices({ rules, flags, role, surface, params });
}
