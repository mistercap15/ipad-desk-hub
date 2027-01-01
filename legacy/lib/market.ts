import { cacheLife } from "next/cache";
import type { MarketPhase } from "@/lib/time";
import { marketPhase } from "@/lib/time";
import { emptyQuote, type MarketPayload, type Quote, type QuoteQuality } from "@/lib/market-types";
import { buildBias, NSE_SECTORS, type SectorPrint } from "@/lib/sectors";

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const YAHOO_HOSTS = ["https://query2.finance.yahoo.com", "https://query1.finance.yahoo.com"];

const TROY_OZ_GRAMS = 31.1034768;

const CORE = ["^NSEI", "^INDIAVIX", "GC=F", "CL=F", "INR=X"] as const;
const CUES = ["^GSPC", "^IXIC"] as const;

type YahooMeta = {
  symbol?: string;
  regularMarketPrice?: number;
  fulldayPrice?: number;
  fulldayChange?: number;
  previousClose?: number;
  chartPreviousClose?: number;
  regularMarketTime?: number;
  currency?: string;
};

type YahooResult = {
  meta?: YahooMeta;
  indicators?: { quote?: Array<{ close?: Array<number | null> }> };
};

type Derived = {
  price: number | null;
  change: number | null;
  changePercent: number | null;
  spark: number[];
  asOf: number | null;
  currency: string;
};

const GOLD_NOTE = "INR proxy: COMEX gold (GC=F) × USD/INR × 10/31.1035 g. Not an official MCX print.";
const CRUDE_NOTE = "INR proxy: WTI crude (CL=F) × USD/INR per barrel. Not an official MCX print.";

export async function getMarket(extra: string): Promise<MarketPayload> {
  "use cache";
  cacheLife({ stale: 10, revalidate: 25, expire: 90 });
  return loadMarket(extra);
}

export function fallbackMarket(): MarketPayload {
  return {
    ok: false,
    fetchedAt: new Date().toISOString(),
    session: marketPhase(new Date()),
    source: "fallback",
    quotes: {
      nifty: emptyQuote("^NSEI"),
      vix: emptyQuote("^INDIAVIX"),
      gold: emptyQuote("GC=F", "unavailable", GOLD_NOTE),
      crude: emptyQuote("CL=F", "unavailable", CRUDE_NOTE),
    },
    cues: {
      spx: emptyQuote("^GSPC"),
      nasdaq: emptyQuote("^IXIC"),
      usdinr: emptyQuote("INR=X"),
    },
    bias: buildBias([], null, null),
    calls: {},
  };
}

async function loadMarket(extra: string): Promise<MarketPayload> {
  const symbols = uniqueSymbols(extra);
  const fetched = Array.from(new Set<string>([...symbols, ...CUES]));
  const sectorSymbols = NSE_SECTORS.map((sector) => sector.symbol);
  const [charts, sectorCharts] = await Promise.all([
    mapPool(fetched, 3, (symbol) => fetchChart(symbol)),
    mapPool(sectorSymbols, 4, (symbol) => fetchSector(symbol)),
  ]);
  const bySymbol = new Map<string, Derived>();
  fetched.forEach((symbol, index) => {
    const derived = charts[index];
    if (derived) bySymbol.set(symbol, derived);
  });
  const sectorPrints: SectorPrint[] = NSE_SECTORS.map((sector, index) => {
    const derived = sectorCharts[index];
    return {
      symbol: sector.symbol,
      name: sector.name,
      price: derived?.price ?? null,
      change: derived?.change ?? null,
      changePercent: derived?.changePercent ?? null,
      spark: derived?.spark ?? [],
    };
  });

  const session = marketPhase(new Date());
  const nifty = quoteFrom(bySymbol.get("^NSEI"), "^NSEI", session, "nse");
  const vix = quoteFrom(bySymbol.get("^INDIAVIX"), "^INDIAVIX", session, "nse");
  const gc = bySymbol.get("GC=F");
  const cl = bySymbol.get("CL=F");
  const fx = bySymbol.get("INR=X");
  const gold = proxyQuote("GC=F", gc, fx, session, "gold");
  const crude = proxyQuote("CL=F", cl, fx, session, "crude");

  const calls: Record<string, Quote> = {};
  for (const symbol of symbols) {
    if ((CORE as readonly string[]).includes(symbol) || (CUES as readonly string[]).includes(symbol)) continue;
    calls[symbol] = quoteFrom(bySymbol.get(symbol), symbol, session, "nse");
  }

  const cues = {
    spx: quoteFrom(bySymbol.get("^GSPC"), "^GSPC", session, "nse"),
    nasdaq: quoteFrom(bySymbol.get("^IXIC"), "^IXIC", session, "nse"),
    usdinr: quoteFrom(fx, "INR=X", session, "nse"),
  };

  const any = [nifty, vix, gold, crude, cues.spx, cues.nasdaq, cues.usdinr, ...Object.values(calls)].some(
    (quote) => quote.price != null,
  );
  if (!any) throw new Error("market feed unavailable");

  return {
    ok: true,
    fetchedAt: new Date().toISOString(),
    session,
    source: "yahoo",
    quotes: { nifty, vix, gold, crude },
    cues,
    bias: buildBias(sectorPrints, nifty.changePercent, vix.price),
    calls,
  };
}

function uniqueSymbols(extra: string): string[] {
  const extras = extra
    .split(",")
    .map((item) => item.trim().toUpperCase())
    .filter((item) => /^[A-Z0-9.^=-]{1,24}$/.test(item));
  return Array.from(new Set<string>([...CORE, ...extras])).slice(0, 16);
}

async function fetchSector(symbol: string): Promise<Derived | null> {
  for (const host of YAHOO_HOSTS) {
    const daily = await fetchChartRange(host, symbol, "1d", "5d");
    if (daily?.price != null) return daily;
  }
  return null;
}

async function fetchChart(symbol: string): Promise<Derived | null> {
  await sleep(120);
  for (const host of YAHOO_HOSTS) {
    const intraday = await fetchChartRange(host, symbol, "5m", "1d");
    if (intraday?.price != null && intraday.spark.length >= 8) return intraday;
    if (intraday?.price != null) {
      const wider = await fetchChartRange(host, symbol, "15m", "5d");
      if (wider?.price != null) return wider;
      return intraday;
    }
  }
  return fetchAlternate(symbol);
}

async function fetchChartRange(host: string, symbol: string, interval: string, range: string): Promise<Derived | null> {
  const url = `${host}/v8/finance/chart/${encodeURIComponent(symbol)}?interval=${interval}&range=${range}&includePrePost=false`;
  try {
    const response = await fetch(url, {
      headers: { Accept: "application/json", "User-Agent": UA },
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return null;
    const body = (await response.json()) as { chart?: { result?: YahooResult[] } };
    const result = body.chart?.result?.[0];
    if (!result?.meta) return null;
    return derive(result);
  } catch {
    return null;
  }
}

const MONEYCONTROL: Record<string, string> = {
  "^NSEI": "https://priceapi.moneycontrol.com/pricefeed/notapplicable/inidicesindia/in%3BNSX",
  "^INDIAVIX": "https://priceapi.moneycontrol.com/pricefeed/notapplicable/inidicesindia/in%3BIDXN",
};

async function fetchAlternate(symbol: string): Promise<Derived | null> {
  if (symbol === "INR=X") return fetchUsdInr();
  if (symbol === "GC=F") return fetchSpot("https://api.gold-api.com/price/XAU");
  const mc = MONEYCONTROL[symbol] ?? equityMoneycontrol(symbol);
  if (!mc) return null;
  return fetchMoneycontrol(mc);
}

function equityMoneycontrol(symbol: string): string | null {
  if (!symbol.endsWith(".NS")) return null;
  const id = symbol === "RELIANCE.NS" ? "RI" : symbol.slice(0, -3);
  return `https://priceapi.moneycontrol.com/pricefeed/nse/equitycash/${encodeURIComponent(id)}`;
}

async function fetchMoneycontrol(url: string): Promise<Derived | null> {
  try {
    const response = await fetch(url, {
      headers: { Accept: "application/json", "User-Agent": UA },
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return null;
    const body = (await response.json()) as {
      code?: string;
      data?: {
        pricecurrent?: string | number;
        pricechange?: string | number;
        pricepercentchange?: string | number;
        lastupd_epoch?: number;
      } | null;
    };
    if (body.code !== "200" || !body.data) return null;
    const price = num(Number(body.data.pricecurrent));
    if (price == null) return null;
    const change = num(Number(body.data.pricechange));
    const changePercent = num(Number(body.data.pricepercentchange));
    return {
      price,
      change,
      changePercent,
      spark: [],
      asOf: num(body.data.lastupd_epoch),
      currency: "INR",
    };
  } catch {
    return null;
  }
}

async function fetchSpot(url: string): Promise<Derived | null> {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!response.ok) return null;
    const body = (await response.json()) as { price?: number; updatedAt?: string };
    const price = num(body.price);
    if (price == null) return null;
    const asOf = body.updatedAt ? Date.parse(body.updatedAt) / 1000 : null;
    return { price, change: null, changePercent: null, spark: [], asOf: Number.isFinite(asOf) ? asOf : null, currency: "USD" };
  } catch {
    return null;
  }
}

async function fetchUsdInr(): Promise<Derived | null> {
  try {
    const response = await fetch("https://open.er-api.com/v6/latest/USD", { signal: AbortSignal.timeout(8000) });
    if (!response.ok) return null;
    const body = (await response.json()) as { rates?: { INR?: number }; time_last_update_unix?: number };
    const price = num(body.rates?.INR);
    if (price == null) return null;
    return {
      price,
      change: null,
      changePercent: null,
      spark: [],
      asOf: num(body.time_last_update_unix),
      currency: "INR",
    };
  } catch {
    return null;
  }
}

function derive(result: YahooResult): Derived {
  const meta = result.meta ?? {};
  const closes = (result.indicators?.quote?.[0]?.close ?? []).filter(
    (value): value is number => typeof value === "number" && Number.isFinite(value),
  );
  let price = num(meta.regularMarketPrice) ?? num(meta.fulldayPrice);
  if (price == null && closes.length) price = closes[closes.length - 1] ?? null;
  let change = num(meta.fulldayChange);
  if (change == null && price != null) {
    const previous = num(meta.previousClose) ?? num(meta.chartPreviousClose);
    if (previous != null) change = price - previous;
  }
  let changePercent: number | null = null;
  if (price != null && change != null) {
    const base = price - change;
    changePercent = base !== 0 ? (change / base) * 100 : 0;
  }
  return {
    price,
    change,
    changePercent,
    spark: downsample(closes, 36),
    asOf: num(meta.regularMarketTime),
    currency: meta.currency ?? "",
  };
}

function quoteFrom(raw: Derived | undefined, symbol: string, session: MarketPhase, kind: "nse" | "proxy"): Quote {
  if (!raw || raw.price == null) return emptyQuote(symbol);
  return {
    symbol,
    price: raw.price,
    change: raw.change,
    changePercent: raw.changePercent,
    spark: raw.spark,
    asOf: raw.asOf,
    quality: qualityFor(raw.asOf, session, kind),
    currency: raw.currency,
    note: null,
  };
}

function proxyQuote(
  symbol: string,
  usd: Derived | undefined,
  fx: Derived | undefined,
  session: MarketPhase,
  kind: "gold" | "crude",
): Quote {
  const note = kind === "gold" ? GOLD_NOTE : CRUDE_NOTE;
  if (!usd || usd.price == null || !fx || fx.price == null) {
    return emptyQuote(symbol, "unavailable", note);
  }
  const factor = kind === "gold" ? (fx.price * 10) / TROY_OZ_GRAMS : fx.price;
  const price = usd.price * factor;
  let change: number | null = null;
  let changePercent: number | null = null;
  if (usd.change != null) {
    const fxPrev = fx.change == null ? fx.price : fx.price - fx.change;
    const prevFactor = kind === "gold" ? (fxPrev * 10) / TROY_OZ_GRAMS : fxPrev;
    change = price - (usd.price - usd.change) * prevFactor;
    const base = price - change;
    changePercent = base !== 0 ? (change / base) * 100 : 0;
  }
  const sparkFactor = factor;
  return {
    symbol,
    price,
    change,
    changePercent,
    spark: usd.spark.map((point) => point * sparkFactor),
    asOf: usd.asOf,
    quality: qualityFor(usd.asOf, session, "proxy"),
    currency: "INR",
    note,
  };
}

function qualityFor(asOf: number | null, session: MarketPhase, kind: "nse" | "proxy"): QuoteQuality {
  if (kind === "proxy") return "proxy";
  if (asOf == null) return session === "live" ? "delayed" : "last";
  const ageMin = (Date.now() / 1000 - asOf) / 60;
  if (session === "live" && ageMin <= 3) return "live";
  if (session === "live" && ageMin <= 25) return "delayed";
  return "last";
}

function downsample(values: number[], max: number): number[] {
  if (values.length <= max) return values;
  const out: number[] = [];
  const step = (values.length - 1) / (max - 1);
  for (let i = 0; i < max; i += 1) out.push(values[Math.round(i * step)] ?? values[values.length - 1] ?? 0);
  return out;
}

async function mapPool<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out = new Array<R>(items.length);
  let cursor = 0;
  async function worker() {
    while (cursor < items.length) {
      const index = cursor;
      cursor += 1;
      out[index] = await fn(items[index] as T);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => worker()));
  return out;
}

function num(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
