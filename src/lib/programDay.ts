import { diffDays, isDayKey, parseISODateLocal, toISODateLocal } from './date';
import { activeAccount, progressKey, requireActive } from '../storage/account';
import { getString, setString } from './storage';

export const KEY_START_DATE = 'curriculum30:startDateISO'; // "YYYY-MM-DD"

export type ProgramDayInfo = {
  isStarted: boolean;
  startDateISO: string;
  dayNumber: number; // 1..30（30以降は30に固定）
  isComplete: boolean; // day > 30
};

export async function getProgramDayInfo(today = new Date()): Promise<ProgramDayInfo> {
  const key = progressKey(KEY_START_DATE);
  let startISO = await getString(key);
  const isStarted = isDayKey(startISO);

  if (!isDayKey(startISO)) {
    startISO = toISODateLocal(today);
  }

  const start = parseISODateLocal(startISO);
  const daysSinceStart = diffDays(today, start); // 0ならDay1
  const rawDay = daysSinceStart + 1;

  return {
    isStarted,
    startDateISO: startISO,
    dayNumber: Math.max(1, Math.min(30, rawDay)),
    isComplete: rawDay > 30,
  };
}

/** Start only after a record has been saved; reading never calls this function. */
export async function ensureProgramStarted(
  date = new Date(),
  account = activeAccount(),
): Promise<void> {
  requireActive(account);
  const key = progressKey(KEY_START_DATE, account);
  const saved = await getString(key);
  requireActive(account);
  if (!isDayKey(saved)) await setString(key, toISODateLocal(date));
}

export async function resetProgramStartDate(today = new Date()): Promise<void> {
  await setString(progressKey(KEY_START_DATE), toISODateLocal(today));
}
