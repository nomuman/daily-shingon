import { getCurriculum30, getDayCard as readDay } from '../src/content/curriculum30';
import { getDayCard } from '../src/content/curriculum30.ja';

describe('getDayCard', () => {
  it('clamps day to the valid range', () => {
    expect(getDayCard(0).day).toBe(1);
    expect(getDayCard(1).day).toBe(1);
    expect(getDayCard(30).day).toBe(30);
    expect(getDayCard(999).day).toBe(30);
  });
});

it.each(['ja', 'en'] as const)('uses a real lesson for non-integer day values in %s', (lang) => {
  const days = getCurriculum30(lang).days;
  expect(readDay(lang, NaN)).toBe(days[0]);
  expect(readDay(lang, 2.9)).toBe(days[1]);
  expect(readDay(lang, Infinity)).toBe(days[29]);
  expect(readDay(lang, -Infinity)).toBe(days[0]);
});
