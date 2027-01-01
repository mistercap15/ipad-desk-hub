"use client";

import { useState } from "react";
import { FlipClock } from "@/components/motion/FlipClock";
import { MotionCalendar } from "@/components/motion/MotionCalendar";
import { SessionPanel, type Cue } from "@/components/motion/SessionPanel";
import { WeatherPanel } from "@/components/motion/WeatherPanel";
import type { Panchang } from "@/lib/panchang";
import type { WeatherIconName } from "@/lib/weather-ui";

export function NightMode({
  now,
  tempC,
  weatherIcon,
  weatherLabel,
  city,
  panchang,
  cues,
  preMarketLabel,
  preMarketTime,
  focusSector,
  showSeconds = true,
}: {
  now: Date;
  tempC: number | null;
  weatherIcon: WeatherIconName;
  weatherLabel: string;
  city: string;
  panchang: Panchang;
  cues: Cue[];
  preMarketLabel: string;
  preMarketTime: string;
  focusSector: string;
  showSeconds?: boolean;
}) {
  const [tear, setTear] = useState(0);
  return (
    <section className="mode-night hub hub-night">
      <FlipClock now={now} hour12 showSeconds={showSeconds} className="slot-clock" index={0} onTear={() => setTear((value) => value + 1)} />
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
        night
        panchang={panchang}
        index={2}
      />
      <SessionPanel className="slot-sess" now={now} cues={cues} showSeconds={showSeconds} index={3} />
    </section>
  );
}
