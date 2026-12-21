import { openDB } from 'idb';
import { accountStores } from './account';
import type { Entry, EntryStore } from './entryStore.types';

function createStore(name: string): EntryStore {
  let ready: ReturnType<typeof openDB> | undefined;

  function getDb() {
    if (!globalThis.indexedDB) throw new Error('IndexedDB is unavailable');
    ready ??= openDB(name, 1, {
      upgrade(db) {
        db.createObjectStore('entries', { keyPath: ['date', 'slot'] });
        db.createObjectStore('meta');
      },
      terminated() {
        ready = undefined;
      },
    }).catch((error) => {
      ready = undefined;
      throw error;
    });
    return ready;
  }

  return {
    async upsertLocal(entry) {
      const db = await getDb();
      await db.put('entries', entry);
    },

    async listByDate(date: string, endDate = date) {
      const db = await getDb();
      const range = IDBKeyRange.bound([date, 'morning'], [endDate, 'night']);
      const entries = (await db.getAll('entries', range)) as Entry[];
      return entries.filter((entry) => !entry.deletedAt);
    },

    async listDirty() {
      const db = await getDb();
      const all = (await db.getAll('entries')) as Entry[];
      return all.filter((entry) => entry.isDirty);
    },

    async applyRemote(entries) {
      const db = await getDb();
      const tx = db.transaction('entries', 'readwrite');
      for (const entry of entries) {
        const current = (await tx.store.get([entry.date, entry.slot])) as Entry | undefined;
        if (current?.isDirty) continue;
        const localNote = current?.localNote ?? null;
        await tx.store.put({
          ...entry,
          localNote,
          deletedAt: localNote ? null : entry.deletedAt,
          isDirty: false,
        });
      }
      await tx.done;
    },

    async markClean(key, serverUpdatedAt) {
      const db = await getDb();
      const tx = db.transaction('entries', 'readwrite');
      const entry = (await tx.store.get([key.date, key.slot])) as Entry | undefined;
      if (entry?.clientUpdatedAt === key.clientUpdatedAt) {
        await tx.store.put({ ...entry, isDirty: false, serverUpdatedAt });
      }
      await tx.done;
    },

    async getLastSyncAt() {
      const db = await getDb();
      return (await db.get('meta', 'last_sync_at')) ?? null;
    },

    async setLastSyncAt(value) {
      const db = await getDb();
      await db.put('meta', value, 'last_sync_at');
    },

    async clearAll() {
      const db = await getDb();
      const tx = db.transaction(['entries', 'meta'], 'readwrite');
      await Promise.all([
        tx.objectStore('entries').clear(),
        tx.objectStore('meta').clear(),
        tx.done,
      ]);
    },
  };
}

export const entryStore = createStore('dailyshingon-web');
export const entryStoreFor = accountStores((id) => createStore(`dailyshingon-web-${id}`));
