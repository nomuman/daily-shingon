import { activeAccount, progressKey, requireActive, type Account } from '../storage/account';
import { entryStore, entryStoreFor } from '../storage/entryStore';
import { serializeSync } from '../sync/syncNow';
import { KEY_LAST_ACTIVE_DATE } from './engagement';
import { clearBookmarkError, KEY_EXPLORE_BOOKMARK, waitForBookmarkWrite } from './exploreBookmark';
import { KEY_START_DATE } from './programDay';
import { getAllKeys, multiRemove } from './storage';
import { supabase } from './supabase';

const dailyKeys = ['todayLog:action:', 'learnLog:', 'morningLog:', 'nightLog:'];

export async function clearLocalProgress(account: Account) {
  await waitForBookmarkWrite(account);
  const keys = await getAllKeys();
  const prefix = progressKey('', account);
  const target = keys.filter((key) => {
    if (!key.startsWith(prefix)) return false;
    const local = key.slice(prefix.length);
    return (
      local === KEY_START_DATE ||
      local === KEY_LAST_ACTIVE_DATE ||
      local === KEY_EXPLORE_BOOKMARK ||
      dailyKeys.some((part) => local.startsWith(part))
    );
  });
  const store = account.userId ? entryStoreFor(account.userId) : entryStore;
  await store.clearAll();
  await multiRemove(target);
  clearBookmarkError(account);
}

export function resetAllProgress(account = activeAccount()) {
  return serializeSync(account, async () => {
    if (account.userId) {
      if (!supabase) throw new Error('Sync is unavailable');
      const {
        data: { user },
        error,
      } = await supabase.auth.getUser();
      requireActive(account);
      if (error || user?.id !== account.userId) throw new Error('Please sign in again');
      const { error: deletionError } = await supabase
        .from('entries')
        .delete()
        .eq('user_id', account.userId);
      if (deletionError) throw deletionError;
    }
    await clearLocalProgress(account);
  });
}
