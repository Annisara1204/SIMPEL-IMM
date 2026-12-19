import assert from "node:assert/strict";
import test from "node:test";
import {
  buildParticipantAssessorSummary,
  mergeRatingOverrides,
  mergeRatingRealtimeUpdate,
  normalizeObservationSubmissionStatus,
  observationSubmissionBadgeClass,
  observationSubmissionStatusLabel,
  observationPeerAccess,
  observationRatingKey,
  parseObservationRatingRealtimeRow,
  startedAssessorNames,
  submissionProgressLabel,
  submissionProgressNote,
  summarizeAssessorRatings,
  summarizeSubmissionProgress,
  type ObservationRatingLike,
  type ObservationSubmissionLike,
} from "../lib/observation-summary.ts";

function rating(
  overrides: Partial<ObservationRatingLike> &
    Pick<
      ObservationRatingLike,
      "participant_id" | "indicator_id" | "observer_id"
    >,
): ObservationRatingLike {
  return {
    observer_name: "Observer Uji",
    score: null,
    response_status: "unrated",
    evidence: "",
    revision: 1,
    updated_at: null,
    ...overrides,
  };
}

function submission(
  overrides: Partial<ObservationSubmissionLike> &
    Pick<ObservationSubmissionLike, "participant_id" | "observer_id">,
): ObservationSubmissionLike {
  return { status: "submitted", ...overrides };
}

test("reproduksi data Observer 27 baris: 14 scored, 13 unrated, 11 bukti, 10 submitted, 1 draft", () => {
  const indicators = new Set(["i1", "i2", "i3"]);
  const participants = Array.from(
    { length: 11 },
    (_, index) => `p${index + 1}`,
  );
  const observed = "obs-1";
  const ratings: ObservationRatingLike[] = [];
  const submissions: ObservationSubmissionLike[] = [];
  const add = (
    participantId: string,
    indicatorId: string,
    responseStatus: "scored" | "unrated",
    evidence = "",
  ) => {
    ratings.push(
      rating({
        participant_id: participantId,
        indicator_id: indicatorId,
        observer_id: observed,
        response_status: responseStatus,
        score: responseStatus === "scored" ? 4 : null,
        evidence,
      }),
    );
  };
  for (const [index, participantId] of participants.entries()) {
    submissions.push(
      submission({
        participant_id: participantId,
        observer_id: observed,
        status: index === participants.length - 1 ? "draft" : "submitted",
      }),
    );
  }

  // 6 peserta × 3 baris = 18; 4 peserta × 2 baris = 8; 1 peserta × 1 baris = 1.
  add("p1", "i1", "scored");
  add("p1", "i2", "scored");
  add("p1", "i3", "unrated", "bukti 1");
  add("p2", "i1", "scored");
  add("p2", "i2", "scored");
  add("p2", "i3", "unrated", "bukti 2");
  add("p3", "i1", "scored");
  add("p3", "i2", "scored");
  add("p3", "i3", "unrated", "bukti 3");
  add("p4", "i1", "scored");
  add("p4", "i2", "unrated", "bukti 4");
  add("p4", "i3", "unrated", "bukti 5");
  add("p5", "i1", "scored");
  add("p5", "i2", "scored");
  add("p5", "i3", "unrated", "bukti 6");
  add("p6", "i1", "scored");
  add("p6", "i2", "scored");
  add("p6", "i3", "unrated", "bukti 7");
  add("p7", "i1", "scored");
  add("p7", "i2", "unrated", "bukti 8");
  add("p8", "i1", "scored");
  add("p8", "i2", "unrated", "bukti 9");
  add("p9", "i1", "scored");
  add("p9", "i2", "unrated", "bukti 10");
  add("p10", "i1", "unrated", "bukti 11");
  add("p10", "i2", "unrated", "   ");
  add("p11", "i1", "unrated", "");

  assert.equal(ratings.length, 27);
  assert.equal(
    submissions.filter((item) => item.status === "submitted").length,
    10,
  );
  assert.equal(submissions.filter((item) => item.status === "draft").length, 1);

  let scored = 0;
  let notObserved = 0;
  let evidenceOnly = 0;
  let unrated = 0;
  let unfilled = 0;
  for (const participantId of participants) {
    const summary = summarizeAssessorRatings(
      ratings,
      observed,
      participantId,
      indicators,
    );
    assert.equal(
      summary.scored +
        summary.notObserved +
        summary.evidenceOnly +
        summary.unfilled,
      indicators.size,
    );
    scored += summary.scored;
    notObserved += summary.notObserved;
    evidenceOnly += summary.evidenceOnly;
    unrated += summary.unrated;
    unfilled += summary.unfilled;
  }
  assert.equal(scored, 14);
  assert.equal(unrated, 13);
  assert.equal(evidenceOnly, 11);
  assert.equal(notObserved, 0);
  assert.equal(unfilled, 8); // 6 slot tanpa baris + 2 unrated tanpa bukti
});

test("scored, N/O, dan unrated tidak saling dihitung sebagai nol", () => {
  const indicators = new Set(["i1", "i2", "i3", "i4"]);
  const rows: ObservationRatingLike[] = [
    rating({
      participant_id: "p1",
      indicator_id: "i1",
      observer_id: "o1",
      response_status: "scored",
      score: 4,
    }),
    rating({
      participant_id: "p1",
      indicator_id: "i2",
      observer_id: "o1",
      response_status: "not_observed",
      score: null,
      evidence: "tidak hadir",
    }),
    rating({
      participant_id: "p1",
      indicator_id: "i3",
      observer_id: "o1",
      response_status: "unrated",
      score: 0,
      evidence: "  bukti tanpa skor  ",
    }),
    rating({
      participant_id: "p1",
      indicator_id: "i4",
      observer_id: "o1",
      response_status: "unrated",
      score: null,
      evidence: "   ",
    }),
  ];
  const summary = summarizeAssessorRatings(rows, "o1", "p1", indicators);
  assert.deepEqual(summary, {
    totalIndicators: 4,
    scored: 1,
    notObserved: 1,
    evidenceOnly: 1,
    unrated: 2,
    unfilled: 1,
    hasAnyEntry: true,
  });
});

test("ringkasan per penilai mengabaikan baris penilai/peserta/indikator lain dan memakai revisi lebih baru", () => {
  const indicators = new Set(["i1", "i2"]);
  const rows: ObservationRatingLike[] = [
    rating({
      participant_id: "p1",
      indicator_id: "i1",
      observer_id: "o1",
      response_status: "scored",
      score: 2,
      revision: 3,
    }),
    rating({
      participant_id: "p1",
      indicator_id: "i1",
      observer_id: "o1",
      response_status: "unrated",
      evidence: "lama",
      revision: 2,
    }),
    rating({
      participant_id: "p1",
      indicator_id: "i2",
      observer_id: "o1",
      response_status: "unrated",
      evidence: "bukti",
      revision: 1,
    }),
    rating({
      participant_id: "p1",
      indicator_id: "i2",
      observer_id: "o2",
      response_status: "scored",
      score: 5,
      revision: 9,
    }),
    rating({
      participant_id: "p2",
      indicator_id: "i1",
      observer_id: "o1",
      response_status: "scored",
      score: 5,
      revision: 9,
    }),
  ];
  const summary = summarizeAssessorRatings(rows, "o1", "p1", indicators);
  assert.equal(summary.scored, 1);
  assert.equal(summary.evidenceOnly, 1);
  assert.equal(summary.unfilled, 0);
});

test("aturan visibilitas rekan per peran mengikuti RLS", () => {
  assert.deepEqual(
    observationPeerAccess({ role: "admin_system", isEventModerator: true }),
    { canReadPeerRatings: true, assignmentCoverage: "full" },
  );
  assert.deepEqual(
    observationPeerAccess({ role: "observer", isEventModerator: false }),
    { canReadPeerRatings: true, assignmentCoverage: "partial" },
  );
  assert.deepEqual(
    observationPeerAccess({ role: "instruktur", isEventModerator: true }),
    { canReadPeerRatings: true, assignmentCoverage: "full" },
  );
  assert.deepEqual(
    observationPeerAccess({ role: "instruktur", isEventModerator: false }),
    { canReadPeerRatings: false, assignmentCoverage: "full" },
  );
  assert.deepEqual(
    observationPeerAccess({ role: "bidang_kader", isEventModerator: true }),
    { canReadPeerRatings: false, assignmentCoverage: "full" },
  );
});

test("status sendiri dan rekan: tanpa baris belum mulai, draft, dan submitted dibedakan", () => {
  const indicators = new Set(["i1"]);
  const summary = buildParticipantAssessorSummary({
    currentUserId: "self",
    participantId: "p1",
    indicatorIds: indicators,
    ratings: [
      rating({
        participant_id: "p1",
        indicator_id: "i1",
        observer_id: "self",
        response_status: "scored",
        score: 4,
      }),
      rating({
        participant_id: "p1",
        indicator_id: "i1",
        observer_id: "peer-draft",
        response_status: "scored",
        score: 3,
      }),
    ],
    submissions: [
      submission({
        participant_id: "p1",
        observer_id: "peer-draft",
        status: "draft",
      }),
      submission({
        participant_id: "p1",
        observer_id: "peer-submitted",
        status: "submitted",
      }),
    ],
    assignedObserverIds: ["self", "peer-draft", "peer-submitted", "peer-empty"],
    assignedInstructorIds: [],
    canReadPeerRatings: true,
  });
  assert.equal(summary.own.submissionStatus, "not_started");
  assert.equal(summary.own.counts.scored, 1);
  const byId = new Map(summary.peers.map((peer) => [peer.assessorId, peer]));
  assert.equal(byId.get("peer-draft")?.submissionStatus, "draft");
  assert.equal(byId.get("peer-draft")?.counts.scored, 1);
  assert.equal(byId.get("peer-submitted")?.submissionStatus, "submitted");
  assert.equal(byId.get("peer-submitted")?.counts.unfilled, 1);
  assert.equal(byId.get("peer-empty")?.submissionStatus, "not_started");
  assert.equal(byId.get("peer-empty")?.counts.unfilled, 1);
});

test("status kirim tanpa baris dibedakan dari draft, submitted, finalized", () => {
  assert.equal(normalizeObservationSubmissionStatus(null), "not_started");
  assert.equal(normalizeObservationSubmissionStatus(undefined), "not_started");
  assert.equal(normalizeObservationSubmissionStatus(""), "not_started");
  assert.equal(observationSubmissionStatusLabel(null), "Belum mulai");
  assert.equal(observationSubmissionStatusLabel("not_started"), "Belum mulai");
  assert.equal(
    normalizeObservationSubmissionStatus("not_started"),
    "not_started",
  );
  assert.equal(observationSubmissionStatusLabel("draft"), "Draf");
  assert.equal(observationSubmissionStatusLabel("submitted"), "Sudah dikirim");
  assert.equal(observationSubmissionStatusLabel("finalized"), "Final");
  assert.equal(
    observationSubmissionStatusLabel("status_baru"),
    "Status belum dikenal",
  );
  assert.notEqual(
    observationSubmissionBadgeClass(null),
    observationSubmissionBadgeClass("draft"),
  );
  assert.notEqual(
    observationSubmissionBadgeClass("draft"),
    observationSubmissionBadgeClass("submitted"),
  );
  assert.equal(
    observationSubmissionBadgeClass("finalized"),
    "badge badge--finalized",
  );
});

test("ringkasan kartu memisahkan penilaian sendiri dari rekan dan status per penilai", () => {
  const indicators = new Set(["i1", "i2"]);
  const ratings: ObservationRatingLike[] = [
    rating({
      participant_id: "p1",
      indicator_id: "i1",
      observer_id: "self",
      observer_name: "Saya",
      response_status: "scored",
      score: 3,
    }),
    rating({
      participant_id: "p1",
      indicator_id: "i1",
      observer_id: "peer-1",
      observer_name: "Rekan Satu",
      response_status: "scored",
      score: 5,
    }),
    rating({
      participant_id: "p1",
      indicator_id: "i2",
      observer_id: "peer-1",
      observer_name: "Rekan Satu",
      response_status: "unrated",
      evidence: "bukti rekan",
    }),
  ];
  const submissions: ObservationSubmissionLike[] = [
    submission({ participant_id: "p1", observer_id: "self", status: "draft" }),
    submission({
      participant_id: "p1",
      observer_id: "peer-1",
      status: "submitted",
    }),
  ];
  const summary = buildParticipantAssessorSummary({
    currentUserId: "self",
    participantId: "p1",
    indicatorIds: indicators,
    ratings,
    submissions,
    assignedObserverIds: ["self", "peer-1"],
    assignedInstructorIds: ["inst-1"],
    knownNames: { "inst-1": "Instruktur Satu" },
    canReadPeerRatings: true,
  });
  assert.equal(summary.peersVisible, true);
  assert.equal(summary.own.name, "Saya");
  assert.equal(summary.own.kind, "observer");
  assert.equal(summary.own.submissionStatus, "draft");
  assert.equal(summary.own.counts.scored, 1);
  assert.deepEqual(
    summary.peers.map((peer) => peer.assessorId),
    ["inst-1", "peer-1"],
  );
  const instructor = summary.peers[0];
  assert.equal(instructor.name, "Instruktur Satu");
  assert.equal(instructor.kind, "instruktur");
  assert.equal(instructor.submissionStatus, "not_started");
  assert.equal(instructor.counts.unfilled, 2);
  const peer = summary.peers[1];
  assert.equal(peer.name, "Rekan Satu");
  assert.equal(peer.submissionStatus, "submitted");
  assert.equal(peer.counts.scored, 1);
  assert.equal(peer.counts.evidenceOnly, 1);
  assert.equal(peer.counts.unfilled, 0);
  assert.ok(!summary.peers.some((item) => item.assessorId === "self"));
});

test("rekan tidak ditampilkan sebagai kosong bila hak akses tidak membaca baris rekan", () => {
  const summary = buildParticipantAssessorSummary({
    currentUserId: "self",
    participantId: "p1",
    indicatorIds: new Set(["i1"]),
    ratings: [
      rating({
        participant_id: "p1",
        indicator_id: "i1",
        observer_id: "self",
        response_status: "scored",
        score: 4,
      }),
    ],
    submissions: [
      submission({
        participant_id: "p1",
        observer_id: "self",
        status: "draft",
      }),
    ],
    assignedObserverIds: ["self"],
    assignedInstructorIds: [],
    canReadPeerRatings: false,
  });
  assert.equal(summary.peersVisible, false);
  assert.deepEqual(summary.peers, []);
  assert.equal(summary.own.counts.scored, 1);
});

test("progres kiriman memakai himpunan pembilang dan penyebut yang sama", () => {
  const full = summarizeSubmissionProgress({
    participantId: "p1",
    currentUserId: "obs-1",
    assignmentCoverage: "full",
    canReadPeerSubmissions: true,
    assignedObserverIds: ["obs-1", "obs-2"],
    assignedInstructorIds: ["mot-1"],
    visibleSubmissions: [
      submission({ participant_id: "p1", observer_id: "obs-1" }),
      submission({
        participant_id: "p1",
        observer_id: "obs-2",
        status: "draft",
      }),
      submission({ participant_id: "p1", observer_id: "mot-1" }),
      submission({ participant_id: "p2", observer_id: "obs-1" }),
    ],
  });
  assert.deepEqual(full, {
    kind: "ratio",
    basis: "assigned",
    submittedCount: 2,
    expectedCount: 3,
  });
  assert.equal(
    submissionProgressLabel(full),
    "2 dari 3 penilai yang ditugaskan sudah mengirim penilaian",
  );
  assert.equal(submissionProgressNote(full), null);

  const partial = summarizeSubmissionProgress({
    participantId: "p1",
    currentUserId: "obs-1",
    assignmentCoverage: "partial",
    canReadPeerSubmissions: true,
    assignedObserverIds: ["obs-1"],
    assignedInstructorIds: [],
    visibleRatingObserverIds: ["obs-1", "peer-rating-only"],
    visibleSubmissions: [
      submission({ participant_id: "p1", observer_id: "obs-1" }),
      submission({ participant_id: "p1", observer_id: "obs-2" }),
      submission({
        participant_id: "p1",
        observer_id: "mot-1",
        status: "draft",
      }),
      submission({ participant_id: "p2", observer_id: "inst-2" }),
    ],
  });
  assert.deepEqual(partial, {
    kind: "ratio",
    basis: "visible",
    submittedCount: 2,
    expectedCount: 5,
  });
  assert.match(submissionProgressLabel(partial), /2 dari 5 penilai/);
  assert.match(submissionProgressNote(partial) ?? "", /tidak terlihat/);

  const hidden = summarizeSubmissionProgress({
    participantId: "p1",
    currentUserId: "iot-1",
    assignmentCoverage: "full",
    canReadPeerSubmissions: false,
    assignedObserverIds: ["obs-1", "obs-2"],
    assignedInstructorIds: ["iot-1"],
    visibleSubmissions: [
      submission({
        participant_id: "p1",
        observer_id: "iot-1",
        status: "draft",
      }),
    ],
  });
  assert.deepEqual(hidden, {
    kind: "hidden",
    basis: "hidden",
    submittedCount: 0,
    expectedCount: 0,
  });
  assert.match(submissionProgressLabel(hidden), /tidak terlihat/);
  assert.match(submissionProgressNote(hidden) ?? "", /batas hak akses/);
});

test("realtime memakai penjaga revisi: data props lebih baru tidak ditimpa event lama", () => {
  const server = rating({
    participant_id: "p1",
    indicator_id: "i1",
    observer_id: "peer-1",
    response_status: "scored",
    score: 4,
    revision: 3,
  });
  const oldEvent = rating({
    participant_id: "p1",
    indicator_id: "i1",
    observer_id: "peer-1",
    response_status: "scored",
    score: 2,
    revision: 2,
  });
  const newEvent = rating({
    participant_id: "p1",
    indicator_id: "i1",
    observer_id: "peer-1",
    response_status: "unrated",
    evidence: "bukti baru",
    revision: 4,
  });
  assert.equal(observationRatingKey(server), "p1:peer-1:i1");
  assert.deepEqual(
    mergeRatingOverrides([server], {
      [observationRatingKey(oldEvent)]: oldEvent,
    }),
    [server],
  );
  const ignored = mergeRatingRealtimeUpdate([server], {}, oldEvent);
  assert.deepEqual(ignored, {});
  const applied = mergeRatingRealtimeUpdate([server], ignored, newEvent);
  assert.equal(applied[observationRatingKey(newEvent)]?.revision, 4);
  const olderAgain = mergeRatingRealtimeUpdate(
    [server],
    applied,
    rating({
      participant_id: "p1",
      indicator_id: "i1",
      observer_id: "peer-1",
      response_status: "scored",
      score: 5,
      revision: 3,
    }),
  );
  assert.equal(olderAgain, applied);
  // Props server yang menyusul lebih baru (revisi 5) mengalahkan override revisi 4.
  const newerServer = { ...server, revision: 5, score: 5 };
  const merged = mergeRatingOverrides([newerServer], applied);
  assert.equal(merged.length, 1);
  assert.equal(merged[0]?.revision, 5);
  assert.equal(merged[0]?.score, 5);
});

test("baris realtime dan daftar nama penilai yang mulai mengisi diparse aman", () => {
  assert.equal(parseObservationRatingRealtimeRow(null), null);
  assert.equal(
    parseObservationRatingRealtimeRow({ participant_id: "p1" }),
    null,
  );
  const parsed = parseObservationRatingRealtimeRow({
    participant_id: "p1",
    indicator_id: "i1",
    observer_id: "peer-1",
    observer_name: "Rekan",
    score: 4,
    response_status: "scored",
    evidence: "bukti",
    revision: 2,
    updated_at: "2026-12-19T03:00:00.000Z",
  });
  assert.deepEqual(parsed, {
    participant_id: "p1",
    indicator_id: "i1",
    observer_id: "peer-1",
    observer_name: "Rekan",
    score: 4,
    response_status: "scored",
    evidence: "bukti",
    revision: 2,
    updated_at: "2026-12-19T03:00:00.000Z",
  });
  assert.deepEqual(
    startedAssessorNames(
      [
        rating({
          participant_id: "p1",
          indicator_id: "i1",
          observer_id: "b",
          observer_name: "Beta",
        }),
        rating({
          participant_id: "p2",
          indicator_id: "i1",
          observer_id: "a",
          observer_name: "Alpha",
        }),
        rating({
          participant_id: "p3",
          indicator_id: "i1",
          observer_id: "b",
          observer_name: "Beta",
        }),
      ],
      { a: "Alpha dari profil" },
    ),
    ["Alpha dari profil", "Beta"],
  );
});
