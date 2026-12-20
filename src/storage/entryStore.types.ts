export type EntrySlot = 'morning' | 'night';
export type EntryPick = 'body' | 'speech' | 'mind' | null;
export type EntryEko = 'self' | 'family' | 'team' | 'all' | null;

export type Entry = {
  date: string; // YYYY-MM-DD (local date key)
  slot: EntrySlot;
  bodyDone: boolean;
  speechDone: boolean;
  mindDone: boolean;
  actionPick?: EntryPick;
  sange?: EntryPick;
  hatsugan?: EntryPick;
  eko?: EntryEko;
  noteText?: string | null;
  localNote?: string | null;
  clearRemoteNote?: boolean;
  noteNonce?: string | null;
  noteVersion?: number | null;
  clientUpdatedAt: string; // ISO
  deletedAt?: string | null;
  isDirty: boolean;
  serverUpdatedAt?: string | null;
  deviceId?: string | null;
};

export interface EntryStore {
  upsertLocal(entry: Entry): Promise<void>;
  listByDate(date: string, endDate?: string): Promise<Entry[]>;
  listDirty(): Promise<Entry[]>;
  applyRemote(entries: Omit<Entry, 'isDirty'>[]): Promise<void>;
  markClean(
    key: Pick<Entry, 'date' | 'slot' | 'clientUpdatedAt'>,
    serverUpdatedAt: string,
  ): Promise<void>;
  getLastSyncAt(): Promise<string | null>;
  setLastSyncAt(value: string): Promise<void>;
  clearAll(): Promise<void>;
}
