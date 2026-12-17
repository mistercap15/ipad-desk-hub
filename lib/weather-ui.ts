export type WeatherPayload = {
  ok: boolean;
  tempC: number | null;
  code: number | null;
  isDay: boolean;
  fetchedAt: string;
};

export type WeatherIconName = "sun" | "partly" | "cloud" | "fog" | "drizzle" | "rain" | "snow" | "storm";

export function fallbackWeather(): WeatherPayload {
  return { ok: false, tempC: null, code: null, isDay: true, fetchedAt: new Date().toISOString() };
}

/** Condition icon for the desk. Clear conditions use a sun, never a crescent. */
export function weatherVisual(code: number | null): { icon: WeatherIconName; label: string } {
  if (code == null) return { icon: "sun", label: "Weather unavailable" };
  if (code === 0) return { icon: "sun", label: "Clear" };
  if (code === 1 || code === 2) return { icon: "partly", label: "Partly cloudy" };
  if (code === 3) return { icon: "cloud", label: "Cloudy" };
  if (code === 45 || code === 48) return { icon: "fog", label: "Fog" };
  if (code >= 51 && code <= 57) return { icon: "drizzle", label: "Drizzle" };
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return { icon: "rain", label: "Rain" };
  if (code >= 71 && code <= 77) return { icon: "snow", label: "Snow" };
  if (code >= 95) return { icon: "storm", label: "Thunderstorm" };
  return { icon: "cloud", label: "Cloudy" };
}
