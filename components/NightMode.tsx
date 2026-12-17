"use client";

import { useState } from "react";
import { FocusRing } from "@/components/FocusRing";
import { CalendarIcon, PauseIcon, PlayIcon, ResetIcon, TomatoIcon, WeatherGlyph } from "@/components/Icons";
import type { Priority } from "@/lib/types";
import { clockParts, dateLabel } from "@/lib/time";
import type { WeatherIconName } from "@/lib/weather-ui";

export function NightMode({
  now,
  tempC,
  weatherIcon,
  weatherLabel,
  timerLabel,
  timerProgress,
  timerRunning,
  onToggleTimer,
  onResetTimer,
  priorities,
  onTogglePriority,
  onEditPriority,
  preMarketLabel,
  preMarketTime,
}: {
  now: Date;
  tempC: number | null;
  weatherIcon: WeatherIconName;
  weatherLabel: string;
  timerLabel: string;
  timerProgress: number;
  timerRunning: boolean;
  onToggleTimer: () => void;
  onResetTimer: () => void;
  priorities: Priority[];
  onTogglePriority: (id: string) => void;
  onEditPriority: (id: string, text: string) => void;
  preMarketLabel: string;
  preMarketTime: string;
}) {
  const clock = clockParts(now);
  const temp = tempC == null ? null : Math.round(tempC);
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  return (
    <section className="grid h-full min-h-0 grid-cols-[1.05fr_0.95fr] gap-[2.2cqw] px-[4.6cqw] pb-[5cqh] pt-[6.2cqh]">
      <div className="flex min-w-0 flex-col justify-center gap-[2.8cqh] pb-[3cqh]">
        <p
          className="text-[min(21cqh,16cqw)] font-semibold leading-[0.84] tracking-[-0.05em] text-[#f6a31e] tabular-nums"
          aria-label={`${clock.hh}:${clock.mm} India Standard Time`}
        >
          {clock.hh}
          <span className="relative -top-[0.04em]">:</span>
          {clock.mm}
        </p>
        <p className="text-[min(3.6cqh,2.6cqw)] font-medium tracking-[-0.02em] text-white/85">{dateLabel(now)}</p>
        <p className="flex items-center gap-[0.7cqw] text-[min(2.7cqh,2.1cqw)]">
          <WeatherGlyph name={weatherIcon} className="h-[1.25em] w-[1.25em] text-[#f6a31e]" />
          <span className="sr-only">{weatherLabel}</span>
          <span className="font-medium text-white/90">{temp != null ? `${temp}°C` : "—°C"}</span>
          <span className="text-white/55">Pune</span>
        </p>
      </div>

      <div className="grid min-h-0 grid-rows-[0.92fr_1.18fr] gap-[1.7cqh]">
        <article className="night-card flex min-h-0 flex-col px-[1.6cqw] py-[1.5cqh]">
          <p className="text-[min(1.45cqh,1.25cqw)] font-semibold tracking-[0.18em] text-[#f6a31e]">FOCUS TIMER</p>
          <div className="grid min-h-0 flex-1 grid-cols-[1.25fr_0.75fr] items-center">
            <div className="grid h-full place-items-center">
              <FocusRing progress={timerProgress} tone="amber" className="aspect-square h-[86%] max-w-full">
                <div className="text-center">
                  <div className="text-[min(4.6cqh,3.4cqw)] font-semibold leading-none tracking-[-0.04em] text-white tabular-nums">
                    {timerLabel}
                  </div>
                  <div className="mt-[0.55cqh] text-[min(1.15cqh,1cqw)] font-medium tracking-[0.18em] text-white/55">
                    REMAINING
                  </div>
                </div>
              </FocusRing>
            </div>
            <div className="flex flex-col items-center text-center">
              <TomatoIcon className="h-[6.4cqh] w-[6.4cqh]" />
              <p className="mt-[0.7cqh] text-[min(1.35cqh,1.15cqw)] font-semibold tracking-[0.16em] text-[#f6a31e]">
                POMODORO
              </p>
              <p className="text-[min(1.35cqh,1.15cqw)] font-semibold tracking-[0.16em] text-[#f6a31e]">SESSION</p>
              <div className="mt-[1cqh] flex items-center gap-2">
                <button
                  type="button"
                  onClick={onToggleTimer}
                  aria-label={timerRunning ? "Pause pomodoro" : "Start pomodoro"}
                  className="grid h-[4.2cqh] w-[4.2cqh] place-items-center rounded-full border border-[#f6a31e]/70 text-[#f6a31e] hover:bg-[#f6a31e]/10"
                >
                  {timerRunning ? <PauseIcon /> : <PlayIcon />}
                </button>
                <button
                  type="button"
                  onClick={onResetTimer}
                  aria-label="Reset pomodoro"
                  className="grid h-[4.2cqh] w-[4.2cqh] place-items-center rounded-full border border-[#f6a31e]/40 text-[#f6a31e]/80 hover:bg-[#f6a31e]/10"
                >
                  <ResetIcon className="h-[1.8cqh] w-[1.8cqh]" />
                </button>
              </div>
            </div>
          </div>
        </article>

        <article className="night-card flex min-h-0 flex-col px-[1.5cqw] py-[1.45cqh]">
          <p className="text-[min(1.45cqh,1.25cqw)] font-semibold tracking-[0.16em] text-white/75">
            TODAY&apos;S <span className="text-[#f6a31e]">3</span> PRIORITIES
          </p>
          <ul className="mt-[0.6cqh] flex min-h-0 flex-1 flex-col">
            {priorities.map((item) => (
              <li key={item.id} className="flex min-h-0 flex-1 items-center gap-[0.8cqw] border-b border-white/10 last:border-b-0">
                <button
                  type="button"
                  aria-pressed={item.done}
                  aria-label={item.done ? `Mark not done: ${item.text || "priority"}` : `Mark done: ${item.text || "priority"}`}
                  onClick={() => onTogglePriority(item.id)}
                  className={`grid h-[2.15cqh] w-[2.15cqh] shrink-0 place-items-center rounded-[5px] border ${
                    item.done ? "border-[#f6a31e] bg-[#f6a31e] text-[#1a1206]" : "border-white/35 text-transparent"
                  }`}
                >
                  <svg viewBox="0 0 24 24" className="h-[70%] w-[70%]" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden>
                    <path d="m5 12.5 4.2 4.2L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
                {editing === item.id ? (
                  <input
                    autoFocus
                    value={draft}
                    maxLength={60}
                    onChange={(event) => setDraft(event.target.value)}
                    onBlur={() => {
                      onEditPriority(item.id, draft);
                      setEditing(null);
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") event.currentTarget.blur();
                      if (event.key === "Escape") setEditing(null);
                    }}
                    className="w-full bg-transparent text-[min(1.9cqh,1.55cqw)] text-white outline-none"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(item.id);
                      setDraft(item.text);
                    }}
                    className={`min-w-0 flex-1 truncate text-left text-[min(1.9cqh,1.55cqw)] ${
                      item.done ? "text-white/35 line-through" : "text-white/90"
                    }`}
                  >
                    {item.text || "Add a priority"}
                  </button>
                )}
              </li>
            ))}
          </ul>
          <div className="mt-[1cqh] flex items-center justify-between rounded-full border border-[#f6a31e]/45 px-[1cqw] py-[0.75cqh] text-[min(1.6cqh,1.35cqw)]">
            <span className="flex min-w-0 items-center gap-2 text-[#f6a31e]">
              <CalendarIcon className="h-[1.1em] w-[1.1em] shrink-0" />
              <span className="truncate">{preMarketLabel}</span>
            </span>
            <span className="shrink-0 font-medium tabular-nums text-[#f6a31e]">{preMarketTime}</span>
          </div>
        </article>
      </div>
    </section>
  );
}
