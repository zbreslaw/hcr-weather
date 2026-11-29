export const FREEZE_F = 32;
export const HARD_FREEZE_F = 28;
export const DEGREE_DAY_BASE_F = 50;

export type DailyTemp = {
  day: string;
  tmin: number;
  tmax: number;
};

export type GrowingSeason = {
  year: number;
  lastSpringFrost: string | null;
  lastSpringMinF: number | null;
  lastSpringHardFreeze: string | null;
  lastSpringHardMinF: number | null;
  firstFallFrost: string | null;
  firstFallMinF: number | null;
  firstFallHardFreeze: string | null;
  firstFallHardMinF: number | null;
  frostFreeDays: number | null;
  growingDegreeDays: number | null;
  degreeDayBaseF: number;
  freezeNights: number;
  freezingHours: number;
  inProgress: boolean;
  yearComplete: boolean;
};

function daysBetween(start: string, end: string) {
  const [startYear, startMonth, startDay] = start.split("-").map(Number);
  const [endYear, endMonth, endDay] = end.split("-").map(Number);
  const ms = Date.UTC(endYear, endMonth - 1, endDay) - Date.UTC(startYear, startMonth - 1, startDay);
  return Math.round(ms / 86_400_000);
}

function degreeDays(day: DailyTemp) {
  return Math.max(0, (day.tmax + day.tmin) / 2 - DEGREE_DAY_BASE_F);
}

/** Seasons for years that include May through September. Spring ends July 1. */
export function growingSeasons(days: DailyTemp[], freezingHoursByYear: Map<number, number>): GrowingSeason[] {
  const byYear = new Map<number, DailyTemp[]>();
  for (const day of days) {
    const year = Number(day.day.slice(0, 4));
    const list = byYear.get(year) ?? [];
    list.push(day);
    byYear.set(year, list);
  }

  const recordEnd = days.reduce((latest, day) => (day.day > latest ? day.day : latest), "");
  const seasons: GrowingSeason[] = [];
  for (const year of [...byYear.keys()].sort((a, b) => b - a)) {
    const yearDays = byYear.get(year) ?? [];
    const coversSummer = yearDays.some((day) => {
      const month = Number(day.day.slice(5, 7));
      return month >= 5 && month <= 9;
    });
    if (!coversSummer) continue;

    const springEnd = `${year}-07-01`;
    const springFreezes = yearDays.filter((day) => day.day <= springEnd && day.tmin <= FREEZE_F);
    const fallFreezes = yearDays.filter((day) => day.day > springEnd && day.tmin <= FREEZE_F);
    const springHard = yearDays.filter((day) => day.day <= springEnd && day.tmin <= HARD_FREEZE_F);
    const fallHard = yearDays.filter((day) => day.day > springEnd && day.tmin <= HARD_FREEZE_F);
    const lastSpring = springFreezes.length ? springFreezes[springFreezes.length - 1] : null;
    const firstFall = fallFreezes[0] ?? null;
    const lastSpringHard = springHard.length ? springHard[springHard.length - 1] : null;
    const firstFallHard = fallHard[0] ?? null;
    const latest = yearDays[yearDays.length - 1];
    const inProgress = firstFall == null;

    let growingDegreeDays: number | null = null;
    if (lastSpring) {
      const end = firstFall?.day ?? latest.day;
      let sum = 0;
      for (const day of yearDays) {
        const afterSpring = day.day > lastSpring.day;
        const beforeFall = firstFall ? day.day < firstFall.day : day.day <= end;
        if (afterSpring && beforeFall) sum += degreeDays(day);
      }
      growingDegreeDays = Math.round(sum);
    }

    seasons.push({
      year,
      lastSpringFrost: lastSpring?.day ?? null,
      lastSpringMinF: lastSpring?.tmin ?? null,
      lastSpringHardFreeze: lastSpringHard?.day ?? null,
      lastSpringHardMinF: lastSpringHard?.tmin ?? null,
      firstFallFrost: firstFall?.day ?? null,
      firstFallMinF: firstFall?.tmin ?? null,
      firstFallHardFreeze: firstFallHard?.day ?? null,
      firstFallHardMinF: firstFallHard?.tmin ?? null,
      frostFreeDays: lastSpring && firstFall ? daysBetween(lastSpring.day, firstFall.day) : null,
      growingDegreeDays,
      degreeDayBaseF: DEGREE_DAY_BASE_F,
      freezeNights: yearDays.filter((day) => day.tmin <= FREEZE_F).length,
      freezingHours: freezingHoursByYear.get(year) ?? 0,
      inProgress,
      yearComplete: recordEnd >= `${year}-12-31`
    });
  }

  return seasons;
}
