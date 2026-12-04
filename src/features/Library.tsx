import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowRight, Volume2 } from "lucide-react";
import { exercises } from "../core/exercises";
import type { ExerciseId, Program } from "../core/models";
import { useStore } from "../app/store";
import {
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
      <PageTitle title={t("libraryTitle")} subtitle={t("libraryIntro")} />
      {error && (
        <p className="notice" role="status">
          {t("audioFailed")}
        </p>
      )}
      {[false, true].map((massage) => (
        <section key={String(massage)}>
          <div className="section-heading">
            <div>
              <h2>{t(massage ? "massage" : "movement")}</h2>
              {massage && <p>{t("massageHint")}</p>}
            </div>
          </div>
          <div className="exercise-grid">
            {exercises
              .filter((e) => !!e.massage === massage)
              .map((e) => (
                <article
                  className={`exercise-card panel ${data.preferences[e.id].enabled ? "" : "disabled-card"}`}
                  key={e.id}
                >
                  <div className="exercise-card-heading">
                    <ExerciseIcon id={e.id} />
                    <div>
                      <h3>{t(`e.${e.id}.name`)}</h3>
                      <p>{t(`e.${e.id}.description`)}</p>
                    </div>
                  </div>
                  <p className="instructions">{t(`e.${e.id}.instructions`)}</p>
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
