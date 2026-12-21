import { activeAccount, requireActive } from '../../storage/account';
import { entryStoreFor } from '../../storage/entryStore';
import type { Entry, EntrySlot } from '../../storage/entryStore.types';
import { syncNow } from '../../sync/syncNow';

type EntryInput = Omit<Entry, 'clientUpdatedAt' | 'isDirty' | 'serverUpdatedAt'>;
let previousEdit = 0;

export async function saveEntry(input: EntryInput, account = activeAccount()) {
  requireActive(account);
  if (!account.userId) throw new Error('Sign in before saving a synced entry');
  previousEdit = Math.max(Date.now(), previousEdit + 1);
  await entryStoreFor(account.userId).upsertLocal({
    ...input,
    clientUpdatedAt: new Date(previousEdit).toISOString(),
    isDirty: true,
    noteVersion: input.noteVersion ?? 1,
  });
  void syncNow(account).catch(() => undefined);
}

export function softDeleteEntry(date: string, slot: EntrySlot, account = activeAccount()) {
  return saveEntry(
    {
      date,
      slot,
      bodyDone: false,
      speechDone: false,
      mindDone: false,
      deletedAt: new Date().toISOString(),
    },
    account,
  );
}
