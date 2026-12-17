import { cacheLife } from "next/cache";

export async function getWeather(latitude: number, longitude: number): Promise<{ tempC: number; code: number; isDay: boolean }> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 900, expire: 3600 });
  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.searchParams.set("latitude", latitude.toFixed(2));
  url.searchParams.set("longitude", longitude.toFixed(2));
  url.searchParams.set("current", "temperature_2m,weather_code,is_day");
  url.searchParams.set("timezone", "auto");
  const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw new Error("weather unavailable");
  const body = (await response.json()) as {
    current?: { temperature_2m?: number; weather_code?: number; is_day?: number };
  };
  const temp = body.current?.temperature_2m;
  const code = body.current?.weather_code;
  if (typeof temp !== "number" || typeof code !== "number") throw new Error("weather incomplete");
  return { tempC: temp, code, isDay: body.current?.is_day !== 0 };
}
