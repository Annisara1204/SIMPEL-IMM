"use client";
import { useEffect, useState } from "react";
import { asRows, firstRelated } from "@/lib/relations";
import {
  calculateWeightedScore,
  categorizeScore,
  type ScoringAspect,
} from "@/lib/scoring";
import {
  buildParticipantAssessorSummary,
  mergeRatingOverrides,
  mergeRatingRealtimeUpdate,
  observationSubmissionBadgeClass,
  observationSubmissionStatusLabel,
  parseObservationRatingRealtimeRow,
  submissionProgressLabel,
  submissionProgressNote,
  summarizeSubmissionProgress,
  type ObservationRatingLike,
  type ObservationSubmissionDisplayStatus,
} from "@/lib/observation-summary";
import { AssessmentRatingCell } from "@/app/dashboard/observasi/assessment-rating-cell";
import { SubmissionControls } from "@/app/dashboard/observasi/submission-controls";
import {
  ObserverNotes,
  type NoteRecord,
} from "@/app/dashboard/observasi/observer-notes";
import { isNoteRecord } from "@/lib/supabase-rows";
import type { SnapshotIndicator } from "@/lib/supabase-rows";

type Rating = SnapshotIndicator & {
  id: string;
  participant_id: string;
  indicator_id: string;
  observer_id: string;
  observer_name: string;
  score: number | null;
  response_status: "unrated" | "scored" | "not_observed";
  evidence: string;
  revision: number;
  updated_at: string | null;
};
type SubmissionRow = {
  participant_id: string;
  observer_id: string;
  status: string;
};
type Indicator = {
  id: string;
  position?: number;
  competency_indicator_id?: string | null;
  competency_indicator_rubric_version_id?: string | null;
  name?: string;
  score_descriptors?: Record<string, string> | null;
  target?: string | null;
};
type Mapping = {
  id?: string;
  rubric_indicators?: Indicator | Indicator[] | null;
  weight?: number | string | null;
};
type Aspect = {
  id: string;
  name?: string;
  weight?: number | string | null;
  position?: number;
  rubric_indicator_aspects?: Mapping[] | null;
};
type Props = {
  participant: { id: string; display_name: string };
  ownStatus: ObservationSubmissionDisplayStatus | null;
  scoringAspects: ScoringAspect[];
  allIndicatorIds: Set<string>;
  activeVersion: { id: string; rubric_aspects?: Aspect[] | null };
  hasMaterialMapping: boolean;
  mappedIndicators: Map<
    string,
    {
      competency_indicator_id?: string | null;
      competency_indicator_rubric_version_id?: string | null;
      is_required?: boolean | null;
      observation_guidance?: string | null;
      assessment_method?: string | null;
    }
  >;
  observationMap: Map<string, Rating>;
  ratings: Rating[];
  submissions: SubmissionRow[];
  eventAssignments: { observer_id: string }[];
  instructorAssignments: { instructor_id: string }[];
  observerNotes: NoteRecord[];
  profile: { role: string };
  submissionStatusByObserver: Map<string, Record<string, string>>;
  canReadPeerRatings: boolean;
  assignmentCoverage: "full" | "partial";
  knownNames: Record<string, string>;
  userId: string;
};

export function ObservationParticipantCard({
  participant,
  ownStatus,
  scoringAspects,
  allIndicatorIds,
  activeVersion,
  hasMaterialMapping,
  mappedIndicators,
  observationMap,
  ratings,
  submissions,
  eventAssignments,
  instructorAssignments,
  observerNotes,
  profile,
  submissionStatusByObserver,
  canReadPeerRatings,
  assignmentCoverage,
  knownNames,
  userId,
}: Props) {
  const isAdmin = profile.role === "admin_system";
  const editable =
    !isAdmin && (ownStatus === "draft" || ownStatus === "not_started");
  // Perubahan nilai/bukti rekan dari Realtime disimpan sebagai override lokal
  // dengan penjaga revisi. Data props server yang lebih baru mengalahkan
  // event lama; halaman tidak di-refresh per autosave.
  const [ratingOverrides, setRatingOverrides] = useState<
    Record<string, ObservationRatingLike>
  >({});
  useEffect(() => {
    const onRemote = (event: Event) => {
      const detail = (
        event as CustomEvent<{ table: string; row: Record<string, unknown> }>
      ).detail;
      if (detail?.table !== "assessment_ratings") return;
      const incoming = parseObservationRatingRealtimeRow(detail.row);
      if (
        !incoming ||
        incoming.participant_id !== participant.id ||
        !allIndicatorIds.has(incoming.indicator_id)
      )
        return;
      if (
        typeof detail.row.rubric_version_id === "string" &&
        detail.row.rubric_version_id !== activeVersion.id
      )
        return;
      setRatingOverrides((current) =>
        mergeRatingRealtimeUpdate(
          ratings as ObservationRatingLike[],
          current,
          incoming,
        ),
      );
    };
    window.addEventListener("assessment-realtime-change", onRemote);
    return () =>
      window.removeEventListener("assessment-realtime-change", onRemote);
  }, [participant.id, activeVersion.id, allIndicatorIds, ratings]);

  const mergedRatings = mergeRatingOverrides(
    ratings as ObservationRatingLike[],
    ratingOverrides,
  );
  const summary = buildParticipantAssessorSummary({
    currentUserId: userId,
    participantId: participant.id,
    indicatorIds: allIndicatorIds,
    ratings: mergedRatings,
    submissions,
    assignedObserverIds: eventAssignments.map(
      (assignment) => assignment.observer_id,
    ),
    assignedInstructorIds: instructorAssignments.map(
      (assignment) => assignment.instructor_id,
    ),
    knownNames,
    canReadPeerRatings,
  });
  const ownCounts = summary.own.counts;
  const ownScores = new Map<string, { score: number | null }>();
  for (const item of mergedRatings) {
    if (
      item.participant_id === participant.id &&
      item.observer_id === userId &&
      item.response_status === "scored" &&
      item.score !== null &&
      allIndicatorIds.has(item.indicator_id)
    )
      ownScores.set(item.indicator_id, { score: item.score });
  }
  const calculated = calculateWeightedScore(scoringAspects, ownScores);
  const category = isAdmin ? null : categorizeScore(calculated.value);
  const peerRatingsForCell = canReadPeerRatings
    ? mergedRatings
        .filter((item) => item.participant_id === participant.id)
        .map((item) => ({
          ...item,
          observer_name: item.observer_name || "Penilai",
          evidence: item.evidence ?? "",
          revision:
            typeof item.revision === "number" ? item.revision : undefined,
          response_status: item.response_status as
            "unrated" | "scored" | "not_observed",
        }))
    : [];
  const progress = summarizeSubmissionProgress({
    participantId: participant.id,
    currentUserId: userId,
    assignmentCoverage,
    canReadPeerSubmissions: canReadPeerRatings,
    assignedObserverIds: eventAssignments.map(
      (assignment) => assignment.observer_id,
    ),
    assignedInstructorIds: instructorAssignments.map(
      (assignment) => assignment.instructor_id,
    ),
    visibleRatingObserverIds: mergedRatings.map((item) => item.observer_id),
    visibleSubmissions: submissions,
  });
  const progressNote = submissionProgressNote(progress);

  return (
    <details className="observation-participant" key={participant.id}>
      <summary>
        <span className="obs-participant-name">
          <span className="obs-participant-chevron" aria-hidden="true">
            ▸
          </span>
          {participant.display_name}
        </span>
        {ownStatus !== null ? (
          <span className={observationSubmissionBadgeClass(ownStatus)}>
            Anda: {observationSubmissionStatusLabel(ownStatus)}
          </span>
        ) : (
          <span className="badge badge--neutral">Baca-saja Admin</span>
        )}
      </summary>
      {!isAdmin && (
        <div className="score-summary">
          <strong>
            {calculated.value === null
              ? "Anda belum mengisi skor untuk peserta ini."
              : `Ringkasan skor Anda (pratinjau): ${calculated.value.toFixed(1)} / 100`}
          </strong>
          {category && calculated.value !== null && (
            <span className={`score-category ${category.id}`}>
              {category.label}
            </span>
          )}
          <small>
            {ownCounts.scored} skor · {ownCounts.notObserved} N/O ·{" "}
            {ownCounts.evidenceOnly} bukti tanpa skor · {ownCounts.unfilled}{" "}
            belum diisi
          </small>
        </div>
      )}
      <section
        className="observation-peer-summary"
        aria-label={
          summary.peersVisible
            ? "Ringkasan penilaian penilai lain (baca-saja)"
            : "Keterbatasan akses penilaian penilai lain"
        }
      >
        <h3>
          {summary.peersVisible
            ? "Ringkasan penilai lain (baca-saja)"
            : "Penilaian penilai lain tidak terlihat"}
        </h3>
        {!summary.peersVisible ? (
          <p className="observation-peer-hidden">
            Penilaian penilai lain tidak ditampilkan untuk subrole Anda. Server
            hanya mengembalikan baris milik Anda sendiri, jadi ini batas hak
            akses, bukan berarti penilai lain belum mengisi.
          </p>
        ) : summary.peers.length === 0 ? (
          <p className="observation-peer-empty">
            Belum terlihat penilaian dari penilai lain untuk peserta ini.
          </p>
        ) : (
          <ul className="observation-peer-list">
            {summary.peers.map((peer) => (
              <li key={peer.assessorId} className="observation-peer-item">
                <div className="observation-peer-head">
                  <strong>{peer.name}</strong>
                  {peer.kind !== "unknown" && (
                    <small>
                      {peer.kind === "observer" ? "Observer" : "Instruktur"}
                    </small>
                  )}
                  <span
                    className={observationSubmissionBadgeClass(
                      peer.submissionStatus,
                    )}
                  >
                    {observationSubmissionStatusLabel(peer.submissionStatus)}
                  </span>
                </div>
                <small className="observation-peer-counts">
                  {peer.counts.scored} skor · {peer.counts.notObserved} N/O ·{" "}
                  {peer.counts.evidenceOnly} bukti tanpa skor ·{" "}
                  {peer.counts.unfilled} belum diisi
                </small>
              </li>
            ))}
          </ul>
        )}
      </section>
      {[...(activeVersion.rubric_aspects ?? [])]
        .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
        .map((aspect) => (
          <div className="observation-aspect" key={aspect.id}>
            <h3>
              {aspect.name} <small>{Number(aspect.weight).toFixed(1)}%</small>
            </h3>
            {[...(aspect.rubric_indicator_aspects ?? [])]
              .filter((mapping) => {
                const indicator = firstRelated(mapping.rubric_indicators);
                return (
                  indicator &&
                  (!hasMaterialMapping ||
                    mappedIndicators.has(
                      indicator.competency_indicator_id ?? "",
                    ))
                );
              })
              .sort(
                (a, b) =>
                  (firstRelated(a.rubric_indicators)?.position ?? 0) -
                  (firstRelated(b.rubric_indicators)?.position ?? 0),
              )
              .map((mapping) => {
                const indicator = firstRelated(mapping.rubric_indicators);
                if (!indicator) return null;
                const saved = observationMap.get(
                  `${participant.id}:${indicator.id}`,
                );
                const masterMapping = mappedIndicators.get(
                  indicator.competency_indicator_id ?? "",
                );
                if (
                  hasMaterialMapping &&
                  (!masterMapping ||
                    masterMapping.competency_indicator_rubric_version_id !==
                      indicator.competency_indicator_rubric_version_id)
                )
                  return null;
                return (
                  <div className="observation-indicator" key={mapping.id}>
                    <div>
                      <strong>{indicator.name}</strong>
                      {indicator.target && (
                        <small>Target: {indicator.target}</small>
                      )}
                      <small>
                        Bobot {Number(mapping.weight).toFixed(1)}% dalam aspek ·{" "}
                        {masterMapping?.is_required ? "Wajib" : "Opsional"}
                      </small>
                    </div>
                    <AssessmentRatingCell
                      participantId={participant.id}
                      rubricVersionId={activeVersion.id}
                      indicatorId={indicator.id}
                      indicatorName={indicator.name ?? "Indikator"}
                      rating={saved ?? null}
                      peerRatings={peerRatingsForCell.filter(
                        (item) => item.indicator_id === indicator.id,
                      )}
                      observerId={userId}
                      peerStatuses={
                        submissionStatusByObserver.get(participant.id) ?? {}
                      }
                      readOnly={isAdmin}
                      locked={!editable}
                      descriptors={indicator.score_descriptors ?? {}}
                      guidance={masterMapping?.observation_guidance}
                    />
                  </div>
                );
              })}
          </div>
        ))}
      <ObserverNotes
        participantId={participant.id}
        rubricVersionId={activeVersion.id}
        currentUserId={userId}
        notes={asRows<NoteRecord>(
          (observerNotes ?? [])
            .filter((note) => note.participant_id === participant.id)
            .map((note) => ({
              ...note,
              observer_note_revisions: (note.observer_note_revisions ?? [])
                .slice()
                .sort((a, b) => b.revision - a.revision)
                .slice(0, 8),
            })),
          isNoteRecord,
        )}
        locked={!editable}
      />
      <SubmissionControls
        participantId={participant.id}
        rubricVersionId={activeVersion.id}
        ownStatus={ownStatus}
        role={profile.role}
        progressLabel={submissionProgressLabel(progress)}
        progressNote={progressNote}
      />
    </details>
  );
}
