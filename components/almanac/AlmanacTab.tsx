"use client";

import type { AlmanacWind } from "@/lib/data/almanac";
import ChillHours from "./ChillHours";
import GrowingSeasonPanel from "./GrowingSeasonPanel";
import TempHeatmap from "./TempHeatmap";
import WindHeatmap from "./WindHeatmap";
import WindRose from "./WindRose";
import YearShape from "./YearShape";

type Props = {
  data: AlmanacWind | null;
  loading: boolean;
  error: string | null;
};

function recordSpan(data: AlmanacWind) {
  if (!data.from || !data.to) return "No record yet";
  const format = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: data.timeZone
  });
  return `${format.format(new Date(data.from))} – ${format.format(new Date(data.to))}`;
}

export default function AlmanacTab({ data, loading, error }: Props) {
  return (
    <div className="tabContent">
      <div className="panel" style={{ borderRadius: 14 }}>
        <div className="panelHeader">
          <div>Frost and the growing season</div>
          <div className="muted">{data ? recordSpan(data) : " "}</div>
        </div>
        <div className="panelBody">
          {error ? <div className="burnRestrictionsError">{error}</div> : null}
          {loading && !data ? <div className="muted">Loading…</div> : null}
          {data ? <GrowingSeasonPanel seasons={data.seasons ?? []} /> : null}
        </div>
      </div>

      <div className="panel" style={{ borderRadius: 14 }}>
        <div className="panelHeader">
          <div>Chill hours</div>
          <div className="muted">November 1 through February</div>
        </div>
        <div className="panelBody">
          {data ? <ChillHours seasons={data.chill ?? []} /> : null}
        </div>
      </div>

      <div className="panel" style={{ borderRadius: 14 }}>
        <div className="panelHeader">
          <div>The year</div>
          <div className="muted">{data ? recordSpan(data) : " "}</div>
        </div>
        <div className="panelBody">
          {data?.facts && data.months ? (
            <YearShape facts={data.facts} months={data.months} />
          ) : loading || data ? (
            <div className="muted">Loading…</div>
          ) : null}
        </div>
      </div>

      <div className="panel" style={{ borderRadius: 14 }}>
        <div className="panelHeader">
          <div>Temperature by time of day</div>
          <div className="muted">Full record</div>
        </div>
        <div className="panelBody">
          {data?.tempHeatmap?.length ? <TempHeatmap cells={data.tempHeatmap} timeZone={data.timeZone} /> : null}
          {data?.tempHeatmap && !data.tempHeatmap.length ? <div className="muted">No temperature record yet.</div> : null}
          {!data?.tempHeatmap && (loading || data) ? <div className="muted">Loading…</div> : null}
        </div>
      </div>

      <div className="panel" style={{ borderRadius: 14 }}>
        <div className="panelHeader">
          <div>Wind rose</div>
          <div className="muted">{data ? recordSpan(data) : " "}</div>
        </div>
        <div className="panelBody">
          {loading && !data ? <div className="muted">Loading…</div> : null}
          {data && data.rose.some((bin) => bin.hours > 0) ? (
            <WindRose rose={data.rose} calmHours={data.calmHours} />
          ) : data ? (
            <div className="muted">No wind record yet.</div>
          ) : null}
        </div>
      </div>

      <div className="panel" style={{ borderRadius: 14 }}>
        <div className="panelHeader">
          <div>Wind by time of day</div>
          <div className="muted">Full record</div>
        </div>
        <div className="panelBody">
          {data && data.heatmap.length ? <WindHeatmap cells={data.heatmap} timeZone={data.timeZone} /> : null}
          {data && !data.heatmap.length ? <div className="muted">No wind record yet.</div> : null}
        </div>
      </div>
    </div>
  );
}
