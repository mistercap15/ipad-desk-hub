"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { calendarDate, clockParts } from "@/lib/time";

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

function hmsOf(now: Date): string {
  const clock = clockParts(now);
  return `${clock.hh}${clock.mm}${clock.ss}`;
}

function hmsToSec(hms: string): number {
  return Number(hms.slice(0, 2)) * 3600 + Number(hms.slice(2, 4)) * 60 + Number(hms.slice(4, 6));
}

function secToHms(total: number): string {
  const s = ((total % 86400) + 86400) % 86400;
  return `${pad(Math.floor(s / 3600))}${pad(Math.floor((s % 3600) / 60))}${pad(s % 60)}`;
}

function face(hms: string, hour12: boolean, showSeconds: boolean): string[] {
  const h24 = Number(hms.slice(0, 2));
  const h = hour12 ? (h24 % 12 === 0 ? 12 : h24 % 12) : h24;
  const hh = pad(h);
  const digits = [hh[0] ?? "0", hh[1] ?? "0", hms[2] ?? "0", hms[3] ?? "0"];
  if (showSeconds) digits.push(hms[4] ?? "0", hms[5] ?? "0");
  return digits;
}

function meridiemOf(hms: string): "AM" | "PM" {
  return Number(hms.slice(0, 2)) >= 12 ? "PM" : "AM";
}

function reducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Top fold + bottom unfold. Stays inside the 1s tick and the 760ms demo step. */
const FLIP_TOP_MS = 320;
const FLIP_BOT_MS = 280;
const FLIP_HOLD_MS = FLIP_TOP_MS + FLIP_BOT_MS + 70;

function FlipDigit({ value }: { value: string }) {
  const [frame, setFrame] = useState({ prev: value, cur: value, id: 0 });
  if (value !== frame.cur) {
    const reduce = typeof window !== "undefined" && reducedMotion();
    setFrame({ prev: frame.cur, cur: value, id: reduce ? 0 : frame.id + 1 });
  }

  useEffect(() => {
    if (frame.id === 0) return;
    const id = frame.id;
    const timer = window.setTimeout(() => {
      setFrame((current) => (current.id === id ? { ...current, id: 0 } : current));
    }, FLIP_HOLD_MS);
    return () => window.clearTimeout(timer);
  }, [frame.id]);

  const flipping = frame.id !== 0;
  const cur = frame.cur;
  const prev = frame.prev;
  const face = {
    ["--flip-top" as string]: `${FLIP_TOP_MS}ms`,
    ["--flip-bot" as string]: `${FLIP_BOT_MS}ms`,
  } as CSSProperties;
  return (
    <div className={`fd${flipping ? " flip" : ""}`} style={face}>
      <div className="hf top">
        <b>{cur}</b>
      </div>
      <div className="hf bot">
        <b>{flipping ? prev : cur}</b>
        {flipping ? <span className="cast" /> : null}
      </div>
      {flipping ? (
        <div className="flaps" key={frame.id}>
          <div className="flap ftop">
            <div className="flap-face">
              <b>{prev}</b>
              <span className="sh" />
            </div>
          </div>
          <div className="flap fbot">
            <div className="flap-face">
              <b>{cur}</b>
              <span className="sh" />
            </div>
          </div>
        </div>
      ) : null}
      <span className="hinge hl" />
      <span className="hinge hr" />
      <span className="rivet r1" />
      <span className="rivet r2" />
      <span className="rivet r3" />
      <span className="rivet r4" />
    </div>
  );
}

function Pair({ a, b, unit }: { a: string; b: string; unit: string }) {
  return (
    <div className="pair">
      <div className="fdwrap">
        <FlipDigit value={a} />
        <span className="unit">{unit}</span>
      </div>
      <div className="fdwrap">
        <FlipDigit value={b} />
        <span className="unit">&nbsp;</span>
      </div>
    </div>
  );
}

function Colon() {
  return (
    <div className="colon" aria-hidden>
      <i />
      <i />
    </div>
  );
}

export function FlipClock({
  now,
  hour12,
  showSeconds = true,
  onTear,
  footnote,
  index = 0,
  className = "",
}: {
  now: Date;
  hour12: boolean;
  showSeconds?: boolean;
  onTear?: () => void;
  footnote?: string;
  index?: number;
  className?: string;
}) {
  const hms = hmsOf(now);
  const hmsRef = useRef(hms);
  const hour12Ref = useRef(hour12);
  const showSecondsRef = useRef(showSeconds);
  const onTearRef = useRef(onTear);
  useEffect(() => {
    hmsRef.current = hms;
    hour12Ref.current = hour12;
    showSecondsRef.current = showSeconds;
    onTearRef.current = onTear;
  }, [hms, hour12, showSeconds, onTear]);

  const [digits, setDigits] = useState(() => face(hms, hour12, showSeconds));
  const [meridiem, setMeridiem] = useState(() => meridiemOf(hms));
  const [demoOn, setDemoOn] = useState(false);
  const demoRef = useRef(false);
  const timers = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  }, []);

  useEffect(() => () => clearTimers(), [clearTimers]);

  useEffect(() => {
    if (demoRef.current) return;
    setDigits(face(hms, hour12, showSeconds));
    setMeridiem(meridiemOf(hms));
  }, [hms, hour12, showSeconds]);

  const later = useCallback((fn: () => void, delay: number) => {
    timers.current.push(window.setTimeout(fn, delay));
  }, []);

  const runDemo = useCallback(() => {
    clearTimers();
    const start = hmsRef.current;
    const use12 = hour12Ref.current;
    const withSeconds = showSecondsRef.current;
    demoRef.current = true;
    setDemoOn(true);
    const base = hmsToSec(start);
    const stepSec = withSeconds ? 3600 + 61 : 3600 + 60;
    const targets = Array.from({ length: 6 }, (_, index) => secToHms(base + (index + 1) * stepSec));
    let planned = face(start, use12, withSeconds);
    targets.forEach((target, step) => {
      const next = face(target, use12, withSeconds);
      next.forEach((ch, index) => {
        if (ch === planned[index]) return;
        const delay = step * 760 + index * 85;
        later(() => {
          setDigits((current) => {
            if (current[index] === ch) return current;
            const copy = current.slice();
            copy[index] = ch;
            return copy;
          });
        }, delay);
      });
      later(() => setMeridiem(meridiemOf(target)), step * 760);
      if (step % 2 === 0) later(() => onTearRef.current?.(), step * 760);
      planned = next;
    });
    const endAt = targets.length * 760 + 180;
    later(() => onTearRef.current?.(), endAt);
    later(() => {
      demoRef.current = false;
      setDemoOn(false);
      setDigits(face(hmsRef.current, hour12Ref.current, showSecondsRef.current));
      setMeridiem(meridiemOf(hmsRef.current));
    }, endAt);
  }, [clearTimers, later]);

  const date = calendarDate(now);
  const shown = showSeconds
    ? `${digits[0]}${digits[1]}:${digits[2]}${digits[3]}:${digits[4]}${digits[5]}${hour12 ? ` ${meridiem}` : ""}`
    : `${digits[0]}${digits[1]}:${digits[2]}${digits[3]}${hour12 ? ` ${meridiem}` : ""}`;
  const enter = { ["--i" as string]: index } as CSSProperties;
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    runDemo();
  };

  return (
    <div
      role="button"
      tabIndex={0}
      className={`card clockcard enter ${className}`}
      style={enter}
      onClick={runDemo}
      onKeyDown={onKeyDown}
      data-clock={shown}
      aria-label={`Indian Standard Time ${shown}. Tap to replay the flip.`}
    >
      <div className="clocktop">
        <span className="label">Indian Standard Time</span>
        <span className="livedot">
          <i />
          {demoOn ? "Demo" : "Live"}
        </span>
      </div>
      <div className={`clock${showSeconds ? "" : " hm"}`} aria-hidden>
        <Pair a={digits[0] ?? "0"} b={digits[1] ?? "0"} unit="HRS" />
        <Colon />
        <Pair a={digits[2] ?? "0"} b={digits[3] ?? "0"} unit="MIN" />
        {showSeconds ? (
          <>
            <Colon />
            <Pair a={digits[4] ?? "0"} b={digits[5] ?? "0"} unit="SEC" />
          </>
        ) : null}
        {hour12 ? <span className="ampm">{meridiem}</span> : null}
      </div>
      <div className="clockfoot">
        <span className="datechip">
          {date.weekdayLong}, {date.day} {MONTHS[date.month - 1]} {date.year}
        </span>
        <span className="hint">{footnote ?? "Tap the clock to replay the flip"}</span>
      </div>
    </div>
  );
}
