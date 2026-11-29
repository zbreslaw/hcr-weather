"use client";

import type { ChillSeason } from "@/lib/utils/chill";
import { formatCalendarDay } from "@/lib/utils/format";

type Props = {
  seasons: ChillSeason[];
};

function winterLabel(ending: number) {
  return `${ending - 1}–${String(ending).slice(2)}`;
}

function rangeText(season: ChillSeason) {
  const from = formatCalendarDay(season.from, true);
  const to = formatCalendarDay(season.to, true);
  if (season.inProgress && season.partial) return `Record begins ${from}. Still accumulating.`;
  if (season.inProgress) return `${from} – ${to}. Still accumulating.`;
  if (season.partial) return `Record begins ${from}, through ${to}.`;
  return `${from} – ${to}.`;
}

export default function ChillHours({ seasons }: Props) {
  if (!seasons.length) {
    return <div className="muted">No winter is in the record yet.</div>;
  }

  return (
    <div className="seasonList">
      {seasons.map((season) => (
        <section className="seasonYear" key={season.winterEnding}>
          <div className="seasonYearTitle">Winter {winterLabel(season.winterEnding)}</div>
          <div className="seasonValue">{season.chillHours.toLocaleString("en-US")} hours</div>
          <div className="muted">{rangeText(season)}</div>
        </section>
      ))}
      <div className="muted seasonNote">
        An hour counts when its average temperature is above 32°F and at or below 45°F, from November 1 through
        February. Fruit trees and berries use this cold total to break dormancy.
      </div>
    </div>
  );
}
