import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { getExploreLessons } from '../content/explore';
import { activeAccount, progressKey, type Account } from '../storage/account';
import { getString, removeItem, setString } from './storage';

export const KEY_EXPLORE_BOOKMARK = 'explore:bookmark';
const lessonIds = new Set(getExploreLessons('ja').map(({ id }) => id));

// A reader can leave the screen before its write finishes. Subsequent reads and resets must wait.
const pendingWrites = new Map<string, Promise<void>>();

export async function waitForBookmarkWrite(account: Account) {
  await pendingWrites.get(progressKey(KEY_EXPLORE_BOOKMARK, account))?.catch(() => undefined);
}

// The account object survives navigation but changes even when signing back into the same account.
type FailedWrite = { kind: 'write'; previous: string | null; attempted: string | null };
const failedWrites = new WeakMap<Account, FailedWrite>();

export function clearBookmarkError(account: Account) {
  failedWrites.delete(account);
}

type Snapshot = {
  account: Account;
  revision: number;
  id: string | null;
  saving: boolean;
  error: { kind: 'read' } | FailedWrite | null;
};

export function useExploreBookmark() {
  const account = activeAccount();
  const key = progressKey(KEY_EXPLORE_BOOKMARK, account);
  const revision = useRef(0);
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const state = snapshot?.account === account ? snapshot : null;
  const failure = state?.error?.kind === 'write' ? state.error : undefined;
  const current = useCallback(
    (ticket: number) => ticket === revision.current && account === activeAccount(),
    [account],
  );

  const refresh = useCallback(async () => {
    const ticket = ++revision.current;
    setSnapshot(null);
    await waitForBookmarkWrite(account);
    if (!current(ticket)) return;
    try {
      const raw = await getString(key);
      if (!current(ticket)) return;
      const id = raw && lessonIds.has(raw) ? raw : null;
      // A stale removal must never apply to a different bookmark.
      let error = failedWrites.get(account) ?? null;
      if (error && error.previous !== id) {
        clearBookmarkError(account);
        error = null;
      }
      setSnapshot({ account, revision: ticket, id, saving: false, error });
    } catch {
      if (current(ticket)) {
        setSnapshot({
          account,
          revision: ticket,
          id: null,
          saving: false,
          error: { kind: 'read' },
        });
      }
    }
  }, [account, current, key]);

  useFocusEffect(
    useCallback(() => {
      void refresh();
      const subscription = AppState.addEventListener('change', (status) => {
        if (status === 'active' && !pendingWrites.has(key)) void refresh();
      });
      return () => {
        revision.current++;
        subscription.remove();
      };
    }, [key, refresh]),
  );

  const save = async (id: string | null) => {
    if (
      !state ||
      !current(state.revision) ||
      state.error?.kind === 'read' ||
      failure !== failedWrites.get(account) ||
      (failure && id !== failure.attempted) ||
      pendingWrites.has(key) ||
      (id !== null && !lessonIds.has(id))
    ) {
      return false;
    }

    const ticket = ++revision.current;
    setSnapshot({ ...state, saving: true, error: null });
    const write = id === null ? removeItem(key) : setString(key, id);
    pendingWrites.set(key, write);
    try {
      await write;
      clearBookmarkError(account);
      if (!current(ticket)) return false;
      setSnapshot({ account, revision: ticket, id, saving: false, error: null });
      return true;
    } catch {
      const error: FailedWrite = { kind: 'write', previous: state.id, attempted: id };
      failedWrites.set(account, error);
      if (current(ticket)) {
        setSnapshot({ ...state, revision: ticket, saving: false, error });
      }
      return false;
    } finally {
      pendingWrites.delete(key);
    }
  };

  const retry = () => {
    if (!state || !current(state.revision)) return;
    if (failure) void save(failure.attempted);
    if (state.error?.kind === 'read') void refresh();
  };

  const dismissError = () => {
    if (!state || !current(state.revision) || !failure || failure !== failedWrites.get(account)) {
      return;
    }
    clearBookmarkError(account);
    setSnapshot({ ...state, revision: ++revision.current, error: null });
  };

  return {
    id: state?.id ?? null,
    loading: !state,
    saving: state?.saving ?? false,
    error: state?.error?.kind ?? null,
    attempted: failure?.attempted,
    dismissError,
    retry,
    save,
  };
}
