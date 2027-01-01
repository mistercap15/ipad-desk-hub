import { NextRequest } from "next/server";
import { fallbackMarket, getMarket } from "@/lib/market";

export async function GET(request: NextRequest) {
  const extra = request.nextUrl.searchParams.get("symbols") ?? "";
  try {
    const data = await getMarket(extra);
    return Response.json(data, {
      headers: { "Cache-Control": "public, max-age=15, stale-while-revalidate=45" },
    });
  } catch {
    return Response.json(fallbackMarket(), {
      headers: { "Cache-Control": "no-store" },
    });
  }
}
