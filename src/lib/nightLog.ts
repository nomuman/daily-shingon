import { saveEntry, softDeleteEntry } from '../features/entries/saveEntry';
import { activeAccount, requireActive } from '../storage/account';
import { entryStoreFor } from '../storage/entryStore';
import { markActive } from './engagement';
import { toISODateLocal } from './date';
import { getJSON, removeItem, setJSON } from './storage';
import type { EntryEko, EntryPick } from '../storage/entryStore.types';

export type NightLog = {
  dateISO: string; // YYYY-MM-DD（ローカル日付）
  sangeDone: boolean; // 懺悔
  hotsuganDone: boolean; // 発願
  ekouDone: boolean; // 回向
  sange: EntryPick;
  hotsugan: EntryPick;
  ekou: EntryEko;
  note: string;
  syncNote?: boolean;
  savedAtISO: string; // ISO datetime
};

type RawNightLog = Partial<NightLog> &
  Record<string, unknown> & {
    sangeDone?: boolean;
    hotsuganDone?: boolean;
    ekouDone?: boolean;
  };

const KEY_PREFIX = 'nightLog:'; // + YYYY-MM-DD

export function nightKey(date = new Date()): string {
  return `${KEY_PREFIX}${toISODateLocal(date)}`;
}

function isEntryPick(value: unknown): value is EntryPick {
  return value === 'body' || value === 'speech' || value === 'mind' || value === null;
}

function isEntryEko(value: unknown): value is EntryEko {
  return (
    value === 'self' || value === 'family' || value === 'team' || value === 'all' || value === null
  );
}

export function normalizeNightLog(value: RawNightLog | null): NightLog | null {
  if (!value || typeof value !== 'object') return null;
  if (typeof value.dateISO !== 'string' || typeof value.savedAtISO !== 'string') return null;

  const sange = isEntryPick(value.sange) ? value.sange : null;
  const hotsugan = isEntryPick(value.hotsugan) ? value.hotsugan : null;
  const ekou = isEntryEko(value.ekou) ? value.ekou : null;

  return {
    dateISO: value.dateISO,
    sangeDone: typeof value.sangeDone === 'boolean' ? value.sangeDone : !!sange,
    hotsuganDone: typeof value.hotsuganDone === 'boolean' ? value.hotsuganDone : !!hotsugan,
    ekouDone: typeof value.ekouDone === 'boolean' ? value.ekouDone : !!ekou,
    sange,
    hotsugan,
    ekou,
    note: typeof value.note === 'string' ? value.note : '',
    savedAtISO: value.savedAtISO,
  };
}

export function isNightComplete(log: NightLog | null): boolean {
  if (!log) return false;
  return log.sangeDone && log.hotsuganDone && log.ekouDone;
}

export async function getNightLog(date = new Date()): Promise<NightLog | null> {
  const { userId } = activeAccount();
  if (userId) {
    const dateISO = toISODateLocal(date);
    const entries = await entryStoreFor(userId).listByDate(dateISO);
    const saved = entries.find((entry) => entry.slot === 'night');
    if (!saved) return null;
    return {
      dateISO,
      sangeDone: saved.bodyDone,
      hotsuganDone: saved.speechDone,
      ekouDone: saved.mindDone,
      sange: saved.sange ?? null,
      hotsugan: saved.hatsugan ?? null,
      ekou: saved.eko ?? null,
      note: saved.localNote ?? saved.noteText ?? '',
      syncNote: saved.localNote == null && !!saved.noteText,
      savedAtISO: saved.clientUpdatedAt,
    };
  }
  const raw = await getJSON<RawNightLog>(nightKey(date));
  return normalizeNightLog(raw);
}

export async function setNightLog(
  input: Pick<NightLog, 'sange' | 'hotsugan' | 'ekou' | 'note' | 'syncNote'> & { date?: Date },
  account = activeAccount(),
): Promise<void> {
  requireActive(account);
  const date = input.date ?? new Date();
  const payload: NightLog = {
    dateISO: toISODateLocal(date),
    sangeDone: !!input.sange,
    hotsuganDone: !!input.hotsugan,
    ekouDone: !!input.ekou,
    sange: input.sange ?? null,
    hotsugan: input.hotsugan ?? null,
    ekou: input.ekou ?? null,
    note: input.note ?? '',
    savedAtISO: new Date().toISOString(),
  };

  if (account.userId) {
    const records = await entryStoreFor(account.userId).listByDate(payload.dateISO);
    const previous = records.find((entry) => entry.slot === 'night');
    const wasSynced = previous?.localNote == null && !!previous?.noteText;
    const pendingRemoval = previous?.isDirty && previous.clearRemoteNote;
    await saveEntry(
      {
        date: payload.dateISO,
        slot: 'night',
        bodyDone: payload.sangeDone,
        speechDone: payload.hotsuganDone,
        mindDone: payload.ekouDone,
        sange: payload.sange,
        hatsugan: payload.hotsugan,
        eko: payload.ekou,
        localNote: input.syncNote ? null : payload.note || null,
        noteText: input.syncNote ? payload.note.trim() || null : null,
        clearRemoteNote: input.syncNote ? !payload.note.trim() : wasSynced || !!pendingRemoval,
      },
      account,
    );
  } else {
    await setJSON(nightKey(date), payload);
  }
  await markActive(date, account);
}

export async function clearNightLog(date = new Date(), account = activeAccount()): Promise<void> {
  requireActive(account);
  if (account.userId) await softDeleteEntry(toISODateLocal(date), 'night', account);
  else await removeItem(nightKey(date));
}
