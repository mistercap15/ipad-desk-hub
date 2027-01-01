"use client";

import { useId, type CSSProperties } from "react";
import { formatInr, formatMove, formatPct, signOf } from "@/lib/format";
import type { Quote } from "@/lib/market-types";

export type QuoteTile = {
  id: string;
  name: string;
  quote: Quote | null;
  digits: number;
  proxy?: boolean;
};

function seedSeries(quote: Quote | null): number[] {
  const spark = (quote?.spark ?? []).filter((value) => Number.isFinite(value));
  if (spark.length >= 2) return spark;
  if (quote?.price == null || !Number.isFinite(quote.price)) return spark;
  if (quote.change != null && Number.isFinite(quote.change)) {
    const prev = quote.price - quote.change;
    if (Number.isFinite(prev)) {
      if (spark.length === 1) return [prev, spark[0] as number, quote.price];
      return [prev, quote.price];
    }
  }
  return spark.length > 0 ? spark : [quote.price];
}

function sparkPaths(values: number[]): { line: string; area: string; x: number; y: number } | null {
  const clean = values.filter((value) => Number.isFinite(value));
  if (clean.length === 0) return null;
  const min = Math.min(...clean);
  const max = Math.max(...clean);
  const span = max - min || 1;
  const pts = clean.map((value, index) => {
    const x = clean.length === 1 ? 60 : (index / (clean.length - 1)) * 120;
    const y = 26 - ((value - min) / span) * 22;
    return [x, y] as const;
  });
  if (clean.length === 1) {
    const y = pts[0]?.[1] ?? 15;
    const line = `M0 ${y.toFixed(1)} L120 ${y.toFixed(1)}`;
    return { line, area: `${line} L120 30 L0 30 Z`, x: 120, y };
  }
  const line = pts.map((point, index) => `${index === 0 ? "M" : "L"}${point[0].toFixed(1)} ${point[1].toFixed(1)}`).join(" ");
  const last = pts[pts.length - 1] ?? [120, 15];
  return { line, area: `${line} L120 30 L0 30 Z`, x: last[0], y: last[1] };
}

const seriesMemory = new Map<string, { seed: string; points: number[] }>();
const seenPrice = new Map<string, number | null>();
const lastFlash = new Map<string, "up" | "down">();

function liveTile(tile: QuoteTile): { points: number[]; flash: "up" | "down" | "" } {
  const seeded = seedSeries(tile.quote);
  const seed = seeded.join(",");
  const price = tile.quote?.price ?? null;
  const prev = seriesMemory.get(tile.id);
  let points: number[];
  if (!prev || prev.seed !== seed) {
    points = seeded.slice();
    if (price != null && (points.length === 0 || points[points.length - 1] !== price)) points = points.concat(price);
    seriesMemory.set(tile.id, { seed, points });
  } else {
    points = prev.points;
    if (price != null && points[points.length - 1] !== price) {
      points = points.concat(price).slice(-48);
      prev.points = points;
    }
  }
  const before = seenPrice.get(tile.id);
  if (before != null && price != null && price !== before) {
    lastFlash.set(tile.id, price > before ? "up" : "down");
  }
  if (seenPrice.has(tile.id) || price != null) seenPrice.set(tile.id, price);
  return { points, flash: lastFlash.get(tile.id) ?? "" };
}

export function QuoteBoard({
  tiles,
  status,
  columns = 2,
  index = 2,
  className = "",
}: {
  tiles: QuoteTile[];
  status: string;
  columns?: 2 | 3 | 4 | 5;
  index?: number;
  className?: string;
}) {
  const uid = useId().replace(/:/g, "");
  const live = status === "LIVE";
  return (
    <section className={`card quotes enter ${className}`} style={{ ["--i" as string]: index } as CSSProperties}>
      <div className="cardhead">
        <span className="label">Markets</span>
        <span className={`livedot${live ? "" : " quiet"}`}>
          {live ? <i /> : null}
          {status}
        </span>
      </div>
      <div className={`qgrid${columns === 2 ? "" : ` cols-${columns}`}`}>
        {tiles.map((tile) => {
          const quote = tile.quote;
          const delta = quote?.change ?? quote?.changePercent ?? null;
          const tone = signOf(delta);
          const col = tone === "down" ? "#f87171" : tone === "up" ? "#4ade80" : "rgba(244,241,234,.55)";
          const motion = liveTile(tile);
          const geom = sparkPaths(motion.points);
          const dir = motion.flash;
          const grad = `${uid}-${tile.id}`;
          return (
            <div className={`q ${dir}`} key={`${tile.id}:${quote?.price ?? "x"}`}>
              <div className="qname" title={tile.proxy ? (quote?.note ?? "INR proxy, not an official MCX print") : undefined}>
                <span>{tile.name}</span>
                {tile.proxy ? (
                  <span className="proxy" title={quote?.note ?? "INR proxy, not an official MCX print"}>
                    {columns === 5 ? "PROXY" : "INR PROXY"}
                  </span>
                ) : null}
              </div>
              <div className={`qprice${dir ? " tick" : ""}`}>{formatInr(quote?.price ?? null, tile.digits)}</div>
              <div
                className={`qchg ${tone === "up" ? "pos" : tone === "down" ? "neg" : ""}`}
                title={quote?.price == null ? undefined : `${formatMove(quote.change, tile.digits)} (${formatPct(quote.changePercent)})`}
              >
                {quote?.price == null
                  ? "Unavailable"
                  : columns >= 4
                    ? `${tone === "up" ? "▲" : tone === "down" ? "▼" : ""} ${formatPct(quote.changePercent)}`
                    : `${tone === "up" ? "▲" : tone === "down" ? "▼" : ""} ${formatMove(quote.change, tile.digits)} (${formatPct(quote.changePercent)})`}
              </div>
              {geom ? (
                <svg className="spark" viewBox="0 0 120 30" preserveAspectRatio="none" aria-hidden>
                  <defs>
                    <linearGradient id={grad} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={col} stopOpacity="0.35" />
                      <stop offset="100%" stopColor={col} stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  <path d={geom.area} fill={`url(#${grad})`} />
                  <path className="ln" d={geom.line} stroke={col} vectorEffect="non-scaling-stroke" />
                  <circle cx={geom.x} cy={geom.y} r="2.4" fill={col} />
                  <circle className="beacon" cx={geom.x} cy={geom.y} r="3" fill="none" stroke={col} strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
                </svg>
              ) : null}
            </div>
          );
        })}
      </div>
    </section>
  );
}
