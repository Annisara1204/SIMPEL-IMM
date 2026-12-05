import assert from "node:assert/strict";
import test from "node:test";
import { statusBadgeClass } from "../lib/badge-class.ts";

test("status rappor dipetakan ke modifier baru", () => {
  assert.equal(statusBadgeClass("published"), "badge badge--published");
  assert.equal(statusBadgeClass("Final"), "badge badge--finalized");
  assert.equal(statusBadgeClass("provisional"), "badge badge--provisional");
});

test("status kegiatan dan jatuh-back memakai modifier tersedia", () => {
  assert.equal(statusBadgeClass("active"), "badge badge--neutral");
  assert.equal(statusBadgeClass("live"), "badge badge--neutral");
  assert.equal(statusBadgeClass("unknown"), "badge badge--neutral");
});

test("finalized dibedakan menurut domain", () => {
  assert.equal(statusBadgeClass("finalized"), "badge badge--finalized");
  assert.equal(
    statusBadgeClass("finalized", "submission"),
    "badge badge--success",
  );
});

test("status draf bukti dipetakan ke badge yang tersedia", () => {
  assert.equal(statusBadgeClass("draft"), "badge badge--neutral");
  assert.equal(statusBadgeClass("approved"), "badge badge--success");
  assert.equal(statusBadgeClass("rejected"), "badge badge--warning");
});
