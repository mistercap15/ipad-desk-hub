"use client";

import type { ReactNode } from "react";
import { useId } from "react";

export function FocusRing({
  progress,
  tone,
  children,
  className,
}: {
  progress: number;
  tone: "green" | "amber";
  children?: ReactNode;
  className?: string;
}) {
  const id = useId().replace(/:/g, "");
  const r = 46;
  const c = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(1, progress));
  const full = clamped >= 0.995;
  const color = tone === "green" ? "#34d15f" : "#f6a31e";
  const glow = tone === "green" ? "rgba(52,209,95,0.85)" : "rgba(246,163,30,0.8)";
  return (
    <div className={`relative ${className ?? ""}`}>
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
        <circle cx="60" cy="60" r={r} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="8.5" />
        {clamped > 0 && (
          <circle
            cx="60"
            cy="60"
            r={r}
            fill="none"
            stroke={`url(#${id})`}
            strokeWidth="8.5"
            strokeLinecap="round"
            strokeDasharray={full ? undefined : `${Math.max(clamped * c, 0.8)} ${c}`}
            filter={`url(#${id}-glow)`}
          />
        )}
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={tone === "green" ? "#1f9a4a" : "#c47a12"} />
            <stop offset="100%" stopColor={color} />
          </linearGradient>
          <filter id={`${id}-glow`} x="-30%" y="-30%" width="160%" height="160%">
            <feDropShadow dx="0" dy="0" stdDeviation="1.4" floodColor={glow} floodOpacity="1" />
          </filter>
        </defs>
      </svg>
      <div className="pointer-events-none absolute inset-0 grid place-items-center">{children}</div>
    </div>
  );
}
