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
      className={`roll-clock inline-flex items-center leading-none font-semibold tabular-nums ${color} ${className}`}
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
    <span aria-hidden className="inline-flex w-[0.32em] items-center justify-center self-center pb-[0.06em] text-[0.78em] leading-none opacity-75">
      :
    </span>
  );
}

function RollDigit({ digit }: { digit: string }) {
  const reduce = useRef(false);
  const previous = useRef(digit);
  const [anim, setAnim] = useState<{ id: number; from: string; to: string } | null>(null);

  useEffect(() => {
    reduce.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }, []);

  useEffect(() => {
    if (previous.current === digit) return;
    const from = previous.current;
    previous.current = digit;
    if (reduce.current) {
      setAnim(null);
      return;
    }
    const id = Date.now() + Math.random();
    setAnim({ id, from, to: digit });
    const timer = window.setTimeout(() => {
      setAnim((current) => (current && current.id === id ? null : current));
    }, 520);
    return () => window.clearTimeout(timer);
  }, [digit]);

  return (
    <span className="roll-digit" aria-hidden>
      {anim ? (
        <>
          <span className="roll-digit-leaf roll-out">{anim.from}</span>
          <span className="roll-digit-leaf roll-in">{anim.to}</span>
        </>
      ) : (
        <span className="roll-digit-leaf">{digit}</span>
      )}
    </span>
  );
}
