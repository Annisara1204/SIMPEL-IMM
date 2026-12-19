"use server";
import { uuidPattern } from "@/lib/validation";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { asRows, firstRelated, type Relation } from "@/lib/relations";
import {
  evenWeight,
  roundWeight,
  validateRubricForActivation,
} from "@/lib/rubric-weights";
import { nextVersionsByMaterial } from "@/lib/rubric-copy";
import { assessmentTypeAppliesToMaterial } from "@/lib/assessment-type-scope";
import type {
  CompetencyMaterialAspectLink,
  CompetencyMaterialIndicatorLink,
} from "@/lib/supabase-rows";
import { staffClient } from "./internal";

import { penilaianErrorUrl, runPenilaianAction } from "./form-error";

function readScoreDescriptors(formData: FormData) {
  const entries = [1, 2, 3, 4, 5].map(
    (score) =>
      [
        String(score),
        String(formData.get(`descriptor${score}`) ?? "").trim(),
      ] as const,
  );
  if (
    entries.some(
      ([, description]) => description.length < 3 || description.length > 500,
    )
  )
    return null;
  return Object.fromEntries(entries);
}

type DraftIndicator = {
  id: string;
  competency_indicator_id?: string | null;
  competency_indicator_rubric_version_id?: string | null;
  name: string;
  target?: string | null;
  position?: number;
  score_descriptors?: Record<string, string> | null;
};

type DraftMapping = {
  weight: number;
  rubric_indicators: Relation<DraftIndicator>;
};

type DraftAspect = {
  id: string;
  competency_aspect_id?: string | null;
  name: string;
  weight: number;
  position: number;
  rubric_indicator_aspects?: DraftMapping[] | null;
};

type StaffSupabase = Awaited<ReturnType<typeof staffClient>>["supabase"];

/** Salin susunan aspek, indikator, dan pemetaan ke versi draf yang sudah dibuat. */
async function insertCopiedAspects(
  supabase: StaffSupabase,
  targetVersionId: string,
  sourceAspects: DraftAspect[],
) {
  const aspectIds = new Map<string, string>();
  for (const aspect of sourceAspects) {
    const { data: copiedAspect, error: aspectError } = await supabase
      .from("rubric_aspects")
      .insert({
        rubric_version_id: targetVersionId,
        competency_aspect_id: aspect.competency_aspect_id,
        name: aspect.name,
        weight: aspect.weight,
        position: aspect.position,
      })
      .select("id")
      .single();
    if (aspectError) {
      await supabase.from("rubric_versions").delete().eq("id", targetVersionId);
      throw new Error("Aspek versi sebelumnya gagal disalin ke draf baru.");
    }
    aspectIds.set(aspect.id, copiedAspect.id);
  }
  const copiedIndicators = new Map<string, string>();
  for (const aspect of sourceAspects) {
    for (const mapping of aspect.rubric_indicator_aspects ?? []) {
      const original = Array.isArray(mapping.rubric_indicators)
        ? mapping.rubric_indicators[0]
        : mapping.rubric_indicators;
      if (!original || copiedIndicators.has(original.id)) continue;
      const { data: copied, error: indicatorError } = await supabase
        .from("rubric_indicators")
        .insert({
          aspect_id: aspectIds.get(aspect.id)!,
          competency_indicator_id: original.competency_indicator_id,
          competency_indicator_rubric_version_id:
            original.competency_indicator_rubric_version_id,
          name: original.name,
          weight: mapping.weight,
          target: original.target,
          position: original.position,
          score_descriptors: original.score_descriptors,
        })
        .select("id")
        .single();
      if (indicatorError || !copied) {
        await supabase
          .from("rubric_versions")
          .delete()
          .eq("id", targetVersionId);
        throw new Error(
          "Indikator versi sebelumnya gagal disalin ke draf baru.",
        );
      }
      copiedIndicators.set(original.id, copied.id);
    }
  }
  for (const aspect of sourceAspects) {
    const rows = (aspect.rubric_indicator_aspects ?? []).flatMap((mapping) => {
      const originalId = (
        Array.isArray(mapping.rubric_indicators)
          ? mapping.rubric_indicators[0]
          : mapping.rubric_indicators
      )?.id;
      const indicatorId = originalId ? copiedIndicators.get(originalId) : null;
      const targetAspectId = aspectIds.get(aspect.id);
      return indicatorId && targetAspectId
        ? [
            {
              indicator_id: indicatorId,
              aspect_id: targetAspectId,
              weight: mapping.weight,
            },
          ]
        : [];
    });
    if (rows.length) {
      const { error: mappingsError } = await supabase
        .from("rubric_indicator_aspects")
        .insert(rows);
      if (mappingsError) {
        await supabase
          .from("rubric_versions")
          .delete()
          .eq("id", targetVersionId);
        throw new Error("Pemetaan indikator-aspek gagal disalin ke draf baru.");
      }
    }
  }
}

async function createRubricVersionImpl(formData: FormData) {
  const { supabase, userId } = await staffClient(["admin_system"]);
  const eventId = String(formData.get("eventId") ?? "");
  const stage = String(formData.get("stage") ?? "");
  const assessmentTypeId = String(formData.get("assessmentTypeId") ?? "");
  const materialId = String(formData.get("materialId") ?? "");
  if (
    !uuidPattern.test(eventId) ||
    !["screening", "training", "follow_up"].includes(stage) ||
    !uuidPattern.test(assessmentTypeId) ||
    (stage === "training" && !uuidPattern.test(materialId)) ||
    (stage !== "training" && materialId)
  )
    throw new Error(
      "Kegiatan, tahap, materi, atau jenis penilaian tidak valid.",
    );
  const { data: type } = await supabase
    .from("rubric_assessment_types")
    .select("id, material_id")
    .eq("id", assessmentTypeId)
    .eq("event_id", eventId)
    .eq("stage", stage)
    .maybeSingle();
  if (!type) throw new Error("Jenis penilaian tidak ditemukan pada tahap ini.");
  if (
    !assessmentTypeAppliesToMaterial(
      type,
      stage,
      stage === "training" ? materialId : null,
    )
  )
    throw new Error(
      "Jenis penilaian ini hanya berlaku untuk materi lain pada kegiatan ini.",
    );
  if (stage === "training") {
    const { data: material } = await supabase
      .from("rubric_materials")
      .select("id, archived_at")
      .eq("id", materialId)
      .eq("event_id", eventId)
      .maybeSingle();
    if (!material) throw new Error("Materi tidak ditemukan pada kegiatan ini.");
    if (material.archived_at)
      redirect(
        penilaianErrorUrl(
          "Materi sudah diarsipkan. Pulihkan terlebih dahulu.",
          formData,
        ),
      );
  }
  let versionQuery = supabase
    .from("rubric_versions")
    .select(
      "id, version, status, competency_framework_version_id, rubric_aspects(id, competency_aspect_id, name, weight, position, rubric_indicator_aspects(weight, rubric_indicators(id, competency_indicator_id, competency_indicator_rubric_version_id, name, target, position, score_descriptors)))",
    )
    .eq("event_id", eventId)
    .eq("stage", stage)
    .eq("assessment_type_id", assessmentTypeId);
  versionQuery =
    stage === "training"
      ? versionQuery.eq("material_id", materialId)
      : versionQuery.is("material_id", null);
  const { data: versions, error: readError } = await versionQuery
    .order("version", { ascending: false })
    .limit(1);
  if (readError)
    throw new Error(
      "Versi rubrik belum dapat dibaca. Jalankan migrasi Tahap 4.",
    );
  if (versions?.[0]?.status === "draft")
    throw new Error(
      "Selesaikan atau hapus draf yang sedang berjalan terlebih dahulu.",
    );
  let sourceAspects = asRows<DraftAspect>(
    versions?.[0]?.rubric_aspects,
    (row) =>
      typeof row.id === "string" &&
      typeof row.weight === "number" &&
      "name" in row,
  );
  let frameworkVersionId: string | null =
    versions?.[0]?.competency_framework_version_id ?? null;
  if (!versions?.[0] && stage === "training") {
    const { data: material } = await supabase
      .from("rubric_materials")
      .select("competency_material_id")
      .eq("id", materialId)
      .maybeSingle();
    if (material?.competency_material_id) {
      const [
        { data: aspectLinks, error: aspectLinkError },
        { data: indicatorLinkRows, error: indicatorLinkError },
      ] = await Promise.all([
        supabase
          .from("competency_material_aspects")
          .select(
            "aspect_id,position,competency_aspects(id,framework_version_id,code,name,weight,position)",
          )
          .eq("material_id", material.competency_material_id)
          .order("position"),
        supabase
          .from("competency_material_indicators")
          .select(
            "indicator_id,aspect_id,position,competency_indicator_rubric_version_id",
          )
          .eq("material_id", material.competency_material_id)
          .order("position"),
      ]);
      const indicatorIds = [
        ...new Set((indicatorLinkRows ?? []).map((row) => row.indicator_id)),
      ];
      const { data: indicatorMaster, error: indicatorError } =
        indicatorIds.length
          ? await supabase
              .from("competency_indicators")
              .select("id,code,name,position,description,observable_behaviors")
              .in("id", indicatorIds)
          : { data: null, error: null };
      if (indicatorError) {
        // Sengaja memakai jalur error yang sama dengan mapping kosong; detailnya di log server.
        console.error(
          "createRubricVersion indicator master query",
          indicatorError,
        );
      }
      const indicatorById = new Map(
        (indicatorMaster ?? []).map((row) => [row.id, row]),
      );
      const indicatorLinks = (indicatorLinkRows ?? []).map((row) => ({
        ...row,
        competency_indicators: indicatorById.get(row.indicator_id) ?? null,
      }));
      if (
        aspectLinkError ||
        indicatorLinkError ||
        indicatorError ||
        !aspectLinks?.length ||
        !indicatorLinks.length
      )
        throw new Error(
          "Mapping materi belum lengkap sehingga rubrik draf tidak dapat dibuat.",
        );
      const typedAspectLinks = asRows<CompetencyMaterialAspectLink>(
        aspectLinks,
        (row) =>
          typeof row.aspect_id === "string" && typeof row.position === "number",
      );
      const typedIndicatorLinks = asRows<CompetencyMaterialIndicatorLink>(
        indicatorLinks,
        (row) =>
          typeof row.indicator_id === "string" &&
          typeof row.aspect_id === "string",
      );
      const firstMasterAspect = firstRelated(
        typedAspectLinks[0].competency_aspects,
      );
      if (!firstMasterAspect)
        throw new Error("Aspek master untuk materi ini tidak ditemukan.");
      frameworkVersionId = firstMasterAspect.framework_version_id;
      const rubricVersionIds = [
        ...new Set(
          indicatorLinks
            .map((link) => link.competency_indicator_rubric_version_id)
            .filter(Boolean),
        ),
      ];
      const { data: anchorVersions, error: anchorError } = await supabase
        .from("competency_indicator_rubric_versions")
        .select("id,indicator_id,rubric_behavioral_anchors(score,description)")
        .in("id", rubricVersionIds)
        .eq("status", "published");
      if (anchorError || !anchorVersions?.length)
        throw new Error(
          "Rubrik master published untuk materi ini tidak ditemukan.",
        );
      const anchors = new Map(
        anchorVersions.map((item) => [
          item.id,
          Object.fromEntries(
            asRows<{ score: number; description: string }>(
              item.rubric_behavioral_anchors,
              (row) =>
                typeof row.score === "number" &&
                typeof row.description === "string",
            ).map((anchor) => [String(anchor.score), anchor.description]),
          ),
        ]),
      );
      const aspectWeightTotal = typedAspectLinks.reduce((sum, link) => {
        const aspect = firstRelated(link.competency_aspects);
        return sum + Number(aspect?.weight ?? 0);
      }, 0);
      let assignedAspectWeight = 0;
      sourceAspects = typedAspectLinks.map((link, aspectIndex) => {
        const aspect = firstRelated(link.competency_aspects);
        if (!aspect)
          throw new Error("Aspek master untuk materi ini tidak ditemukan.");
        const mapped = typedIndicatorLinks.filter(
          (item) => item.aspect_id === link.aspect_id,
        );
        const weight =
          aspectIndex === aspectLinks.length - 1
            ? roundWeight(100 - assignedAspectWeight)
            : roundWeight((Number(aspect.weight) * 100) / aspectWeightTotal);
        assignedAspectWeight += weight;
        return {
          id: aspect.id,
          competency_aspect_id: aspect.id,
          name: aspect.name,
          weight,
          position: link.position,
          rubric_indicator_aspects: mapped.map((item, index) => {
            const indicator = firstRelated(item.competency_indicators);
            if (!indicator)
              throw new Error(
                "Indikator master untuk materi ini tidak ditemukan.",
              );
            return {
              weight: evenWeight(100, mapped.length, index),
              rubric_indicators: {
                id: indicator.id,
                competency_indicator_id: indicator.id,
                competency_indicator_rubric_version_id:
                  item.competency_indicator_rubric_version_id,
                name: `${indicator.code} · ${indicator.name}`,
                target: indicator.observable_behaviors || indicator.description,
                position: index + 1,
                score_descriptors:
                  anchors.get(item.competency_indicator_rubric_version_id) ??
                  {},
              },
            };
          }),
        };
      });
    }
  }
  const { data: created, error } = await supabase
    .from("rubric_versions")
    .insert({
      event_id: eventId,
      stage,
      material_id: stage === "training" ? materialId : null,
      assessment_type_id: assessmentTypeId,
      version: (versions?.[0]?.version ?? 0) + 1,
      status: "draft",
      created_by: userId,
      competency_framework_version_id: frameworkVersionId,
    })
    .select("id")
    .single();
  if (error) throw new Error("Versi baru gagal dibuat.");
  await insertCopiedAspects(supabase, created.id, sourceAspects);
  revalidatePath("/dashboard/penilaian");
}

async function copyRubricToMaterialsImpl(formData: FormData) {
  const { supabase, userId } = await staffClient(["admin_system"]);
  const eventId = String(formData.get("eventId") ?? "");
  const stage = String(formData.get("stage") ?? "");
  const assessmentTypeId = String(formData.get("assessmentTypeId") ?? "");
  const sourceVersionId = String(formData.get("sourceVersionId") ?? "");
  const targetMaterialIds = [
    ...new Set(formData.getAll("targetMaterialIds").map(String)),
  ];
  if (
    !uuidPattern.test(eventId) ||
    stage !== "training" ||
    !uuidPattern.test(assessmentTypeId) ||
    !uuidPattern.test(sourceVersionId) ||
    !targetMaterialIds.length ||
    targetMaterialIds.some((id) => !uuidPattern.test(id))
  )
    throw new Error("Kegiatan, rubrik sumber, atau materi tujuan tidak valid.");

  const { data: source, error: sourceError } = await supabase
    .from("rubric_versions")
    .select(
      "id, event_id, stage, material_id, assessment_type_id, status, competency_framework_version_id, is_trial, rubric_aspects(id, competency_aspect_id, name, weight, position, rubric_indicator_aspects(weight, rubric_indicators(id, competency_indicator_id, competency_indicator_rubric_version_id, name, target, position, score_descriptors)))",
    )
    .eq("id", sourceVersionId)
    .maybeSingle();
  if (sourceError)
    throw new Error("Rubrik sumber belum dapat dibaca. Muat ulang halaman.");
  if (
    !source ||
    source.event_id !== eventId ||
    source.stage !== stage ||
    source.assessment_type_id !== assessmentTypeId ||
    !source.material_id ||
    source.status === "draft"
  )
    throw new Error(
      "Rubrik sumber tidak ditemukan atau masih berupa draf. Pilih versi resmi atau arsip.",
    );
  const sourceAspects = asRows<DraftAspect>(
    source.rubric_aspects,
    (row) =>
      typeof row.id === "string" &&
      typeof row.weight === "number" &&
      "name" in row,
  );
  if (!sourceAspects.length)
    throw new Error("Rubrik sumber belum memiliki aspek untuk disalin.");
  const { data: sourceType } = await supabase
    .from("rubric_assessment_types")
    .select("material_id")
    .eq("id", assessmentTypeId)
    .eq("event_id", eventId)
    .eq("stage", stage)
    .maybeSingle();
  if (sourceType?.material_id)
    throw new Error(
      "Jenis penilaian ini hanya untuk satu materi sehingga rubriknya tidak dapat disalin ke materi lain.",
    );

  const { data: targets, error: targetsError } = await supabase
    .from("rubric_materials")
    .select("id, name, archived_at")
    .eq("event_id", eventId)
    .in("id", targetMaterialIds);
  if (targetsError || targets?.length !== targetMaterialIds.length)
    throw new Error("Satu atau lebih materi tujuan tidak ditemukan.");
  if (targets.some((material) => material.archived_at))
    throw new Error(
      "Ada materi tujuan yang diarsipkan. Pulihkan terlebih dahulu.",
    );
  if (targets.some((material) => material.id === source.material_id))
    throw new Error("Materi sumber tidak boleh dijadikan tujuan.");

  const [
    { data: existingDrafts, error: draftsError },
    { data: existingVersions, error: versionsError },
  ] = await Promise.all([
    supabase
      .from("rubric_versions")
      .select("id")
      .eq("event_id", eventId)
      .eq("stage", stage)
      .eq("assessment_type_id", assessmentTypeId)
      .in("material_id", targetMaterialIds)
      .eq("status", "draft"),
    supabase
      .from("rubric_versions")
      .select("material_id, version")
      .eq("event_id", eventId)
      .eq("stage", stage)
      .eq("assessment_type_id", assessmentTypeId)
      .in("material_id", targetMaterialIds)
      .order("version", { ascending: false }),
  ]);
  if (draftsError || versionsError)
    throw new Error("Versi rubrik materi tujuan belum dapat diperiksa.");
  if (existingDrafts?.length)
    throw new Error(
      "Sebagian materi tujuan masih memiliki draf. Selesaikan atau hapus draf itu terlebih dahulu.",
    );
  const nextVersions = nextVersionsByMaterial(
    (existingVersions ?? []).map((row) => ({
      material_id: row.material_id,
      version: row.version,
    })),
    targetMaterialIds,
  );

  for (const material of targets) {
    const { data: created, error } = await supabase
      .from("rubric_versions")
      .insert({
        event_id: eventId,
        stage,
        material_id: material.id,
        assessment_type_id: assessmentTypeId,
        version: nextVersions[material.id],
        status: "draft",
        created_by: userId,
        competency_framework_version_id: source.competency_framework_version_id,
        is_trial: source.is_trial,
      })
      .select("id")
      .single();
    if (error || !created)
      throw new Error(`Draf rubrik ${material.name} gagal dibuat.`);
    try {
      await insertCopiedAspects(supabase, created.id, sourceAspects);
    } catch {
      throw new Error(
        `Rubrik ${material.name} gagal disalin. Draf dibatalkan.`,
      );
    }
  }
  revalidatePath("/dashboard/penilaian");
}

async function createTrainingMaterialImpl(formData: FormData) {
  const { supabase } = await staffClient(["admin_system"]);
  const eventId = String(formData.get("eventId") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const competencyMaterialId = String(
    formData.get("competencyMaterialId") ?? "",
  );
  if (!uuidPattern.test(eventId) || name.length < 2 || name.length > 120)
    throw new Error("Nama materi tidak valid.");
  if (competencyMaterialId && !uuidPattern.test(competencyMaterialId))
    throw new Error("Konteks kerangka tidak valid.");
  if (competencyMaterialId) {
    const { data: frameworkMaterial } = await supabase
      .from("competency_materials")
      .select("id")
      .eq("id", competencyMaterialId)
      .maybeSingle();
    if (!frameworkMaterial)
      throw new Error("Konteks materi DAD tidak ditemukan.");
  }
  const { data: previous } = await supabase
    .from("rubric_materials")
    .select("position")
    .eq("event_id", eventId)
    .order("position", { ascending: false })
    .limit(1);
  const { error } = await supabase.from("rubric_materials").insert({
    event_id: eventId,
    name,
    competency_material_id: competencyMaterialId || null,
    position: (previous?.[0]?.position ?? -1) + 1,
  });
  if (error)
    throw new Error(
      "Materi gagal ditambahkan. Pastikan namanya belum digunakan pada kegiatan ini.",
    );
  revalidatePath("/dashboard/penilaian");
  revalidatePath("/dashboard/observasi");
}

async function setMaterialArchived(formData: FormData, archived: boolean) {
  const { supabase, role } = await staffClient(["admin_system"]);
  if (role !== "admin_system")
    throw new Error("Hanya Admin Sistem yang dapat mengarsipkan materi.");
  const materialId = String(formData.get("materialId") ?? "");
  const eventId = String(formData.get("eventId") ?? "");
  if (!uuidPattern.test(materialId) || !uuidPattern.test(eventId))
    redirect(penilaianErrorUrl("Materi atau kegiatan tidak valid.", formData));
  const query = supabase
    .from("rubric_materials")
    .update({ archived_at: archived ? new Date().toISOString() : null })
    .eq("id", materialId)
    .eq("event_id", eventId);
  const { data, error } = await (
    archived
      ? query.is("archived_at", null)
      : query.not("archived_at", "is", null)
  ).select("id");
  if (error)
    redirect(penilaianErrorUrl("Perubahan arsip materi gagal.", formData));
  if (!data?.length)
    redirect(
      penilaianErrorUrl(
        archived
          ? "Materi sudah diarsipkan atau tidak ditemukan."
          : "Materi belum diarsipkan atau tidak ditemukan.",
        formData,
      ),
    );
  revalidatePath("/dashboard/penilaian");
  revalidatePath("/dashboard/observasi");
  revalidatePath("/dashboard/evaluasi");
  revalidatePath("/dashboard/laporan");
}

async function archiveMaterialImpl(formData: FormData) {
  await setMaterialArchived(formData, true);
}

async function restoreMaterialImpl(formData: FormData) {
  await setMaterialArchived(formData, false);
}

async function archiveRubricVersionImpl(formData: FormData) {
  const { supabase } = await staffClient(["admin_system"]);
  const versionId = String(formData.get("versionId") ?? "");
  if (!uuidPattern.test(versionId))
    redirect(penilaianErrorUrl("Versi rubrik tidak valid.", formData));
  const { data: version, error: readError } = await supabase
    .from("rubric_versions")
    .select("id,status")
    .eq("id", versionId)
    .maybeSingle();
  if (readError)
    redirect(penilaianErrorUrl("Versi rubrik belum dapat dibaca.", formData));
  if (!version || version.status !== "active")
    redirect(
      penilaianErrorUrl("Hanya versi aktif yang dapat diarsipkan.", formData),
    );
  const { error } = await supabase
    .from("rubric_versions")
    .update({ status: "archived" })
    .eq("id", versionId)
    .eq("status", "active");
  if (error)
    redirect(penilaianErrorUrl("Versi aktif gagal diarsipkan.", formData));
  revalidatePath("/dashboard/penilaian");
  revalidatePath("/dashboard/observasi");
  revalidatePath("/dashboard/evaluasi");
  revalidatePath("/dashboard/laporan");
}

async function restoreRubricVersionImpl(formData: FormData) {
  const { supabase, userId } = await staffClient(["admin_system"]);
  const versionId = String(formData.get("versionId") ?? "");
  if (!uuidPattern.test(versionId))
    redirect(penilaianErrorUrl("Versi rubrik tidak valid.", formData));
  const { data: version, error: readError } = await supabase
    .from("rubric_versions")
    .select("*")
    .eq("id", versionId)
    .maybeSingle();
  if (readError)
    redirect(penilaianErrorUrl("Versi rubrik belum dapat dibaca.", formData));
  if (!version || version.status !== "archived")
    redirect(
      penilaianErrorUrl(
        "Hanya versi terarsip yang dapat dipulihkan.",
        formData,
      ),
    );
  // RLS UPDATE hanya mengizinkan baris draft/active, jadi baris arsip tidak
  // bisa diubah statusnya langsung (terbukti 0 baris ter-update tanpa error).
  // Pulih dilakukan dengan menyalin isi versi arsip menjadi draf baru;
  // versi arsip asli tetap utuh sebagai riwayat.
  const scopeQuery = supabase
    .from("rubric_versions")
    .select("version")
    .eq("event_id", version.event_id)
    .eq("stage", version.stage)
    .eq("assessment_type_id", version.assessment_type_id);
  const scoped =
    version.stage === "training"
      ? await scopeQuery.eq("material_id", version.material_id)
      : await scopeQuery;
  const nextVersion =
    Math.max(
      version.version ?? 0,
      ...((scoped.data ?? []) as { version?: number | null }[]).map(
        (row) => row.version ?? 0,
      ),
    ) + 1;
  const { data: newVersion, error: insertError } = await supabase
    .from("rubric_versions")
    .insert({
      event_id: version.event_id,
      stage: version.stage,
      assessment_type_id: version.assessment_type_id,
      material_id: version.material_id,
      competency_framework_version_id: version.competency_framework_version_id,
      is_trial: version.is_trial,
      unobserved_aspect_rule: version.unobserved_aspect_rule,
      version: nextVersion,
      status: "draft",
      created_by: userId,
    })
    .select("id")
    .single();
  if (insertError || !newVersion)
    redirect(
      penilaianErrorUrl(
        "Gagal membuat draf pulihan dari versi arsip.",
        formData,
      ),
    );
  const { data: oldAspects } = await supabase
    .from("rubric_aspects")
    .select("*")
    .eq("rubric_version_id", versionId);
  const aspectIdMap = new Map<string, string>();
  for (const aspect of (oldAspects ?? []) as {
    id: string;
    name: string;
    weight: number;
    position: number;
    competency_aspect_id: string | null;
  }[]) {
    const newAspectId = crypto.randomUUID();
    const { error: aspectError } = await supabase
      .from("rubric_aspects")
      .insert({
        id: newAspectId,
        rubric_version_id: newVersion.id,
        name: aspect.name,
        weight: aspect.weight,
        position: aspect.position,
        competency_aspect_id: aspect.competency_aspect_id,
      });
    if (aspectError)
      redirect(
        penilaianErrorUrl("Gagal menyalin aspek versi arsip.", formData),
      );
    aspectIdMap.set(aspect.id, newAspectId);
  }
  const oldAspectIds = [...aspectIdMap.keys()];
  if (oldAspectIds.length) {
    const { data: oldIndicators } = await supabase
      .from("rubric_indicators")
      .select("*")
      .in("aspect_id", oldAspectIds);
    const indicatorIdMap = new Map<string, string>();
    for (const indicator of (oldIndicators ?? []) as {
      id: string;
      aspect_id: string;
      name: string;
      weight: number;
      target: string | null;
      position: number;
      score_descriptors: unknown;
      competency_indicator_id: string | null;
      competency_indicator_rubric_version_id: string | null;
    }[]) {
      const newIndicatorId = crypto.randomUUID();
      const { error: indicatorError } = await supabase
        .from("rubric_indicators")
        .insert({
          id: newIndicatorId,
          aspect_id: aspectIdMap.get(indicator.aspect_id),
          name: indicator.name,
          weight: indicator.weight,
          target: indicator.target,
          position: indicator.position,
          score_descriptors: indicator.score_descriptors,
          competency_indicator_id: indicator.competency_indicator_id,
          competency_indicator_rubric_version_id:
            indicator.competency_indicator_rubric_version_id,
        });
      if (indicatorError)
        redirect(
          penilaianErrorUrl("Gagal menyalin indikator versi arsip.", formData),
        );
      indicatorIdMap.set(indicator.id, newIndicatorId);
    }
    const { data: oldMappings } = await supabase
      .from("rubric_indicator_aspects")
      .select("*")
      .in("aspect_id", oldAspectIds);
    for (const mapping of (oldMappings ?? []) as {
      indicator_id: string;
      aspect_id: string;
      weight: number;
    }[]) {
      const newIndicatorId = indicatorIdMap.get(mapping.indicator_id);
      const newAspectId = aspectIdMap.get(mapping.aspect_id);
      if (!newIndicatorId || !newAspectId) continue;
      const { error: mappingError } = await supabase
        .from("rubric_indicator_aspects")
        .insert({
          indicator_id: newIndicatorId,
          aspect_id: newAspectId,
          weight: mapping.weight,
        });
      if (mappingError)
        redirect(
          penilaianErrorUrl("Gagal menyalin pemetaan versi arsip.", formData),
        );
    }
  }
  revalidatePath("/dashboard/penilaian");
  revalidatePath("/dashboard/observasi");
  revalidatePath("/dashboard/evaluasi");
  revalidatePath("/dashboard/laporan");
}

async function setTrainingMaterialFrameworkImpl(formData: FormData) {
  const { supabase } = await staffClient(["admin_system"]);
  const materialId = String(formData.get("materialId") ?? "");
  const competencyMaterialId = String(
    formData.get("competencyMaterialId") ?? "",
  );
  if (!uuidPattern.test(materialId) || !uuidPattern.test(competencyMaterialId))
    throw new Error("Materi atau konteks kerangka tidak valid.");
  const { data: source } = await supabase
    .from("competency_materials")
    .select("id")
    .eq("id", competencyMaterialId)
    .maybeSingle();
  const { data: material } = await supabase
    .from("rubric_materials")
    .select("id,event_id,archived_at")
    .eq("id", materialId)
    .maybeSingle();
  if (!source || !material)
    throw new Error("Materi kegiatan atau konteks DAD tidak ditemukan.");
  if (material.archived_at)
    redirect(
      penilaianErrorUrl(
        "Materi sudah diarsipkan. Pulihkan terlebih dahulu.",
        formData,
      ),
    );
  const { data: usedVersions, error: usedError } = await supabase
    .from("rubric_versions")
    .select("id")
    .eq("material_id", materialId)
    .neq("status", "draft")
    .limit(1);
  if (usedError) throw new Error("Status rubrik materi belum dapat diperiksa.");
  if (usedVersions?.length)
    throw new Error(
      "Materi ini sudah memiliki rubrik aktif/arsip. Buat materi baru agar riwayat mapping tidak berubah.",
    );
  const { error } = await supabase
    .from("rubric_materials")
    .update({ competency_material_id: competencyMaterialId })
    .eq("id", materialId);
  if (error)
    throw new Error(
      "Konteks kerangka gagal dihubungkan. Pastikan migrasi basis data kerangka DAD tersedia.",
    );
  revalidatePath("/dashboard/penilaian");
  revalidatePath("/dashboard/observasi");
}

async function applyFrameworkRubricSelectionImpl(formData: FormData) {
  const { supabase } = await staffClient(["admin_system"]);
  const versionId = String(formData.get("versionId") ?? "");
  const selectedAspectIds = [
    ...new Set(formData.getAll("aspectIds").map(String)),
  ];
  const selectedPairs = [
    ...new Set(formData.getAll("indicatorPairs").map(String)),
  ].map((pair) => {
    const [aspectId, indicatorId] = pair.split(":");
    return { aspectId, indicatorId };
  });
  const selectedIndicatorIds = [
    ...new Set(selectedPairs.map((pair) => pair.indicatorId)),
  ];
  if (
    !uuidPattern.test(versionId) ||
    [
      ...selectedAspectIds,
      ...selectedIndicatorIds,
      ...selectedPairs.map((pair) => pair.aspectId),
    ].some((id) => !uuidPattern.test(id))
  )
    throw new Error("Pilihan aspek atau indikator tidak valid.");
  if (!selectedAspectIds.length || !selectedPairs.length)
    throw new Error(
      "Pilih sedikitnya satu aspek dan indikator di dalam aspek tersebut.",
    );
  const { data: version } = await supabase
    .from("rubric_versions")
    .select(
      "id,event_id,stage,material_id,status,competency_framework_version_id",
    )
    .eq("id", versionId)
    .eq("status", "draft")
    .maybeSingle();
  if (!version)
    throw new Error("Pilihan hanya dapat diterapkan pada draf rubrik.");
  if (version.stage !== "training" || !version.material_id)
    throw new Error(
      "Pemilihan master DAD ini hanya tersedia untuk rubrik materi pelatihan.",
    );
  const { data: sourceMaterial } = await supabase
    .from("rubric_materials")
    .select("competency_material_id")
    .eq("id", version.material_id)
    .maybeSingle();
  const { data: aspects, error: aspectError } = selectedAspectIds.length
    ? await supabase
        .from("competency_aspects")
        .select("id,framework_version_id,code,name,weight,position")
        .in("id", selectedAspectIds)
    : { data: [], error: null };
  const { data: indicators, error: indicatorError } =
    selectedIndicatorIds.length
      ? await supabase
          .from("competency_indicators")
          .select(
            "id,framework_version_id,code,name,description,observable_behaviors,position",
          )
          .in("id", selectedIndicatorIds)
      : { data: [], error: null };
  if (
    aspectError ||
    indicatorError ||
    aspects?.length !== selectedAspectIds.length ||
    indicators?.length !== selectedIndicatorIds.length
  )
    throw new Error("Data master aspek/indikator belum dapat dibaca.");
  const frameworkVersionId =
    aspects?.[0]?.framework_version_id ?? indicators?.[0]?.framework_version_id;
  if (
    !frameworkVersionId ||
    aspects?.some((item) => item.framework_version_id !== frameworkVersionId) ||
    indicators?.some((item) => item.framework_version_id !== frameworkVersionId)
  )
    throw new Error(
      "Aspek dan indikator harus berasal dari versi framework yang sama.",
    );
  if (
    version.competency_framework_version_id &&
    version.competency_framework_version_id !== frameworkVersionId
  )
    throw new Error("Draf ini sudah terikat ke versi framework lain.");
  const [
    { data: aspectLinks, error: relationError },
    { data: currentAspects, error: currentAspectError },
  ] = await Promise.all([
    selectedAspectIds.length && selectedIndicatorIds.length
      ? supabase
          .from("competency_indicator_aspects")
          .select("aspect_id,indicator_id")
          .eq("framework_version_id", frameworkVersionId)
          .in("aspect_id", selectedAspectIds)
          .in("indicator_id", selectedIndicatorIds)
      : Promise.resolve({ data: [], error: null }),
    supabase
      .from("rubric_aspects")
      .select("id,competency_aspect_id,name,weight,position")
      .eq("rubric_version_id", versionId),
  ]);
  if (relationError || currentAspectError)
    throw new Error("Relasi master atau aspek draf gagal diperiksa.");
  const validPairs = new Set(
    (aspectLinks ?? []).map((link) => `${link.aspect_id}:${link.indicator_id}`),
  );
  if (
    selectedAspectIds.some(
      (aspectId) => !selectedPairs.some((pair) => pair.aspectId === aspectId),
    )
  )
    throw new Error(
      "Setiap aspek yang dicentang perlu memiliki sedikitnya satu indikator terpilih. Pilih indikatornya atau kosongkan aspek tersebut.",
    );
  if (
    selectedPairs.some(
      (pair) =>
        !selectedAspectIds.includes(pair.aspectId) ||
        !validPairs.has(`${pair.aspectId}:${pair.indicatorId}`),
    )
  )
    throw new Error(
      "Indikator yang dipilih tidak terhubung dengan aspek tersebut di master Kerangka DAD.",
    );

  let contextMappings: {
    aspect_id: string;
    indicator_id: string;
    competency_indicator_rubric_version_id: string;
  }[] = [];
  if (sourceMaterial?.competency_material_id) {
    const { data, error } = await supabase
      .from("competency_material_indicators")
      .select("aspect_id,indicator_id,competency_indicator_rubric_version_id")
      .eq("material_id", sourceMaterial.competency_material_id)
      .eq("active", true)
      .in("aspect_id", selectedAspectIds)
      .in("indicator_id", selectedIndicatorIds);
    if (error)
      throw new Error("Pemetaan kerangka untuk materi ini belum dapat dibaca.");
    contextMappings = data ?? [];
    const contextPairs = new Set(
      contextMappings.map((item) => `${item.aspect_id}:${item.indicator_id}`),
    );
    if (
      selectedPairs.some(
        (pair) => !contextPairs.has(`${pair.aspectId}:${pair.indicatorId}`),
      )
    )
      throw new Error(
        "Pilihan harus mengikuti indikator yang dipetakan untuk konteks materi ini. Periksa pilihan/aspek yang tersedia.",
      );
  } else {
    const { data: published, error } = await supabase
      .from("competency_indicator_rubric_versions")
      .select("id,indicator_id")
      .eq("framework_version_id", frameworkVersionId)
      .eq("status", "published")
      .in("indicator_id", selectedIndicatorIds);
    if (error) throw new Error("Versi rubrik master belum dapat dibaca.");
    contextMappings = (aspectLinks ?? []).flatMap((link) => {
      const rubric = published?.find(
        (item) => item.indicator_id === link.indicator_id,
      );
      return rubric
        ? [
            {
              aspect_id: link.aspect_id,
              indicator_id: link.indicator_id,
              competency_indicator_rubric_version_id: rubric.id,
            },
          ]
        : [];
    });
  }
  const chosenPairs = selectedPairs.map(({ aspectId, indicatorId }) => ({
    aspectId,
    indicatorId,
    sourceVersionId: contextMappings.find(
      (item) =>
        item.aspect_id === aspectId && item.indicator_id === indicatorId,
    )?.competency_indicator_rubric_version_id,
  }));
  if (chosenPairs.some((pair) => !pair.sourceVersionId))
    throw new Error(
      "Satu atau lebih indikator belum memiliki rubrik master published pada konteks ini.",
    );
  const sourceVersionIds = [
    ...new Set(chosenPairs.map((item) => item.sourceVersionId!)),
  ];
  const { data: anchorVersions, error: anchorsError } = await supabase
    .from("competency_indicator_rubric_versions")
    .select("id,indicator_id,rubric_behavioral_anchors(score,description)")
    .eq("status", "published")
    .in("id", sourceVersionIds);
  if (anchorsError || !anchorVersions?.length)
    throw new Error("Anchor rubrik master tidak dapat dibaca.");
  const descriptorByVersion = new Map(
    anchorVersions.map((item) => [
      item.id,
      Object.fromEntries(
        asRows<{ score: number; description: string }>(
          item.rubric_behavioral_anchors,
          (row) =>
            typeof row.score === "number" &&
            typeof row.description === "string",
        ).map((anchor) => [String(anchor.score), anchor.description]),
      ),
    ]),
  );
  if (
    sourceVersionIds.some((id) =>
      [1, 2, 3, 4, 5].some(
        (score) =>
          String(descriptorByVersion.get(id)?.[String(score)] ?? "").trim()
            .length < 3,
      ),
    )
  )
    throw new Error("Semua indikator harus memiliki lima anchor perilaku.");

  const existingIndicatorRows = await supabase
    .from("rubric_aspects")
    .select("id")
    .eq("rubric_version_id", versionId);
  const aspectRowIds = (existingIndicatorRows.data ?? []).map(
    (item) => item.id,
  );
  const { data: existingIndicators, error: existingIndicatorError } =
    aspectRowIds.length
      ? await supabase
          .from("rubric_indicators")
          .select("id,competency_indicator_id")
          .in("aspect_id", aspectRowIds)
      : { data: [], error: null };
  if (existingIndicatorError)
    throw new Error("Indikator draf gagal diperiksa.");
  const manualAspectsBefore = (currentAspects ?? []).filter(
    (item) => !item.competency_aspect_id,
  );
  const initialManualWeightTotal = manualAspectsBefore.reduce(
    (sum, item) => sum + Number(item.weight),
    0,
  );
  if (initialManualWeightTotal >= 100 && selectedAspectIds.length)
    throw new Error(
      "Bobot aspek manual sudah mencapai 100%. Kurangi bobot aspek manual sebelum menambahkan aspek framework.",
    );
  const oldMasterIds = (existingIndicators ?? [])
    .filter((item) => item.competency_indicator_id)
    .map((item) => item.id);
  if (oldMasterIds.length) {
    const { error } = await supabase
      .from("rubric_indicators")
      .delete()
      .in("id", oldMasterIds);
    if (error)
      throw new Error(
        "Pilihan master lama gagal diganti. Pastikan draf ini belum pernah dipakai penilaian.",
      );
  }
  for (const current of currentAspects ?? []) {
    if (!current.competency_aspect_id) continue;
    const { data: remaining, error: remainingError } = await supabase
      .from("rubric_indicators")
      .select("id")
      .eq("aspect_id", current.id)
      .limit(1);
    if (remainingError)
      throw new Error("Indikator pada aspek draf gagal diperiksa.");
    if (remaining?.length) {
      const { error: detachError } = await supabase
        .from("rubric_aspects")
        .update({ competency_aspect_id: null })
        .eq("id", current.id);
      if (detachError)
        throw new Error("Aspek draf gagal dilepaskan dari framework.");
    } else {
      const { error: deleteError } = await supabase
        .from("rubric_aspects")
        .delete()
        .eq("id", current.id);
      if (deleteError) throw new Error("Aspek draf gagal dihapus.");
    }
  }

  const { data: refreshedAspects, error: refreshedAspectError } = await supabase
    .from("rubric_aspects")
    .select("id,competency_aspect_id,name,weight,position")
    .eq("rubric_version_id", versionId);
  if (refreshedAspectError) throw new Error("Aspek draf gagal dibaca ulang.");
  const manualAspects = (refreshedAspects ?? []).filter(
    (item) => !item.competency_aspect_id,
  );
  const manualWeightTotal = manualAspects.reduce(
    (sum, item) => sum + Number(item.weight),
    0,
  );
  if (selectedAspectIds.length && manualWeightTotal >= 100)
    throw new Error(
      "Bobot aspek manual sudah mencapai 100%. Kurangi bobot aspek manual sebelum menambahkan aspek framework.",
    );
  const orderedSelectedAspects = [...(aspects ?? [])].sort(
    (a, b) => a.position - b.position,
  );
  const masterWeightTotal = orderedSelectedAspects.reduce(
    (sum, item) => sum + Number(item.weight),
    0,
  );
  const masterAvailableWeight = 100 - manualWeightTotal;
  let assignedMasterWeight = 0;
  const aspectRows = new Map<string, string>();
  for (const [aspectIndex, aspect] of orderedSelectedAspects.entries()) {
    const existing = (refreshedAspects ?? []).find(
      (item) => item.competency_aspect_id === aspect.id,
    );
    let rowId = existing?.id;
    const weight =
      aspectIndex === orderedSelectedAspects.length - 1
        ? roundWeight(masterAvailableWeight - assignedMasterWeight)
        : roundWeight(
            (masterAvailableWeight * Number(aspect.weight)) / masterWeightTotal,
          );
    assignedMasterWeight += weight;
    if (!rowId) {
      const named = manualAspects.find((item) => item.name === aspect.name);
      if (named) {
        rowId = named.id;
        const { error } = await supabase
          .from("rubric_aspects")
          .update({ competency_aspect_id: aspect.id, weight })
          .eq("id", rowId);
        if (error) throw new Error("Aspek draf gagal ditautkan ke framework.");
      } else {
        const { data, error } = await supabase
          .from("rubric_aspects")
          .insert({
            rubric_version_id: versionId,
            competency_aspect_id: aspect.id,
            name: aspect.name,
            weight,
            position: aspect.position,
          })
          .select("id")
          .single();
        if (error || !data)
          throw new Error("Aspek terpilih gagal ditambahkan ke draf.");
        rowId = data.id;
      }
    } else {
      const { error } = await supabase
        .from("rubric_aspects")
        .update({ weight })
        .eq("id", rowId);
      if (error) throw new Error("Bobot aspek framework gagal diperbarui.");
    }
    aspectRows.set(aspect.id, rowId!);
  }
  const allMasterIndicatorIds = [
    ...new Set(chosenPairs.map((item) => item.indicatorId)),
  ];
  const { data: masterIndicators, error: masterIndicatorError } =
    allMasterIndicatorIds.length
      ? await supabase
          .from("competency_indicators")
          .select("id,code,name,description,observable_behaviors,position")
          .in("id", allMasterIndicatorIds)
      : { data: [], error: null };
  if (
    masterIndicatorError ||
    masterIndicators?.length !== allMasterIndicatorIds.length
  )
    throw new Error("Detail indikator master gagal dibaca.");
  const createdIndicators = new Map<string, string>();
  for (const indicator of masterIndicators ?? []) {
    const memberships = chosenPairs.filter(
      (pair) => pair.indicatorId === indicator.id,
    );
    const primaryAspect = aspectRows.get(memberships[0].aspectId);
    const primaryCount = memberships.filter(
      (pair) => pair.aspectId === memberships[0].aspectId,
    ).length;
    const descriptors = descriptorByVersion.get(
      memberships[0].sourceVersionId!,
    )!;
    const { data, error } = await supabase
      .from("rubric_indicators")
      .insert({
        aspect_id: primaryAspect,
        competency_indicator_id: indicator.id,
        competency_indicator_rubric_version_id: memberships[0].sourceVersionId,
        name: `${indicator.code} · ${indicator.name}`,
        weight: 100 / primaryCount,
        target: indicator.observable_behaviors || indicator.description,
        position: indicator.position,
        score_descriptors: descriptors,
      })
      .select("id")
      .single();
    if (error || !data)
      throw new Error(`Indikator ${indicator.code} gagal disalin ke draf.`);
    createdIndicators.set(indicator.id, data.id);
  }
  const createdIndicatorIds = new Set(createdIndicators.values());
  for (const aspectId of selectedAspectIds) {
    const localAspectId = aspectRows.get(aspectId)!;
    const inAspect = chosenPairs.filter((pair) => pair.aspectId === aspectId);
    const { data: existingMappings, error: existingMappingsError } =
      await supabase
        .from("rubric_indicator_aspects")
        .select("indicator_id,weight")
        .eq("aspect_id", localAspectId);
    if (existingMappingsError)
      throw new Error("Pemetaan indikator pada aspek draf gagal dibaca.");
    const manualMappingWeight = (existingMappings ?? [])
      .filter((row) => !createdIndicatorIds.has(row.indicator_id))
      .reduce((sum, row) => sum + Number(row.weight), 0);
    const availableWeight = 100 - manualMappingWeight;
    if (availableWeight <= 0)
      throw new Error(
        "Bobot pemetaan manual sudah mencapai 100%. Kurangi bobot tersebut sebelum menambahkan indikator framework.",
      );
    const rows = inAspect.map((pair, index) => ({
      indicator_id: createdIndicators.get(pair.indicatorId)!,
      aspect_id: localAspectId,
      weight: evenWeight(availableWeight, inAspect.length, index),
    }));
    const { error } = await supabase
      .from("rubric_indicator_aspects")
      .insert(rows);
    if (error)
      throw new Error("Pemetaan indikator ke aspek draf gagal disimpan.");
  }
  if (!version.competency_framework_version_id) {
    const { error } = await supabase
      .from("rubric_versions")
      .update({ competency_framework_version_id: frameworkVersionId })
      .eq("id", versionId);
    if (error)
      throw new Error("Referensi versi framework pada draf gagal disimpan.");
  }
  revalidatePath("/dashboard/penilaian");
}

async function createAssessmentTypeImpl(formData: FormData) {
  const { supabase } = await staffClient(["admin_system"]);
  const eventId = String(formData.get("eventId") ?? "");
  const stage = String(formData.get("stage") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const materialId = String(formData.get("materialId") ?? "");
  const allMaterials = formData.get("allMaterials") != null;
  if (
    !uuidPattern.test(eventId) ||
    !["screening", "training", "follow_up"].includes(stage) ||
    name.length < 2 ||
    name.length > 80 ||
    (materialId !== "" && !uuidPattern.test(materialId)) ||
    (stage !== "training" && materialId !== "")
  )
    throw new Error("Nama jenis penilaian atau tahap tidak valid.");
  const scopedMaterialId =
    stage === "training" && materialId !== "" && !allMaterials
      ? materialId
      : null;
  if (scopedMaterialId) {
    const { data: material } = await supabase
      .from("rubric_materials")
      .select("id, archived_at")
      .eq("id", scopedMaterialId)
      .eq("event_id", eventId)
      .maybeSingle();
    if (!material) throw new Error("Materi tidak ditemukan pada kegiatan ini.");
    if (material.archived_at)
      throw new Error("Materi sudah diarsipkan. Pulihkan terlebih dahulu.");
  }
  const { data: previous } = await supabase
    .from("rubric_assessment_types")
    .select("position")
    .eq("event_id", eventId)
    .eq("stage", stage)
    .order("position", { ascending: false })
    .limit(1);
  const { error } = await supabase.from("rubric_assessment_types").insert({
    event_id: eventId,
    stage,
    name,
    material_id: scopedMaterialId,
    position: (previous?.[0]?.position ?? -1) + 1,
  });
  if (error)
    throw new Error(
      "Jenis penilaian gagal ditambahkan. Periksa apakah nama sudah ada.",
    );
  revalidatePath("/dashboard/penilaian");
}

async function editAssessmentTypeImpl(formData: FormData) {
  const { supabase } = await staffClient(["admin_system"]);
  const eventId = String(formData.get("eventId") ?? "");
  const stage = String(formData.get("stage") ?? "");
  const typeId = String(formData.get("typeId") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  if (
    !uuidPattern.test(eventId) ||
    !["screening", "training", "follow_up"].includes(stage) ||
    !uuidPattern.test(typeId) ||
    name.length < 2 ||
    name.length > 80
  )
    throw new Error("Nama jenis penilaian tidak valid.");
  const { data: type } = await supabase
    .from("rubric_assessment_types")
    .select("id, name")
    .eq("id", typeId)
    .eq("event_id", eventId)
    .eq("stage", stage)
    .maybeSingle();
  if (!type) throw new Error("Jenis penilaian tidak ditemukan pada tahap ini.");
  if (type.name !== name) {
    const { error } = await supabase
      .from("rubric_assessment_types")
      .update({ name })
      .eq("id", typeId);
    if (error)
      throw new Error(
        "Nama jenis penilaian gagal diubah. Periksa apakah nama sudah dipakai jenis lain pada tahap ini.",
      );
  }
  revalidatePath("/dashboard/penilaian");
  revalidatePath("/dashboard/observasi");
  revalidatePath("/dashboard/evaluasi");
  revalidatePath("/dashboard/laporan");
}

async function addAspectImpl(formData: FormData) {
  const { supabase } = await staffClient(["admin_system"]);
  const versionId = String(formData.get("versionId") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const weight = Number(formData.get("weight"));
  if (
    !uuidPattern.test(versionId) ||
    name.length < 2 ||
    name.length > 120 ||
    !Number.isFinite(weight) ||
    weight <= 0 ||
    weight > 100
  )
    throw new Error("Nama atau bobot aspek tidak valid.");
  const { data: aspects } = await supabase
    .from("rubric_aspects")
    .select("position")
    .eq("rubric_version_id", versionId)
    .order("position", { ascending: false })
    .limit(1);
  const { error } = await supabase.from("rubric_aspects").insert({
    rubric_version_id: versionId,
    name,
    weight,
    position: (aspects?.[0]?.position ?? -1) + 1,
  });
  if (error)
    throw new Error(
      "Aspek gagal ditambahkan. Pastikan versi masih berupa draf dan nama tidak duplikat.",
    );
  revalidatePath("/dashboard/penilaian");
}

async function editAspectImpl(formData: FormData) {
  const { supabase } = await staffClient(["admin_system"]);
  const id = String(formData.get("aspectId") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const weight = Number(formData.get("weight"));
  if (
    !uuidPattern.test(id) ||
    name.length < 2 ||
    name.length > 120 ||
    !Number.isFinite(weight) ||
    weight <= 0 ||
    weight > 100
  )
    throw new Error("Nama atau bobot aspek tidak valid.");
  const { error } = await supabase
    .from("rubric_aspects")
    .update({ name, weight })
    .eq("id", id);
  if (error)
    throw new Error(
      "Perubahan aspek gagal disimpan. Versi harus masih berupa draf.",
    );
  revalidatePath("/dashboard/penilaian");
}

async function addIndicatorImpl(formData: FormData) {
  const { supabase } = await staffClient(["admin_system"]);
  const aspectId = String(formData.get("aspectId") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const target = String(formData.get("target") ?? "").trim();
  const weight = Number(formData.get("weight"));
  const scoreDescriptors = readScoreDescriptors(formData);
  if (
    !uuidPattern.test(aspectId) ||
    name.length < 2 ||
    name.length > 200 ||
    target.length > 300 ||
    !Number.isFinite(weight) ||
    weight <= 0 ||
    weight > 100 ||
    !scoreDescriptors
  )
    throw new Error(
      "Isi nama, bobot, target, dan uraian perilaku skor 1–5 dengan benar.",
    );
  const { data: indicators } = await supabase
    .from("rubric_indicators")
    .select("position")
    .eq("aspect_id", aspectId)
    .order("position", { ascending: false })
    .limit(1);
  const { data: indicator, error } = await supabase
    .from("rubric_indicators")
    .insert({
      aspect_id: aspectId,
      name,
      target: target || null,
      weight,
      position: (indicators?.[0]?.position ?? -1) + 1,
      score_descriptors: scoreDescriptors,
    })
    .select("id")
    .single();
  if (error || !indicator)
    throw new Error(
      "Indikator gagal ditambahkan. Pastikan versinya masih draf dan nama tidak duplikat.",
    );
  const { error: mappingError } = await supabase
    .from("rubric_indicator_aspects")
    .insert({ indicator_id: indicator.id, aspect_id: aspectId, weight });
  if (mappingError) {
    await supabase.from("rubric_indicators").delete().eq("id", indicator.id);
    throw new Error("Pemetaan indikator ke aspek gagal disimpan.");
  }
  revalidatePath("/dashboard/penilaian");
}

async function editIndicatorImpl(formData: FormData) {
  const { supabase } = await staffClient(["admin_system"]);
  const id = String(formData.get("indicatorId") ?? "");
  const mappingId = String(formData.get("mappingId") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const target = String(formData.get("target") ?? "").trim();
  const weight = Number(formData.get("weight"));
  const scoreDescriptors = readScoreDescriptors(formData);
  if (
    !uuidPattern.test(id) ||
    !uuidPattern.test(mappingId) ||
    name.length < 2 ||
    name.length > 200 ||
    target.length > 300 ||
    !Number.isFinite(weight) ||
    weight <= 0 ||
    weight > 100 ||
    !scoreDescriptors
  )
    throw new Error(
      "Periksa nama, target, bobot pemetaan, dan uraian skor 1–5.",
    );
  const { error } = await supabase
    .from("rubric_indicators")
    .update({
      name,
      target: target || null,
      score_descriptors: scoreDescriptors,
    })
    .eq("id", id);
  const { error: mappingError } = await supabase
    .from("rubric_indicator_aspects")
    .update({ weight })
    .eq("id", mappingId)
    .eq("indicator_id", id);
  if (error || mappingError)
    throw new Error(
      "Perubahan indikator gagal disimpan. Versi harus masih berupa draf.",
    );
  revalidatePath("/dashboard/penilaian");
}

async function linkIndicatorToAspectImpl(formData: FormData) {
  const { supabase } = await staffClient(["admin_system"]);
  const indicatorId = String(formData.get("indicatorId") ?? "");
  const aspectId = String(formData.get("aspectId") ?? "");
  const weight = Number(formData.get("weight"));
  if (
    !uuidPattern.test(indicatorId) ||
    !uuidPattern.test(aspectId) ||
    !Number.isFinite(weight) ||
    weight <= 0 ||
    weight > 100
  )
    throw new Error("Aspek atau bobot pemetaan tidak valid.");
  const { error } = await supabase
    .from("rubric_indicator_aspects")
    .insert({ indicator_id: indicatorId, aspect_id: aspectId, weight });
  if (error)
    throw new Error(
      "Pemetaan gagal. Pastikan indikator dan aspek berada pada versi draf yang sama dan belum dipetakan.",
    );
  revalidatePath("/dashboard/penilaian");
}

async function unlinkIndicatorFromAspectImpl(formData: FormData) {
  const { supabase } = await staffClient(["admin_system"]);
  const mappingId = String(formData.get("mappingId") ?? "");
  const indicatorId = String(formData.get("indicatorId") ?? "");
  if (!uuidPattern.test(mappingId) || !uuidPattern.test(indicatorId))
    throw new Error("Pemetaan indikator tidak valid.");
  const { data: mappings, error: readError } = await supabase
    .from("rubric_indicator_aspects")
    .select("id")
    .eq("indicator_id", indicatorId);
  if (
    readError ||
    !mappings ||
    mappings.length <= 1 ||
    !mappings.some((mapping) => mapping.id === mappingId)
  )
    throw new Error(
      "Setiap indikator harus tetap terhubung ke sedikitnya satu aspek.",
    );
  const { error } = await supabase
    .from("rubric_indicator_aspects")
    .delete()
    .eq("id", mappingId)
    .eq("indicator_id", indicatorId);
  if (error)
    throw new Error(
      "Pemetaan indikator gagal dilepas. Pastikan rubrik masih berupa draf.",
    );
  revalidatePath("/dashboard/penilaian");
}

async function removeDraftIndicatorMappingImpl(formData: FormData) {
  const { supabase } = await staffClient(["admin_system"]);
  const mappingId = String(formData.get("mappingId") ?? "");
  const indicatorId = String(formData.get("indicatorId") ?? "");
  if (!uuidPattern.test(mappingId) || !uuidPattern.test(indicatorId))
    throw new Error("Pemetaan indikator tidak valid.");
  const { data: mapping } = await supabase
    .from("rubric_indicator_aspects")
    .select("id,aspect_id")
    .eq("id", mappingId)
    .eq("indicator_id", indicatorId)
    .maybeSingle();
  const { data: indicator } = await supabase
    .from("rubric_indicators")
    .select("id,aspect_id")
    .eq("id", indicatorId)
    .maybeSingle();
  const { data: aspect } = mapping
    ? await supabase
        .from("rubric_aspects")
        .select("id,rubric_version_id")
        .eq("id", mapping.aspect_id)
        .maybeSingle()
    : { data: null };
  if (!mapping || !indicator || !aspect || aspect.rubric_version_id === null)
    throw new Error("Indikator tidak ditemukan pada rubrik.");
  const { data: version } = await supabase
    .from("rubric_versions")
    .select("id,status")
    .eq("id", aspect.rubric_version_id)
    .eq("status", "draft")
    .maybeSingle();
  if (!version)
    throw new Error("Indikator hanya dapat dihapus dari versi draf.");
  const { error } = await supabase
    .from("rubric_indicator_aspects")
    .delete()
    .eq("id", mappingId);
  if (error) throw new Error("Indikator gagal dilepas dari aspek.");
  const { data: remaining } = await supabase
    .from("rubric_indicator_aspects")
    .select("id")
    .eq("indicator_id", indicatorId)
    .limit(1);
  if (!remaining?.length) {
    const { error: deleteError } = await supabase
      .from("rubric_indicators")
      .delete()
      .eq("id", indicatorId);
    if (deleteError)
      throw new Error(
        "Indikator tidak dapat dihapus karena masih dipakai data lain.",
      );
  }
  revalidatePath("/dashboard/penilaian");
}

async function removeDraftAspectImpl(formData: FormData) {
  const { supabase } = await staffClient(["admin_system"]);
  const aspectId = String(formData.get("aspectId") ?? "");
  if (!uuidPattern.test(aspectId)) throw new Error("Aspek tidak valid.");
  const { data: aspect } = await supabase
    .from("rubric_aspects")
    .select("id,rubric_version_id")
    .eq("id", aspectId)
    .maybeSingle();
  const { data: version } = aspect
    ? await supabase
        .from("rubric_versions")
        .select("id,status")
        .eq("id", aspect.rubric_version_id)
        .eq("status", "draft")
        .maybeSingle()
    : { data: null };
  if (!aspect || !version)
    throw new Error("Aspek hanya dapat dihapus dari versi draf.");
  const { data: indicators, error: readError } = await supabase
    .from("rubric_indicators")
    .select("id")
    .eq("aspect_id", aspectId);
  if (readError) throw new Error("Indikator pada aspek gagal diperiksa.");
  for (const indicator of indicators ?? []) {
    const { data: otherLinks } = await supabase
      .from("rubric_indicator_aspects")
      .select("aspect_id,weight")
      .eq("indicator_id", indicator.id)
      .neq("aspect_id", aspectId)
      .limit(1);
    if (otherLinks?.length) {
      const { error } = await supabase
        .from("rubric_indicators")
        .update({
          aspect_id: otherLinks[0].aspect_id,
          weight: otherLinks[0].weight,
        })
        .eq("id", indicator.id);
      if (error)
        throw new Error(
          "Indikator multi-aspek gagal dipindahkan sebelum aspek dihapus.",
        );
    } else {
      const { error } = await supabase
        .from("rubric_indicators")
        .delete()
        .eq("id", indicator.id);
      if (error)
        throw new Error("Indikator masih digunakan dan tidak dapat dihapus.");
    }
  }
  const { error } = await supabase
    .from("rubric_aspects")
    .delete()
    .eq("id", aspectId);
  if (error) throw new Error("Aspek gagal dihapus dari draf.");
  revalidatePath("/dashboard/penilaian");
}

async function activateRubricImpl(formData: FormData) {
  const { supabase } = await staffClient(["admin_system"]);
  const versionId = String(formData.get("versionId") ?? "");
  const { data: aspects, error } = await supabase
    .from("rubric_aspects")
    .select(
      "id, weight, rubric_indicator_aspects(id, weight, rubric_indicators(id, score_descriptors))",
    )
    .eq("rubric_version_id", versionId);
  if (error || !aspects?.length)
    throw new Error(
      "Tambahkan aspek dan indikator sebelum mengaktifkan rubrik.",
    );
  const activationError = validateRubricForActivation(aspects);
  if (activationError) throw new Error(activationError);
  const { data: version } = await supabase
    .from("rubric_versions")
    .select("event_id, stage, material_id, assessment_type_id")
    .eq("id", versionId)
    .eq("status", "draft")
    .maybeSingle();
  if (!version) throw new Error("Versi draf tidak ditemukan.");
  let activeQuery = supabase
    .from("rubric_versions")
    .update({ status: "archived" })
    .eq("event_id", version.event_id)
    .eq("stage", version.stage)
    .eq("assessment_type_id", version.assessment_type_id)
    .eq("status", "active");
  activeQuery =
    version.stage === "training"
      ? activeQuery.eq("material_id", version.material_id)
      : activeQuery.is("material_id", null);
  const { error: archiveError } = await activeQuery;
  if (archiveError) throw new Error("Versi aktif sebelumnya gagal diarsipkan.");
  const { error: activateError } = await supabase
    .from("rubric_versions")
    .update({ status: "active" })
    .eq("id", versionId);
  if (activateError) throw new Error("Rubrik gagal diaktifkan.");
  revalidatePath("/dashboard/penilaian");
  revalidatePath("/dashboard/observasi");
  revalidatePath("/dashboard/evaluasi");
  revalidatePath("/dashboard/laporan");
}

export async function createRubricVersion(formData: FormData) {
  await runPenilaianAction(formData, createRubricVersionImpl);
}
export async function copyRubricToMaterials(formData: FormData) {
  await runPenilaianAction(formData, copyRubricToMaterialsImpl);
}
export async function createTrainingMaterial(formData: FormData) {
  await runPenilaianAction(formData, createTrainingMaterialImpl);
}
export async function archiveMaterial(formData: FormData) {
  await runPenilaianAction(formData, archiveMaterialImpl);
}
export async function restoreMaterial(formData: FormData) {
  await runPenilaianAction(formData, restoreMaterialImpl);
}
export async function archiveRubricVersion(formData: FormData) {
  await runPenilaianAction(formData, archiveRubricVersionImpl);
}
export async function restoreRubricVersion(formData: FormData) {
  await runPenilaianAction(formData, restoreRubricVersionImpl);
}
export async function setTrainingMaterialFramework(formData: FormData) {
  await runPenilaianAction(formData, setTrainingMaterialFrameworkImpl);
}
export async function applyFrameworkRubricSelection(formData: FormData) {
  await runPenilaianAction(formData, applyFrameworkRubricSelectionImpl);
}
export async function createAssessmentType(formData: FormData) {
  await runPenilaianAction(formData, createAssessmentTypeImpl);
}

export async function editAssessmentType(formData: FormData) {
  await runPenilaianAction(formData, editAssessmentTypeImpl);
}
export async function addAspect(formData: FormData) {
  await runPenilaianAction(formData, addAspectImpl);
}
export async function editAspect(formData: FormData) {
  await runPenilaianAction(formData, editAspectImpl);
}
export async function addIndicator(formData: FormData) {
  await runPenilaianAction(formData, addIndicatorImpl);
}
export async function editIndicator(formData: FormData) {
  await runPenilaianAction(formData, editIndicatorImpl);
}
export async function linkIndicatorToAspect(formData: FormData) {
  await runPenilaianAction(formData, linkIndicatorToAspectImpl);
}
export async function unlinkIndicatorFromAspect(formData: FormData) {
  await runPenilaianAction(formData, unlinkIndicatorFromAspectImpl);
}
export async function removeDraftIndicatorMapping(formData: FormData) {
  await runPenilaianAction(formData, removeDraftIndicatorMappingImpl);
}
export async function removeDraftAspect(formData: FormData) {
  await runPenilaianAction(formData, removeDraftAspectImpl);
}
export async function activateRubric(formData: FormData) {
  await runPenilaianAction(formData, activateRubricImpl);
}
