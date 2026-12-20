import { isDayKey, diffDays, parseISODateLocal, toISODateLocal } from '../src/lib/date';

describe('date utils', () => {
  it('formats local dates as YYYY-MM-DD', () => {
    const d = new Date(2025, 0, 5, 12, 30, 0, 0);
    expect(toISODateLocal(d)).toBe('2025-01-05');
  });

  it('parses YYYY-MM-DD as local midnight', () => {
    const d = parseISODateLocal('2025-12-31');
    expect(d.getFullYear()).toBe(2025);
    expect(d.getMonth()).toBe(11);
    expect(d.getDate()).toBe(31);
    expect(d.getHours()).toBe(0);
    expect(d.getMinutes()).toBe(0);
    expect(d.getSeconds()).toBe(0);
    expect(d.getMilliseconds()).toBe(0);
  });

  it('computes day differences by local date', () => {
    const a = new Date(2025, 0, 2, 23, 59, 0, 0);
    const b = new Date(2025, 0, 1, 0, 1, 0, 0);
    expect(diffDays(a, b)).toBe(1);
    expect(diffDays(b, a)).toBe(-1);
  });
});

it('counts local calendar days across the spring and fall clock changes', () => {
  for (const [earlier, later] of [
    ['2026-03-08', '2026-03-09'],
    ['2026-11-01', '2026-11-02'],
  ]) {
    const a = parseISODateLocal(earlier),
      b = parseISODateLocal(later);
    expect(diffDays(b, a)).toBe(1);
    expect(diffDays(a, b)).toBe(-1);
  }
});
it('accepts only real, unambiguous dates in a day route', () => {
  expect(isDayKey('2024-02-29')).toBe(true);
  for (const key of [
    '2025-02-29',
    '2025-06-31',
    '2026-1-3',
    '2026-13-01',
    '',
    undefined,
    ['2025-02-03'],
  ]) {
    expect(isDayKey(key)).toBe(false);
  }
});
