export type FireScoreClass = "Low" | "Moderate" | "High" | "Extreme";

export type LocalFireScore = {
  index: number;
  label: FireScoreClass;
};

/**
 * Fosberg Fire Weather Index, capped at 100.
 * Temperature is °F, humidity is percent, wind is mph.
 * It describes fine-fuel weather at one moment: dry air and wind raise it, and it has no memory of rain.
 */
export function fosbergIndex(tempF: number, humidityPct: number, windMph: number): LocalFireScore | null {
  if (![tempF, humidityPct, windMph].every((value) => Number.isFinite(value))) return null;

  const humidity = Math.min(100, Math.max(0, humidityPct));
  const wind = Math.max(0, windMph);
  let moisture: number;
  if (humidity < 10) {
    moisture = 0.03229 + 0.281073 * humidity - 0.000578 * humidity * tempF;
  } else if (humidity <= 50) {
    moisture = 2.22749 + 0.160107 * humidity - 0.01478 * tempF;
  } else {
    moisture = 21.0606 + 0.005565 * humidity * humidity - 0.00035 * humidity * tempF - 0.483199 * humidity;
  }

  const ratio = Math.min(1, Math.max(0, moisture / 30));
  const damping = 1 - 2 * ratio + 1.5 * ratio * ratio - 0.5 * ratio * ratio * ratio;
  const raw = (damping * Math.sqrt(1 + wind * wind)) / 0.3002;
  const index = Math.min(100, Math.max(0, raw));

  return { index, label: fosbergClass(index) };
}

export function fosbergClass(index: number): FireScoreClass {
  if (index < 30) return "Low";
  if (index < 50) return "Moderate";
  if (index < 75) return "High";
  return "Extreme";
}

export function formatHoursSinceRain(hours: number) {
  if (hours < 1) return "rain this hour";
  if (hours < 48) return `rain ${Math.round(hours)}h ago`;
  const days = Math.round(hours / 24);
  return `rain ${days}d ago`;
}
