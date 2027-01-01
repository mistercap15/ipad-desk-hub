"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import type { CityHit, DeskState, OpenCall, TrapRisk } from "@/lib/types";
import { MODES } from "@/lib/desk";

const RISKS: TrapRisk[] = ["LOW", "MODERATE", "HIGH"];

export function SettingsDrawer({
  open,
  desk,
  section,
  feedMessage,
  onClose,
  onChange,
  onRestore,
  onSync,
  onRefreshMarket,
  fullscreenSupported,
  fullscreenActive,
  onToggleFullscreen,
}: {
  open: boolean;
  desk: DeskState;
  section: string | null;
  feedMessage: string;
  onClose: () => void;
  onChange: (patch: Partial<DeskState>) => void;
  onRestore: () => void;
  onSync: () => void;
  onRefreshMarket: () => void;
  fullscreenSupported: boolean;
  fullscreenActive: boolean;
  onToggleFullscreen: () => void;
}) {
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const node = section ? document.getElementById(`settings-${section}`) : null;
    node?.scrollIntoView({ block: "start" });
  }, [open, section]);

  return (
    <div className={`fixed inset-0 z-40 ${open ? "" : "pointer-events-none"}`} aria-hidden={!open}>
      <button
        type="button"
        aria-label="Close settings"
        tabIndex={open ? 0 : -1}
        onClick={onClose}
        className={`absolute inset-0 bg-black/55 transition-opacity ${open ? "opacity-100" : "opacity-0"}`}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        inert={open ? undefined : true}
        className={`desk-scroll absolute top-0 right-0 flex h-full w-[min(430px,94vw)] flex-col border-l border-white/10 bg-[#121214] shadow-2xl transition-transform duration-300 ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <header className="settings-safe flex items-center justify-between border-b border-white/10 px-5 pb-4">
          <h2 id={titleId} className="text-lg font-semibold tracking-tight">
            Desk Settings
          </h2>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="rounded-full px-3 py-1.5 text-sm text-white/70 hover:bg-white/10 hover:text-white"
          >
            Done
          </button>
        </header>
        <div className="desk-scroll settings-pad flex-1 space-y-6 overflow-y-auto px-5 pt-5">
          <Group title="Display">
            <Toggle
              label="Auto mode"
              hint="Live 09:15–15:30 weekdays, Night 21:00–06:00, Desk the rest of the day."
              checked={desk.autoMode}
              onChange={(autoMode) => onChange({ autoMode })}
            />
            <div className="grid grid-cols-3 gap-2">
              {MODES.map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onChange({ autoMode: false, pinnedMode: mode })}
                  className={`rounded-xl px-2 py-2 text-sm font-medium ${
                    !desk.autoMode && desk.pinnedMode === mode ? "bg-white text-black" : "bg-white/5 text-white/80"
                  }`}
                >
                  {mode === "standby" ? "Desk" : mode === "wallboard" ? "Live" : "Night"}
                </button>
              ))}
            </div>
            <Toggle
              label="Battery Saver"
              hint="On by default. Hides clock seconds, uses matte cards, and pauses ambient motion. The split-flap clock still folds on each minute."
              checked={desk.batterySaver}
              onChange={(batterySaver) =>
                onChange(batterySaver ? { batterySaver: true, showSeconds: false } : { batterySaver: false, showSeconds: true })
              }
            />
            <Toggle
              label="Show seconds"
              hint="Shows HH:MM:SS and wakes the clock every second. Leave this off to keep Battery Saver quiet between minutes."
              checked={desk.showSeconds}
              onChange={(showSeconds) => onChange({ showSeconds })}
            />
            <Toggle
              label="Keep screen awake"
              hint="Uses the Screen Wake Lock API while this desk is open."
              checked={desk.wakeLock}
              onChange={(wakeLock) => onChange({ wakeLock })}
            />
            {fullscreenSupported ? (
              <Toggle
                label="Full screen"
                hint="Hides the browser chrome for an edge-to-edge desk."
                checked={fullscreenActive}
                onChange={() => onToggleFullscreen()}
              />
            ) : (
              <p className="text-xs leading-relaxed text-white/45">Open in Safari to use 1-tap true full screen.</p>
            )}
            <label className="block text-sm">
              <span className="flex items-center justify-between text-white/80">
                Night brightness
                <span className="tabular-nums text-white/45">{Math.round(desk.nightDim * 100)}%</span>
              </span>
              <input
                type="range"
                min={0.45}
                max={1}
                step={0.01}
                value={desk.nightDim}
                onChange={(event) => onChange({ nightDim: Number(event.target.value) })}
                className="mt-2 w-full accent-[#f6a31e]"
              />
            </label>
          </Group>

          <CityPicker desk={desk} onChange={onChange} />

          <Group title="Focus sector" id="settings-focus">
            <Toggle
              label="Auto sectors"
              hint="Focus, avoid, and trap risk follow live NSE sectors versus Nifty. Turn this off to keep the manual names below, or a JSON feed."
              checked={desk.autoSectors}
              onChange={(autoSectors) => onChange({ autoSectors })}
            />
            <Field label="Name" value={desk.focusSector} onChange={(focusSector) => onChange({ focusSector })} maxLength={40} />
            <Field
              label="Why focus"
              value={desk.focusRationale}
              onChange={(focusRationale) => onChange({ focusRationale })}
              maxLength={180}
              multiline
            />
            <div>
              <p className="mb-2 text-xs font-medium tracking-[0.14em] text-white/45">TRAP RISK</p>
              <div className="grid grid-cols-3 gap-2">
                {RISKS.map((risk) => (
                  <button
                    key={risk}
                    type="button"
                    onClick={() => onChange({ trapRisk: risk })}
                    className={`rounded-xl px-2 py-2 text-sm font-semibold ${
                      desk.trapRisk === risk ? "bg-[#30d158] text-black" : "bg-white/5 text-white/75"
                    }`}
                  >
                    {risk}
                  </button>
                ))}
              </div>
            </div>
            <Toggle
              label="Trap alert"
              hint="Lights the amber TRAP ALERT pill on the live wall."
              checked={desk.trapAlert}
              onChange={(trapAlert) => onChange({ trapAlert })}
            />
          </Group>

          <Group title="Avoid sector" id="settings-avoid">
            <Field label="Name" value={desk.avoidSector} onChange={(avoidSector) => onChange({ avoidSector })} maxLength={40} />
            <Field
              label="Why avoid"
              value={desk.avoidRationale}
              onChange={(avoidRationale) => onChange({ avoidRationale })}
              maxLength={180}
              multiline
            />
          </Group>

          <Group title="Open calls" id="settings-calls">
            <div className="space-y-3">
              {desk.openCalls.map((call) => (
                <CallEditor
                  key={call.id}
                  call={call}
                  onChange={(next) =>
                    onChange({ openCalls: desk.openCalls.map((item) => (item.id === call.id ? next : item)) })
                  }
                  onRemove={() => onChange({ openCalls: desk.openCalls.filter((item) => item.id !== call.id) })}
                />
              ))}
            </div>
            {desk.openCalls.length < 6 && (
              <button
                type="button"
                onClick={() =>
                  onChange({
                    openCalls: [
                      ...desk.openCalls,
                      {
                        id: crypto.randomUUID(),
                        symbol: "SYMBOL",
                        yahoo: "",
                        sector: "",
                        entry: 0,
                        stopLoss: 0,
                        target: 0,
                      },
                    ],
                  })
                }
                className="w-full rounded-xl border border-dashed border-white/20 py-2 text-sm text-white/70 hover:border-white/40"
              >
                Add call
              </button>
            )}
          </Group>

          <Group title="Calendar note">
            <Field
              label="Label"
              value={desk.preMarketLabel}
              maxLength={40}
              onChange={(preMarketLabel) => onChange({ preMarketLabel })}
            />
            <Field
              label="Time"
              value={desk.preMarketTime}
              maxLength={16}
              onChange={(preMarketTime) => onChange({ preMarketTime })}
            />
          </Group>

          <Group title="Remote desk feed" id="settings-feed">
            <Field
              label="JSON URL"
              value={desk.feedUrl}
              maxLength={500}
              placeholder="https://example.com/desk.json"
              onChange={(feedUrl) => onChange({ feedUrl })}
            />
            <p className="text-xs leading-relaxed text-white/45">
              An https JSON file can refresh sector, calls, trap state, and the calendar note. Local display settings stay on this iPad.
              The desk skips private networks.
            </p>
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={onSync}
                className="rounded-full bg-white px-4 py-2 text-sm font-medium text-black"
              >
                Sync now
              </button>
              <span className="text-right text-xs text-white/50">{feedMessage}</span>
            </div>
            <details className="text-xs text-white/50">
              <summary className="cursor-pointer text-white/70">Feed shape</summary>
              <pre className="mt-2 overflow-x-auto rounded-xl bg-black/40 p-3 leading-relaxed text-[11px] text-white/70">{`{
  "focusSector": "Pharma",
  "focusRationale": "Resilient demand.",
  "avoidSector": "PSU Banks",
  "avoidRationale": "Asset quality pressure.",
  "trapRisk": "LOW",
  "trapAlert": false,
  "openCalls": [{
    "symbol": "RELIANCE",
    "yahoo": "RELIANCE.NS",
    "sector": "Energy",
    "entry": 1230,
    "stopLoss": 1195,
    "target": 1274
  }],
  "preMarketLabel": "Pre-Market Brief",
  "preMarketTime": "8:30 AM"
}`}</pre>
            </details>
          </Group>

          <Group title="Market data">
            <p className="text-xs leading-relaxed text-white/50">
              NIFTY 50 and India VIX come from Yahoo Finance NSE prints, cached about 60 seconds. They can be delayed, and outside
              09:15–15:30 IST they are the last close. MCX Gold is an INR proxy: COMEX GC=F × USD/INR × 10/31.1035 grams. MCX Crude
              is WTI CL=F × USD/INR per barrel. Neither is an official MCX feed. If the upstream feed fails, the desk keeps the last
              good quotes or shows an offline state instead of breaking the layout.
            </p>
            <p className="text-xs leading-relaxed text-white/50">
              Quotes load once when the desk opens. Recurring polls run only on weekdays while NSE (09:00–15:45 IST) or MCX
              (09:00–23:55 IST) is open. Nights and weekends stay quiet until the next session. Weather refreshes about every 30
              minutes. Polling pauses while this page is hidden.
            </p>
            <button
              type="button"
              onClick={onRefreshMarket}
              className="rounded-full bg-white px-4 py-2 text-sm font-medium text-black"
            >
              Refresh quotes
            </button>
            <p className="text-xs leading-relaxed text-white/50">
              Weather follows the iPad location, then the network location, and falls back to Pune. Panchang uses the geocentric ecliptic longitude of the Moon minus the Sun. Each tithi is 12°. Vara flips at local sunrise.
            </p>
            <button type="button" onClick={onRestore} className="text-sm text-white/70 underline decoration-white/20">
              Restore sample desk
            </button>
          </Group>
        </div>
      </aside>
    </div>
  );
}

function CityPicker({ desk, onChange }: { desk: DeskState; onChange: (patch: Partial<DeskState>) => void }) {
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<CityHit[]>([]);
  const [status, setStatus] = useState<"idle" | "loading" | "empty" | "error">("idle");
  const locked = desk.locationMode === "manual" && desk.locationName.length > 0;

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) return;
    const ctrl = new AbortController();
    const timer = window.setTimeout(() => {
      setStatus("loading");
      fetch(`/api/geocode?q=${encodeURIComponent(q)}`, { signal: ctrl.signal, cache: "no-store" })
        .then((response) => response.json())
        .then((body: { results?: CityHit[] }) => {
          const results = Array.isArray(body.results) ? body.results : [];
          setHits(results);
          setStatus(results.length ? "idle" : "empty");
        })
        .catch((error: unknown) => {
          if (error instanceof DOMException && error.name === "AbortError") return;
          setHits([]);
          setStatus("error");
        });
    }, 280);
    return () => {
      ctrl.abort();
      window.clearTimeout(timer);
    };
  }, [query]);

  return (
    <Group title="City">
      <button
        type="button"
        aria-pressed={!locked}
        onClick={() => onChange({ locationMode: "auto" })}
        className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm ${
          !locked ? "bg-white text-black" : "bg-white/5 text-white/80"
        }`}
      >
        <span>Auto (Current City)</span>
        {!locked && <span className="text-xs font-semibold tracking-[0.14em]">ON</span>}
      </button>
      {locked ? (
        <p className="text-sm text-white/80">
          Locked to {desk.locationName}
          {desk.locationAdmin ? <span className="text-white/45"> · {desk.locationAdmin}</span> : null}
        </p>
      ) : (
        <p className="text-xs leading-relaxed text-white/45">
          Uses the iPad location, then network location. Pune is only the fallback.
        </p>
      )}
      <label className="block">
        <span className="mb-1 block text-xs text-white/50">Search city</span>
        <input
          value={query}
          maxLength={60}
          autoComplete="off"
          spellCheck={false}
          placeholder="Mumbai, London, Singapore"
          onChange={(event) => {
            const next = event.target.value;
            setQuery(next);
            if (next.trim().length < 2) {
              setHits([]);
              setStatus("idle");
            }
          }}
          className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-base text-white outline-none placeholder:text-white/30 focus:border-[#f6a31e]/70"
        />
      </label>
      {status === "loading" && <p className="text-xs text-white/40">Searching…</p>}
      {status === "empty" && <p className="text-xs text-white/40">No matching city.</p>}
      {status === "error" && <p className="text-xs text-[#ff5b54]">Search is unavailable right now.</p>}
      {hits.length > 0 && (
        <ul className="overflow-hidden rounded-xl border border-white/10">
          {hits.map((hit) => {
            const selected =
              locked && hit.name === desk.locationName && Math.abs(hit.latitude - desk.locationLat) < 0.02;
            const place = [hit.admin, hit.country].filter(Boolean).join(", ");
            return (
              <li key={`${hit.name}-${hit.latitude}-${hit.longitude}`} className="border-b border-white/10 last:border-b-0">
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      locationMode: "manual",
                      locationName: hit.name,
                      locationAdmin: place,
                      locationLat: hit.latitude,
                      locationLon: hit.longitude,
                      locationElev: hit.elevation,
                    })
                  }
                  className={`flex w-full flex-col px-3 py-2 text-left ${selected ? "bg-[#f6a31e]/15" : "hover:bg-white/5"}`}
                >
                  <span className="text-sm text-white">{hit.name}</span>
                  {place && <span className="text-xs text-white/45">{place}</span>}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </Group>
  );
}

function Group({ title, children, id }: { title: string; children: ReactNode; id?: string }) {
  return (
    <section id={id} className="space-y-3">
      <h3 className="text-xs font-semibold tracking-[0.16em] text-white/40">{title.toUpperCase()}</h3>
      <div className="space-y-3 rounded-2xl border border-white/10 bg-white/[0.03] p-3">{children}</div>
    </section>
  );
}

function Field({
  label,
  value,
  onChange,
  maxLength,
  multiline = false,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  maxLength: number;
  multiline?: boolean;
  placeholder?: string;
}) {
  const className =
    "w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-base text-white outline-none placeholder:text-white/30 focus:border-[#f6a31e]/70";
  return (
    <label className="block">
      <span className="mb-1 block text-xs text-white/50">{label}</span>
      {multiline ? (
        <textarea value={value} maxLength={maxLength} onChange={(event) => onChange(event.target.value)} rows={3} className={className} />
      ) : (
        <input value={value} maxLength={maxLength} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} className={className} />
      )}
    </label>
  );
}

function Toggle({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div>
        <p className="text-sm text-white">{label}</p>
        {hint && <p className="mt-1 text-xs leading-relaxed text-white/45">{hint}</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`mt-0.5 h-7 w-12 shrink-0 rounded-full p-1 transition-colors ${checked ? "bg-[#30d158]" : "bg-white/15"}`}
      >
        <span className={`block h-5 w-5 rounded-full bg-white transition-transform ${checked ? "translate-x-5" : ""}`} />
      </button>
    </div>
  );
}

function CallEditor({
  call,
  onChange,
  onRemove,
}: {
  call: OpenCall;
  onChange: (call: OpenCall) => void;
  onRemove: () => void;
}) {
  return (
    <div className="space-y-2 rounded-xl border border-white/10 p-3">
      <div className="grid grid-cols-2 gap-2">
        <Mini label="Symbol" value={call.symbol} onChange={(symbol) => onChange({ ...call, symbol: symbol.toUpperCase() })} />
        <Mini label="Yahoo" value={call.yahoo} onChange={(yahoo) => onChange({ ...call, yahoo: yahoo.toUpperCase() })} />
        <Mini label="Sector" value={call.sector} onChange={(sector) => onChange({ ...call, sector })} />
        <Mini
          label="Entry"
          value={String(call.entry)}
          numeric
          onChange={(value) => {
            const next = Number(value);
            if (value.trim() === "" || Number.isFinite(next)) onChange({ ...call, entry: value.trim() === "" ? 0 : next });
          }}
        />
        <Mini
          label="Stop"
          value={String(call.stopLoss)}
          numeric
          onChange={(value) => {
            const next = Number(value);
            if (value.trim() === "" || Number.isFinite(next)) onChange({ ...call, stopLoss: value.trim() === "" ? 0 : next });
          }}
        />
        <Mini
          label="Target"
          value={String(call.target)}
          numeric
          onChange={(value) => {
            const next = Number(value);
            if (value.trim() === "" || Number.isFinite(next)) onChange({ ...call, target: value.trim() === "" ? 0 : next });
          }}
        />
      </div>
      <button type="button" onClick={onRemove} className="text-xs text-[#ff5b54]">
        Remove
      </button>
    </div>
  );
}

function Mini({
  label,
  value,
  onChange,
  numeric = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  numeric?: boolean;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-[10px] tracking-[0.12em] text-white/40">{label.toUpperCase()}</span>
      <input
        value={value}
        inputMode={numeric ? "decimal" : "text"}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-lg border border-white/10 bg-black/40 px-2 py-1.5 text-base text-white outline-none focus:border-[#f6a31e]/70"
      />
    </label>
  );
}
