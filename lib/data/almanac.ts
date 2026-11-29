import type { ChillSeason } from "../utils/chill";
import type { MonthSummary, YearFacts } from "../utils/almanac-year";
import type { GrowingSeason } from "../utils/season";

export const WIND_DIRS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"] as const;

export type WindDir = (typeof WIND_DIRS)[number];

export type WindRoseBin = {
  dir: WindDir;
  hours: number;
  avgMph: number;
};

export type WindHeatCell = {
  month: number;
  hour: number;
  avgMph: number;
  hours: number;
};

export type TempHeatCell = {
  month: number;
  hour: number;
  avgF: number;
  hours: number;
};

export type { GrowingSeason } from "../utils/season";
export type { ChillSeason } from "../utils/chill";
export type { MonthSummary, YearFacts } from "../utils/almanac-year";

export type AlmanacWind = {
  from: string | null;
  to: string | null;
  timeZone: string;
  calmHours: number;
  rose: WindRoseBin[];
  heatmap: WindHeatCell[];
  tempHeatmap: TempHeatCell[];
  seasons: GrowingSeason[];
  chill: ChillSeason[];
  months: MonthSummary[];
  facts: YearFacts;
};

export function stationTimeZone() {
  const tz = process.env.NEXT_PUBLIC_STATION_TIMEZONE || "America/Los_Angeles";
  try {
    Intl.DateTimeFormat("en-US", { timeZone: tz });
    return tz;
  } catch {
    return "America/Los_Angeles";
  }
}

export const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December"
] as const;
