"use client";

import type { ReactNode } from "react";
import { FocusRing } from "@/components/FocusRing";
import {
  ArrowIcon,
  BarsIcon,
  CalendarIcon,
  LayersIcon,
  PauseIcon,
  PharmaIcon,
  PlayIcon,
  PulseIcon,
  ResetIcon,
  ShieldIcon,
  WeatherGlyph,
} from "@/components/Icons";
import { formatPct, signOf } from "@/lib/format";
import type { Quote } from "@/lib/market-types";
import type { TrapRisk } from "@/lib/types";
import { clockParts, dateLabel } from "@/lib/time";
import type { WeatherIconName } from "@/lib/weather-ui";

const RISK_COLOR: Record<TrapRisk, string> = {
  LOW: "text-[#30d158]",
  MEDIUM: "text-[#f6a31e]",
  HIGH: "text-[#ff5b54]",
};

export function StandbyMode({
  now,
  tempC,
  weatherIcon,
  weatherLabel,
  panchangLabel,
  panchangTitle,
  nifty,
  gold,
  tickerStatus,
  focusSector,
  trapRisk,
  timerLabel,
  timerProgress,
  timerRunning,
  onToggleTimer,
  onResetTimer,
}: {
  now: Date;
  tempC: number | null;
  weatherIcon: WeatherIconName;
  weatherLabel: string;
  panchangLabel: string;
  panchangTitle: string;
  nifty: Quote | null;
  gold: Quote | null;
  tickerStatus: string;
  focusSector: string;
  trapRisk: TrapRisk;
  timerLabel: string;
  timerProgress: number;
  timerRunning: boolean;
  onToggleTimer: () => void;
  onResetTimer: () => void;
}) {
  const clock = clockParts(now);
  const temp = tempC == null ? null : Math.round(tempC);
  return (
    <section className="grid h-full min-h-0 grid-cols-[1.08fr_0.92fr] gap-[2cqw] px-[4.2cqw] pb-[4.6cqh] pt-[5.4cqh]">
      <div className="flex min-w-0 flex-col justify-center gap-[2.5cqh] pb-[2cqh]">
        <p
          className="text-[min(21.5cqh,16.2cqw)] font-semibold leading-[0.84] tracking-[-0.055em] text-white tabular-nums"
          aria-label={`${clock.hh}:${clock.mm} India Standard Time`}
        >
          {clock.hh}
          <span className="relative -top-[0.04em] mx-[0.02em]">:</span>
          {clock.mm}
        </p>
        <p className="flex items-center gap-[0.7cqw] text-[min(3.15cqh,2.35cqw)] font-medium tracking-[-0.02em] text-white/80">
          <span>
            {dateLabel(now)}
            {temp != null ? `, Pune ${temp}°C` : ", Pune"}
          </span>
          <WeatherGlyph
            name={weatherIcon}
            className="h-[1.15em] w-[1.15em] text-[#ffc53d]"
          />
          <span className="sr-only">{weatherLabel}</span>
        </p>
        <div
          title={panchangTitle}
          className="inline-flex w-fit max-w-full items-center gap-[0.7cqw] rounded-full border border-[#f6a31e]/55 bg-[#f6a31e]/10 px-[1.3cqw] py-[0.9cqh] text-[min(1.85cqh,1.55cqw)] font-semibold text-[#ffb020]"
        >
          <CalendarIcon className="h-[1.15em] w-[1.15em] shrink-0" />
          <span className="truncate" data-panchang>
            Panchang: {panchangLabel}
          </span>
        </div>
      </div>

      <div className="grid min-h-0 min-w-0 grid-rows-[0.86fr_0.92fr_1.28fr] gap-[1.55cqh]">
        <article className="desk-card flex min-h-0 flex-col justify-center px-[1.5cqw] py-[1.3cqh]">
          <header className="flex items-center gap-[0.6cqw] text-[min(2.15cqh,1.7cqw)] font-semibold text-white">
            <PulseIcon />
            <span>Market Ticker</span>
            <span className="ml-auto text-[min(1.25cqh,1.15cqw)] font-medium tracking-[0.14em] text-white/35">
              {tickerStatus}
            </span>
          </header>
          <div className="mt-[0.7cqh] flex flex-col">
            <TickerRow icon={<BarsIcon />} label="NIFTY 50" quote={nifty} />
            <div className="mx-[0.2cqw] h-px bg-white/10" />
            <TickerRow icon={<LayersIcon />} label="MCX GOLD" quote={gold} proxy />
          </div>
        </article>

        <article className="desk-card flex min-h-0 flex-col justify-center px-[1.5cqw] py-[1.35cqh]">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-[1cqw]">
            <div className="min-w-0">
              <p className="text-[min(1.7cqh,1.45cqw)] text-white/60">Focus Sector:</p>
              <p className="truncate text-[min(3.5cqh,2.7cqw)] font-semibold tracking-[0.03em] text-white">
                {focusSector.toUpperCase()}
              </p>
            </div>
            <div className="grid h-[6.6cqh] w-[6.6cqh] place-items-center rounded-[1.5cqh] border border-[#30d158]/70 bg-[#30d158]/10 text-[#30d158] shadow-[0_0_18px_rgba(48,209,88,0.28)]">
              <PharmaIcon className="h-[58%] w-[58%]" />
            </div>
          </div>
          <div className="my-[1.15cqh] h-px bg-white/10" />
          <div className="flex items-center justify-between text-[min(1.85cqh,1.55cqw)] text-white/75">
            <p>
              Trap Risk: <span className={`font-semibold tracking-wide ${RISK_COLOR[trapRisk]}`}>{trapRisk}</span>
            </p>
            <ShieldIcon className={`h-[2.4cqh] w-[2.4cqh] ${RISK_COLOR[trapRisk]}`} />
          </div>
        </article>

        <article className="desk-card relative flex min-h-0 flex-col px-[1.4cqw] pb-[1cqh] pt-[1.25cqh]">
          <header className="flex items-center justify-between text-[min(1.8cqh,1.5cqw)] text-white/80">
            <span>Focus Timer</span>
            <span className="flex items-center gap-1 text-white/50">
              <button
                type="button"
                onClick={onResetTimer}
                aria-label="Reset focus timer"
                className="grid h-[2.6cqh] w-[2.6cqh] place-items-center rounded-full text-white/45 hover:bg-white/10 hover:text-white"
              >
                <ResetIcon className="h-[1.5cqh] w-[1.5cqh]" />
              </button>
              <span className="tabular-nums">{timerLabel}</span>
            </span>
          </header>
          <div className="grid min-h-0 flex-1 place-items-center">
            <div className="relative aspect-square h-[86%]">
              <FocusRing progress={timerProgress} tone="green" className="h-full w-full">
                <span className="text-[min(6.1cqh,4.6cqw)] font-semibold leading-none tracking-[-0.04em] text-white tabular-nums">
                  {timerLabel}
                </span>
              </FocusRing>
              <button
                type="button"
                onClick={onToggleTimer}
                aria-label={timerRunning ? "Pause focus timer" : "Start focus timer"}
                className="absolute left-1/2 top-[88%] grid h-[23%] w-[23%] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-[#30d158] text-white shadow-[0_0_0_5px_rgba(12,12,12,0.92),0_0_16px_rgba(48,209,88,0.7)]"
              >
                {timerRunning ? <PauseIcon /> : <PlayIcon />}
              </button>
            </div>
          </div>
        </article>
      </div>
    </section>
  );
}

function TickerRow({
  icon,
  label,
  quote,
  proxy = false,
}: {
  icon: ReactNode;
  label: string;
  quote: Quote | null;
  proxy?: boolean;
}) {
  const pct = quote?.changePercent ?? null;
  const tone = signOf(pct);
  const color = tone === "up" ? "text-[#30d158]" : tone === "down" ? "text-[#ff5b54]" : "text-white/45";
  return (
    <div className="flex items-center gap-[0.8cqw] py-[1.05cqh] text-[min(2cqh,1.65cqw)]">
      <span className="text-white/80">{icon}</span>
      <span className="font-medium text-white">{label}</span>
      {proxy && (
        <span title={quote?.note ?? "INR proxy, not an official MCX print"} className="text-[0.62em] font-semibold tracking-[0.14em] text-white/35">
          INR PROXY
        </span>
      )}
      <span className={`ml-auto flex items-center gap-1 font-semibold tabular-nums ${color}`}>
        {formatPct(pct)}
        {tone !== "flat" && <ArrowIcon up={tone === "up"} className="h-[0.85em] w-[0.85em]" />}
      </span>
    </div>
  );
}
