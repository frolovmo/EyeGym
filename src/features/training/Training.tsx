import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Check,
  ChevronLeft,
  Expand,
  Hand,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import type { SessionSnapshot } from "../../core/models";
import { exercises, phase, seconds, trajectory } from "../../core/exercises";
import { statistics } from "../../core/statistics";
import { SessionEngine } from "../../core/session";
import { useStore } from "../../app/store";
import {
  Clock,
  EyeLogo,
  ClosedEyes,
  ClinicalBadge,
  ExerciseIcon,
} from "../../components/ui";
import { keepScreenAwake } from "../../services/wakeLock";
import type { WakeLockState } from "../../services/wakeLock";
import {
  chime,
  metronomeTick,
  unlockAudio,
  voicePlayer,
} from "../../services/audio";

function ExerciseStage({
  state,
  engine,
  reverse,
}: {
  state: SessionSnapshot;
  engine: SessionEngine;
  reverse: boolean;
}) {
  const { t } = useTranslation();
  const { data } = useStore();
  const area = useRef<HTMLDivElement>(null),
    dot = useRef<HTMLDivElement>(null);
  const motion = useRef({
    previous: 0,
    phase: 0,
    exercise: state.steps[state.index].exerciseId,
  });
  const step = state.steps[state.index];
  const moving = exercises.find((e) => e.id === step.exerciseId)?.moving;
  const [reduced, setReduced] = useState(
    window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => setReduced(media.matches);
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, []);
  useEffect(() => {
    let frame = 0;
    let width = 0,
      height = 0;
    const measure = () => {
      if (area.current) {
        width = area.current.clientWidth;
        height = area.current.clientHeight;
      }
    };
    measure();
    const observer = new ResizeObserver(measure);
    if (area.current) observer.observe(area.current);
    const draw = () => {
      if (dot.current && moving && !reduced) {
        const elapsed = engine.activeElapsed / 1000;
        if (
          motion.current.exercise !== step.exerciseId ||
          elapsed < motion.current.previous
        )
          motion.current = {
            previous: elapsed,
            phase: elapsed,
            exercise: step.exerciseId,
          };
        motion.current.phase +=
          Math.max(0, elapsed - motion.current.previous) * (reverse ? -1 : 1);
        motion.current.previous = elapsed;
        const p = trajectory(
          step.exerciseId,
          motion.current.phase,
          step.speed,
          width,
          height,
          data.settings.targetSize,
        );
        dot.current.style.transform = `translate(${p.x}px, ${p.y}px)`;
      }
      frame = requestAnimationFrame(draw);
    };
    draw();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [
    engine,
    step.exerciseId,
    step.speed,
    moving,
    reduced,
    data.settings.targetSize,
    reverse,
  ]);
  const cue = phase(step.exerciseId, state.elapsedMs / 1000, step.speed);
  const running = state.status === "RUNNING";
  const massage = exercises.find((e) => e.id === step.exerciseId)?.massage;
  return (
    <div ref={area} className={`exercise-stage ${running ? "is-running" : ""}`}>
      <div className="stage-grid" aria-hidden="true" />
      {running && moving && !reduced ? (
        <>
          <svg
            className="stage-guide"
            viewBox="0 0 400 240"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {step.exerciseId === "horizontal" ? (
              <path d="M25 120H375" />
            ) : step.exerciseId === "vertical" ? (
              <path d="M200 20V220" />
            ) : step.exerciseId === "circle" ? (
              <ellipse cx="200" cy="120" rx="160" ry="88" />
            ) : step.exerciseId === "eight" ? (
              <path d="M200 120C400-90 400 330 200 120S0-90 200 120" />
            ) : (
              <path d="M40 30L360 210M40 210L360 30" />
            )}
          </svg>
          <div
            ref={dot}
            className="tracking-dot"
            style={{
              width: data.settings.targetSize,
              height: data.settings.targetSize,
              background: data.settings.targetColor,
            }}
            aria-hidden="true"
          />
        </>
      ) : (
        <div className="stage-center">
          {state.status === "PREPARING" ? (
            <>
              {step.exerciseId === "relax" || step.exerciseId === "palming" ? (
                <ClosedEyes palming={step.exerciseId === "palming"} />
              ) : (
                <EyeLogo />
              )}
              {state.awaitingInstruction ? (
                <h2>{t("prepare")}</h2>
              ) : (
                <span className="countdown-number">
                  {Math.ceil(state.countdownMs / 1000)}
                </span>
              )}
              <p>
                {state.awaitingInstruction
                  ? t("listen")
                  : t("preparingCountdown", {
                      count: Math.ceil(state.countdownMs / 1000),
                    })}
              </p>
            </>
          ) : state.status === "PAUSED" ? (
            <>
              {step.exerciseId === "relax" || step.exerciseId === "palming" ? (
                <ClosedEyes palming={step.exerciseId === "palming"} />
              ) : (
                <Pause size={42} strokeWidth={1.2} />
              )}
              <h2>{t("paused")}</h2>
              <p>{t("ready")}</p>
            </>
          ) : (
            <>
              {exercises.find((e) => e.id === step.exerciseId)?.clinical ? (
                <ExerciseIcon id={step.exerciseId} />
              ) : massage ? (
                <div className="massage-illustration" aria-hidden="true">
                  <svg viewBox="0 0 180 180">
                    <path d="M53 71C53 5 127 5 127 71v39c0 58-74 58-74 0Z" />
                    <path d="M65 85q10 7 20 0m10 0q10 7 20 0M78 124q12 8 24 0M90 90v18h5" />
                    {step.exerciseId === "temple" ? (
                      <>
                        <circle cx="49" cy="78" r="13" />
                        <circle cx="131" cy="78" r="13" />
                      </>
                    ) : step.exerciseId === "forehead" ? (
                      <path className="massage-touch" d="M65 59h50m-43-9h36" />
                    ) : (
                      <>
                        <circle cx="58" cy="119" r="12" />
                        <circle cx="122" cy="119" r="12" />
                      </>
                    )}
                  </svg>
                  <Hand size={24} />
                </div>
              ) : step.exerciseId === "relax" ||
                step.exerciseId === "palming" ||
                (step.exerciseId === "blink" && cue === "close") ? (
                <ClosedEyes palming={step.exerciseId === "palming"} />
              ) : (
                <EyeLogo />
              )}
              <h2>{cue ? t(`cues.${cue}`) : t(`e.${step.exerciseId}.name`)}</h2>
              {exercises.find((e) => e.id === step.exerciseId)?.clinical && (
                <p>{t("realTargets")}</p>
              )}
              {reduced && moving && <p>{t("reducedMotion")}</p>}
            </>
          )}
        </div>
      )}
      <span className="stage-corner top-left" />
      <span className="stage-corner bottom-right" />
    </div>
  );
}

export function Training({
  engine,
  onFinish,
  onExit,
}: {
  engine: SessionEngine;
  onFinish: (state: SessionSnapshot) => void;
  onExit: () => void;
}) {
  const { t } = useTranslation();
  const { data, update } = useStore();
  const [state, setState] = useState(engine.snapshot);
  const [audioFailed, setAudioFailed] = useState(false);
  const [reverse, setReverse] = useState(false);
  const [wake, setWake] = useState<WakeLockState>("idle");
  const awake =
    data.settings.keepAwake &&
    (state.status === "RUNNING" || state.status === "PREPARING");
  useEffect(() => {
    if (!awake) return;
    return keepScreenAwake(setWake);
  }, [awake]);
  const checkpointAt = useRef("");
  const finished = useRef(false);
  const step = state.steps[state.index];
  const cue = phase(step.exerciseId, state.elapsedMs / 1000, step.speed);
  useEffect(() => {
    const unsubscribe = engine.subscribe(setState);
    engine.start();
    let frame = 0,
      last = 0;
    const tick = (time: number) => {
      if (time - last >= 80) {
        engine.tick();
        last = time;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    const pause = () => {
      engine.pause();
      voicePlayer.stop();
      const checkpoint = engine.snapshot;
      if (!engine.finished) update((d) => ({ ...d, checkpoint }));
    };
    const visibility = () => {
      if (document.hidden) pause();
    };
    const beforeUnload = (e: BeforeUnloadEvent) => {
      if (engine.finished) return;
      pause();
      e.preventDefault();
    };
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("pagehide", pause);
    window.addEventListener("blur", pause);
    window.addEventListener("beforeunload", beforeUnload);
    return () => {
      unsubscribe();
      cancelAnimationFrame(frame);
      voicePlayer.stop();
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("pagehide", pause);
      window.removeEventListener("blur", pause);
      window.removeEventListener("beforeunload", beforeUnload);
    };
  }, [engine, update]);
  useEffect(() => {
    if (state.status === "COMPLETED" || state.status === "CANCELLED") {
      if (!finished.current) {
        finished.current = true;
        if (state.status === "COMPLETED" && data.settings.sound)
          chime(data.settings.volume);
        onFinish(state);
      }
      return;
    }
    const bucket = `${state.status}:${state.index}:${state.revision}:${state.awaitingInstruction}:${state.guidanceHeard.length}:${Math.floor(state.activeMs / 5000)}`;
    if (checkpointAt.current !== bucket) {
      checkpointAt.current = bucket;
      update((d) => ({ ...d, checkpoint: state }));
    }
  }, [state, update, onFinish, data.settings.sound, data.settings.volume]);
  useEffect(() => {
    let cancelled = false;
    let stopTick = () => {};
    let transition = 0;
    const key = `intro:${step.exerciseId}`;
    if (state.status === "PREPARING" && state.awaitingInstruction) {
      if (
        !data.settings.repeatGuidance &&
        engine.snapshot.guidanceHeard.includes(key)
      ) {
        if (data.settings.metronome)
          stopTick = metronomeTick(data.settings.volume);
        transition = window.setTimeout(
          () => engine.instructionDone(),
          data.settings.metronome ? 85 : 0,
        );
      } else if (data.settings.voice) {
        void voicePlayer
          .play(step.exerciseId, data.settings.language, data.settings.volume)
          .then((ok) => {
            if (cancelled) return;
            if (ok) {
              engine.markGuidance(key);
              engine.instructionDone();
            } else setAudioFailed(true);
          });
      }
    }
    return () => {
      cancelled = true;
      clearTimeout(transition);
      stopTick();
      voicePlayer.stop();
    };
  }, [
    engine,
    state.status,
    state.index,
    state.revision,
    state.awaitingInstruction,
    step.exerciseId,
    data.settings.voice,
    data.settings.language,
    data.settings.volume,
    data.settings.repeatGuidance,
    data.settings.metronome,
  ]);
  useEffect(() => {
    if (state.status !== "RUNNING" || !cue) return;
    let cancelled = false;
    const key = `cue:${step.exerciseId}:${cue}`;
    const speak =
      data.settings.voice &&
      (data.settings.repeatGuidance ||
        !engine.snapshot.guidanceHeard.includes(key));
    let stopTick = () => {};
    if (speak) {
      void voicePlayer
        .play(`cue-${cue}`, data.settings.language, data.settings.volume)
        .then((ok) => {
          if (cancelled) return;
          if (ok) engine.markGuidance(key);
          else setAudioFailed(true);
        });
    } else if (data.settings.metronome)
      stopTick = metronomeTick(data.settings.volume);
    return () => {
      cancelled = true;
      stopTick();
      voicePlayer.stop();
    };
  }, [
    engine,
    state.status,
    state.index,
    state.revision,
    step.exerciseId,
    cue,
    data.settings.voice,
    data.settings.language,
    data.settings.volume,
    data.settings.repeatGuidance,
    data.settings.metronome,
  ]);
  const currentRemaining = Math.max(
    0,
    Math.ceil(step.duration - state.elapsedMs / 1000),
  );
  const total = seconds(state.steps);
  const progress =
    ((state.steps
      .slice(0, state.index)
      .reduce((sum, s) => sum + s.duration, 0) +
      state.elapsedMs / 1000) /
      total) *
    100;
  const exit = () => {
    engine.pause();
    if (confirm(t("exitConfirm"))) {
      engine.cancel();
      onExit();
    }
  };
  return (
    <div className="training-page">
      <header className="training-header">
        <button className="text-button" onClick={exit}>
          <ChevronLeft size={20} />
          {t("exit")}
        </button>
        <span>{t("training")}</span>
        <div className="training-header-actions">
          <button
            className="icon-button"
            aria-label={t(data.settings.voice ? "voiceOn" : "voiceOff")}
            aria-pressed={data.settings.voice}
            onClick={() => {
              unlockAudio();
              update((d) => ({
                ...d,
                settings: { ...d.settings, voice: !d.settings.voice },
              }));
            }}
          >
            {data.settings.voice ? (
              <Volume2 size={20} />
            ) : (
              <VolumeX size={20} />
            )}
          </button>
          <button
            className="icon-button"
            aria-label={t("fullscreen")}
            onClick={() => {
              if (document.fullscreenElement)
                void document.exitFullscreen().catch(() => {});
              else
                void document.documentElement
                  .requestFullscreen?.()
                  .catch(() => {});
            }}
          >
            <Expand size={19} />
          </button>
        </div>
      </header>
      <div className="training-heading">
        <p className="eyebrow">
          {t("step", { current: state.index + 1, total: state.steps.length })}
        </p>
        <h1>{t(`e.${step.exerciseId}.name`)}</h1>
        {exercises.find((e) => e.id === step.exerciseId)?.clinical && (
          <>
            <ClinicalBadge />
            <p className="field-hint">{t("timerPlaceholder")}</p>
          </>
        )}
        <p>{t(`e.${step.exerciseId}.instructions`)}</p>
      </div>
      {audioFailed && (
        <div className="notice" role="status">
          {t("audioFailed")}
          <button
            className="icon-button"
            onClick={() => setAudioFailed(false)}
            aria-label={t("dismiss")}
          >
            <X size={16} />
          </button>
        </div>
      )}
      <ExerciseStage state={state} engine={engine} reverse={reverse} />
      <div className="training-timer">
        <span>
          <Clock seconds={currentRemaining} />
        </span>
        <small>{t("remaining")}</small>
      </div>
      <div className="playback-controls">
        <button
          className="icon-button"
          aria-label={t("previous")}
          disabled={state.index === 0}
          onClick={() => engine.previous()}
        >
          <SkipBack size={21} />
        </button>
        <button
          className="icon-button"
          aria-label={t("restart")}
          onClick={() => engine.restart()}
        >
          <RotateCcw size={21} />
        </button>
        <button
          className="play-button"
          aria-label={t(state.status === "PAUSED" ? "resume" : "pause")}
          onClick={() => {
            unlockAudio();
            if (state.status === "PAUSED") engine.resume();
            else engine.pause();
          }}
        >
          {state.status === "PAUSED" ? (
            <Play size={27} fill="currentColor" />
          ) : (
            <Pause size={27} fill="currentColor" />
          )}
        </button>
        <button
          className="icon-button"
          aria-label={t("next")}
          onClick={() => engine.next()}
        >
          <SkipForward size={21} />
        </button>
        <button
          className="icon-button"
          aria-label={t("reverse")}
          aria-pressed={reverse}
          disabled={!["circle", "eight"].includes(step.exerciseId)}
          onClick={() => {
            engine.pause();
            setReverse((v) => !v);
          }}
        >
          <RotateCw size={21} />
        </button>
      </div>
      {state.status === "PREPARING" && state.awaitingInstruction && (
        <button
          className="button secondary begin-button"
          onClick={() => engine.instructionDone()}
        >
          {t("start")}
        </button>
      )}
      <div className="training-bottom">
        <button
          className="text-button"
          onClick={() => {
            engine.pause();
            unlockAudio();
            void voicePlayer
              .play(
                step.exerciseId,
                data.settings.language,
                data.settings.volume,
              )
              .then((ok) => {
                if (!ok) setAudioFailed(true);
              });
          }}
        >
          <Volume2 size={16} />
          {t("replay")}
        </button>
        <p>{t("safetyShort")}</p>
        {awake && (
          <p className={`wake-status ${wake}`} role="status">
            {t(
              wake === "active"
                ? "wakeActive"
                : wake === "unavailable"
                  ? "wakeUnavailable"
                  : "keepAwake",
            )}
          </p>
        )}
      </div>
      <div
        className="session-progress"
        role="progressbar"
        aria-label={t("progress")}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progress)}
      >
        <span style={{ width: `${progress}%` }} />
      </div>
    </div>
  );
}

export function Completion({
  state,
  onHome,
}: {
  state: SessionSnapshot;
  onHome: () => void;
}) {
  const { t } = useTranslation();
  const { data } = useStore();
  useEffect(() => {
    if (data.settings.voice)
      void voicePlayer.play(
        "cue-complete",
        data.settings.language,
        data.settings.volume,
      );
    return () => voicePlayer.stop();
  }, [data.settings.voice, data.settings.language, data.settings.volume]);
  return (
    <section className="completion">
      <span className="completion-check">
        <Check size={40} strokeWidth={1.5} />
      </span>
      <p className="eyebrow">
        {state.programName ??
          (state.programId.startsWith("single-")
            ? t(`e.${state.steps[0].exerciseId}.name`)
            : t(`program.${state.programId}`))}
      </p>
      <h1>{t("completeTitle")}</h1>
      <p>{t("completeBody")}</p>
      <div className="completion-stats">
        <div>
          <strong>
            <Clock seconds={Math.floor(state.activeMs / 1000)} />
          </strong>
          <span>{t("actualTime")}</span>
        </div>
        <div>
          <strong>{state.completed.length}</strong>
          <span>{t("completedExercises")}</span>
        </div>
        <div>
          <strong>{statistics(data.history).current}</strong>
          <span>{t("streak")}</span>
        </div>
      </div>
      <button className="button primary" onClick={onHome}>
        {t("backHome")}
      </button>
    </section>
  );
}
