import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Play,
  Pause,
  RotateCcw,
  Check,
  Star,
  Trash2,
  Plus,
  Timer,
  Headphones,
  Waves,
  Wind,
  Radio,
  Volume2,
  Moon,
  ArrowUpRight,
  ChartColumn,
  Target,
  ListChecks,
} from "lucide-react";
const sounds = ["White noise", "Brown noise", "Ocean waves"];
function Progress({ value, children }) {
  return (
    <div className="halo">
      <svg viewBox="0 0 220 220">
        <circle cx="110" cy="110" r="102" stroke="#ffffff12" />
        <motion.circle
          cx="110"
          cy="110"
          r="102"
          stroke="var(--accent)"
          animate={{ pathLength: value }}
          transition={{ duration: 0.55 }}
        />
      </svg>
      {children}
    </div>
  );
}
function Capture({ save, tasks, star }) {
  const [draft, write] = useState(() => localStorage.getItem("capture") || "");
  function change(text) {
    write(text);
    localStorage.setItem("capture", text);
  }
  const lines = draft
    .split(/\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  return (
    <div className="capture">
      <div>Quick capture</div>
      <textarea
        aria-label="Quick capture"
        value={draft}
        onChange={(e) => change(e.target.value)}
        placeholder="Paste a list or type one task per line…"
      />
      <button
        disabled={!lines.length}
        onClick={() => {
          const id = Date.now();
          save([
            ...lines.map((name, i) => ({ name, star, id: id + "-" + i })),
            ...tasks,
          ]);
          change("");
        }}
      >
        <Plus />
        {lines.length
          ? "Add " + lines.length + (lines.length === 1 ? " task" : " tasks")
          : "Add as tasks"}
      </button>
    </div>
  );
}
function Queue({ tasks, save, full = false }) {
  const [filter, set] = useState("Open");
  const rows = tasks
    .filter((t) =>
      filter === "Done" ? t.done : !t.done && (filter !== "Starred" || t.star),
    )
    .sort((a, b) => Number(!!b.star) - Number(!!a.star));
  return (
    <div className="queue">
      {full && (
        <div className="segments">
          {["Open", "Starred", "Done"].map((n) => (
            <button key={n} aria-pressed={filter === n} onClick={() => set(n)}>
              {n}
            </button>
          ))}
        </div>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const input = e.target.elements.task;
          if (input.value.trim()) {
            save([
              {
                id: Date.now(),
                name: input.value.trim(),
                star: filter === "Starred",
              },
              ...tasks,
            ]);
            input.value = "";
            if (filter === "Done") set("Open");
          }
        }}
      >
        <input name="task" maxLength="140" placeholder="Add a task" />
        <button aria-label="Add task">
          <Plus />
        </button>
      </form>
      <div className="scroll">
        <AnimatePresence initial={false}>
          {rows.map((t) => {
            const patch = (v) =>
              save(tasks.map((a) => (a === t ? { ...t, ...v } : a)));
            return (
              <motion.div
                layout
                key={t.id}
                className="entry"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: 24 }}
              >
                <button
                  className="task"
                  aria-pressed={!!t.done}
                  onClick={() => patch({ done: !t.done })}
                >
                  <em>{t.done && <Check />}</em>
                  {t.name}
                </button>
                <button
                  aria-label={"Star " + t.name}
                  onClick={() => patch({ star: !t.star })}
                >
                  <Star
                    fill={t.star ? "#ffc976" : "none"}
                    color={t.star ? "#ffc976" : "currentColor"}
                  />
                </button>
                {full && (
                  <button
                    aria-label={"Delete " + t.name}
                    onClick={() => save(tasks.filter((a) => a !== t))}
                  >
                    <Trash2 />
                  </button>
                )}
              </motion.div>
            );
          })}
        </AnimatePresence>
        {full && filter !== "Done" && (
          <Capture star={filter === "Starred"} {...{ save, tasks }} />
        )}
        {!rows.length && (!full || filter === "Done") && (
          <div className="blank">
            <ListChecks />
            {filter === "Done"
              ? "Completed tasks appear here"
              : filter === "Starred"
                ? "Star a task to keep it at the top"
                : "No open tasks"}
          </div>
        )}
      </div>
    </div>
  );
}
function WavesArt({ mode, playing }) {
  return (
    <svg className="art" viewBox="0 0 600 220" preserveAspectRatio="none">
      {Array.from({ length: 36 }, (_, i) => {
        function line(phase) {
          return Array.from({ length: 81 }, (_, k) => {
            const x = k / 80;
            return (
              (k ? "L" : "M") +
              x * 600 +
              " " +
              (70 +
                i * 2.4 +
                Math.sin(x * 6 * mode + phase + i * 0.09) *
                  Math.sin(x * 3.14) *
                  56 +
                Math.cos(x * 11 - i * 0.07) * 25)
            );
          }).join(" ");
        }
        return (
          <motion.path
            key={mode + "-" + i}
            d={line(0)}
            animate={{ d: playing ? [line(0), line(2.5), line(0)] : line(0) }}
            transition={{
              duration: playing ? 5 : 0.5,
              repeat: playing ? Infinity : 0,
            }}
            fill="none"
            stroke={"hsl(" + (mode * 48 + 85 + i * 2) + " 85% 74%)"}
            strokeOpacity=".65"
          />
        );
      })}
    </svg>
  );
}
const Art = React.memo(WavesArt);
export default function Studio({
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
  change,
  sleep,
  stopAt,
  now,
}) {
  const [last, remember] = useState(
    sound || Number(localStorage.getItem("lastSound")) || 3,
  );
  const mode = sound || last,
    done = tasks.filter((t) => t.done).length;
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now);
    d.setDate(d.getDate() + i - 6);
    return {
      name: d.toLocaleDateString("en", { weekday: "short" }),
      value: stats[d.toDateString()] || 0,
    };
  });
  const max = Math.max(25, ...days.map((d) => d.value));
  return (
    <motion.div
      className={"studio s" + view}
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.25 }}
    >
      {view === 1 ? (
        <>
          <div className="hero">
            <h2>
              <Target />
              Focus session
            </h2>
            <Progress value={left / (timer.minutes * 60)}>
              <b>{format(left)}</b>
              {timer.end
                ? "In progress"
                : !left
                  ? "Session complete"
                  : left < timer.minutes * 60
                    ? "Paused"
                    : "Ready to focus"}
            </Progress>
            <div className="segments">
              {[5, 15, 25, 50].map((m) => (
                <button
                  key={m}
                  aria-pressed={timer.minutes === m}
                  onClick={() => reset(m)}
                >
                  {m} min
                </button>
              ))}
            </div>
            <div className="actions">
              <button aria-label="Reset" onClick={() => reset(timer.minutes)}>
                <RotateCcw />
              </button>
              <button className="primary" onClick={start}>
                {timer.end ? <Pause /> : <Play />}
                {timer.end
                  ? "Pause"
                  : left && left < timer.minutes * 60
                    ? "Resume"
                    : "Start focus"}
              </button>
              <button aria-label="Sounds" onClick={() => show(3)}>
                <Headphones />
              </button>
            </div>
          </div>
          <div>
            <h2>
              <ChartColumn />
              Last 7 days <output>{total} min today</output>
            </h2>
            <div className="weekchart">
              {days.map((d, i) => (
                <div key={i}>
                  {d.value}
                  <motion.div
                    initial={{ height: 0 }}
                    animate={{
                      height: Math.max(4, (d.value / max) * 60) + "%",
                    }}
                  />
                  {d.name}
                </div>
              ))}
            </div>
          </div>
          <div>
            <h2>
              <ListChecks />
              Focus queue
              <button aria-label="Manage tasks" onClick={() => show(2)}>
                <ArrowUpRight />
              </button>
            </h2>
            <Queue {...{ tasks, save }} />
          </div>
        </>
      ) : view === 2 ? (
        <>
          <div className="hero">
            <h2>
              <ListChecks />
              Tasks<output>{tasks.length - done} open</output>
            </h2>
            <Queue full {...{ tasks, save }} />
          </div>
          <div className="summary">
            <h2>
              <Target />
              Progress
            </h2>
            <Progress value={done / (tasks.length || 1)}>
              <b>{Math.round((100 * done) / (tasks.length || 1))}%</b>
              {done} of {tasks.length} done
            </Progress>
          </div>
          <div className="next">
            <h2>
              <Timer />
              Focus session
            </h2>
            <b>{format(left)}</b>
            <button className="primary" onClick={() => show(1)}>
              Go to focus <ArrowUpRight />
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="hero">
            <h2>
              <Headphones />
              {sound ? "Now playing" : "Sound player"}
            </h2>
            <Art mode={mode} playing={!!sound} />
            <div className="track">{sounds[mode - 1]}</div>
            <button
              className="primary listen"
              aria-label={sound ? "Pause sound" : "Play sound"}
              onClick={() => play(sound ? 0 : mode)}
            >
              {sound ? <Pause /> : <Play />}
            </button>
            <label>
              <Volume2 />
              <input
                aria-label="Volume"
                value={volume}
                type="range"
                min="0"
                max="1"
                step=".01"
                onChange={(e) => change(+e.target.value)}
              />
              {Math.round(volume * 100)}%
            </label>
          </div>
          <div>
            <h2>
              <Radio />
              Sound library
            </h2>
            {sounds.map((s, i) => {
              const Icon = [Wind, Radio, Waves][i];
              return (
                <button
                  key={s}
                  className="song"
                  aria-pressed={sound === i + 1}
                  onClick={() => {
                    remember(i + 1);
                    localStorage.setItem("lastSound", i + 1);
                    play(sound === i + 1 ? 0 : i + 1);
                  }}
                >
                  <Icon />
                  {s}
                  {sound === i + 1 ? <Pause /> : <Play />}
                </button>
              );
            })}
          </div>
          <div className="next">
            <h2>
              <Moon />
              Sleep timer
            </h2>
            <b>
              {sleep
                ? format(Math.max(0, Math.ceil((sleep - now) / 1000)))
                : "Off"}
            </b>
            <div className="segments">
              {[15, 30, 60].map((m) => (
                <button
                  key={m}
                  onClick={() => {
                    if (!sound) play(mode);
                    stopAt(Date.now() + m * 60000);
                  }}
                >
                  {m} min
                </button>
              ))}
              {sleep > 0 && <button onClick={() => stopAt(0)}>Off</button>}
            </div>
          </div>
        </>
      )}
    </motion.div>
  );
}
