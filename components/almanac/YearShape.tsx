"use client";

import { MONTH_NAMES } from "@/lib/data/almanac";
import type { MonthSummary, YearFacts } from "@/lib/utils/almanac-year";
import { fmtInches, formatCalendarDay } from "@/lib/utils/format";

type Props = {
  facts: YearFacts;
  months: MonthSummary[];
};

function temp(value: number) {
  return `${value.toFixed(1)}°F`;
}

function spellText(from: string, to: string) {
  if (from === to) return formatCalendarDay(from, true);
  const sameYear = from.slice(0, 4) === to.slice(0, 4);
  if (sameYear) return `${formatCalendarDay(from)} – ${formatCalendarDay(to, true)}`;
  return `${formatCalendarDay(from, true)} – ${formatCalendarDay(to, true)}`;
}

export default function YearShape({ facts, months }: Props) {
  const dry = facts.longestDrySpell;
  return (
    <div className="seasonList">
      {facts.thresholds.map((year) => (
        <section className="seasonYear" key={year.year}>
          <div className="seasonYearTitle">First warm days, {year.year}</div>
          <div className="seasonGrid">
            <div>
              <div className="muted">70°F</div>
              <div className="seasonValue">{year.f70 ? formatCalendarDay(year.f70) : "None"}</div>
            </div>
            <div>
              <div className="muted">80°F</div>
              <div className="seasonValue">{year.f80 ? formatCalendarDay(year.f80) : "None"}</div>
            </div>
            <div>
              <div className="muted">90°F</div>
              <div className="seasonValue">{year.f90 ? formatCalendarDay(year.f90) : "None"}</div>
            </div>
          </div>
        </section>
      ))}

      <div className="seasonGrid">
        <div>
          <div className="muted">Hottest</div>
          <div className="seasonValue">{facts.hottest ? temp(facts.hottest.value) : "—"}</div>
          {facts.hottest ? <div className="muted">{formatCalendarDay(facts.hottest.day, true)}</div> : null}
        </div>
        <div>
          <div className="muted">Coldest</div>
          <div className="seasonValue">{facts.coldest ? temp(facts.coldest.value) : "—"}</div>
          {facts.coldest ? <div className="muted">{formatCalendarDay(facts.coldest.day, true)}</div> : null}
        </div>
        <div>
          <div className="muted">Wettest day</div>
          <div className="seasonValue">{facts.wettest ? fmtInches(facts.wettest.value) : "—"}</div>
          {facts.wettest ? <div className="muted">{formatCalendarDay(facts.wettest.day, true)}</div> : null}
        </div>
        <div>
          <div className="muted">Longest dry spell</div>
          <div className="seasonValue">{dry ? `${dry.days} ${dry.days === 1 ? "day" : "days"}` : "—"}</div>
          {dry ? <div className="muted">{spellText(dry.from, dry.to)}</div> : null}
        </div>
      </div>

      {months.length ? (
        <div className="almanacTableWrap">
          <table className="almanacTable">
            <caption>Month by month. Days is how many days of that month are in the record.</caption>
            <thead>
              <tr>
                <th scope="col">Month</th>
                <th scope="col" className="num">Days</th>
                <th scope="col" className="num">Avg low</th>
                <th scope="col" className="num">Avg high</th>
                <th scope="col" className="num">Rain</th>
              </tr>
            </thead>
            <tbody>
              {months.map((month) => (
                <tr key={`${month.year}-${month.month}`}>
                  <th scope="row">
                    {MONTH_NAMES[month.month - 1].slice(0, 3)} {month.year}
                  </th>
                  <td className="num">{month.days}</td>
                  <td className="num">{month.avgLowF == null ? "—" : `${month.avgLowF.toFixed(1)}°`}</td>
                  <td className="num">{month.avgHighF == null ? "—" : `${month.avgHighF.toFixed(1)}°`}</td>
                  <td className="num">{fmtInches(month.rainIn)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="muted">No daily record yet.</div>
      )}
    </div>
  );
}
