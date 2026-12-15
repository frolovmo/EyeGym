import { availablePrograms, sessionAvailable } from "../config/features";
import { useTranslation } from "react-i18next";
import {
  ArrowRight,
  Check,
  Clock3,
  Flame,
  Leaf,
  Sparkles,
  Sun,
  Wind,
} from "lucide-react";
import type { Program } from "../core/models";
import { homeProgram } from "../core/programs";
import {
  resolveProgram,
  seconds,
  requiresClinicalGuidance,
} from "../core/exercises";
import { localDay, statistics } from "../core/statistics";
import { useStore } from "../app/store";
import { Clock, EyeLogo, ClinicalBadge } from "../components/ui";

const programIcons = [Wind, Sun, Sparkles, Leaf];
export function Home({
  onStart,
  onRecover,
}: {
  onStart: (program: Program) => void;
  onRecover: () => void;
}) {
  const { t } = useTranslation();
  const { data, update } = useStore();
  const stats = statistics(data.history);
  const todayDone = stats.days.has(localDay());
  const quick = homeProgram(data);
  const programs = availablePrograms(data.programs);
  return (
    <>
      <section className="home-greeting">
        <p className="eyebrow">
          <span /> {t("eyebrow")}
        </p>
        <h1>{t("greeting")}</h1>
        <p className="intro">{t("intro")}</p>
      </section>
      {data.checkpoint && (
        <section className="recovery panel">
          <div>
            <h2>{t("recoverTitle")}</h2>
            <p>
              {t(
                data.checkpoint && sessionAvailable(data.checkpoint)
                  ? "recoverBody"
                  : "unavailableSession",
              )}
            </p>
          </div>
          <div className="button-row">
            {sessionAvailable(data.checkpoint) && (
              <button className="button primary" onClick={onRecover}>
                {t("recover")}
              </button>
            )}
            <button
              className="text-button"
              onClick={() => update((d) => ({ ...d, checkpoint: null }))}
            >
              {t("discard")}
            </button>
          </div>
        </section>
      )}
      <section className="hero">
        <div className="hero-copy">
          <span className="pill">
            <Leaf size={14} />
            {t("today")}
          </span>
          <h2>{t("tagline")}</h2>
          {requiresClinicalGuidance(quick.steps) && <ClinicalBadge />}
          <p>
            {quick.custom ? quick.name : t(`programDescription.${quick.id}`)}
          </p>
          <button className="button cream" onClick={() => onStart(quick)}>
            {quick.id === "quick"
              ? t("quickStart")
              : t("startNamed", {
                  name: quick.custom ? quick.name : t(`program.${quick.id}`),
                })}
            <ArrowRight size={19} />
          </button>
          <span className="hero-meta">
            <Clock3 size={14} />
            <Clock seconds={seconds(resolveProgram(quick, data))} /> ·{" "}
            {t("exerciseCount", { count: resolveProgram(quick, data).length })}
          </span>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="orbit orbit-one" />
          <div className="orbit orbit-two" />
          <div className="orbit orbit-three" />
          <div className="art-eye">
            <EyeLogo />
          </div>
          <span className="art-spark spark-one">✦</span>
          <span className="art-spark spark-two">✦</span>
          <div className="art-caption">{t("breatheCaption")}</div>
        </div>
      </section>
      <section className="daily-strip">
        <div className="today-mark">
          {todayDone ? <Check size={20} /> : <Sun size={20} />}
        </div>
        <div>
          <span className="small-label">{t("today")}</span>
          <strong>{t(todayDone ? "todayDone" : "todayEmpty")}</strong>
        </div>
        <div className="strip-stat">
          <Flame size={20} />
          <strong>{stats.current}</strong>
          <span>{t("streak")}</span>
        </div>
        <div className="strip-stat">
          <Clock3 size={20} />
          <strong>{Math.floor(stats.seconds / 60)}</strong>
          <span>{t("minutes")}</span>
        </div>
      </section>
      <div className="section-heading">
        <div>
          <h2>{t("programs")}</h2>
          <p>{t("programHint")}</p>
        </div>
        <span className="section-number">
          01 —{" "}
          {String(programs.filter((p) => !p.custom).length).padStart(2, "0")}
        </span>
      </div>
      <div className="program-grid">
        {programs
          .filter((p) => !p.custom)
          .map((program, index) => {
            const Icon = programIcons[index] ?? Leaf;
            const resolved = resolveProgram(program, data);
            return (
              <article
                className={`program-card program-${index}`}
                key={program.id}
              >
                <div className="program-top">
                  <span className="program-icon">
                    <Icon size={25} strokeWidth={1.5} />
                  </span>
                </div>
                <button
                  className="program-main"
                  onClick={() => onStart(program)}
                >
                  <h3>{t(`program.${program.id}`)}</h3>
                  {program.id === "strabismus" && <ClinicalBadge />}
                  <p>{t(`programDescription.${program.id}`)}</p>
                  <div className="program-footer">
                    <span>
                      <Clock seconds={seconds(resolved)} />{" "}
                      <span className="meta-dot">·</span>{" "}
                      {t("exerciseCount", { count: resolved.length })}
                    </span>
                    <ArrowRight size={19} />
                  </div>
                </button>
              </article>
            );
          })}
      </div>
      <section className="custom-section">
        <div className="section-heading">
          <div>
            <h2>{t("custom")}</h2>
            <p>{t("customHint")}</p>
          </div>
          <a className="button secondary" href="#settings">
            {t("manageInSettings")}
          </a>
        </div>
        {programs
          .filter((p) => p.custom)
          .map((p) => (
            <div className="custom-row panel" key={p.id}>
              <Leaf size={22} />
              <div>
                <h3>{p.name}</h3>
                {requiresClinicalGuidance(p.steps) && <ClinicalBadge />}
                <p>
                  <Clock seconds={seconds(resolveProgram(p, data))} /> ·{" "}
                  {t("exerciseCount", {
                    count: resolveProgram(p, data).length,
                  })}
                </p>
              </div>
              <button
                className="icon-button"
                aria-label={`${t("start")}: ${p.name}`}
                onClick={() => onStart(p)}
              >
                <ArrowRight size={20} />
              </button>
            </div>
          ))}
      </section>
      <aside className="rule-card">
        <span className="rule-symbol" aria-hidden="true">
          20<span>20</span>20
        </span>
        <div>
          <h3>{t("ruleTitle")}</h3>
          <p>{t("rule")}</p>
        </div>
      </aside>
    </>
  );
}
