import Widgets from "./Widgets";
import React, { useState, useEffect } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  Sun,
  Moon,
  CloudSun,
  Cloud,
  CloudRain,
  CloudSnow,
  CloudLightning,
  CloudFog,
  MapPin,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  Newspaper,
  ArrowUpRight,
  Pause,
  Play,
  Timer,
  Plus,
  Check,
  CalendarDays,
  Search,
  X,
  Activity,
} from "lucide-react";
import { labels, quote, fmt } from "./Markets";
import "./home.css";
async function get(path) {
  const r = await fetch("/deskfeed?" + path);
  if (!r.ok) throw Error();
  return r.json();
}
function useFeed(path) {
  const [data, set] = useState(null);
  useEffect(() => {
    let live = true;
    set(null);
    function load() {
      get(path)
        .then((d) => live && set(d))
        .catch(() => live && set(false));
    }
    load();
    const id = setInterval(load, 600000);
    return () => {
      live = false;
      clearInterval(id);
    };
  }, [path]);
  return data;
}
function condition(c, day) {
  return c === 0
    ? [day ? Sun : Moon, day ? "Sunny" : "Clear"]
    : c < 3
      ? [day ? CloudSun : Cloud, "Partly cloudy"]
      : c === 3
        ? [Cloud, "Overcast"]
        : c < 50
          ? [CloudFog, "Fog"]
          : c >= 95
            ? [CloudLightning, "Thunderstorms"]
            : (c >= 71 && c <= 77) || c === 85 || c === 86
              ? [CloudSnow, "Snow"]
              : [CloudRain, "Rain"];
}
function Weather() {
  const [city, choose] = useState(
    () =>
      JSON.parse(localStorage.getItem("city")) || {
        name: "Mumbai",
        latitude: 19.076,
        longitude: 72.878,
      },
  );
  const [search, open] = useState(false),
    [results, list] = useState([]),
    [msg, note] = useState("");
  const w = useFeed(
    "kind=weather&lat=" + city.latitude + "&lon=" + city.longitude,
  );
  const c = w?.current,
    [Icon, label] = condition(c?.weather_code, c?.is_day);
  const h = w?.hourly,
    idx = h?.time.findIndex((t) => t > c.time);
  const deg = (v) => Math.round(v) + "°";
  return (
    <div className={"sky " + (c?.is_day ? "day" : "night")}>
      <svg
        className="ridge"
        viewBox="0 0 500 200"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <motion.g
          animate={{ x: [-12, 0, -12] }}
          transition={{ duration: 24, repeat: Infinity }}
        >
          <path
            d="M-20 78L66 110 134 84 220 125 305 80 345 101 462 30 540 66V210H-20Z"
            fill="#d3edff"
            opacity=".2"
          />
          <path
            d="M-15 104L55 92 130 130 208 115 284 147 412 77 455 86 540 47V210H-15Z"
            fill="#29497e"
            opacity=".44"
          />
        </motion.g>
        <path
          d="M0 122Q110 100 227 143T500 96V205H0Z"
          fill="#182f5a"
          opacity=".58"
        />
        <path
          d="M0 168Q95 132 247 166T500 138V205H0Z"
          fill="#132547"
          opacity=".65"
        />
      </svg>
      <button className="city" onClick={() => open(!search)}>
        <MapPin />
        {city.name}
        {search ? <X /> : <ChevronDown />}
      </button>
      {search ? (
        <div className="finder">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              note("Searching…");
              list([]);
              try {
                const r = await get(
                  "kind=city&q=" +
                    encodeURIComponent(e.target.elements.city.value),
                );
                list(r.results || []);
                note(r.results ? "" : "No matching city");
              } catch {
                note("Search unavailable");
              }
            }}
          >
            <input
              autoFocus
              name="city"
              placeholder="Search city"
              required
              minLength={2}
            />
            <button aria-label="Search">
              <Search />
            </button>
          </form>
          {msg}
          {results.map((r) => (
            <button
              key={r.id}
              onClick={() => {
                localStorage.setItem("city", JSON.stringify(r));
                choose(r);
                open(false);
              }}
            >
              {[r.name, r.admin1, r.country].filter(Boolean).join(", ")}
            </button>
          ))}
        </div>
      ) : w ? (
        <>
          <div className="conditions">
            <div className="temp">{deg(c.temperature_2m)}</div>
            <div>
              {label}
              <div>
                H {deg(w.daily.temperature_2m_max[0])}　L{" "}
                {deg(w.daily.temperature_2m_min[0])}
              </div>
            </div>
            <motion.div
              className={c.weather_code === 0 ? "orb" : ""}
              animate={{ y: [-3, 4, -3] }}
              transition={{ duration: 5, repeat: Infinity }}
            >
              <Icon />
            </motion.div>
          </div>
          <div className="forecast">
            {[0, 1, 2, 3, 4, 5].map((n) => {
              const i = idx + n,
                [Glyph] = condition(h.weather_code[i], h.is_day[i]);
              return (
                <div key={n}>
                  {h.time[i].slice(11, 16)}
                  <Glyph />
                  {deg(h.temperature_2m[i])}
                </div>
              );
            })}
          </div>
          <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">
            Open-Meteo · {c.time.slice(11)} local · {c.relative_humidity_2m}%
            humidity
          </a>
        </>
      ) : (
        <p>{w === false ? "Weather unavailable" : "Checking weather…"}</p>
      )}
    </div>
  );
}
function News() {
  const news = useFeed("kind=news"),
    [index, set] = useState(0),
    [play, auto] = useState(!useReducedMotion());
  useEffect(() => {
    if (!play) return;
    const t = setInterval(() => set((i) => i + 1), 16000);
    return () => clearInterval(t);
  }, [play]);
  const story = news?.[index % news.length];
  return (
    <div className="stories">
      <div className="line">
        <Newspaper />
        BBC World{" "}
        <button
          aria-label="Previous story"
          onClick={() => set((i) => (i ? i - 1 : (news?.length || 1) - 1))}
        >
          <ChevronLeft />
        </button>
        <button
          aria-label={play ? "Pause news" : "Play news"}
          onClick={() => auto(!play)}
        >
          {play ? <Pause /> : <Play />}
        </button>
        <button aria-label="Next story" onClick={() => set((i) => i + 1)}>
          <ChevronRight />
        </button>
      </div>
      {story ? (
        <AnimatePresence mode="wait">
          <motion.a
            key={story.url}
            href={story.url}
            target="_blank"
            rel="noreferrer"
            initial={{ opacity: 0, x: 18 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -18 }}
            transition={{ duration: 0.24 }}
          >
            <div>
              <div>{story.title}</div>
              <div className="published">
                {new Date(story.date).toLocaleString("en", {
                  month: "short",
                  day: "numeric",
                  hour: "numeric",
                  minute: "2-digit",
                })}
                <ArrowUpRight />
              </div>
            </div>
            {story.photo && (
              <img
                src={story.photo}
                alt=""
                onError={(e) => (e.target.hidden = true)}
              />
            )}
          </motion.a>
        </AnimatePresence>
      ) : (
        <p>{news === false ? "News unavailable" : "Loading headlines…"}</p>
      )}
    </div>
  );
}
export function Tape({ show, symbols }) {
  const [items, set] = useState([]),
    [paused, pause] = useState(!!useReducedMotion());
  useEffect(() => {
    let live = true;
    const list =
      symbols ||
      JSON.parse(localStorage.getItem("symbols")) ||
      Object.keys(labels);
    async function load() {
      const rows = await Promise.all(
        list.map(async (s) => {
          try {
            return [s, await quote(s, "1d")];
          } catch {
            return [s, null];
          }
        }),
      );
      if (live) set(rows);
    }
    load();
    const id = setInterval(load, 60000);
    return () => {
      live = false;
      clearInterval(id);
    };
  }, [symbols]);
  return (
    <div className="tape">
      <button
        aria-label={paused ? "Play ticker" : "Pause ticker"}
        onClick={() => pause(!paused)}
      >
        {paused ? <Play /> : <Pause />} Markets
      </button>
      <div className="window">
        <div
          className="belt"
          style={{
            animationPlayState: paused ? "paused" : "running",
            animationDuration: Math.max(24, items.length * 5) + "s",
          }}
        >
          {[0, 1].map((n) => (
            <div key={n}>
              {items.map(([s, q]) => (
                <button
                  key={s}
                  onClick={() => {
                    localStorage.setItem("picked", s);
                    show(5);
                  }}
                >
                  {labels[s] || s}{" "}
                  {q ? (
                    <>
                      {fmt(q.price)}
                      <b className={q.price >= q.base ? "green" : "red"}>
                        {q.price >= q.base ? "▲" : "▼"}{" "}
                        {Math.abs(100 * (q.price / q.base - 1)).toFixed(2)}%
                      </b>
                    </>
                  ) : (
                    "Unavailable"
                  )}
                </button>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
const pad = (n) => String(n).padStart(2, "0");
function Dial({ date, military }) {
  const seconds = date.getSeconds() + date.getMilliseconds() / 1000;
  const minutes = date.getMinutes() + seconds / 60;
  const hours = date.getHours() + minutes / 60;
  return (
    <motion.div
      className="dial"
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
    >
      <svg viewBox="-110 -110 220 220" aria-label="Analog clock">
        <circle r="106" fill="#0e141f" stroke="#434d60" strokeWidth="2" />
        {Array.from({ length: 60 }, (_, i) => (
          <line
            key={i}
            transform={"rotate(" + i * 6 + ")"}
            x1="0"
            x2="0"
            y1="-97"
            y2={i % 5 ? -92 : -84}
            stroke={i % 5 ? "#566072" : "#e4eaf5"}
            strokeWidth={i % 5 ? 1.6 : 3.5}
            strokeLinecap="round"
          />
        ))}
        <text
          y="-42"
          fill="var(--accent)"
          fontSize="10"
          textAnchor="middle"
          letterSpacing="2"
        >
          PULSE
        </text>
        {[
          [hours * 30, 49, 7],
          [minutes * 6, 74, 4],
          [seconds * 6, 88, 1.8],
        ].map(([a, r, w], i) => (
          <line
            key={i}
            transform={"rotate(" + a + ")"}
            y1={i === 2 ? 18 : 6}
            y2={-r}
            stroke={i === 2 ? "var(--accent)" : "white"}
            strokeLinecap="round"
            strokeWidth={w}
          />
        ))}
        <circle r="5" fill="var(--accent)" />
      </svg>
      <div>
        {date.toLocaleDateString("en", { weekday: "long" })}
        <b>
          {date.toLocaleTimeString("en", {
            hour: "numeric",
            minute: "2-digit",
            hour12: !military,
          })}
        </b>
        {date.toLocaleDateString("en", { month: "long", day: "numeric" })}
      </div>
    </motion.div>
  );
}
export default function Home({
  editing,
  edit,
  cups,
  drink,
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
}) {
  const [analog, setAnalog] = useState(
    () => localStorage.getItem("analog") === "yes",
  );
  const hour = date.getHours(),
    task = tasks.find((t) => !t.done),
    event = events[0];
  return (
    <Widgets
      analog={analog}
      switchClock={() => {
        localStorage.setItem("analog", analog ? "no" : "yes");
        setAnalog(!analog);
      }}
      {...{ editing, edit, cups, drink }}
      ticker={<Tape show={show} />}
    >
      {[
        analog ? (
          <Dial date={date} military={military} />
        ) : (
          <div className="timepiece">
            <div className="today">
              {date.toLocaleDateString("en", {
                weekday: "long",
                month: "long",
                day: "numeric",
              })}
            </div>
            <div className="flip">
              {[
                pad(military ? hour : hour % 12 || 12),
                pad(date.getMinutes()),
                pad(date.getSeconds()),
              ].map((n, i) => (
                <div key={i}>
                  <AnimatePresence initial={false}>
                    <motion.div
                      key={n}
                      initial={{ rotateX: 90 }}
                      animate={{ rotateX: 0 }}
                      exit={{ rotateX: -90 }}
                      transition={{ duration: 0.39 }}
                    >
                      {n}
                    </motion.div>
                  </AnimatePresence>
                </div>
              ))}
            </div>
            <div className="ticks">
              {Array.from({ length: 60 }, (_, i) => (
                <div key={i} className={i <= date.getSeconds() ? "lit" : ""} />
              ))}
              {military ? "24H" : hour >= 12 ? "PM" : "AM"}
            </div>
          </div>
        ),
        <Weather />,
        <News />,
        <div className="workflow">
          <div className="line">
            <Timer />
            Focus<button onClick={() => show(1)}>{format(left)}</button>
            <button
              aria-label={timer.end ? "Pause focus" : "Start focus"}
              onClick={start}
            >
              {timer.end ? <Pause /> : <Play />}
            </button>
          </div>
          <button
            onClick={() => {
              planning(!event);
              show(0);
            }}
          >
            <CalendarDays />
            {event
              ? new Date(event.at).toLocaleTimeString("en", {
                  hour: "numeric",
                  minute: "2-digit",
                }) +
                " · " +
                event.title
              : "Schedule a reminder"}
            <ChevronRight />
          </button>
          {task ? (
            <button
              onClick={() =>
                save(tasks.map((t) => (t === task ? { ...t, done: true } : t)))
              }
            >
              <Check />
              {task.name}
            </button>
          ) : (
            <button onClick={() => show(2)}>
              <Plus />
              Add a task
              <ChevronRight />
            </button>
          )}
        </div>,
      ]}
    </Widgets>
  );
}
