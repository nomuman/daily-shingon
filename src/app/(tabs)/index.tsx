import { type Href, useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator,
  AppState,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';

import AppButton from '../../components/AppButton';
import { AppIcon } from '../../components/AppIcon';
import Dawn from '../../components/Dawn';
import SyncNotice from '../../components/SyncNotice';
import Screen from '../../components/Screen';
import { getDayCard } from '../../content/curriculum30';
import { useContentLang } from '../../content/useContentLang';
import { parseISODateLocal } from '../../lib/date';
import { getReturnStatus } from '../../lib/engagement';
import { getLastNDaysStatus, nextStep } from '../../lib/history';
import { getProgramDayInfo } from '../../lib/programDay';
import { recommendedAction, savedAction } from '../../lib/actionChoices';
import { getTodayActionSelection } from '../../lib/todayLog';
import { type Theme, useTheme, useThemedStyles } from '../../ui/theme';

async function readToday() {
  const now = new Date();
  const [info, selection, history, activity] = await Promise.all([
    getProgramDayInfo(now),
    getTodayActionSelection(now),
    getLastNDaysStatus(7, now),
    getReturnStatus(now),
  ]);
  return { info, selection, history, activity };
}

export default function HomeScreen() {
  const router = useRouter();
  const { t } = useTranslation('common');
  const { theme } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { width, height } = useWindowDimensions();
  const diameter = Math.round(Math.min(240, width * 0.58, height * 0.34));
  const lang = useContentLang();
  const locale = lang === 'ja' ? 'ja-JP' : 'en-US';
  const [data, setData] = useState<Awaited<ReturnType<typeof readToday>> | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [failed, setFailed] = useState(false);

  useFocusEffect(
    useCallback(() => {
      if (failed) return;
      let revision = 0;
      let timer: ReturnType<typeof setTimeout>;
      const refresh = () => {
        clearTimeout(timer);
        const now = new Date();
        const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
        timer = setTimeout(refresh, midnight.getTime() - now.getTime() + 100);
        const current = ++revision;
        setData(null);
        void readToday()
          .then((result) => {
            if (current === revision) setData(result);
          })
          .catch(() => {
            if (current === revision) {
              setData(null);
              setFailed(true);
            }
          });
      };
      refresh();
      const subscription = AppState.addEventListener('change', (state) => {
        if (state === 'active') refresh();
      });
      return () => {
        revision++;
        clearTimeout(timer);
        subscription.remove();
      };
    }, [failed]),
  );

  const history = data?.history ?? [];
  const today = history[0];
  const card = data ? getDayCard(lang, data.info.dayNumber) : null;
  const action =
    data && card ? (savedAction(card, data.selection) ?? recommendedAction(card)) : null;
  const next = today ? nextStep(today) : null;
  const hasRecent = history.some((day) => day.morningSaved || day.learnDone || day.nightSaved);
  const entries = [
    {
      key: 'morning',
      title: t('home.flowMorningTitle'),
      detail: undefined,
      done: today?.morningDone,
      saved: today?.morningSaved,
    },
    {
      key: 'learn',
      title: t('home.flowLearnTitle'),
      detail: undefined,
      done: today?.learnDone,
      saved: today?.learnDone,
    },
    {
      key: 'night',
      title: t('home.flowNightTitle'),
      detail: today?.nightHasNote ? t('home.savedNote') : undefined,
      done: today?.nightDone,
      saved: today?.nightSaved,
    },
  ] as const;
  const status = (done: boolean | undefined, saved: boolean | undefined) =>
    done === undefined || saved === undefined
      ? undefined
      : done
        ? t('common.done')
        : saved
          ? t('common.saved')
          : t('home.unsaved');
  const closeMenu = () => setMenuOpen(false);
  const navigate = (href: Href) => {
    closeMenu();
    router.push(href);
  };
  const openDay = (date: string) => navigate({ pathname: '/day/[date]', params: { date } });
  const date = today ? parseISODateLocal(today.dateISO) : new Date();
  const summary = data?.info.isComplete
    ? t('home.statusComplete')
    : data?.activity.isReturn
      ? t('home.statusReturn')
      : null;

  const primaryLabel =
    next === 'history' ? t('home.nextHistory') : next ? t(`home.nextAction.${next}`) : '';
  const recordLoadState = (
    <View style={styles.loading}>
      {failed ? (
        <>
          <Text accessibilityRole="alert" style={styles.summary}>
            {t('errors.dataLoadFail')}
          </Text>
          <AppButton label={t('common.retry')} variant="link" onPress={() => setFailed(false)} />
        </>
      ) : (
        <ActivityIndicator
          accessibilityLabel={t('common.loading')}
          color={theme.colors.accentDark}
        />
      )}
    </View>
  );

  return (
    <Screen style={styles.paper}>
      <ScrollView contentContainerStyle={styles.page}>
        <View style={styles.top}>
          <Text style={styles.date}>
            {date.toLocaleDateString(locale, {
              month: 'long',
              day: 'numeric',
              weekday: 'short',
            })}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('home.menu')}
            accessibilityState={{ expanded: menuOpen }}
            onPress={() => setMenuOpen(true)}
            style={({ pressed }) => [styles.menuButton, pressed && styles.pressed]}
          >
            <Text style={styles.menuLabel}>{t('home.menu')}</Text>
            <View style={styles.menuIcon} />
          </Pressable>
        </View>

        <SyncNotice openSettings={() => router.push('/settings')} />
        <View style={styles.aboveDawn} />
        <Dawn diameter={diameter} />
        <View style={styles.belowDawn} />
        <Text accessibilityRole="header" style={[styles.heading, lang === 'ja' && styles.japanese]}>
          {t('home.exploreQuestion')}
        </Text>
        <Text style={styles.summary}>{t('home.exploreLead')}</Text>
        <View style={styles.aboveAction} />
        <AppButton
          label={t('home.exploreCta')}
          onPress={() => router.push('/explore')}
          size="lg"
          style={styles.primary}
          rightIcon={<AppIcon name="arrow-forward" size={19} color={theme.colors.surface} />}
        />
        <View style={styles.practice}>
          <Text style={styles.practiceLabel}>{t('home.practiceEntry')}</Text>
          {action && today && next ? (
            <>
              <Text style={styles.practiceAction}>{action.text}</Text>
              {!!summary && <Text style={styles.summary}>{summary}</Text>}
              <AppButton
                label={primaryLabel}
                variant="link"
                onPress={() =>
                  next === 'history' ? openDay(today.dateISO) : router.push(`/${next}`)
                }
              />
            </>
          ) : (
            recordLoadState
          )}
        </View>
        <View style={styles.belowAction} />
      </ScrollView>

      <Modal visible={menuOpen} onRequestClose={closeMenu} animationType="fade">
        <Screen style={styles.paper}>
          <ScrollView contentContainerStyle={styles.menu}>
            <View style={styles.top}>
              <Text accessibilityRole="header" style={styles.brand}>
                {t('app.name')}
              </Text>
              <AppButton label={t('home.closeMenu')} variant="link" onPress={closeMenu} />
            </View>
            <AppButton
              label={t('home.exploreCta')}
              variant="link"
              onPress={() => navigate('/explore')}
            />
            {data && card ? (
              <>
                <Text style={styles.dayCount}>
                  {data.info.isStarted
                    ? t('home.dayCount', { day: data.info.dayNumber })
                    : t('home.curriculumPreview')}
                </Text>
                <Text accessibilityRole="header" style={styles.section}>
                  {card.title}
                </Text>
              </>
            ) : (
              recordLoadState
            )}

            {entries.map((entry) => (
              <Pressable
                key={entry.key}
                accessibilityRole="button"
                accessibilityLabel={[entry.title, status(entry.done, entry.saved), entry.detail]
                  .filter(Boolean)
                  .join(', ')}
                onPress={() => navigate(`/${entry.key}`)}
                style={({ pressed }) => [styles.row, pressed && styles.pressed]}
              >
                <AppIcon name={entry.key} color={theme.colors.accentDark} size={23} />
                <View style={styles.copy}>
                  <Text style={styles.label}>{entry.title}</Text>
                  {!!entry.detail && <Text style={styles.description}>{entry.detail}</Text>}
                </View>
                <AppIcon
                  name={entry.saved ? 'check' : 'arrow-forward'}
                  size={19}
                  color={entry.saved ? theme.colors.success : theme.colors.inkMuted}
                />
              </Pressable>
            ))}

            <View style={styles.weekHeader}>
              <Text accessibilityRole="header" style={styles.section}>
                {t('home.recentTitle')}
              </Text>
              <AppButton
                label={t('home.recentCta')}
                variant="link"
                size="sm"
                onPress={() => navigate('/history')}
              />
            </View>
            <View style={styles.week}>
              {[...history].reverse().map((day) => {
                const current = day.dateISO === today?.dateISO;
                const value = parseISODateLocal(day.dateISO);
                const detail = t('home.daySummary', {
                  morning: status(day.morningDone, day.morningSaved),
                  lesson: status(day.learnDone, day.learnDone),
                  night: status(day.nightDone, day.nightSaved),
                });
                return (
                  <Pressable
                    key={day.dateISO}
                    accessibilityRole="button"
                    accessibilityLabel={`${value.toLocaleDateString(locale, { dateStyle: 'long' })}, ${detail}`}
                    onPress={() => openDay(day.dateISO)}
                    style={({ pressed }) => [
                      styles.day,
                      current && styles.currentDay,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text style={[styles.weekday, current && styles.currentText]}>
                      {value.toLocaleDateString(locale, { weekday: 'narrow' })}
                    </Text>
                    <Text style={[styles.number, current && styles.currentText]}>
                      {value.getDate()}
                    </Text>
                    {hasRecent && (
                      <View style={styles.marks}>
                        {[day.morningSaved, day.learnDone, day.nightSaved].map((filled, index) => (
                          <View
                            key={index}
                            style={[
                              styles.dot,
                              filled && styles.filled,
                              current && styles.currentMark,
                              current && filled && styles.currentFilled,
                            ]}
                          />
                        ))}
                      </View>
                    )}
                  </Pressable>
                );
              })}
            </View>
            {hasRecent && <Text style={styles.footnote}>{t('home.historyFootnote')}</Text>}
            <View style={styles.library}>
              <AppButton
                label={t('learn.moreCards')}
                size="md"
                variant="outline"
                style={styles.libraryButton}
                onPress={() => navigate('/learn/cards')}
              />
              <AppButton
                label={t('learn.moreGlossary')}
                size="md"
                variant="outline"
                style={styles.libraryButton}
                onPress={() => navigate('/learn/glossary')}
              />
            </View>
            <View style={styles.tools}>
              <AppButton
                variant="link"
                label={t('onboarding.kicker')}
                onPress={() => navigate('/onboarding')}
              />
              <AppButton
                variant="link"
                label={t('nav.settings')}
                onPress={() => navigate('/settings')}
              />
            </View>
          </ScrollView>
        </Screen>
      </Modal>
    </Screen>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    paper: { backgroundColor: theme.colors.homeBackground },
    page: {
      flexGrow: 1,
      width: '100%',
      maxWidth: 620,
      alignSelf: 'center',
      paddingHorizontal: 26,
      paddingTop: 18,
    },
    loading: {
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: 52,
      paddingVertical: theme.spacing.sm,
    },
    top: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      flexWrap: 'wrap',
      columnGap: 14,
    },
    date: { ...theme.font.bodyMedium, fontSize: 14, color: theme.colors.inkMuted },
    menuButton: { flexDirection: 'row', alignItems: 'center', minHeight: 44, gap: 10 },
    menuLabel: { ...theme.font.bodyMedium, fontSize: 14, color: theme.colors.ink },
    menuIcon: {
      width: 19,
      height: 8,
      borderTopWidth: 1.5,
      borderBottomWidth: 1.5,
      borderColor: theme.colors.ink,
    },
    aboveDawn: { flexGrow: 1.2, minHeight: 24 },
    belowDawn: { flexGrow: 1, minHeight: 20 },
    aboveAction: { flexGrow: 1, minHeight: 24 },
    belowAction: { flexGrow: 1, minHeight: 28 },
    heading: {
      ...theme.font.displayBold,
      fontSize: 27,
      lineHeight: 42,
      color: theme.colors.ink,
      textAlign: 'center',
    },
    japanese: { letterSpacing: 2 },
    summary: {
      ...theme.font.bodyMedium,
      fontSize: 15,
      color: theme.colors.inkMuted,
      textAlign: 'center',
      lineHeight: 23,
      marginTop: 10,
    },
    primary: { alignSelf: 'center', minWidth: 192, minHeight: 54, borderRadius: 40 },
    practice: {
      alignItems: 'center',
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: theme.colors.border,
      marginTop: 28,
      paddingTop: 18,
      gap: 4,
    },
    practiceLabel: {
      ...theme.font.body,
      color: theme.colors.inkMuted,
      fontSize: 13,
      lineHeight: 20,
      textAlign: 'center',
    },
    practiceAction: {
      ...theme.font.bodyMedium,
      color: theme.colors.ink,
      fontSize: 16,
      lineHeight: 26,
      textAlign: 'center',
    },
    menu: {
      width: '100%',
      maxWidth: 620,
      alignSelf: 'center',
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: 18,
    },
    brand: {
      flexShrink: 1,
      ...theme.font.displayBold,
      fontSize: 21,
      color: theme.colors.ink,
      letterSpacing: 0.6,
    },
    tools: {
      flexDirection: 'row',
      justifyContent: 'space-around',
      flexWrap: 'wrap',
      marginTop: 12,
    },
    dayCount: {
      ...theme.font.bodyMedium,
      fontSize: 14,
      color: theme.colors.inkMuted,
      fontVariant: ['tabular-nums'],
      marginTop: 18,
      marginBottom: 6,
    },
    section: {
      ...theme.font.bodyBold,
      fontSize: 18,
      lineHeight: 27,
      color: theme.colors.ink,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      minHeight: 56,
      paddingVertical: 12,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: theme.colors.border,
      gap: 14,
    },
    copy: { flex: 1, gap: 4 },
    label: { color: theme.colors.ink, fontSize: 16, ...theme.font.bodyBold },
    description: {
      ...theme.font.body,
      color: theme.colors.inkMuted,
      fontSize: 14,
      lineHeight: 22,
    },
    pressed: { opacity: 0.65 },
    weekHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      flexWrap: 'wrap',
      marginTop: 14,
    },
    week: { flexDirection: 'row', marginHorizontal: -4, marginTop: 5 },
    day: {
      flex: 1,
      gap: 5,
      paddingVertical: 9,
      borderRadius: theme.radius.md,
      alignItems: 'center',
    },
    currentDay: { backgroundColor: theme.colors.ink },
    weekday: { ...theme.font.bodyMedium, fontSize: 13, color: theme.colors.inkMuted },
    number: {
      ...theme.font.bodyBold,
      fontSize: 17,
      color: theme.colors.ink,
      fontVariant: ['tabular-nums'],
    },
    currentText: { color: theme.colors.surface },
    marks: { flexDirection: 'row', gap: 3, marginTop: 2 },
    dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: theme.colors.border },
    filled: { backgroundColor: theme.colors.accentDark },
    currentMark: { backgroundColor: theme.colors.surface, opacity: 0.31 },
    currentFilled: { opacity: 1 },
    footnote: {
      fontSize: 13,
      lineHeight: 21,
      ...theme.font.body,
      color: theme.colors.inkMuted,
      marginTop: 9,
    },
    library: { flexDirection: 'row', gap: 12, flexWrap: 'wrap', marginTop: 22 },
    libraryButton: { flexBasis: 124, flexGrow: 1 },
  });
