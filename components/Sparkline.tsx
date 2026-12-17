"use client";

import { useId } from "react";

export function Sparkline({ values, up, className }: { values: number[]; up: boolean; className?: string }) {
  const id = useId().replace(/:/g, "");
  const w = 120;
  const h = 48;
  const d = pathFor(values, w, h);
  const stroke = up ? "#3ee07a" : "#ff6d66";
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className={className} aria-hidden>
      <path
        d={d}
        fill="none"
        stroke={`url(#${id})`}
        strokeWidth="2.6"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={up ? "#178a48" : "#a33b36"} />
          <stop offset="100%" stopColor={stroke} />
        </linearGradient>
      </defs>
    </svg>
  );
}

function pathFor(values: number[], w: number, h: number): string {
  const clean = values.filter((value) => Number.isFinite(value));
  if (clean.length === 0) return "";
  const min = Math.min(...clean);
  const max = Math.max(...clean);
  const span = max - min || 1;
  const pad = 3;
  const points = clean.map((value, index) => {
    const x = clean.length === 1 ? w / 2 : pad + (index / (clean.length - 1)) * (w - pad * 2);
    const y = pad + (1 - (value - min) / span) * (h - pad * 2);
    return [x, y] as const;
  });
  if (points.length === 1) {
    const y = points[0]?.[1] ?? h / 2;
    return `M${pad} ${y.toFixed(2)} L${w - pad} ${y.toFixed(2)}`;
  }
  return points.map(([x, y], index) => `${index === 0 ? "M" : "L"}${x.toFixed(2)} ${y.toFixed(2)}`).join(" ");
}
