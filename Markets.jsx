import { Tape } from "./Home";
import React, { useState, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Plus,
  X,
  RefreshCw,
  ChartNoAxesCombined,
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react";
const labels = {
  "^NSEI": "NIFTY 50",
  "^NSEBANK": "Bank Nifty",
  "^BSESN": "Sensex",
  "^GSPC": "S&P 500",
  "^IXIC": "Nasdaq",
  GLD: "Gold ETF",
  "BTC-USD": "Bitcoin",
  "INR=X": "USD / INR",
};
const fmt = (v) =>
  v == null
    ? "—"
    : v.toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: Math.abs(v) < 0.01 ? 5 : 2,
      });
const percent = (v) => v.toFixed(2);
const stamp = (t) =>
  new Date(t * 1000).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
async function quote(symbol, range) {
  const r = await fetch("/quotes?" + new URLSearchParams({ symbol, range }));
  if (!r.ok) throw Error();
  return r.json();
}
function Plot({ points, mini }) {
  const [idx, hover] = useState(null);
  const values = points.map((p) => p[1]),
    low = Math.min(...values),
    high = Math.max(...values),
    span = high - low || 1;
  const x = (i) => (i * 1000) / Math.max(1, points.length - 1),
    y = (i) => 290 - (270 * (values[i] - low)) / span;
  const path = values
    .map((v, i) => (i ? "L" : "M") + x(i) + " " + y(i))
    .join(" ");
  const active = idx !== null && points[idx];
  return (
    <div
      className={mini ? "mini" : "plot"}
      onPointerMove={(e) => {
        if (!mini) {
          const box = e.currentTarget.getBoundingClientRect();
          hover(
            Math.round(
              ((e.clientX - box.left) / box.width) * (points.length - 1),
            ),
          );
        }
      }}
      onPointerLeave={() => hover(null)}
      onPointerUp={() => hover(null)}
    >
      <svg viewBox="0 0 1000 310" preserveAspectRatio="none">
        {!mini && (
          <>
            <defs>
              <linearGradient id="wash" x2="0" y2="1">
                <stop stopColor="currentColor" stopOpacity=".32" />
                <stop offset="1" stopColor="currentColor" stopOpacity="0" />
              </linearGradient>
            </defs>
            {[20, 110, 200, 290].map((v) => (
              <path
                key={v}
                d={"M0 " + v + " h1000"}
                stroke="#ffffff29"
                strokeDasharray="5 6"
              />
            ))}
            <path d={path + " L1000 310 H0 Z"} fill="url(#wash)" />
          </>
        )}
        <motion.path
          d={path}
          fill="none"
          vectorEffect="non-scaling-stroke"
          stroke="currentColor"
          strokeWidth={mini ? 1.6 : 2.6}
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.65 }}
        />
      </svg>
      {!mini && (
        <>
          {[0, 1, 2, 3].map((i) => (
            <div
              className="scale"
              key={i}
              style={{ top: (20 + i * 90) / 3.1 + "%" }}
            >
              {fmt(high - ((high - low) * i) / 3)}
            </div>
          ))}
          {active && (
            <div className="cursor" style={{ left: x(idx) / 10 + "%" }}>
              <div style={idx > points.length / 2 ? { right: 0 } : { left: 0 }}>
                {stamp(active[0])} · {fmt(active[1])}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
export default function Markets({ date, military }) {
  const [list, save] = useState(
    () => JSON.parse(localStorage.getItem("symbols")) || Object.keys(labels),
  );
  const [symbol, pick] = useState(() =>
    list.includes(localStorage.getItem("picked"))
      ? localStorage.getItem("picked")
      : list[0],
  );
  const [data, update] = useState({}),
    [range, period] = useState("1d"),
    [edit, manage] = useState(false),
    [message, setMessage] = useState(""),
    [nonce, refresh] = useState(0);
  useEffect(() => {
    localStorage.setItem("picked", symbol);
    localStorage.setItem("symbols", JSON.stringify(list));
    let dead = false;
    function load() {
      if (document.hidden) return;
      async function get(s, r) {
        const k = s + r;
        try {
          const result = await quote(s, r);
          if (!dead) update((d) => ({ ...d, [k]: result }));
        } catch {
          if (!dead) update((d) => ({ ...d, [k]: { ...d[k], error: true } }));
        }
      }
      list.forEach((s) => get(s, "1d"));
      if (range !== "1d") get(symbol, range);
    }
    load();
    const id = setInterval(load, 60000);
    document.addEventListener("visibilitychange", load);
    return () => {
      dead = true;
      clearInterval(id);
      document.removeEventListener("visibilitychange", load);
    };
  }, [symbol, list, range, nonce]);
  const q = data[symbol + range],
    delta = q?.price - q?.base;
  const h = date.getHours(),
    pad = (n) => String(n).padStart(2, "0");
  return (
    <>
      <div className="marketTape">
        <Tape
          symbols={list}
          show={() => pick(localStorage.getItem("picked"))}
        />
      </div>
      <motion.div
        className="markets"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="instrument">
          <div className="instrumentTitle">
            <ChartNoAxesCombined />
            {labels[symbol] || symbol}
            <button
              aria-label="Refresh quotes"
              onClick={() => refresh((n) => n + 1)}
            >
              <RefreshCw />
            </button>
          </div>
          {q?.points ? (
            <>
              <div className="big">
                {fmt(q.price)} <sup>{q.currency}</sup>
              </div>
              <div className={delta < 0 ? "negative" : "positive"}>
                {delta < 0 ? <ArrowDownRight /> : <ArrowUpRight />}
                {fmt(delta)} ({percent((delta / q.base) * 100)}%){" "}
                <span>{range.toUpperCase()}</span>
              </div>
              <div className="ranges">
                {["1d", "5d", "1mo", "1y"].map((r) => (
                  <button
                    key={r}
                    aria-pressed={range === r}
                    onClick={() => period(r)}
                  >
                    {r.toUpperCase()}
                  </button>
                ))}
              </div>
              <Plot key={symbol + range} points={q.points} />
              <div className="axis">
                {[0, 0.5, 1].map((f) => (
                  <div key={f}>
                    {
                      stamp(q.points[Math.floor(f * (q.points.length - 1))][0])
                        .split(range === "1d" ? ", " : "@")
                        .at(-1)
                        .split(",")[0]
                    }
                  </div>
                ))}
              </div>
              <div className="metrics">
                {[
                  ["Day low", q.low],
                  ["Day high", q.high],
                  [range === "1d" ? "Prev close" : "Range baseline", q.base],
                ].map(([l, v]) => (
                  <div key={l}>
                    {l}
                    <b>{fmt(v)}</b>
                  </div>
                ))}
              </div>
              <footer>
                {q.error ? "Refresh failed · " : ""}Yahoo Finance ·{" "}
                {stamp(q.at)} local · May be delayed
              </footer>
            </>
          ) : (
            <p>
              {q?.error
                ? "Feed unavailable. Tap refresh to retry."
                : "Fetching quotes…"}
            </p>
          )}
        </div>
        <div className="flipbox">
          <div className="flip">
            {[
              pad(military ? h : h % 12 || 12),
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
                    transition={{ duration: 0.35 }}
                  >
                    {n}
                  </motion.div>
                </AnimatePresence>
              </div>
            ))}
          </div>
          <div>
            {date.toLocaleDateString("en-US", {
              weekday: "long",
              month: "long",
              day: "numeric",
            })}{" "}
            {!military && (h >= 12 ? " · PM" : " · AM")}
          </div>
        </div>
        <div className="watch">
          <h3>
            Watchlist
            <button aria-label="Edit watchlist" onClick={() => manage(!edit)}>
              {edit ? <X /> : <Plus />}
            </button>
          </h3>
          {edit && (
            <>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const input = e.target.elements.symbol,
                    s = input.value.trim().toUpperCase();
                  if (!s || list.includes(s) || list.length >= 20) {
                    setMessage("Enter a new symbol · 20 maximum");
                    return;
                  }
                  setMessage("Checking…");
                  try {
                    const result = await quote(s, "1d");
                    update((d) => ({ ...d, [s + "1d"]: result }));
                    save([s, ...list]);
                    pick(s);
                    period("1d");
                    manage(false);
                    setMessage("");
                  } catch {
                    setMessage("Symbol unavailable. Try RELIANCE.NS or AAPL.");
                  }
                }}
              >
                <input
                  name="symbol"
                  placeholder="Yahoo symbol, e.g. TCS.NS"
                  required
                />
                <button aria-label="Add symbol">
                  <Plus />
                </button>
              </form>
              {message}
            </>
          )}
          <div className="quotes">
            {list.map((s) => {
              const item = data[s + "1d"],
                pct = (item?.price / item?.base - 1) * 100;
              return (
                <div key={s} className="quote">
                  <button aria-pressed={s === symbol} onClick={() => pick(s)}>
                    <b>{labels[s] || s}</b>
                    {item?.points ? (
                      <>
                        <div className={pct < 0 ? "red" : "green"}>
                          <Plot mini points={item.points} />
                        </div>
                        <div>
                          {fmt(item.price)}
                          <div className={pct < 0 ? "red" : "green"}>
                            {item.error ? "Stale · " : ""}
                            {pct >= 0 ? "+" : ""}
                            {percent(pct)}%
                          </div>
                        </div>
                      </>
                    ) : item?.error ? (
                      "Unavailable"
                    ) : (
                      "…"
                    )}
                  </button>
                  {edit && list.length > 1 && (
                    <button
                      aria-label={"Remove " + s}
                      onClick={() => {
                        const next = list.filter((a) => a !== s);
                        save(next);
                        if (s === symbol) pick(next[0]);
                      }}
                    >
                      <X />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </motion.div>
    </>
  );
}
export { labels, quote, fmt };
