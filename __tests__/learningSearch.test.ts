import { learningSearch } from '../src/lib/learningSearch';

it('matches separate words in a title, reading or description regardless of width and kana', () => {
  const search = learningSearch(' ｻﾝﾐﾂ　KŪKAI ');
  expect(search('三密', 'さんみつ', 'Kūkai')).toBe(true);
  expect(search('三密', 'さんみつ')).toBe(false);
  expect(learningSearch('　')('三密')).toBe(true);
});
