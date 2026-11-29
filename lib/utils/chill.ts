export const CHILL_LOW_F = 32;
export const CHILL_HIGH_F = 45;

export type ChillHourRow = {
  winterEnding: number;
  chillHours: number;
  firstDay: string;
  lastDay: string;
};

export type ChillSeason = {
  winterEnding: number;
  chillHours: number;
  from: string;
  to: string;
  partial: boolean;
  inProgress: boolean;
};

/**
 * Chill hours are hours whose average temperature was above 32°F and at or below 45°F.
 * A winter runs from November 1 through February and is named by the year it ends.
 * `recordEnd` is the latest local day in the station record.
 */
export function chillSeasons(rows: ChillHourRow[], recordEnd: string | null): ChillSeason[] {
  return rows
    .slice()
    .sort((a, b) => b.winterEnding - a.winterEnding)
    .map((row) => {
      const seasonStart = `${row.winterEnding - 1}-11-01`;
      const seasonEnd = `${row.winterEnding}-03-01`;
      return {
        winterEnding: row.winterEnding,
        chillHours: row.chillHours,
        from: row.firstDay,
        to: row.lastDay,
        partial: row.firstDay > seasonStart,
        inProgress: recordEnd != null && recordEnd < seasonEnd
      };
    });
}
