import { activeAccount, progressKey, requireActive } from '../storage/account';
import { getMorningLog } from './morningLog';
import type { SanmitsuKey } from '../types/curriculum';
import { markActive } from './engagement';
import { toISODateLocal } from './date';
import { getJSON, removeItem, setJSON } from './storage';

export type TodayActionSelection = {
  selectedKey: SanmitsuKey;
  selectedText: string;
  savedAtISO: string; // ISO datetime
};

const KEY_PREFIX = 'todayLog:action:'; // + YYYY-MM-DD

function keyFor(date = new Date(), account = activeAccount()): string {
  return progressKey(KEY_PREFIX + toISODateLocal(date), account);
}

export async function getTodayActionSelection(
  date = new Date(),
): Promise<TodayActionSelection | null> {
  const account = activeAccount();
  const [local, morning] = await Promise.all([
    getJSON<TodayActionSelection>(keyFor(date, account)),
    account.userId ? getMorningLog(date) : null,
  ]);
  if (
    morning?.actionPick &&
    (!local || Date.parse(local.savedAtISO) < Date.parse(morning.savedAtISO))
  ) {
    return { selectedKey: morning.actionPick, selectedText: '', savedAtISO: morning.savedAtISO };
  }
  return local;
}

export async function setTodayActionSelection(
  selection: Omit<TodayActionSelection, 'savedAtISO'>,
  date = new Date(),
  account = activeAccount(),
): Promise<void> {
  requireActive(account);
  const k = keyFor(date, account);
  const payload: TodayActionSelection = {
    ...selection,
    savedAtISO: new Date().toISOString(),
  };
  await setJSON(k, payload);
  await markActive(date, account);
}

export async function clearTodayActionSelection(
  date = new Date(),
  account = activeAccount(),
): Promise<void> {
  requireActive(account);
  await removeItem(keyFor(date, account));
}
