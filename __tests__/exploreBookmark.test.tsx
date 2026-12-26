import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useEffect } from 'react';
import { AppState } from 'react-native';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';

import { KEY_EXPLORE_BOOKMARK as key, useExploreBookmark } from '../src/lib/exploreBookmark';
import { activateAccount, progressKey } from '../src/storage/account';

const mockFocused = createContext(true);
jest.mock('expo-router', () => {
  const React = jest.requireActual<typeof import('react')>('react');
  return {
    useFocusEffect(effect: () => void) {
      const focused = React.useContext(mockFocused);
      React.useEffect(() => {
        if (focused) return effect();
      }, [effect, focused]);
    },
  };
});

let bookmark: ReturnType<typeof useExploreBookmark>;
let tree: ReactTestRenderer | undefined;

function Probe() {
  const value = useExploreBookmark();
  useEffect(() => {
    bookmark = value;
  }, [value]);
  return null;
}

async function render(focused = true) {
  await act(async () => {
    const ui = (
      <mockFocused.Provider value={focused}>
        <Probe />
      </mockFocused.Provider>
    );
    if (tree) tree.update(ui);
    else tree = create(ui);
  });
}

async function save(id: string | null, expected = true) {
  await act(async () => {
    await expect(bookmark.save(id)).resolves.toBe(expected);
  });
}

beforeEach(async () => {
  activateAccount(null);
  await AsyncStorage.clear();
  jest.clearAllMocks();
});

afterEach(async () => {
  await act(async () => tree?.unmount());
  tree = undefined;
  jest.restoreAllMocks();
  activateAccount(null);
});

it('only writes an explicit lesson ID, replacing or removing the one bookmark', async () => {
  await render();
  expect(bookmark).toMatchObject({ id: null, loading: false, saving: false, error: null });
  expect(AsyncStorage.setItem).not.toHaveBeenCalled();
  await save('voice');
  expect(bookmark.id).toBe('voice');
  await save('mandala');
  expect(await AsyncStorage.getAllKeys()).toEqual([key]);
  expect(await AsyncStorage.getItem(key)).toBe('mandala');
  await save(null);
  expect(bookmark.id).toBeNull();
  expect(await AsyncStorage.getAllKeys()).toEqual([]);
});

it('ignores obsolete data without writing on read and rejects invalid IDs', async () => {
  await AsyncStorage.setItem(key, 'removed-lesson');
  await render();
  expect(bookmark).toMatchObject({ id: null, error: null });
  await save('unknown', false);
  expect(await AsyncStorage.getItem(key)).toBe('removed-lesson');
  await save('purpose');
  expect(await AsyncStorage.getItem(key)).toBe('purpose');
});

it('blocks changes after a read error until a successful retry', async () => {
  await AsyncStorage.setItem(key, 'voice');
  jest.mocked(AsyncStorage.getItem).mockRejectedValueOnce(new Error('unavailable'));
  await render();
  expect(bookmark).toMatchObject({ id: null, error: 'read', loading: false });
  await save('mandala', false);
  await act(async () => bookmark.retry());
  expect(bookmark).toMatchObject({ id: 'voice', error: null, loading: false });
});

it('preserves the saved ID and retries the exact failed change, including removal', async () => {
  await AsyncStorage.setItem(key, 'voice');
  await render();
  jest.mocked(AsyncStorage.setItem).mockRejectedValueOnce(new Error('full'));
  await save('mandala', false);
  expect(bookmark).toMatchObject({ id: 'voice', error: 'write', saving: false });
  await act(async () => bookmark.retry());
  expect(bookmark).toMatchObject({ id: 'mandala', error: null });
  expect(await AsyncStorage.getItem(key)).toBe('mandala');

  jest.mocked(AsyncStorage.removeItem).mockRejectedValueOnce(new Error('busy'));
  await save(null, false);
  expect(bookmark).toMatchObject({ id: 'mandala', error: 'write', saving: false });
  await act(async () => bookmark.retry());
  expect(bookmark).toMatchObject({ id: null, error: null });
  expect(await AsyncStorage.getItem(key)).toBeNull();
});

it('discards stale callbacks and keeps the guest and each signed-in account separate', async () => {
  await render();
  await save('purpose');
  const stale = bookmark;
  activateAccount('alice');
  await expect(stale.save(null)).resolves.toBe(false);
  await render();
  expect(bookmark.id).toBeNull();
  await save('voice');
  expect(await AsyncStorage.getItem(progressKey(key))).toBe('voice');
  activateAccount('bob');
  await render();
  expect(bookmark.id).toBeNull();
  activateAccount(null);
  await render();
  expect(bookmark.id).toBe('purpose');
  await expect(stale.save(null)).resolves.toBe(false);
});

it('refreshes on focus and foreground, ignoring older reads and stale buttons', async () => {
  const listen = jest.spyOn(AppState, 'addEventListener').mockReturnValue({ remove: jest.fn() });
  let finish!: (value: string) => void;
  jest
    .mocked(AsyncStorage.getItem)
    .mockReturnValueOnce(new Promise((resolve) => (finish = resolve)));
  await render();
  expect(bookmark.loading).toBe(true);
  await save('purpose', false);
  await AsyncStorage.setItem(key, 'mandala');
  await act(async () => listen.mock.calls[0][1]('active'));
  await act(async () => finish('voice'));
  expect(bookmark.id).toBe('mandala');
  const stale = bookmark;
  await render(false);
  await save(null, false);
  await AsyncStorage.setItem(key, 'purpose');
  await render(true);
  expect(bookmark.id).toBe('purpose');
  await expect(stale.save(null)).resolves.toBe(false);
});

function delayNextWrite() {
  let finish!: () => void;
  const delay = new Promise<void>((resolve) => (finish = resolve));
  jest.mocked(AsyncStorage.setItem).mockImplementationOnce(async (name, value) => {
    await delay;
    await AsyncStorage.multiSet([[name, value]]);
  });
  return finish;
}

it('does not let a late write update a new account or block its own save', async () => {
  const alice = activateAccount('alice');
  await render();
  const finish = delayNextWrite();
  let saved!: Promise<boolean>;
  await act(async () => {
    saved = bookmark.save('voice');
  });
  activateAccount('bob');
  await render();
  await save('mandala');
  finish();
  await expect(saved).resolves.toBe(false);
  expect(bookmark.id).toBe('mandala');
  expect(await AsyncStorage.getItem(progressKey(key, alice))).toBe('voice');
  expect(await AsyncStorage.getItem(progressKey(key))).toBe('mandala');
});

it('waits for a pending write on refocus and prevents double taps', async () => {
  await render();
  const finish = delayNextWrite();
  let saved!: Promise<boolean>;
  await act(async () => {
    saved = bookmark.save('voice');
    await expect(bookmark.save('mandala')).resolves.toBe(false);
  });
  expect(bookmark).toMatchObject({ id: null, saving: true });
  await render(false);
  await render(true);
  expect(bookmark.loading).toBe(true);
  await act(async () => {
    finish();
    await saved;
  });
  expect(bookmark).toMatchObject({ id: 'voice', saving: false, loading: false, error: null });
  expect(AsyncStorage.setItem).toHaveBeenCalledTimes(1);
});
