"use client";

import { WIND_DIRS, type WindRoseBin } from "@/lib/data/almanac";
import { fmt } from "@/lib/utils/format";

type Props = {
  rose: WindRoseBin[];
  calmHours: number;
};

const SIZE = 280;
const CENTER = SIZE / 2;
const INNER_RADIUS = 34;
const OUTER_MAX = 108;

function point(radius: number, compassDeg: number) {
  const rad = ((compassDeg - 90) * Math.PI) / 180;
  return {
    x: CENTER + radius * Math.cos(rad),
    y: CENTER + radius * Math.sin(rad)
  };
}

function sector(outer: number, startDeg: number, endDeg: number) {
  const outerStart = point(outer, startDeg);
  const outerEnd = point(outer, endDeg);
  const innerEnd = point(INNER_RADIUS, endDeg);
  const innerStart = point(INNER_RADIUS, startDeg);
  return [
    `M ${outerStart.x} ${outerStart.y}`,
    `A ${outer} ${outer} 0 0 1 ${outerEnd.x} ${outerEnd.y}`,
    `L ${innerEnd.x} ${innerEnd.y}`,
    `A ${INNER_RADIUS} ${INNER_RADIUS} 0 0 0 ${innerStart.x} ${innerStart.y}`,
    "Z"
  ].join(" ");
}

export default function WindRose({ rose, calmHours }: Props) {
  const byDir = new Map(rose.map((bin) => [bin.dir, bin]));
  const breezyHours = rose.reduce((sum, bin) => sum + bin.hours, 0);
  const totalHours = breezyHours + calmHours;
  const maxHours = Math.max(...rose.map((bin) => bin.hours), 1);
  const calmPct = totalHours > 0 ? Math.round((calmHours / totalHours) * 100) : 0;

  return (
    <div className="windRoseLayout">
      <svg className="windRose" viewBox={`0 0 ${SIZE} ${SIZE}`} role="img" aria-label="Wind rose for the full station record">
        {[0.25, 0.5, 0.75, 1].map((step) => (
          <circle
            key={step}
            cx={CENTER}
            cy={CENTER}
            r={INNER_RADIUS + (OUTER_MAX - INNER_RADIUS) * step}
            fill="none"
            stroke="rgba(255, 255, 255, 0.08)"
          />
        ))}
        {WIND_DIRS.map((dir) => {
          const bin = byDir.get(dir);
          const hours = bin?.hours ?? 0;
          if (hours <= 0) return null;
          const center = WIND_DIRS.indexOf(dir) * 45;
          const outer = INNER_RADIUS + (hours / maxHours) * (OUTER_MAX - INNER_RADIUS);
          return (
            <path
              key={dir}
              d={sector(outer, center - 22.5, center + 22.5)}
              fill="rgba(96, 165, 250, 0.85)"
              stroke="rgba(11, 15, 20, 0.65)"
              strokeWidth="1"
            />
          );
        })}
        <circle cx={CENTER} cy={CENTER} r="28" fill="#121826" stroke="rgba(255, 255, 255, 0.08)" />
        <text x={CENTER} y={CENTER - 2} textAnchor="middle" className="windRoseCalm">
          {calmPct}%
        </text>
        <text x={CENTER} y={CENTER + 12} textAnchor="middle" className="windRoseCalmLabel">
          calm
        </text>
        {["N", "E", "S", "W"].map((dir, index) => {
          const label = point(OUTER_MAX + 16, index * 90);
          return (
            <text key={dir} x={label.x} y={label.y} textAnchor="middle" dominantBaseline="middle" className="windRoseDir">
              {dir}
            </text>
          );
        })}
      </svg>
      <div className="windRoseList">
        {WIND_DIRS.map((dir) => {
          const bin = byDir.get(dir);
          const hours = bin?.hours ?? 0;
          const pct = breezyHours > 0 ? Math.round((hours / breezyHours) * 100) : 0;
          return (
            <div className="windRoseRow" key={dir}>
              <span className="windRoseRowDir">{dir}</span>
              <span>{pct}%</span>
              <span className="muted">{hours > 0 ? fmt(bin?.avgMph, " mph") : "—"}</span>
            </div>
          );
        })}
        <div className="muted">Share of hours averaging at least 1 mph. The center is calmer hours.</div>
      </div>
    </div>
  );
}
