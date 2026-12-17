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

const WEEKDAY_LONG = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const MONTH_LONG = [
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

/** UTC instant for a wall-clock time in Asia/Kolkata. IST has no daylight-saving shift. */
export function istAt(year: number, month: number, day: number, hour: number, minute: number, second = 0): Date {
  return new Date(Date.UTC(year, month - 1, day, hour, minute, second) - 5.5 * 60 * 60 * 1000);
}

export type CalendarDate = {
  weekdayLong: string;
  monthLong: string;
  day: number;
  month: number;
  year: number;
  weekday: number;
};

export function calendarDate(date: Date): CalendarDate {
  const p = istParts(date);
  return {
    weekdayLong: WEEKDAY_LONG[p.weekday] ?? "",
    monthLong: MONTH_LONG[p.month - 1] ?? p.monthShort,
    day: p.day,
    month: p.month,
    year: p.year,
    weekday: p.weekday,
  };
}

/** Sunday-first weeks for the IST month containing `year`/`month` (month is 1–12). */
export function monthMatrix(year: number, month: number): Array<Array<number | null>> {
  const first = istParts(istAt(year, month, 1, 12, 0)).weekday;
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const cells: Array<number | null> = [];
  for (let i = 0; i < first; i += 1) cells.push(null);
  for (let day = 1; day <= days; day += 1) cells.push(day);
  while (cells.length % 7 !== 0) cells.push(null);
  const rows: Array<Array<number | null>> = [];
  for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7));
  return rows;
}

/**
 * Footer label for the night calendar.
 * Tomorrow when that day is an NSE weekday, otherwise the next weekday name.
 */
export function nextSessionWhen(date: Date): string {
  const p = istParts(date);
  let cursor = istAt(p.year, p.month, p.day + 1, 12, 0);
  let day = istParts(cursor);
  if (day.weekday >= 1 && day.weekday <= 5) return "Tomorrow";
  for (let i = 0; i < 6 && (day.weekday === 0 || day.weekday === 6); i += 1) {
    cursor = new Date(cursor.getTime() + 24 * 60 * 60 * 1000);
    day = istParts(cursor);
  }
  return WEEKDAY_LONG[day.weekday] ?? "Monday";
}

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
