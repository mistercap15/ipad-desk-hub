"use client";

import { useEffect, useRef, useState } from "react";
import { clockParts } from "@/lib/time";

export function RollingClock({
  now,
  tone,
  className = "",
}: {
  now: Date;
  tone: "light" | "amber";
  className?: string;
}) {
  const clock = clockParts(now);
  const color = tone === "amber" ? "text-[#f6a31e]" : "text-white";
  return (
    <p
      data-clock={`${clock.hh}:${clock.mm}:${clock.ss}`}
      aria-label={`${clock.hh}:${clock.mm}:${clock.ss} India Standard Time`}
      className={`roll-clock inline-flex items-center font-semibold tabular-nums ${color} ${className}`}
    >
      <RollDigit digit={clock.hh[0] ?? "0"} />
      <RollDigit digit={clock.hh[1] ?? "0"} />
      <Colon />
      <RollDigit digit={clock.mm[0] ?? "0"} />
      <RollDigit digit={clock.mm[1] ?? "0"} />
      <Colon />
      <span className="ml-[0.04em] inline-flex items-center self-center text-[0.5em] font-medium opacity-80">
        <RollDigit digit={clock.ss[0] ?? "0"} />
        <RollDigit digit={clock.ss[1] ?? "0"} />
      </span>
    </p>
  );
}

function Colon() {
  return (
    <span aria-hidden className="inline-flex w-[0.32em] items-center justify-center self-center pb-[0.04em] text-[0.78em] leading-none opacity-75">
      :
    </span>
  );
}

function RollDigit({ digit }: { digit: string }) {
  const previous = useRef(digit);
  const [frame, setFrame] = useState<{ id: number; from: string; to: string } | null>(null);

  useEffect(() => {
    if (previous.current === digit) return;
    const from = previous.current;
    previous.current = digit;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = Date.now() + Math.random();
    const start = window.setTimeout(() => setFrame({ id, from, to: digit }), 0);
    const stop = window.setTimeout(() => {
      setFrame((current) => (current && current.id === id ? null : current));
    }, 280);
    return () => {
      window.clearTimeout(start);
      window.clearTimeout(stop);
    };
  }, [digit]);

  return (
    <span className="roll-digit relative inline-block h-[1.08em] overflow-hidden leading-[1.08]" aria-hidden>
      {frame ? (
        <>
          <span className="roll-digit-leaf roll-out">{frame.from}</span>
          <span className="roll-digit-leaf roll-in">{frame.to}</span>
        </>
      ) : (
        <span className="roll-digit-leaf">{digit}</span>
      )}
    </span>
  );
}
