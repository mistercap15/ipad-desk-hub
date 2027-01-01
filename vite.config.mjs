import { feeds } from "./feeds.mjs";
import { defineConfig } from "vite";
const cache = new Map();
function attach(server) {
  feeds(server);
  server.middlewares.use("/quotes", async (req, res) => {
    const params = new URL(req.url, "http://localhost").searchParams;
    const symbol = params.get("symbol"),
      range = params.get("range");
    const interval = { "1d": "5m", "5d": "30m", "1mo": "1d", "1y": "1d" }[
      range
    ];
    if (
      !symbol ||
      !/^[-A-Z0-9.^=]{1,24}$/.test(symbol) ||
      !Object.hasOwn({ "1d": 1, "5d": 1, "1mo": 1, "1y": 1 }, range)
    ) {
      res.writeHead(400).end();
      return;
    }
    const key = symbol + ":" + range;
    res.setHeader("Content-Type", "application/json");
    try {
      let item = cache.get(key);
      if (!item || Date.now() - item.time > 25000) {
        const response = await fetch(
          "https://query1.finance.yahoo.com/v8/finance/chart/" +
            encodeURIComponent(symbol) +
            "?interval=" +
            interval +
            "&range=" +
            range,
          {
            headers: { "User-Agent": "Mozilla/5.0" },
            signal: AbortSignal.timeout(8500),
          },
        );
        const { meta, timestamp, indicators } = (await response.json()).chart
          .result[0];
        const points = timestamp
          .map((t, i) => [t, indicators.quote[0].close[i]])
          .filter((p) => Number.isFinite(p[1]));
        if (!points.length || !Number.isFinite(meta.regularMarketPrice))
          throw Error();
        if (meta.regularMarketTime >= points.at(-1)[0])
          points[points.length - 1] = [
            meta.regularMarketTime,
            meta.regularMarketPrice,
          ];
        item = {
          time: Date.now(),
          body: JSON.stringify({
            points,
            price: meta.regularMarketPrice,
            at: meta.regularMarketTime,
            base: meta.chartPreviousClose,
            currency: meta.currency,
            name: meta.shortName || symbol,
            high: meta.regularMarketDayHigh,
            low: meta.regularMarketDayLow,
          }),
        };
        if (cache.size > 200) cache.clear();
        cache.set(key, item);
      }
      res.end(item.body);
    } catch {
      res.writeHead(502).end("{}");
    }
  });
}
export default defineConfig({
  plugins: [
    { name: "quotes", configureServer: attach, configurePreviewServer: attach },
  ],
});
