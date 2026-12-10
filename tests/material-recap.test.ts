import assert from "node:assert/strict";
import test from "node:test";
import { buildMaterialRecap } from "../lib/material-recap.ts";
import {
  MATERIAL_NAME_FALLBACK,
  cleanMaterialLabel,
  resolveMaterialLabel,
} from "../lib/material-label.ts";
import type { AssessmentSummaryRow } from "../lib/supabase-rows.ts";

const AIK = "11111111-1111-4111-8111-111111111111";
const PERIBADAHAN = "22222222-2222-4222-8222-222222222222";

function row(input: {
  versionId: string;
  aspectId: string;
  aspectName: string;
  aspectWeight: number;
  indicatorId: string;
  average: number | null;
  pending?: number;
}): AssessmentSummaryRow {
  return {
    participant_id: "33333333-3333-4333-8333-333333333333",
    indicator_id: input.indicatorId,
    assessment_scope: "session",
    assessment_scope_key: `session:${input.versionId}`,
    source_rubric_version_ids: null,
    average_score: input.average,
    valid_rating_count: input.average === null ? 0 : 1,
    minimum_score: input.average,
    maximum_score: input.average,
    score_range: 0,
    not_observed_count: 0,
    pending_count: input.pending ?? 0,
    review_status: "normal",
    aspect_id: input.aspectId,
    aspect_name: input.aspectName,
    aspect_weight: input.aspectWeight,
    indicator_weight: 100,
  };
}

const versions = [
  { id: AIK, name: "AIK", version: 1 },
  { id: PERIBADAHAN, name: "Peribadahan", version: 1 },
];

test("materi final memakai angka snapshot, materi lain memakai agregat sementara", () => {
  const recap = buildMaterialRecap({
    versions,
    minimumCoverage: 80,
    finalSnapshots: [
      {
        rubric_version_ids: [AIK],
        snapshot_data: {
          schemaVersion: 1,
          aspects: [
            { aspectName: "Disiplin & tanggung jawab", scoreOutOf100: 70 },
          ],
          indicators: [],
          overall: { score: 62 },
          collective: {},
        },
      },
    ],
    summaryRows: [
      row({
        versionId: AIK,
        aspectId: "a1",
        aspectName: "Disiplin & tanggung jawab",
        aspectWeight: 100,
        indicatorId: "i1",
        average: 5,
      }),
      row({
        versionId: PERIBADAHAN,
        aspectId: "b1",
        aspectName: "Nilai Hafalan",
        aspectWeight: 50,
        indicatorId: "i2",
        average: 3,
      }),
      row({
        versionId: PERIBADAHAN,
        aspectId: "b2",
        aspectName: "Nilai Keibadahan",
        aspectWeight: 50,
        indicatorId: "i3",
        average: 4,
      }),
    ],
  });
  assert.equal(recap.length, 2);
  assert.equal(recap[0].status, "final");
  assert.equal(recap[0].score, 62);
  assert.equal(recap[0].aspects[0].name, "Disiplin & tanggung jawab");
  assert.equal(recap[1].status, "provisional");
  assert.equal(recap[1].score, 70);
  assert.deepEqual(
    recap[1].aspects.map((aspect) => aspect.name),
    ["Nilai Hafalan", "Nilai Keibadahan"],
  );
  assert.deepEqual(
    recap[1].aspects.map((aspect) => aspect.score),
    [60, 80],
  );
});

test("materi dengan cakupan belum lengkap tetap tampil sebagai sementara", () => {
  const recap = buildMaterialRecap({
    versions: [versions[1]],
    minimumCoverage: 80,
    finalSnapshots: [],
    summaryRows: [
      row({
        versionId: PERIBADAHAN,
        aspectId: "b1",
        aspectName: "Nilai Hafalan",
        aspectWeight: 50,
        indicatorId: "i2",
        average: 3,
      }),
      row({
        versionId: PERIBADAHAN,
        aspectId: "b2",
        aspectName: "Nilai Keibadahan",
        aspectWeight: 50,
        indicatorId: "i3",
        average: null,
        pending: 1,
      }),
    ],
  });
  assert.equal(recap.length, 1);
  assert.equal(recap[0].status, "provisional");
  assert.equal(recap[0].score, null);
  assert.ok(recap[0].label.includes("Peribadahan"));
});

test("label rekap adalah nama materi per kegiatan, bukan awalan versi", () => {
  const recap = buildMaterialRecap({
    versions: [
      { id: AIK, name: "Al-Islam Kemuhammadiyahan", version: 2 },
      { id: PERIBADAHAN, name: " ", version: 1 },
    ],
    minimumCoverage: 80,
    finalSnapshots: [],
    summaryRows: [],
  });
  assert.deepEqual(
    recap.map((item) => item.label),
    ["Al-Islam Kemuhammadiyahan", MATERIAL_NAME_FALLBACK],
  );
  assert.ok(recap.every((item) => !item.label.startsWith("Pelatihan v")));
});

test("cleanMaterialLabel membuang awalan versi dan label posisional/kode", () => {
  assert.equal(cleanMaterialLabel("Pelatihan v1 · AIK"), "AIK");
  assert.equal(cleanMaterialLabel("Pelatihan v2 · IMM"), "IMM");
  assert.equal(cleanMaterialLabel("Materi 1 - AIK"), "AIK");
  assert.equal(cleanMaterialLabel("M1 = AIK"), "AIK");
  assert.equal(cleanMaterialLabel("Materi 1"), "");
  assert.equal(cleanMaterialLabel("M1"), "");
  assert.equal(cleanMaterialLabel(`session:${AIK}`), "");
  assert.equal(cleanMaterialLabel("cross_session"), "");
  assert.equal(cleanMaterialLabel(AIK), "");
  assert.equal(cleanMaterialLabel(null), "");
  assert.equal(
    cleanMaterialLabel("Kepemimpinan dan Manajemen Organisasi"),
    "Kepemimpinan dan Manajemen Organisasi",
  );
});

test("resolveMaterialLabel: nama saat ini menang atas label beku lama", () => {
  assert.equal(
    resolveMaterialLabel({
      versionId: AIK,
      label: "Pelatihan v1 · Nama Beku Lama",
      nameByVersionId: { [AIK]: "Al-Islam Kemuhammadiyahan" },
    }),
    "Al-Islam Kemuhammadiyahan",
  );
  assert.equal(
    resolveMaterialLabel({
      versionId: AIK,
      label: "Pelatihan v1 · AIK Beku",
      nameByVersionId: {},
    }),
    "AIK Beku",
  );
  assert.equal(
    resolveMaterialLabel({
      versionId: AIK,
      label: `session:${AIK}`,
      nameByVersionId: { [AIK]: `session:${AIK}` },
    }),
    MATERIAL_NAME_FALLBACK,
  );
});

test("snapshot gabungan tidak mengulang skor gabungan untuk setiap materi", () => {
  const recap = buildMaterialRecap({
    versions,
    minimumCoverage: 80,
    finalSnapshots: [
      {
        rubric_version_ids: [AIK, PERIBADAHAN],
        snapshot_data: {
          schemaVersion: 1,
          aggregationMode: "material_average",
          materialScores: [
            {
              versionId: AIK,
              label: "Pelatihan v1 · AIK",
              score: 65,
              status: "provisional",
              ready: true,
              aspects: [{ name: "Disiplin & tanggung jawab", score: 80 }],
            },
            {
              versionId: PERIBADAHAN,
              label: "Pelatihan v1 · Peribadahan",
              score: 80,
              status: "provisional",
              ready: true,
              aspects: [{ name: "Nilai Hafalan", score: 80 }],
            },
          ],
          aspects: [
            { aspectName: "Disiplin & tanggung jawab", scoreOutOf100: 71.5 },
          ],
          indicators: [],
          overall: { score: 71.5 },
          collective: {},
        },
      },
    ],
    summaryRows: [],
  });
  assert.deepEqual(
    recap.map((item) => item.score),
    [65, 80],
  );
  assert.ok(recap.every((item) => item.status === "final" && item.ready));
  assert.equal(recap[0].aspects[0].score, 80);
});

test("snapshot gabungan tanpa entri materi jatuh ke agregat sementara", () => {
  const recap = buildMaterialRecap({
    versions: [versions[0]],
    minimumCoverage: 80,
    finalSnapshots: [
      {
        rubric_version_ids: [AIK, PERIBADAHAN],
        snapshot_data: {
          schemaVersion: 1,
          aggregationMode: "material_average",
          materialScores: [],
          aspects: [],
          indicators: [],
          overall: { score: 71.5 },
          collective: {},
        },
      },
    ],
    summaryRows: [
      row({
        versionId: AIK,
        aspectId: "a1",
        aspectName: "Disiplin & tanggung jawab",
        aspectWeight: 100,
        indicatorId: "i1",
        average: 4,
      }),
    ],
  });
  assert.equal(recap[0].status, "provisional");
  assert.equal(recap[0].score, 80);
});

test("snapshot Peribadahan memakai aspek sendiri tanpa digabung ke aspek umum", () => {
  const recap = buildMaterialRecap({
    versions: [versions[1]],
    minimumCoverage: 80,
    finalSnapshots: [
      {
        rubric_version_ids: [PERIBADAHAN],
        snapshot_data: {
          schemaVersion: 1,
          aspects: [
            { aspectName: "Nilai Hafalan", scoreOutOf100: 80 },
            { aspectName: "Nilai Keibadahan", scoreOutOf100: 60 },
          ],
          indicators: [],
          overall: { score: 70 },
          collective: {},
        },
      },
    ],
    summaryRows: [],
  });
  assert.equal(recap[0].status, "final");
  assert.equal(recap[0].score, 70);
  assert.deepEqual(
    recap[0].aspects.map((aspect) => aspect.name),
    ["Nilai Hafalan", "Nilai Keibadahan"],
  );
});
