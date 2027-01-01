"use client";

import { useMemo, useState, type CSSProperties } from "react";
import { sessionCountdown } from "@/lib/session";
import { calendarDate, istAt, istParts, monthMatrix, nextSessionWhen } from "@/lib/time";

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const MON_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const WD_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

export function MotionCalendar({
  now,
  preMarketLabel,
  preMarketTime,
  focusSector,
  tearKey,
  showSeconds = true,
  index = 1,
  className = "",
}: {
  now: Date;
  preMarketLabel: string;
  preMarketTime: string;
  focusSector?: string;
  tearKey: number;
  showSeconds?: boolean;
  index?: number;
  className?: string;
}) {
  const today = calendarDate(now);
  const [view, setView] = useState({ y: today.year, m: today.month });
  const [dir, setDir] = useState<"" | "next" | "prev">("");
  const [navKey, setNavKey] = useState(0);
  const [sel, setSel] = useState<number | null>(null);

  const cells = useMemo(() => monthMatrix(view.y, view.m).flat(), [view]);
  const when = nextSessionWhen(now);
  const session = sessionCountdown(now);
  const sessionText =
    session.hours > 0
      ? `${session.kicker} ${session.hours}h ${pad(session.minutes)}m`
      : showSeconds
        ? `${session.kicker} ${pad(session.minutes)}:${pad(session.seconds)}`
        : `${session.kicker} ${session.minutes}m`;
  const pills = [`${when} · ${preMarketLabel} · ${preMarketTime}`, sessionText, focusSector ? `Focus · ${focusSector}` : ""].filter(
    (pill) => pill.length > 0,
  );
  const firstWeekday = istParts(istAt(today.year, today.month, 1, 12, 0)).weekday;
  const week = Math.ceil((today.day + firstWeekday) / 7);

  const shift = (delta: number) => {
    setDir(delta > 0 ? "next" : "prev");
    setNavKey((key) => key + 1);
    setSel(null);
    setView((current) => {
      const next = new Date(current.y, current.m - 1 + delta, 1);
      return { y: next.getFullYear(), m: next.getMonth() + 1 };
    });
  };

  let selected = "";
  if (sel != null) {
    const parts = istParts(istAt(view.y, view.m, sel, 12, 0));
    selected = `${WD_SHORT[parts.weekday]}, ${sel} ${MON_SHORT[view.m - 1]} ${view.y}`;
    if (view.y === today.year && view.m === today.month && sel === today.day) {
      selected += ` · ${when} · ${preMarketLabel}`;
    }
  }

  return (
    <section className={`card cal enter ${className}`} style={{ ["--i" as string]: index } as CSSProperties} data-calendar={MONTHS[today.month - 1]}>
      <div className="cal-head">
        <div className={`tear${tearKey > 0 ? " flip" : ""}`} key={tearKey}>
          <div className="tear-rings" aria-hidden>
            <i />
            <i />
            <i />
          </div>
          <div className="tear-card">
            <div className="tear-month">
              {MON_SHORT[today.month - 1]} {today.year}
            </div>
            <div className="tear-day">{today.day}</div>
            <div className="tear-wd">{WEEKDAYS[today.weekday]}</div>
          </div>
          <div className="tear-flip" aria-hidden>
            <div className="tear-day">{today.day}</div>
            <div className="tear-wd">{WEEKDAYS[today.weekday]}</div>
          </div>
        </div>
        <div className="cal-title">
          <div className="label">Calendar</div>
          <div className="cal-nav">
            <button type="button" className="navbtn" aria-label="Previous month" onClick={() => shift(-1)}>
              ‹
            </button>
            <h3>
              {MONTHS[view.m - 1]} {view.y}
            </h3>
            <button type="button" className="navbtn" aria-label="Next month" onClick={() => shift(1)}>
              ›
            </button>
          </div>
          <div className="cal-sub">
            {WEEKDAYS[today.weekday]}, {today.day} {MON_SHORT[today.month - 1]} · Week {week}
          </div>
        </div>
      </div>
      <div className="calwrap">
        <div className={`calgrid ${dir}`} key={`g${navKey}`}>
          {WD_SHORT.map((label, index) => (
            <div className={`wd${index === 0 || index === 6 ? " we" : ""}`} key={label}>
              {label[0]}
            </div>
          ))}
          {cells.map((day, idx) => {
            if (day == null) return <div className="day blank" key={`b${idx}`} />;
            const weekend = idx % 7 === 0 || idx % 7 === 6;
            const isToday = view.y === today.year && view.m === today.month && day === today.day;
            const cls = ["day", weekend ? "we" : "", isToday ? "today" : "", sel === day && !isToday ? "sel" : ""]
              .filter(Boolean)
              .join(" ");
            return (
              <button
                type="button"
                className={cls}
                key={`d${day}`}
                style={{ ["--d" as string]: idx } as CSSProperties}
                aria-pressed={sel === day || isToday}
                onClick={() => setSel(day)}
              >
                {day}
              </button>
            );
          })}
        </div>
      </div>
      {selected ? (
        <div className="selinfo" key={`${sel}-${view.m}`}>
          {selected}
        </div>
      ) : null}
      <div className="ticker" role="status" aria-label={pills.join(". ")}>
        <div className="ticker-track" aria-hidden>
          {[0, 1].map((copy) => (
            <span className="ticker-set" key={copy}>
              {pills.map((pill) => (
                <span className="tpill" key={`${copy}-${pill}`}>
                  <i />
                  {pill}
                </span>
              ))}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
