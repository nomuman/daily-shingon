import { activeAccount } from '../storage/account';
import { parseISODateLocal } from './date';
import { type DailyStatus, readDays } from './history';

export type HeatmapValue = { date: string; count: number; hasNote: boolean };

export async function getLastNDaysStatusBatched(
  days: number,
  batchSize = 28,
  baseDate = new Date(),
): Promise<DailyStatus[]> {
  const n = Math.max(1, Math.min(Math.trunc(days) || 1, 400));
  const size = Math.max(1, Math.min(Math.trunc(batchSize) || 1, 90));
  const account = activeAccount();
  const statuses: DailyStatus[] = [];
  for (let start = 0; start < n; start += size) {
    const chunk = Array.from({ length: Math.min(n - start, size) }, (_, i) => {
      const date = new Date(baseDate);
      date.setDate(date.getDate() - start - i);
      return date;
    });
    statuses.push(...(await readDays(chunk, account)));
  }
  return statuses;
}

export function monthGrid(days: DailyStatus[], month: string): (DailyStatus | null)[] {
  const entries = days.filter((day) => day.dateISO.slice(0, 7) === month).reverse();
  if (!entries.length) return [];
  const first = parseISODateLocal(entries[0].dateISO);
  const offset = first.getDay();
  const length = 7 * Math.ceil((offset + entries.length) / 7);
  return Array.from({ length }, (_, i) => entries[i - offset] ?? null);
}

export function chartValue(day: DailyStatus): HeatmapValue {
  const complete = day.morningDone && day.nightDone;
  const saved = day.morningSaved || day.nightSaved || day.learnDone;
  const count = complete ? (day.nightHasNote ? 3 : 2) : saved ? 1 : 0;
  return { date: day.dateISO, count, hasNote: day.nightHasNote };
}

export async function getHeatmap365Values(endDate = new Date()): Promise<HeatmapValue[]> {
  return (await getLastNDaysStatusBatched(365, 28, endDate)).map(chartValue);
}

export function yearSummary(days: DailyStatus[]) {
  const grouped = new Map<string, (number | null)[]>();
  for (const day of days) {
    const month = day.dateISO.slice(0, 7);
    const values = grouped.get(month) ?? Array<number | null>(31).fill(null);
    values[Number(day.dateISO.slice(-2)) - 1] = chartValue(day).count;
    grouped.set(month, values);
  }
  const months = Array.from(grouped, ([month, values]) => ({
    month,
    values,
    daysSaved: values.filter(Boolean).length,
  }));
  return { months, daysSaved: months.reduce((sum, row) => sum + row.daysSaved, 0) };
}
