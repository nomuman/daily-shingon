import type { CurriculumActionOption, CurriculumDay } from '../types/curriculum';
import type { TodayActionSelection } from './todayLog';

export function savedAction(
  card: CurriculumDay,
  saved: TodayActionSelection | null,
): CurriculumActionOption | null {
  if (!saved) return null;
  const current = card.actionOptions.find((item) => item.key === saved.selectedKey);
  if (saved.selectedText.trim()) return { key: saved.selectedKey, text: saved.selectedText };
  return current ?? null;
}

export function actionChoices(
  card: CurriculumDay,
  saved: TodayActionSelection | null,
): CurriculumActionOption[] {
  const original = savedAction(card, saved);
  if (
    !original ||
    card.actionOptions.some((item) => item.key === original.key && item.text === original.text)
  )
    return card.actionOptions;
  return [original, ...card.actionOptions];
}

export function recommendedAction(card: CurriculumDay): CurriculumActionOption {
  return (
    card.actionOptions.find((item) => item.key === card.recommendedActionKey) ??
    card.actionOptions[0]
  );
}
