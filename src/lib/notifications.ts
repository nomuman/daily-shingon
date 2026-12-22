import { Platform } from 'react-native';

import english from '../locales/en/common.json';
import { getI18n } from './i18n';
import client from './notificationClient';
import { getSettings, setSettings, type NotificationSettings } from './settings';

export type NotificationIds = {
  morningId?: string;
  nightId?: string;
};

export type PermissionStatus = 'granted' | 'denied' | 'undetermined';

const ANDROID_CHANNEL_ID = 'dailyshingon-reminders';

function nativeNotifications(): typeof import('expo-notifications') {
  if (!client || Platform.OS === 'web') throw new Error('Reminders require iOS or Android');
  return client;
}

export function configureNotificationHandler() {
  if (Platform.OS === 'web') return;
  nativeNotifications().setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

const translate = (key: string, fallback: string) => {
  const i18n = getI18n();
  if (!i18n.isInitialized) return fallback;
  const value = i18n.t(key);
  return value === key ? fallback : value;
};

const getNotificationCopy = () => ({
  channelName: translate('notifications.channelName', english.notifications.channelName),
  morningTitle: translate('home.flowMorningTitle', english.home.flowMorningTitle),
  morningBody: translate('notifications.morning', english.notifications.morning),
  nightTitle: translate('home.flowNightTitle', english.home.flowNightTitle),
  nightBody: translate('notifications.night', english.notifications.night),
});

export async function configureNotificationChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  const { setNotificationChannelAsync, AndroidImportance } = nativeNotifications();
  const copy = getNotificationCopy();
  await setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
    name: copy.channelName,
    importance: AndroidImportance.DEFAULT,
  });
}

export async function ensureNotificationPermission(): Promise<PermissionStatus> {
  if (Platform.OS === 'web') return 'denied';
  const { getPermissionsAsync, requestPermissionsAsync } = nativeNotifications();
  const current = await getPermissionsAsync();
  if (current.status === 'granted') return 'granted';

  if (current.canAskAgain === false) return current.status;
  await configureNotificationChannel();
  const requested = await requestPermissionsAsync();
  return requested.status;
}

export function parseTimeToTrigger(time: string): { hour: number; minute: number } | null {
  const match = time.match(/^([01]\d|2[0-3]):([0-5]\d)$/);
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  return { hour, minute };
}

export async function scheduleDailyReminders(
  morningTime: string,
  nightTime: string,
): Promise<NotificationIds> {
  const morningTrigger = parseTimeToTrigger(morningTime);
  const nightTrigger = parseTimeToTrigger(nightTime);
  if (!morningTrigger || !nightTrigger) throw new Error('Invalid notification time');
  const { scheduleNotificationAsync, SchedulableTriggerInputTypes } = nativeNotifications();
  await configureNotificationChannel();
  const copy = getNotificationCopy();
  const schedule = (title: string, body: string, time: { hour: number; minute: number }) =>
    scheduleNotificationAsync({
      content: { title, body, sound: false },
      trigger: { type: SchedulableTriggerInputTypes.DAILY, ...time, channelId: ANDROID_CHANNEL_ID },
    });
  const morningId = await schedule(copy.morningTitle, copy.morningBody, morningTrigger);
  try {
    const nightId = await schedule(copy.nightTitle, copy.nightBody, nightTrigger);
    return { morningId, nightId };
  } catch (error) {
    await cancelDailyReminders({ morningId });
    throw error;
  }
}

export async function cancelDailyReminders(ids: NotificationIds): Promise<void> {
  if (!ids.morningId && !ids.nightId) return;
  const { cancelScheduledNotificationAsync } = nativeNotifications();
  const tasks: Promise<void>[] = [];
  if (ids.morningId) {
    tasks.push(cancelScheduledNotificationAsync(ids.morningId));
  }
  if (ids.nightId) {
    tasks.push(cancelScheduledNotificationAsync(ids.nightId));
  }
  const results = await Promise.allSettled(tasks);
  for (const result of results) if (result.status === 'rejected') throw result.reason;
}

type ReminderChange = Partial<Pick<NotificationSettings, 'enabled' | 'morningTime' | 'nightTime'>>;

let reminderQueue = Promise.resolve();

function enqueue<T>(action: () => Promise<T>) {
  const task = reminderQueue.then(action);
  reminderQueue = task.then(
    () => undefined,
    () => undefined,
  );
  return task;
}

export function updateReminders(change: ReminderChange) {
  return enqueue(() => applyReminderChange(change));
}

export function refreshReminders() {
  return enqueue(async () => {
    const saved = await getSettings();
    if (Platform.OS === 'web') return saved;
    const { status } = await nativeNotifications().getPermissionsAsync();
    if (saved.notifications.enabled) {
      if (status !== 'granted') {
        return applyReminderChange({ enabled: false }, { permissionStatus: status });
      }
      const pending = await nativeNotifications().getAllScheduledNotificationsAsync();
      const scheduled = new Set(pending.map((request) => request.identifier));
      const { morningId, nightId } = saved.notifications;
      if (
        !morningId ||
        !nightId ||
        morningId === nightId ||
        !scheduled.has(morningId) ||
        !scheduled.has(nightId)
      ) {
        return applyReminderChange(
          { enabled: false },
          { permissionStatus: status, missingSchedule: true },
        );
      }
    }
    if (saved.notifications.permissionStatus === status) return saved;
    const settings = {
      ...saved,
      notifications: { ...saved.notifications, permissionStatus: status },
    };
    await setSettings(settings);
    return settings;
  });
}

async function applyReminderChange(
  change: ReminderChange,
  observed?: Pick<NotificationSettings, 'permissionStatus' | 'missingSchedule'>,
) {
  const previous = await getSettings();
  const { pendingCancellation, morningId, nightId, ...current } = previous.notifications;
  if (pendingCancellation) await cancelDailyReminders(pendingCancellation);
  const next: NotificationSettings = { ...current, ...change, ...observed };
  if (next.enabled || (change.enabled === false && !observed?.missingSchedule))
    delete next.missingSchedule;
  if (morningId || nightId) next.pendingCancellation = { morningId, nightId };
  if (next.enabled) {
    next.permissionStatus = await ensureNotificationPermission();
    next.enabled = next.permissionStatus === 'granted';
  }
  if (next.enabled) {
    const ids = await scheduleDailyReminders(next.morningTime, next.nightTime);
    Object.assign(next, ids);
  }
  const settings = { ...previous, notifications: next };
  try {
    await setSettings(settings);
  } catch (error) {
    await cancelDailyReminders(next);
    throw error;
  }
  if (next.pendingCancellation) {
    await cancelDailyReminders(next.pendingCancellation);
    delete next.pendingCancellation;
    await setSettings(settings);
  }
  return settings;
}
