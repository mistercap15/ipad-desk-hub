import type { ReactNode } from "react";
import type { WeatherIconName } from "@/lib/weather-ui";

type IconProps = { className?: string };

export function PulseIcon({ className = "h-[1.15em] w-[1.15em]" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <path d="M3 12h4l2.2-5.2L13 17l2.2-5H21" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function BarsIcon({ className = "h-[1.1em] w-[1.1em]" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <path d="M4 19V11M10 19V5M16 19v-6M22 19H2" strokeLinecap="round" />
    </svg>
  );
}

export function LayersIcon({ className = "h-[1.1em] w-[1.1em]" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <path d="M12 3.5 21 8l-9 4.5L3 8l9-4.5Z" strokeLinejoin="round" />
      <path d="M3 12.2 12 16.7l9-4.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M3 16.2 12 20.7l9-4.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function CalendarIcon({ className = "h-[1.05em] w-[1.05em]" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
      <path d="M8 3.5v3.5M16 3.5v3.5M3.5 10h17" strokeLinecap="round" />
    </svg>
  );
}

export function SunIcon({ className = "h-6 w-6" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden>
      <circle cx="12" cy="12" r="3.4" fill="currentColor" stroke="none" />
      <path d="M12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2M5.1 5.1l1.6 1.6M17.3 17.3l1.6 1.6M18.9 5.1l-1.6 1.6M6.7 17.3l-1.6 1.6" strokeLinecap="round" />
    </svg>
  );
}

export function WeatherGlyph({ name, className = "h-6 w-6" }: { name: WeatherIconName; className?: string }) {
  if (name === "sun") return <SunIcon className={className} />;
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden>
      {name === "partly" && (
        <>
          <circle cx="8" cy="8" r="2.3" fill="currentColor" stroke="none" />
          <path d="M8 3.4v1.3M8 11.3v1.3M3.4 8h1.3M11.3 8h1.3M4.8 4.8l.9.9M10.3 10.3l.9.9" strokeLinecap="round" />
          <path d="M9.5 17.5h7.2a3.1 3.1 0 0 0 .4-6.2 4.2 4.2 0 0 0-8.1 1.2 2.6 2.6 0 0 0 .5 5Z" strokeLinejoin="round" />
        </>
      )}
      {name === "cloud" && <path d="M7.2 17.8h8.4a3.6 3.6 0 0 0 .5-7.2 5 5 0 0 0-9.6 1.4 3 3 0 0 0 .7 5.8Z" strokeLinejoin="round" />}
      {name === "fog" && (
        <>
          <path d="M7 10.5h8.2a3.2 3.2 0 0 0 .3-6.4 4.4 4.4 0 0 0-8.4 1.1A2.7 2.7 0 0 0 7 10.5Z" strokeLinejoin="round" />
          <path d="M5 14.2h14M6.5 17.2h11M8 20.2h8" strokeLinecap="round" />
        </>
      )}
      {name === "drizzle" && (
        <>
          <path d="M7 12.2h8.3a3.3 3.3 0 0 0 .4-6.6 4.6 4.6 0 0 0-8.7 1.2A2.8 2.8 0 0 0 7 12.2Z" strokeLinejoin="round" />
          <path d="M8.5 15.2v2.2M12 15.6v2.2M15.5 15.2v2.2" strokeLinecap="round" />
        </>
      )}
      {name === "rain" && (
        <>
          <path d="M7 12.2h8.3a3.3 3.3 0 0 0 .4-6.6 4.6 4.6 0 0 0-8.7 1.2A2.8 2.8 0 0 0 7 12.2Z" strokeLinejoin="round" />
          <path d="M8 15.2 6.8 18.4M12 15.4l-1.2 3.2M16 15.2l-1.2 3.2" strokeLinecap="round" />
        </>
      )}
      {name === "snow" && (
        <>
          <path d="M7 11.8h8.3a3.3 3.3 0 0 0 .4-6.6 4.6 4.6 0 0 0-8.7 1.2A2.8 2.8 0 0 0 7 11.8Z" strokeLinejoin="round" />
          <path d="M9 16.2v2.4M8 17.4h2M15 16.2v2.4M14 17.4h2M12 19v2.2" strokeLinecap="round" />
        </>
      )}
      {name === "storm" && (
        <>
          <path d="M7 11.6h8.4a3.2 3.2 0 0 0 .3-6.4 4.5 4.5 0 0 0-8.6 1.1A2.7 2.7 0 0 0 7 11.6Z" strokeLinejoin="round" />
          <path d="M11.2 13.2 8.8 18h3.2l-1.2 3.6 4.6-5.4h-3.1l1.6-3Z" fill="currentColor" stroke="none" />
        </>
      )}
    </svg>
  );
}

export function ShieldIcon({ className = "h-5 w-5" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <path d="M12 3.2 19 6v5.4c0 4.2-2.8 7.2-7 8.9-4.2-1.7-7-4.7-7-8.9V6l7-2.8Z" strokeLinejoin="round" />
      <path d="m8.8 12.1 2.2 2.2 4.3-4.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function PharmaIcon({ className = "h-7 w-7" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
      <path d="M10 7.2h3.2a1.6 1.6 0 0 1 0 3.2H10V7.2Z" strokeLinejoin="round" />
      <path d="M11 5.2h1.2c.5 0 .8.3.8.8V7.2h-2.8V6c0-.5.3-.8.8-.8Z" />
      <path d="M9.2 10.4h4.8v7.2a1.6 1.6 0 0 1-1.6 1.6h-1.6a1.6 1.6 0 0 1-1.6-1.6v-7.2Z" />
      <path d="M11.6 13.2h.8" strokeLinecap="round" />
      <path d="M16.2 9.2c1.5-.4 3 .5 3.3 2 .3 1.6-.7 2.8-2.1 3.1" strokeLinecap="round" />
      <path d="M16.6 8c.9-1.5 2.6-1.8 3.4-.6.6.9 0 2.1-1 2.6" strokeLinecap="round" />
    </svg>
  );
}

export function ChartIcon({ className = "h-5 w-5" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <path d="M4 16.5 9 11l3.2 3.2L20 6.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M15 6.5H20V11" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function AlertIcon({ className = "h-5 w-5" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <path d="M12 4.2 20.5 19H3.5L12 4.2Z" strokeLinejoin="round" />
      <path d="M12 10v4.2" strokeLinecap="round" />
      <circle cx="12" cy="16.6" r="0.8" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function CheckCircle({ className = "h-5 w-5" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <circle cx="12" cy="12" r="8.2" />
      <path d="m8.4 12.2 2.4 2.4 4.8-5.1" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function BangCircle({ className = "h-5 w-5" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <circle cx="12" cy="12" r="8.2" />
      <path d="M12 8v5" strokeLinecap="round" />
      <circle cx="12" cy="16" r="0.8" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function ClockIcon({ className = "h-[1.05em] w-[1.05em]" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <circle cx="12" cy="12" r="8.2" />
      <path d="M12 7.8V12l2.8 2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function BoltIcon({ className = "h-3.5 w-3.5" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M13.2 2.5 4.8 13.6h6.1l-1 7.9 8.6-12.2h-6.2l.9-6.8Z" />
    </svg>
  );
}

export function ArrowIcon({ up, className = "h-3 w-3" }: { up: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden>
      {up ? <path d="M12 19V5M6.5 10.5 12 5l5.5 5.5" strokeLinecap="round" strokeLinejoin="round" /> : <path d="M12 5v14M6.5 13.5 12 19l5.5-5.5" strokeLinecap="round" strokeLinejoin="round" />}
    </svg>
  );
}

export function PlayIcon() {
  return (
    <svg viewBox="0 0 24 24" className="ml-[8%] h-[42%] w-[42%]" fill="currentColor" aria-hidden>
      <path d="M8.2 5.2v13.6L19 12 8.2 5.2Z" />
    </svg>
  );
}

export function PauseIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-[40%] w-[40%]" fill="currentColor" aria-hidden>
      <rect x="6" y="5" width="4.1" height="14" rx="1.1" />
      <rect x="13.9" y="5" width="4.1" height="14" rx="1.1" />
    </svg>
  );
}

export function ResetIcon({ className = "h-4 w-4" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <path d="M19.2 12a7.2 7.2 0 1 1-2.1-5.1" strokeLinecap="round" />
      <path d="M19.4 4.8v4.2h-4.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function ExpandIcon({ className = "h-[18px] w-[18px]" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden>
      <path d="M9 4H4v5M15 4h5v5M20 15v5h-5M4 15v5h5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function CompressIcon({ className = "h-[18px] w-[18px]" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden>
      <path d="M4 9V4h5M20 9V4h-5M20 15v5h-5M4 15v5h5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function GearIcon({ className = "h-[18px] w-[18px]" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3.2v1.8M12 19v1.8M3.2 12h1.8M19 12h1.8M5.8 5.8l1.3 1.3M16.9 16.9l1.3 1.3M18.2 5.8l-1.3 1.3M7.1 16.9l-1.3 1.3" strokeLinecap="round" />
    </svg>
  );
}

export function TomatoIcon({ className = "h-12 w-12" }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <path d="M32 18c3-6 9-8 12-6-2 4-1.5 7 .2 9 6 1.2 10 6.4 10 13.2C54.2 46 45 56 32 56S9.8 46 9.8 34.2c0-6.8 4-12 10-13.2 1.6-2 2-5 .2-9 3-2 9 0 12 6Z" fill="#f6a31e" />
      <path d="M32 20c-2.2-5.5-8-7-11-4.2" fill="none" stroke="#e08a12" strokeWidth="2" strokeLinecap="round" />
      <path d="M30 16c2-6 8-8 12-4-3 1-5 3-5.5 6" fill="#8dbe55" />
      <path d="M27 14c-1-3 1.5-5.5 4.2-5.2 1.2 2.2.4 4.6-1.4 5.6" fill="#6ea844" />
    </svg>
  );
}

export function DotsIcon({ className = "h-4 w-4" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <circle cx="6" cy="12" r="1.5" />
      <circle cx="12" cy="12" r="1.5" />
      <circle cx="18" cy="12" r="1.5" />
    </svg>
  );
}

export function IconButton({
  label,
  onClick,
  className,
  children,
}: {
  label: string;
  onClick: () => void;
  className: string;
  children: ReactNode;
}) {
  return (
    <button type="button" aria-label={label} onClick={onClick} className={className}>
      {children}
    </button>
  );
}
