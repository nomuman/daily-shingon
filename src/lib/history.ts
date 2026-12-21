import AsyncStorage from '@react-native-async-storage/async-storage';

import { activeAccount, requireActive, type Account } from '../storage/account';
import { entryStoreFor } from '../storage/entryStore';
import { toISODateLocal } from './date';
import { learnKey } from './learnLog';
import { isMorningComplete, morningKey, type MorningLog } from './morningLog';
import { isNightComplete, nightKey, normalizeNightLog } from './nightLog';

export type DailyStatus = {
  dateISO: string; // YYYY-MM-DD (local)
  morningDone: boolean;
  learnDone: boolean;
  nightDone: boolean;
  nightHasNote: boolean;
  morningSaved: boolean;
  nightSaved: boolean;
};

function addDays(base: Date, deltaDays: number): Date {
  const d = new Date(base);
  d.setDate(d.getDate() + deltaDays);
  return d;
}

type Progress = Pick<DailyStatus, 'morningSaved' | 'learnDone' | 'nightSaved'>;

export function nextStep(today: Progress) {
  if (!today.morningSaved) return 'morning';
  if (!today.learnDone) return 'learn';
  if (!today.nightSaved) return 'night';
  return 'history';
}

function readRecord<T>(raw: string | null | undefined): T | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw);
    return value && typeof value === 'object' ? value : null;
  } catch {
    return null;
  }
}

export async function readDays(dates: Date[], account: Account): Promise<DailyStatus[]> {
  if (!dates.length) return [];
  requireActive(account);
  const keys = dates.flatMap((date) =>
    account.userId
      ? [learnKey(date, account)]
      : [learnKey(date, account), morningKey(date), nightKey(date)],
  );
  const [local, rows] = await Promise.all([
    AsyncStorage.multiGet(keys),
    account.userId
      ? entryStoreFor(account.userId).listByDate(
          toISODateLocal(dates[dates.length - 1]),
          toISODateLocal(dates[0]),
        )
      : [],
  ]);
  requireActive(account);
  const values = new Map(local);
  const entries = new Map(rows.map((entry) => [entry.date + entry.slot, entry]));
  return dates.map((date) => {
    const dateISO = toISODateLocal(date);
    const learnDone = !!readRecord(values.get(learnKey(date, account)));
    if (account.userId) {
      const morning = entries.get(dateISO + 'morning');
      const night = entries.get(dateISO + 'night');
      return {
        dateISO,
        learnDone,
        morningSaved: !!morning,
        nightSaved: !!night,
        morningDone: !!(morning?.bodyDone && morning.speechDone && morning.mindDone),
        nightDone: !!(night?.bodyDone && night.speechDone && night.mindDone),
        nightHasNote: !!(night?.localNote ?? night?.noteText)?.trim(),
      };
    }
    const morning = readRecord<MorningLog>(values.get(morningKey(date)));
    const night = normalizeNightLog(readRecord(values.get(nightKey(date))));
    return {
      dateISO,
      learnDone,
      morningSaved: !!morning,
      nightSaved: !!night,
      morningDone: isMorningComplete(morning),
      nightDone: isNightComplete(night),
      nightHasNote: !!night?.note.trim(),
    };
  });
}

export function getLastNDaysStatus(days: number, baseDate = new Date()): Promise<DailyStatus[]> {
  const count = Math.max(1, Math.min(Math.trunc(days) || 1, 31));
  return readDays(
    Array.from({ length: count }, (_, offset) => addDays(baseDate, -offset)),
    activeAccount(),
  );
}
