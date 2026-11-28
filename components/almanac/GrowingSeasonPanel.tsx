"use client";

import type { GrowingSeason } from "@/lib/utils/season";

type Props = {
  seasons: GrowingSeason[];
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function formatDay(iso: string | null) {
  if (!iso) return "Not yet";
  const [, month, day] = iso.split("-").map(Number);
  return `${MONTHS[month - 1]} ${day}`;
}

function formatTemp(value: number | null) {
  if (value == null || Number.isNaN(value)) return null;
  return `${value.toFixed(1)}°F`;
}

export default function GrowingSeasonPanel({ seasons }: Props) {
  if (!seasons.length) {
    return <div className="muted">Not enough of a growing season is in the record yet.</div>;
  }

  return (
    <div className="seasonList">
      {seasons.map((season) => {
        const springTemp = formatTemp(season.lastSpringMinF);
        const fallTemp = formatTemp(season.firstFallMinF);
        return (
          <section className="seasonYear" key={season.year}>
            <div className="seasonYearTitle">{season.year}</div>
            <div className="seasonGrid">
              <div>
                <div className="muted">Last spring frost</div>
                <div className="seasonValue">{formatDay(season.lastSpringFrost)}</div>
                {springTemp ? <div className="muted">{springTemp}</div> : null}
              </div>
              <div>
                <div className="muted">First fall frost</div>
                <div className="seasonValue">{formatDay(season.firstFallFrost)}</div>
                {fallTemp ? <div className="muted">{fallTemp}</div> : null}
              </div>
              <div>
                <div className="muted">Frost-free days</div>
                <div className="seasonValue">{season.frostFreeDays == null ? "—" : season.frostFreeDays}</div>
              </div>
              <div>
                <div className="muted">
                  Growing degree days{season.inProgress ? " so far" : ""}
                </div>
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
        );
      })}
      <div className="muted seasonNote">
        A frost day reached 32°F. Growing degree days are accumulated on the frost-free days.
      </div>
    </div>
  );
}
