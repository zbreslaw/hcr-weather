import { WIND_DIRS, type AlmanacWind } from "./almanac";
import type { WeatherObs } from "./types";
import type { WeatherProvider } from "./provider";

export class MockProvider implements WeatherProvider {
  async latest(): Promise<WeatherObs> {
    const now = new Date();
    return {
      time: now.toISOString(),
      tempf: 41 + Math.random() * 2,
      dewpointf: 38 + Math.random() * 2,
      baromrelin: 29.8 + Math.random() * 0.1,
      windspeedmph: 2 + Math.random() * 6,
      windgustmph: 5 + Math.random() * 10,
      winddir: Math.floor(Math.random() * 360),
      humidity: 70 + Math.random() * 20,
      dailyrainin: Math.random() * 0.1,
      solarradiation: Math.random() * 300,
      uv: Math.random() * 2
    };
  }

  async range(from: Date, to: Date): Promise<WeatherObs[]> {
    const points: WeatherObs[] = [];
    const stepMs = 5 * 60 * 1000; // 5 min
    for (let t = from.getTime(); t <= to.getTime(); t += stepMs) {
      points.push({
        time: new Date(t).toISOString(),
        tempf: 40 + Math.sin(t / 3.6e6) * 4 + Math.random(),
        dewpointf: 37 + Math.sin(t / 3.6e6) * 2 + Math.random(),
        baromrelin: 29.9 + Math.sin(t / 7.2e6) * 0.07 + Math.random() * 0.01,
        windspeedmph: 2 + Math.random() * 6,
        windgustmph: 5 + Math.random() * 10,
        winddir: Math.floor((t / 60000) % 360)
      });
    }
    return points;
  }

  async almanacWind(): Promise<AlmanacWind> {
    const rose = WIND_DIRS.map((dir, index) => ({
      dir,
      hours: [80, 60, 40, 160, 140, 70, 20, 30][index] ?? 0,
      avgMph: [2.4, 2.1, 2.0, 2.7, 2.8, 3.1, 2.9, 2.6][index] ?? 0
    }));
    const heatmap = [];
    for (let month = 1; month <= 12; month += 1) {
      for (let hour = 0; hour < 24; hour += 1) {
        const afternoon = Math.exp(-((hour - 14) ** 2) / 18);
        heatmap.push({
          month,
          hour,
          avgMph: Math.round((0.4 + afternoon * (1.5 + month / 12)) * 100) / 100,
          hours: month === 12 ? 6 : 30
        });
      }
    }
    return {
      from: new Date(2025, 11, 26).toISOString(),
      to: new Date().toISOString(),
      timeZone: "America/Los_Angeles",
      calmHours: 4000,
      rose,
      heatmap,
      seasons: [
        {
          year: 2026,
          lastSpringFrost: "2026-04-17",
          lastSpringMinF: 29.3,
          firstFallFrost: "2026-10-12",
          firstFallMinF: 31.1,
          frostFreeDays: 178,
          growingDegreeDays: 2247,
          degreeDayBaseF: 50,
          freezeNights: 34,
          freezingHours: 285,
          inProgress: false
        }
      ]
    };
  }
}
