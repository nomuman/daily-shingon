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

type Snapshot = {
  account: Account;
  revision: number;
  id: string | null;
  saving: boolean;
  error: 'read' | 'write' | null;
  attempted?: string | null;
};

export function useExploreBookmark() {
  const account = activeAccount();
  const key = progressKey(KEY_EXPLORE_BOOKMARK, account);
  const revision = useRef(0);
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const state = snapshot?.account === account ? snapshot : null;

  const refresh = useCallback(async () => {
    const ticket = ++revision.current;
    const current = () => ticket === revision.current && account === activeAccount();
    setSnapshot(null);
    await waitForBookmarkWrite(account);
    if (!current()) return;
    try {
      const raw = await getString(key);
      const id = raw && lessonIds.has(raw) ? raw : null;
      if (current()) setSnapshot({ account, revision: ticket, id, saving: false, error: null });
    } catch {
      if (current()) {
        setSnapshot({ account, revision: ticket, id: null, saving: false, error: 'read' });
      }
    }
  }, [account, key]);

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
      state.revision !== revision.current ||
      account !== activeAccount() ||
      state.error === 'read' ||
      pendingWrites.has(key) ||
      (id !== null && !lessonIds.has(id))
    ) {
      return false;
    }

    const ticket = ++revision.current;
    const current = () => ticket === revision.current && account === activeAccount();
    setSnapshot({ ...state, saving: true, error: null });
    const write = id === null ? removeItem(key) : setString(key, id);
    pendingWrites.set(key, write);
    try {
      await write;
      if (!current()) return false;
      setSnapshot({ account, revision: ticket, id, saving: false, error: null });
      return true;
    } catch {
      if (current()) {
        setSnapshot({ ...state, revision: ticket, saving: false, error: 'write', attempted: id });
      }
      return false;
    } finally {
      pendingWrites.delete(key);
    }
  };

  const retry = () => {
    if (state?.revision !== revision.current || account !== activeAccount()) return;
    if (state.error === 'write' && state.attempted !== undefined) void save(state.attempted);
    if (state.error === 'read') void refresh();
  };

  return {
    id: state?.id ?? null,
    loading: !state,
    saving: state?.saving ?? false,
    error: state?.error ?? null,
    retry,
    save,
  };
}
