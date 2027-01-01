"use client";

import { useId, type CSSProperties } from "react";
import { formatInr, formatPct, signOf } from "@/lib/format";
import type { Quote } from "@/lib/market-types";
import { sessionCountdown } from "@/lib/session";
import { marketPhase } from "@/lib/time";

export type Cue = { label: string; quote: Quote | null };

const R = 46;

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

function ringLabel(kicker: string): string {
  if (kicker.startsWith("NSE CLOSES")) return "to NSE close";
  if (kicker.startsWith("NSE OPENS")) return "to NSE open";
  if (kicker.startsWith("MCX")) return "to MCX close";
  return kicker;
}

export function SessionPanel({
  now,
  cues,
  showSeconds = true,
  index = 5,
  className = "",
}: {
  now: Date;
  cues: Cue[];
  showSeconds?: boolean;
  index?: number;
  className?: string;
}) {
  const gid = useId().replace(/:/g, "");
  const session = sessionCountdown(now);
  const phase = marketPhase(now);
  const elapsed = 1 - Math.max(0, Math.min(1, session.progress));
  const circumference = 2 * Math.PI * R;
  const main =
    session.hours > 0
      ? `${session.hours}h ${pad(session.minutes)}m`
      : showSeconds
        ? `${pad(session.minutes)}:${pad(session.seconds)}`
        : `${session.minutes}m`;
  return (
    <section className={`card session enter ${className}`} style={{ ["--i" as string]: index } as CSSProperties} data-session={session.kicker}>
      <div className="cardhead">
        <span className="label">Market Session</span>
        <span className={`livedot${phase === "live" ? "" : " quiet"}`}>{phase === "live" ? <i /> : null}{phase === "live" ? "Open" : phase === "pre" ? "Pre-open" : "Closed"}</span>
      </div>
      <div className="sess">
        <div className="count-ring">
          <svg viewBox="0 0 120 120" aria-hidden>
            <defs>
              <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#ffd39a" />
                <stop offset="100%" stopColor="#f08a3c" />
              </linearGradient>
            </defs>
            <circle className="trk" cx="60" cy="60" r={R} />
            <circle
              className="arc"
              cx="60"
              cy="60"
              r={R}
              stroke={`url(#${gid})`}
              strokeDasharray={circumference}
              strokeDashoffset={circumference * (1 - elapsed)}
              transform="rotate(-90 60 60)"
            />
            <g transform={`rotate(${elapsed * 360 - 90} 60 60)`}>
              <circle className="head-glow" cx={60 + R} cy="60" r="4.5" fill="#fff1d6" />
            </g>
          </svg>
          <div className="ring-c">
            <b>{main}</b>
            <span>{ringLabel(session.kicker)}</span>
          </div>
        </div>
        <div className="cues">
          {cues.map((cue, cueIndex) => (
            <CueRow key={cue.label} cue={cue} index={cueIndex} />
          ))}
        </div>
      </div>
      <p className="sr-only">
        {session.title} in {session.hours} hours {session.minutes} minutes
        {showSeconds ? ` ${session.seconds} seconds` : ""}.
      </p>
    </section>
  );
}

function CueRow({ cue, index }: { cue: Cue; index: number }) {
  const digits = cue.label === "USD/INR" ? 2 : 0;
  const pct = cue.quote?.changePercent ?? null;
  const tone = signOf(pct);
  const cls = tone === "up" ? "pos" : tone === "down" ? "neg" : "";
  return (
    <div className="cue" style={{ ["--c" as string]: index } as CSSProperties}>
      <span>{cue.label}</span>
      <b className={cls}>
        {tone === "up" ? <span className="arrow">▲ </span> : null}
        {tone === "down" ? <span className="arrow down">▼ </span> : null}
        {formatInr(cue.quote?.price ?? null, digits)}
      </b>
      <em className={cls}>{formatPct(pct)}</em>
    </div>
  );
}
