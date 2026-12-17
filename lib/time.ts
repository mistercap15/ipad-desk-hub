import type { Mode } from "@/lib/types";
import { IST } from "@/lib/types";

export type IstParts = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  weekday: number;
  weekdayShort: string;
  monthShort: string;
  minutesOfDay: number;
};

const WEEKDAYS: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

function digits(value: string | undefined): number {
  const n = Number(String(value ?? "").replace(/[^\d]/g, ""));
  return Number.isFinite(n) ? n : 0;
}

export function istParts(date: Date): IstParts {
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone: IST,
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });
  const bag: Record<string, string> = {};
  for (const part of fmt.formatToParts(date)) {
    if (part.type !== "literal") bag[part.type] = part.value;
  }
  let hour = digits(bag.hour);
  if (hour === 24) hour = 0;
  const minute = digits(bag.minute);
  const second = digits(bag.second);
  const weekdayShort = bag.weekday ?? "Thu";
  return {
    year: digits(bag.year) || 2026,
    month: monthIndex(bag.month ?? "Jan"),
    day: digits(bag.day) || 1,
    hour,
    minute,
    second,
    weekday: WEEKDAYS[weekdayShort] ?? 0,
    weekdayShort,
    monthShort: bag.month ?? "",
    minutesOfDay: hour * 60 + minute,
  };
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function monthIndex(short: string): number {
  const idx = MONTHS.indexOf(short);
  return idx >= 0 ? idx + 1 : 1;
}

export function dateLabel(date: Date): string {
  const p = istParts(date);
  return `${p.weekdayShort} ${p.day} ${p.monthShort}`;
}

export function clockParts(date: Date): { hh: string; mm: string; ss: string } {
  const p = istParts(date);
  return {
    hh: String(p.hour).padStart(2, "0"),
    mm: String(p.minute).padStart(2, "0"),
    ss: String(p.second).padStart(2, "0"),
  };
}

export type MarketPhase = "live" | "pre" | "closed";

/** NSE cash session in IST: pre-open 09:00–09:15, regular 09:15–15:30, weekdays. */
export function marketPhase(date: Date): MarketPhase {
  const { minutesOfDay, weekday } = istParts(date);
  const weekdaySession = weekday >= 1 && weekday <= 5;
  if (!weekdaySession) return "closed";
  if (minutesOfDay >= 9 * 60 + 15 && minutesOfDay < 15 * 60 + 30) return "live";
  if (minutesOfDay >= 9 * 60 && minutesOfDay < 9 * 60 + 15) return "pre";
  return "closed";
}

/**
 * Desk auto-mode.
 * Night 21:00–06:00 IST.
 * Wallboard on NSE weekdays 09:15–15:30.
 * Standby the rest of the daytime, including weekends 06:00–21:00.
 */
export function modeForInstant(date: Date): Mode {
  const { minutesOfDay, weekday } = istParts(date);
  if (minutesOfDay >= 21 * 60 || minutesOfDay < 6 * 60) return "night";
  const weekdaySession = weekday >= 1 && weekday <= 5;
  if (weekdaySession && minutesOfDay >= 9 * 60 + 15 && minutesOfDay < 15 * 60 + 30) {
    return "wallboard";
  }
  return "standby";
}

export function phaseLabel(phase: MarketPhase): string {
  if (phase === "live") return "LIVE MARKET";
  if (phase === "pre") return "PRE-MARKET";
  return "MARKET CLOSED";
}
