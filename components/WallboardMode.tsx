"use client";

import { useState, type CSSProperties } from "react";
import { FlipClock } from "@/components/motion/FlipClock";
import { FocusPanel } from "@/components/motion/FocusPanel";
import { MotionCalendar } from "@/components/motion/MotionCalendar";
import { QuoteBoard, type QuoteTile } from "@/components/motion/QuoteBoard";
import { SessionPanel, type Cue } from "@/components/motion/SessionPanel";
import { WeatherPanel } from "@/components/motion/WeatherPanel";
import { formatInr, formatLevels, formatPct, rangePercent, signOf } from "@/lib/format";
import type { Quote } from "@/lib/market-types";
import type { Panchang } from "@/lib/panchang";
import { yahooSymbolFor } from "@/lib/desk";
import type { SectorPrint } from "@/lib/sectors";
import { phaseLabel } from "@/lib/time";
import type { OpenCall, TrapRisk } from "@/lib/types";
import type { WeatherIconName } from "@/lib/weather-ui";

export function WallboardMode({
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
  crude,
  tickerStatus,
  calls,
  callQuotes,
  focusSector,
  focusRationale,
  avoidSector,
  avoidRationale,
  trapAlert,
  trapRisk,
  sectors,
  cues,
  preMarketLabel,
  preMarketTime,
  feedOffline,
  phase,
  onOpenSettings,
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
  crude: Quote | null;
  tickerStatus: string;
  calls: OpenCall[];
  callQuotes: Record<string, Quote>;
  focusSector: string;
  focusRationale: string;
  avoidSector: string;
  avoidRationale: string;
  trapAlert: boolean;
  trapRisk: TrapRisk;
  sectors: SectorPrint[];
  cues: Cue[];
  preMarketLabel: string;
  preMarketTime: string;
  feedOffline: boolean;
  phase: "live" | "pre" | "closed";
  onOpenSettings: (section: "focus" | "avoid" | "calls") => void;
  showSeconds?: boolean;
}) {
  const [tear, setTear] = useState(0);
  const tiles: QuoteTile[] = [
    { id: "nifty", name: "Nifty 50", quote: nifty, digits: 2 },
    { id: "bank", name: "Bank Nifty", quote: bank, digits: 2 },
    { id: "vix", name: "India VIX", quote: vix, digits: 2 },
    { id: "gold", name: "MCX Gold", quote: gold, digits: 0, proxy: true },
    { id: "crude", name: "MCX Crude", quote: crude, digits: 0, proxy: true },
  ];
  const footnote = feedOffline ? "FEED OFFLINE" : phaseLabel(phase);
  const alertOn = trapAlert || trapRisk === "HIGH";
  return (
    <section className="mode-wall hub hub-wall">
      <FlipClock
        now={now}
        hour12={false}
        showSeconds={showSeconds}
        className="slot-clock"
        index={0}
        footnote={footnote}
        onTear={() => setTear((value) => value + 1)}
      />
      <QuoteBoard className="slot-quotes" tiles={tiles} status={tickerStatus} columns={5} index={2} />
      <div className="slot-lower">
        <FocusPanel
          name={focusSector}
          rationale={focusRationale}
          avoid={avoidSector}
          trapRisk={trapRisk}
          trapAlert={trapAlert}
          sectors={sectors}
          niftyPercent={nifty?.changePercent ?? null}
          onFocus={() => onOpenSettings("focus")}
          onAvoid={() => onOpenSettings("avoid")}
          index={4}
        />
        <SessionPanel now={now} cues={cues} showSeconds={showSeconds} index={5} />
      </div>
      <div className="slot-side">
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
      </div>
      <section className="card calls enter slot-calls" style={{ ["--i" as string]: 6 } as CSSProperties}>
        <div className="cardhead">
          <span className="label">Open Calls</span>
          {alertOn ? (
            <span className="alert-pill">Trap alert</span>
          ) : (
            <button type="button" className="text-link" onClick={() => onOpenSettings("calls")}>
              Edit
            </button>
          )}
        </div>
        {calls.length === 0 ? (
          <div className="call-empty">No open calls on the desk.</div>
        ) : (
          <div className="call-list">
            {calls.map((call) => (
              <CallRow
                key={call.id}
                call={call}
                quote={callQuotes[yahooSymbolFor(call)] ?? null}
                onEdit={() => onOpenSettings("calls")}
              />
            ))}
          </div>
        )}
        {avoidRationale ? <p className="call-note">{avoidSector}: {avoidRationale}</p> : null}
      </section>
    </section>
  );
}

function CallRow({ call, quote, onEdit }: { call: OpenCall; quote: Quote | null; onEdit: () => void }) {
  const pct = quote?.changePercent ?? null;
  const tone = signOf(pct);
  const color = tone === "down" ? "neg" : tone === "up" ? "pos" : "";
  const positioned = rangePercent(quote?.price ?? null, call.stopLoss, call.target);
  const title = quote?.price != null ? `Last ${formatInr(quote.price, 2)}` : "Quote unavailable";
  return (
    <div className="call">
      <div className="call-top">
        <div className="min-w-0">
          <p className="call-sym">{call.symbol}</p>
          <p className="call-sec">{call.sector || "—"}</p>
        </div>
        <button type="button" className={`call-pct ${color}`} title={title} onClick={onEdit} aria-label={`Edit ${call.symbol}`}>
          {pct == null ? "—" : formatPct(pct)}
        </button>
      </div>
      <div className="call-levels">
        <Level label="Entry" value={formatLevels(call.entry)} />
        <Level label="Stop" value={formatLevels(call.stopLoss)} tone="neg" />
        <Level label="Target" value={formatLevels(call.target)} tone="pos" />
      </div>
      <div className="call-bar">
        <div className="call-track">
          <div className="call-fill" style={{ width: `${positioned ?? 0}%` }} />
        </div>
        <span>{positioned == null ? "—" : `${Math.round(positioned)}%`}</span>
      </div>
    </div>
  );
}

function Level({ label, value, tone = "" }: { label: string; value: string; tone?: string }) {
  return (
    <div className="min-w-0">
      <p className="lvl-k">{label}</p>
      <p className={`lvl-v ${tone}`}>{value}</p>
    </div>
  );
}
