import { activeAccount, progressKey, requireActive } from '../storage/account';
import { markActive } from './engagement';
import { toISODateLocal } from './date';
import { getJSON, removeItem, setJSON } from './storage';

export type LearnLog = {
  dateISO: string; // YYYY-MM-DD（ローカル日付）
  savedAtISO: string; // ISO datetime
};

const KEY_PREFIX = 'learnLog:'; // + YYYY-MM-DD

export function learnKey(date = new Date(), account = activeAccount()): string {
  return progressKey(KEY_PREFIX + toISODateLocal(date), account);
}

export function isLearnComplete(log: LearnLog | null): boolean {
  return !!log;
}

export async function getLearnLog(date = new Date()): Promise<LearnLog | null> {
  return getJSON<LearnLog>(learnKey(date));
}

export async function setLearnLog(date = new Date(), account = activeAccount()): Promise<void> {
  requireActive(account);
  const payload: LearnLog = {
    dateISO: toISODateLocal(date),
    savedAtISO: new Date().toISOString(),
  };

  await setJSON(learnKey(date, account), payload);
  await markActive(date, account);
}

export async function clearLearnLog(date = new Date(), account = activeAccount()): Promise<void> {
  requireActive(account);
  await removeItem(learnKey(date, account));
}
