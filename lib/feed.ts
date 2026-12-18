import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import type { FeedPayload, TrapRisk } from "@/lib/types";

export async function readFeed(raw: string): Promise<FeedPayload> {
  const url = await assertPublicHttps(raw);
  const response = await fetchLimited(url, 0);
  const text = await readBody(response, 100_000);
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error("Feed was not valid JSON");
  }
  return normalizeFeed(parsed);
}

async function assertPublicHttps(raw: string): Promise<URL> {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new Error("Enter a valid https URL");
  }
  if (url.protocol !== "https:") throw new Error("Feed URL must use https");
  if (url.username || url.password) throw new Error("Feed URL cannot include credentials");
  const host = url.hostname.toLowerCase().replace(/\.+$/, "");
  if (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host === "metadata.google.internal"
  ) {
    throw new Error("That host is not allowed");
  }
  if (isIP(host)) {
    if (ipBlocked(host)) throw new Error("That host is not allowed");
    return url;
  }
  let records: { address: string }[];
  try {
    records = await lookup(host, { all: true, verbatim: true });
  } catch {
    throw new Error("Could not resolve the feed host");
  }
  if (!records.length || records.some((record) => ipBlocked(record.address))) {
    throw new Error("That host is not allowed");
  }
  return url;
}

async function fetchLimited(url: URL, redirects: number): Promise<Response> {
  const response = await fetch(url, {
    redirect: "manual",
    headers: { Accept: "application/json, text/plain;q=0.8" },
    signal: AbortSignal.timeout(6000),
  });
  if (response.status >= 300 && response.status < 400) {
    if (redirects >= 2) throw new Error("Feed redirected too many times");
    const location = response.headers.get("location");
    if (!location) throw new Error("Feed redirect was empty");
    const next = await assertPublicHttps(new URL(location, url).toString());
    return fetchLimited(next, redirects + 1);
  }
  if (!response.ok) throw new Error("Feed responded with an error");
  return response;
}

async function readBody(response: Response, max: number): Promise<string> {
  const reader = response.body?.getReader();
  if (!reader) return "";
  const chunks: Uint8Array[] = [];
  let received = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (!value) continue;
    received += value.byteLength;
    if (received > max) throw new Error("Feed is too large");
    chunks.push(value);
  }
  return new TextDecoder().decode(concat(chunks));
}

function concat(chunks: Uint8Array[]): Uint8Array {
  const total = chunks.reduce((sum, chunk) => sum + chunk.byteLength, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return out;
}

function normalizeFeed(value: unknown): FeedPayload {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("Feed JSON must be an object");
  }
  const source = value as Record<string, unknown>;
  const feed: FeedPayload = {};
  const focus = text(source.focusSector, 40);
  const focusWhy = text(source.focusRationale, 180);
  const avoid = text(source.avoidSector, 40);
  const avoidWhy = text(source.avoidRationale, 180);
  const label = text(source.preMarketLabel, 40);
  const time = text(source.preMarketTime, 16);
  if (focus) feed.focusSector = focus;
  if (focusWhy) feed.focusRationale = focusWhy;
  if (avoid) feed.avoidSector = avoid;
  if (avoidWhy) feed.avoidRationale = avoidWhy;
  if (label) feed.preMarketLabel = label;
  if (time) feed.preMarketTime = time;
  const risk = asRisk(source.trapRisk);
  if (risk) feed.trapRisk = risk;
  if (typeof source.trapAlert === "boolean") feed.trapAlert = source.trapAlert;
  if (Array.isArray(source.openCalls)) {
    feed.openCalls = source.openCalls.slice(0, 6).map((call) => {
      const row = call && typeof call === "object" ? (call as Record<string, unknown>) : {};
      return {
        symbol: text(row.symbol, 16).toUpperCase(),
        yahoo: text(row.yahoo, 24).toUpperCase(),
        sector: text(row.sector, 24),
        entry: numberOrUndefined(row.entry),
        stopLoss: numberOrUndefined(row.stopLoss),
        target: numberOrUndefined(row.target),
      };
    });
  }
  if (Array.isArray(source.priorities)) {
    feed.priorities = source.priorities.slice(0, 3).map((item) => {
      if (typeof item === "string") return item;
      if (item && typeof item === "object") {
        const row = item as Record<string, unknown>;
        return { text: text(row.text, 60), done: Boolean(row.done) };
      }
      return "";
    });
  }
  return feed;
}

function text(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value.replace(/\s+/g, " ").trim().slice(0, max);
}

function numberOrUndefined(value: unknown): number | undefined {
  const n = typeof value === "number" ? value : typeof value === "string" ? Number(value) : NaN;
  return Number.isFinite(n) ? n : undefined;
}

function asRisk(value: unknown): TrapRisk | null {
  if (value === "LOW" || value === "HIGH" || value === "MODERATE") return value;
  if (value === "MEDIUM") return "MODERATE";
  return null;
}

function ipBlocked(ip: string): boolean {
  const lower = ip.toLowerCase();
  if (lower === "::1" || lower === "::" || lower === "0.0.0.0") return true;
  if (lower.startsWith("fe80:") || lower.startsWith("fc") || lower.startsWith("fd") || lower.startsWith("fec0:")) {
    return true;
  }
  if (lower.startsWith("::ffff:")) return ipBlocked(lower.slice("::ffff:".length));
  const parts = lower.split(".").map((part) => Number(part));
  if (parts.length !== 4 || parts.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) return false;
  const a = parts[0] ?? 0;
  const b = parts[1] ?? 0;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a >= 224) return true;
  return false;
}
