import { NextRequest } from "next/server";
import { readFeed } from "@/lib/feed";

export async function GET(request: NextRequest) {
  const url = request.nextUrl.searchParams.get("url") ?? "";
  try {
    const feed = await readFeed(url);
    return Response.json({ ok: true, feed }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not read the feed";
    return Response.json({ ok: false, error: message }, { status: 200, headers: { "Cache-Control": "no-store" } });
  }
}
