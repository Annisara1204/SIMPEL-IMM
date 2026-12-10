/**
 * Resolusi lapisan tampilan untuk nama materi.
 *
 * Tiga bentuk yang dulu tercampur:
 * - nama materi per kegiatan (`rubric_materials.name`, mis. "AIK",
 *   "Al-Islam Kemuhammadiyahan") — ini yang harus tampil;
 * - awalan versi pada label beku snapshot lama (mis. "Pelatihan v1 · AIK",
 *   dibuat `labelOf` lama di `lib/material-recap.ts`) — dibuang saat render,
 *   `snapshot_data` lama tidak pernah ditulis ulang;
 * - label posisional (`Materi 1`, `M1`) dan kunci sesi mentah
 *   (`session:<rubric_version_id>`, UUID) — bukan nama, jangan ditampilkan
 *   sebagai label materi.
 */
export const MATERIAL_NAME_FALLBACK = "Nama materi belum tercatat";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Versi rubrik dari kunci cakupan `session:<uuid>`; null bila bukan sesi. */
export function versionIdFromScopeKey(scopeKey?: string | null): string | null {
  if (!scopeKey) return null;
  const match = scopeKey.trim().match(/^session:(.+)$/);
  return match ? match[1] : null;
}

/**
 * Nama materi bersih dari label apa pun bentuknya. Mengembalikan "" bila
 * label tidak memuat nama (kosong, hanya posisi `Materi 1`/`M1`, hanya
 * `session:<uuid>`, atau hanya UUID), supaya pemanggil bisa memakai
 * fallback yang jujur daripada menampilkan kode.
 */
export function cleanMaterialLabel(label?: string | null): string {
  let value = (label ?? "").trim().replace(/\s+/g, " ");
  if (!value) return "";
  value = value
    .replace(
      /^(pelatihan|screening|rencana tindak lanjut)\s+v\d+\s*[·\-–—:=]\s*/i,
      "",
    )
    .replace(/^v\d+\s*[·\-–—:=]\s*/i, "")
    .replace(/^materi\s+\d+\s*[-–—:=]\s*/i, "")
    .replace(/^m\d+\s*[-–—:=]\s*/i, "");
  if (!value) return "";
  if (/^(materi\s+\d+|m\d+|session:.+|cross_session)$/i.test(value)) return "";
  if (UUID_PATTERN.test(value)) return "";
  return value.trim();
}

export function materialLabelOrFallback(
  label?: string | null,
  fallback: string = MATERIAL_NAME_FALLBACK,
): string {
  return cleanMaterialLabel(label) || fallback;
}

/**
 * Nama materi saat ini untuk satu versi rubrik. Urutan: nama per kegiatan
 * terkini (`rubric_materials.name` yang dipetakan dari `versionId`), lalu
 * label beku yang sudah dibersihkan, lalu fallback jujur.
 */
export function resolveMaterialLabel(input: {
  versionId?: string | null;
  label?: string | null;
  nameByVersionId?: Record<string, string>;
}): string {
  const current = input.versionId
    ? cleanMaterialLabel(input.nameByVersionId?.[input.versionId])
    : "";
  if (current) return current;
  return materialLabelOrFallback(input.label);
}
