import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { activeAccount, requireActive, type Account } from '../storage/account';
import { entryStoreFor } from '../storage/entryStore';
import type { Entry } from '../storage/entryStore';

function changesNote(entry: Entry) {
  return (
    !!entry.deletedAt ||
    !!entry.clearRemoteNote ||
    (entry.localNote == null && entry.noteText != null)
  );
}

function toServerRow(entry: Entry) {
  return {
    entry_date: entry.date,
    slot: entry.slot,
    body_done: entry.bodyDone,
    speech_done: entry.speechDone,
    mind_done: entry.mindDone,
    action_pick: entry.actionPick ?? null,
    sange: entry.sange ?? null,
    hatsugan: entry.hatsugan ?? null,
    eko: entry.eko ?? null,
    ...(changesNote(entry)
      ? {
          note_ciphertext:
            entry.localNote == null && !entry.deletedAt ? (entry.noteText ?? null) : null,
          note_nonce: entry.noteNonce ?? null,
          note_version: entry.noteVersion ?? 1,
        }
      : {}),

    client_updated_at: entry.clientUpdatedAt,
    deleted_at: entry.deletedAt ?? null,
    device_id: entry.deviceId ?? null,
  };
}

type ServerRow = ReturnType<typeof toServerRow> & { user_id: string; server_updated_at: string };

function fromServerRow(row: ServerRow): Omit<Entry, 'isDirty'> {
  return {
    date: row.entry_date,
    slot: row.slot,
    bodyDone: row.body_done,
    speechDone: row.speech_done,
    mindDone: row.mind_done,
    actionPick: row.action_pick,
    sange: row.sange,
    hatsugan: row.hatsugan,
    eko: row.eko,
    noteText: row.note_ciphertext,
    noteNonce: row.note_nonce,
    noteVersion: row.note_version,
    clientUpdatedAt: row.client_updated_at,
    deletedAt: row.deleted_at,
    serverUpdatedAt: row.server_updated_at,
    deviceId: row.device_id,
  };
}

const pending = new Map<string, Promise<void>>();
const watchers = new WeakMap<Account, Set<() => void>>();

export function watchSync(account: Account, callback: () => void) {
  const listeners = watchers.get(account) ?? new Set<() => void>();
  watchers.set(account, listeners);
  listeners.add(callback);
  return () => {
    listeners.delete(callback);
  };
}

function notifySync(userId: string) {
  const account = activeAccount();
  if (account.userId === userId) watchers.get(account)?.forEach((cb) => cb());
}

export type SyncState = 'working' | 'pending' | 'removing' | 'idle' | 'unknown';

export async function readSyncState(account = activeAccount()): Promise<SyncState> {
  if (!account.userId) return 'idle';
  requireActive(account);
  if (pending.has(account.userId)) return 'working';
  const dirty = await entryStoreFor(account.userId).listDirty();
  requireActive(account);
  if (dirty.some((row) => row.clearRemoteNote)) return 'removing';
  return dirty.length ? 'pending' : 'idle';
}

export function serializeSync(account: Account, job: () => Promise<void>) {
  const key = account.userId ?? '';
  const previous = pending.get(key) ?? Promise.resolve();
  const task = previous
    .catch(() => undefined)
    .then(() => {
      requireActive(account);
      return job();
    });
  pending.set(key, task);
  notifySync(key);
  return task.finally(() => {
    if (pending.get(key) === task) {
      pending.delete(key);
      notifySync(key);
    }
  });
}

export async function syncNow(account = activeAccount()) {
  if (!isSupabaseConfigured || !account.userId) return;
  await serializeSync(account, () => syncEntries(account));
}

async function syncEntries(account: Account) {
  if (!account.userId || !supabase) return;
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError) throw userError;
  requireActive(account);
  if (user?.id !== account.userId) throw new Error('Please sign in again');
  const entryStore = entryStoreFor(account.userId);
  const dirty = await entryStore.listDirty();
  requireActive(account);
  // PostgREST applies the union of supplied columns to a batch. Keep untouched notes out of it.
  for (const includeNote of [false, true]) {
    const edits = dirty.filter((entry) => changesNote(entry) === includeNote);
    for (let start = 0; start < edits.length; start += 100) {
      requireActive(account);
      const batch = edits.slice(start, start + 100);
      const payload = batch.map((entry) => ({ ...toServerRow(entry), user_id: user.id }));
      const { data, error } = await supabase
        .from('entries')
        .upsert(payload, { onConflict: 'user_id,entry_date,slot' })
        .select('entry_date,slot,server_updated_at');
      if (error) throw error;
      requireActive(account);
      const confirmed = batch.map((entry) => {
        const row = data?.find(
          (item) => item.entry_date === entry.date && item.slot === entry.slot,
        );
        if (!row?.server_updated_at) throw new Error('Incomplete sync response');
        return { entry, updatedAt: row.server_updated_at };
      });
      for (const { entry, updatedAt } of confirmed) await entryStore.markClean(entry, updatedAt);
    }
  }

  const last = await entryStore.getLastSyncAt();
  const pageSize = 500;
  let offset = 0;
  let newest: string | null = null;

  while (true) {
    requireActive(account);
    let query = supabase
      .from('entries')
      .select('*')
      .eq('user_id', user.id)
      .order('server_updated_at', { ascending: true })
      .order('entry_date', { ascending: true })
      .order('slot', { ascending: true })
      .range(offset, offset + pageSize - 1);

    if (last) {
      query = query.gte('server_updated_at', last);
    }

    const { data: remote, error: pullError } = await query;
    if (pullError) throw pullError;
    requireActive(account);

    if (!remote || remote.length === 0) {
      break;
    }

    if (remote.some((row) => row.user_id !== account.userId)) {
      throw new Error('Unexpected owner in sync result');
    }
    await entryStore.applyRemote(remote.map(fromServerRow));
    newest = remote[remote.length - 1].server_updated_at;

    if (remote.length < pageSize) {
      break;
    }
    offset += remote.length;
  }
  requireActive(account);
  if (newest) await entryStore.setLastSyncAt(newest);
}
