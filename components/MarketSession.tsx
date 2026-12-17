"use client";

import { FocusRing } from "@/components/FocusRing";
import { formatInr, formatPct, signOf } from "@/lib/format";
import type { Quote } from "@/lib/market-types";
import { sessionCountdown } from "@/lib/session";

export type Cue = { label: string; quote: Quote | null };

export function MarketSession({
  now,
  cues,
  tone,
  className,
}: {
  now: Date;
  cues: Cue[];
  tone: "green" | "amber";
  className?: string;
}) {
  const session = sessionCountdown(now);
  const accent = tone === "green" ? "text-[#30d158]" : "text-[#f6a31e]";
  const timeColor = tone === "green" ? "text-white" : "text-[#fff6ea]";
  const main =
    session.hours > 0
      ? `${pad(session.hours)}h ${pad(session.minutes)}m`
      : `${pad(session.minutes)}m ${pad(session.seconds)}s`;
  const sub = session.hours > 0 ? `${pad(session.seconds)}s` : "LEFT";
  return (
    <article data-session={session.kicker} className={`flex min-h-0 flex-col ${className ?? ""}`}>
      <header className="flex items-center justify-between">
        <p className={`text-[min(1.25cqh,1.08cqw)] font-semibold tracking-[0.18em] ${accent}`}>MARKET</p>
        <p className="text-[min(1.15cqh,1cqw)] font-medium tracking-[0.16em] text-white/35">GLOBAL CUES</p>
      </header>
      <div className="grid min-h-0 flex-1 grid-cols-[auto_minmax(0,1fr)] items-center gap-[0.9cqw]">
        <div className="aspect-square h-[min(15.5cqh,100%)]">
          <FocusRing progress={session.progress} tone={tone} className="h-full w-full">
            <div className={`text-center ${timeColor}`}>
              <div className="text-[min(2.05cqh,1.65cqw)] font-semibold leading-none tracking-[-0.04em] tabular-nums">{main}</div>
              <div className="mt-[0.35cqh] text-[min(1.15cqh,0.98cqw)] font-medium tracking-[0.08em] tabular-nums text-white/50">
                {sub}
              </div>
            </div>
          </FocusRing>
        </div>
        <div className="flex min-w-0 flex-col justify-center gap-[0.55cqh]">
          <p className={`text-[min(1.45cqh,1.22cqw)] font-semibold tracking-[0.14em] ${accent}`}>{session.kicker}</p>
          <div className="flex flex-col gap-[0.38cqh]">
            {cues.map((cue) => (
              <CueRow key={cue.label} cue={cue} />
            ))}
          </div>
        </div>
      </div>
      <p className="sr-only">
        {session.title} in {session.hours} hours {session.minutes} minutes {session.seconds} seconds.
      </p>
    </article>
  );
}

function CueRow({ cue }: { cue: Cue }) {
  const pct = cue.quote?.changePercent ?? null;
  const tone = signOf(pct);
  const color = tone === "up" ? "text-[#30d158]" : tone === "down" ? "text-[#ff5b54]" : "text-white/40";
  return (
    <div className="grid grid-cols-[4.6em_minmax(0,1fr)_4.3em] items-baseline gap-[0.45cqw] text-[min(1.5cqh,1.22cqw)]">
      <span className="truncate text-white/55">{cue.label}</span>
      <span className="truncate text-right font-medium tabular-nums text-white/90">{formatInr(cue.quote?.price ?? null, 2)}</span>
      <span className={`text-right font-semibold tabular-nums ${color}`}>{formatPct(pct)}</span>
    </div>
  );
}

function pad(value: number): string {
  return String(value).padStart(2, "0");
}
