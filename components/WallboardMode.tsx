"use client";

import {
  AlertIcon,
  ArrowIcon,
  BoltIcon,
  ChartIcon,
  CheckCircle,
  ClockIcon,
  DotsIcon,
} from "@/components/Icons";
import { Sparkline } from "@/components/Sparkline";
import { formatInr, formatLevels, formatMove, formatPct, formatPctAbs, rangePercent, signOf } from "@/lib/format";
import type { Quote } from "@/lib/market-types";
import type { OpenCall } from "@/lib/types";
import { clockParts, marketPhase, phaseLabel } from "@/lib/time";
import { yahooSymbolFor } from "@/lib/desk";
import type { TrapRisk } from "@/lib/types";

const DIGITS = { nifty: 2, vix: 2, gold: 0, crude: 0 } as const;

export function WallboardMode({
  now,
  nifty,
  vix,
  gold,
  crude,
  calls,
  callQuotes,
  focusSector,
  focusRationale,
  avoidSector,
  avoidRationale,
  trapAlert,
  trapRisk,
  feedOffline,
  delayed,
  onOpenSettings,
}: {
  now: Date;
  nifty: Quote | null;
  vix: Quote | null;
  gold: Quote | null;
  crude: Quote | null;
  calls: OpenCall[];
  callQuotes: Record<string, Quote>;
  focusSector: string;
  focusRationale: string;
  avoidSector: string;
  avoidRationale: string;
  trapAlert: boolean;
  trapRisk: TrapRisk;
  feedOffline: boolean;
  delayed: boolean;
  onOpenSettings: (section: "focus" | "avoid" | "calls") => void;
}) {
  const clock = clockParts(now);
  const phase = marketPhase(now);
  const alertOn = trapAlert || trapRisk === "HIGH";
  const phaseText = feedOffline ? "FEED OFFLINE" : phaseLabel(phase);
  const phaseTone = feedOffline ? "bad" : phase;
  return (
    <section className="mode-wall flex h-full min-h-0 flex-col gap-[1.15cqh] bg-[#0b0e13]">
      <header className="flex min-w-0 shrink-0 items-center gap-[1cqw] pr-12">
        <ChartIcon className="h-[2.5cqh] w-[2.5cqh] shrink-0 text-[#30d158]" />
        <h1 className="truncate text-[min(2.55cqh,2cqw)] font-semibold tracking-[0.06em] text-white">
          DALAL STREET DESK
        </h1>
        <span className="h-[1.8cqh] w-px shrink-0 bg-white/15" />
        <div
          className={`flex shrink-0 items-center gap-[0.45cqw] text-[min(1.55cqh,1.3cqw)] font-semibold tracking-[0.12em] ${
            phaseTone === "live"
              ? "text-[#30d158]"
              : phaseTone === "pre"
                ? "text-[#f6a31e]"
                : phaseTone === "bad"
                  ? "text-[#f6a31e]"
                  : "text-white/45"
          }`}
        >
          <span
            className={`h-[0.7cqh] w-[0.7cqh] rounded-full ${
              phaseTone === "live" ? "animate-pulse bg-[#30d158]" : phaseTone === "closed" ? "bg-white/35" : "bg-[#f6a31e]"
            }`}
          />
          {phaseText}
          {delayed && phase === "live" && !feedOffline && (
            <span className="text-[0.85em] font-medium tracking-normal text-white/40">DELAYED</span>
          )}
        </div>
        <p className="ml-auto flex items-center gap-[0.4cqw] text-[min(2cqh,1.55cqw)] font-medium tabular-nums text-white/90">
          <ClockIcon className="text-white/70" />
          <span data-clock>
            {clock.hh}:{clock.mm}:{clock.ss}
          </span>
          <span className="text-white/45">IST</span>
        </p>
      </header>

      <div className="grid min-h-0 flex-1 grid-rows-[minmax(0,0.9fr)_minmax(0,1.1fr)] gap-[1.1cqh]">
      <div className="grid min-h-0 grid-cols-4 gap-[1.05cqw]">
        <MetricCard kicker="NIFTY 50" quote={nifty} digits={DIGITS.nifty} />
        <MetricCard kicker="INDIA VIX" quote={vix} digits={DIGITS.vix} />
        <MetricCard kicker="MCX GOLD" quote={gold} digits={DIGITS.gold} proxy />
        <MetricCard kicker="MCX CRUDE" quote={crude} digits={DIGITS.crude} proxy />
      </div>

      <div className="grid min-h-0 grid-cols-[0.92fr_0.92fr_1.55fr] gap-[1.05cqw]">
        <article className="flex h-full min-h-0 flex-col rounded-[22px] border border-[#30d158]/30 bg-[radial-gradient(120%_90%_at_0%_0%,rgba(48,209,88,0.16),transparent_58%),linear-gradient(180deg,#132018,#101614)] p-[1.3cqh_1.2cqw]">
          <header className="flex items-start justify-between">
            <p className="text-[min(1.4cqh,1.2cqw)] font-semibold tracking-[0.16em] text-[#30d158]">FOCUS SECTOR</p>
            <span className="grid h-[3.4cqh] w-[3.4cqh] place-items-center rounded-full border border-[#30d158]/40 text-[#30d158]">
              <ChartIcon className="h-[1.8cqh] w-[1.8cqh]" />
            </span>
          </header>
          <h2 className="mt-[0.4cqh] line-clamp-2 text-[min(4.3cqh,3.2cqw)] font-semibold leading-[1.05] text-[#3dde73]">
            {focusSector}
          </h2>
          <div className="mt-[0.8cqh] h-[3px] w-[42%] rounded-full bg-[#30d158]" />
          <p className="mt-[1.1cqh] line-clamp-4 text-[min(1.7cqh,1.35cqw)] leading-snug text-white/70">{focusRationale}</p>
          <button
            type="button"
            onClick={() => onOpenSettings("focus")}
            className="mt-auto inline-flex items-center gap-2 pt-[1cqh] text-left text-[min(1.65cqh,1.35cqw)] font-medium text-[#30d158]"
          >
            <CheckCircle className="h-[1.2em] w-[1.2em]" />
            Why focus?
          </button>
        </article>

        <article className="flex h-full min-h-0 flex-col rounded-[22px] border border-[#ff5b54]/30 bg-[radial-gradient(120%_90%_at_0%_0%,rgba(255,91,84,0.16),transparent_58%),linear-gradient(180deg,#241416,#140e10)] p-[1.3cqh_1.2cqw]">
          <header className="flex items-start justify-between">
            <p className="text-[min(1.4cqh,1.2cqw)] font-semibold tracking-[0.16em] text-[#ff6b64]">AVOID SECTOR</p>
            <span className="grid h-[3.4cqh] w-[3.4cqh] place-items-center rounded-full border border-[#ff5b54]/35 text-[#ff6b64]">
              <AlertIcon className="h-[1.8cqh] w-[1.8cqh]" />
            </span>
          </header>
          <h2 className="mt-[0.4cqh] line-clamp-2 text-[min(4.3cqh,3.2cqw)] font-semibold leading-[1.05] text-[#ff5d56]">
            {avoidSector}
          </h2>
          <div className="mt-[0.8cqh] h-[3px] w-[42%] rounded-full bg-[#ff5b54]" />
          <p className="mt-[1.1cqh] line-clamp-4 text-[min(1.7cqh,1.35cqw)] leading-snug text-white/70">{avoidRationale}</p>
          <button
            type="button"
            onClick={() => onOpenSettings("avoid")}
            className="mt-auto inline-flex items-center gap-2 pt-[1cqh] text-left text-[min(1.65cqh,1.35cqw)] font-medium text-[#ff6b64]"
          >
            <BangCircleFix />
            Why avoid?
          </button>
        </article>

        <article className="flex h-full min-h-0 flex-col rounded-[22px] border border-white/10 bg-[#14181c] p-[1.2cqh_1.15cqw]">
          <header className="mb-[1cqh] flex items-center justify-between">
            <h2 className="text-[min(2.15cqh,1.7cqw)] font-semibold text-white">Open Calls</h2>
            {alertOn ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#f6a31e] px-[0.8cqw] py-[0.35cqh] text-[min(1.25cqh,1.1cqw)] font-bold tracking-[0.12em] text-[#1c1408]">
                <BoltIcon className="h-[1.05em] w-[1.05em]" />
                TRAP ALERT
              </span>
            ) : (
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-[0.8cqw] py-[0.35cqh] text-[min(1.25cqh,1.1cqw)] font-bold tracking-[0.12em] ${
                  trapRisk === "MODERATE"
                    ? "border-[#f6a31e]/50 text-[#f6a31e]"
                    : "border-[#30d158]/40 text-[#30d158]"
                }`}
              >
                {trapRisk === "MODERATE" ? "MODERATE" : "LOW RISK"}
              </span>
            )}
          </header>
          {calls.length === 0 ? (
            <div className="grid flex-1 place-items-center text-[1.6cqh] text-white/40">No open calls on the desk.</div>
          ) : (
            <div className={`grid min-h-0 flex-1 gap-[1cqh] ${calls.length === 2 ? "grid-rows-2" : "content-start overflow-y-auto"}`}>
              {calls.map((call) => (
                <CallRow
                  key={call.id}
                  call={call}
                  quote={callQuotes[yahooSymbolFor(call)] ?? null}
                  onEdit={() => onOpenSettings("calls")}
                />
              ))}
            </div>
          )}
        </article>
      </div>
      </div>
    </section>
  );
}

function BangCircleFix() {
  return (
    <span className="grid h-[1.2em] w-[1.2em] place-items-center rounded-full border border-current text-[0.75em] font-bold leading-none">
      !
    </span>
  );
}

function MetricCard({
  kicker,
  quote,
  digits,
  proxy = false,
}: {
  kicker: string;
  quote: Quote | null;
  digits: number;
  proxy?: boolean;
}) {
  const change = quote?.change ?? null;
  const pct = quote?.changePercent ?? null;
  const tone = signOf(change ?? pct);
  const color = tone === "down" ? "text-[#ff5b54]" : tone === "up" ? "text-[#30d158]" : "text-white/55";
  const badge =
    tone === "down" ? "bg-[#ff5b54]/15 text-[#ff5b54]" : tone === "up" ? "bg-[#30d158]/15 text-[#30d158]" : "bg-white/10 text-white/50";
  return (
    <article className="flex h-full min-h-0 min-w-0 flex-col justify-between rounded-[20px] border border-white/10 bg-[#151a20] px-[1.1cqw] py-[1.2cqh] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
      <header className="flex items-center justify-between gap-2">
        <p className="text-[min(1.35cqh,1.15cqw)] font-semibold tracking-[0.13em] text-white/50">{kicker}</p>
        {proxy && (
          <span title={quote?.note ?? "INR proxy"} className="text-[min(1.05cqh,0.95cqw)] font-semibold tracking-[0.14em] text-white/35">
            INR PROXY
          </span>
        )}
      </header>
      <div className="mt-[0.8cqh] flex min-w-0 items-center justify-between gap-2">
        <p className="min-w-0 truncate text-[min(4.15cqh,2.55cqw)] font-semibold leading-none tracking-[-0.03em] text-white tabular-nums">
          {formatInr(quote?.price ?? null, digits)}
        </p>
        <Sparkline values={quote?.spark ?? []} up={tone !== "down"} className="h-[5.2cqh] w-[6.4cqw] shrink-0" />
      </div>
      <footer className="mt-[1cqh] flex items-center justify-between gap-2">
        <p className={`min-w-0 truncate text-[min(1.5cqh,1.2cqw)] font-medium tabular-nums ${color}`}>
          {quote?.price == null ? "Unavailable" : `${formatMove(change, digits)} (${formatPct(pct)})`}
        </p>
        {quote?.price != null && tone !== "flat" && (
          <span className={`inline-flex shrink-0 items-center gap-0.5 rounded-md px-[0.45cqw] py-[0.25cqh] text-[min(1.35cqh,1.1cqw)] font-semibold tabular-nums ${badge}`}>
            <ArrowIcon up={tone === "up"} className="h-[0.85em] w-[0.85em]" />
            {formatPctAbs(pct)}
          </span>
        )}
      </footer>
    </article>
  );
}

function CallRow({ call, quote, onEdit }: { call: OpenCall; quote: Quote | null; onEdit: () => void }) {
  const pct = quote?.changePercent ?? null;
  const tone = signOf(pct);
  const color = tone === "down" ? "text-[#ff5b54]" : tone === "up" ? "text-[#30d158]" : "text-white/45";
  const positioned = rangePercent(quote?.price ?? null, call.stopLoss, call.target);
  const title = quote?.price != null ? `Last ${formatInr(quote.price, 2)}` : "Quote unavailable";
  return (
    <div className="flex min-h-0 flex-col justify-center rounded-2xl border border-white/[0.06] bg-black/25 px-[1cqw] py-[0.9cqh]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-[min(1.9cqh,1.5cqw)] font-semibold tracking-wide text-white">{call.symbol}</p>
          <p className="truncate text-[min(1.35cqh,1.15cqw)] text-white/45">{call.sector || "—"}</p>
        </div>
        <div className="flex items-center gap-2">
          <span title={title} className={`text-[min(1.7cqh,1.4cqw)] font-semibold tabular-nums ${color}`}>
            {pct == null ? "—" : formatPct(pct)}
          </span>
          <button type="button" aria-label={`Edit ${call.symbol}`} onClick={onEdit} className="text-white/40 hover:text-white">
            <DotsIcon />
          </button>
        </div>
      </div>
      <div className="mt-[0.8cqh] grid grid-cols-3 gap-2">
        <Level label="ENTRY" value={formatLevels(call.entry)} />
        <Level label="STOP LOSS" value={formatLevels(call.stopLoss)} valueClass="text-[#ff5b54]" />
        <Level label="TARGET" value={formatLevels(call.target)} valueClass="text-[#30d158]" />
      </div>
      <div className="mt-[0.85cqh] flex items-center gap-2">
        <div className="h-[7px] flex-1 overflow-hidden rounded-full bg-white/10">
          <div className="h-full rounded-full bg-[#30d158]" style={{ width: `${positioned ?? 0}%` }} />
        </div>
        <span className="w-[3.2cqw] text-right text-[min(1.4cqh,1.15cqw)] tabular-nums text-white/60">
          {positioned == null ? "—" : `${Math.round(positioned)}%`}
        </span>
      </div>
    </div>
  );
}

function Level({ label, value, valueClass = "text-white" }: { label: string; value: string; valueClass?: string }) {
  return (
    <div className="min-w-0">
      <p className="text-[min(1.15cqh,1cqw)] font-medium tracking-[0.12em] text-white/40">{label}</p>
      <p className={`truncate text-[min(1.7cqh,1.35cqw)] font-semibold tabular-nums ${valueClass}`}>{value}</p>
    </div>
  );
}
