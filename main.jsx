import { PanelsTopLeft } from "lucide-react";
import Studio from "./Studio";

import Home from "./Home";
import Markets from "./Markets";
import { ChartNoAxesCombined, Activity } from "lucide-react";
import {
  LayoutDashboard,
  CalendarDays,
  Minus,
  Droplets,
  BellRing,
  Globe,
} from "lucide-react";
function Tile({ children }) {
  return (
    <motion.div
      className="tile"
      variants={{
        hidden: { opacity: 0, y: 35 },
        shown: { opacity: 1, y: 0, transition: spring },
      }}
    >
      {children}
    </motion.div>
  );
}
function localStamp(t) {
  return new Date(t - new Date(t).getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}
function until(ms) {
  const m = Math.ceil(ms / 60000);
  return m <= 0
    ? "Due"
    : m < 60
      ? "in " + m + " min"
      : m < 1440
        ? "in " + Math.floor(m / 60) + "h " + (m % 60) + "m"
        : "in " + Math.floor(m / 1440) + "d";
}
import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { motion, AnimatePresence, MotionConfig } from "framer-motion";
import {
  Sunset,
  Settings,
  Maximize,
  Minimize,
  Clock,
  Timer,
  ListChecks,
  AudioLines,
  RotateCcw,
  X,
  Plus,
  Play,
  Pause,
  Check,
} from "lucide-react";
import "@fontsource-variable/manrope";
import "./style.css";
import "./premium.css";

function useSaved(key, initial) {
  const [value, set] = useState(
    () => JSON.parse(localStorage.getItem(key) ?? "null") ?? initial,
  );
  useEffect(() => localStorage.setItem(key, JSON.stringify(value)), [value]);
  return [value, set];
}
let ctx, source, gain;
function audio(mode, volume) {
  if (!mode) {
    source?.stop();
    source = null;
    return;
  }
  ctx ??= new AudioContext();
  ctx.resume();
  source?.stop();
  source = ctx.createBufferSource();
  const buffer = ctx.createBuffer(2, ctx.sampleRate * 6, ctx.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    let data = buffer.getChannelData(channel),
      v = 0;
    for (let i = 0; i < data.length; i++) {
      let n = Math.random() * 2 - 1;
      v = 0.98 * v + 0.02 * n;
      data[i] =
        mode === 1
          ? n * 0.18
          : mode === 2
            ? v * 2
            : v * (1.4 - Math.cos((i / data.length) * Math.PI * 2));
    }
  }
  source.buffer = buffer;
  source.loop = true;
  gain = ctx.createGain();
  gain.gain.value = volume;
  source.connect(gain).connect(ctx.destination);
  source.start();
}
const tabs = [
  ["Home", LayoutDashboard, 6],
  ["Markets", ChartNoAxesCombined, 5],
  ["Agenda", CalendarDays],
  ["Focus", Timer],
  ["Tasks", ListChecks],
  ["Sounds", AudioLines],
];
const pad = (n) => String(n).padStart(2, "0");
const format = (s) => pad(Math.floor(s / 60)) + ":" + pad(s % 60);
const spring = { type: "spring", stiffness: 300, damping: 29 };
function App() {
  const [now, tick] = useState(Date.now),
    [view, show] = useState(6),
    [wide, expand] = useState(false);
  const [tasks, save] = useSaved("tasks", []),
    [military, toggle] = useSaved("24h", false),
    [tone, tint] = useSaved("tone", 0);
  const [timer, set] = useSaved("timer", { minutes: 25, left: 1500, end: 0 });
  const [sound, select] = useState(0),
    [volume, adjust] = useSaved("volume", 0.35);
  const [editing, edit] = useState(false),
    [sleep, stopAt] = useState(0);
  useEffect(() => {
    if (view !== 6) edit(false);
  }, [view]);
  function play(mode) {
    audio(mode, volume);
    select(mode);
    if (!mode) stopAt(0);
  }
  useEffect(() => {
    if (sleep && now >= sleep) play(0);
  }, [sleep, now]);
  const [awake, keep] = useState(false);
  useEffect(() => {
    const id = setInterval(() => tick(Date.now()), 500);
    const sync = () =>
      expand(
        !!(document.fullscreenElement || document.webkitFullscreenElement),
      );
    document.addEventListener("webkitfullscreenchange", sync);
    document.addEventListener("fullscreenchange", sync);
    return () => {
      clearInterval(id);
      document.removeEventListener("fullscreenchange", sync);
      document.removeEventListener("webkitfullscreenchange", sync);
    };
  }, []);
  useEffect(() => {
    if (!awake) return;
    let lock,
      off = false;
    async function request() {
      if (document.hidden) return;
      try {
        lock = await navigator.wakeLock.request("screen");
        if (off) lock.release();
      } catch {
        keep(false);
      }
    }
    request();
    document.addEventListener("visibilitychange", request);
    return () => {
      off = true;
      lock?.release();
      document.removeEventListener("visibilitychange", request);
    };
  }, [awake]);
  const date = new Date(now),
    h = date.getHours(),
    time = pad(military ? h : h % 12 || 12) + ":" + pad(date.getMinutes());
  const [zen, hide] = useState(false),
    [events, schedule] = useSaved("agenda", []),
    [plan, planning] = useState(false);
  const [water, hydrate] = useSaved("water", {}),
    [stats, log] = useSaved("stats", {}),
    [zone, changeZone] = useSaved("zone", "Europe/London");
  const day = date.toDateString(),
    cups = water.day === day ? water.cups : 0,
    total = stats[day] || 0;
  const due = events.find((e) => e.at <= now);
  useEffect(() => {
    if (!due || !ctx) return;
    const bell = ctx.createOscillator(),
      g = ctx.createGain();
    bell.frequency.value = 880;
    g.gain.value = 0.15;
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 2);
    bell.connect(g).connect(ctx.destination);
    bell.start();
    bell.stop(ctx.currentTime + 2);
  }, [due?.id]);
  const left = timer.end
    ? Math.max(0, Math.ceil((timer.end - now) / 1000))
    : timer.left;
  function reset(minutes) {
    set({ minutes, left: minutes * 60, end: 0 });
  }
  useEffect(() => {
    if (timer.end && !left) {
      log({ ...stats, [day]: total + timer.minutes });
      set({ ...timer, end: 0, left: 0 });
      show(1);
      if (ctx) {
        const bell = ctx.createOscillator(),
          g = ctx.createGain();
        bell.frequency.value = 660;
        g.gain.value = 0.13;
        g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 2);
        bell.connect(g).connect(ctx.destination);
        bell.start();
        bell.stop(ctx.currentTime + 2);
      }
    }
  }, [left, timer.end]);
  function start() {
    ctx ??= new AudioContext();
    ctx.resume();
    const remaining = left || timer.minutes * 60;
    tick(Date.now());
    set({
      ...timer,
      left: remaining,
      end: timer.end ? 0 : Date.now() + remaining * 1000,
    });
  }
  return (
    <main className={"tone" + tone + (view === 0 && !zen ? " dashboard" : "")}>
      <header>
        <strong>
          <Activity size={34} />
          Pulse
        </strong>
        {view === 6 && (
          <button
            className="edit"
            aria-pressed={editing}
            onClick={() => edit(!editing)}
          >
            <PanelsTopLeft />
            {editing ? "Done" : "Edit layout"}
          </button>
        )}
        {!zen && (
          <label className="zone">
            <Globe />
            <span>
              {zone.split("/").pop().replaceAll("_", " ")} ·{" "}
              {date.toLocaleTimeString("en", {
                timeZone: zone,
                hour: "numeric",
                minute: "2-digit",
                hour12: !military,
              })}
            </span>
            <select
              aria-label="World clock"
              value={zone}
              onChange={(e) => changeZone(e.target.value)}
            >
              {(
                Intl.supportedValuesOf?.("timeZone") || [
                  "Europe/London",
                  "America/New_York",
                  "Asia/Tokyo",
                ]
              ).map((z) => (
                <option key={z}>{z}</option>
              ))}
            </select>
          </label>
        )}
        <button
          aria-label="Clock only"
          aria-pressed={zen}
          onClick={() => {
            hide(!zen);
            show(0);
          }}
        >
          {zen ? <LayoutDashboard /> : <Clock />}
        </button>
        {(view !== 0 || zen) && view !== 1 && timer.end > 0 && (
          <button onClick={() => show(1)}>
            <Timer />
            {format(left)}
          </button>
        )}
        {(document.fullscreenEnabled || document.webkitFullscreenEnabled) && (
          <button
            aria-label={wide ? "Exit fullscreen" : "Fullscreen"}
            onClick={async () => {
              const root = document.documentElement;
              try {
                if (wide)
                  await (
                    document.exitFullscreen || document.webkitExitFullscreen
                  ).call(document);
                else if (root.requestFullscreen)
                  await root.requestFullscreen({ navigationUI: "hide" });
                else root.webkitRequestFullscreen();
              } catch {
                window.alert(
                  "For a toolbar-free view, add Pulse to your Home Screen from Safari and launch it from the icon.",
                );
              }
            }}
          >
            {wide ? <Minimize /> : <Maximize />}
          </button>
        )}
        <button
          type="button"
          className="settingsButton"
          aria-label="Settings"
          aria-expanded={view === 4}
          onClick={() => show(view === 4 ? 6 : 4)}
        >
          <Settings aria-hidden="true" />
          <span>Settings</span>
        </button>
      </header>
      {view === 6 && (
        <Home
          {...{
            editing,
            edit,
            cups,
            drink: (cups) => hydrate({ day, cups }),
            date,
            military,
            show,
            tasks,
            save,
            start,
            left,
            timer,
            events,
            planning,
            format,
          }}
        />
      )}
      {view === 5 && <Markets date={date} military={military} />}
      <AnimatePresence mode="wait">
        {view >= 1 && view <= 3 && (
          <Studio
            key={view}
            {...{
              view,
              show,
              left,
              timer,
              start,
              reset,
              format,
              stats,
              total,
              tasks,
              save,
              sound,
              play,
              volume,
              change: (v) => {
                adjust(v);
                if (gain) gain.gain.value = v;
              },
              sleep,
              stopAt,
              now,
            }}
          />
        )}
        {(view === 0 || view === 4) && (
          <motion.section
            key={view}
            initial={{ opacity: 0, y: 22, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{
              opacity: 0,
              y: -14,
              scale: 0.97,
              transition: { duration: 0.16 },
            }}
            transition={spring}
          >
            {view === 0 ? (
              <>
                <div className="digits" aria-label={view ? format(left) : time}>
                  {[...(view ? format(left) : time)].map((c, j) => (
                    <span key={j}>
                      <AnimatePresence initial={false} mode="popLayout">
                        <motion.b
                          key={c}
                          initial={{ y: "75%", opacity: 0 }}
                          animate={{ y: 0, opacity: 1 }}
                          exit={{ y: "-75%", opacity: 0 }}
                          transition={spring}
                        >
                          {c}
                        </motion.b>
                      </AnimatePresence>
                    </span>
                  ))}
                  {!view && !military && <small>{h >= 12 ? "PM" : "AM"}</small>}
                </div>
                <div className="date">
                  {date.toLocaleDateString("en-US", {
                    weekday: "long",
                    month: "long",
                    day: "numeric",
                  })}
                </div>
              </>
            ) : (
              <div className="panel">
                <h2>
                  Settings
                  <button aria-label="Close" onClick={() => show(6)}>
                    <X />
                  </button>
                </h2>
                <button className="row" onClick={() => toggle(!military)}>
                  24-hour clock {military ? "On" : "Off"}
                </button>
                {navigator.wakeLock && (
                  <button className="row" onClick={() => keep(!awake)}>
                    Keep screen awake {awake ? "On" : "Off"}
                  </button>
                )}
                <article>
                  {["Lime", "Ice", "Amber"].map((s, i) => (
                    <button
                      key={s}
                      aria-pressed={tone === i}
                      onClick={() => tint(i)}
                    >
                      {s}
                    </button>
                  ))}
                </article>
              </div>
            )}
          </motion.section>
        )}
      </AnimatePresence>
      {view === 0 && !zen && (
        <motion.div
          className="board"
          initial="hidden"
          animate="shown"
          variants={{ shown: { transition: { staggerChildren: 0.09 } } }}
        >
          <Tile>
            <h3>
              <CalendarDays />
              Agenda
              <button
                aria-label="Schedule reminder"
                onClick={() => planning(!plan)}
              >
                {plan ? <X /> : <Plus />}
              </button>
            </h3>
            {plan ? (
              <form
                className="planner"
                onSubmit={(e) => {
                  e.preventDefault();
                  let f = e.target.elements;
                  if (!f.title.value.trim()) return;
                  const at = new Date(f.when.value).getTime();
                  if (at <= Date.now()) {
                    f.when.setCustomValidity("Choose a future time");
                    f.when.reportValidity();
                    return;
                  }
                  ctx ??= new AudioContext();
                  ctx.resume();
                  schedule(
                    [
                      ...events,
                      { at, title: f.title.value.trim(), id: Date.now() },
                    ].sort((a, b) => a.at - b.at),
                  );
                  planning(false);
                }}
              >
                <input
                  name="title"
                  placeholder="Meeting or reminder"
                  required
                  maxLength={80}
                />
                <input
                  name="when"
                  aria-label="Date and time"
                  type="datetime-local"
                  defaultValue={localStamp(now + 600000)}
                  onChange={(e) => e.target.setCustomValidity("")}
                  required
                />
                <button className="primary">Set reminder</button>Keep Pulse open
                for alerts.
              </form>
            ) : (
              <>
                <div className="week">
                  {Array.from({ length: 7 }, (_, i) => {
                    let d = new Date(now);
                    d.setDate(d.getDate() + i);
                    return (
                      <div key={i}>
                        {d.toLocaleDateString("en", { weekday: "narrow" })}
                        <b>{d.getDate()}</b>
                      </div>
                    );
                  })}
                </div>
                <div className="scroll">
                  {events.length ? (
                    events.map((e) => (
                      <div className="event" key={e.id}>
                        <div>
                          <b>{e.title}</b>
                          <div>
                            {new Date(e.at).toLocaleString("en", {
                              month: "short",
                              day: "numeric",
                              hour: "numeric",
                              minute: "2-digit",
                              hour12: !military,
                            })}{" "}
                            · {until(e.at - now)}
                          </div>
                        </div>
                        <button
                          aria-label="Remove reminder"
                          onClick={() =>
                            schedule(events.filter((a) => a !== e))
                          }
                        >
                          <X />
                        </button>
                      </div>
                    ))
                  ) : (
                    <button className="empty" onClick={() => planning(true)}>
                      <Plus />
                      Add a reminder
                    </button>
                  )}
                </div>
              </>
            )}
          </Tile>
          <Tile>
            <h3>
              <Timer />
              Focus
              <button
                aria-label="Reset timer"
                onClick={() => reset(timer.minutes)}
              >
                <RotateCcw />
              </button>
            </h3>
            <div className="session">
              <button
                className="ring"
                aria-label={timer.end ? "Pause timer" : "Start timer"}
                onClick={start}
              >
                <svg viewBox="0 0 80 80">
                  <circle cx="40" cy="40" r="36" stroke="#ffffff25" />
                  <motion.circle
                    cx="40"
                    cy="40"
                    r="36"
                    stroke="#ffbd97"
                    animate={{ pathLength: left / (timer.minutes * 60) }}
                  />
                </svg>
                {timer.end ? <Pause /> : <Play />}
              </button>
              <div>
                <div className="counter">{format(left)}</div>
                {total} min focused today
              </div>
            </div>
            <div className="choices">
              {[5, 25, 50].map((m) => (
                <button
                  key={m}
                  aria-pressed={timer.minutes === m}
                  onClick={() => reset(m)}
                >
                  {m} min
                </button>
              ))}
            </div>
          </Tile>
          <Tile>
            <h3>
              <ListChecks />
              Tasks{" "}
              <output>
                {tasks.filter((t) => t.done).length}/{tasks.length}
              </output>
            </h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                let input = e.target.elements.task;
                if (input.value.trim())
                  save([
                    { name: input.value.trim(), id: Date.now() },
                    ...tasks,
                  ]);
                input.value = "";
              }}
            >
              <input name="task" placeholder="Add a task" maxLength="140" />
              <button aria-label="Add task">
                <Plus />
              </button>
            </form>
            <div className="scroll">
              {tasks.map((t) => (
                <motion.button
                  layout
                  key={t.id}
                  className="task"
                  aria-pressed={!!t.done}
                  onClick={() =>
                    save(
                      tasks.map((a) => (a === t ? { ...a, done: !a.done } : a)),
                    )
                  }
                >
                  <em>{t.done && <Check />}</em>
                  {t.name}
                </motion.button>
              ))}
            </div>
            <div className="water">
              <Droplets />
              {cups} {cups === 1 ? "glass" : "glasses"}
              <button
                aria-label="Undo glass"
                disabled={!cups}
                onClick={() => hydrate({ day, cups: cups - 1 })}
              >
                <Minus />
              </button>
              <button
                aria-label="Log glass"
                onClick={() => hydrate({ day, cups: cups + 1 })}
              >
                <Plus />
              </button>
            </div>
          </Tile>
        </motion.div>
      )}
      {due && (
        <div role="alert" className="alarm">
          <BellRing />
          {due.title}
          <button onClick={() => schedule(events.filter((a) => a !== due))}>
            Dismiss
          </button>
        </div>
      )}
      {!editing && (
        <nav>
          {tabs.map(([label, Icon, id], index) => {
            const i = id ?? index - 2;
            return (
              <motion.button
                whileTap={{ scale: 0.9 }}
                key={label}
                onClick={() => {
                  hide(false);
                  show(i);
                }}
                aria-pressed={view === i}
              >
                {view === i && (
                  <motion.div layoutId="pill" transition={spring} />
                )}
                <Icon className={i === 3 && sound ? "playing" : ""} />
                {label}
              </motion.button>
            );
          })}
        </nav>
      )}
    </main>
  );
}
createRoot(document.querySelector("#root")).render(
  <MotionConfig reducedMotion="user">
    <App />
  </MotionConfig>,
);
