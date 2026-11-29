import { stationTimeZone, WIND_DIRS, type AlmanacWind, type TempHeatCell, type WindDir, type WindHeatCell, type WindRoseBin } from "./almanac";
import type { WeatherObs } from "./types";
import type { WeatherProvider } from "./provider";
import { monthSummaries, yearFacts, type AlmanacDay } from "../utils/almanac-year";
import { chillSeasons, type ChillHourRow } from "../utils/chill";
import { growingSeasons, type DailyTemp } from "../utils/season";
import { Pool } from "pg";

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.PGSSL === "true" ? { rejectUnauthorized: false } : undefined
});

export class PostgresProvider implements WeatherProvider {
  async latest(): Promise<WeatherObs> {
    const q = `
      select time, tempf, dewpointf, humidity, baromrelin, windspeedmph, windgustmph, winddir,
             dailyrainin, solarradiation, uv
      from observations
      order by time desc
      limit 1
    `;
    const { rows } = await pool.query(q);
    if (!rows.length) throw new Error("No observations in DB");
    return rowToObs(rows[0]);
  }

  async range(from: Date, to: Date): Promise<WeatherObs[]> {
    const spanMs = Math.max(0, to.getTime() - from.getTime());
    const dayMs = 24 * 60 * 60 * 1000;
    let table = "observations";
    let isRollup = false;

    if (spanMs > 48 * 60 * 60 * 1000 && spanMs <= 7 * dayMs) {
      table = "observations_5m";
      isRollup = true;
    } else if (spanMs > 7 * dayMs && spanMs <= 31 * dayMs) {
      table = "observations_15m";
      isRollup = true;
    } else if (spanMs > 31 * dayMs && spanMs <= 370 * dayMs) {
      table = "observations_1h";
      isRollup = true;
    } else if (spanMs > 370 * dayMs) {
      table = "observations_1d";
      isRollup = true;
    }

    const q = isRollup
      ? `
      select
        bucket as time,
        tempf_avg as tempf,
        tempf_min,
        tempf_max,
        dewpointf_avg as dewpointf,
        dewpointf_min,
        dewpointf_max,
        humidity_avg as humidity,
        humidity_min,
        humidity_max,
        baromrelin_avg as baromrelin,
        baromrelin_min,
        baromrelin_max,
        windspeedmph_avg as windspeedmph,
        windspeedmph_min,
        windspeedmph_max,
        windgustmph_max as windgustmph,
        case
          when winddir_sin_avg is null or winddir_cos_avg is null then null
          else (
            (degrees(atan2(winddir_sin_avg, winddir_cos_avg)) + 360.0) -
            360.0 * floor((degrees(atan2(winddir_sin_avg, winddir_cos_avg)) + 360.0) / 360.0)
          )
        end as winddir,
        dailyrainin_max as dailyrainin,
        solarradiation_avg as solarradiation,
        solarradiation_max,
        uv_avg as uv,
        uv_max
      from ${table}
      where bucket >= $1 and bucket <= $2
      order by bucket asc
    `
      : `
      select time, tempf, dewpointf, humidity, baromrelin, windspeedmph, windgustmph, winddir,
             dailyrainin, solarradiation, uv
      from observations
      where time >= $1 and time <= $2
      order by time asc
    `;
    const { rows } = await pool.query(q, [from.toISOString(), to.toISOString()]);
    return rows.map(rowToObs);
  }

  async almanacWind(): Promise<AlmanacWind> {
    const timeZone = stationTimeZone();
    const [span, calm, rose, heatmap, dailyTemps, freezingHours, chillHours, tempHeatmap] = await Promise.all([
      pool.query(
        `select min(bucket) as first, max(bucket) as last
         from observations_1h
         where windspeedmph_avg is not null`
      ),
      pool.query(
        `select count(*)::int as hours
         from observations_1h
         where windspeedmph_avg is not null and windspeedmph_avg < 1`
      ),
      pool.query(
        `with hours as (
           select
             windspeedmph_avg as speed,
             case
               when winddir_sin_avg is null or winddir_cos_avg is null then null
               else mod((degrees(atan2(winddir_sin_avg, winddir_cos_avg)) + 360.0)::numeric, 360)
             end as dir
           from observations_1h
           where windspeedmph_avg is not null and windspeedmph_avg >= 1
         ),
         binned as (
           select
             case
               when dir is null then null
               when dir >= 337.5 or dir < 22.5 then 'N'
               when dir < 67.5 then 'NE'
               when dir < 112.5 then 'E'
               when dir < 157.5 then 'SE'
               when dir < 202.5 then 'S'
               when dir < 247.5 then 'SW'
               when dir < 292.5 then 'W'
               else 'NW'
             end as dir,
             speed
           from hours
         )
         select dir, count(*)::int as hours, round(avg(speed)::numeric, 2) as avg_mph
         from binned
         where dir is not null
         group by dir`
      ),
      pool.query(
        `select
           extract(month from bucket at time zone $1)::int as month,
           extract(hour from bucket at time zone $1)::int as hour,
           round(avg(windspeedmph_avg)::numeric, 2) as avg_mph,
           count(*)::int as hours
         from observations_1h
         where windspeedmph_avg is not null
         group by 1, 2
         order by 1, 2`,
        [timeZone]
      ),
      pool.query(
        `select
           to_char((bucket at time zone $1)::date, 'YYYY-MM-DD') as day,
           min(tempf_min)::float8 as tmin,
           max(tempf_max)::float8 as tmax,
           max(dailyrainin_max)::float8 as rain
         from observations_1h
         group by 1
         order by 1`,
        [timeZone]
      ),
      pool.query(
        `select
           extract(year from bucket at time zone $1)::int as year,
           count(*) filter (where tempf_min <= 32)::int as freezing_hours
         from observations_1h
         where tempf_min is not null
         group by 1`,
        [timeZone]
      ),
      pool.query(
        `with hours as (
           select (bucket at time zone $1) as local_time, tempf_avg
           from observations_1h
           where tempf_avg is not null
         )
         select
           case
             when extract(month from local_time)::int >= 11 then extract(year from local_time)::int + 1
             else extract(year from local_time)::int
           end as winter_ending,
           count(*) filter (where tempf_avg > 32 and tempf_avg <= 45)::int as chill_hours,
           to_char(min(local_time)::date, 'YYYY-MM-DD') as first_day,
           to_char(max(local_time)::date, 'YYYY-MM-DD') as last_day
         from hours
         where extract(month from local_time)::int in (11, 12, 1, 2)
         group by 1
         order by 1 desc`,
        [timeZone]
      ),
      pool.query(
        `select
           extract(month from bucket at time zone $1)::int as month,
           extract(hour from bucket at time zone $1)::int as hour,
           round(avg(tempf_avg)::numeric, 2) as avg_f,
           count(*)::int as hours
         from observations_1h
         where tempf_avg is not null
         group by 1, 2
         order by 1, 2`,
        [timeZone]
      )
    ]);

    const first = span.rows[0]?.first ? new Date(span.rows[0].first) : null;
    const last = span.rows[0]?.last ? new Date(span.rows[0].last) : null;
    const byDir = new Map<string, WindRoseBin>();
    for (const row of rose.rows) {
      if (!WIND_DIRS.includes(row.dir)) continue;
      byDir.set(row.dir, {
        dir: row.dir as WindDir,
        hours: Number(row.hours),
        avgMph: Number(row.avg_mph)
      });
    }

    const days: AlmanacDay[] = dailyTemps.rows.map((row) => ({
      day: String(row.day),
      tmin: finiteNumber(row.tmin),
      tmax: finiteNumber(row.tmax),
      rain: finiteNumber(row.rain)
    }));
    const tempDays: DailyTemp[] = days.flatMap((day) =>
      day.tmin == null || day.tmax == null ? [] : [{ day: day.day, tmin: day.tmin, tmax: day.tmax }]
    );
    const hoursByYear = new Map<number, number>();
    for (const row of freezingHours.rows) {
      hoursByYear.set(Number(row.year), Number(row.freezing_hours));
    }
    const chillRows: ChillHourRow[] = chillHours.rows.map((row) => ({
      winterEnding: Number(row.winter_ending),
      chillHours: Number(row.chill_hours),
      firstDay: String(row.first_day),
      lastDay: String(row.last_day)
    }));
    const recordEnd = days.length ? days[days.length - 1].day : null;

    return {
      from: first && !Number.isNaN(first.getTime()) ? first.toISOString() : null,
      to: last && !Number.isNaN(last.getTime()) ? last.toISOString() : null,
      timeZone,
      calmHours: Number(calm.rows[0]?.hours ?? 0),
      rose: WIND_DIRS.map((dir) => byDir.get(dir) ?? { dir, hours: 0, avgMph: 0 }),
      heatmap: heatmap.rows.map(
        (row): WindHeatCell => ({
          month: Number(row.month),
          hour: Number(row.hour),
          avgMph: Number(row.avg_mph),
          hours: Number(row.hours)
        })
      ),
      tempHeatmap: tempHeatmap.rows.map(
        (row): TempHeatCell => ({
          month: Number(row.month),
          hour: Number(row.hour),
          avgF: Number(row.avg_f),
          hours: Number(row.hours)
        })
      ),
      seasons: growingSeasons(tempDays, hoursByYear),
      chill: chillSeasons(chillRows, recordEnd),
      months: monthSummaries(days),
      facts: yearFacts(days)
    };
  }
}

function finiteNumber(value: unknown): number | null {
  if (value == null) return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function rowToObs(r: any): WeatherObs {
  return {
    time: new Date(r.time).toISOString(),
    tempf: r.tempf,
    tempfMin: r.tempf_min ?? null,
    tempfMax: r.tempf_max ?? null,
    dewpointf: r.dewpointf,
    dewpointfMin: r.dewpointf_min ?? null,
    dewpointfMax: r.dewpointf_max ?? null,
    humidity: r.humidity,
    humidityMin: r.humidity_min ?? null,
    humidityMax: r.humidity_max ?? null,
    baromrelin: r.baromrelin,
    baromrelinMin: r.baromrelin_min ?? null,
    baromrelinMax: r.baromrelin_max ?? null,
    windspeedmph: r.windspeedmph,
    windspeedmphMin: r.windspeedmph_min ?? null,
    windspeedmphMax: r.windspeedmph_max ?? null,
    windgustmph: r.windgustmph,
    winddir: r.winddir,
    dailyrainin: r.dailyrainin,
    solarradiation: r.solarradiation,
    solarradiationMax: r.solarradiation_max ?? null,
    uv: r.uv,
    uvMax: r.uv_max ?? null
  };
}
