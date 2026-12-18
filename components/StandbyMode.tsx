"use client";

import type { ReactNode } from "react";
import { MarketSession, type Cue } from "@/components/MarketSession";
import { ArrowIcon, BarsIcon, CalendarIcon, LayersIcon, PharmaIcon, PulseIcon, ShieldIcon, WeatherGlyph } from "@/components/Icons";
import { RollingClock } from "@/components/RollingClock";
import { formatPct, signOf } from "@/lib/format";
import type { Quote } from "@/lib/market-types";
import type { Panchang } from "@/lib/panchang";
import type { TrapRisk } from "@/lib/types";
import { calendarDate } from "@/lib/time";
import type { WeatherIconName } from "@/lib/weather-ui";

const RISK_COLOR: Record<TrapRisk, string> = {
  LOW: "text-[#30d158]",
  MODERATE: "text-[#f6a31e]",
  HIGH: "text-[#ff5b54]",
};

export function StandbyMode({
  now,
  tempC,
  weatherIcon,
  weatherLabel,
  city,
  panchang,
  nifty,
  gold,
  tickerStatus,
  focusSector,
  trapRisk,
  cues,
}: {
  now: Date;
  tempC: number | null;
  weatherIcon: WeatherIconName;
  weatherLabel: string;
  city: string;
  panchang: Panchang;
  nifty: Quote | null;
  gold: Quote | null;
  tickerStatus: string;
  focusSector: string;
  trapRisk: TrapRisk;
  cues: Cue[];
}) {
  const date = calendarDate(now);
  const temp = tempC == null ? null : Math.round(tempC);
  return (
    <section className="mode-standby grid h-full min-h-0 grid-cols-[1.08fr_0.92fr] gap-[2cqw]">
      <div className="flex min-w-0 flex-col justify-center gap-[1.7cqh]">
        <RollingClock now={now} tone="light" className="text-[min(15.2cqh,11.15cqw)]" />
        <div>
          <p className="text-[min(1.45cqh,1.18cqw)] font-semibold tracking-[0.22em] text-white/40">{date.weekdayLong.toUpperCase()}</p>
          <p className="mt-[0.35cqh] text-[min(4.15cqh,3.15cqw)] font-semibold leading-none tracking-[-0.04em] text-white">
            {date.day} <span className="font-medium text-white/80">{date.monthLong}</span>
          </p>
        </div>
        <p className="flex items-center gap-[0.6cqw] text-[min(2.25cqh,1.75cqw)]" data-city={city}>
          <WeatherGlyph name={weatherIcon} className="h-[1.15em] w-[1.15em] text-[#ffc53d]" />
          <span className="sr-only">{weatherLabel}</span>
          <span className="font-semibold tabular-nums text-white">{temp != null ? `${temp}°` : "—°"}</span>
          <span className="truncate text-white/50">{city}</span>
        </p>
        <div
          title={panchang.endsAt ? `${panchang.tithi} ends ${panchang.endsAt}` : panchang.label}
          className="inline-flex w-fit max-w-full flex-col gap-[0.2cqh] rounded-2xl border border-[#f6a31e]/45 bg-[#f6a31e]/10 px-[1.15cqw] py-[0.85cqh]"
        >
          <p className="flex items-center gap-[0.45cqw] text-[min(1.15cqh,0.98cqw)] font-semibold tracking-[0.18em] text-[#ffb020]/75">
            <CalendarIcon className="h-[1.05em] w-[1.05em]" />
            PANCHANG
          </p>
          <p className="truncate text-[min(1.7cqh,1.4cqw)] font-semibold text-[#ffb020]" data-panchang>
            {panchang.paksha} Paksha · {panchang.tithi}
          </p>
          <p className="truncate text-[min(1.4cqh,1.15cqw)] text-[#ffb020]/70">
            {panchang.vara}
            {panchang.endsAt ? ` · ends ${panchang.endsAt}` : ""}
          </p>
        </div>
      </div>

      <div className="grid min-h-0 min-w-0 grid-rows-[0.78fr_0.84fr_1.18fr] gap-[1.35cqh]">
        <article className="desk-card flex min-h-0 flex-col justify-center px-[1.5cqw] py-[1.2cqh]">
          <header className="flex items-center gap-[0.6cqw] text-[min(2cqh,1.6cqw)] font-semibold text-white">
            <PulseIcon />
            <span>Market Ticker</span>
            <span className="ml-auto text-[min(1.2cqh,1.05cqw)] font-medium tracking-[0.14em] text-white/35">{tickerStatus}</span>
          </header>
          <div className="mt-[0.55cqh] flex flex-col">
            <TickerRow icon={<BarsIcon />} label="NIFTY 50" quote={nifty} />
            <div className="mx-[0.2cqw] h-px bg-white/10" />
            <TickerRow icon={<LayersIcon />} label="MCX GOLD" quote={gold} proxy />
          </div>
        </article>

        <article className="desk-card flex min-h-0 flex-col justify-center px-[1.5cqw] py-[1.2cqh]">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-[1cqw]">
            <div className="min-w-0">
              <p className="text-[min(1.6cqh,1.35cqw)] text-white/60">Focus Sector:</p>
              <p className="truncate text-[min(3.2cqh,2.5cqw)] font-semibold tracking-[0.03em] text-white">{focusSector.toUpperCase()}</p>
            </div>
            <div className="grid h-[6cqh] w-[6cqh] place-items-center rounded-[1.4cqh] border border-[#30d158]/70 bg-[#30d158]/10 text-[#30d158] shadow-[0_0_18px_rgba(48,209,88,0.28)]">
              <PharmaIcon className="h-[58%] w-[58%]" />
            </div>
          </div>
          <div className="my-[1cqh] h-px bg-white/10" />
          <div className="flex items-center justify-between text-[min(1.75cqh,1.45cqw)] text-white/75">
            <p>
              Trap Risk: <span className={`font-semibold tracking-wide ${RISK_COLOR[trapRisk]}`}>{trapRisk}</span>
            </p>
            <ShieldIcon className={`h-[2.2cqh] w-[2.2cqh] ${RISK_COLOR[trapRisk]}`} />
          </div>
        </article>

        <MarketSession now={now} cues={cues} tone="green" className="desk-card px-[1.25cqw] py-[1.1cqh]" />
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
    <div className="flex items-center gap-[0.8cqw] py-[0.85cqh] text-[min(1.9cqh,1.55cqw)]">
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
