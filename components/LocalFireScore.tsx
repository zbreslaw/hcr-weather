"use client";

import { fmt } from "@/lib/utils/format";
import { formatHoursSinceRain, fosbergIndex, type FireScoreClass } from "@/lib/utils/fire";

type Props = {
  tempF?: number | null;
  humidity?: number | null;
  windMph?: number | null;
  hoursSinceRain?: number | null;
};

function scoreClassName(label: FireScoreClass) {
  return `localFireScoreValue localFireScoreValue--${label.toLowerCase()}`;
}

export default function LocalFireScore({ tempF, humidity, windMph, hoursSinceRain }: Props) {
  const score =
    tempF == null || humidity == null || windMph == null ? null : fosbergIndex(tempF, humidity, windMph);
  const rainLabel =
    hoursSinceRain === undefined ? null : hoursSinceRain == null ? "no rain recorded" : formatHoursSinceRain(hoursSinceRain);

  return (
    <div className="localFireScore">
      <div className="localFireScoreRow">
        <span className="localFireScoreLabel">Local fire score</span>
        {score ? (
          <span className={scoreClassName(score.label)}>
            {score.label} · {Math.round(score.index)}
          </span>
        ) : (
          <span className="localFireScoreValue">—</span>
        )}
      </div>
      {score ? (
        <div className="localFireScoreDetail">
          {fmt(tempF, "°F")} · {fmt(humidity, "% RH")} · {fmt(windMph, " mph")}
          {rainLabel ? ` · ${rainLabel}` : ""}
        </div>
      ) : null}
    </div>
  );
}
