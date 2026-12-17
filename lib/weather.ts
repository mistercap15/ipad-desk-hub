import { cacheLife } from "next/cache";
import { PUNE } from "@/lib/types";
import type { WeatherPayload } from "@/lib/weather-ui";

export async function getWeather(): Promise<WeatherPayload> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 900, expire: 3600 });
  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.searchParams.set("latitude", String(PUNE.latitude));
  url.searchParams.set("longitude", String(PUNE.longitude));
  url.searchParams.set("current", "temperature_2m,weather_code,is_day");
  url.searchParams.set("timezone", "Asia/Kolkata");
  const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw new Error("weather unavailable");
  const body = (await response.json()) as {
    current?: { temperature_2m?: number; weather_code?: number; is_day?: number };
  };
  const temp = body.current?.temperature_2m;
  const code = body.current?.weather_code;
  if (typeof temp !== "number" || typeof code !== "number") throw new Error("weather incomplete");
  return {
    ok: true,
    tempC: temp,
    code,
    isDay: body.current?.is_day !== 0,
    fetchedAt: new Date().toISOString(),
  };
}
