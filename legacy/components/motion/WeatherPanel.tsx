"use client";

import { useId, type CSSProperties } from "react";
import type { Panchang } from "@/lib/panchang";
import type { WeatherIconName } from "@/lib/weather-ui";

const STARS = Array.from({ length: 26 }, (_, index) => ({
  id: index,
  left: `${(index * 37) % 100}%`,
  top: `${(index * 53) % 100}%`,
  delay: `${(index % 7) * 0.4}s`,
  size: index % 5 === 0 ? 3 : 2,
}));

export function NightStars() {
  return (
    <div className="nightstars" aria-hidden>
      {STARS.map((star) => (
        <i
          key={star.id}
          style={{ left: star.left, top: star.top, animationDelay: star.delay, width: star.size, height: star.size }}
        />
      ))}
    </div>
  );
}

function LotusDiya() {
  return (
    <svg viewBox="0 0 40 40" aria-hidden>
      <g className="lotus">
        <path d="M20 30 C12 28 7 22 8 15 C13 17 17 21 20 27 Z" fill="#ff9f6b" opacity=".9" />
        <path d="M20 30 C28 28 33 22 32 15 C27 17 23 21 20 27 Z" fill="#ff9f6b" opacity=".9" />
        <path d="M20 30 C15 25 14 17 17 11 C18 16 19 21 20 27 Z" fill="#ffb98a" />
        <path d="M20 30 C25 25 26 17 23 11 C22 16 21 21 20 27 Z" fill="#ffb98a" />
        <path d="M20 29 C17 23 17 15 20 8 C23 15 23 23 20 29 Z" fill="#ffd2a8" />
      </g>
      <path d="M8 31 Q20 38 32 31 Q26 35 20 35 Q14 35 8 31 Z" fill="#c8702a" />
      <path className="flame" d="M20 22 C17.5 25 18 28.5 20 30 C22 28.5 22.5 25 20 22 Z" fill="#ffe08a" />
    </svg>
  );
}

function WeatherArt({ icon, night, gid }: { icon: WeatherIconName; night: boolean; gid: string }) {
  const storm = icon === "storm";
  const wet = icon === "rain" || icon === "drizzle" || storm;
  const snow = icon === "snow";
  const overcast = icon === "cloud" || icon === "fog" || wet || snow;
  const showSun = !overcast && (icon === "sun" || icon === "partly" || night);
  const showCloud = overcast || icon === "partly" || night;
  const drops = icon === "drizzle" ? 4 : 6;

  return (
    <svg viewBox="0 0 110 90" aria-hidden>
      <defs>
        <radialGradient id={`${gid}-sun`} cx={night ? "50%" : "40%"} cy={night ? "50%" : "35%"}>
          <stop offset="0%" stopColor={night ? "#ffd9a0" : "#ffe7a8"} />
          <stop offset="100%" stopColor={night ? "#f2a65a" : "#f5a33c"} />
        </radialGradient>
        <linearGradient id={`${gid}-cloud`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#c9d3e0" />
        </linearGradient>
      </defs>
      {night && (
        <>
          <path className="star" d="M86 16 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z" fill="#fff1d6" />
          <path className="star s2" d="M16 22 l1.5 3.5 3.5 1.5 -3.5 1.5 -1.5 3.5 -1.5 -3.5 -3.5 -1.5 3.5 -1.5z" fill="#fff1d6" />
          <circle className="star s3" cx="98" cy="40" r="1.7" fill="#fff1d6" />
        </>
      )}
      {showSun && (
        <g className="rays" opacity={night ? 0.4 : 1} style={{ transformOrigin: night ? "50px 40px" : "40px 36px" }}>
          {Array.from({ length: 12 }, (_, index) => (
            <rect
              key={index}
              x={night ? 49 : 38.5}
              y={night ? 8 : 4}
              width={night ? 2 : 3}
              height="11"
              rx="1.2"
              fill={night ? "#ffbe73" : "#ffc56b"}
              transform={`rotate(${index * 30} ${night ? 50 : 40} ${night ? 40 : 36})`}
            />
          ))}
        </g>
      )}
      {showSun && (
        <circle className="sunbody" cx={night ? 50 : 40} cy={night ? 40 : 36} r={night ? 16 : 15} fill={`url(#${gid}-sun)`} opacity={night ? 0.88 : 1} />
      )}
      {showCloud && (
        <>
          {(icon === "partly" || night) && !overcast && (
            <path className="cloud2" d="M58 52 a8 8 0 0 1 7 -11 a10 10 0 0 1 19 -2 a7 7 0 0 1 8 13 z" fill="#aeb9c9" opacity=".75" />
          )}
          <path
            className="cloud1"
            d={overcast ? "M18 58 a14 14 0 0 1 12 -20 a18 18 0 0 1 34 -4 a12 12 0 0 1 16 22 z" : "M22 74 a11 11 0 0 1 10 -16 a14 14 0 0 1 27 -3 a10 10 0 0 1 13 19 z"}
            fill={night && !overcast ? "#3a2d2a" : `url(#${gid}-cloud)`}
            opacity={night && !overcast ? 0.9 : 1}
          />
        </>
      )}
      {wet &&
        Array.from({ length: drops }, (_, index) => (
          <line
            key={index}
            className="rain"
            x1={28 + index * 12}
            y1={overcast ? 70 : 66}
            x2={24 + index * 12}
            y2={overcast ? 82 : 78}
            stroke={storm ? "#d7e6ff" : "#9ecbff"}
            strokeWidth={icon === "drizzle" ? 1.4 : 2}
            strokeLinecap="round"
            style={{ animationDelay: `${index * 0.12}s` }}
          />
        ))}
      {snow &&
        Array.from({ length: 5 }, (_, index) => (
          <circle key={index} className="snow" cx={30 + index * 13} cy={74} r="2" fill="#f4f7fb" style={{ animationDelay: `${index * 0.18}s` }} />
        ))}
      {icon === "fog" && (
        <>
          <path d="M24 78h62" stroke="rgba(244,241,234,.45)" strokeWidth="2" strokeLinecap="round" />
          <path d="M32 84h46" stroke="rgba(244,241,234,.28)" strokeWidth="2" strokeLinecap="round" />
        </>
      )}
      {storm && <path className="bolt" d="M62 58 L54 74 H62 L56 88 L76 68 H66 L72 58 Z" fill="#ffe08a" />}
    </svg>
  );
}

export function WeatherPanel({
  tempC,
  icon,
  label,
  city,
  night,
  panchang,
  index = 2,
  className = "",
}: {
  tempC: number | null;
  icon: WeatherIconName;
  label: string;
  city: string;
  night: boolean;
  panchang: Panchang;
  index?: number;
  className?: string;
}) {
  const gid = useId().replace(/:/g, "");
  const temp = tempC == null ? null : Math.round(tempC);
  return (
    <section className={`card wxcard enter ${className}`} style={{ ["--i" as string]: index } as CSSProperties} data-city={city}>
      <div className="cardhead">
        <span className="label">Weather</span>
        <span className="livedot">
          <i />
          Live
        </span>
      </div>
      <div className="wx">
        <WeatherArt icon={icon} night={night} gid={gid} />
        <div className="min-w-0">
          <div className="temp">
            {temp != null ? temp : "—"}
            <small>°C</small>
          </div>
          <div className="wxdesc">
            <span className="sr-only">{label}</span>
            {label} · {city}
          </div>
        </div>
      </div>
      <div className="panch" title={panchang.endsAt ? `${panchang.tithi} ends ${panchang.endsAt}` : panchang.label} data-panchang>
        <LotusDiya />
        <div className="min-w-0">
          <div className="panch-t">
            {panchang.paksha} Paksha · {panchang.tithi}
          </div>
          <div className="panch-s">
            {panchang.vara}
            {panchang.endsAt ? ` · ends ${panchang.endsAt}` : ""}
          </div>
        </div>
      </div>
    </section>
  );
}
