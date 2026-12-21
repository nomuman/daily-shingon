import { getDayCard } from '../src/content/curriculum30';
import { actionChoices, savedAction } from '../src/lib/actionChoices';

const card = getDayCard('ja', 1);
const saved = {
  selectedKey: 'body' as const,
  selectedText: '靴を脱いだら一礼する',
  savedAtISO: '2025-01-20T00:00:00Z',
};

it('preserves the original words of a saved action when a lesson changes', () => {
  const original = { key: saved.selectedKey, text: saved.selectedText };
  expect(savedAction(card, saved)).toEqual(original);
  expect(actionChoices(card, saved)).toEqual([original, ...card.actionOptions]);
  expect(actionChoices(card, null)).toEqual(card.actionOptions);
});
