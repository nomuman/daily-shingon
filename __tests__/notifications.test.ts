import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_SETTINGS, getSettings, setSettings } from '../src/lib/settings';
import {
  updateReminders,
  cancelDailyReminders,
  ensureNotificationPermission,
  parseTimeToTrigger,
  scheduleDailyReminders,
} from '../src/lib/notifications';

jest.mock('react-native', () => ({
  Platform: {
    OS: 'android',
    select: (spec: { android: any; default: any }) =>
      spec && spec.android ? spec.android : spec?.default,
  },
}));

const mockScheduleNotificationAsync = jest.fn();
const mockCancelScheduledNotificationAsync = jest.fn();
const mockSetNotificationChannelAsync = jest.fn();
const mockGetPermissionsAsync = jest.fn();
const mockRequestPermissionsAsync = jest.fn();

jest.mock('expo-notifications', () => ({
  setNotificationChannelAsync: (...args: unknown[]) => mockSetNotificationChannelAsync(...args),
  getPermissionsAsync: (...args: unknown[]) => mockGetPermissionsAsync(...args),
  requestPermissionsAsync: (...args: unknown[]) => mockRequestPermissionsAsync(...args),
  scheduleNotificationAsync: (...args: unknown[]) => mockScheduleNotificationAsync(...args),
  cancelScheduledNotificationAsync: (...args: unknown[]) =>
    mockCancelScheduledNotificationAsync(...args),
  AndroidImportance: { DEFAULT: 'default' },
  SchedulableTriggerInputTypes: { DAILY: 'daily' },
}));

describe('notifications', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    mockScheduleNotificationAsync.mockReset();
    mockCancelScheduledNotificationAsync.mockReset();
    mockSetNotificationChannelAsync.mockReset();
    mockGetPermissionsAsync.mockReset();
    mockRequestPermissionsAsync.mockReset();
  });

  it('parses valid times and rejects invalid formats', () => {
    expect(parseTimeToTrigger('07:30')).toEqual({ hour: 7, minute: 30 });
    expect(parseTimeToTrigger('23:59')).toEqual({ hour: 23, minute: 59 });
    expect(parseTimeToTrigger('24:00')).toBeNull();
    expect(parseTimeToTrigger('7:3')).toBeNull();
  });

  it('requests permissions when not granted', async () => {
    mockGetPermissionsAsync.mockResolvedValue({ status: 'denied' });
    mockRequestPermissionsAsync.mockResolvedValue({ status: 'granted' });
    const result = await ensureNotificationPermission();
    expect(result).toBe('granted');
  });

  it('schedules reminders with valid times', async () => {
    mockScheduleNotificationAsync
      .mockResolvedValueOnce('morning-id')
      .mockResolvedValueOnce('night-id');

    const ids = await scheduleDailyReminders('07:30', '21:45');
    expect(ids).toEqual({ morningId: 'morning-id', nightId: 'night-id' });
    expect(mockSetNotificationChannelAsync).toHaveBeenCalledTimes(1);
    expect(mockScheduleNotificationAsync).toHaveBeenCalledTimes(2);

    const morningCall = mockScheduleNotificationAsync.mock.calls[0][0];
    expect(morningCall.trigger).toMatchObject({ hour: 7, minute: 30, type: 'daily' });
  });

  it('cancels the morning reminder when scheduling the night reminder fails', async () => {
    mockScheduleNotificationAsync
      .mockResolvedValueOnce('morning')
      .mockRejectedValueOnce(new Error('night failed'));
    await expect(scheduleDailyReminders('06:00', '21:00')).rejects.toThrow('night failed');
    expect(mockCancelScheduledNotificationAsync).toHaveBeenCalledWith('morning');
  });

  it('throws when times are invalid', async () => {
    await expect(scheduleDailyReminders('25:00', '09:00')).rejects.toThrow(
      'Invalid notification time',
    );
    expect(mockSetNotificationChannelAsync).not.toHaveBeenCalled();
    expect(mockScheduleNotificationAsync).not.toHaveBeenCalled();
  });

  it('cancels scheduled reminders by id', async () => {
    await cancelDailyReminders({ morningId: 'm1', nightId: 'n1' });
    expect(mockCancelScheduledNotificationAsync).toHaveBeenCalledTimes(2);
  });

  it('keeps both existing reminders if saving the replacement fails', async () => {
    const old = {
      notifications: {
        ...DEFAULT_SETTINGS.notifications,
        enabled: true,
        morningId: 'old-am',
        nightId: 'old-pm',
        permissionStatus: 'granted' as const,
      },
    };
    await setSettings(old);
    mockGetPermissionsAsync.mockResolvedValue({ status: 'granted' });
    mockScheduleNotificationAsync.mockResolvedValueOnce('new-am').mockResolvedValueOnce('new-pm');
    jest.mocked(AsyncStorage.setItem).mockRejectedValueOnce(new Error('full'));
    await expect(updateReminders({ morningTime: '06:00' })).rejects.toThrow('full');

    expect(mockCancelScheduledNotificationAsync.mock.calls).toEqual([['new-am'], ['new-pm']]);
    expect(await getSettings()).toEqual(old);
  });

  it('retries a failed cancellation even if reminders have since been switched off', async () => {
    await setSettings({
      notifications: {
        ...DEFAULT_SETTINGS.notifications,
        enabled: true,
        morningId: 'am',
        nightId: 'pm',
      },
    });
    mockCancelScheduledNotificationAsync.mockRejectedValueOnce(new Error('busy'));
    await expect(updateReminders({ enabled: false })).rejects.toThrow('busy');
    expect((await getSettings()).notifications.enabled).toBe(false);
    mockCancelScheduledNotificationAsync.mockClear();
    await updateReminders({ enabled: false });
    expect(mockCancelScheduledNotificationAsync).toHaveBeenCalledWith('am');
    expect(mockScheduleNotificationAsync).not.toHaveBeenCalled();
    mockCancelScheduledNotificationAsync.mockClear();
    await updateReminders({ enabled: false });
    expect(mockCancelScheduledNotificationAsync).not.toHaveBeenCalled();
  });

  it('serializes two quick time changes without losing the first one', async () => {
    await Promise.all([
      updateReminders({ morningTime: '06:45' }),
      updateReminders({ nightTime: '20:15' }),
    ]);
    expect((await getSettings()).notifications).toMatchObject({
      morningTime: '06:45',
      nightTime: '20:15',
    });
    expect(mockScheduleNotificationAsync).not.toHaveBeenCalled();
  });
});
