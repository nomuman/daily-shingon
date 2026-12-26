import { learningSearch } from '../src/lib/learningSearch';

it('matches separate words in a title, reading or description regardless of width and kana', () => {
  const search = learningSearch(' ｻﾝﾐﾂ　KŪKAI ');
  expect(search('三密', 'さんみつ', 'Kūkai')).toBe(true);
  expect(search('三密', 'さんみつ')).toBe(false);
  expect(learningSearch('　')('三密')).toBe(true);
});

it('finds the same romanized names with and without diacritics', () => {
  expect(learningSearch('Ｋｕｋａｉ　Kobo')('Kōbō Daishi', 'A title given to Kūkai')).toBe(true);
  expect(learningSearch('Ku\u0304kai')('Kukai')).toBe(true);
  expect(learningSearch('Vajraśekhara')('Vajrasekhara Sutra')).toBe(true);
  expect(learningSearch('Kukai Kobo')('Kūkai')).toBe(false);
});

it('keeps voiced and unvoiced kana distinct in mixed searches', () => {
  const search = learningSearch('ﾀﾞｲｼ Kukai');
  expect(search('た\u3099いし', 'Kūkai')).toBe(true);
  expect(search('たいし', 'Kūkai')).toBe(false);
  expect(learningSearch('は')('ぱ')).toBe(false);
});
