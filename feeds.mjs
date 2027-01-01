import { XMLParser } from "fast-xml-parser";
const store = new Map();
export function feeds(server) {
  server.middlewares.use("/deskfeed", async (req, res) => {
    const p = new URL(req.url, "http://localhost").searchParams;
    const kind = p.get("kind");
    const url =
      kind === "news"
        ? "https://feeds.bbci.co.uk/news/world/rss.xml"
        : kind === "city"
          ? "https://geocoding-api.open-meteo.com/v1/search?count=5&name=" +
            encodeURIComponent((p.get("q") || "").slice(0, 80))
          : "https://api.open-meteo.com/v1/forecast?latitude=" +
            Number(p.get("lat")) +
            "&longitude=" +
            Number(p.get("lon")) +
            "&current=temperature_2m,weather_code,is_day,relative_humidity_2m&daily=temperature_2m_max,temperature_2m_min&hourly=temperature_2m,weather_code,is_day&timezone=auto&forecast_days=2";
    res.setHeader("Content-Type", "application/json");
    try {
      let item = store.get(url);
      if (!item || Date.now() - item.at > 300000) {
        const r = await fetch(url, { signal: AbortSignal.timeout(9000) });
        if (!r.ok) throw Error();
        let data;
        if (kind === "news") {
          const result = new XMLParser({
            ignoreAttributes: false,
            processEntities: false,
          }).parse(await r.text());
          data = result.rss.channel.item
            .filter((a) => a.link?.startsWith("https://www.bbc."))
            .slice(0, 12)
            .map((a) => ({
              title: a.title,
              url: a.link.replaceAll("&amp;", "&"),
              photo: a["media:thumbnail"]?.["@_url"],
              date: a.pubDate,
            }));
          if (!data.length) throw Error();
        } else data = await r.json();
        item = { at: Date.now(), body: JSON.stringify(data) };
        if (store.size > 150) store.clear();
        store.set(url, item);
      }
      res.end(item.body);
    } catch {
      res.writeHead(502).end("{}");
    }
  });
}
