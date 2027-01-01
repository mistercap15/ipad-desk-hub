"use client";

import type { CSSProperties } from "react";
import { formatPct } from "@/lib/format";
import { relativeStrength, type SectorPrint } from "@/lib/sectors";
import type { TrapRisk } from "@/lib/types";

export function FocusPanel({
  name,
  rationale,
  avoid,
  trapRisk,
  trapAlert = false,
  sectors,
  niftyPercent,
  onFocus,
  onAvoid,
  index = 4,
  className = "",
}: {
  name: string;
  rationale: string;
  avoid: string;
  trapRisk: TrapRisk;
  trapAlert?: boolean;
  sectors: SectorPrint[];
  niftyPercent: number | null;
  onFocus?: () => void;
  onAvoid?: () => void;
  index?: number;
  className?: string;
}) {
  const bars = relativeStrength(sectors, niftyPercent, 4);
  const peak = Math.max(1.2, ...bars.map((bar) => Math.abs(bar.value)));
  const hot = trapAlert || trapRisk === "HIGH";
  return (
    <section className={`card shim focus enter ${className}`} style={{ ["--i" as string]: index } as CSSProperties}>
      <div className="cardhead">
        <span className="label">Focus Sector</span>
        {(onFocus || onAvoid) && (
          <span className="focus-links">
            {onFocus ? (
              <button type="button" onClick={onFocus}>
                Why focus?
              </button>
            ) : null}
            {onAvoid ? (
              <button type="button" onClick={onAvoid}>
                Why avoid?
              </button>
            ) : null}
          </span>
        )}
      </div>
      <div className="focus-name">{name}</div>
      <div className="focus-stocks">{rationale}</div>
      {bars.length > 0 ? (
        <div className="bars">
          {bars.map((bar, barIndex) => {
            const width = (Math.min(Math.abs(bar.value), peak) / peak) * 50;
            const positive = bar.value >= 0;
            return (
              <div className="bar-row" key={bar.name}>
                <span>{bar.name}</span>
                <div className="bar-track">
                  <span className="bar-mid" />
                  <span
                    className={`bar-fill ${positive ? "pos-b" : "neg-b"}`}
                    style={{ width: `${width}%`, ["--b" as string]: barIndex } as CSSProperties}
                  />
                </div>
                <span className={`bar-val ${positive ? "pos" : "neg"}`}>{formatPct(bar.value)}</span>
              </div>
            );
          })}
        </div>
      ) : (
        <p className="focus-wait">Sector tape has not printed yet.</p>
      )}
      <div className={`trap${hot ? " hot" : ""}`}>
        <span className="radar" />
        <span className="trap-copy">
          Trap risk · {trapRisk}
          {hot ? " · alert" : ""}
        </span>
        {avoid ? <span className="avoid">Avoid {avoid}</span> : null}
      </div>
    </section>
  );
}
