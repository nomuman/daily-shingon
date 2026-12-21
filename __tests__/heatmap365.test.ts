import AsyncStorage from '@react-native-async-storage/async-storage';

import * as heatmap from '../src/lib/heatmap365';
import { setMorningLog } from '../src/lib/morningLog';
import { setNightLog } from '../src/lib/nightLog';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

describe('heatmap365', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.restoreAllMocks();
  });

  it('returns batched statuses in newest-first order', async () => {
    const baseDate = new Date(2025, 0, 3, 12, 0, 0, 0);
    const prevDate = new Date(2025, 0, 2, 12, 0, 0, 0);

    await setMorningLog({ bodyDone: true, speechDone: true, mindDone: true, date: baseDate });
    await setNightLog({
      sange: 'body',
      hotsugan: 'speech',
      ekou: 'all',
      note: '',
      date: prevDate,
    });

    const statuses = await heatmap.getLastNDaysStatusBatched(2, 1, baseDate);
    expect(statuses).toHaveLength(2);
    expect(statuses[0].dateISO).toBe('2025-01-03');
    expect(statuses[1].dateISO).toBe('2025-01-02');
  });

  it('clamps days and batch sizes', async () => {
    const baseDate = new Date(2025, 0, 3, 12, 0, 0, 0);
    const statuses = await heatmap.getLastNDaysStatusBatched(500, 0, baseDate);
    expect(statuses).toHaveLength(400);
  });

  it('maps statuses to heatmap counts', async () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2025, 0, 4, 12, 0, 0, 0));

    await setMorningLog({
      bodyDone: true,
      speechDone: true,
      mindDone: true,
      date: new Date(2025, 0, 2, 12, 0, 0, 0),
    });
    await setMorningLog({
      bodyDone: true,
      speechDone: true,
      mindDone: true,
      date: new Date(2025, 0, 3, 12, 0, 0, 0),
    });
    await setNightLog({
      sange: 'body',
      hotsugan: 'speech',
      ekou: 'all',
      note: '',
      date: new Date(2025, 0, 3, 12, 0, 0, 0),
    });
    await setMorningLog({
      bodyDone: true,
      speechDone: true,
      mindDone: true,
      date: new Date(2025, 0, 4, 12, 0, 0, 0),
    });
    await setNightLog({
      sange: 'mind',
      hotsugan: 'speech',
      ekou: 'team',
      note: 'note',
      date: new Date(2025, 0, 4, 12, 0, 0, 0),
    });

    const values = await heatmap.getHeatmap365Values();
    const byDate = new Map(values.map((v) => [v.date, v.count]));

    expect(byDate.get('2025-01-01')).toBe(0);
    expect(byDate.get('2025-01-02')).toBe(1);
    expect(byDate.get('2025-01-03')).toBe(2);
    expect(byDate.get('2025-01-04')).toBe(3);

    jest.useRealTimers();
  });
});

it('keeps a note or a partially filled entry visible without counting it as complete', async () => {
  await AsyncStorage.clear();
  await setNightLog({ sange: null, hotsugan: null, ekou: null, note: 'note' });
  const [today] = await heatmap.getHeatmap365Values();
  expect(today.count).toBe(1);
  expect(today.hasNote).toBe(true);
  expect((await heatmap.getLastNDaysStatusBatched(1))[0].nightDone).toBe(false);
});

it('aligns a leap month to weekdays without inventing days outside the range', async () => {
  const rows = await heatmap.getLastNDaysStatusBatched(32, 12, new Date(2024, 2, 1));
  const month = heatmap.monthGrid(rows, '2024-02');
  expect(month.filter(Boolean)).toHaveLength(29);
  expect(month[4]?.dateISO).toBe('2024-02-01');
  expect(month[32]?.dateISO).toBe('2024-02-29');
  expect(month.length % 7).toBe(0);
  const partial = heatmap.monthGrid(rows, '2024-03');
  expect(partial.filter(Boolean)).toHaveLength(1);
  expect(partial[5]?.dateISO).toBe('2024-03-01');
  expect(heatmap.monthGrid(rows, '2024-05')).toEqual([]);
});

it('counts each saved date once across a year boundary including Feb 29', async () => {
  await AsyncStorage.clear();
  const rows = await heatmap.getLastNDaysStatusBatched(365, 60, new Date(2024, 11, 20));
  const lastDay = rows[0];
  const leap = rows.find((day) => day.dateISO === '2024-02-29')!;
  const result = heatmap.yearSummary([
    { ...lastDay, learnDone: true, nightSaved: true, nightHasNote: true },
    ...rows.slice(1).map((day) => (day === leap ? { ...day, morningSaved: true } : day)),
  ]);
  expect(result.daysSaved).toBe(2);
  expect(result.months).toHaveLength(13);
  expect(result.months[0]).toMatchObject({ month: '2024-12', daysSaved: 1 });
  expect(result.months[10]).toMatchObject({ month: '2024-02', daysSaved: 1 });
  expect(result.months[10].values[28]).toBe(1);
  expect(result.months[10].values[29]).toBeNull();
  expect(result.months[12].values.slice(0, 21)).toEqual(Array(21).fill(null));
  expect(result.months.flatMap((row) => row.values).filter((v) => v !== null)).toHaveLength(365);
});
