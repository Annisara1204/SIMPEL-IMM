import { uuidPattern } from "./validation.ts";

export type ReadinessRule = {
  id: string;
  code: string;
  title: string;
  message: string;
  action_label: string;
  action_href_template: string;
  roles: string[];
  surfaces: string[];
  priority: number;
  enabled: boolean;
};

export type ReadinessNotice = {
  id: string;
  code: string;
  title: string;
  message: string;
  actionLabel: string;
  href: string;
};

export type NoticeParams = {
  eventId?: string | null;
  participantId?: string | null;
  versionId?: string | null;
  materialId?: string | null;
};

function fillTemplate(template: string, params: NoticeParams): string {
  const values: Record<string, string | null | undefined> = {
    eventId: params.eventId,
    participantId: params.participantId,
    versionId: params.versionId,
    materialId: params.materialId,
  };
  let result = template;
  for (const [key, value] of Object.entries(values)) {
    const token = `{${key}}`;
    if (!result.includes(token)) continue;
    if (!value || !uuidPattern.test(value)) return "";
    result = result.replaceAll(token, value);
  }
  return /^\/[A-Za-z0-9_?=&\/-]*$/.test(result) ? result : "";
}

/**
 * Pengingat hanya muncul untuk aturan aktif yang cocok dengan peran, halaman,
 * dan flag yang benar. Tautan dibangun dari placeholder UUID tervalidasi.
 */
export function buildReadinessNotices({
  rules,
  flags,
  role,
  surface,
  params = {},
  limit = 10,
}: {
  rules: ReadinessRule[];
  flags: Record<string, boolean>;
  role: string;
  surface: string;
  params?: NoticeParams;
  limit?: number;
}): ReadinessNotice[] {
  return rules
    .filter((rule) => rule.enabled)
    .filter((rule) => rule.roles.includes(role))
    .filter((rule) => rule.surfaces.includes(surface))
    .filter((rule) => flags[rule.code] === true)
    .sort((a, b) => a.priority - b.priority || a.code.localeCompare(b.code))
    .slice(0, limit)
    .map((rule) => ({
      id: rule.id,
      code: rule.code,
      title: rule.title,
      message: rule.message,
      actionLabel: rule.action_label,
      href: fillTemplate(rule.action_href_template, params),
    }));
}
