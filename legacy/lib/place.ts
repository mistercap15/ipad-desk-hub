import { cacheLife } from "next/cache";
import { isIP } from "node:net";
import type { CityHit } from "@/lib/types";

const POPULATED = new Set(["PPL", "PPLA", "PPLA2", "PPLA3", "PPLA4", "PPLC", "PPLX"]);

export async function reverseCity(latitude: number, longitude: number): Promise<string> {
  "use cache";
  cacheLife({ stale: 86_400, revalidate: 86_400, expire: 604_800 });
  const url = new URL("https://api.bigdatacloud.net/data/reverse-geocode-client");
  url.searchParams.set("latitude", latitude.toFixed(2));
  url.searchParams.set("longitude", longitude.toFixed(2));
  url.searchParams.set("localityLanguage", "en");
  const response = await fetch(url, { signal: AbortSignal.timeout(6000) });
  if (!response.ok) throw new Error("reverse geocode failed");
  const body = (await response.json()) as { city?: string; locality?: string };
  const city = clean(body.city || body.locality || "", 48);
  if (!city) throw new Error("reverse geocode empty");
  return city;
}

export async function searchCities(query: string): Promise<CityHit[]> {
  "use cache";
  cacheLife({ stale: 3600, revalidate: 86_400, expire: 604_800 });
  const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
  url.searchParams.set("name", query);
  url.searchParams.set("count", "8");
  url.searchParams.set("language", "en");
  url.searchParams.set("format", "json");
  const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw new Error("geocode failed");
  const body = (await response.json()) as {
    results?: Array<{
      name?: string;
      latitude?: number;
      longitude?: number;
      elevation?: number;
      country?: string;
      admin1?: string;
      feature_code?: string;
      population?: number;
    }>;
  };
  const rows = (body.results ?? []).filter((row) => !row.feature_code || POPULATED.has(row.feature_code));
  const picked = (rows.length ? rows : (body.results ?? [])).slice().sort((a, b) => (b.population ?? 0) - (a.population ?? 0));
  return picked.slice(0, 6).flatMap((row) => {
    const name = clean(row.name ?? "", 48);
    if (!name || typeof row.latitude !== "number" || typeof row.longitude !== "number") return [];
    return [
      {
        name,
        admin: clean(row.admin1 ?? "", 48),
        country: clean(row.country ?? "", 48),
        latitude: row.latitude,
        longitude: row.longitude,
        elevation: typeof row.elevation === "number" && Number.isFinite(row.elevation) ? row.elevation : 0,
      },
    ];
  });
}

export async function cityFromIp(ip: string): Promise<{ city: string; latitude: number; longitude: number } | null> {
  if (!isPublicIp(ip)) return null;
  const response = await fetch(`https://ipwho.is/${encodeURIComponent(ip)}`, { signal: AbortSignal.timeout(5000) });
  if (!response.ok) return null;
  const body = (await response.json()) as { success?: boolean; city?: string; latitude?: number; longitude?: number };
  if (!body.success || typeof body.latitude !== "number" || typeof body.longitude !== "number") return null;
  const city = clean(body.city ?? "", 48);
  if (!city) return null;
  return { city, latitude: body.latitude, longitude: body.longitude };
}

export function cleanQuery(value: string): string {
  return clean(value, 60);
}

export function isPublicIp(ip: string): boolean {
  const host = ip.trim().toLowerCase();
  if (!host || !isIP(host)) return false;
  if (host === "::1" || host === "::" || host === "0.0.0.0") return false;
  if (host.startsWith("fe80:") || host.startsWith("fc") || host.startsWith("fd")) return false;
  if (host.startsWith("::ffff:")) return isPublicIp(host.slice("::ffff:".length));
  const parts = host.split(".").map((part) => Number(part));
  if (parts.length !== 4 || parts.some((part) => !Number.isInteger(part))) return true;
  const a = parts[0] ?? 0;
  const b = parts[1] ?? 0;
  if (a === 0 || a === 10 || a === 127) return false;
  if (a === 169 && b === 254) return false;
  if (a === 172 && b >= 16 && b <= 31) return false;
  if (a === 192 && b === 168) return false;
  if (a === 100 && b >= 64 && b <= 127) return false;
  if (a >= 224) return false;
  return true;
}

function clean(value: string, max: number): string {
  return value.replace(/\s+/g, " ").replace(/[^\p{L}\p{N}\s.'-]/gu, "").trim().slice(0, max);
}
