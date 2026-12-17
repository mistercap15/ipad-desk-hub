"use client";

import { MarketSession, type Cue } from "@/components/MarketSession";
import { MonthCalendar } from "@/components/MonthCalendar";
import { WeatherGlyph } from "@/components/Icons";
import { RollingClock } from "@/components/RollingClock";
import { calendarDate } from "@/lib/time";
import type { WeatherIconName } from "@/lib/weather-ui";

export function NightMode({
  now,
  tempC,
  weatherIcon,
  weatherLabel,
  city,
  cues,
  preMarketLabel,
  preMarketTime,
}: {
  now: Date;
  tempC: number | null;
  weatherIcon: WeatherIconName;
  weatherLabel: string;
  city: string;
  cues: Cue[];
  preMarketLabel: string;
  preMarketTime: string;
}) {
  const date = calendarDate(now);
  const temp = tempC == null ? null : Math.round(tempC);
  return (
    <section className="mode-night grid h-full min-h-0 grid-cols-[1.02fr_0.98fr] gap-[1.8cqw]">
      <div className="flex min-w-0 flex-col justify-center gap-[2cqh]">
        <RollingClock now={now} tone="amber" className="text-[min(14.6cqh,10.8cqw)]" />
        <div>
          <p className="text-[min(1.45cqh,1.18cqw)] font-semibold tracking-[0.22em] text-white/38">{date.weekdayLong.toUpperCase()}</p>
          <p className="mt-[0.4cqh] text-[min(3.6cqh,2.7cqw)] font-medium leading-none tracking-[-0.03em] text-white/90">
            {date.day} {date.monthLong}
          </p>
        </div>
        <p className="flex items-center gap-[0.65cqw] text-[min(2.35cqh,1.85cqw)]" data-city={city}>
          <WeatherGlyph name={weatherIcon} className="h-[1.2em] w-[1.2em] text-[#f6a31e]" />
          <span className="sr-only">{weatherLabel}</span>
          <span className="font-medium tabular-nums text-white/90">{temp != null ? `${temp}°C` : "—°C"}</span>
          <span className="truncate text-white/50">{city}</span>
        </p>
      </div>

      <div className="grid min-h-0 grid-rows-[0.82fr_1.18fr] gap-[1.35cqh]">
        <MarketSession now={now} cues={cues} tone="amber" className="night-card px-[1.3cqw] py-[1.15cqh]" />
        <MonthCalendar
          now={now}
          preMarketLabel={preMarketLabel}
          preMarketTime={preMarketTime}
          className="night-card px-[1.25cqw] py-[1.15cqh]"
        />
      </div>
    </section>
  );
}
