import { activeAccount, requireActive } from '../storage/account';
import { entryStoreFor } from '../storage/entryStore';
import type { EntryPick } from '../storage/entryStore.types';
import { saveEntry, softDeleteEntry } from '../features/entries/saveEntry';
import { markActive } from './engagement';
import { toISODateLocal } from './date';
import { getJSON, removeItem, setJSON } from './storage';

export type MorningLog = {
  dateISO: string; // YYYY-MM-DD（ローカル日付）
  bodyDone: boolean;
  speechDone: boolean;
  mindDone: boolean;
  actionPick?: EntryPick;
  savedAtISO: string; // ISO datetime
};

const KEY_PREFIX = 'morningLog:'; // + YYYY-MM-DD

export function morningKey(date = new Date()): string {
  return `${KEY_PREFIX}${toISODateLocal(date)}`;
}

export function isMorningComplete(log: MorningLog | null): boolean {
  if (!log) return false;
  return log.bodyDone && log.speechDone && log.mindDone;
}

export async function getMorningLog(date = new Date()): Promise<MorningLog | null> {
  const { userId } = activeAccount();
  if (!userId) return getJSON<MorningLog>(morningKey(date));
  const dateISO = toISODateLocal(date);
  const entries = await entryStoreFor(userId).listByDate(dateISO);
  const saved = entries.find((entry) => entry.slot === 'morning');
  return saved
    ? {
        dateISO,
        bodyDone: saved.bodyDone,
        speechDone: saved.speechDone,
        mindDone: saved.mindDone,
        actionPick: saved.actionPick,
        savedAtISO: saved.clientUpdatedAt,
      }
    : null;
}

export async function setMorningLog(
  input: Omit<MorningLog, 'savedAtISO' | 'dateISO'> & { date?: Date },
  account = activeAccount(),
): Promise<void> {
  requireActive(account);
  const date = input.date ?? new Date();
  const payload: MorningLog = {
    dateISO: toISODateLocal(date),
    bodyDone: input.bodyDone,
    speechDone: input.speechDone,
    mindDone: input.mindDone,
    savedAtISO: new Date().toISOString(),
  };

  if (account.userId) {
    await saveEntry(
      {
        date: payload.dateISO,
        slot: 'morning',
        bodyDone: input.bodyDone,
        speechDone: input.speechDone,
        mindDone: input.mindDone,
        actionPick: input.actionPick,
      },
      account,
    );
  } else {
    await setJSON(morningKey(date), payload);
  }
  await markActive(date, account);
}

export async function clearMorningLog(date = new Date(), account = activeAccount()): Promise<void> {
  requireActive(account);
  if (account.userId) await softDeleteEntry(toISODateLocal(date), 'morning', account);
  else await removeItem(morningKey(date));
}
