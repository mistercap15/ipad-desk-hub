import { NextRequest } from "next/server";
import { cityFromIp, isPublicIp, reverseCity } from "@/lib/place";
import { PUNE } from "@/lib/types";
import { getWeather } from "@/lib/weather";
import { fallbackWeather, type WeatherPayload, type WeatherSource } from "@/lib/weather-ui";

type Place = {
  latitude: number;
  longitude: number;
  city: string;
  source: WeatherSource;
};

export async function GET(request: NextRequest) {
  try {
    const place = await resolvePlace(request);
    const latitude = round2(place.latitude);
    const longitude = round2(place.longitude);
    try {
      const weather = await getWeather(latitude, longitude);
      const payload: WeatherPayload = {
        ok: true,
        tempC: weather.tempC,
        code: weather.code,
        isDay: weather.isDay,
        fetchedAt: new Date().toISOString(),
        city: place.city,
        latitude,
        longitude,
        source: place.source,
      };
      return Response.json(payload, { headers: { "Cache-Control": cacheControl(place.source) } });
    } catch {
      return Response.json(fallbackWeather({ city: place.city, latitude, longitude, source: place.source }), {
        headers: { "Cache-Control": "no-store" },
      });
    }
  } catch {
    return Response.json(fallbackWeather(), { headers: { "Cache-Control": "no-store" } });
  }
}

async function resolvePlace(request: NextRequest): Promise<Place> {
  const lat = coord(request.nextUrl.searchParams.get("lat"), -90, 90);
  const lon = coord(request.nextUrl.searchParams.get("lon"), -180, 180);
  if (lat != null && lon != null) {
    const requested = cleanCity(request.nextUrl.searchParams.get("city"));
    const source: WeatherSource = request.nextUrl.searchParams.get("source") === "manual" ? "manual" : "geo";
    const city = requested || (await lookupCity(lat, lon));
    return { latitude: lat, longitude: lon, city, source };
  }

  const headerPlace = vercelPlace(request);
  if (headerPlace) {
    if (!headerPlace.city || headerPlace.city === "Current location") {
      headerPlace.city = await lookupCity(headerPlace.latitude, headerPlace.longitude);
    }
    return headerPlace;
  }

  const ip = clientIp(request);
  if (ip && isPublicIp(ip)) {
    const found = await cityFromIp(ip);
    if (found) return { ...found, source: "ip" };
  }

  return { latitude: PUNE.latitude, longitude: PUNE.longitude, city: PUNE.name, source: "default" };
}

function vercelPlace(request: NextRequest): Place | null {
  const lat = coord(request.headers.get("x-vercel-ip-latitude"), -90, 90);
  const lon = coord(request.headers.get("x-vercel-ip-longitude"), -180, 180);
  if (lat == null || lon == null) return null;
  const city = decodeCity(request.headers.get("x-vercel-ip-city"));
  return { latitude: lat, longitude: lon, city: city || "Current location", source: "ip" };
}

async function lookupCity(lat: number, lon: number): Promise<string> {
  try {
    return await reverseCity(lat, lon);
  } catch {
    return "Current location";
  }
}

function clientIp(request: NextRequest): string | null {
  const forwarded = request.headers.get("x-forwarded-for");
  const first = forwarded?.split(",")[0]?.trim();
  if (first) return first;
  return request.headers.get("x-real-ip")?.trim() || null;
}

function coord(value: string | null, min: number, max: number): number | null {
  if (!value) return null;
  const n = Number(value);
  if (!Number.isFinite(n) || n < min || n > max) return null;
  return n;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function cleanCity(value: string | null): string {
  if (!value) return "";
  return value.replace(/\s+/g, " ").trim().slice(0, 48);
}

function decodeCity(value: string | null): string {
  if (!value) return "";
  try {
    return cleanCity(decodeURIComponent(value));
  } catch {
    return cleanCity(value);
  }
}

function cacheControl(source: WeatherSource): string {
  if (source === "geo" || source === "manual") {
    return "public, max-age=300, stale-while-revalidate=600";
  }
  return "private, max-age=120";
}
