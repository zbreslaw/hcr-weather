"use client";

import { formatCalendarDay } from "@/lib/utils/format";
import type { GrowingSeason } from "@/lib/utils/season";

type Props = {
  seasons: GrowingSeason[];
};

function formatTemp(value: number | null) {
  if (value == null || Number.isNaN(value)) return null;
  return `${value.toFixed(1)}°F`;
}

function DateStat({ label, day, temp, empty }: { label: string; day: string | null; temp: number | null; empty: string }) {
  const reading = formatTemp(temp);
  return (
    <div>
      <div className="muted">{label}</div>
      <div className="seasonValue">{day ? formatCalendarDay(day) : empty}</div>
      {reading ? <div className="muted">{reading}</div> : null}
    </div>
  );
}

export default function GrowingSeasonPanel({ seasons }: Props) {
  if (!seasons.length) {
    return <div className="muted">Not enough of a growing season is in the record yet.</div>;
  }

  return (
    <div className="seasonList">
      {seasons.map((season) => (
        <section className="seasonYear" key={season.year}>
          <div className="seasonYearTitle">{season.year}</div>
          <div className="seasonDates">
            <DateStat label="Last spring frost" day={season.lastSpringFrost} temp={season.lastSpringMinF} empty="None" />
            <DateStat
              label="Last hard freeze"
              day={season.lastSpringHardFreeze}
              temp={season.lastSpringHardMinF}
              empty="None"
            />
            <DateStat
              label="First fall frost"
              day={season.firstFallFrost}
              temp={season.firstFallMinF}
              empty={season.inProgress ? "Not yet" : "None"}
            />
            <DateStat
              label="First hard freeze"
              day={season.firstFallHardFreeze}
              temp={season.firstFallHardMinF}
              empty={season.yearComplete ? "None" : "Not yet"}
            />
          </div>
          <div className="seasonGrid">
            <div>
              <div className="muted">Frost-free days</div>
              <div className="seasonValue">{season.frostFreeDays == null ? "—" : season.frostFreeDays}</div>
            </div>
            <div>
              <div className="muted">Growing degree days{season.inProgress ? " so far" : ""}</div>
              <div className="seasonValue">
                {season.growingDegreeDays == null ? "—" : season.growingDegreeDays.toLocaleString("en-US")}
              </div>
              <div className="muted">Base {season.degreeDayBaseF}°F</div>
            </div>
            <div>
              <div className="muted">Nights at or below 32°F</div>
              <div className="seasonValue">{season.freezeNights}</div>
            </div>
            <div>
              <div className="muted">Hours that reached 32°F</div>
              <div className="seasonValue">{season.freezingHours.toLocaleString("en-US")}</div>
            </div>
          </div>
        </section>
      ))}
      <div className="muted seasonNote">
        A frost day reached 32°F. A hard freeze reached 28°F. Growing degree days use a 50°F base on the days between
        the last spring frost and the first fall frost.
      </div>
    </div>
  );
}
