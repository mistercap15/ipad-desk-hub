import type { DeskState, FeedPayload, LocationMode, Mode, OpenCall, Priority, TimerState, TrapRisk } from "@/lib/types";
import { FOCUS_SECONDS } from "@/lib/types";

export const DESK_KEY = "dalal-desk-v1";
export const TIMER_KEY = "dalal-timer-v1";
export const MARKET_CACHE_KEY = "dalal-market-cache-v1";
export const WEATHER_CACHE_KEY = "dalal-weather-cache-v1";

export const DEFAULT_DESK: DeskState = {
  focusSector: "Pharma",
  focusRationale: "Resilient demand, strong earnings outlook, attractive valuations.",
  avoidSector: "PSU Banks",
  avoidRationale: "Asset quality pressure, NIM headwinds, policy uncertainty.",
  trapRisk: "LOW",
  trapAlert: true,
  openCalls: [
    {
      id: "call-reliance",
      symbol: "RELIANCE",
      yahoo: "RELIANCE.NS",
      sector: "Energy",
      entry: 1230,
      stopLoss: 1195,
      target: 1274,
    },
    {
      id: "call-tcs",
      symbol: "TCS",
      yahoo: "TCS.NS",
      sector: "IT",
      entry: 2560,
      stopLoss: 2420,
      target: 2688,
    },
  ],
  priorities: [
    { id: "prio-1", text: "Deep work: Q4 planning", done: false },
    { id: "prio-2", text: "Client brief review", done: false },
    { id: "prio-3", text: "Workout & movement", done: false },
  ],
  preMarketLabel: "Pre-Market Brief",
  preMarketTime: "8:30 AM",
  feedUrl: "",
  autoMode: true,
  autoSectors: true,
  pinnedMode: "standby",
  wakeLock: false,
  nightDim: 1,
  batterySaver: true,
  showSeconds: false,
  locationMode: "auto",
  locationName: "",
  locationAdmin: "",
  locationLat: 0,
  locationLon: 0,
  locationElev: 0,
};

export const MODES: Mode[] = ["standby", "wallboard", "night"];

export function loadDesk(): DeskState {
  try {
    const raw = localStorage.getItem(DESK_KEY);
    if (!raw) return { ...DEFAULT_DESK, openCalls: DEFAULT_DESK.openCalls.map((c) => ({ ...c })), priorities: DEFAULT_DESK.priorities.map((p) => ({ ...p })) };
    return sanitizeDesk(JSON.parse(raw));
  } catch {
    return structuredClone(DEFAULT_DESK);
  }
}

export function loadTimer(): TimerState {
  const fresh: TimerState = {
    durationSec: FOCUS_SECONDS,
    remainingSec: FOCUS_SECONDS,
    running: false,
    updatedAt: Date.now(),
  };
  try {
    const raw = localStorage.getItem(TIMER_KEY);
    if (!raw) return fresh;
    const parsed = JSON.parse(raw) as Partial<TimerState>;
    const duration = finite(parsed.durationSec, FOCUS_SECONDS);
    const remaining = Math.min(duration, Math.max(0, finite(parsed.remainingSec, duration)));
    return {
      durationSec: duration,
      remainingSec: remaining,
      running: Boolean(parsed.running) && remaining > 0,
      updatedAt: finite(parsed.updatedAt, Date.now()),
    };
  } catch {
    return fresh;
  }
}

export function remainingSeconds(timer: TimerState, now = Date.now()): number {
  if (!timer.running) return Math.max(0, timer.remainingSec);
  const elapsed = (now - timer.updatedAt) / 1000;
  return Math.max(0, timer.remainingSec - elapsed);
}

export function yahooSymbolFor(call: Pick<OpenCall, "symbol" | "yahoo">): string {
  const explicit = call.yahoo.trim();
  if (explicit) return explicit.toUpperCase();
  const symbol = call.symbol.trim().toUpperCase();
  if (!symbol) return "";
  return symbol.includes(".") ? symbol : `${symbol}.NS`;
}

export function applyFeed(prev: DeskState, feed: FeedPayload): DeskState {
  const next: DeskState = { ...prev, openCalls: prev.openCalls, priorities: prev.priorities };
  if (cleanText(feed.focusSector, 40)) next.focusSector = cleanText(feed.focusSector, 40);
  if (cleanText(feed.focusRationale, 180)) next.focusRationale = cleanText(feed.focusRationale, 180);
  if (cleanText(feed.avoidSector, 40)) next.avoidSector = cleanText(feed.avoidSector, 40);
  if (cleanText(feed.avoidRationale, 180)) next.avoidRationale = cleanText(feed.avoidRationale, 180);
  const fedRisk = riskOrNull(feed.trapRisk);
  if (fedRisk) next.trapRisk = fedRisk;
  if (typeof feed.trapAlert === "boolean") next.trapAlert = feed.trapAlert;
  if (cleanText(feed.preMarketLabel, 40)) next.preMarketLabel = cleanText(feed.preMarketLabel, 40);
  if (cleanText(feed.preMarketTime, 16)) next.preMarketTime = cleanText(feed.preMarketTime, 16);
  if (Array.isArray(feed.openCalls)) {
    const calls = feed.openCalls
      .slice(0, 6)
      .map((call, index) => sanitizeCall(call, `feed-${index}`))
      .filter((call): call is OpenCall => call !== null);
    next.openCalls = calls;
  }
  if (Array.isArray(feed.priorities)) {
    const incoming = feed.priorities.slice(0, 3).map((item, index) => {
      const text = cleanText(typeof item === "string" ? item : item?.text, 60);
      const previous = prev.priorities[index];
      const done =
        typeof item === "object" && item && typeof item.done === "boolean"
          ? item.done
          : Boolean(previous && previous.text === text && previous.done);
      return { id: previous?.id ?? `prio-${index + 1}`, text, done };
    });
    while (incoming.length < 3) {
      const index = incoming.length;
      incoming.push(prev.priorities[index] ?? { id: `prio-${index + 1}`, text: "", done: false });
    }
    next.priorities = incoming;
  }
  return next;
}

export function restoreSample(prev: DeskState): DeskState {
  return {
    ...prev,
    focusSector: DEFAULT_DESK.focusSector,
    focusRationale: DEFAULT_DESK.focusRationale,
    avoidSector: DEFAULT_DESK.avoidSector,
    avoidRationale: DEFAULT_DESK.avoidRationale,
    trapRisk: DEFAULT_DESK.trapRisk,
    trapAlert: DEFAULT_DESK.trapAlert,
    openCalls: DEFAULT_DESK.openCalls.map((call) => ({ ...call })),
    priorities: DEFAULT_DESK.priorities.map((item) => ({ ...item })),
    preMarketLabel: DEFAULT_DESK.preMarketLabel,
    preMarketTime: DEFAULT_DESK.preMarketTime,
  };
}

function sanitizeDesk(value: unknown): DeskState {
  const source = value && typeof value === "object" ? (value as Partial<DeskState>) : {};
  const mode = source.pinnedMode;
  const calls = Array.isArray(source.openCalls)
    ? source.openCalls
        .slice(0, 6)
        .map((call, index) => sanitizeCall(call, `call-${index}`))
        .filter((call): call is OpenCall => call !== null)
    : DEFAULT_DESK.openCalls.map((call) => ({ ...call }));
  const priorities = padPriorities(Array.isArray(source.priorities) ? source.priorities : DEFAULT_DESK.priorities);
  return {
    focusSector: cleanText(source.focusSector, 40) || DEFAULT_DESK.focusSector,
    focusRationale: cleanText(source.focusRationale, 180) || DEFAULT_DESK.focusRationale,
    avoidSector: cleanText(source.avoidSector, 40) || DEFAULT_DESK.avoidSector,
    avoidRationale: cleanText(source.avoidRationale, 180) || DEFAULT_DESK.avoidRationale,
    trapRisk: riskOrNull(source.trapRisk) ?? "LOW",
    trapAlert: typeof source.trapAlert === "boolean" ? source.trapAlert : DEFAULT_DESK.trapAlert,
    openCalls: calls,
    priorities,
    preMarketLabel: cleanText(source.preMarketLabel, 40) || DEFAULT_DESK.preMarketLabel,
    preMarketTime: cleanText(source.preMarketTime, 16) || DEFAULT_DESK.preMarketTime,
    feedUrl: sanitizeFeedUrl(source.feedUrl),
    autoMode: typeof source.autoMode === "boolean" ? source.autoMode : true,
    autoSectors: typeof source.autoSectors === "boolean" ? source.autoSectors : true,
    pinnedMode: mode === "standby" || mode === "wallboard" || mode === "night" ? mode : "standby",
    wakeLock: Boolean(source.wakeLock),
    nightDim: clamp(finite(source.nightDim, 1), 0.45, 1),
    batterySaver: typeof source.batterySaver === "boolean" ? source.batterySaver : true,
    showSeconds: Boolean(source.showSeconds),
    locationMode: locationModeOf(source.locationMode),
    locationName: cleanText(source.locationName, 48),
    locationAdmin: cleanText(source.locationAdmin, 64),
    locationLat: clamp(finite(source.locationLat, 0), -90, 90),
    locationLon: clamp(finite(source.locationLon, 0), -180, 180),
    locationElev: clamp(finite(source.locationElev, 0), -500, 9000),
  };
}

function locationModeOf(value: unknown): LocationMode {
  return value === "manual" ? "manual" : "auto";
}

function padPriorities(value: unknown[]): Priority[] {
  const items = value.slice(0, 3).map((item, index) => {
    const source = item && typeof item === "object" ? (item as Partial<Priority>) : { text: String(item ?? "") };
    return {
      id: cleanText(source.id, 40) || `prio-${index + 1}`,
      text: cleanText(source.text, 60),
      done: Boolean(source.done),
    };
  });
  while (items.length < 3) {
    const index = items.length;
    items.push(DEFAULT_DESK.priorities[index] ?? { id: `prio-${index + 1}`, text: "", done: false });
  }
  return items;
}

function sanitizeCall(value: unknown, fallbackId: string): OpenCall | null {
  if (!value || typeof value !== "object") return null;
  const source = value as Partial<OpenCall>;
  const symbol = cleanText(source.symbol, 16).toUpperCase();
  if (!symbol) return null;
  const yahoo = cleanText(source.yahoo, 24).toUpperCase();
  return {
    id: cleanText(source.id, 40) || fallbackId,
    symbol,
    yahoo,
    sector: cleanText(source.sector, 24),
    entry: finite(source.entry, 0),
    stopLoss: finite(source.stopLoss, 0),
    target: finite(source.target, 0),
  };
}

function sanitizeFeedUrl(value: unknown): string {
  const text = cleanText(value, 500);
  if (!text) return "";
  try {
    const url = new URL(text);
    return url.protocol === "https:" ? url.toString() : "";
  } catch {
    return "";
  }
}

function cleanText(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value.replace(/\s+/g, " ").trim().slice(0, max);
}

function finite(value: unknown, fallback: number): number {
  const n = typeof value === "number" ? value : typeof value === "string" ? Number(value) : NaN;
  return Number.isFinite(n) ? n : fallback;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function riskOrNull(value: unknown): TrapRisk | null {
  if (value === "LOW" || value === "HIGH" || value === "MODERATE") return value;
  if (value === "MEDIUM") return "MODERATE";
  return null;
}
