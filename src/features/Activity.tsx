import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Flame,
  Leaf,
} from "lucide-react";
import { useStore } from "../app/store";
import { localDay, statistics } from "../core/statistics";
import { Clock, Empty, PageTitle } from "../components/ui";

export function Activity() {
  const { t } = useTranslation();
  const { data } = useStore();
  const stats = statistics(data.history);
  const [month, setMonth] = useState(
    () => new Date(new Date().getFullYear(), new Date().getMonth(), 1),
  );
  const locale = data.settings.language === "ru" ? "ru-RU" : "en-GB";
  const offset = (month.getDay() + 6) % 7;
  const count = new Date(
    month.getFullYear(),
    month.getMonth() + 1,
    0,
  ).getDate();
  const monday = new Date();
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  const week = Array.from({ length: 7 }, (_, i) => {
    const day = new Date(monday);
    day.setDate(day.getDate() + i);
    const key = localDay(day);
    return {
      day,
      key,
      total: data.history
        .filter((r) => r.localDay === key)
        .reduce((s, r) => s + r.activeSeconds, 0),
    };
  });
  const max = Math.max(60, ...week.map((d) => d.total));
  return (
    <>
      <PageTitle title={t("activityTitle")} subtitle={t("activityIntro")} />
      <div className="stats-grid">
        {[
          { label: "sessions", value: stats.sessions, Icon: Leaf },
          {
            label: "totalTime",
            value: `${Math.floor(stats.seconds / 60)} ${t("minutes")}`,
            Icon: Clock3,
          },
          { label: "streak", value: stats.current, Icon: Flame },
          { label: "longestStreak", value: stats.longest, Icon: CalendarDays },
        ].map(({ label, value, Icon }) => (
          <div className="stat-card panel" key={label}>
            <Icon size={22} strokeWidth={1.6} />
            <strong>{value}</strong>
            <span>{t(label)}</span>
          </div>
        ))}
      </div>
      <div className="activity-grid">
        <section className="panel week-panel">
          <h2>{t("thisWeek")}</h2>
          <div className="week-chart">
            {week.map(({ day, key, total }) => (
              <div className="week-column" key={key}>
                <span className="week-value">{Math.round(total / 60)}</span>
                <div className="bar-track">
                  <span
                    className={key === localDay() ? "today-bar" : ""}
                    style={{
                      height: `${total ? Math.max(3, (total / max) * 100) : 0}%`,
                    }}
                  />
                </div>
                <span>
                  {new Intl.DateTimeFormat(locale, { weekday: "short" }).format(
                    day,
                  )}
                </span>
              </div>
            ))}
          </div>
          <p className="field-hint">{t("minutes")}</p>
        </section>
        <section className="panel calendar-panel">
          <div className="calendar-heading">
            <h2>
              {new Intl.DateTimeFormat(locale, {
                month: "long",
                year: "numeric",
              }).format(month)}
            </h2>
            <div>
              <button
                className="icon-button"
                aria-label={t("previousMonth")}
                onClick={() =>
                  setMonth(
                    new Date(month.getFullYear(), month.getMonth() - 1, 1),
                  )
                }
              >
                <ChevronLeft size={19} />
              </button>
              <button
                className="icon-button"
                aria-label={t("nextMonth")}
                onClick={() =>
                  setMonth(
                    new Date(month.getFullYear(), month.getMonth() + 1, 1),
                  )
                }
              >
                <ChevronRight size={19} />
              </button>
            </div>
          </div>
          <div className="calendar-grid">
            {(t("weekDays", { returnObjects: true }) as string[]).map(
              (d, i) => (
                <span className="calendar-weekday" key={i}>
                  {d}
                </span>
              ),
            )}
            {Array.from({ length: offset }, (_, i) => (
              <span key={`blank-${i}`} />
            ))}
            {Array.from({ length: count }, (_, i) => {
              const date = new Date(
                month.getFullYear(),
                month.getMonth(),
                i + 1,
              );
              const key = localDay(date);
              const active = stats.days.has(key);
              return (
                <span
                  key={key}
                  className={`calendar-day ${active ? "active-day" : ""} ${key === localDay() ? "calendar-today" : ""}`}
                  aria-label={`${new Intl.DateTimeFormat(locale, { dateStyle: "full" }).format(date)}: ${t(active ? "completedDay" : "noActivity")}`}
                >
                  {i + 1}
                  {active && <span />}
                </span>
              );
            })}
          </div>
        </section>
      </div>
      <div className="section-heading">
        <h2>{t("history")}</h2>
      </div>
      {!data.history.length ? (
        <Empty>{t("noHistory")}</Empty>
      ) : (
        <div className="history-list panel">
          {[...data.history]
            .reverse()
            .slice(0, 30)
            .map((r) => (
              <div className="history-row" key={r.id}>
                <span className="history-icon">
                  <Leaf size={19} />
                </span>
                <div>
                  <strong>
                    {r.programName ??
                      (r.programId.startsWith("single-")
                        ? t(`e.${r.programId.slice(7)}.name`)
                        : t(`program.${r.programId}`, {
                            defaultValue: t("custom"),
                          }))}
                  </strong>
                  <span>
                    {new Intl.DateTimeFormat(locale, {
                      dateStyle: "medium",
                      timeStyle: "short",
                    }).format(new Date(r.completedAt))}
                  </span>
                </div>
                <div className="history-duration">
                  <Clock seconds={Math.floor(r.activeSeconds)} />
                  <span>
                    {t("exerciseCount", { count: r.completedExercises })}
                  </span>
                </div>
              </div>
            ))}
        </div>
      )}
    </>
  );
}
