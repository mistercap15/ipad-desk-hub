"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GearIcon } from "@/components/Icons";
import { NightMode } from "@/components/NightMode";
import { SettingsDrawer } from "@/components/SettingsDrawer";
import { StandbyMode } from "@/components/StandbyMode";
import { WallboardMode } from "@/components/WallboardMode";
import {
  applyFeed,
  DESK_KEY,
  loadDesk,
  loadTimer,
  MARKET_CACHE_KEY,
  MODES,
  remainingSeconds,
  restoreSample,
  TIMER_KEY,
  WEATHER_CACHE_KEY,
  yahooSymbolFor,
} from "@/lib/desk";
import { formatDuration } from "@/lib/format";
import type { MarketPayload } from "@/lib/market-types";
import { computePanchang } from "@/lib/panchang";
import { modeForInstant, marketPhase } from "@/lib/time";
import type { DeskState, FeedPayload, Mode, TimerState } from "@/lib/types";
import { FOCUS_SECONDS } from "@/lib/types";
import { weatherVisual, type WeatherPayload } from "@/lib/weather-ui";

type SettingsSection = "focus" | "avoid" | "calls" | "priorities" | "feed" | "general";

export function DeskHub() {
  const [desk, setDesk] = useState<DeskState>(() => initialDesk());
  const [timer, setTimer] = useState<TimerState>(() => loadTimer());
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [market, setMarket] = useState<MarketPayload | null>(null);
  const [weather, setWeather] = useState<WeatherPayload | null>(null);
  const [settings, setSettings] = useState<SettingsSection | null>(null);
  const [feedMessage, setFeedMessage] = useState("Not synced");
  const [chromeOn, setChromeOn] = useState(false);
  const hideChrome = useRef<number | null>(null);
  const swipe = useRef<{ x: number; y: number } | null>(null);

  const now = useMemo(() => new Date(nowMs), [nowMs]);
  const minuteKey = Math.floor(nowMs / 60000);
  const panchang = useMemo(() => computePanchang(new Date(minuteKey * 60000)), [minuteKey]);
  const activeMode: Mode = desk.autoMode ? modeForInstant(now) : desk.pinnedMode;
  const remaining = remainingSeconds(timer, nowMs);
  const timerLabel = formatDuration(remaining);
  const timerProgress = timer.durationSec > 0 ? remaining / timer.durationSec : 0;

  useEffect(() => {
    localStorage.setItem(DESK_KEY, JSON.stringify(desk));
  }, [desk]);

  useEffect(() => {
    localStorage.setItem(TIMER_KEY, JSON.stringify(timer));
  }, [timer]);

  useEffect(() => {
    const id = window.setInterval(() => {
      const tick = Date.now();
      setNowMs(tick);
      setTimer((current) => {
        if (!current.running || remainingSeconds(current, tick) > 0) return current;
        return { ...current, running: false, remainingSec: 0, updatedAt: tick };
      });
    }, 250);
    return () => window.clearInterval(id);
  }, []);

  const symbolKey = desk.openCalls.map((call) => yahooSymbolFor(call)).filter(Boolean).sort().join(",");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const response = await fetch(`/api/market?symbols=${encodeURIComponent(symbolKey)}`, { cache: "no-store" });
        const payload = (await response.json()) as MarketPayload;
        if (cancelled) return;
        if (payload.ok) {
          localStorage.setItem(MARKET_CACHE_KEY, JSON.stringify(payload));
          setMarket(payload);
          return;
        }
        const cached = readMarketCache();
        setMarket(cached ?? payload);
      } catch {
        if (!cancelled) setMarket((current) => current ?? readMarketCache());
      }
    }
    void load();
    const id = window.setInterval(() => void load(), 60_000);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [symbolKey]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const response = await fetch("/api/weather", { cache: "no-store" });
        const payload = (await response.json()) as WeatherPayload;
        if (cancelled) return;
        if (payload.ok) {
          localStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify(payload));
          setWeather(payload);
          return;
        }
        setWeather((current) => current ?? readWeatherCache() ?? payload);
      } catch {
        if (!cancelled) setWeather((current) => current ?? readWeatherCache());
      }
    }
    void load();
    const id = window.setInterval(() => void load(), 15 * 60 * 1000);
    const onVis = () => {
      if (document.visibilityState === "visible") void load();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      cancelled = true;
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  useEffect(() => {
    if (!desk.wakeLock || !("wakeLock" in navigator)) return;
    let released = false;
    let sentinel: { release: () => Promise<void> } | null = null;
    const acquire = async () => {
      try {
        const lock = await navigator.wakeLock.request("screen");
        if (released) {
          await lock.release();
          return;
        }
        sentinel = lock;
      } catch {
        // Wake Lock is optional and unavailable in some browsers.
      }
    };
    void acquire();
    const onVis = () => {
      if (document.visibilityState === "visible") void acquire();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      released = true;
      document.removeEventListener("visibilitychange", onVis);
      void sentinel?.release();
    };
  }, [desk.wakeLock]);

  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);

  const syncFeed = useCallback(async (url: string) => {
    if (!url.startsWith("https://")) {
      setFeedMessage("Add an https URL");
      return;
    }
    setFeedMessage("Syncing…");
    try {
      const response = await fetch(`/api/feed?url=${encodeURIComponent(url)}`, { cache: "no-store" });
      const payload = (await response.json()) as { ok: boolean; feed?: FeedPayload; error?: string };
      if (!payload.ok || !payload.feed) {
        setFeedMessage(payload.error || "Could not read the feed");
        return;
      }
      setDesk((current) => applyFeed(current, payload.feed as FeedPayload));
      const clock = new Date();
      setFeedMessage(`Synced ${clock.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" })}`);
    } catch {
      setFeedMessage("Could not reach the feed");
    }
  }, []);

  useEffect(() => {
    if (!desk.feedUrl.startsWith("https://") || settings) return;
    const kick = window.setTimeout(() => void syncFeed(desk.feedUrl), 0);
    const id = window.setInterval(() => void syncFeed(desk.feedUrl), 5 * 60 * 1000);
    return () => {
      window.clearTimeout(kick);
      window.clearInterval(id);
    };
  }, [desk.feedUrl, settings, syncFeed]);

  const reveal = useCallback((ms = 3400) => {
    setChromeOn(true);
    if (hideChrome.current) window.clearTimeout(hideChrome.current);
    hideChrome.current = window.setTimeout(() => setChromeOn(false), ms);
  }, []);

  const pinMode = useCallback((mode: Mode) => {
    setDesk((current) => ({ ...current, autoMode: false, pinnedMode: mode }));
    reveal();
  }, [reveal]);

  const stepMode = useCallback(
    (direction: 1 | -1) => {
      const index = MODES.indexOf(activeMode);
      const next = MODES[(index + direction + MODES.length) % MODES.length] ?? "standby";
      pinMode(next);
    },
    [activeMode, pinMode],
  );

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing = target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable);
      if (event.key === "Escape") {
        setSettings(null);
        return;
      }
      if (typing || settings) return;
      if (event.key === "ArrowRight") {
        event.preventDefault();
        stepMode(1);
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        stepMode(-1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [settings, stepMode]);

  const toggleTimer = () => {
    setTimer((current) => {
      const left = remainingSeconds(current);
      if (current.running) return { ...current, running: false, remainingSec: left, updatedAt: Date.now() };
      const startFrom = left <= 0 ? current.durationSec || FOCUS_SECONDS : left;
      return { ...current, running: true, remainingSec: startFrom, updatedAt: Date.now() };
    });
  };

  const resetTimer = () => {
    setTimer((current) => ({
      ...current,
      running: false,
      remainingSec: current.durationSec || FOCUS_SECONDS,
      updatedAt: Date.now(),
    }));
  };

  const visual = weatherVisual(weather?.code ?? null);
  const quotes = market?.quotes;
  const phase = marketPhase(now);
  const feedOffline = market != null && !market.ok && !market.stale;
  const tickerStatus = !market ? "…" : feedOffline ? "OFFLINE" : market.stale ? "STALE" : quotes?.nifty.quality === "live" ? "LIVE" : quotes?.nifty.quality === "delayed" ? "DELAYED" : "LAST";
  const dim = activeMode === "night" && desk.nightDim < 0.999 ? desk.nightDim : 1;

  return (
    <div className="fixed inset-0 overflow-hidden bg-black text-white">
      <div className="grid h-full w-full place-items-center">
        <div
          className={`stage ${activeMode === "wallboard" ? "bg-[#0b0e13]" : "bg-black"}`}
          data-mode={activeMode}
          onPointerDown={(event) => {
            const target = event.target as HTMLElement;
            if (target.closest("button, a, input, textarea, label")) return;
            swipe.current = { x: event.clientX, y: event.clientY };
          }}
          onPointerUp={(event) => {
            const start = swipe.current;
            swipe.current = null;
            if (!start) return;
            const dx = event.clientX - start.x;
            const dy = event.clientY - start.y;
            if (Math.abs(dx) < 64 || Math.abs(dx) < Math.abs(dy) * 1.35) return;
            stepMode(dx < 0 ? 1 : -1);
          }}
          onPointerMove={(event) => {
            if (event.clientY > window.innerHeight - 72) reveal(2200);
          }}
        >
          <div className="mode-fade h-full" key={activeMode} style={dim === 1 ? undefined : { filter: `brightness(${dim})` }}>
            {activeMode === "standby" && (
              <StandbyMode
                now={now}
                tempC={weather?.tempC ?? null}
                weatherIcon={visual.icon}
                weatherLabel={visual.label}
                panchangLabel={panchang.label}
                panchangTitle={panchang.endsAt ? `${panchang.tithi} ends ${panchang.endsAt}` : panchang.label}
                nifty={quotes?.nifty ?? null}
                gold={quotes?.gold ?? null}
                tickerStatus={tickerStatus}
                focusSector={desk.focusSector}
                trapRisk={desk.trapRisk}
                timerLabel={timerLabel}
                timerProgress={timerProgress}
                timerRunning={timer.running}
                onToggleTimer={toggleTimer}
                onResetTimer={resetTimer}
              />
            )}
            {activeMode === "wallboard" && (
              <WallboardMode
                now={now}
                nifty={quotes?.nifty ?? null}
                vix={quotes?.vix ?? null}
                gold={quotes?.gold ?? null}
                crude={quotes?.crude ?? null}
                calls={desk.openCalls}
                callQuotes={market?.calls ?? {}}
                focusSector={desk.focusSector}
                focusRationale={desk.focusRationale}
                avoidSector={desk.avoidSector}
                avoidRationale={desk.avoidRationale}
                trapAlert={desk.trapAlert}
                trapRisk={desk.trapRisk}
                feedOffline={feedOffline}
                delayed={phase === "live" && quotes?.nifty.quality === "delayed"}
                onOpenSettings={(section) => setSettings(section)}
              />
            )}
            {activeMode === "night" && (
              <NightMode
                now={now}
                tempC={weather?.tempC ?? null}
                weatherIcon={visual.icon}
                weatherLabel={visual.label}
                timerLabel={timerLabel}
                timerProgress={timerProgress}
                timerRunning={timer.running}
                onToggleTimer={toggleTimer}
                onResetTimer={resetTimer}
                priorities={desk.priorities}
                onTogglePriority={(id) =>
                  setDesk((current) => ({
                    ...current,
                    priorities: current.priorities.map((item) => (item.id === id ? { ...item, done: !item.done } : item)),
                  }))
                }
                onEditPriority={(id, text) =>
                  setDesk((current) => ({
                    ...current,
                    priorities: current.priorities.map((item) => (item.id === id ? { ...item, text: text.slice(0, 60) } : item)),
                  }))
                }
                preMarketLabel={desk.preMarketLabel}
                preMarketTime={desk.preMarketTime}
              />
            )}
          </div>

          <button
            type="button"
            aria-label="Open desk settings"
            onClick={() => setSettings("general")}
            className="absolute top-2.5 right-2.5 z-30 grid h-8 w-8 place-items-center rounded-full text-white/30 hover:bg-white/10 hover:text-white"
          >
            <GearIcon />
          </button>

          {!chromeOn && (
            <button
              type="button"
              aria-label="Show mode switcher"
              onClick={() => reveal(5200)}
              className="absolute bottom-[1.1cqh] left-1/2 z-30 h-1 w-8 -translate-x-1/2 rounded-full bg-white/25"
            />
          )}
          <div
            className={`absolute bottom-[1.15cqh] left-1/2 z-30 flex -translate-x-1/2 items-center gap-1 rounded-full border border-white/10 bg-black/75 px-1.5 py-1.5 shadow-2xl backdrop-blur-md transition-opacity ${
              chromeOn ? "opacity-100" : "pointer-events-none opacity-0"
            }`}
          >
            {MODES.map((mode) => (
              <button
                key={mode}
                type="button"
                aria-pressed={activeMode === mode}
                onClick={() => pinMode(mode)}
                className={`rounded-full px-3 py-1.5 text-sm font-medium ${
                  activeMode === mode ? "bg-white text-black" : "text-white/70"
                }`}
              >
                {mode === "standby" ? "Desk" : mode === "wallboard" ? "Live" : "Night"}
              </button>
            ))}
            <span className="mx-1 h-4 w-px bg-white/15" />
            <button
              type="button"
              aria-pressed={desk.autoMode}
              onClick={() => setDesk((current) => ({ ...current, autoMode: true }))}
              className={`rounded-full px-3 py-1.5 text-sm font-semibold ${desk.autoMode ? "text-[#30d158]" : "text-white/50"}`}
            >
              Auto
            </button>
          </div>
        </div>
      </div>
      <p className="sr-only" aria-live="polite">
        {activeMode === "standby" ? "Desk mode" : activeMode === "wallboard" ? "Live market" : "Night focus"}
      </p>
      <SettingsDrawer
        open={settings != null}
        section={settings}
        desk={desk}
        feedMessage={feedMessage}
        onClose={() => setSettings(null)}
        onChange={(patch) => setDesk((current) => ({ ...current, ...patch }))}
        onRestore={() => setDesk((current) => restoreSample(current))}
        onSync={() => void syncFeed(desk.feedUrl)}
      />
    </div>
  );
}

function initialDesk(): DeskState {
  const stored = loadDesk();
  const requested = new URLSearchParams(window.location.search).get("mode");
  if (requested === "standby" || requested === "wallboard" || requested === "night") {
    return { ...stored, autoMode: false, pinnedMode: requested };
  }
  return stored;
}

function readMarketCache(): MarketPayload | null {
  try {
    const raw = localStorage.getItem(MARKET_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as MarketPayload;
    if (!parsed?.quotes?.nifty) return null;
    return { ...parsed, stale: true, ok: true };
  } catch {
    return null;
  }
}

function readWeatherCache(): WeatherPayload | null {
  try {
    const raw = localStorage.getItem(WEATHER_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as WeatherPayload;
    if (typeof parsed?.tempC !== "number") return null;
    return parsed;
  } catch {
    return null;
  }
}
