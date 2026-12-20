import * as SQLite from 'expo-sqlite';

import { accountStores } from './account';
import type { Entry, EntrySlot, EntryStore } from './entryStore.types';

const b2i = (value: boolean) => (value ? 1 : 0);
const i2b = (value: unknown) => Number(value) === 1;

type EntryRow = {
  entry_date: string;
  slot: EntrySlot;
  body_done: number;
  speech_done: number;
  mind_done: number;
  action_pick: Entry['actionPick'];
  sange: Entry['sange'];
  hatsugan: Entry['hatsugan'];
  eko: Entry['eko'];
  note_text: string | null;
  local_note: string | null;
  clear_remote_note: number;
  note_nonce: string | null;
  note_version: number | null;
  client_updated_at: string;
  deleted_at: string | null;
  is_dirty: number;
  server_updated_at: string | null;
  device_id: string | null;
};

function mapRow(row: EntryRow): Entry {
  return {
    date: row.entry_date,
    slot: row.slot,
    bodyDone: i2b(row.body_done),
    speechDone: i2b(row.speech_done),
    mindDone: i2b(row.mind_done),
    actionPick: row.action_pick,
    sange: row.sange,
    hatsugan: row.hatsugan,
    eko: row.eko,
    noteText: row.note_text,
    localNote: row.local_note,
    clearRemoteNote: i2b(row.clear_remote_note),
    noteNonce: row.note_nonce,
    noteVersion: row.note_version,
    clientUpdatedAt: row.client_updated_at,
    deletedAt: row.deleted_at,
    isDirty: i2b(row.is_dirty),
    serverUpdatedAt: row.server_updated_at,
    deviceId: row.device_id,
  };
}

function createStore(name: string): EntryStore {
  let ready: Promise<SQLite.SQLiteDatabase> | undefined;

  async function open() {
    const db = await SQLite.openDatabaseAsync(name);
    await db.execAsync(`
      create table if not exists entries (
        entry_date text not null,
        slot text not null,
        body_done integer not null,
        speech_done integer not null,
        mind_done integer not null,
        action_pick text,
        sange text,
        hatsugan text,
        eko text,
        note_text text,
        local_note text,
        clear_remote_note integer not null default 0,
        note_nonce text,
        note_version integer,
        client_updated_at text not null,
        deleted_at text,
        is_dirty integer not null,
        server_updated_at text,
        device_id text,
        primary key (entry_date, slot)
      );
      create table if not exists meta (
        key text primary key,
        value text
      );
    `);
    return db;
  }

  function getDb() {
    ready ??= open().catch((error) => {
      ready = undefined;
      throw error;
    });
    return ready;
  }

  return {
    async upsertLocal(entry) {
      const db = await getDb();
      await db.runAsync(
        `insert into entries (
        entry_date, slot, body_done, speech_done, mind_done, action_pick, sange, hatsugan, eko,
        note_text, local_note, clear_remote_note, note_nonce, note_version, client_updated_at, deleted_at, is_dirty,
        server_updated_at, device_id
      )
      values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      on conflict(entry_date, slot) do update set
        body_done=excluded.body_done,
        speech_done=excluded.speech_done,
        mind_done=excluded.mind_done,
        action_pick=excluded.action_pick,
        sange=excluded.sange,
        hatsugan=excluded.hatsugan,
        eko=excluded.eko,
        note_text=excluded.note_text,
        local_note=case when excluded.is_dirty=1 then excluded.local_note else entries.local_note end,
        clear_remote_note=excluded.clear_remote_note,
        note_nonce=excluded.note_nonce,
        note_version=excluded.note_version,
        client_updated_at=excluded.client_updated_at,
        deleted_at=case when excluded.is_dirty=0 and length(entries.local_note)>0
          then null else excluded.deleted_at end,
        is_dirty=excluded.is_dirty,
        server_updated_at=excluded.server_updated_at,
        device_id=excluded.device_id
      where excluded.is_dirty=1 or entries.is_dirty=0`,
        [
          entry.date,
          entry.slot,
          b2i(entry.bodyDone),
          b2i(entry.speechDone),
          b2i(entry.mindDone),
          entry.actionPick ?? null,
          entry.sange ?? null,
          entry.hatsugan ?? null,
          entry.eko ?? null,
          entry.noteText ?? null,
          entry.localNote ?? null,
          b2i(entry.clearRemoteNote ?? false),
          entry.noteNonce ?? null,
          entry.noteVersion ?? 1,
          entry.clientUpdatedAt,
          entry.deletedAt ?? null,
          b2i(entry.isDirty),
          entry.serverUpdatedAt ?? null,
          entry.deviceId ?? null,
        ],
      );
    },

    async listByDate(date: string, endDate = date) {
      const db = await getDb();
      const rows = await db.getAllAsync<EntryRow>(
        `select * from entries where entry_date between ? and ? and deleted_at is null order by entry_date,slot`,
        [date, endDate],
      );
      return rows.map(mapRow);
    },

    async listDirty() {
      const db = await getDb();
      const rows = await db.getAllAsync<EntryRow>(`select * from entries where is_dirty=1`, []);
      return rows.map(mapRow);
    },

    async applyRemote(entries) {
      for (const entry of entries) {
        await this.upsertLocal({ ...entry, isDirty: false });
      }
    },

    async markClean(key, serverUpdatedAt) {
      const db = await getDb();
      await db.runAsync(
        `update entries set is_dirty=0, server_updated_at=? where entry_date=? and slot=? and client_updated_at=?`,
        [serverUpdatedAt, key.date, key.slot, key.clientUpdatedAt],
      );
    },

    async getLastSyncAt() {
      const db = await getDb();
      const row = await db.getFirstAsync<{ value: string }>(
        `select value from meta where key='last_sync_at'`,
        [],
      );
      return row?.value ?? null;
    },

    async setLastSyncAt(value) {
      const db = await getDb();
      await db.runAsync(
        `insert into meta(key, value) values('last_sync_at', ?)
       on conflict(key) do update set value=excluded.value`,
        [value],
      );
    },

    async clearAll() {
      const db = await getDb();
      await db.execAsync(`
      delete from entries;
      delete from meta;
    `);
    },
  };
}

export const entryStore = createStore('dailyshingon.db');
export const entryStoreFor = accountStores((id) => createStore(`dailyshingon-${id}.db`));
