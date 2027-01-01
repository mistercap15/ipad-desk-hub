import type { MarketBias } from "@/lib/sectors";

export type QuoteQuality = "live" | "delayed" | "last" | "proxy" | "unavailable";

export type Quote = {
  symbol: string;
  price: number | null;
  change: number | null;
  changePercent: number | null;
  spark: number[];
  asOf: number | null;
  quality: QuoteQuality;
  currency: string;
  note: string | null;
};

export type MarketPayload = {
  ok: boolean;
  fetchedAt: string;
  session: "live" | "pre" | "closed";
  source: "yahoo" | "fallback";
  stale?: boolean;
  quotes: {
    nifty: Quote;
    vix: Quote;
    gold: Quote;
    crude: Quote;
  };
  cues?: {
    spx: Quote;
    nasdaq: Quote;
    usdinr: Quote;
  };
  bias?: MarketBias;
  calls: Record<string, Quote>;
};

export function emptyQuote(symbol: string, quality: QuoteQuality = "unavailable", note: string | null = null): Quote {
  return {
    symbol,
    price: null,
    change: null,
    changePercent: null,
    spark: [],
    asOf: null,
    quality,
    currency: "",
    note,
  };
}
