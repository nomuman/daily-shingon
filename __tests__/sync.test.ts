import 'fake-indexeddb/auto';

import AsyncStorage from '@react-native-async-storage/async-storage';

import { getNightLog, setNightLog, clearNightLog } from '../src/lib/nightLog';
import { getMorningLog, setMorningLog, clearMorningLog } from '../src/lib/morningLog';
import { getTodayActionSelection, setTodayActionSelection } from '../src/lib/todayLog';
import { getProgramDayInfo } from '../src/lib/programDay';
import { getLearnLog, setLearnLog } from '../src/lib/learnLog';
import { deleteAccount } from '../src/lib/auth/deleteAccount';
import { resetAllProgress } from '../src/lib/reset';
import { supabase } from '../src/lib/supabase';
import { activateAccount } from '../src/storage/account';
import { entryStore, entryStoreFor } from '../src/storage/entryStore';
import { syncNow, readSyncState, watchSync } from '../src/sync/syncNow';

jest.mock('../src/storage/entryStore', () => jest.requireActual('../src/storage/entryStore.web'));
jest.mock('../src/lib/supabase', () => ({
  isSupabaseConfigured: true,
  supabase: {
    auth: { getUser: jest.fn(), getSession: jest.fn(), signOut: jest.fn() },
    from: jest.fn(),
  },
}));

const user = supabase!.auth.getUser as jest.Mock;
const table = supabase!.from as jest.Mock;

it('makes no auth or data request from guest mode, even with a legacy draft', async () => {
  await entryStore.upsertLocal({
    date: '2026-01-01',
    slot: 'night',
    bodyDone: true,
    speechDone: true,
    mindDone: true,
    noteText: 'legacy note',
    clientUpdatedAt: '2026-01-01T14:00:00.000Z',
    isDirty: true,
  });
  user.mockResolvedValue({ data: { user: null }, error: null });
  await syncNow();
  expect(user).not.toHaveBeenCalled();
  expect(table).not.toHaveBeenCalled();
});

const removed = jest.fn();
const sent = jest.fn();
const pulled = jest.fn();
const date = '2026-01-03';
const time = '2026-01-03T20:00:00.000Z';
const draft = {
  date,
  slot: 'night' as const,
  bodyDone: true,
  speechDone: false,
  mindDone: true,
  clientUpdatedAt: time,
  isDirty: true,
};

beforeEach(async () => {
  activateAccount(null);
  jest.clearAllMocks();
  await AsyncStorage.clear();
  await Promise.all(
    [entryStore, entryStoreFor('alice'), entryStoreFor('bob')].map((s) => s.clearAll()),
  );
  pulled.mockResolvedValue({ data: [], error: null });
  sent.mockImplementation(async (rows) => ({
    data: rows.map((r: object) => ({ ...r, server_updated_at: time })),
    error: null,
  }));
  removed.mockResolvedValue({ error: null });
  table.mockImplementation(() => ({
    delete: () => ({ eq: removed }),
    upsert: (rows: unknown[]) => ({ select: () => sent(rows) }),
    select: () => {
      const params: Record<string, unknown> = { ordering: [] };
      const query = {
        eq: (k: string, v: string) => {
          params[k] = v;
          return query;
        },
        order: (k: string) => {
          (params.ordering as string[]).push(k);
          return query;
        },
        gte: (_k: string, v: string) => {
          params.since = v;
          return query;
        },
        gt: (_k: string, v: string) => {
          params.after = v;
          return query;
        },
        range: (start: number, end: number) => {
          params.range = [start, end];
          return query;
        },
        then: (ok: () => void, fail: () => void) => pulled(params).then(ok, fail),
      };
      return query;
    },
  }));
});

function signIn(id: string) {
  user.mockResolvedValue({ data: { user: { id } }, error: null });
  return activateAccount(id);
}

it('never transfers offline edits from another user or legacy storage', async () => {
  await entryStore.upsertLocal({ ...draft, noteText: 'old unowned draft' });
  const alice = entryStoreFor('alice');
  await alice.upsertLocal({ ...draft, noteText: 'Alice opted in' });
  signIn('bob');
  await syncNow();
  expect(sent).not.toHaveBeenCalled();
  expect(await alice.listDirty()).toHaveLength(1);
  signIn('alice');
  await syncNow();
  expect(sent).toHaveBeenCalledWith([
    expect.objectContaining({ user_id: 'alice', note_ciphertext: 'Alice opted in' }),
  ]);
  expect(await alice.listDirty()).toEqual([]);
  expect(await entryStore.listDirty()).toHaveLength(1);
});

it('stops if the account changes during authentication', async () => {
  const alice = signIn('alice');
  await entryStoreFor('alice').upsertLocal(draft);
  user.mockImplementationOnce(async () => {
    signIn('bob');
    return { data: { user: { id: 'alice' } }, error: null };
  });
  await expect(syncNow(alice)).rejects.toThrow();
  expect(sent).not.toHaveBeenCalled();
  expect(pulled).not.toHaveBeenCalled();
});

function remoteRow(day: string) {
  return {
    user_id: 'alice',
    entry_date: day,
    slot: 'night',
    client_updated_at: time,
    server_updated_at: time,
    note_ciphertext: 'synced',
    body_done: true,
    speech_done: false,
    mind_done: true,
  };
}

it('retries a page boundary without skipping rows that share a timestamp', async () => {
  signIn('alice');
  const store = entryStoreFor('alice');
  const previous = '2026-01-02T00:00:00.000Z';
  await store.setLastSyncAt(previous);
  const batch = Array.from({ length: 500 }, (_, i) =>
    remoteRow(new Date(Date.UTC(2024, 0, i + 1)).toISOString().slice(0, 10)),
  );
  pulled
    .mockResolvedValueOnce({ data: batch, error: null })
    .mockResolvedValueOnce({ data: null, error: new Error('offline') });
  await expect(syncNow()).rejects.toThrow('offline');
  expect(await store.getLastSyncAt()).toBe(previous);
  pulled
    .mockResolvedValueOnce({ data: batch, error: null })
    .mockResolvedValueOnce({ data: [remoteRow(date)], error: null });
  await syncNow();
  expect(pulled).toHaveBeenLastCalledWith({
    user_id: 'alice',
    since: previous,
    ordering: ['server_updated_at', 'entry_date', 'slot'],
    range: [500, 999],
  });
  expect(await store.getLastSyncAt()).toBe(time);
  expect(await store.listByDate(date)).toMatchObject([{ noteText: 'synced', isDirty: false }]);
});

const target = new Date(2026, 0, 3, 21);
const night = {
  date: target,
  sange: 'body' as const,
  hotsugan: 'mind' as const,
  ekou: 'all' as const,
  note: 'private',
};

it('keeps guest and signed-in night logs apart and syncs only the selections by default', async () => {
  await setNightLog({ ...night, note: 'guest' });
  signIn('alice');
  expect(await getNightLog(target)).toBeNull();
  await setNightLog(night);
  await syncNow();
  expect(await getNightLog(target)).toMatchObject({
    note: 'private',
    syncNote: false,
    ekou: 'all',
  });
  expect(sent).toHaveBeenCalledWith([expect.objectContaining({ user_id: 'alice', eko: 'all' })]);
  expect(JSON.stringify(sent.mock.calls)).not.toContain('private');
  signIn('bob');
  expect(await getNightLog(target)).toBeNull();
  activateAccount(null);
  expect(await getNightLog(target)).toMatchObject({ note: 'guest' });
  signIn('alice');
  expect(await getNightLog(target)).toMatchObject({ note: 'private' });
});

it('sends the note only after opt-in and removes the remote copy after opting out', async () => {
  signIn('alice');
  await setNightLog({ ...night, syncNote: true });
  await syncNow();
  expect(sent).toHaveBeenLastCalledWith([
    expect.objectContaining({ user_id: 'alice', note_ciphertext: 'private' }),
  ]);
  expect(await getNightLog(target)).toMatchObject({ note: 'private', syncNote: true });
  await setNightLog({ ...night, syncNote: false });
  await syncNow();
  expect(sent).toHaveBeenLastCalledWith([
    expect.objectContaining({ user_id: 'alice', note_ciphertext: null }),
  ]);
  expect(await getNightLog(target)).toMatchObject({ note: 'private', syncNote: false });
  await clearNightLog(target);
  await syncNow();
  expect(sent).toHaveBeenLastCalledWith([
    expect.objectContaining({ note_ciphertext: null, deleted_at: expect.any(String) }),
  ]);
  expect(await getNightLog(target)).toBeNull();
});

it('keeps morning selections, learning, and the program start date with their owner', async () => {
  const first = new Date(2026, 0, 1);
  const account = signIn('alice');
  await getProgramDayInfo(first);
  await setMorningLog({
    date: target,
    bodyDone: true,
    speechDone: false,
    mindDone: true,
    actionPick: 'body',
  });
  await setTodayActionSelection({ selectedKey: 'body', selectedText: 'A' }, target);
  await setLearnLog(target);
  await syncNow();
  signIn('bob');
  expect(await getMorningLog(target)).toBeNull();
  expect(await getTodayActionSelection(target)).toBeNull();
  expect(await getLearnLog(target)).toBeNull();
  expect((await getProgramDayInfo(target)).dayNumber).toBe(1);
  await expect(clearMorningLog(target, account)).rejects.toThrow();
  signIn('alice');
  expect(await getMorningLog(target)).toMatchObject({ bodyDone: true, speechDone: false });
  expect((await getProgramDayInfo(target)).dayNumber).toBe(3);
  expect(await getTodayActionSelection(target)).toMatchObject({ selectedKey: 'body' });
  expect(await getLearnLog(target)).not.toBeNull();
  await clearMorningLog(target);
  await syncNow();
  expect(await getMorningLog(target)).toBeNull();
});

it('shows a pulled log and its action without a second local save', async () => {
  signIn('alice');
  pulled.mockResolvedValueOnce({
    data: [
      remoteRow(date),
      { ...remoteRow(date), slot: 'morning', action_pick: 'mind', note_ciphertext: null },
    ],
    error: null,
  });
  await syncNow();
  expect(await getNightLog(target)).toMatchObject({ note: 'synced', syncNote: true });
  expect(await getMorningLog(target)).toMatchObject({ bodyDone: true });
  expect(await getTodayActionSelection(target)).toMatchObject({ selectedKey: 'mind' });
  expect(sent).not.toHaveBeenCalled();
});

it('resets only the signed-in account and leaves guest and offline drafts intact', async () => {
  await setNightLog(night);
  await entryStoreFor('alice').upsertLocal(draft);
  signIn('bob');
  await setLearnLog(target);
  await setNightLog({ ...night, note: 'bob' });
  await resetAllProgress();
  expect(removed).toHaveBeenCalledWith('user_id', 'bob');
  expect(await getNightLog(target)).toBeNull();
  expect(await getLearnLog(target)).toBeNull();
  expect(await entryStoreFor('alice').listDirty()).toHaveLength(1);
  activateAccount(null);
  expect(await getNightLog(target)).toMatchObject({ note: 'private' });
  await resetAllProgress();
  expect(removed).toHaveBeenCalledTimes(1);
});

it('does not erase local data or target another account when remote reset fails', async () => {
  signIn('alice');
  await entryStoreFor('alice').upsertLocal(draft);
  user.mockResolvedValueOnce({ data: { user: { id: 'bob' } }, error: null });
  await expect(resetAllProgress()).rejects.toThrow();
  expect(removed).not.toHaveBeenCalled();
  removed.mockResolvedValueOnce({ error: new Error('offline') });
  await expect(resetAllProgress()).rejects.toThrow('offline');
  expect(await entryStoreFor('alice').listDirty()).toHaveLength(1);
});

it('does not delete a different session or run a second server purge after account removal', async () => {
  const original = global.fetch;
  const request = jest.fn().mockResolvedValue({ ok: true, json: async () => ({ success: true }) });
  global.fetch = request;
  try {
    const session = supabase!.auth.getSession as jest.Mock;
    const out = supabase!.auth.signOut as jest.Mock;
    out.mockResolvedValue({ error: null });
    await setNightLog(night);
    const alice = signIn('alice');
    await entryStoreFor('alice').upsertLocal(draft);
    session.mockResolvedValueOnce({ data: { session: { user: { id: 'bob' } } }, error: null });
    await expect(deleteAccount(alice)).rejects.toThrow();
    expect(request).not.toHaveBeenCalled();
    session.mockResolvedValue({ data: { session: { user: { id: 'alice' } } }, error: null });
    await deleteAccount(alice);
    expect(request).toHaveBeenCalledTimes(1);
    expect(removed).not.toHaveBeenCalled();
    expect(out).toHaveBeenCalledTimes(1);
    expect(await entryStoreFor('alice').listDirty()).toEqual([]);
    activateAccount(null);
    expect(await getNightLog(target)).toMatchObject({ note: 'private' });
  } finally {
    global.fetch = original;
  }
});

it('does not erase another device’s note when saving local choices for a date that has not synced yet', async () => {
  signIn('alice');
  await setNightLog(night);
  await syncNow();
  const row = sent.mock.calls[0][0][0];
  expect(row).not.toHaveProperty('note_ciphertext');
  expect(row).not.toHaveProperty('note_nonce');
  expect(row).not.toHaveProperty('note_version');
});

it('keeps edits queued and reports an incomplete upload if a row is missing in the acknowledgement', async () => {
  signIn('alice');
  const store = entryStoreFor('alice');
  await store.upsertLocal(draft);
  sent.mockResolvedValueOnce({ data: [], error: null });
  await expect(syncNow()).rejects.toThrow();
  expect(await store.listDirty()).toHaveLength(1);
  expect(pulled).not.toHaveBeenCalled();
  await syncNow();
  expect(await store.listDirty()).toEqual([]);
});

it('reports a pending note removal across a failed sync until it is acknowledged', async () => {
  const alice = signIn('alice');
  const changed = jest.fn();
  const stop = watchSync(alice, changed);
  try {
    await entryStoreFor('alice').upsertLocal({
      ...draft,
      localNote: 'only here',
      clearRemoteNote: true,
    });
    const result = syncNow();
    sent.mockResolvedValueOnce({ data: null, error: new Error('unavailable') });
    expect(await readSyncState(alice)).toBe('working');
    await expect(result).rejects.toThrow('unavailable');
    expect(changed).toHaveBeenCalled();
    expect(await readSyncState(alice)).toBe('removing');
    expect(await readSyncState(signIn('bob'))).toBe('idle');
    expect(await readSyncState(signIn('alice'))).toBe('removing');
    await syncNow();
    expect(await readSyncState()).toBe('idle');
  } finally {
    stop();
  }
});
