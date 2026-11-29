const RAIN_DAY_IN = 0.01;

export type AlmanacDay = {
  day: string;
  tmin: number | null;
  tmax: number | null;
  rain: number | null;
};

export type MonthSummary = {
  year: number;
  month: number;
  days: number;
  avgLowF: number | null;
  avgHighF: number | null;
  rainIn: number | null;
};

export type ThresholdYear = {
  year: number;
  f70: string | null;
  f80: string | null;
  f90: string | null;
};

export type ExtremeDay = {
  day: string;
  value: number;
};

export type DrySpell = {
  days: number;
  from: string;
  to: string;
};

export type YearFacts = {
  thresholds: ThresholdYear[];
  hottest: ExtremeDay | null;
  coldest: ExtremeDay | null;
  wettest: ExtremeDay | null;
  longestDrySpell: DrySpell | null;
};

function mean(values: number[]) {
  if (!values.length) return null;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function addDays(iso: string, amount: number) {
  const [year, month, day] = iso.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + amount));
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function monthSummaries(days: AlmanacDay[]): MonthSummary[] {
  const groups = new Map<string, AlmanacDay[]>();
  for (const day of days) {
    const key = day.day.slice(0, 7);
    const list = groups.get(key) ?? [];
    list.push(day);
    groups.set(key, list);
  }

  return [...groups.keys()].sort().map((key) => {
    const list = groups.get(key) ?? [];
    const lows = list.flatMap((day) => (day.tmin == null ? [] : [day.tmin]));
    const highs = list.flatMap((day) => (day.tmax == null ? [] : [day.tmax]));
    const rains = list.flatMap((day) => (day.rain == null ? [] : [day.rain]));
    const rain = rains.reduce((sum, value) => sum + value, 0);
    return {
      year: Number(key.slice(0, 4)),
      month: Number(key.slice(5, 7)),
      days: list.length,
      avgLowF: mean(lows),
      avgHighF: mean(highs),
      rainIn: rains.length ? rain : null
    };
  });
}

/** First 70/80/90°F highs for years that include summer, plus record extremes and the longest dry spell. */
export function yearFacts(days: AlmanacDay[]): YearFacts {
  const sorted = [...days].sort((a, b) => a.day.localeCompare(b.day));
  const byYear = new Map<number, AlmanacDay[]>();
  let hottest: ExtremeDay | null = null;
  let coldest: ExtremeDay | null = null;
  let wettest: ExtremeDay | null = null;

  for (const day of sorted) {
    const year = Number(day.day.slice(0, 4));
    const list = byYear.get(year) ?? [];
    list.push(day);
    byYear.set(year, list);
    if (day.tmax != null && (hottest == null || day.tmax > hottest.value)) hottest = { day: day.day, value: day.tmax };
    if (day.tmin != null && (coldest == null || day.tmin < coldest.value)) coldest = { day: day.day, value: day.tmin };
    if (day.rain != null && (wettest == null || day.rain > wettest.value)) wettest = { day: day.day, value: day.rain };
  }

  const thresholds: ThresholdYear[] = [];
  for (const year of [...byYear.keys()].sort((a, b) => b - a)) {
    const yearDays = byYear.get(year) ?? [];
    const coversSummer = yearDays.some((day) => {
      const month = Number(day.day.slice(5, 7));
      return month >= 5 && month <= 9;
    });
    if (!coversSummer) continue;
    const firstAt = (mark: number) => yearDays.find((day) => day.tmax != null && day.tmax >= mark)?.day ?? null;
    thresholds.push({ year, f70: firstAt(70), f80: firstAt(80), f90: firstAt(90) });
  }

  let best: DrySpell | null = null;
  let runFrom: string | null = null;
  let runTo: string | null = null;
  let runDays = 0;

  const closeRun = () => {
    if (runFrom && runTo && runDays > 0 && (best == null || runDays > best.days)) {
      best = { days: runDays, from: runFrom, to: runTo };
    }
    runFrom = null;
    runTo = null;
    runDays = 0;
  };

  for (const day of sorted) {
    const dry = day.rain != null && day.rain < RAIN_DAY_IN;
    const consecutive = runTo != null && day.day === addDays(runTo, 1);
    if (dry && (runTo == null || consecutive)) {
      if (runFrom == null) runFrom = day.day;
      runTo = day.day;
      runDays += 1;
    } else if (dry) {
      closeRun();
      runFrom = day.day;
      runTo = day.day;
      runDays = 1;
    } else {
      closeRun();
    }
  }
  closeRun();

  return { thresholds, hottest, coldest, wettest, longestDrySpell: best };
}
