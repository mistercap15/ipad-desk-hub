import { formatPct } from "@/lib/format";
import type { TrapRisk } from "@/lib/types";

export type SectorPrint = {
  symbol: string;
  name: string;
  changePercent: number | null;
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
