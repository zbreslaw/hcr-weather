import type { WeatherObs } from "@/lib/data/types";

export type WaterYearRain = {
  beforeToday: number | null;
  lastYear: number | null;
};

function startOfLocalDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/** October 1 that opens the water year containing `date`. */
export function waterYearStart(date: Date) {
  const year = date.getMonth() >= 9 ? date.getFullYear() : date.getFullYear() - 1;
  return new Date(year, 9, 1);
}

export function sameCalendarDayLastYear(date: Date) {
  const shifted = new Date(date.getFullYear() - 1, date.getMonth(), date.getDate());
  if (shifted.getMonth() !== date.getMonth()) shifted.setDate(0);
  return startOfLocalDay(shifted);
}

/**
 * Sum of each local day's rain from `from` through `through`.
 * Ambient's `dailyrainin` is a counter that resets at midnight, so the day's
 * total is the max reading that day. `hourCap` limits the final day to readings
 * at or before that local hour, for a same-time comparison.
 * Returns null when the window has no rain readings.
 */
export function sumDailyRain(
  series: WeatherObs[],
  from: Date,
  through: Date,
  hourCap: number | null
): number | null {
  const fromMs = startOfLocalDay(from).getTime();
  const throughMs = startOfLocalDay(through).getTime();
  const maxByDay = new Map<number, number>();

  for (const entry of series) {
    if (entry.dailyrainin == null || Number.isNaN(entry.dailyrainin)) continue;
    const time = new Date(entry.time);
    if (Number.isNaN(time.getTime())) continue;
    const day = startOfLocalDay(time).getTime();
    if (day < fromMs || day > throughMs) continue;
    if (hourCap != null && day === throughMs && time.getHours() > hourCap) continue;
    const prev = maxByDay.get(day);
    if (prev == null || entry.dailyrainin > prev) maxByDay.set(day, entry.dailyrainin);
  }

  if (maxByDay.size === 0) return null;
  let total = 0;
  for (const value of maxByDay.values()) total += value;
  return total;
}

export function waterYearRain(current: WeatherObs[], prior: WeatherObs[], now: Date): WaterYearRain {
  const yearStart = waterYearStart(now);
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  const priorDay = sameCalendarDayLastYear(now);
  const priorStart = waterYearStart(priorDay);
  const beforeToday =
    yesterday.getTime() < yearStart.getTime()
      ? null
      : sumDailyRain(current, yearStart, yesterday, null);

  return {
    beforeToday,
    lastYear: sumDailyRain(prior, priorStart, priorDay, now.getHours())
  };
}

const RAIN_DAY_IN = 0.01;

/** Hours since `dailyrainin` last rose by at least 0.01 in. Null when the series never does. */
export function hoursSinceRain(series: WeatherObs[], ref: Date): number | null {
  const points = series
    .filter((entry) => entry.dailyrainin != null && !Number.isNaN(entry.dailyrainin))
    .map((entry) => ({ time: new Date(entry.time), rain: entry.dailyrainin as number }))
    .filter((entry) => !Number.isNaN(entry.time.getTime()))
    .sort((a, b) => a.time.getTime() - b.time.getTime());

  let lastRain: number | null = null;
  let prevDay: string | null = null;
  let prevRain = 0;

  for (const point of points) {
    const day = point.time.toDateString();
    const reset = day !== prevDay || point.rain + 0.0001 < prevRain;
    const rose = point.rain - (reset ? 0 : prevRain);
    if (rose >= RAIN_DAY_IN) lastRain = point.time.getTime();
    prevDay = day;
    prevRain = point.rain;
  }

  if (lastRain == null) return null;
  return Math.max(0, (ref.getTime() - lastRain) / 3_600_000);
}

export function waterYearTotal(beforeToday: number | null, todayRain: number | null | undefined) {
  const today = todayRain == null || Number.isNaN(todayRain) ? null : todayRain;
  if (beforeToday == null && today == null) return null;
  return (beforeToday ?? 0) + (today ?? 0);
}
