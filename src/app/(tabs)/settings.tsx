import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import type { User } from '@supabase/supabase-js';
import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';

import { useTranslation } from 'react-i18next';
import { deleteAccount } from '../../lib/auth/deleteAccount';
import { signInWithEmailPassword, signUpWithEmailPassword } from '../../auth/signInWithEmail';
import { AppIcon } from '../../components/AppIcon';
import BackButton from '../../components/BackButton';
import ErrorState from '../../components/ErrorState';
import SyncNotice from '../../components/SyncNotice';
import Screen from '../../components/Screen';
import { getLanguagePreference, setLanguagePreference } from '../../lib/i18n';
import type { LanguagePreference } from '../../lib/i18n/storage';
import { updateReminders } from '../../lib/notifications';

import { resetAllProgress } from '../../lib/reset';
import { DEFAULT_SETTINGS, getSettings } from '../../lib/settings';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import { activeAccount, requireActive } from '../../storage/account';
import { syncNow } from '../../sync/syncNow';
import { useResponsiveLayout } from '../../ui/responsive';
import { useTheme, useThemedStyles } from '../../ui/theme';

type TimeField = 'morning' | 'night';

export default function SettingsScreen() {
  const router = useRouter();
  const [account] = useState(activeAccount);
  const { t } = useTranslation('common');
  const { theme, preference, setPreference } = useTheme();
  const responsive = useResponsiveLayout();
  const styles = useThemedStyles((theme) =>
    StyleSheet.create({
      screen: {
        flex: 1,
        backgroundColor: 'transparent',
      },
      content: {
        maxWidth: 720,
        padding: theme.spacing.lg,
        paddingBottom: 74,
        gap: theme.spacing.md,
      },
      backButton: {
        paddingHorizontal: theme.spacing.lg,
        paddingTop: theme.spacing.sm,
      },
      loadingWrap: {
        flex: 1,
      },
      loading: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'transparent',
      },
      loadingText: {
        color: theme.colors.inkMuted,
        fontFamily: theme.font.body,
      },
      headerTitle: {
        fontSize: 24,
        lineHeight: 36,
        color: theme.colors.ink,
        fontFamily: theme.font.displayBold,
      },

      noticeCard: {
        padding: theme.spacing.sm,
        borderRadius: theme.radius.md,
        backgroundColor: theme.colors.dangerSoft,
      },
      noticeText: {
        color: theme.colors.danger,
        fontFamily: theme.font.body,
      },
      card: {
        padding: theme.spacing.lg,
        borderRadius: theme.radius.lg,
        backgroundColor: theme.colors.surface,
        gap: theme.spacing.sm,
      },
      sectionTitle: {
        fontSize: 16,
        color: theme.colors.ink,
        fontFamily: theme.font.displayBold,
      },
      sectionSubtitle: {
        color: theme.colors.inkMuted,
        lineHeight: 20,
        fontFamily: theme.font.body,
      },
      sectionHint: {
        color: theme.colors.inkMuted,
        fontFamily: theme.font.body,
        marginTop: theme.spacing.sm,
      },
      switchRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
      },
      switchLabel: {
        color: theme.colors.ink,
        fontFamily: theme.font.bodyMedium,
      },
      inlineNotice: {
        gap: theme.spacing.sm,
        paddingTop: theme.spacing.sm,
      },
      inlineNoticeText: {
        color: theme.colors.inkMuted,
        fontFamily: theme.font.body,
      },
      optionList: {
        marginTop: theme.spacing.sm,
        borderRadius: theme.radius.md,
        borderWidth: 1,
        borderColor: theme.colors.border,
        backgroundColor: theme.colors.surface,
        overflow: 'hidden',
      },
      optionRow: {
        minHeight: 48,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: theme.spacing.md,
        paddingVertical: theme.spacing.sm,
      },
      optionRowDivider: {
        borderTopWidth: 1,
        borderTopColor: theme.colors.border,
      },
      optionRowPressed: {
        opacity: 0.85,
      },
      optionText: {
        flex: 1,
        fontSize: 15,
        color: theme.colors.ink,
        fontFamily: theme.font.body,
      },
      linkList: {
        marginTop: theme.spacing.sm,
        borderRadius: theme.radius.md,
        borderWidth: 1,
        borderColor: theme.colors.border,
        backgroundColor: theme.colors.surface,
        overflow: 'hidden',
      },
      linkRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: theme.spacing.md,
        paddingVertical: theme.spacing.sm,
        gap: theme.spacing.sm,
      },
      linkRowDivider: {
        borderTopWidth: 1,
        borderTopColor: theme.colors.border,
      },
      linkRowPressed: {
        opacity: 0.85,
      },
      linkText: {
        flexShrink: 1,
        fontSize: 15,
        color: theme.colors.ink,
        fontFamily: theme.font.body,
      },
      radioOuter: {
        width: 22,
        height: 22,
        borderRadius: 999,
        borderWidth: 2,
        borderColor: theme.colors.inkMuted,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: theme.spacing.sm,
      },
      radioInner: {
        width: 10,
        height: 10,
        borderRadius: 999,
        backgroundColor: theme.colors.ink,
      },
      ghostButton: {
        alignSelf: 'flex-start',
        minHeight: 38,
        paddingHorizontal: 12,
        borderRadius: 999,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: theme.colors.surfaceMuted,
      },
      ghostButtonPressed: {
        opacity: 0.85,
      },
      ghostButtonText: {
        color: theme.colors.ink,
        fontFamily: theme.font.bodyBold,
      },
      actionRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: theme.spacing.sm,
        marginTop: theme.spacing.sm,
      },
      actionButton: {
        minHeight: 46,
        paddingHorizontal: 14,
        borderRadius: theme.radius.md,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: theme.colors.accentSoft,
      },
      actionButtonPressed: {
        opacity: 0.85,
      },
      actionButtonText: {
        color: theme.colors.accentDark,
        fontFamily: theme.font.bodyBold,
      },
      actionButtonOutline: {
        minHeight: 46,
        paddingHorizontal: 14,
        borderRadius: theme.radius.md,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: theme.colors.border,
        backgroundColor: theme.colors.surface,
      },
      actionButtonOutlineText: {
        color: theme.colors.ink,
        fontFamily: theme.font.bodyBold,
      },
      authInput: {
        minHeight: 44,
        borderWidth: 1,
        borderColor: theme.colors.border,
        borderRadius: theme.radius.md,
        paddingHorizontal: 12,
        backgroundColor: theme.colors.surface,
        color: theme.colors.ink,
        fontFamily: theme.font.body,
      },
      authStatus: {
        color: theme.colors.inkMuted,
        fontFamily: theme.font.body,
        marginTop: theme.spacing.sm,
      },
      timeBlock: {
        gap: theme.spacing.xs,
      },
      timeLabel: {
        color: theme.colors.ink,
        fontFamily: theme.font.bodyMedium,
      },
      timeInput: {
        minHeight: 44,
        borderWidth: 1,
        borderColor: theme.colors.border,
        borderRadius: theme.radius.md,
        paddingHorizontal: 12,
        justifyContent: 'center',
        backgroundColor: theme.colors.surface,
      },
      timeInputPressed: {
        opacity: 0.85,
      },
      timeValue: {
        fontSize: 16,
        color: theme.colors.ink,
        fontFamily: theme.font.body,
      },
      dangerButton: {
        minHeight: 46,
        paddingHorizontal: 14,
        borderRadius: theme.radius.md,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: theme.colors.danger,
        backgroundColor: theme.colors.surface,
      },
      dangerButtonPressed: {
        opacity: 0.85,
      },
      dangerButtonText: {
        color: theme.colors.danger,
        fontFamily: theme.font.bodyBold,
      },
    }),
  );
  const [loading, setLoading] = useState(true);
  const [settings, setLocalSettings] = useState(DEFAULT_SETTINGS);
  const [morningInput, setMorningInput] = useState(DEFAULT_SETTINGS.notifications.morningTime);
  const [nightInput, setNightInput] = useState(DEFAULT_SETTINGS.notifications.nightTime);
  const [reminderBusy, setReminderBusy] = useState(false);
  const [showMorningPicker, setShowMorningPicker] = useState(false);
  const [showNightPicker, setShowNightPicker] = useState(false);
  const [fatalError, setFatalError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [syncBusy, setSyncBusy] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [languagePref, setLanguagePref] = useState<LanguagePreference>('system');

  const [reload, setReload] = useState(0);
  useEffect(() => {
    let active = true;
    getSettings()
      .then((saved) => {
        if (!active) return;
        setLocalSettings(saved);
        setMorningInput(saved.notifications.morningTime);
        setNightInput(saved.notifications.nightTime);
        setFatalError(null);
      })
      .catch(() => {
        if (active) setFatalError(t('errors.settingsLoadFail'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [t, reload]);

  const retry = () => {
    setLoading(true);
    setReload((value) => value + 1);
  };

  useEffect(() => {
    getLanguagePreference().then(setLanguagePref);
  }, []);

  useEffect(() => {
    if (!supabase) return;
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setAuthUser(session?.user ?? null);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const reminderEnabled = settings.notifications.enabled;
  const permissionStatus = settings.notifications.permissionStatus;
  const appExtra = (Constants.expoConfig?.extra ?? {}) as {
    privacyPolicyUrl?: string;
    contactUrl?: string;
  };
  const privacyPolicyUrl = appExtra.privacyPolicyUrl ?? '';
  const contactUrl = appExtra.contactUrl ?? '';

  const validateTime = (value: string) => {
    return /^([01]\d|2[0-3]):([0-5]\d)$/.test(value);
  };

  const toTimeString = (date: Date) => {
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${hours}:${minutes}`;
  };

  const timeToDate = (time: string) => {
    if (!validateTime(time)) return new Date();
    const [h, m] = time.split(':').map(Number);
    const date = new Date();
    date.setHours(h, m, 0, 0);
    return date;
  };

  const updateNotificationState = (saved: typeof settings) => {
    setLocalSettings(saved);
    setMorningInput(saved.notifications.morningTime);
    setNightInput(saved.notifications.nightTime);
  };

  const saveReminderChange = async (change: Parameters<typeof updateReminders>[0]) => {
    setReminderBusy(true);
    setNotice(null);
    try {
      const saved = await updateReminders(change);
      updateNotificationState(saved);
      if (change.enabled && !saved.notifications.enabled)
        setNotice(t('settings.notifications.permissionRequired'));
    } catch {
      const saved = await getSettings().catch(() => settings);
      updateNotificationState(saved);
      const key =
        change.enabled === false ? 'stopFail' : change.enabled ? 'scheduleFail' : 'rescheduleFail';
      setNotice(t(`settings.notifications.${key}`));
    } finally {
      setReminderBusy(false);
    }
  };

  const commitTime = (field: TimeField, value: string) => {
    setShowMorningPicker(false);
    setShowNightPicker(false);
    if (!validateTime(value)) {
      updateNotificationState(settings);
      setNotice(t('settings.time.invalid'));
      return;
    }
    void saveReminderChange(field === 'morning' ? { morningTime: value } : { nightTime: value });
  };

  const handleTimeChange = (field: TimeField) => (event: DateTimePickerEvent, date?: Date) => {
    if (event.type === 'dismissed' || !date) {
      setShowMorningPicker(false);
      setShowNightPicker(false);
      updateNotificationState(settings);
      return;
    }
    const value = toTimeString(date);
    if (Platform.OS !== 'ios') {
      commitTime(field, value);
      return;
    }
    if (field === 'morning') setMorningInput(value);
    else setNightInput(value);
  };

  const openSystemSettings = async () => {
    try {
      await Linking.openSettings();
    } catch {
      setNotice(t('settings.systemSettingsFail'));
    }
  };

  const openPrivacyPolicy = async () => {
    if (!privacyPolicyUrl) {
      setNotice(t('settings.legal.missingUrl'));
      return;
    }
    try {
      await WebBrowser.openBrowserAsync(privacyPolicyUrl);
    } catch {
      setNotice(t('settings.legal.openFail'));
    }
  };

  const openContactPage = async () => {
    if (!contactUrl) {
      setNotice(t('settings.contact.missingUrl'));
      return;
    }
    try {
      await WebBrowser.openBrowserAsync(contactUrl);
    } catch {
      setNotice(t('settings.contact.openFail'));
    }
  };

  const handleSignIn = async () => {
    setAuthNotice(null);
    if (!isSupabaseConfigured) {
      setAuthNotice(t('settings.sync.sessionFail'));
      return;
    }
    const email = authEmail.trim();
    if (!email) {
      setAuthNotice(t('settings.sync.emailRequired'));
      return;
    }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      setAuthNotice(t('settings.sync.emailInvalid'));
      return;
    }
    if (!authPassword) {
      setAuthNotice(t('settings.sync.passwordRequired'));
      return;
    }
    setAuthBusy(true);
    try {
      await signInWithEmailPassword(email, authPassword);
      setAuthNotice(t('settings.sync.signInSuccess'));
    } catch {
      setAuthNotice(t('settings.sync.signInFail'));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignUp = async () => {
    setAuthNotice(null);
    if (!isSupabaseConfigured) {
      setAuthNotice(t('settings.sync.sessionFail'));
      return;
    }
    const email = authEmail.trim();
    if (!email) {
      setAuthNotice(t('settings.sync.emailRequired'));
      return;
    }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      setAuthNotice(t('settings.sync.emailInvalid'));
      return;
    }
    if (!authPassword || authPassword.length < 8) {
      setAuthNotice(t('settings.sync.passwordWeak'));
      return;
    }
    setAuthBusy(true);
    try {
      await signUpWithEmailPassword(email, authPassword);
      setAuthNotice(t('settings.sync.signUpSuccess'));
    } catch {
      setAuthNotice(t('settings.sync.signUpFail'));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    setAuthNotice(null);
    if (!isSupabaseConfigured) {
      setAuthNotice(t('settings.sync.sessionFail'));
      return;
    }
    setAuthBusy(true);
    try {
      requireActive(account);
      if (!supabase) return;
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
    } catch {
      setAuthNotice(t('settings.sync.signOutFail'));
    } finally {
      setAuthBusy(false);
    }
  };

  const confirmAction = (
    title: string,
    body: string,
    confirm: string,
    action: () => Promise<void>,
  ) => {
    if (Platform.OS === 'web') {
      if (window.confirm(`${title}\n\n${body}`)) void action();
      return;
    }
    Alert.alert(title, body, [
      { text: t('common.cancel'), style: 'cancel' },
      { text: confirm, style: 'destructive', onPress: action },
    ]);
  };

  const handleDeleteAccount = () => {
    if (authBusy || syncBusy || !account.userId) return;
    confirmAction(
      t('settings.sync.deleteAccountTitle'),
      t('settings.sync.deleteAccountBody'),
      t('settings.sync.deleteAccountConfirm'),
      async () => {
        setAuthBusy(true);
        setAuthNotice(null);
        try {
          await deleteAccount(account);
        } catch {
          setAuthNotice(t('settings.sync.deleteAccountFail'));
        } finally {
          setAuthBusy(false);
        }
      },
    );
  };

  const handleSyncNow = async () => {
    setAuthNotice(null);
    if (!isSupabaseConfigured) {
      setAuthNotice(t('settings.sync.sessionFail'));
      return;
    }
    if (!authUser) {
      setAuthNotice(t('settings.sync.signInRequired'));
      return;
    }
    setSyncBusy(true);
    try {
      requireActive(account);
      await syncNow(account);
      setAuthNotice(t('settings.sync.syncSuccess'));
    } catch {
      setAuthNotice(t('settings.sync.syncFail'));
    } finally {
      setSyncBusy(false);
    }
  };

  const handleReset = () => {
    if (authBusy || syncBusy) return;
    confirmAction(
      t('settings.reset.title'),
      t(account.userId ? 'settings.reset.signedInBody' : 'settings.reset.body'),
      t('settings.reset.confirm'),
      async () => {
        setAuthBusy(true);
        try {
          await resetAllProgress(account);
          setNotice(t('settings.reset.success'));
        } catch {
          setNotice(t('settings.reset.fail'));
        } finally {
          setAuthBusy(false);
        }
      },
    );
  };

  const settingsSummary = useMemo(() => {
    return reminderEnabled ? t('settings.notifications.on') : t('settings.notifications.off');
  }, [reminderEnabled, t]);

  const authStatus = useMemo(() => {
    if (!authUser) return t('settings.sync.signedOut');
    if (authUser.email) return t('settings.sync.signedIn', { email: authUser.email });
    return t('settings.sync.signedInNoEmail');
  }, [authUser, t]);

  const languageOptions = useMemo(
    () => [
      { value: 'system' as const, label: t('settings.language.system') },
      { value: 'ja' as const, label: t('settings.language.japanese') },
      { value: 'en' as const, label: t('settings.language.english') },
    ],
    [t],
  );

  const themeOptions = useMemo(
    () => [
      { value: 'system' as const, label: t('settings.theme.system') },
      { value: 'light' as const, label: t('settings.theme.light') },
      { value: 'dark' as const, label: t('settings.theme.dark') },
    ],
    [t],
  );

  const handleLanguageSelect = async (value: LanguagePreference) => {
    setLanguagePref(value);
    await setLanguagePreference(value);
  };

  if (loading) {
    return (
      <Screen edges={['top']}>
        <View style={styles.loadingWrap}>
          <BackButton style={styles.backButton} />
          <View style={styles.loading}>
            <Text style={styles.loadingText}>{t('common.loadingSimple')}</Text>
          </View>
        </View>
      </Screen>
    );
  }

  if (fatalError) {
    return <ErrorState message={fatalError} onRetry={retry} showBack />;
  }

  return (
    <Screen edges={['top']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          style={styles.screen}
          contentContainerStyle={[responsive.contentStyle, styles.content]}
        >
          <BackButton />
          <Text accessibilityRole="header" style={styles.headerTitle}>
            {t('settings.headerTitle')}
          </Text>

          {!!notice && (
            <View style={styles.noticeCard}>
              <Text accessibilityRole="alert" style={styles.noticeText}>
                {notice}
              </Text>
            </View>
          )}

          <View style={styles.card}>
            <Text accessibilityRole="header" style={styles.sectionTitle}>
              {t('settings.language.title')}
            </Text>
            <Text style={styles.sectionSubtitle}>{t('settings.language.description')}</Text>

            <View style={styles.optionList}>
              {languageOptions.map((option, index) => (
                <Pressable
                  key={option.value}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: languagePref === option.value }}
                  onPress={() => handleLanguageSelect(option.value)}
                  style={({ pressed }) => [
                    styles.optionRow,
                    index > 0 && styles.optionRowDivider,
                    pressed && styles.optionRowPressed,
                  ]}
                >
                  <View style={styles.radioOuter}>
                    {languagePref === option.value && <View style={styles.radioInner} />}
                  </View>
                  <Text style={styles.optionText}>{option.label}</Text>
                </Pressable>
              ))}
            </View>

            <Text style={styles.sectionHint}>{t('settings.language.note')}</Text>
          </View>

          <View style={styles.card}>
            <Text accessibilityRole="header" style={styles.sectionTitle}>
              {t('settings.theme.title')}
            </Text>
            <Text style={styles.sectionSubtitle}>{t('settings.theme.description')}</Text>

            <View style={styles.optionList}>
              {themeOptions.map((option, index) => (
                <Pressable
                  key={option.value}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: preference === option.value }}
                  onPress={() => setPreference(option.value)}
                  style={({ pressed }) => [
                    styles.optionRow,
                    index > 0 && styles.optionRowDivider,
                    pressed && styles.optionRowPressed,
                  ]}
                >
                  <View style={styles.radioOuter}>
                    {preference === option.value && <View style={styles.radioInner} />}
                  </View>
                  <Text style={styles.optionText}>{option.label}</Text>
                </Pressable>
              ))}
            </View>
          </View>

          {Platform.OS !== 'web' && (
            <>
              <View style={styles.card}>
                <Text accessibilityRole="header" style={styles.sectionTitle}>
                  {t('settings.notifications.title')}
                </Text>
                {settings.notifications.pendingCancellation && (
                  <Pressable
                    accessibilityRole="button"
                    disabled={reminderBusy}
                    onPress={() => void saveReminderChange({})}
                    style={styles.inlineNotice}
                  >
                    <Text style={styles.inlineNoticeText}>
                      {t('settings.notifications.retryCancellation')}
                    </Text>
                  </Pressable>
                )}
                <Text style={styles.sectionSubtitle}>
                  {t('common.statusWithValue', { value: settingsSummary })}
                </Text>

                <View style={styles.switchRow}>
                  <Text style={styles.switchLabel}>{t('settings.notifications.toggle')}</Text>
                  <Switch
                    value={reminderEnabled}
                    accessibilityLabel={t('settings.notifications.toggle')}
                    disabled={reminderBusy}
                    onValueChange={(enabled) => void saveReminderChange({ enabled })}
                    trackColor={{
                      false: theme.colors.border,
                      true: theme.colors.accentSoft,
                    }}
                    thumbColor={reminderEnabled ? theme.colors.accent : theme.colors.surface}
                    ios_backgroundColor={theme.colors.surfaceMuted}
                  />
                </View>

                {permissionStatus === 'denied' && (
                  <View style={styles.inlineNotice}>
                    <Text style={styles.inlineNoticeText}>
                      {t('settings.notifications.permissionDenied')}
                    </Text>
                    <Pressable
                      accessibilityRole="button"
                      onPress={openSystemSettings}
                      style={({ pressed }) => [
                        styles.ghostButton,
                        pressed && styles.ghostButtonPressed,
                      ]}
                    >
                      <Text style={styles.ghostButtonText}>
                        {t('settings.notifications.openSettings')}
                      </Text>
                    </Pressable>
                  </View>
                )}
              </View>

              <View style={styles.card}>
                <Text accessibilityRole="header" style={styles.sectionTitle}>
                  {t('settings.time.title')}
                </Text>

                <View style={styles.timeBlock}>
                  <Text style={styles.timeLabel}>{t('settings.time.morning')}</Text>
                  <Pressable
                    disabled={reminderBusy || showMorningPicker || showNightPicker}
                    onPress={() => setShowMorningPicker(true)}
                    style={({ pressed }) => [styles.timeInput, pressed && styles.timeInputPressed]}
                  >
                    <Text style={styles.timeValue}>{morningInput}</Text>
                  </Pressable>
                  {showMorningPicker && (
                    <DateTimePicker
                      mode="time"
                      display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                      value={timeToDate(morningInput)}
                      onChange={handleTimeChange('morning')}
                    />
                  )}
                  {showMorningPicker && Platform.OS === 'ios' && (
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => commitTime('morning', morningInput)}
                      style={({ pressed }) => [
                        styles.ghostButton,
                        pressed && styles.ghostButtonPressed,
                      ]}
                    >
                      <Text style={styles.ghostButtonText}>{t('common.done')}</Text>
                    </Pressable>
                  )}
                </View>

                <View style={styles.timeBlock}>
                  <Text style={styles.timeLabel}>{t('settings.time.night')}</Text>
                  <Pressable
                    disabled={reminderBusy || showMorningPicker || showNightPicker}
                    onPress={() => setShowNightPicker(true)}
                    style={({ pressed }) => [styles.timeInput, pressed && styles.timeInputPressed]}
                  >
                    <Text style={styles.timeValue}>{nightInput}</Text>
                  </Pressable>
                  {showNightPicker && (
                    <DateTimePicker
                      mode="time"
                      display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                      value={timeToDate(nightInput)}
                      onChange={handleTimeChange('night')}
                    />
                  )}
                  {showNightPicker && Platform.OS === 'ios' && (
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => commitTime('night', nightInput)}
                      style={({ pressed }) => [
                        styles.ghostButton,
                        pressed && styles.ghostButtonPressed,
                      ]}
                    >
                      <Text style={styles.ghostButtonText}>{t('common.done')}</Text>
                    </Pressable>
                  )}
                </View>
              </View>
            </>
          )}
          <View style={styles.card}>
            <Text accessibilityRole="header" style={styles.sectionTitle}>
              {t('settings.sync.title')}
            </Text>
            <Text style={styles.sectionSubtitle}>
              {t(isSupabaseConfigured ? 'settings.sync.description' : 'settings.sync.localOnly')}
            </Text>
            {isSupabaseConfigured && (
              <>
                <Text style={styles.authStatus}>{authStatus}</Text>
                <SyncNotice />
                {!!authNotice && (
                  <Text accessibilityLiveRegion="polite" style={styles.sectionHint}>
                    {authNotice}
                  </Text>
                )}

                <View style={styles.actionRow}>
                  {!authUser ? (
                    <View style={{ flex: 1 }}>
                      <TextInput
                        value={authEmail}
                        onChangeText={setAuthEmail}
                        accessibilityLabel={t('settings.sync.emailPlaceholder')}
                        placeholder={t('settings.sync.emailPlaceholder')}
                        placeholderTextColor={theme.colors.inkMuted}
                        keyboardType="email-address"
                        autoCapitalize="none"
                        autoCorrect={false}
                        editable={isSupabaseConfigured}
                        style={styles.authInput}
                      />
                      <TextInput
                        value={authPassword}
                        onChangeText={setAuthPassword}
                        accessibilityLabel={t('settings.sync.passwordPlaceholder')}
                        placeholder={t('settings.sync.passwordPlaceholder')}
                        placeholderTextColor={theme.colors.inkMuted}
                        secureTextEntry
                        autoCapitalize="none"
                        autoCorrect={false}
                        editable={isSupabaseConfigured}
                        style={[styles.authInput, { marginTop: theme.spacing.sm }]}
                      />
                      <Pressable
                        accessibilityRole="button"
                        onPress={handleSignIn}
                        disabled={authBusy || syncBusy || !isSupabaseConfigured}
                        style={({ pressed }) => [
                          styles.actionButton,
                          pressed && styles.actionButtonPressed,
                          (authBusy || syncBusy || !isSupabaseConfigured) && { opacity: 0.6 },
                          { marginTop: theme.spacing.sm },
                        ]}
                      >
                        <Text style={styles.actionButtonText}>{t('settings.sync.signIn')}</Text>
                      </Pressable>
                      <Pressable
                        accessibilityRole="button"
                        onPress={handleSignUp}
                        disabled={authBusy || syncBusy || !isSupabaseConfigured}
                        style={({ pressed }) => [
                          styles.actionButtonOutline,
                          pressed && styles.actionButtonPressed,
                          (authBusy || syncBusy || !isSupabaseConfigured) && { opacity: 0.6 },
                          { marginTop: theme.spacing.sm },
                        ]}
                      >
                        <Text style={styles.actionButtonOutlineText}>
                          {t('settings.sync.signUp')}
                        </Text>
                      </Pressable>
                    </View>
                  ) : (
                    <View style={{ flex: 1, gap: theme.spacing.sm }}>
                      <Pressable
                        accessibilityRole="button"
                        onPress={handleSyncNow}
                        disabled={syncBusy || authBusy || !authUser}
                        style={({ pressed }) => [
                          styles.actionButton,
                          pressed && styles.actionButtonPressed,
                          (syncBusy || authBusy || !authUser) && { opacity: 0.6 },
                        ]}
                      >
                        <Text style={styles.actionButtonText}>{t('settings.sync.syncNow')}</Text>
                      </Pressable>
                      <Pressable
                        accessibilityRole="button"
                        onPress={handleSignOut}
                        disabled={authBusy || syncBusy || !isSupabaseConfigured}
                        style={({ pressed }) => [
                          styles.actionButtonOutline,
                          pressed && styles.actionButtonPressed,
                          (authBusy || syncBusy || !isSupabaseConfigured) && { opacity: 0.6 },
                        ]}
                      >
                        <Text style={styles.actionButtonOutlineText}>
                          {t('settings.sync.signOut')}
                        </Text>
                      </Pressable>
                      <Pressable
                        accessibilityRole="button"
                        onPress={handleDeleteAccount}
                        disabled={authBusy || syncBusy || !isSupabaseConfigured}
                        style={({ pressed }) => [
                          styles.dangerButton,
                          pressed && styles.dangerButtonPressed,
                          (authBusy || syncBusy || !isSupabaseConfigured) && { opacity: 0.6 },
                        ]}
                      >
                        <Text style={styles.dangerButtonText}>
                          {t('settings.sync.deleteAccount')}
                        </Text>
                      </Pressable>
                    </View>
                  )}
                </View>
              </>
            )}
          </View>

          <View style={styles.card}>
            <Text accessibilityRole="header" style={styles.sectionTitle}>
              {t('settings.reset.sectionTitle')}
            </Text>
            <Text style={styles.sectionSubtitle}>{t('settings.reset.sectionBody')}</Text>
            <Pressable
              accessibilityRole="button"
              disabled={authBusy || syncBusy}
              onPress={handleReset}
              style={({ pressed }) => [styles.dangerButton, pressed && styles.dangerButtonPressed]}
            >
              <Text style={styles.dangerButtonText}>{t('settings.reset.button')}</Text>
            </Pressable>
          </View>

          <View style={styles.card}>
            <Text accessibilityRole="header" style={styles.sectionTitle}>
              {t('settings.updates.title')}
            </Text>
            <Text style={styles.sectionSubtitle}>{t('settings.updates.body')}</Text>
            <View style={styles.linkList}>
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push('/updates')}
                style={({ pressed }) => [styles.linkRow, pressed && styles.linkRowPressed]}
              >
                <Text style={styles.linkText}>{t('settings.updates.open')}</Text>
                <AppIcon name="arrow-forward" size={18} color={theme.colors.inkMuted} />
              </Pressable>
            </View>
          </View>

          <View style={styles.card}>
            <Text accessibilityRole="header" style={styles.sectionTitle}>
              {t('settings.legal.title')}
            </Text>
            <Text style={styles.sectionSubtitle}>{t('settings.legal.body')}</Text>
            <View style={styles.linkList}>
              <Pressable
                accessibilityRole="button"
                onPress={openPrivacyPolicy}
                style={({ pressed }) => [styles.linkRow, pressed && styles.linkRowPressed]}
              >
                <Text style={styles.linkText}>{t('settings.legal.privacy')}</Text>
                <AppIcon name="arrow-ne" size={18} color={theme.colors.inkMuted} />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push('/licenses')}
                style={({ pressed }) => [
                  styles.linkRow,
                  styles.linkRowDivider,
                  pressed && styles.linkRowPressed,
                ]}
              >
                <Text style={styles.linkText}>{t('settings.legal.licenses')}</Text>
                <AppIcon name="arrow-forward" size={18} color={theme.colors.inkMuted} />
              </Pressable>
            </View>
          </View>

          <View style={styles.card}>
            <Text accessibilityRole="header" style={styles.sectionTitle}>
              {t('settings.contact.title')}
            </Text>
            <Text style={styles.sectionSubtitle}>{t('settings.contact.body')}</Text>
            <View style={styles.linkList}>
              <Pressable
                accessibilityRole="button"
                onPress={openContactPage}
                style={({ pressed }) => [styles.linkRow, pressed && styles.linkRowPressed]}
              >
                <Text style={styles.linkText}>{t('settings.contact.open')}</Text>
                <AppIcon name="arrow-ne" size={18} color={theme.colors.inkMuted} />
              </Pressable>
            </View>
          </View>

          <View style={styles.card}>
            <Text accessibilityRole="header" style={styles.sectionTitle}>
              {t('settings.disclaimer.title')}
            </Text>
            <Text style={styles.sectionSubtitle}>{t('settings.disclaimer.body')}</Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
