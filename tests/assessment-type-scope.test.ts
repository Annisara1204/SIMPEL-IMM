import assert from "node:assert/strict";
import test from "node:test";
import { assessmentTypeAppliesToMaterial } from "../lib/assessment-type-scope.ts";

test("jenis global berlaku di semua materi pelatihan", () => {
  assert.equal(
    assessmentTypeAppliesToMaterial(
      { material_id: null },
      "training",
      "materi-a",
    ),
    true,
  );
  assert.equal(
    assessmentTypeAppliesToMaterial({}, "training", "materi-b"),
    true,
  );
});

test("jenis khusus materi hanya berlaku di materinya", () => {
  assert.equal(
    assessmentTypeAppliesToMaterial(
      { material_id: "materi-a" },
      "training",
      "materi-a",
    ),
    true,
  );
  assert.equal(
    assessmentTypeAppliesToMaterial(
      { material_id: "materi-a" },
      "training",
      "materi-b",
    ),
    false,
  );
  assert.equal(
    assessmentTypeAppliesToMaterial(
      { material_id: "materi-a" },
      "training",
      null,
    ),
    false,
  );
});

test("jenis tanpa materi berlaku pada tahap tanpa materi", () => {
  assert.equal(
    assessmentTypeAppliesToMaterial({ material_id: null }, "screening", null),
    true,
  );
  assert.equal(
    assessmentTypeAppliesToMaterial({ material_id: null }, "follow_up", null),
    true,
  );
});
