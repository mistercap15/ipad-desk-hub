import { istAt, istParts, marketPhase } from "@/lib/time";

const DAY_MS = 24 * 60 * 60 * 1000;
const NSE_POLL_OPEN = 9 * 60;
const NSE_POLL_CLOSE = 15 * 60 + 45;
const MCX_POLL_OPEN = 9 * 60;
const MCX_POLL_CLOSE = 23 * 60 + 55;

export const WEATHER_POLL_MS = 30 * 60 * 1000;
export const FEED_POLL_MS = 5 * 60 * 1000;

/** True when the flip clock should show seconds and wake once per second. */
export function secondsVisible(batterySaver: boolean, showSeconds: boolean): boolean {
  return !batterySaver || showSeconds;
}

export function msUntilNextSecond(now = Date.now()): number {
  return 1000 - (now % 1000) + 20;
}

export function msUntilNextMinute(now = Date.now()): number {
  return 60_000 - (now % 60_000) + 40;
}

function weekdaySession(weekday: number): boolean {
  return weekday >= 1 && weekday <= 5;
}

/** NSE cash window used for quote polling: weekdays 09:00–15:45 IST. */
export function nsePollingOpen(date: Date): boolean {
  const { weekday, minutesOfDay } = istParts(date);
  return weekdaySession(weekday) && minutesOfDay >= NSE_POLL_OPEN && minutesOfDay < NSE_POLL_CLOSE;
}

/** MCX window used for quote polling: weekdays 09:00–23:55 IST. */
export function mcxPollingOpen(date: Date): boolean {
  const { weekday, minutesOfDay } = istParts(date);
  return weekdaySession(weekday) && minutesOfDay >= MCX_POLL_OPEN && minutesOfDay < MCX_POLL_CLOSE;
}

/** Recurring `/api/market` polls run only while NSE or MCX is in its polling window. */
export function indianMarketsPollingOpen(date: Date): boolean {
  return nsePollingOpen(date) || mcxPollingOpen(date);
}

export function marketPollIntervalMs(date: Date): number {
  return marketPhase(date) === "live" ? 30_000 : 60_000;
}

/** Next weekday 09:00 IST at or after `date` when polling is currently closed. */
export function nextIndianMarketPollOpen(date: Date): Date {
  if (indianMarketsPollingOpen(date)) return date;
  const parts = istParts(date);
  let cursor = istAt(parts.year, parts.month, parts.day, 9, 0);
  if (cursor.getTime() <= date.getTime()) cursor = new Date(cursor.getTime() + DAY_MS);
  for (let i = 0; i < 8; i += 1) {
    if (weekdaySession(istParts(cursor).weekday)) return cursor;
    cursor = new Date(cursor.getTime() + DAY_MS);
  }
  return cursor;
}

export function msUntilMarketPoll(date: Date): number {
  if (indianMarketsPollingOpen(date)) return marketPollIntervalMs(date);
  return Math.max(1000, nextIndianMarketPollOpen(date).getTime() - date.getTime());
}
