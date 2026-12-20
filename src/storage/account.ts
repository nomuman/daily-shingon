import type { EntryStore } from './entryStore.types';

export type Account = Readonly<{ userId: string | null }>;
let current: Account = { userId: null };

function validate(userId: string) {
  if (!/^[a-z0-9_-]{1,100}$/.test(userId)) throw new Error('Invalid account identifier');
}

export function activeAccount(): Account {
  return current;
}

export function activateAccount(userId: string | null): Account {
  if (userId !== null) validate(userId);
  if (current.userId !== userId) current = { userId };
  return current;
}

export function requireActive(account: Account) {
  if (account !== current) throw new Error('The signed-in account changed');
}

export function progressKey(key: string, account = current): string {
  return account.userId ? `account:${account.userId}:${key}` : key;
}

export function accountStores(create: (userId: string) => EntryStore) {
  const stores = new Map<string, EntryStore>();

  return (userId: string): EntryStore => {
    validate(userId);
    const existing = stores.get(userId);
    if (existing) return existing;
    const store = create(userId);
    stores.set(userId, store);
    return store;
  };
}
