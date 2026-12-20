import 'fake-indexeddb/auto';

import {
  entryStore as nativeStore,
  entryStoreFor as nativeAccount,
} from '../src/storage/entryStore.native';
import { entryStore as webStore, entryStoreFor as webAccount } from '../src/storage/entryStore.web';
import type { Entry } from '../src/storage/entryStore.types';

jest.mock('expo-sqlite', () => ({
  async openDatabaseAsync() {
    const { DatabaseSync } = jest.requireActual<typeof import('node:sqlite')>('node:sqlite');
    const db = new DatabaseSync(':memory:');
    return {
      execAsync: async (sql: string) => db.exec(sql),
      runAsync: async (sql: string, args: string[]) => db.prepare(sql).run(...args),
      getAllAsync: async (sql: string, args: string[]) => db.prepare(sql).all(...args),
      getFirstAsync: async (sql: string, args: string[]) => db.prepare(sql).get(...args),
    };
  },
}));

const draft: Entry = {
  date: '2026-01-03',
  slot: 'night',
  bodyDone: true,
  speechDone: true,
  mindDone: true,
  clientUpdatedAt: '2026-01-03T08:00:00.000Z',
  isDirty: true,
};

describe.each([
  ['SQLite', nativeStore],
  ['IndexedDB', webStore],
] as const)('%s entries', (_name, store) => {
  beforeEach(() => store.clearAll());

  it('reads a bounded date range without other days or deleted entries', async () => {
    await store.upsertLocal({ ...draft, date: '2026-01-01' });
    await store.upsertLocal({ ...draft, date: '2026-01-02', slot: 'morning' });
    await store.upsertLocal({ ...draft, date: '2026-01-02', deletedAt: draft.clientUpdatedAt });
    await store.upsertLocal(draft);
    await store.upsertLocal({ ...draft, date: '2026-01-04' });
    const rows = await store.listByDate('2026-01-02', '2026-01-03');
    expect(rows.map(({ date, slot }) => [date, slot])).toEqual([
      ['2026-01-02', 'morning'],
      ['2026-01-03', 'night'],
    ]);
  });

  it('keeps a local edit made while a previous save is in flight', async () => {
    await store.upsertLocal(draft);
    const [sent] = await store.listDirty();
    const edit = { ...draft, mindDone: false, clientUpdatedAt: '2026-01-03T08:00:01.000Z' };
    await store.upsertLocal(edit);
    await store.markClean(sent, '2026-01-03T08:00:02.000Z');
    expect(await store.listDirty()).toMatchObject([edit]);
  });

  it('does not replace an unsent edit or resurrect an unsent deletion', async () => {
    const past = { ...draft, mindDone: false, serverUpdatedAt: '2026-01-03T08:00:02.000Z' };
    await store.upsertLocal(draft);
    await store.applyRemote([past]);
    expect(await store.listByDate(draft.date)).toMatchObject([draft]);

    await store.upsertLocal({ ...draft, deletedAt: '2026-01-04T17:00:00.000Z' });
    await store.applyRemote([past]);
    expect(await store.listByDate(draft.date)).toEqual([]);
    expect(await store.listDirty()).toHaveLength(1);
  });
});

describe.each([
  ['SQLite', nativeStore, nativeAccount],
  ['IndexedDB', webStore, webAccount],
] as const)('%s ownership', (_name, legacy, storeFor) => {
  it('separates rows, dirty flags and sync cursors without claiming old rows', async () => {
    const a = storeFor('alice');
    const b = storeFor('bob');
    await legacy.upsertLocal({ ...draft, bodyDone: false });
    await Promise.all([a.upsertLocal(draft), a.setLastSyncAt(draft.clientUpdatedAt)]);

    expect(await b.listDirty()).toEqual([]);
    expect(await b.listByDate(draft.date)).toEqual([]);
    expect(await b.getLastSyncAt()).toBeNull();
    await b.upsertLocal({ ...draft, mindDone: false });
    await b.clearAll();
    expect(await storeFor('alice').listDirty()).toMatchObject([draft]);
    expect(await storeFor('alice').getLastSyncAt()).toBe(draft.clientUpdatedAt);
    expect(await legacy.listDirty()).toMatchObject([{ bodyDone: false }]);
  });
  it('refuses an invalid account instead of falling back to shared storage', () => {
    expect(() => storeFor('')).toThrow();
    expect(() => storeFor('../guest')).toThrow();
  });

  it('still shows a device-only note when another device clears the shared choices', async () => {
    const store = storeFor('private-deletion');
    const saved = { ...draft, localNote: 'private' };
    await store.upsertLocal(saved);
    await store.markClean(saved, '2026-01-03T08:00:05.000Z');
    await store.applyRemote([
      {
        ...draft,
        bodyDone: false,
        speechDone: false,
        mindDone: false,
        deletedAt: '2026-01-03T08:00:06.000Z',
      },
    ]);
    expect(await store.listByDate(draft.date)).toMatchObject([
      { localNote: 'private', bodyDone: false, isDirty: false },
    ]);
    expect(await store.listDirty()).toEqual([]);
  });

  it('preserves the private note when a synced selection arrives', async () => {
    const store = storeFor('private');
    const sent = { ...draft, localNote: 'stay on device' };
    await store.upsertLocal(sent);
    await store.markClean(sent, '2026-01-03T08:00:05.000Z');
    await store.applyRemote([{ ...draft, mindDone: false, noteText: null }]);
    expect(await store.listByDate(draft.date)).toMatchObject([
      { mindDone: false, localNote: 'stay on device', isDirty: false },
    ]);
  });
});
