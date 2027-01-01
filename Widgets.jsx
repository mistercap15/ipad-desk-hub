import React, { useState, useLayoutEffect, useRef } from "react";
import Grid from "react-grid-layout";
import "react-grid-layout/css/styles.css";
import { motion, AnimatePresence } from "framer-motion";
import {
  Grip,
  Minus,
  Plus,
  RotateCcw,
  Check,
  NotebookPen,
  Droplets,
} from "lucide-react";
const names = ["Clock", "Weather", "News", "Shortcuts", "Notes", "Water"];
function defaults(vertical) {
  return (
    vertical
      ? [
          [0, 0, 12, 4],
          [0, 4, 6, 4],
          [0, 8, 12, 4],
          [6, 4, 6, 4],
        ]
      : [
          [0, 0, 7, 7],
          [7, 0, 5, 7],
          [0, 7, 7, 5],
          [7, 7, 5, 5],
        ]
  ).map(([x, y, w, h], i) => ({ i: String(i), x, y, w, h }));
}
function Notes() {
  const [text, write] = useState(() => localStorage.getItem("memo") || "");
  return (
    <div className="note">
      <div className="line">
        <NotebookPen />
        Quick note
      </div>
      <textarea
        aria-label="Quick note"
        placeholder="Capture an idea…"
        value={text}
        onChange={(e) => {
          write(e.target.value);
          localStorage.setItem("memo", e.target.value);
        }}
      />
    </div>
  );
}
function Board({
  analog,
  switchClock,
  size,
  vertical,
  editing,
  edit,
  children,
  cups,
  drink,
}) {
  const key = "tiles-v1-" + (size.w < 600 ? "phone" : vertical);
  const [tiles, set] = useState(
    () => JSON.parse(localStorage.getItem(key)) || defaults(vertical),
  );
  const [active, drag] = useState(null);
  const gap = 14;
  function update(next) {
    set(next);
    localStorage.setItem(key, JSON.stringify(next));
  }
  const widgets = [
    ...children,
    <Notes />,
    <div className="drink">
      <div className="line">
        <Droplets />
        Water today
      </div>
      <div>
        <button
          aria-label="Subtract glass"
          disabled={!cups}
          onClick={() => drink(cups - 1)}
        >
          <Minus />
        </button>
        {cups} {cups === 1 ? "glass" : "glasses"}
        <button aria-label="Add glass" onClick={() => drink(cups + 1)}>
          <Plus />
        </button>
      </div>
    </div>,
  ];
  const hidden = names.filter((n, i) => !tiles.some((t) => t.i === String(i)));
  return (
    <>
      <Grid
        width={size.w}
        cols={12}
        margin={[gap, gap]}
        containerPadding={[0, 0]}
        rowHeight={Math.max(22, (size.h - 11 * gap) / 12)}
        layout={tiles.map((t) => ({
          ...t,
          minW: size.w < 600 ? 12 : 4,
          minH: 4,
          maxH: 12,
        }))}
        isDraggable={editing}
        isResizable={editing}
        draggableHandle=".move"
        onDragStart={(_, t) => drag(t.i)}
        onDragStop={(next) => {
          drag(null);
          update(next);
        }}
        onResizeStop={update}
        onLayoutChange={(next) => {
          if (editing && JSON.stringify(next) !== JSON.stringify(tiles))
            update(next);
        }}
      >
        {tiles.map(({ i }) => (
          <div key={i} className={"unit u" + i}>
            <motion.div
              className="face"
              initial={{ opacity: 0, y: 14 }}
              animate={{
                opacity: 1,
                y: 0,
                scale: active === i ? 1.03 : editing ? 0.976 : 1,
                rotate: active === i ? -1.5 : 0,
              }}
              transition={{
                type: "spring",
                stiffness: 240,
                damping: 24,
                delay: editing ? 0 : i * 0.05,
              }}
            >
              {widgets[i]}
            </motion.div>
            {editing && (
              <div className="cover">
                <div className="move">
                  <Grip />
                  {names[i]}
                </div>
                {i === "0" && (
                  <button className="swap" onClick={switchClock}>
                    {analog ? "Flip clock" : "Analog clock"}
                  </button>
                )}
                <button
                  disabled={tiles.length === 1}
                  aria-label={"Hide " + names[i]}
                  onClick={() => update(tiles.filter((t) => t.i !== i))}
                >
                  <Minus />
                </button>
              </div>
            )}
          </div>
        ))}
      </Grid>
      {editing && (
        <motion.div
          className="tools"
          initial={{ y: 50, x: "-50%" }}
          animate={{ y: 0, x: "-50%" }}
        >
          <button onClick={() => update(defaults(vertical))}>
            <RotateCcw />
            Reset
          </button>
          {hidden.map((n) => (
            <button
              key={n}
              onClick={() => {
                update([
                  ...tiles,
                  {
                    i: String(names.indexOf(n)),
                    x: 0,
                    y: Math.max(...tiles.map((t) => t.y + t.h)),
                    w: 6,
                    h: 5,
                  },
                ]);
                setTimeout(
                  () =>
                    document
                      .querySelector(".u" + names.indexOf(n))
                      ?.scrollIntoView({
                        block: "nearest",
                        behavior: "smooth",
                      }),
                  120,
                );
              }}
            >
              <Plus />
              {n}
            </button>
          ))}
          <button className="primary" onClick={() => edit(false)}>
            <Check />
            Done
          </button>
        </motion.div>
      )}
    </>
  );
}
export default function Widgets({ ticker, ...props }) {
  const ref = useRef(),
    [size, measure] = useState(null);
  useLayoutEffect(() => {
    const obs = new ResizeObserver(([{ contentRect: r }]) =>
      measure({ w: r.width, h: r.height, vertical: innerHeight > innerWidth }),
    );
    obs.observe(ref.current);
    return () => obs.disconnect();
  }, []);
  return (
    <div className={"desktop" + (props.editing ? " editing" : "")}>
      <div ref={ref} className="field">
        {size && (
          <Board
            key={size.w < 600 ? "phone" : String(size.vertical)}
            vertical={size.vertical}
            size={size}
            {...props}
          />
        )}
      </div>
      {ticker}
    </div>
  );
}
