import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator,
  AppState,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import AppButton from '../../components/AppButton';
import { AppIcon } from '../../components/AppIcon';
import Dawn from '../../components/Dawn';
import ErrorState from '../../components/ErrorState';
import SyncNotice from '../../components/SyncNotice';
import Screen from '../../components/Screen';
import { getDayCard } from '../../content/curriculum30';
import { useContentLang } from '../../content/useContentLang';
import { parseISODateLocal } from '../../lib/date';
import { getReturnStatus } from '../../lib/engagement';
import { getLastNDaysStatus, nextStep } from '../../lib/history';
import { getProgramDayInfo } from '../../lib/programDay';
import { savedAction } from '../../lib/actionChoices';
import { getTodayActionSelection } from '../../lib/todayLog';
import { useResponsiveLayout } from '../../ui/responsive';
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
  const { width, contentStyle } = useResponsiveLayout();
  const wide = width >= 860;
  const lang = useContentLang();
  const locale = lang === 'ja' ? 'ja-JP' : 'en-US';
  const [data, setData] = useState<Awaited<ReturnType<typeof readToday>> | null>(null);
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
        void readToday()
          .then((result) => {
            if (current === revision) setData(result);
          })
          .catch(() => {
            if (current === revision) setFailed(true);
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

  if (failed)
    return (
      <ErrorState
        message={t('errors.dataLoadFail')}
        onRetry={() => {
          setFailed(false);
        }}
      />
    );
  if (!data)
    return (
      <Screen contentStyle={styles.loading}>
        <ActivityIndicator color={theme.colors.accentDark} />
      </Screen>
    );

  const { info, selection, history, activity } = data;
  const today = history[0];
  const card = getDayCard(lang, info.dayNumber);
  const chosen = savedAction(card, selection)?.text;
  const next = nextStep(today);
  const hasRecent = history.some((day) => day.morningSaved || day.learnDone || day.nightSaved);
  const entries = [
    {
      key: 'morning',
      title: t('home.flowMorningTitle'),
      body: t('home.flowMorningBody'),
      done: today.morningDone,
      saved: today.morningSaved,
    },
    {
      key: 'learn',
      title: t('home.flowLearnTitle'),
      body: chosen ? card.title : t('home.flowLearnBody'),
      done: today.learnDone,
      saved: today.learnDone,
    },
    {
      key: 'night',
      title: t('home.flowNightTitle'),
      body: today.nightHasNote ? t('home.savedNote') : t('home.flowNightBody'),
      done: today.nightDone,
      saved: today.nightSaved,
    },
  ] as const;
  const status = (done: boolean, saved: boolean) =>
    done ? t('common.done') : saved ? t('common.saved') : t('home.unsaved');
  const openDay = (date: string) => router.push({ pathname: '/day/[date]', params: { date } });
  const date = parseISODateLocal(today.dateISO);
  const summary = info.isComplete
    ? t('home.statusComplete')
    : activity.isReturn
      ? t('home.statusReturn')
      : null;

  return (
    <Screen edges={['top']}>
      <ScrollView contentContainerStyle={[styles.page, contentStyle]}>
        <View style={styles.top}>
          <Text style={styles.brand}>{t('app.name')}</Text>
          <View style={styles.tools}>
            <AppButton
              variant="link"
              size="sm"
              label={t('onboarding.kicker')}
              onPress={() => router.push('/onboarding')}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('nav.settings')}
              onPress={() => router.push('/settings')}
              style={({ pressed }) => [styles.settings, pressed && styles.pressed]}
            >
              <AppIcon name="settings" size={23} />
            </Pressable>
          </View>
        </View>

        <SyncNotice openSettings={() => router.push('/settings')} />
        <View style={[styles.layout, wide && styles.wide]}>
          <View style={[styles.lead, wide && styles.leadWide]}>
            <Dawn expanded={wide} />
            <View style={styles.dateLine}>
              <Text style={styles.date}>
                {date.toLocaleDateString(locale, {
                  month: 'long',
                  day: 'numeric',
                  weekday: 'short',
                })}
              </Text>
              <Text style={styles.dayCount}>{t('home.dayCount', { day: info.dayNumber })}</Text>
            </View>
            <Text accessibilityRole="header" style={styles.heading}>
              {chosen || card.title}
            </Text>
            {!!summary && <Text style={styles.summary}>{summary}</Text>}
            <AppButton
              label={next === 'history' ? t('home.nextHistory') : t(`home.nextAction.${next}`)}
              onPress={() =>
                next === 'history' ? openDay(today.dateISO) : router.push(`/${next}`)
              }
              size="lg"
              rightIcon={<AppIcon name="arrow-forward" size={20} color={theme.colors.surface} />}
            />
          </View>

          <View style={wide && styles.side}>
            <Text accessibilityRole="header" style={styles.section}>
              {t('home.flowTitle')}
            </Text>
            {entries
              .filter((entry) => entry.key !== next)
              .map((entry) => (
                <Pressable
                  key={entry.key}
                  accessibilityRole="button"
                  accessibilityLabel={`${entry.title}, ${status(entry.done, entry.saved)}, ${entry.body}`}
                  onPress={() => router.push(`/${entry.key}`)}
                  style={({ pressed }) => [styles.row, pressed && styles.pressed]}
                >
                  <AppIcon name={entry.key} color={theme.colors.accentDark} size={23} />
                  <View style={styles.copy}>
                    <View style={styles.line}>
                      <Text style={styles.label}>{entry.title}</Text>
                      {entry.saved && (
                        <Text style={[styles.status, entry.done && styles.done]}>
                          {status(entry.done, true)}
                        </Text>
                      )}
                    </View>
                    <Text style={styles.description}>{entry.body}</Text>
                  </View>
                  <AppIcon
                    name={entry.done ? 'check' : 'arrow-forward'}
                    size={19}
                    color={entry.done ? theme.colors.success : theme.colors.inkMuted}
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
                onPress={() => router.push('/history')}
              />
            </View>
            <View style={styles.week}>
              {[...history].reverse().map((day) => {
                const current = day.dateISO === today.dateISO;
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
                onPress={() => router.push('/learn/cards')}
              />
              <AppButton
                label={t('learn.moreGlossary')}
                size="md"
                variant="outline"
                style={styles.libraryButton}
                onPress={() => router.push('/learn/glossary')}
              />
            </View>
          </View>
        </View>
      </ScrollView>
    </Screen>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    page: { paddingHorizontal: theme.spacing.lg, paddingTop: 12, paddingBottom: 56 },
    loading: { alignItems: 'center', justifyContent: 'center' },
    top: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 12,
      gap: 14,
    },
    brand: {
      flexShrink: 1,
      ...theme.font.displayBold,
      fontSize: 21,
      color: theme.colors.ink,
      letterSpacing: 0.6,
    },
    tools: { flexDirection: 'row', alignItems: 'center' },
    settings: {
      width: 46,
      height: 46,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: -6,
    },
    layout: { gap: 26 },
    wide: { flexDirection: 'row', alignItems: 'flex-start', gap: 52, marginTop: 18 },
    lead: { gap: 13 },
    leadWide: { flex: 1.05 },
    side: { flex: 1 },
    dateLine: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
      flexWrap: 'wrap',
      marginTop: 4,
    },
    date: { ...theme.font.bodyBold, fontSize: 15, color: theme.colors.ink },
    dayCount: {
      ...theme.font.bodyMedium,
      fontSize: 14,
      color: theme.colors.inkMuted,
      fontVariant: ['tabular-nums'],
    },
    heading: {
      ...theme.font.displayBold,
      fontSize: 25,
      lineHeight: 36,
      color: theme.colors.ink,
      marginBottom: 6,
    },
    summary: {
      ...theme.font.bodyMedium,
      fontSize: 15,
      color: theme.colors.inkMuted,
      lineHeight: 23,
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
      paddingVertical: 15,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: theme.colors.border,
      gap: 14,
    },
    copy: { flex: 1, gap: 4 },
    line: { flexDirection: 'row', alignItems: 'baseline', gap: 9, flexWrap: 'wrap' },
    label: { color: theme.colors.ink, fontSize: 16, ...theme.font.bodyBold },
    status: { ...theme.font.bodyMedium, color: theme.colors.inkMuted, fontSize: 13 },
    done: { color: theme.colors.success },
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
