import AsyncStorage from '@react-native-async-storage/async-storage';

import { getProgramDayInfo, KEY_START_DATE } from '../src/lib/programDay';
import { getLearnLog, setLearnLog } from '../src/lib/learnLog';
import { activateAccount } from '../src/storage/account';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

describe('curriculum start', () => {
  beforeEach(async () => {
    activateAccount(null);
    await AsyncStorage.clear();
  });

  it('previews Day 1 without saving anything, including for past dates', async () => {
    for (const today of [new Date(2025, 3, 6, 12), new Date(2025, 2, 1, 12)]) {
      const info = await getProgramDayInfo(today);
      expect(info).toMatchObject({ isStarted: false, dayNumber: 1, isComplete: false });
      await expect(getLearnLog(today)).resolves.toBeNull();
    }
    await expect(AsyncStorage.getAllKeys()).resolves.toEqual([]);
  });

  it('starts on the first saved record and does not move on later saves or past-date reads', async () => {
    const first = new Date(2025, 0, 20, 12);
    await setLearnLog(first);
    expect(await getProgramDayInfo(first)).toEqual({
      isStarted: true,
      startDateISO: '2025-01-20',
      dayNumber: 1,
      isComplete: false,
    });
    await getProgramDayInfo(new Date(2025, 0, 1, 12));
    await setLearnLog(new Date(2025, 0, 10, 12));
    await setLearnLog(new Date(2025, 0, 21, 12));
    expect(await getProgramDayInfo(new Date(2025, 0, 21, 12))).toMatchObject({
      dayNumber: 2,
      startDateISO: '2025-01-20',
    });
    await expect(AsyncStorage.getItem(KEY_START_DATE)).resolves.toBe('2025-01-20');
  });

  it('uses the explicitly selected record date when the first save is backdated', async () => {
    await getProgramDayInfo(new Date(2025, 3, 6, 12));
    await setLearnLog(new Date(2025, 3, 1, 12));
    expect(await getProgramDayInfo(new Date(2025, 3, 6, 12))).toMatchObject({
      isStarted: true,
      startDateISO: '2025-04-01',
      dayNumber: 6,
    });
  });

  it('does not start when saving the first record fails', async () => {
    jest.mocked(AsyncStorage.setItem).mockRejectedValueOnce(new Error('Storage unavailable'));
    await expect(setLearnLog(new Date(2025, 0, 20, 12))).rejects.toThrow('Storage unavailable');
    await expect(AsyncStorage.getItem(KEY_START_DATE)).resolves.toBeNull();
  });

  it('returns Day 30 on the 30th day', async () => {
    await AsyncStorage.setItem(KEY_START_DATE, '2025-01-01');
    expect(await getProgramDayInfo(new Date(2025, 0, 30, 12))).toMatchObject({
      isStarted: true,
      dayNumber: 30,
      isComplete: false,
    });
  });

  it('clamps to Day 30 after Day 31 and marks complete', async () => {
    await AsyncStorage.setItem(KEY_START_DATE, '2025-01-01');
    expect(await getProgramDayInfo(new Date(2025, 0, 31, 12))).toMatchObject({
      dayNumber: 30,
      isComplete: true,
    });
  });
});
