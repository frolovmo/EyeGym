import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowRight, Volume2 } from "lucide-react";
import { availableExercises as exercises } from "../core/exercises";
import type { ExerciseId, Program } from "../core/models";
import { useStore } from "../app/store";
import {
  ClinicalBadge,
  DurationInput,
  ExerciseIcon,
  PageTitle,
  Toggle,
} from "../components/ui";
import { TrajectoryPreview } from "../components/TrajectoryPreview";
import { unlockAudio, voicePlayer } from "../services/audio";
export function Library({ onStart }: { onStart: (program: Program) => void }) {
  const { t } = useTranslation();
  const { data, update } = useStore();
  const [error, setError] = useState(false);
  const [preview, setPreview] = useState<ExerciseId | null>(null);
  useEffect(() => () => voicePlayer.stop(), []);
  useEffect(() => {
    voicePlayer.stop();
  }, [data.settings.language]);
  const preference = (
    id: ExerciseId,
    patch: Partial<(typeof data.preferences)[ExerciseId]>,
  ) =>
    update((d) => ({
      ...d,
      preferences: {
        ...d.preferences,
        [id]: { ...d.preferences[id], ...patch },
      },
    }));
  return (
    <>
      <PageTitle
        title={t("libraryTitle")}
        subtitle={t("libraryCount", { count: exercises.length })}
      />
      {error && (
        <p className="notice" role="status">
          {t("audioFailed")}
        </p>
      )}
      {["general", "massage", "clinical"]
        .filter((group) =>
          exercises.some((e) =>
            group === "clinical"
              ? e.clinical
              : group === "massage"
                ? e.massage
                : !e.massage && !e.clinical,
          ),
        )
        .map((group) => (
          <section key={group}>
            <div className="section-heading">
              <div>
                <h2>
                  {t(
                    group === "clinical"
                      ? "clinicalTitle"
                      : group === "massage"
                        ? "massage"
                        : "movement",
                  )}
                </h2>
                {group === "massage" && <p>{t("massageHint")}</p>}
                {group === "clinical" && (
                  <>
                    <p>{t("clinicalHint")}</p>
                    <a
                      className="text-button"
                      href="https://www.plymouthhospitals.nhs.uk/display-pil/pil-eye-exercises-6845"
                      target="_blank"
                      rel="noreferrer"
                    >
                      {t("clinicalSource")}
                    </a>
                  </>
                )}
              </div>
            </div>
            <div className="exercise-grid">
              {exercises
                .filter((e) =>
                  group === "clinical"
                    ? e.clinical
                    : group === "massage"
                      ? e.massage
                      : !e.massage && !e.clinical,
                )
                .map((e) => (
                  <article
                    className={`exercise-card panel ${data.preferences[e.id].enabled ? "" : "disabled-card"}`}
                    key={e.id}
                  >
                    <div className="exercise-card-heading">
                      <ExerciseIcon id={e.id} />
                      <div>
                        <h3>{t(`e.${e.id}.name`)}</h3>
                        {e.clinical && <ClinicalBadge />}
                        <p>{t(`e.${e.id}.description`)}</p>
                      </div>
                    </div>
                    <p className="instructions">
                      {t(`e.${e.id}.instructions`)}
                    </p>
                    <Toggle
                      label={`${t("enabled")}: ${t(`e.${e.id}.name`)}`}
                      checked={data.preferences[e.id].enabled}
                      onChange={(enabled) => preference(e.id, { enabled })}
                    />
                    <DurationInput
                      label={`${t("duration")}: ${t(`e.${e.id}.name`)}`}
                      value={data.preferences[e.id].duration}
                      onChange={(duration) => preference(e.id, { duration })}
                    />
                    {e.moving && (
                      <>
                        <button
                          className="text-button"
                          aria-expanded={preview === e.id}
                          onClick={() =>
                            setPreview((p) => (p === e.id ? null : e.id))
                          }
                        >
                          {t("previewMovement")}
                        </button>
                        {preview === e.id && (
                          <TrajectoryPreview
                            id={e.id}
                            speed={data.settings.speed}
                            size={data.settings.targetSize}
                            color={data.settings.targetColor}
                          />
                        )}
                      </>
                    )}
                    <div className="button-row">
                      <button
                        className="button secondary compact"
                        onClick={() => {
                          unlockAudio();
                          void voicePlayer
                            .play(
                              e.id,
                              data.settings.language,
                              data.settings.volume,
                            )
                            .then((ok) => {
                              if (!ok) setError(true);
                            });
                        }}
                      >
                        <Volume2 size={16} />
                        {t("preview")}
                      </button>
                      <button
                        className="icon-button start-individual"
                        disabled={!data.preferences[e.id].enabled}
                        aria-label={`${t("individual")}: ${t(`e.${e.id}.name`)}`}
                        title={t(
                          data.preferences[e.id].enabled
                            ? "individual"
                            : "enableFirst",
                        )}
                        onClick={() =>
                          onStart({
                            id: `single-${e.id}`,
                            steps: [{ exerciseId: e.id, enabled: true }],
                          })
                        }
                      >
                        <ArrowRight size={21} />
                      </button>
                    </div>
                  </article>
                ))}
            </div>
          </section>
        ))}
    </>
  );
}
