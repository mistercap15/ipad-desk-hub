"use client";

import { CalendarIcon } from "@/components/Icons";
import { calendarDate, monthMatrix, nextSessionWhen } from "@/lib/time";

const HEADS = ["S", "M", "T", "W", "T", "F", "S"];

export function MonthCalendar({
  now,
  preMarketLabel,
  preMarketTime,
  className,
}: {
  now: Date;
  preMarketLabel: string;
  preMarketTime: string;
  className?: string;
}) {
  const today = calendarDate(now);
  const rows = monthMatrix(today.year, today.month);
  const when = nextSessionWhen(now);
  return (
    <article data-calendar={today.monthLong} className={`flex min-h-0 flex-col ${className ?? ""}`}>
      <header className="flex items-baseline justify-between gap-3">
        <h2 className="text-[min(2.05cqh,1.65cqw)] font-semibold tracking-[0.16em] text-white">{today.monthLong.toUpperCase()}</h2>
        <p className="font-medium tabular-nums text-[min(1.7cqh,1.4cqw)] text-[#f6a31e]">{today.year}</p>
      </header>
      <div className="mt-[0.7cqh] grid grid-cols-7 text-center text-[min(1.15cqh,0.98cqw)] font-semibold tracking-[0.14em]">
        {HEADS.map((label, index) => (
          <span key={`${label}-${index}`} className={index === 0 || index === 6 ? "text-white/28" : "text-white/40"}>
            {label}
          </span>
        ))}
      </div>
      <div
        className="mt-[0.25cqh] grid min-h-0 flex-1 grid-cols-7"
        style={{ gridTemplateRows: `repeat(${rows.length}, minmax(0, 1fr))` }}
      >
        {rows.flatMap((week, row) =>
          week.map((day, column) => {
            const weekend = column === 0 || column === 6;
            const isToday = day === today.day;
            return (
              <div key={`${row}-${column}`} className="grid place-items-center">
                {day != null &&
                  (isToday ? (
                    <span className="grid aspect-square h-[min(2.55cqh,78%)] place-items-center rounded-full bg-[#f6a31e] text-[min(1.4cqh,1.15cqw)] font-semibold text-[#1a1004] shadow-[0_0_16px_rgba(246,163,30,0.72)]">
                      {day}
                    </span>
                  ) : (
                    <span
                      className={`text-[min(1.5cqh,1.22cqw)] font-medium tabular-nums ${weekend ? "text-white/32" : "text-white/82"}`}
                    >
                      {day}
                    </span>
                  ))}
              </div>
            );
          }),
        )}
      </div>
      <footer className="mt-[0.7cqh] flex items-center justify-between gap-3 rounded-full border border-[#f6a31e]/40 bg-[#f6a31e]/10 px-[1cqw] py-[0.7cqh] text-[min(1.45cqh,1.2cqw)]">
        <span className="flex min-w-0 items-center gap-[0.55cqw] text-[#f6a31e]">
          <CalendarIcon className="h-[1.1em] w-[1.1em] shrink-0" />
          <span className="truncate">
            {when} · {preMarketLabel}
          </span>
        </span>
        <span className="shrink-0 font-semibold tabular-nums text-[#f6a31e]">{preMarketTime}</span>
      </footer>
    </article>
  );
}
