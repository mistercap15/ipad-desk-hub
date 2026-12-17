import * as Astronomy from "astronomy-engine";
import { PUNE } from "@/lib/types";
import { clockParts, istParts } from "@/lib/time";

const TITHIS = [
  "Pratipada",
  "Dwitiya",
  "Tritiya",
  "Chaturthi",
  "Panchami",
  "Shashthi",
  "Saptami",
  "Ashtami",
  "Navami",
  "Dashami",
  "Ekadashi",
  "Dwadashi",
  "Trayodashi",
  "Chaturdashi",
  "Purnima",
  "Pratipada",
  "Dwitiya",
  "Tritiya",
  "Chaturthi",
  "Panchami",
  "Shashthi",
  "Saptami",
  "Ashtami",
  "Navami",
  "Dashami",
  "Ekadashi",
  "Dwadashi",
  "Trayodashi",
  "Chaturdashi",
  "Amavasya",
] as const;

const VARAS = [
  "Ravivara",
  "Somavara",
  "Mangalavara",
  "Budhavara",
  "Guruvara",
  "Shukravara",
  "Shanivara",
] as const;

type Place = { latitude: number; longitude: number; elevationM?: number };

export type Panchang = {
  paksha: "Shukla" | "Krishna";
  tithi: string;
  vara: string;
  label: string;
  endsAt: string | null;
  elongation: number;
};

/**
 * Hindu tithi from the geocentric ecliptic elongation of the Moon from the Sun.
 * 0° is amavasya (new moon) and each tithi spans 12°. The ayanamsha cancels
 * because tithi depends only on the difference of longitudes.
 * Vara changes at local sunrise, not at civil midnight.
 */
export function computePanchang(date: Date, place: Place = PUNE): Panchang {
  const elongation = normalize(Astronomy.MoonPhase(date));
  const index = Math.floor(elongation / 12) % 30;
  const paksha: Panchang["paksha"] = index < 15 ? "Shukla" : "Krishna";
  const tithi = TITHIS[index] ?? "Pratipada";
  const vara = varaAt(date, place);
  return {
    paksha,
    tithi,
    vara,
    label: `${paksha} Paksha ${tithi} · ${vara}`,
    endsAt: tithiEndsAt(date, elongation),
    elongation,
  };
}

function varaAt(date: Date, place: Place): string {
  const parts = istParts(date);
  const midnightUtc = Date.UTC(parts.year, parts.month - 1, parts.day, 0, 0, 0) - 5.5 * 60 * 60 * 1000;
  const searchFrom = new Date(midnightUtc - 3 * 60 * 60 * 1000);
  let weekday = parts.weekday;
  const observer = new Astronomy.Observer(place.latitude, place.longitude, place.elevationM ?? 0);
  try {
    const rise = Astronomy.SearchRiseSet(Astronomy.Body.Sun, observer, +1, searchFrom, 1.5);
    if (rise && date.getTime() < rise.date.getTime()) {
      weekday = (weekday + 6) % 7;
    }
  } catch {
    // Civil weekday remains the fallback if a sunrise root cannot be found.
  }
  return VARAS[weekday] ?? "Ravivara";
}

function tithiEndsAt(date: Date, elongation: number): string | null {
  const next = ((Math.floor(elongation / 12) + 1) * 12) % 360;
  try {
    const end = Astronomy.SearchMoonPhase(next, date, 2);
    if (!end) return null;
    const clock = clockParts(end.date);
    return `${clock.hh}:${clock.mm} IST`;
  } catch {
    return null;
  }
}

function normalize(deg: number): number {
  return ((deg % 360) + 360) % 360;
}
