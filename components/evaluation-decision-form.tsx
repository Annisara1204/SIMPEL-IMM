import {
  approveFinalizePublishReport,
  autofillEvaluationNotes,
  finalizeCollectiveEvaluation,
  saveCollectiveEvaluation,
} from "@/app/dashboard/evaluasi/actions";
import { ConfirmSubmitButton } from "@/components/confirm-submit-button";
import { BlockedActionButton } from "@/components/blocked-action-button";
import type { AutofillSuggestions } from "@/lib/evaluation-autofill";

type Evaluation = {
  status?: string | null;
  strengths?: string | null;
  development_areas?: string | null;
  discussion_notes?: string | null;
  collective_summary?: string | null;
  recommendation_summary?: string | null;
  graduation_decision?: string | null;
  decision_rationale?: string | null;
} | null;
type Props = {
  eventId?: string;
  participantId?: string;
  selectedVersionId?: string | null;
  isCombined?: boolean;
  evaluation: Evaluation;
  evidenceText: string;
  suggestions: AutofillSuggestions;
  overall: { status: string };
  policy: { minimum_coverage?: number | string | null } | null;
};

export function EvaluationDecisionForm({
  eventId,
  participantId,
  selectedVersionId,
  isCombined = false,
  evaluation,
  evidenceText,
  suggestions,
  overall,
  policy,
}: Props) {
  const hasSuggestions = Object.values(suggestions).some(Boolean);
  return (
    <>
      {evaluation?.status !== "finalized" && hasSuggestions && (
        <form
          action={autofillEvaluationNotes}
          className="evaluation-action-form"
        >
          <input type="hidden" name="eventId" value={eventId} />
          <input type="hidden" name="participantId" value={participantId} />
          <input
            type="hidden"
            name="rubricVersionId"
            value={isCombined ? "" : (selectedVersionId ?? "")}
          />
          <input
            type="hidden"
            name="evaluationScope"
            value={isCombined ? "combined" : "material"}
          />
          <input
            type="hidden"
            name="versionId"
            value={isCombined ? "combined" : (selectedVersionId ?? "")}
          />
          <input type="hidden" name="strengths" value={suggestions.strengths} />
          <input
            type="hidden"
            name="developmentAreas"
            value={suggestions.developmentAreas}
          />
          <input
            type="hidden"
            name="evidenceReferences"
            value={suggestions.evidenceReferences}
          />
          <input
            type="hidden"
            name="discussionNotes"
            value={suggestions.discussionNotes}
          />
          <input
            type="hidden"
            name="collectiveSummary"
            value={suggestions.collectiveSummary}
          />
          <input
            type="hidden"
            name="recommendationSummary"
            value={suggestions.recommendationSummary}
          />
          <button type="submit" className="btn btn--quiet btn--sm">
            Isi otomatis (draf)
          </button>
          <p className="evaluation-hint">
            Bila draf evaluasi belum ada, tombol ini membuat draf kosong lebih
            dulu. Hanya kolom yang masih kosong yang diisi. Teks berawalan DRAF
            OTOMATIS wajib diperiksa sebelum disimpan atau difinalisasi.
            Keputusan kelulusan dan alasannya tidak diisi otomatis.
          </p>
        </form>
      )}
      <form
        action={
          evaluation?.status === "finalized"
            ? undefined
            : saveCollectiveEvaluation
        }
        className="evaluation-notes-form"
      >
        <input type="hidden" name="eventId" value={eventId} />
        <input type="hidden" name="participantId" value={participantId} />
        <input
          type="hidden"
          name="rubricVersionId"
          value={isCombined ? "" : (selectedVersionId ?? "")}
        />
        <input
          type="hidden"
          name="evaluationScope"
          value={isCombined ? "combined" : "material"}
        />
        <div className="evaluation-notes-grid">
          <label>
            Kekuatan
            <textarea
              name="strengths"
              defaultValue={evaluation?.strengths ?? ""}
              readOnly={evaluation?.status === "finalized"}
            />
          </label>
          <label>
            Area pengembangan
            <textarea
              name="developmentAreas"
              defaultValue={evaluation?.development_areas ?? ""}
              readOnly={evaluation?.status === "finalized"}
            />
          </label>
        </div>
        <details className="rubric-edit">
          <summary>
            Catatan lanjutan (4 kolom): bukti, pembahasan, kesimpulan, dan
            rekomendasi
          </summary>
          <div className="evaluation-notes-grid">
            <label>
              Bukti pendukung (satu referensi per baris)
              <textarea
                name="evidenceReferencesText"
                defaultValue={evidenceText}
                readOnly={evaluation?.status === "finalized"}
              />
            </label>
            <label>
              Catatan pembahasan instruktur
              <textarea
                name="discussionNotes"
                defaultValue={evaluation?.discussion_notes ?? ""}
                readOnly={evaluation?.status === "finalized"}
              />
            </label>
            <label>
              Kesimpulan kolektif
              <textarea
                name="collectiveSummary"
                defaultValue={evaluation?.collective_summary ?? ""}
                readOnly={evaluation?.status === "finalized"}
              />
            </label>
            <label>
              Rekomendasi ringkas
              <textarea
                name="recommendationSummary"
                defaultValue={evaluation?.recommendation_summary ?? ""}
                readOnly={evaluation?.status === "finalized"}
              />
            </label>
          </div>
        </details>
        <div className="evaluation-decision-grid">
          <label>
            Keputusan kelulusan
            <select
              key={evaluation?.graduation_decision ?? "kosong"}
              name="decision"
              defaultValue={evaluation?.graduation_decision ?? ""}
              disabled={evaluation?.status === "finalized"}
              required
            >
              <option value="">Belum diputuskan</option>
              <option value="pass">Lulus</option>
              <option value="not_pass">Tidak Lulus</option>
              <option value="further_discussion">
                Perlu Pembahasan Lanjutan
              </option>
            </select>
          </label>
          <label>
            Alasan keputusan
            <textarea
              name="decisionRationale"
              minLength={10}
              required
              defaultValue={evaluation?.decision_rationale ?? ""}
              readOnly={evaluation?.status === "finalized"}
            />
          </label>
        </div>
        {evaluation?.status !== "finalized" && (
          <div className="evaluation-actions">
            <div className="evaluation-actions-row">
              <button type="submit" formNoValidate className="btn btn--primary">
                Simpan draf evaluasi
              </button>
              <BlockedActionButton
                className={
                  overall.status !== "ready_for_collective_evaluation"
                    ? "btn btn--primary btn--blocked"
                    : "btn btn--primary"
                }
                type="submit"
                formAction={finalizeCollectiveEvaluation}
                blocked={overall.status !== "ready_for_collective_evaluation"}
                confirmMessage="Finalisasi evaluasi ini? Nilai akan dikunci dan snapshot dibuat. Nilai tidak dapat diedit setelah ini."
                reason={`Finalisasi belum tersedia sampai cakupan setiap aspek minimal ${policy?.minimum_coverage ?? 80}% dan semua indikator yang kurang dinilai sudah dilengkapi.`}
                href={`/dashboard/evaluasi?eventId=${eventId ?? ""}&participantId=${participantId ?? ""}&versionId=${isCombined ? "combined" : (selectedVersionId ?? "")}`}
              >
                Finalisasi dan simpan snapshot
              </BlockedActionButton>
              <ConfirmSubmitButton
                className="btn btn--primary"
                type="submit"
                formAction={approveFinalizePublishReport}
                disabled={overall.status !== "ready_for_collective_evaluation"}
                message="Terbitkan rapor ini? Penilaian akan difinalisasi dan dikunci, lalu rapor dapat diunduh oleh akun yang berwenang. Rapor yang sudah terunduh tidak dapat ditarik kembali."
              >
                Setujui, finalisasi, terbitkan, dan unduh rapor
              </ConfirmSubmitButton>
            </div>
            <p className="evaluation-hint">
              Pilih keputusan kelulusan dan isi alasan minimal 10 karakter
              sebelum finalisasi. Simpan draf tetap bisa dilakukan tanpa
              keduanya. Tombol finalisasi juga dinonaktifkan bila coverage belum
              memenuhi minimal {policy?.minimum_coverage ?? 80}% pada setiap
              aspek.
            </p>
            {overall.status !== "ready_for_collective_evaluation" && (
              <small className="evaluation-hint">
                Belum dapat difinalisasi: penuhi coverage setiap aspek minimal{" "}
                {policy?.minimum_coverage ?? 80}%.
              </small>
            )}
          </div>
        )}
      </form>
    </>
  );
}
