"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CompressIcon, ExpandIcon, GearIcon } from "@/components/Icons";
import { NightMode } from "@/components/NightMode";
import { SettingsDrawer } from "@/components/SettingsDrawer";
import { StandbyMode } from "@/components/StandbyMode";
import { WallboardMode } from "@/components/WallboardMode";
import { NightStars } from "@/components/motion/WeatherPanel";
import type { Cue } from "@/components/motion/SessionPanel";
import {
  applyFeed,
  DESK_KEY,
  loadDesk,
  MARKET_CACHE_KEY,
  MODES,
  restoreSample,
  WEATHER_CACHE_KEY,
  yahooSymbolFor,
} from "@/lib/desk";
import { sectorQuote } from "@/lib/sectors";
import type { MarketPayload } from "@/lib/market-types";
import { computePanchang } from "@/lib/panchang";
import {
  FEED_POLL_MS,
  WEATHER_POLL_MS,
  indianMarketsPollingOpen,
  msUntilMarketPoll,
  msUntilNextMinute,
  msUntilNextSecond,
  secondsVisible,
} from "@/lib/power";
import { modeForInstant, marketPhase } from "@/lib/time";
import type { DeskState, FeedPayload, Mode } from "@/lib/types";
import { PUNE } from "@/lib/types";
import { fullscreenSupported, isFullscreen, toggleFullscreen } from "@/lib/fullscreen";
import { weatherVisual, type WeatherPayload, type WeatherSource } from "@/lib/weather-ui";

type SettingsSection = "focus" | "avoid" | "calls" | "feed" | "general";

export function DeskHub() {
  const [desk, setDesk] = useState<DeskState>(() => initialDesk());
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [market, setMarket] = useState<MarketPayload | null>(null);
  const [weather, setWeather] = useState<WeatherPayload | null>(() => readWeatherCache());
  const [settings, setSettings] = useState<SettingsSection | null>(null);
  const [feedMessage, setFeedMessage] = useState("Not synced");
  const [chromeOn, setChromeOn] = useState(false);
  const [fsSupported, setFsSupported] = useState(false);
  const [fsActive, setFsActive] = useState(false);
  const hideChrome = useRef<number | null>(null);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const marketReload = useRef<(() => void) | null>(null);
  const weatherFetchedAt = useRef(0);

  const now = useMemo(() => new Date(nowMs), [nowMs]);
  const minuteKey = Math.floor(nowMs / 60000);
  const showSeconds = secondsVisible(desk.batterySaver, desk.showSeconds);
  const manualLocked = desk.locationMode === "manual" && desk.locationName.length > 0;
  const place = useMemo(() => {
    if (manualLocked) {
      return { latitude: desk.locationLat, longitude: desk.locationLon, elevationM: desk.locationElev };
    }
    if (weather && weather.source !== "default") {
      return { latitude: weather.latitude, longitude: weather.longitude, elevationM: 0 };
    }
    return { latitude: PUNE.latitude, longitude: PUNE.longitude, elevationM: PUNE.elevationM };
  }, [manualLocked, desk.locationLat, desk.locationLon, desk.locationElev, weather]);
  const panchang = useMemo(() => computePanchang(new Date(minuteKey * 60000), place), [minuteKey, place]);
  const activeMode: Mode = desk.autoMode ? modeForInstant(now) : desk.pinnedMode;

  useEffect(() => {
    localStorage.setItem(DESK_KEY, JSON.stringify(desk));
  }, [desk]);

  useEffect(() => {
    const detect = window.setTimeout(() => {
      setFsSupported(fullscreenSupported());
      setFsActive(isFullscreen());
    }, 0);
    const sync = () => setFsActive(isFullscreen());
    document.addEventListener("fullscreenchange", sync);
    document.addEventListener("webkitfullscreenchange", sync);
    return () => {
      window.clearTimeout(detect);
      document.removeEventListener("fullscreenchange", sync);
      document.removeEventListener("webkitfullscreenchange", sync);
    };
  }, []);

  const onToggleFullscreen = useCallback(() => {
    void toggleFullscreen().catch(() => {
      setFsActive(isFullscreen());
    });
  }, []);

  useEffect(() => {
    let timer = 0;
    const delay = () => (showSeconds ? msUntilNextSecond() : msUntilNextMinute());
    const tick = () => {
      setNowMs(Date.now());
      timer = window.setTimeout(tick, delay());
    };
    const arm = () => {
      window.clearTimeout(timer);
      document.documentElement.classList.toggle("page-hidden", document.hidden);
      if (document.hidden) return;
      setNowMs(Date.now());
      timer = window.setTimeout(tick, delay());
    };
    arm();
    document.addEventListener("visibilitychange", arm);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", arm);
      document.documentElement.classList.remove("page-hidden");
    };
  }, [showSeconds]);

  const symbolKey = desk.openCalls.map((call) => yahooSymbolFor(call)).filter(Boolean).sort().join(",");

  useEffect(() => {
    let cancelled = false;
    let timer = 0;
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
    const schedule = () => {
      window.clearTimeout(timer);
      if (cancelled || document.hidden) return;
      timer = window.setTimeout(() => {
        void load().finally(() => {
          if (!cancelled) schedule();
        });
      }, msUntilMarketPoll(new Date()));
    };
    const refresh = () => {
      void load().finally(() => {
        if (!cancelled) schedule();
      });
    };
    marketReload.current = refresh;
    refresh();
    const onVis = () => {
      if (document.hidden) {
        window.clearTimeout(timer);
        return;
      }
      if (indianMarketsPollingOpen(new Date())) refresh();
      else schedule();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVis);
      if (marketReload.current === refresh) marketReload.current = null;
    };
  }, [symbolKey]);

  useEffect(() => {
    let cancelled = false;
    let generation = 0;
    const geo = { lat: null as number | null, lon: null as number | null };
    const manual = manualLocked
      ? { lat: desk.locationLat, lon: desk.locationLon, city: desk.locationName }
      : null;

    async function pull(params: URLSearchParams) {
      const token = ++generation;
      try {
        const response = await fetch(`/api/weather?${params.toString()}`, { cache: "no-store" });
        const payload = (await response.json()) as WeatherPayload;
        if (cancelled || token !== generation) return;
        if (payload.ok) localStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify(payload));
        if (payload.ok || payload.city) {
          weatherFetchedAt.current = Date.now();
          setWeather(payload);
          return;
        }
        setWeather((current) => current ?? readWeatherCache() ?? payload);
      } catch {
        if (!cancelled && token === generation) setWeather((current) => current ?? readWeatherCache());
      }
    }

    async function refresh() {
      if (manual) {
        const params = new URLSearchParams({
          lat: String(manual.lat),
          lon: String(manual.lon),
          city: manual.city,
          source: "manual",
        });
        await pull(params);
        return;
      }
      if (geo.lat != null && geo.lon != null) {
        await pull(new URLSearchParams({ lat: String(geo.lat), lon: String(geo.lon), source: "geo" }));
        return;
      }
      await pull(new URLSearchParams());
    }

    void refresh();
    let geoTimer = 0;
    if (!manual && "geolocation" in navigator) {
      geoTimer = window.setTimeout(() => {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            geo.lat = pos.coords.latitude;
            geo.lon = pos.coords.longitude;
            if (!cancelled) void refresh();
          },
          () => {},
          { enableHighAccuracy: false, timeout: 8000, maximumAge: 10 * 60 * 1000 },
        );
      }, 0);
    }
    let id = 0;
    const arm = () => {
      window.clearInterval(id);
      if (document.hidden) return;
      id = window.setInterval(() => {
        if (!document.hidden) void refresh();
      }, WEATHER_POLL_MS);
    };
    arm();
    const onVis = () => {
      if (document.hidden) {
        window.clearInterval(id);
        return;
      }
      if (Date.now() - weatherFetchedAt.current >= WEATHER_POLL_MS) void refresh();
      arm();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      cancelled = true;
      window.clearTimeout(geoTimer);
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [manualLocked, desk.locationLat, desk.locationLon, desk.locationName]);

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
    const kick = window.setTimeout(() => {
      if (!document.hidden) void syncFeed(desk.feedUrl);
    }, 0);
    let id = 0;
    const arm = () => {
      window.clearInterval(id);
      if (document.hidden) return;
      id = window.setInterval(() => {
        if (!document.hidden) void syncFeed(desk.feedUrl);
      }, FEED_POLL_MS);
    };
    arm();
    const onVis = () => {
      if (document.hidden) {
        window.clearInterval(id);
        return;
      }
      void syncFeed(desk.feedUrl);
      arm();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.clearTimeout(kick);
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVis);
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

  const visual = weatherVisual(weather?.code ?? null);
  const quotes = market?.quotes;
  const phase = marketPhase(now);
  const feedOffline = market != null && !market.ok && !market.stale;
  const tickerStatus = !market ? "…" : feedOffline ? "OFFLINE" : market.stale ? "STALE" : quotes?.nifty.quality === "live" ? "LIVE" : quotes?.nifty.quality === "delayed" ? "DELAYED" : "LAST";
  const dim = activeMode === "night" && desk.nightDim < 0.999 ? desk.nightDim : 1;
  const cityName = manualLocked ? desk.locationName : weather?.city || "Locating";
  const cues = cueList(market);
  const board = liveBoard(desk, market);
  const sectors = market?.bias?.sectors ?? [];
  const bank = sectorQuote(sectors, "Bank Nifty");
  const dayTime = weather?.isDay !== false;

  return (
    <div
      className={`desk-shell bg-black text-white${fsActive ? " is-fullscreen" : ""}${desk.batterySaver ? " battery-saver" : ""}`}
      data-battery-saver={desk.batterySaver ? "on" : "off"}
      data-show-seconds={showSeconds ? "on" : "off"}
    >
      <div className="flex h-full min-h-0 w-full flex-1 flex-col">
        <div
          className={`stage hub-bg hub-bg-${activeMode}`}
          data-fs-toggle={fsSupported ? "" : undefined}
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
          <div className="aurora a1" />
          <div className="aurora a2" />
          <div className="aurora a3" />
          <div className="grain" />
          {activeMode === "night" ? <NightStars /> : null}
          <div className="mode-fade flex min-h-0 flex-1 flex-col" key={activeMode}>
            {activeMode === "standby" && (
              <StandbyMode
                now={now}
                tempC={weather?.tempC ?? null}
                weatherIcon={visual.icon}
                weatherLabel={visual.label}
                isDay={dayTime}
                city={cityName}
                panchang={panchang}
                nifty={quotes?.nifty ?? null}
                bank={bank}
                vix={quotes?.vix ?? null}
                gold={quotes?.gold ?? null}
                tickerStatus={tickerStatus}
                focusSector={board.focusSector}
                focusRationale={board.focusRationale}
                avoidSector={board.avoidSector}
                trapRisk={board.trapRisk}
                trapAlert={desk.trapAlert}
                sectors={sectors}
                cues={cues}
                preMarketLabel={desk.preMarketLabel}
                preMarketTime={desk.preMarketTime}
                showSeconds={showSeconds}
              />
            )}
            {activeMode === "wallboard" && (
              <WallboardMode
                now={now}
                tempC={weather?.tempC ?? null}
                weatherIcon={visual.icon}
                weatherLabel={visual.label}
                isDay={dayTime}
                city={cityName}
                panchang={panchang}
                nifty={quotes?.nifty ?? null}
                bank={bank}
                vix={quotes?.vix ?? null}
                gold={quotes?.gold ?? null}
                crude={quotes?.crude ?? null}
                tickerStatus={tickerStatus}
                calls={desk.openCalls}
                callQuotes={market?.calls ?? {}}
                focusSector={board.focusSector}
                focusRationale={board.focusRationale}
                avoidSector={board.avoidSector}
                avoidRationale={board.avoidRationale}
                trapAlert={desk.trapAlert}
                trapRisk={board.trapRisk}
                sectors={sectors}
                cues={cues}
                preMarketLabel={desk.preMarketLabel}
                preMarketTime={desk.preMarketTime}
                feedOffline={feedOffline}
                phase={phase}
                onOpenSettings={(section) => setSettings(section)}
                showSeconds={showSeconds}
              />
            )}
            {activeMode === "night" && (
              <NightMode
                now={now}
                tempC={weather?.tempC ?? null}
                weatherIcon={visual.icon}
                weatherLabel={visual.label}
                city={cityName}
                panchang={panchang}
                cues={cues}
                preMarketLabel={desk.preMarketLabel}
                preMarketTime={desk.preMarketTime}
                focusSector={board.focusSector}
                showSeconds={showSeconds}
              />
            )}
          </div>
          {dim < 1 ? <div className="night-dimmer" style={{ opacity: 1 - dim }} /> : null}

          <div className="desk-corner absolute z-30 flex items-center">
            {fsSupported && (
              <button
                type="button"
                aria-label={fsActive ? "Exit full screen" : "Enter full screen"}
                aria-pressed={fsActive}
                onClick={onToggleFullscreen}
                className="grid h-8 w-8 place-items-center rounded-full text-white/30 hover:bg-white/10 hover:text-white"
              >
                {fsActive ? <CompressIcon /> : <ExpandIcon />}
              </button>
            )}
            <button
              type="button"
              aria-label="Open desk settings"
              onClick={() => setSettings("general")}
              className="grid h-8 w-8 place-items-center rounded-full text-white/30 hover:bg-white/10 hover:text-white"
            >
              <GearIcon />
            </button>
          </div>

          {!chromeOn && (
            <button
              type="button"
              aria-label="Show mode switcher"
              onClick={() => reveal(5200)}
              className="desk-hint absolute left-1/2 z-30 h-1 w-8 -translate-x-1/2 rounded-full bg-white/25"
            />
          )}
          <div
            className={`desk-switcher absolute left-1/2 z-30 flex -translate-x-1/2 items-center gap-1 rounded-full border border-white/10 bg-black/75 px-1.5 py-1.5 shadow-2xl backdrop-blur-md transition-opacity ${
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
        onRefreshMarket={() => marketReload.current?.()}
        fullscreenSupported={fsSupported}
        fullscreenActive={fsActive}
        onToggleFullscreen={onToggleFullscreen}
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
    const parsed = JSON.parse(raw) as Partial<WeatherPayload>;
    if (typeof parsed?.tempC !== "number") return null;
    const source: WeatherSource =
      parsed.source === "manual" || parsed.source === "geo" || parsed.source === "ip" || parsed.source === "default"
        ? parsed.source
        : "default";
    return {
      ok: parsed.ok !== false,
      tempC: parsed.tempC,
      code: typeof parsed.code === "number" ? parsed.code : null,
      isDay: parsed.isDay !== false,
      fetchedAt: parsed.fetchedAt || new Date().toISOString(),
      city: parsed.city || PUNE.name,
      latitude: typeof parsed.latitude === "number" ? parsed.latitude : PUNE.latitude,
      longitude: typeof parsed.longitude === "number" ? parsed.longitude : PUNE.longitude,
      source,
    };
  } catch {
    return null;
  }
}

function liveBoard(desk: DeskState, market: MarketPayload | null) {
  const bias = market?.bias;
  if (desk.autoSectors && bias) {
    return {
      focusSector: bias.focus?.name || desk.focusSector,
      focusRationale: bias.focus?.rationale || desk.focusRationale,
      avoidSector: bias.avoid?.name || desk.avoidSector,
      avoidRationale: bias.avoid?.rationale || desk.avoidRationale,
      trapRisk: bias.trapRisk,
    };
  }
  return {
    focusSector: desk.focusSector,
    focusRationale: desk.focusRationale,
    avoidSector: desk.avoidSector,
    avoidRationale: desk.avoidRationale,
    trapRisk: desk.trapRisk,
  };
}

function cueList(market: MarketPayload | null): Cue[] {
  return [
    { label: "S&P 500", quote: market?.cues?.spx ?? null },
    { label: "Nasdaq", quote: market?.cues?.nasdaq ?? null },
    { label: "USD/INR", quote: market?.cues?.usdinr ?? null },
  ];
}
