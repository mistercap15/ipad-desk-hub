import { istAt, istParts } from "@/lib/time";

export type SessionCountdown = {
  /** Short headline, e.g. "NSE OPENS IN". */
  kicker: string;
  title: string;
  hours: number;
  minutes: number;
  seconds: number;
  /** Remaining fraction of the current window, 1 at the start and 0 at the milestone. */
  progress: number;
};

const NSE_OPEN = 9 * 60 + 15;
const NSE_CLOSE = 15 * 60 + 30;
const MCX_CLOSE = 23 * 60 + 30;
const DAY = 24 * 60 * 60 * 1000;

/**
 * Next IST desk milestone for an NSE/MCX session.
 * Weekdays: NSE open 09:15, NSE close 15:30, MCX close 23:30.
 * Weekends and the overnight gap count down to the next weekday 09:15.
 */
export function sessionCountdown(now: Date): SessionCountdown {
  const parts = istParts(now);
  const minute = parts.minutesOfDay + parts.second / 60;
  const weekday = parts.weekday >= 1 && parts.weekday <= 5;

  if (weekday && minute >= NSE_OPEN && minute < NSE_CLOSE) {
    return build(
      "NSE CLOSES IN",
      "NSE Closes",
      istAt(parts.year, parts.month, parts.day, 9, 15),
      istAt(parts.year, parts.month, parts.day, 15, 30),
      now,
    );
  }

  if (weekday && minute >= NSE_CLOSE && minute < MCX_CLOSE) {
    return build(
      "MCX CLOSES IN",
      "MCX Closes",
      istAt(parts.year, parts.month, parts.day, 15, 30),
      istAt(parts.year, parts.month, parts.day, 23, 30),
      now,
    );
  }

  const end = nextNseOpen(now);
  return build("NSE OPENS IN", "NSE Opens", previousMcxClose(end), end, now);
}

function build(kicker: string, title: string, start: Date, end: Date, now: Date): SessionCountdown {
  const total = Math.max(1, end.getTime() - start.getTime());
  const remainingMs = Math.max(0, end.getTime() - now.getTime());
  const remainingSec = Math.ceil(remainingMs / 1000);
  const hours = Math.floor(remainingSec / 3600);
  const minutes = Math.floor((remainingSec % 3600) / 60);
  const seconds = remainingSec % 60;
  const progress = Math.max(0, Math.min(1, remainingMs / total));
  return { kicker, title, hours, minutes, seconds, progress };
}

function nextNseOpen(now: Date): Date {
  const parts = istParts(now);
  let cursor = istAt(parts.year, parts.month, parts.day, 9, 15);
  if (cursor.getTime() <= now.getTime()) cursor = new Date(cursor.getTime() + DAY);
  for (let i = 0; i < 6; i += 1) {
    const weekday = istParts(cursor).weekday;
    if (weekday >= 1 && weekday <= 5) return cursor;
    cursor = new Date(cursor.getTime() + DAY);
  }
  return cursor;
}

function previousMcxClose(open: Date): Date {
  const parts = istParts(open);
  let cursor = new Date(istAt(parts.year, parts.month, parts.day, 23, 30).getTime() - DAY);
  for (let i = 0; i < 6; i += 1) {
    const weekday = istParts(cursor).weekday;
    if (weekday >= 1 && weekday <= 5) return cursor;
    cursor = new Date(cursor.getTime() - DAY);
  }
  return cursor;
}
