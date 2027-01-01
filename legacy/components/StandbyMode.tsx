"use client";

import { useState } from "react";
import { FlipClock } from "@/components/motion/FlipClock";
import { FocusPanel } from "@/components/motion/FocusPanel";
import { MotionCalendar } from "@/components/motion/MotionCalendar";
import { QuoteBoard, type QuoteTile } from "@/components/motion/QuoteBoard";
import { SessionPanel, type Cue } from "@/components/motion/SessionPanel";
import { WeatherPanel } from "@/components/motion/WeatherPanel";
import type { Quote } from "@/lib/market-types";
import type { Panchang } from "@/lib/panchang";
import type { SectorPrint } from "@/lib/sectors";
import type { TrapRisk } from "@/lib/types";
import type { WeatherIconName } from "@/lib/weather-ui";

export function StandbyMode({
  now,
  tempC,
  weatherIcon,
  weatherLabel,
  isDay,
  city,
  panchang,
  nifty,
  bank,
  vix,
  gold,
  tickerStatus,
  focusSector,
  focusRationale,
  avoidSector,
  trapRisk,
  trapAlert = false,
  sectors,
  cues,
  preMarketLabel,
  preMarketTime,
  showSeconds = true,
}: {
  now: Date;
  tempC: number | null;
  weatherIcon: WeatherIconName;
  weatherLabel: string;
  isDay: boolean;
  city: string;
  panchang: Panchang;
  nifty: Quote | null;
  bank: Quote | null;
  vix: Quote | null;
  gold: Quote | null;
  tickerStatus: string;
  focusSector: string;
  focusRationale: string;
  avoidSector: string;
  trapRisk: TrapRisk;
  trapAlert?: boolean;
  sectors: SectorPrint[];
  cues: Cue[];
  preMarketLabel: string;
  preMarketTime: string;
  showSeconds?: boolean;
}) {
  const [tear, setTear] = useState(0);
  const tiles: QuoteTile[] = [
    { id: "nifty", name: "Nifty 50", quote: nifty, digits: 2 },
    { id: "bank", name: "Bank Nifty", quote: bank, digits: 2 },
    { id: "gold", name: "MCX Gold", quote: gold, digits: 0, proxy: true },
    { id: "vix", name: "India VIX", quote: vix, digits: 2 },
  ];
  return (
    <section className="mode-standby hub hub-standby">
      <FlipClock now={now} hour12 showSeconds={showSeconds} className="slot-clock" index={0} onTear={() => setTear((value) => value + 1)} />
      <QuoteBoard className="slot-quotes" tiles={tiles} status={tickerStatus} columns={4} index={2} />
      <FocusPanel
        className="slot-focus"
        name={focusSector}
        rationale={focusRationale}
        avoid={avoidSector}
        trapRisk={trapRisk}
        trapAlert={trapAlert}
        sectors={sectors}
        niftyPercent={nifty?.changePercent ?? null}
        index={4}
      />
      <MotionCalendar
        className="slot-cal"
        now={now}
        preMarketLabel={preMarketLabel}
        preMarketTime={preMarketTime}
        focusSector={focusSector}
        tearKey={tear}
        showSeconds={showSeconds}
        index={1}
      />
      <WeatherPanel
        className="slot-wx"
        tempC={tempC}
        icon={weatherIcon}
        label={weatherLabel}
        city={city}
        night={!isDay}
        panchang={panchang}
        index={3}
      />
      <SessionPanel className="slot-sess" now={now} cues={cues} showSeconds={showSeconds} index={5} />
    </section>
  );
}
