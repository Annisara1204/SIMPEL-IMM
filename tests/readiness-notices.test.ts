import assert from "node:assert/strict";
import test from "node:test";
import {
  buildReadinessNotices,
  type ReadinessRule,
} from "../lib/readiness-notices.ts";

const UUID = "48880b89-de78-4e72-a82b-e2bb89f74fbd";
const UUID2 = "296f07af-26e5-4164-96c0-1a7848cb8fc7";

const rule = (overrides: Partial<ReadinessRule> = {}): ReadinessRule => ({
  id: "r1",
  code: "coverage_below_minimum",
  title: "Cakupan belum cukup",
  message: "Lengkapi indikator yang belum dinilai.",
  action_label: "Periksa penilaian",
  action_href_template: `/dashboard/evaluasi?eventId={eventId}&participantId={participantId}`,
  roles: ["admin_system", "instruktur"],
  surfaces: ["evaluasi", "dashboard"],
  priority: 20,
  enabled: true,
  ...overrides,
});

test("hanya aturan aktif, sesuai peran, halaman, dan flag yang tampil", () => {
  const rules = [
    rule(),
    rule({ id: "r2", code: "disabled_rule", enabled: false }),
    rule({ id: "r3", code: "wrong_role", roles: ["observer"] }),
    rule({ id: "r4", code: "wrong_page", surfaces: ["laporan"] }),
    rule({ id: "r5", code: "untriggered" }),
  ];
  const notices = buildReadinessNotices({
    rules,
    flags: {
      coverage_below_minimum: true,
      disabled_rule: true,
      wrong_role: true,
      wrong_page: true,
    },
    role: "admin_system",
    surface: "evaluasi",
    params: { eventId: UUID, participantId: UUID2 },
  });
  assert.deepEqual(
    notices.map((item) => item.code),
    ["coverage_below_minimum"],
  );
});

test("placeholder UUID diganti menjadi tautan", () => {
  const notices = buildReadinessNotices({
    rules: [rule()],
    flags: { coverage_below_minimum: true },
    role: "instruktur",
    surface: "evaluasi",
    params: { eventId: UUID, participantId: UUID2 },
  });
  assert.equal(
    notices[0].href,
    `/dashboard/evaluasi?eventId=${UUID}&participantId=${UUID2}`,
  );
});

test("placeholder tanpa UUID valid menghasilkan tautan kosong", () => {
  const notices = buildReadinessNotices({
    rules: [rule({ id: "r2", code: "bad_params" })],
    flags: { bad_params: true },
    role: "admin_system",
    surface: "evaluasi",
    params: { eventId: "bukan-uuid", participantId: UUID2 },
  });
  assert.equal(notices[0].href, "");
});

test("prioritas mengurutkan dan jumlah dibatasi", () => {
  const rules = [
    rule({ id: "a", code: "a", priority: 30 }),
    rule({ id: "b", code: "b", priority: 10 }),
    rule({ id: "c", code: "c", priority: 20 }),
    rule({ id: "d", code: "d", priority: 5 }),
  ];
  const notices = buildReadinessNotices({
    rules,
    flags: { a: true, b: true, c: true, d: true },
    role: "admin_system",
    surface: "evaluasi",
    limit: 3,
  });
  assert.deepEqual(
    notices.map((item) => item.code),
    ["d", "b", "c"],
  );
});
