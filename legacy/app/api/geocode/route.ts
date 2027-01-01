import { NextRequest } from "next/server";
import { cleanQuery, searchCities } from "@/lib/place";

export async function GET(request: NextRequest) {
  const query = cleanQuery(request.nextUrl.searchParams.get("q") ?? "");
  if (query.length < 2) {
    return Response.json({ ok: true, results: [] }, { headers: { "Cache-Control": "no-store" } });
  }
  try {
    const results = await searchCities(query);
    return Response.json(
      { ok: true, results },
      { headers: { "Cache-Control": "public, max-age=300, stale-while-revalidate=3600" } },
    );
  } catch {
    return Response.json({ ok: false, results: [] }, { headers: { "Cache-Control": "no-store" } });
  }
}
