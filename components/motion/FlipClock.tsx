"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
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

function face(hms: string, hour12: boolean): string[] {
  const h24 = Number(hms.slice(0, 2));
  const h = hour12 ? (h24 % 12 === 0 ? 12 : h24 % 12) : h24;
  const hh = pad(h);
  return [hh[0] ?? "0", hh[1] ?? "0", hms[2] ?? "0", hms[3] ?? "0", hms[4] ?? "0", hms[5] ?? "0"];
}

function meridiemOf(hms: string): "AM" | "PM" {
  return Number(hms.slice(0, 2)) >= 12 ? "PM" : "AM";
}

function reducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function FlipDigit({ value }: { value: string }) {
  const [cur, setCur] = useState(value);
  const [prev, setPrev] = useState(value);
  const [flipId, setFlipId] = useState(0);
  const curRef = useRef(value);

  useEffect(() => {
    if (value === curRef.current) return;
    const from = curRef.current;
    curRef.current = value;
    setPrev(from);
    setCur(value);
    if (reducedMotion()) {
      setFlipId(0);
      return;
    }
    const id = Date.now() + Math.random();
    setFlipId(id);
    const timer = window.setTimeout(() => {
      setFlipId((current) => (current === id ? 0 : current));
    }, 680);
    return () => window.clearTimeout(timer);
  }, [value]);

  const flipping = flipId !== 0;
  return (
    <div className={`fd${flipping ? " flip" : ""}`}>
      <div className="hf top">
        <b>{cur}</b>
      </div>
      <div className="hf bot">
        <b>{flipping ? prev : cur}</b>
      </div>
      {flipping ? (
        <div className="flaps" key={flipId}>
          <div className="hf ftop">
            <b>{prev}</b>
            <span className="sh" />
          </div>
          <div className="hf fbot">
            <b>{cur}</b>
            <span className="sh" />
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
  onTear,
  footnote,
  index = 0,
  className = "",
}: {
  now: Date;
  hour12: boolean;
  onTear?: () => void;
  footnote?: string;
  index?: number;
  className?: string;
}) {
  const hms = hmsOf(now);
  const hmsRef = useRef(hms);
  const hour12Ref = useRef(hour12);
  const onTearRef = useRef(onTear);
  useEffect(() => {
    hmsRef.current = hms;
    hour12Ref.current = hour12;
    onTearRef.current = onTear;
  }, [hms, hour12, onTear]);

  const [digits, setDigits] = useState(() => face(hms, hour12));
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
    setDigits(face(hms, hour12));
    setMeridiem(meridiemOf(hms));
  }, [hms, hour12]);

  const later = useCallback((fn: () => void, delay: number) => {
    timers.current.push(window.setTimeout(fn, delay));
  }, []);

  const runDemo = useCallback(() => {
    clearTimers();
    const start = hmsRef.current;
    const use12 = hour12Ref.current;
    demoRef.current = true;
    setDemoOn(true);
    const base = hmsToSec(start);
    const targets = Array.from({ length: 6 }, (_, index) => secToHms(base + (index + 1) * (3600 + 61)));
    let planned = face(start, use12);
    targets.forEach((target, step) => {
      const next = face(target, use12);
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
      setDigits(face(hmsRef.current, hour12Ref.current));
      setMeridiem(meridiemOf(hmsRef.current));
    }, endAt);
  }, [clearTimers, later]);

  const date = calendarDate(now);
  const shown = `${digits[0]}${digits[1]}:${digits[2]}${digits[3]}:${digits[4]}${digits[5]}${hour12 ? ` ${meridiem}` : ""}`;
  const enter = { ["--i" as string]: index } as CSSProperties;

  return (
    <button
      type="button"
      className={`card clockcard enter ${className}`}
      style={enter}
      onClick={runDemo}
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
      <div className="clock" aria-hidden>
        <Pair a={digits[0] ?? "0"} b={digits[1] ?? "0"} unit="HRS" />
        <Colon />
        <Pair a={digits[2] ?? "0"} b={digits[3] ?? "0"} unit="MIN" />
        <Colon />
        <Pair a={digits[4] ?? "0"} b={digits[5] ?? "0"} unit="SEC" />
        {hour12 ? <span className="ampm">{meridiem}</span> : null}
      </div>
      <div className="clockfoot">
        <span className="datechip">
          {date.weekdayLong}, {date.day} {MONTHS[date.month - 1]} {date.year}
        </span>
        <span className="hint">{footnote ?? "Tap the clock to replay the flip"}</span>
      </div>
    </button>
  );
}
