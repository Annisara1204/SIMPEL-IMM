export type AssessmentTypeScope = {
  material_id?: string | null;
};

/**
 * Jenis tanpa materi berlaku di semua materi. Jenis dengan materi hanya
 * berlaku pada materi itu, dan hanya pada tahap training.
 */
export function assessmentTypeAppliesToMaterial(
  type: AssessmentTypeScope,
  stage: string,
  materialId: string | null | undefined,
): boolean {
  if (!type.material_id) return true;
  return (
    stage === "training" &&
    materialId != null &&
    type.material_id === materialId
  );
}
