import { NextRequest } from "next/server";
import { getWeather } from "@/lib/weather";
import { fallbackWeather } from "@/lib/weather-ui";

export async function GET(request: NextRequest) {
  void request.nextUrl.searchParams;
  try {
    const data = await getWeather();
    return Response.json(data, {
      headers: { "Cache-Control": "public, max-age=300, stale-while-revalidate=600" },
    });
  } catch {
    return Response.json(fallbackWeather(), { headers: { "Cache-Control": "no-store" } });
  }
}
