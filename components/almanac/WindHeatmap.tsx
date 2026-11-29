"use client";

import { MONTH_NAMES, type WindHeatCell } from "@/lib/data/almanac";
import { fmt } from "@/lib/utils/format";

type Props = {
  cells: WindHeatCell[];
  timeZone: string;
};

const HOURS = Array.from({ length: 24 }, (_, hour) => hour);

function cellKey(month: number, hour: number) {
  return `${month}-${hour}`;
}

function thinMonths(cells: WindHeatCell[]) {
  const hoursByMonth = new Map<number, number>();
  for (const cell of cells) {
    hoursByMonth.set(cell.month, (hoursByMonth.get(cell.month) ?? 0) + cell.hours);
  }
  return [...hoursByMonth.entries()]
    .filter(([, hours]) => hours / 24 < 20)
    .map(([month, hours]) => `${MONTH_NAMES[month - 1]} is about ${Math.max(1, Math.round(hours / 24))} days`);
}

export default function WindHeatmap({ cells, timeZone }: Props) {
  const byKey = new Map(cells.map((cell) => [cellKey(cell.month, cell.hour), cell]));
  const max = cells.reduce((peak, cell) => Math.max(peak, cell.avgMph), 0);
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
                      ? `${name} ${hour}:00, ${fmt(cell.avgMph, " mph")}, ${cell.hours} hours`
                      : `${name} ${hour}:00, no data`;
                    return (
                      <td
                        key={hour}
                        title={title}
                        style={
                          cell && max > 0
                            ? { background: `rgba(96, 165, 250, ${0.12 + (cell.avgMph / max) * 0.88})` }
                            : undefined
                        }
                      />
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="windHeatmapLegend">
        <span>0</span>
        <span className="windHeatmapScale" aria-hidden="true" />
        <span>{max > 0 ? fmt(max, " mph") : "—"}</span>
      </div>
      <div className="muted seasonNote">
        Average wind speed for each hour of the day, in {timeZone.replaceAll("_", " ")}. Darker blue is a stronger
        average, including calm hours.
        {notes.length ? ` ${notes.join(". ")}.` : ""}
      </div>
    </div>
  );
}
