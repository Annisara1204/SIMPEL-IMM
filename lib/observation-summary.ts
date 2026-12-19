/**
 * Ringkasan baca-saja Observasi. Semua fungsi di sini murni: menerima baris
 * yang sudah lolos RLS dari server dan mengembalikan hitungan/tampilan tanpa
 * membuat rata-rata baru. Nilai kolektif tetap di halaman Evaluasi Kolektif.
 */

export type ObservationPeerAccess = {
  canReadPeerRatings: boolean;
  assignmentCoverage: "full" | "partial";
};

/**
 * Cermin aturan RLS baca Observasi tanpa menambah akses:
 * - Admin Sistem dan koordinator (is_assessment_moderator) membaca semua baris.
 * - Observer membaca rekan lewat can_read_observation_peer, tetapi hanya
 *   penugasan Observer miliknya sendiri yang terbaca (coverage partial).
 * - Instruktur non-koordinator (mis. IoT/Vice IoT) hanya membaca barisnya sendiri.
 */
export function observationPeerAccess(input: {
  role: string | null | undefined;
  isEventModerator: boolean;
}): ObservationPeerAccess {
  const canReadPeerRatings =
    input.role === "admin_system" ||
    input.role === "observer" ||
    (input.role === "instruktur" && input.isEventModerator);
  return {
    canReadPeerRatings,
    assignmentCoverage: input.role === "observer" ? "partial" : "full",
  };
}

export type ObservationSubmissionDisplayStatus =
  "not_started" | "draft" | "submitted" | "finalized" | "unknown";

export type ObservationRatingLike = {
  participant_id: string;
  indicator_id: string;
  observer_id: string;
  observer_name?: string | null;
  score: number | null;
  response_status: string;
  evidence?: string | null;
  revision?: number | null;
  updated_at?: string | null;
};

export type ObservationSubmissionLike = {
  participant_id: string;
  observer_id: string;
  status: string;
};

export type RatingCountSummary = {
  totalIndicators: number;
  scored: number;
  notObserved: number;
  evidenceOnly: number;
  unrated: number;
  unfilled: number;
  hasAnyEntry: boolean;
};

export type AssessorKind = "observer" | "instruktur" | "unknown";

export type AssessorSummary = {
  assessorId: string;
  name: string;
  kind: AssessorKind;
  submissionStatus: ObservationSubmissionDisplayStatus;
  counts: RatingCountSummary;
};

export type ParticipantAssessorSummary = {
  own: AssessorSummary;
  peers: AssessorSummary[];
  peersVisible: boolean;
};

export type SubmissionProgress = {
  kind: "ratio" | "hidden";
  basis: "assigned" | "visible" | "hidden";
  submittedCount: number;
  expectedCount: number;
};

export function normalizeObservationSubmissionStatus(
  status: string | null | undefined,
): ObservationSubmissionDisplayStatus {
  if (
    status === "not_started" ||
    status === "draft" ||
    status === "submitted" ||
    status === "finalized"
  )
    return status;
  if (status === null || status === undefined || status === "")
    return "not_started";
  return "unknown";
}

export function observationSubmissionStatusLabel(
  status: string | null | undefined,
): string {
  switch (normalizeObservationSubmissionStatus(status)) {
    case "not_started":
      return "Belum mulai";
    case "draft":
      return "Draf";
    case "submitted":
      return "Sudah dikirim";
    case "finalized":
      return "Final";
    default:
      return "Status belum dikenal";
  }
}

export function observationSubmissionBadgeClass(
  status: string | null | undefined,
): string {
  switch (normalizeObservationSubmissionStatus(status)) {
    case "submitted":
      return "badge badge--success";
    case "finalized":
      return "badge badge--finalized";
    case "draft":
      return "badge badge--warning";
    default:
      return "badge badge--neutral";
  }
}

export function observationRatingKey(
  rating: Pick<
    ObservationRatingLike,
    "participant_id" | "observer_id" | "indicator_id"
  >,
): string {
  return `${rating.participant_id}:${rating.observer_id}:${rating.indicator_id}`;
}

/**
 * Hitung indikator per penilai untuk satu peserta. `scored` hanya untuk baris
 * berstatus scored; unrated dan N/O tidak pernah dihitung sebagai skor 0.
 * Empat kelompok berikut mempartisi seluruh indikator:
 * scored + N/O + bukti tanpa skor + belum diisi = total indikator.
 */
export function summarizeAssessorRatings(
  ratings: readonly ObservationRatingLike[],
  observerId: string,
  participantId: string,
  indicatorIds: ReadonlySet<string>,
): RatingCountSummary {
  const byIndicator = new Map<string, ObservationRatingLike>();
  for (const rating of ratings) {
    if (
      rating.observer_id !== observerId ||
      rating.participant_id !== participantId ||
      !indicatorIds.has(rating.indicator_id)
    )
      continue;
    const previous = byIndicator.get(rating.indicator_id);
    if (previous && (previous.revision ?? 0) > (rating.revision ?? 0)) continue;
    byIndicator.set(rating.indicator_id, rating);
  }
  let scored = 0;
  let notObserved = 0;
  let evidenceOnly = 0;
  let unratedEmpty = 0;
  for (const rating of byIndicator.values()) {
    if (rating.response_status === "scored") scored++;
    else if (rating.response_status === "not_observed") notObserved++;
    else if ((rating.evidence ?? "").trim()) evidenceOnly++;
    else unratedEmpty++;
  }
  const unrated = evidenceOnly + unratedEmpty;
  const unfilled = Math.max(
    0,
    indicatorIds.size - scored - notObserved - evidenceOnly,
  );
  return {
    totalIndicators: indicatorIds.size,
    scored,
    notObserved,
    evidenceOnly,
    unrated,
    unfilled,
    hasAnyEntry: scored + notObserved + evidenceOnly > 0,
  };
}

function assessorKind(
  assessorId: string,
  observerIds: ReadonlySet<string>,
  instructorIds: ReadonlySet<string>,
): AssessorKind {
  if (observerIds.has(assessorId)) return "observer";
  if (instructorIds.has(assessorId)) return "instruktur";
  return "unknown";
}

function assessorName(
  assessorId: string,
  ratings: readonly ObservationRatingLike[],
  knownNames: Readonly<Record<string, string | null | undefined>> | undefined,
  kind: AssessorKind,
): string {
  const known = knownNames?.[assessorId]?.trim();
  if (known) return known;
  const fromRating = ratings
    .find(
      (rating) =>
        rating.observer_id === assessorId &&
        (rating.observer_name ?? "").trim() !== "",
    )
    ?.observer_name?.trim();
  if (fromRating) return fromRating;
  if (kind === "observer") return "Observer";
  if (kind === "instruktur") return "Instruktur";
  return "Penilai lain";
}

function submissionStatusFor(
  participantId: string,
  assessorId: string,
  submissions: readonly ObservationSubmissionLike[],
): ObservationSubmissionDisplayStatus {
  const row = submissions.find(
    (submission) =>
      submission.participant_id === participantId &&
      submission.observer_id === assessorId,
  );
  return row ? normalizeObservationSubmissionStatus(row.status) : "not_started";
}

function buildAssessorSummary(
  assessorId: string,
  input: {
    participantId: string;
    indicatorIds: ReadonlySet<string>;
    ratings: readonly ObservationRatingLike[];
    submissions: readonly ObservationSubmissionLike[];
    observerIds: ReadonlySet<string>;
    instructorIds: ReadonlySet<string>;
    knownNames?: Readonly<Record<string, string | null | undefined>>;
  },
): AssessorSummary {
  const kind = assessorKind(assessorId, input.observerIds, input.instructorIds);
  return {
    assessorId,
    name: assessorName(assessorId, input.ratings, input.knownNames, kind),
    kind,
    submissionStatus: submissionStatusFor(
      input.participantId,
      assessorId,
      input.submissions,
    ),
    counts: summarizeAssessorRatings(
      input.ratings,
      assessorId,
      input.participantId,
      input.indicatorIds,
    ),
  };
}

export function buildParticipantAssessorSummary(input: {
  currentUserId: string;
  participantId: string;
  indicatorIds: ReadonlySet<string>;
  ratings: readonly ObservationRatingLike[];
  submissions: readonly ObservationSubmissionLike[];
  assignedObserverIds?: readonly string[];
  assignedInstructorIds?: readonly string[];
  knownNames?: Readonly<Record<string, string | null | undefined>>;
  canReadPeerRatings: boolean;
}): ParticipantAssessorSummary {
  const observerIds = new Set(
    (input.assignedObserverIds ?? []).filter(Boolean),
  );
  const instructorIds = new Set(
    (input.assignedInstructorIds ?? []).filter(Boolean),
  );
  const shared = {
    participantId: input.participantId,
    indicatorIds: input.indicatorIds,
    ratings: input.ratings,
    submissions: input.submissions,
    observerIds,
    instructorIds,
    knownNames: input.knownNames,
  };
  const own = buildAssessorSummary(input.currentUserId, shared);
  if (!input.canReadPeerRatings) return { own, peers: [], peersVisible: false };
  const peerIds = new Set<string>();
  for (const id of observerIds) if (id !== input.currentUserId) peerIds.add(id);
  for (const id of instructorIds)
    if (id !== input.currentUserId) peerIds.add(id);
  for (const rating of input.ratings) {
    if (
      rating.participant_id === input.participantId &&
      rating.observer_id !== input.currentUserId
    )
      peerIds.add(rating.observer_id);
  }
  for (const submission of input.submissions) {
    if (
      submission.participant_id === input.participantId &&
      submission.observer_id !== input.currentUserId
    )
      peerIds.add(submission.observer_id);
  }
  const peers = [...peerIds]
    .filter(Boolean)
    .map((id) => buildAssessorSummary(id, shared))
    .sort((a, b) => a.name.localeCompare(b.name, "id-ID"));
  return { own, peers, peersVisible: true };
}

/**
 * Hitung kiriman dengan himpunan pembilang dan penyebut yang sama.
 * - full (Admin/koordinator/Instruktur): penugasan Observer + Instruktur terbaca.
 * - partial (Observer): hanya penugasan sendiri yang terbaca; penyebut memakai
 *   penilai yang barisnya dapat dibaca.
 * - hidden (Instruktur non-koordinator): baris kiriman rekan tidak terbaca RLS,
 *   jadi rasio tidak ditampilkan sama sekali.
 */
export function summarizeSubmissionProgress(input: {
  participantId: string;
  currentUserId: string;
  assignmentCoverage: "full" | "partial";
  canReadPeerSubmissions: boolean;
  assignedObserverIds?: readonly string[];
  assignedInstructorIds?: readonly string[];
  /** Penilai yang baris nilainya terlihat, walau tanpa baris submission. */
  visibleRatingObserverIds?: readonly string[];
  visibleSubmissions: readonly ObservationSubmissionLike[];
}): SubmissionProgress {
  if (!input.canReadPeerSubmissions)
    return {
      kind: "hidden",
      basis: "hidden",
      submittedCount: 0,
      expectedCount: 0,
    };
  const cohort = new Set<string>();
  if (input.assignmentCoverage === "full") {
    for (const id of input.assignedObserverIds ?? []) cohort.add(id);
    for (const id of input.assignedInstructorIds ?? []) cohort.add(id);
  } else {
    cohort.add(input.currentUserId);
    for (const id of input.assignedObserverIds ?? []) cohort.add(id);
  }
  for (const observerId of input.visibleRatingObserverIds ?? [])
    if (observerId) cohort.add(observerId);
  for (const submission of input.visibleSubmissions)
    if (submission.observer_id) cohort.add(submission.observer_id);
  cohort.delete("");
  const submitted = new Set<string>();
  for (const submission of input.visibleSubmissions) {
    if (
      submission.participant_id === input.participantId &&
      cohort.has(submission.observer_id) &&
      (submission.status === "submitted" || submission.status === "finalized")
    )
      submitted.add(submission.observer_id);
  }
  return {
    kind: "ratio",
    basis: input.assignmentCoverage === "full" ? "assigned" : "visible",
    submittedCount: submitted.size,
    expectedCount: cohort.size,
  };
}

export function submissionProgressLabel(progress: SubmissionProgress): string {
  if (progress.kind === "hidden")
    return "Status kiriman penilai lain tidak terlihat untuk subrole Anda";
  if (progress.basis === "assigned")
    return `${progress.submittedCount} dari ${progress.expectedCount} penilai yang ditugaskan sudah mengirim penilaian`;
  return `${progress.submittedCount} dari ${progress.expectedCount} penilai yang datanya terlihat sudah mengirim penilaian`;
}

export function submissionProgressNote(
  progress: SubmissionProgress,
): string | null {
  if (progress.kind === "hidden")
    return "Server hanya mengembalikan status kiriman milik Anda; ini batas hak akses, bukan berarti penilai lain belum mengisi.";
  if (progress.basis === "visible")
    return "Penugasan penilai lain tidak terlihat untuk peran Observer; angka dihitung dari data yang dapat dibaca.";
  return null;
}

export function startedAssessorNames(
  ratings: readonly ObservationRatingLike[],
  knownNames?: Readonly<Record<string, string | null | undefined>>,
): string[] {
  const names = new Map<string, string>();
  for (const rating of ratings) {
    const id = rating.observer_id;
    if (!id || names.has(id)) continue;
    const known = knownNames?.[id]?.trim();
    const fromRow = (rating.observer_name ?? "").trim();
    names.set(id, known || fromRow || "Penilai");
  }
  return [...names.values()].sort((a, b) => a.localeCompare(b, "id-ID"));
}

export function parseObservationRatingRealtimeRow(
  row: Record<string, unknown> | null | undefined,
): ObservationRatingLike | null {
  if (
    !row ||
    typeof row.participant_id !== "string" ||
    typeof row.indicator_id !== "string" ||
    typeof row.observer_id !== "string" ||
    typeof row.response_status !== "string"
  )
    return null;
  return {
    participant_id: row.participant_id,
    indicator_id: row.indicator_id,
    observer_id: row.observer_id,
    observer_name:
      typeof row.observer_name === "string" ? row.observer_name : null,
    score: typeof row.score === "number" ? row.score : null,
    response_status: row.response_status,
    evidence: typeof row.evidence === "string" ? row.evidence : "",
    revision: typeof row.revision === "number" ? row.revision : 0,
    updated_at: typeof row.updated_at === "string" ? row.updated_at : null,
  };
}

/**
 * Gabungkan data server dengan override realtime. Override hanya menang bila
 * revisinya lebih baru; data props server yang lebih baru tidak tertimpa event
 * lama.
 */
export function mergeRatingOverrides(
  serverRatings: readonly ObservationRatingLike[],
  overrides: Readonly<Record<string, ObservationRatingLike>>,
): ObservationRatingLike[] {
  const byKey = new Map<string, ObservationRatingLike>();
  for (const rating of serverRatings)
    byKey.set(observationRatingKey(rating), rating);
  for (const [key, override] of Object.entries(overrides)) {
    const server = byKey.get(key);
    if ((override.revision ?? 0) > (server?.revision ?? 0))
      byKey.set(key, override);
  }
  return [...byKey.values()];
}

export function mergeRatingRealtimeUpdate(
  serverRatings: readonly ObservationRatingLike[],
  overrides: Record<string, ObservationRatingLike>,
  incoming: ObservationRatingLike,
): Record<string, ObservationRatingLike> {
  const key = observationRatingKey(incoming);
  const server = serverRatings.find(
    (rating) => observationRatingKey(rating) === key,
  );
  const existing = overrides[key];
  const latestRevision = Math.max(
    server?.revision ?? 0,
    existing?.revision ?? 0,
  );
  if ((incoming.revision ?? 0) <= latestRevision) return overrides;
  return { ...overrides, [key]: incoming };
}
