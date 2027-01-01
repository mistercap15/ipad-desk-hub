import { formatPct } from "@/lib/format";
import type { Quote } from "@/lib/market-types";
import type { TrapRisk } from "@/lib/types";

export type SectorPrint = {
  symbol: string;
  name: string;
  price: number | null;
  change: number | null;
  changePercent: number | null;
  spark: number[];
};

export type SectorCall = {
  name: string;
  changePercent: number;
  versusNifty: number;
  rationale: string;
};

export type MarketBias = {
  focus: SectorCall | null;
  avoid: SectorCall | null;
  trapRisk: TrapRisk;
  sectors: SectorPrint[];
};

export const NSE_SECTORS = [
  { symbol: "^CNXPHARMA", name: "Pharma" },
  { symbol: "^CNXIT", name: "IT" },
  { symbol: "^CNXAUTO", name: "Auto" },
  { symbol: "^CNXFMCG", name: "FMCG" },
  { symbol: "^CNXMETAL", name: "Metal" },
  { symbol: "^CNXREALTY", name: "Realty" },
  { symbol: "^CNXENERGY", name: "Energy" },
  { symbol: "^CNXPSUBANK", name: "PSU Banks" },
  { symbol: "^NSEBANK", name: "Bank Nifty" },
] as const;

/** Strongest sector vs Nifty, weakest sector vs Nifty, and a VIX-plus-move trap reading. */
export function buildBias(sectors: SectorPrint[], niftyPct: number | null, vixLevel: number | null): MarketBias {
  const ranked = sectors
    .filter((sector): sector is SectorPrint & { changePercent: number } => typeof sector.changePercent === "number")
    .map((sector) => ({
      ...sector,
      versusNifty: sector.changePercent - (niftyPct ?? 0),
    }))
    .sort((a, b) => b.versusNifty - a.versusNifty);

  const focus = ranked[0] ? toCall(ranked[0], niftyPct) : null;
  const weakest = ranked.length > 1 ? ranked[ranked.length - 1] : null;
  const avoid = weakest && weakest.name !== focus?.name ? toCall(weakest, niftyPct) : null;

  return {
    focus,
    avoid,
    trapRisk: trapFromTape(vixLevel, niftyPct),
    sectors,
  };
}

export function trapFromTape(vixLevel: number | null, niftyPct: number | null): TrapRisk {
  const vix = vixLevel ?? 0;
  const move = Math.abs(niftyPct ?? 0);
  if (vix >= 20 || move >= 1.5 || (vix >= 16 && move >= 0.8)) return "HIGH";
  if (vix >= 14 || move >= 0.6) return "MODERATE";
  return "LOW";
}

/** Largest absolute session moves versus Nifty. Values are real prints, never filled in. */
export function relativeStrength(
  sectors: SectorPrint[],
  niftyPercent: number | null,
  limit = 4,
): Array<{ name: string; value: number }> {
  const base = niftyPercent ?? 0;
  return sectors
    .filter((sector): sector is SectorPrint & { changePercent: number } => typeof sector.changePercent === "number")
    .map((sector) => ({ name: sector.name, value: sector.changePercent - base }))
    .sort((a, b) => Math.abs(b.value) - Math.abs(a.value))
    .slice(0, limit);
}

/** Real sector print as a desk quote. Missing fields stay null — nothing is invented. */
export function sectorQuote(sectors: SectorPrint[], name: string): Quote | null {
  const found = sectors.find((sector) => sector.name === name);
  if (!found) return null;
  if (found.price == null && found.changePercent == null && found.spark.length === 0) return null;
  return {
    symbol: found.symbol,
    price: found.price,
    change: found.change,
    changePercent: found.changePercent,
    spark: found.spark,
    asOf: null,
    quality: found.price == null ? "unavailable" : "last",
    currency: "INR",
    note: null,
  };
}

function toCall(
  sector: { name: string; changePercent: number; versusNifty: number },
  niftyPct: number | null,
): SectorCall {
  const versus = niftyPct == null ? 0 : sector.versusNifty;
  const rationale =
    niftyPct == null ? formatPct(sector.changePercent) : `${formatPct(sector.changePercent)} · ${formatPct(versus)} vs Nifty`;
  return {
    name: sector.name,
    changePercent: sector.changePercent,
    versusNifty: versus,
    rationale,
  };
}
