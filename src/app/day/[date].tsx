import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { AppIcon } from '../../components/AppIcon';
import BackButton from '../../components/BackButton';
import ErrorState from '../../components/ErrorState';
import Screen from '../../components/Screen';
import { getDayCard } from '../../content/curriculum30';
import { useContentLang } from '../../content/useContentLang';
import { isDayKey, parseISODateLocal } from '../../lib/date';
import { getLearnLog } from '../../lib/learnLog';
import { getMorningLog, isMorningComplete } from '../../lib/morningLog';
import { getNightLog, isNightComplete } from '../../lib/nightLog';
import { getProgramDayInfo } from '../../lib/programDay';
import { savedAction } from '../../lib/actionChoices';
import { getTodayActionSelection } from '../../lib/todayLog';
import { useResponsiveLayout } from '../../ui/responsive';
import { type Theme, useTheme, useThemedStyles } from '../../ui/theme';

async function loadDay(date: string) {
  const day = parseISODateLocal(date);
  const [morning, night, learn, action, info] = await Promise.all([
    getMorningLog(day),
    getNightLog(day),
    getLearnLog(day),
    getTodayActionSelection(day),
    getProgramDayInfo(day),
  ]);
  return { date, day, morning, night, learn, action, info };
}

export default function DayDetailScreen() {
  const { date } = useLocalSearchParams<{ date?: string }>();
  const router = useRouter();
  const { t } = useTranslation('common');
  const lang = useContentLang();
  const { theme } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { contentStyle } = useResponsiveLayout();
  const [data, setData] = useState<Awaited<ReturnType<typeof loadDay>> | null>(null);
  const [error, setError] = useState(false);

  useFocusEffect(
    useCallback(() => {
      if (error) return;
      if (!isDayKey(date)) return;
      let active = true;
      setData(null);
      void loadDay(date)
        .then((next) => {
          if (active) setData(next);
        })
        .catch(() => {
          if (active) setError(true);
        });
      return () => {
        active = false;
      };
    }, [date, error]),
  );

  if (!isDayKey(date)) return <ErrorState message={t('errors.invalidDate')} showBack />;
  if (error)
    return (
      <ErrorState
        message={t('errors.dataLoadFail')}
        onRetry={() => {
          setError(false);
        }}
        showBack
      />
    );
  if (!data || data.date !== date)
    return (
      <Screen>
        <ActivityIndicator color={theme.colors.accentDark} style={styles.loading} />
      </Screen>
    );

  const { day, morning, learn, night, action, info } = data;
  const lesson = getDayCard(lang, info.dayNumber);
  const chosen = savedAction(lesson, action)?.text;
  const status = (done: boolean, saved: boolean) =>
    done ? t('common.done') : saved ? t('common.saved') : t('home.unsaved');
  const nightChoices = night
    ? (['sange', 'hotsugan', 'ekou'] as const).flatMap((key) => {
        const choice = night[key];
        return choice ? [t(`night.steps.${key}.title`) + '  ' + t(`night.choices.${choice}`)] : [];
      })
    : [];
  const rows = [
    {
      key: 'morning',
      label: t('home.flowMorningTitle'),
      done: status(isMorningComplete(morning), !!morning),
      body: morning
        ? [
            morning.bodyDone && t('night.choices.body'),
            morning.speechDone && t('night.choices.speech'),
            morning.mindDone && t('night.choices.mind'),
          ]
            .filter(Boolean)
            .join(' / ')
        : '',
    },
    {
      key: 'learn',
      label: t('nav.learn'),
      done: status(!!learn, !!learn),
      body: learn ? lesson.title : '',
    },
    {
      key: 'night',
      label: t('home.flowNightTitle'),
      done: status(isNightComplete(night), !!night),
      body: nightChoices.join('\n'),
    },
  ] as const;
  return (
    <Screen>
      <ScrollView contentContainerStyle={[contentStyle, styles.page]}>
        <BackButton />
        <Text style={styles.date} accessibilityRole="header">
          {day.toLocaleDateString(lang === 'ja' ? 'ja-JP' : 'en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            weekday: 'short',
          })}
        </Text>
        {chosen && (
          <View style={styles.chosen}>
            <Text style={styles.label}>{t('home.todayAction')}</Text>
            <Text style={styles.body}>{chosen}</Text>
          </View>
        )}
        {rows.map((row) => (
          <Pressable
            key={row.key}
            accessibilityRole="button"
            onPress={() => router.push({ pathname: `/${row.key}`, params: { date } })}
            style={({ pressed }) => [styles.row, pressed && styles.pressed]}
          >
            <AppIcon name={row.key} size={22} color={theme.colors.accentDark} />
            <View style={styles.copy}>
              <View style={styles.rowHeader}>
                <Text style={styles.label}>{row.label}</Text>
                <Text style={styles.status}>{row.done}</Text>
              </View>
              {!!row.body && <Text style={styles.body}>{row.body}</Text>}
            </View>
            <AppIcon name="arrow-forward" size={19} />
          </Pressable>
        ))}
        <Text style={[styles.label, styles.note]}>{t('dayDetail.noteTitle')}</Text>
        {night?.note.trim() ? (
          <Text style={styles.body} selectable>
            {night.note}
          </Text>
        ) : (
          <Text style={styles.status}>{t('dayDetail.noteEmpty')}</Text>
        )}
      </ScrollView>
    </Screen>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    page: { padding: theme.spacing.lg, paddingBottom: 60, maxWidth: 720 },
    loading: { flex: 1 },
    date: {
      ...theme.font.displayBold,
      fontSize: 24,
      color: theme.colors.ink,
      lineHeight: 36,
      marginBottom: 16,
    },
    chosen: {
      backgroundColor: theme.colors.surfaceMuted,
      borderRadius: theme.radius.md,
      padding: 16,
      gap: 8,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      borderBottomColor: theme.colors.border,
      borderBottomWidth: 1,
      paddingVertical: 18,
    },
    pressed: { opacity: 0.65 },
    copy: { flex: 1, gap: 5 },
    rowHeader: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', gap: 10 },
    label: { ...theme.font.bodyBold, fontSize: 17, color: theme.colors.ink },
    body: {
      ...theme.font.bodyMedium,
      fontSize: 16,
      lineHeight: 25,
      color: theme.colors.ink,
    },
    status: {
      ...theme.font.body,
      fontSize: 14,
      lineHeight: 22,
      color: theme.colors.inkMuted,
    },
    note: { marginTop: 22, marginBottom: 12 },
  });
