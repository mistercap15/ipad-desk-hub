export type Mode = "standby" | "wallboard" | "night";

export type TrapRisk = "LOW" | "MODERATE" | "HIGH";

export type OpenCall = {
  id: string;
  symbol: string;
  yahoo: string;
  sector: string;
  entry: number;
  stopLoss: number;
  target: number;
};

export type Priority = {
  id: string;
  text: string;
  done: boolean;
};

export type LocationMode = "auto" | "manual";

export type DeskState = {
  focusSector: string;
  focusRationale: string;
  avoidSector: string;
  avoidRationale: string;
  trapRisk: TrapRisk;
  trapAlert: boolean;
  openCalls: OpenCall[];
  priorities: Priority[];
  preMarketLabel: string;
  preMarketTime: string;
  feedUrl: string;
  autoMode: boolean;
  /** Live NSE sector ranks drive focus, avoid, and trap risk. */
  autoSectors: boolean;
  pinnedMode: Mode;
  wakeLock: boolean;
  nightDim: number;
  /** Default on. Hides seconds, pauses ambient GPU motion, and uses matte cards. */
  batterySaver: boolean;
  /** When Battery Saver is on, still show HH:MM:SS and wake the clock every second. */
  showSeconds: boolean;
  /** "auto" follows GPS, then IP, then Pune. "manual" locks the city below. */
  locationMode: LocationMode;
  locationName: string;
  locationAdmin: string;
  locationLat: number;
  locationLon: number;
  locationElev: number;
};

export type CityHit = {
  name: string;
  admin: string;
  country: string;
  latitude: number;
  longitude: number;
  elevation: number;
};

export type TimerState = {
  durationSec: number;
  remainingSec: number;
  running: boolean;
  updatedAt: number;
};

export type FeedCall = {
  symbol?: string;
  yahoo?: string;
  sector?: string;
  entry?: number;
  stopLoss?: number;
  target?: number;
};

export type FeedPayload = {
  focusSector?: string;
  focusRationale?: string;
  avoidSector?: string;
  avoidRationale?: string;
  trapRisk?: TrapRisk;
  trapAlert?: boolean;
  openCalls?: FeedCall[];
  priorities?: Array<string | { text?: string; done?: boolean }>;
  preMarketLabel?: string;
  preMarketTime?: string;
};

export const PUNE = {
  name: "Pune",
  latitude: 18.5204,
  longitude: 73.8567,
  elevationM: 560,
} as const;

export const IST = "Asia/Kolkata";

export const FOCUS_SECONDS = 25 * 60;
