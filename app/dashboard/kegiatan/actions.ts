"use server";
import { sessionLoginUrl } from "@/lib/session-login";
import { runAction } from "@/lib/action-error";
import { uuidPattern } from "@/lib/validation";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { assertEventAssignment } from "@/lib/authorization";

const photoBucket = "participant-photos";
const maxPhotoSize = 5 * 1024 * 1024;

async function validatePhoto(file: FormDataEntryValue | null) {
  if (!(file instanceof File) || file.size < 1)
    throw new Error("Pilih foto formal JPG atau PNG.");
  if (file.size > maxPhotoSize) throw new Error("Ukuran foto maksimal 5 MB.");
  const signature = new Uint8Array(await file.slice(0, 8).arrayBuffer());
  const isJpeg =
    file.type === "image/jpeg" &&
    signature[0] === 0xff &&
    signature[1] === 0xd8 &&
    signature[2] === 0xff;
  const isPng =
    file.type === "image/png" &&
    signature[0] === 0x89 &&
    signature[1] === 0x50 &&
    signature[2] === 0x4e &&
    signature[3] === 0x47 &&
    signature[4] === 0x0d &&
    signature[5] === 0x0a &&
    signature[6] === 0x1a &&
    signature[7] === 0x0a;
  if (!isJpeg && !isPng)
    throw new Error("Isi foto harus benar-benar berupa JPG atau PNG.");
  return {
    mimeType: isJpeg ? "image/jpeg" : "image/png",
    extension: isJpeg ? "jpg" : "png",
  };
}

async function uploadParticipantPhoto(
  supabase: Awaited<ReturnType<typeof createClient>>,
  file: FormDataEntryValue | null,
  eventId: string,
  participantId: string,
) {
  if (!(file instanceof File) || file.size === 0) return null;
  const image = await validatePhoto(file);
  const path = `${eventId}/${participantId}/${crypto.randomUUID()}.${image.extension}`;
  const { error } = await supabase.storage
    .from(photoBucket)
    .upload(path, file as File, {
      contentType: image.mimeType,
      cacheControl: "3600",
      upsert: false,
    });
  if (error)
    throw new Error(
      "Foto gagal diunggah. Pastikan migrasi penyimpanan foto sudah dijalankan.",
    );
  return path;
}

async function authorizedActor() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) redirect(await sessionLoginUrl());
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .maybeSingle();
  if (!profile || !["admin_system", "observer"].includes(profile.role ?? ""))
    throw new Error("Akses ditolak.");
  return { supabase, userId, role: profile.role };
}

async function assertEventActive(
  supabase: Awaited<ReturnType<typeof createClient>>,
  eventId: string,
) {
  const { data: event, error } = await supabase
    .from("events")
    .select("archived_at")
    .eq("id", eventId)
    .maybeSingle();
  if (error || !event)
    throw new Error("Kegiatan tidak ditemukan atau akses ditolak.");
  if (event.archived_at)
    throw new Error("Kegiatan sudah diarsipkan. Pulihkan terlebih dahulu.");
}

async function updateEventImpl(formData: FormData) {
  const { supabase, userId, role } = await authorizedActor();
  const id = String(formData.get("id") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const commissariat = String(formData.get("commissariat") ?? "").trim();
  const location = String(formData.get("location") ?? "").trim();
  const theme = String(formData.get("theme") ?? "").trim();
  const organizer = String(formData.get("organizer") ?? "").trim();
  const startsOn = String(formData.get("startsOn") ?? "");
  const endsOn = String(formData.get("endsOn") ?? "");
  const status = String(formData.get("status") ?? "");
  if (
    !uuidPattern.test(id) ||
    (role === "admin_system" && (name.length < 3 || name.length > 120)) ||
    commissariat.length < 2 ||
    commissariat.length > 120 ||
    location.length < 2 ||
    location.length > 160 ||
    theme.length > 200 ||
    organizer.length > 160 ||
    !/^\d{4}-\d{2}-\d{2}$/.test(startsOn) ||
    !/^\d{4}-\d{2}-\d{2}$/.test(endsOn) ||
    endsOn < startsOn ||
    !["planned", "ongoing", "completed"].includes(status)
  )
    throw new Error("Data kegiatan tidak valid.");
  await assertEventAssignment(
    supabase,
    userId,
    role,
    id,
    "mengubah detail kegiatan",
  );
  const updates = {
    commissariat,
    location,
    theme: theme || null,
    organizer: organizer || null,
    starts_on: startsOn,
    ends_on: endsOn,
    status,
    updated_at: new Date().toISOString(),
    ...(role === "admin_system" ? { name } : {}),
  };
  const { error } = await supabase
    .from("events")
    .update(updates)
    .eq("id", id)
    .is("archived_at", null);
  if (error)
    throw new Error(
      "Kegiatan gagal disimpan. Pastikan migrasi Tahap 3 sudah dijalankan.",
    );
  revalidatePath("/dashboard/kegiatan");
  revalidatePath("/dashboard/peserta");
}

async function createEventImpl(formData: FormData) {
  const { supabase, role } = await authorizedActor();
  if (role !== "admin_system")
    throw new Error("Hanya Admin Sistem yang dapat membuat kegiatan baru.");
  const name = String(formData.get("name") ?? "").trim();
  const commissariat = String(formData.get("commissariat") ?? "").trim();
  const location = String(formData.get("location") ?? "").trim();
  const theme = String(formData.get("theme") ?? "").trim();
  const organizer = String(formData.get("organizer") ?? "").trim();
  const startsOn = String(formData.get("startsOn") ?? "");
  const endsOn = String(formData.get("endsOn") ?? "");
  if (
    name.length < 3 ||
    name.length > 120 ||
    commissariat.length < 2 ||
    commissariat.length > 120 ||
    location.length < 2 ||
    location.length > 160 ||
    theme.length > 200 ||
    organizer.length > 160 ||
    !/^\d{4}-\d{2}-\d{2}$/.test(startsOn) ||
    !/^\d{4}-\d{2}-\d{2}$/.test(endsOn) ||
    endsOn < startsOn
  ) {
    redirect("/dashboard/kegiatan?create=invalid");
  }
  const { error } = await supabase.from("events").insert({
    name,
    commissariat,
    location,
    theme: theme || null,
    organizer: organizer || null,
    starts_on: startsOn,
    ends_on: endsOn,
    status: "planned",
  });
  if (error) redirect("/dashboard/kegiatan?create=failed");
  revalidatePath("/dashboard/kegiatan");
  revalidatePath("/dashboard/penilaian");
  revalidatePath("/dashboard/pengajuan");
  redirect("/dashboard/kegiatan?create=success");
}

async function setEventArchived(formData: FormData, archived: boolean) {
  const { supabase, role } = await authorizedActor();
  if (role !== "admin_system")
    throw new Error("Hanya Admin Sistem yang dapat mengarsipkan kegiatan.");
  const id = String(formData.get("id") ?? "");
  if (!uuidPattern.test(id)) throw new Error("Kegiatan tidak valid.");
  const query = supabase
    .from("events")
    .update({ archived_at: archived ? new Date().toISOString() : null })
    .eq("id", id);
  const { error } = await (archived
    ? query.is("archived_at", null)
    : query.not("archived_at", "is", null));
  if (error)
    throw new Error(
      archived ? "Kegiatan gagal diarsipkan." : "Kegiatan gagal dipulihkan.",
    );
  revalidatePath("/dashboard/kegiatan");
}

async function archiveEventImpl(formData: FormData) {
  await setEventArchived(formData, true);
}

async function restoreEventImpl(formData: FormData) {
  await setEventArchived(formData, false);
}

async function addParticipantImpl(formData: FormData) {
  const { supabase, userId, role } = await authorizedActor();
  const eventId = String(formData.get("eventId") ?? "");
  const displayName = String(formData.get("displayName") ?? "").trim();
  const commissariatId = String(formData.get("commissariatId") ?? "");
  const major = String(formData.get("major") ?? "").trim();
  const studentNumber = String(formData.get("studentNumber") ?? "").trim();
  const groupName = String(formData.get("groupName") ?? "").trim();
  const entryYear = Number(formData.get("entryYear"));
  const position = String(formData.get("position") ?? "").trim();
  const photo = formData.get("photo");
  if (
    !uuidPattern.test(eventId) ||
    !uuidPattern.test(commissariatId) ||
    displayName.length < 2 ||
    displayName.length > 120 ||
    major.length < 2 ||
    major.length > 120 ||
    !Number.isInteger(entryYear) ||
    entryYear < 1900 ||
    entryYear > 2100 ||
    position.length > 120 ||
    studentNumber.length > 40 ||
    groupName.length > 100
  )
    throw new Error(
      "Data peserta tidak valid. Periksa nama, Komisariat, NIM, kelompok, jurusan, dan tahun angkatan.",
    );
  const { data: commissariat, error: commissariatError } = await supabase
    .from("commissariats")
    .select("name")
    .eq("id", commissariatId)
    .eq("is_active", true)
    .maybeSingle();
  if (commissariatError || !commissariat)
    throw new Error("Pilih Komisariat yang masih aktif.");
  await assertEventAssignment(
    supabase,
    userId,
    role,
    eventId,
    "mengelola peserta",
  );
  await assertEventActive(supabase, eventId);
  // Peringatan duplikat (bukan penolakan): nama sama pada komisariat sama
  // dalam satu kegiatan memicu langkah konfirmasi; pengiriman ulang dengan
  // acknowledgeDuplicate=1 tetap disimpan karena bisa jadi orang berbeda.
  if (formData.get("acknowledgeDuplicate") !== "1") {
    const escaped = displayName.replace(/[%_\\]/g, "\\$&");
    const { data: duplicates } = await supabase
      .from("participants")
      .select("id")
      .eq("event_id", eventId)
      .eq("commissariat_id", commissariatId)
      .ilike("display_name", escaped)
      .limit(1);
    if (duplicates?.length) {
      redirect(`/dashboard/peserta?duplicate=1&eventId=${eventId}`);
    }
  }
  const participantId = crypto.randomUUID();
  const photoPath = await uploadParticipantPhoto(
    supabase,
    photo,
    eventId,
    participantId,
  );
  const { error } = await supabase.from("participants").insert({
    id: participantId,
    event_id: eventId,
    display_name: displayName,
    commissariat: commissariat.name,
    commissariat_id: commissariatId,
    student_number: studentNumber || null,
    group_name: groupName || null,
    major,
    entry_year: entryYear,
    position: position || null,
    photo_path: photoPath,
  });
  if (error) {
    if (photoPath) await supabase.storage.from(photoBucket).remove([photoPath]);
    throw new Error(
      "Peserta gagal disimpan. Pastikan migrasi profil peserta sudah dijalankan.",
    );
  }
  revalidatePath("/dashboard/kegiatan");
  revalidatePath("/dashboard/peserta");
}

async function editParticipantImpl(formData: FormData) {
  const { supabase, userId, role } = await authorizedActor();
  const participantId = String(formData.get("participantId") ?? "");
  const displayName = String(formData.get("displayName") ?? "").trim();
  const commissariatId = String(formData.get("commissariatId") ?? "");
  const major = String(formData.get("major") ?? "").trim();
  const studentNumber = String(formData.get("studentNumber") ?? "").trim();
  const groupName = String(formData.get("groupName") ?? "").trim();
  const entryYear = Number(formData.get("entryYear"));
  const position = String(formData.get("position") ?? "").trim();
  const photo = formData.get("photo");
  if (
    !uuidPattern.test(participantId) ||
    !uuidPattern.test(commissariatId) ||
    displayName.length < 2 ||
    displayName.length > 120 ||
    major.length < 2 ||
    major.length > 120 ||
    !Number.isInteger(entryYear) ||
    entryYear < 1900 ||
    entryYear > 2100 ||
    position.length > 120 ||
    studentNumber.length > 40 ||
    groupName.length > 100
  )
    throw new Error("Data profil peserta tidak valid.");
  const { data: commissariat, error: commissariatError } = await supabase
    .from("commissariats")
    .select("name")
    .eq("id", commissariatId)
    .eq("is_active", true)
    .maybeSingle();
  if (commissariatError || !commissariat)
    throw new Error("Pilih Komisariat yang masih aktif.");
  const { data: current, error: currentError } = await supabase
    .from("participants")
    .select("id, event_id, photo_path")
    .eq("id", participantId)
    .maybeSingle();
  if (currentError || !current)
    throw new Error("Peserta tidak ditemukan atau akses ditolak.");
  await assertEventAssignment(
    supabase,
    userId,
    role,
    current.event_id,
    "mengelola peserta",
  );
  await assertEventActive(supabase, current.event_id);
  const newPhoto = photo instanceof File && photo.size > 0;
  const newPhotoPath = newPhoto
    ? await uploadParticipantPhoto(
        supabase,
        photo,
        current.event_id,
        participantId,
      )
    : current.photo_path;
  const { error } = await supabase
    .from("participants")
    .update({
      display_name: displayName,
      commissariat: commissariat.name,
      commissariat_id: commissariatId,
      student_number: studentNumber || null,
      group_name: groupName || null,
      major,
      entry_year: entryYear,
      position: position || null,
      photo_path: newPhotoPath,
    })
    .eq("id", participantId);
  if (error) {
    if (newPhoto && newPhotoPath)
      await supabase.storage.from(photoBucket).remove([newPhotoPath]);
    throw new Error("Perubahan profil peserta gagal disimpan.");
  }
  if (newPhoto && current.photo_path)
    await supabase.storage.from(photoBucket).remove([current.photo_path]);
  revalidatePath("/dashboard/kegiatan");
  revalidatePath("/dashboard/peserta");
}

async function removeParticipantImpl(formData: FormData) {
  const { supabase, userId, role } = await authorizedActor();
  const participantId = String(formData.get("participantId") ?? "");
  if (!uuidPattern.test(participantId))
    throw new Error("ID peserta tidak valid.");
  const { data: current } = await supabase
    .from("participants")
    .select("event_id, photo_path")
    .eq("id", participantId)
    .maybeSingle();
  if (!current) throw new Error("Peserta tidak ditemukan atau akses ditolak.");
  await assertEventAssignment(
    supabase,
    userId,
    role,
    current.event_id,
    "mengelola peserta",
  );
  await assertEventActive(supabase, current.event_id);
  const { error } = await supabase
    .from("participants")
    .delete()
    .eq("id", participantId);
  if (error) throw new Error("Peserta gagal dihapus.");
  if (current?.photo_path)
    await supabase.storage.from(photoBucket).remove([current.photo_path]);
  revalidatePath("/dashboard/kegiatan");
  revalidatePath("/dashboard/peserta");
}

export async function updateEvent(formData: FormData) {
  return runAction(
    "/dashboard/kegiatan",
    formData,
    (data) => updateEventImpl(data),
    ["id", "eventId", "archived"],
  );
}

export async function createEvent(formData: FormData) {
  return runAction(
    "/dashboard/kegiatan",
    formData,
    (data) => createEventImpl(data),
    ["id", "eventId", "archived"],
  );
}

export async function archiveEvent(formData: FormData) {
  return runAction(
    "/dashboard/kegiatan",
    formData,
    (data) => archiveEventImpl(data),
    ["id", "eventId", "archived"],
  );
}

export async function restoreEvent(formData: FormData) {
  return runAction(
    "/dashboard/kegiatan",
    formData,
    (data) => restoreEventImpl(data),
    ["id", "eventId", "archived"],
  );
}

export async function addParticipant(formData: FormData) {
  return runAction(
    "/dashboard/kegiatan",
    formData,
    (data) => addParticipantImpl(data),
    ["id", "eventId", "archived"],
  );
}

export async function editParticipant(formData: FormData) {
  return runAction(
    "/dashboard/kegiatan",
    formData,
    (data) => editParticipantImpl(data),
    ["id", "eventId", "archived"],
  );
}

export async function removeParticipant(formData: FormData) {
  return runAction(
    "/dashboard/kegiatan",
    formData,
    (data) => removeParticipantImpl(data),
    ["id", "eventId", "archived"],
  );
}
