export type Mode = "standby" | "wallboard" | "night";

export type TrapRisk = "LOW" | "MEDIUM" | "HIGH";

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
  pinnedMode: Mode;
  wakeLock: boolean;
  nightDim: number;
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
