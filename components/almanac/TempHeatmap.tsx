"use client";

import { MONTH_NAMES, type TempHeatCell } from "@/lib/data/almanac";

type Props = {
  cells: TempHeatCell[];
  timeZone: string;
};

const HOURS = Array.from({ length: 24 }, (_, hour) => hour);
const COOL: [number, number, number] = [125, 211, 252];
const MID: [number, number, number] = [253, 230, 138];
const WARM: [number, number, number] = [251, 146, 60];

function cellKey(month: number, hour: number) {
  return `${month}-${hour}`;
}

function mix(from: [number, number, number], to: [number, number, number], t: number) {
  const rgb = from.map((channel, index) => Math.round(channel + (to[index] - channel) * t));
  return `rgb(${rgb.join(", ")})`;
}

function tempColor(t: number) {
  const clamped = Math.min(1, Math.max(0, t));
  if (clamped < 0.5) return mix(COOL, MID, clamped / 0.5);
  return mix(MID, WARM, (clamped - 0.5) / 0.5);
}

function thinMonths(cells: TempHeatCell[]) {
  const hoursByMonth = new Map<number, number>();
  for (const cell of cells) {
    hoursByMonth.set(cell.month, (hoursByMonth.get(cell.month) ?? 0) + cell.hours);
  }
  return [...hoursByMonth.entries()]
    .filter(([, hours]) => hours / 24 < 20)
    .map(([month, hours]) => `${MONTH_NAMES[month - 1]} is about ${Math.max(1, Math.round(hours / 24))} days`);
}

export default function TempHeatmap({ cells, timeZone }: Props) {
  const byKey = new Map(cells.map((cell) => [cellKey(cell.month, cell.hour), cell]));
  const min = cells.reduce((low, cell) => Math.min(low, cell.avgF), Number.POSITIVE_INFINITY);
  const max = cells.reduce((high, cell) => Math.max(high, cell.avgF), Number.NEGATIVE_INFINITY);
  const span = max - min;
  const notes = thinMonths(cells);

  return (
    <div className="windHeatmapBlock">
      <div className="windHeatmapWrap">
        <table className="windHeatmap">
          <thead>
            <tr>
              <th scope="col" />
              {HOURS.map((hour) => (
                <th key={hour} scope="col">
                  {hour % 6 === 0 ? hour : ""}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {MONTH_NAMES.map((name, index) => {
              const month = index + 1;
              return (
                <tr key={name}>
                  <th scope="row">{name.slice(0, 3)}</th>
                  {HOURS.map((hour) => {
                    const cell = byKey.get(cellKey(month, hour));
                    const title = cell
                      ? `${name} ${hour}:00, ${cell.avgF.toFixed(1)}°F, ${cell.hours} hours`
                      : `${name} ${hour}:00, no data`;
                    const t = cell && span > 0 ? (cell.avgF - min) / span : cell ? 0.5 : null;
                    return (
                      <td key={hour} title={title} style={t == null ? undefined : { background: tempColor(t) }} />
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="windHeatmapLegend">
        <span>{Number.isFinite(min) ? `${min.toFixed(1)}°F` : "—"}</span>
        <span className="tempHeatmapScale" aria-hidden="true" />
        <span>{Number.isFinite(max) ? `${max.toFixed(1)}°F` : "—"}</span>
      </div>
      <div className="muted seasonNote">
        Average temperature for each hour of the day, in {timeZone.replaceAll("_", " ")}.
        {notes.length ? ` ${notes.join(". ")}.` : ""}
      </div>
    </div>
  );
}
