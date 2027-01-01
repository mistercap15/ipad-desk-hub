const inr = new Intl.NumberFormat("en-IN", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatInr(value: number | null, digits: number): string {
  if (value == null || !Number.isFinite(value)) return "—";
  return new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
}

export function formatLevels(value: number): string {
  if (!Number.isFinite(value)) return "—";
  return inr.format(value);
}

export function formatMove(value: number | null, digits: number): string {
  if (value == null || !Number.isFinite(value)) return "—";
  const abs = formatInr(Math.abs(value), digits);
  if (value > 0) return `+${abs}`;
  if (value < 0) return `−${abs}`;
  return abs;
}

export function formatPct(value: number | null, digits = 2): string {
  if (value == null || !Number.isFinite(value)) return "—";
  const abs = Math.abs(value).toFixed(digits);
  if (value > 0) return `+${abs}%`;
  if (value < 0) return `−${abs}%`;
  return `${abs}%`;
}

export function formatPctAbs(value: number | null, digits = 2): string {
  if (value == null || !Number.isFinite(value)) return "—";
  return `${Math.abs(value).toFixed(digits)}%`;
}

export function formatDuration(seconds: number): string {
  const total = Math.max(0, Math.round(seconds));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function rangePercent(price: number | null, stop: number, target: number): number | null {
  if (price == null || !Number.isFinite(price)) return null;
  if (!Number.isFinite(stop) || !Number.isFinite(target) || target === stop) return null;
  const raw = ((price - stop) / (target - stop)) * 100;
  return Math.max(0, Math.min(100, raw));
}

export function signOf(value: number | null): "up" | "down" | "flat" {
  if (value == null || !Number.isFinite(value) || value === 0) return "flat";
  return value > 0 ? "up" : "down";
}
