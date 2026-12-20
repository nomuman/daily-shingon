import { useFocusEffect, useRouter } from 'expo-router';
import type { TFunction } from 'i18next';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useTranslation } from 'react-i18next';
import BackButton from '../components/BackButton';
import ErrorState from '../components/ErrorState';
import Screen from '../components/Screen';
import AppButton from '../components/AppButton';
import { AppIcon } from '../components/AppIcon';
import { parseISODateLocal } from '../lib/date';
import { chartValue, getLastNDaysStatusBatched, monthGrid, yearSummary } from '../lib/heatmap365';
import { type DailyStatus } from '../lib/history';
import { useResponsiveLayout } from '../ui/responsive';
import { useTheme, useThemedStyles, type Theme } from '../ui/theme';

const labelForCount = (t: TFunction<'common'>, count: number) => {
  if (count >= 3) return t('history.count3');
  if (count === 2) return t('history.count2');
  if (count === 1) return t('history.count1');
  return t('common.none');
};

export default function HistoryScreen() {
  const router = useRouter();
  const { t, i18n } = useTranslation('common');
  const locale = i18n.language.startsWith('ja') ? 'ja-JP' : 'en-US';
  const { theme } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { width, contentStyle } = useResponsiveLayout();
  const [days, setDays] = useState<DailyStatus[]>([]);
  const [failed, setFailed] = useState(false);
  const [index, setIndex] = useState(0);
  const [mode, setMode] = useState<'month' | 'notes' | 'year'>('month');

  useFocusEffect(
    useCallback(() => {
      if (failed) return;
      let mounted = true;
      void getLastNDaysStatusBatched(365, 60)
        .then((rows) => {
          if (mounted) setDays(rows);
        })
        .catch(() => {
          if (mounted) setFailed(true);
        });
      return () => {
        mounted = false;
      };
    }, [failed]),
  );

  if (failed)
    return (
      <ErrorState
        message={t('errors.historyLoadFail')}
        onRetry={() => {
          setFailed(false);
        }}
        showBack
      />
    );
  if (!days.length)
    return (
      <Screen>
        <ActivityIndicator style={styles.loading} color={theme.colors.accentDark} />
      </Screen>
    );

  const { months, daysSaved } = yearSummary(days);
  const month = months[Math.min(index, months.length - 1)].month;
  const grid = monthGrid(days, month);
  const notes = days.filter((day) => day.nightHasNote);
  const recent = days.slice(0, 7);
  const openDay = (date: string) => router.push({ pathname: '/day/[date]', params: { date } });
  const monthLabel = parseISODateLocal(month + '-01').toLocaleDateString(locale, {
    month: 'long',
    year: 'numeric',
  });
  const labelOf = (iso: string) =>
    parseISODateLocal(iso).toLocaleDateString(locale, {
      month: 'short',
      day: 'numeric',
      weekday: 'short',
      year: 'numeric',
    });
  const color = [styles.none, styles.logged, styles.both, styles.withNote];

  return (
    <Screen>
      <ScrollView contentContainerStyle={[contentStyle, styles.page]}>
        <BackButton />
        <Text accessibilityRole="header" style={styles.title}>
          {t('history.title')}
        </Text>
        <Text style={styles.caption}>{t('history.headerBody')}</Text>
        <View style={styles.tabs}>
          {(['month', 'notes', 'year'] as const).map((key) => (
            <Pressable
              key={key}
              accessibilityRole="button"
              accessibilityState={{ selected: key === mode }}
              onPress={() => setMode(key)}
              style={({ pressed }) => [
                styles.tab,
                mode === key && styles.selected,
                pressed && styles.pressed,
              ]}
            >
              <Text style={[styles.tabLabel, mode === key && styles.selectedText]}>
                {t(`history.${key}`)}
              </Text>
            </Pressable>
          ))}
        </View>

        {mode === 'month' && (
          <>
            <View style={styles.nav}>
              <AppButton
                size="sm"
                variant="link"
                label={t('history.previous')}
                onPress={() => setIndex((i) => Math.min(i + 1, months.length - 1))}
                disabled={index >= months.length - 1}
              />
              <Text accessibilityLiveRegion="polite" style={styles.monthLabel}>
                {monthLabel}
              </Text>
              <AppButton
                size="sm"
                variant="link"
                label={t('history.next')}
                onPress={() => setIndex((i) => Math.max(i - 1, 0))}
                disabled={index === 0}
              />
            </View>
            <View style={styles.week}>
              {Array.from({ length: 7 }, (_, i) => (
                <Text key={i} style={styles.weekday}>
                  {new Date(2025, 0, 5 + i).toLocaleDateString(locale, {
                    weekday: width < 500 ? 'narrow' : 'short',
                  })}
                </Text>
              ))}
            </View>
            {Array.from({ length: grid.length / 7 }, (_, row) => (
              <View key={row} style={styles.week}>
                {grid.slice(row * 7, row * 7 + 7).map((day, i) => {
                  if (!day) return <View key={i} style={styles.blank} />;
                  const { count } = chartValue(day);
                  const today = days[0].dateISO === day.dateISO;
                  return (
                    <Pressable
                      key={day.dateISO}
                      accessibilityRole="button"
                      accessibilityLabel={`${labelOf(day.dateISO)}, ${labelForCount(t, count)}${day.nightHasNote ? ', ' + t('home.savedNote') : ''}`}
                      onPress={() => openDay(day.dateISO)}
                      style={({ pressed }) => [
                        styles.day,
                        today && styles.today,
                        pressed && styles.pressed,
                      ]}
                    >
                      <Text style={[styles.dateNumber, today && styles.todayText]}>
                        {Number(day.dateISO.slice(-2))}
                      </Text>
                      <View style={styles.dotRow}>
                        <View style={[styles.dot, color[count]]} />
                        {day.nightHasNote && (
                          <AppIcon name="memo" size={13} color={theme.colors.ink} />
                        )}
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            ))}
            <View style={styles.nav}>
              <Text style={[styles.caption, styles.grow]}>{t('history.legendNote')}</Text>
              {index > 0 && (
                <AppButton
                  variant="link"
                  label={t('history.current')}
                  onPress={() => setIndex(0)}
                />
              )}
            </View>
          </>
        )}
        {mode === 'notes' && (
          <View>
            {!notes.length && <Text style={styles.caption}>{t('history.noNotes')}</Text>}
            {notes.map((day) => (
              <Pressable
                key={day.dateISO}
                accessibilityRole="button"
                onPress={() => openDay(day.dateISO)}
                style={({ pressed }) => [styles.note, pressed && styles.pressed]}
              >
                <AppIcon name="memo" color={theme.colors.accentDark} size={18} />
                <Text style={[styles.body, styles.grow]}>{labelOf(day.dateISO)}</Text>
                <AppIcon name="arrow-forward" size={18} />
              </Pressable>
            ))}
          </View>
        )}
        {mode === 'year' && (
          <View>
            <Text style={styles.monthLabel}>{t('history.recordedDays', { days: daysSaved })}</Text>
            <Text style={[styles.caption, styles.yearHint]}>{t('history.yearHint')}</Text>
            {months.map((row, i) => {
              const first = parseISODateLocal(row.month + '-01');
              const monthText = first.toLocaleDateString(locale, { month: 'short' });
              const monthName = first.toLocaleDateString(locale, {
                month: 'long',
                year: 'numeric',
              });
              const count = t('history.days', { days: row.daysSaved });
              return (
                <View key={row.month}>
                  {(i === 0 || row.month.slice(0, 4) !== months[i - 1].month.slice(0, 4)) && (
                    <Text style={styles.yearLabel} accessibilityRole="header">
                      {first.toLocaleDateString(locale, { year: 'numeric' })}
                    </Text>
                  )}
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={monthName + ', ' + count}
                    onPress={() => {
                      setIndex(i);
                      setMode('month');
                    }}
                    style={({ pressed }) => [styles.yearRow, pressed && styles.pressed]}
                  >
                    <Text style={styles.body}>{monthText}</Text>
                    <View style={styles.track}>
                      {row.values.map((level, d) => (
                        <View key={d} style={[styles.bar, level !== null && color[level]]} />
                      ))}
                    </View>
                    <Text style={styles.caption}>{count}</Text>
                    <AppIcon name="arrow-forward" size={15} />
                  </Pressable>
                </View>
              );
            })}
          </View>
        )}

        {mode !== 'notes' && (
          <View style={styles.legend}>
            {color.map((swatch, i) => (
              <View style={styles.key} key={i}>
                <View style={[styles.dot, swatch]} />
                <Text style={styles.caption}>{t(`history.legend${i}`)}</Text>
              </View>
            ))}
          </View>
        )}
        {mode !== 'notes' && (
          <View style={styles.summary}>
            <Text accessibilityRole="header" style={styles.subtitle}>
              {t('history.weekTitle')}
            </Text>
            <Text style={styles.caption}>{t('history.weekBody')}</Text>
            <View style={styles.week}>
              {(['morning', 'learn', 'night'] as const).map((slot) => (
                <View key={slot} style={styles.total}>
                  <Text style={styles.caption}>{t(`nav.${slot}`)}</Text>
                  <Text style={styles.body}>
                    {recent.filter((day) => day[`${slot}Done` as const]).length} / 7
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    page: { paddingHorizontal: 16, paddingVertical: 14, paddingBottom: 56, maxWidth: 760 },
    title: {
      fontFamily: theme.font.displayBold,
      fontSize: 26,
      color: theme.colors.ink,
      marginBottom: 8,
    },
    loading: { flex: 1 },
    body: {
      fontFamily: theme.font.bodyMedium,
      color: theme.colors.ink,
      fontSize: 16,
      lineHeight: 24,
    },
    caption: {
      fontFamily: theme.font.body,
      color: theme.colors.inkMuted,
      fontSize: 14,
      lineHeight: 22,
      flexShrink: 1,
    },
    tabs: { flexDirection: 'row', marginVertical: 19, gap: 5, flexWrap: 'wrap' },
    tab: {
      flexGrow: 1,
      minHeight: 46,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: 11,
      paddingVertical: 8,
      borderRadius: 10,
      backgroundColor: theme.colors.surfaceMuted,
    },
    tabLabel: { fontFamily: theme.font.bodyBold, color: theme.colors.ink, fontSize: 15 },
    selected: { backgroundColor: theme.colors.ink },
    selectedText: { color: theme.colors.surface },
    pressed: { opacity: 0.7 },
    nav: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
      flexWrap: 'wrap',
      marginVertical: 7,
    },
    monthLabel: { fontFamily: theme.font.bodyBold, fontSize: 18, color: theme.colors.ink },
    week: { flexDirection: 'row', alignItems: 'stretch' },
    weekday: {
      flex: 1,
      textAlign: 'center',
      fontFamily: theme.font.bodyMedium,
      fontSize: 14,
      color: theme.colors.inkMuted,
      paddingVertical: 8,
    },
    blank: { flex: 1 },
    day: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: 54,
      gap: 3,
      borderRadius: 10,
      paddingVertical: 4,
    },
    dateNumber: {
      fontVariant: ['tabular-nums'],
      fontSize: 17,
      fontFamily: theme.font.bodyMedium,
      color: theme.colors.ink,
    },
    today: { backgroundColor: theme.colors.accentSoft },
    todayText: { fontFamily: theme.font.bodyBold, color: theme.colors.accentDark },
    dotRow: { height: 14, flexDirection: 'row', alignItems: 'center', gap: 2 },
    dot: { width: 9, height: 9, borderRadius: 5 },
    none: { borderWidth: 1, borderColor: theme.colors.border },
    logged: { backgroundColor: theme.colors.accent },
    both: { backgroundColor: theme.colors.ink },
    withNote: { backgroundColor: theme.colors.success },
    yearHint: { marginTop: 5 },
    yearLabel: {
      fontFamily: theme.font.bodyBold,
      fontSize: 16,
      color: theme.colors.ink,
      marginTop: 18,
    },
    yearRow: {
      flexDirection: 'row',
      alignItems: 'center',
      minHeight: 49,
      paddingVertical: 8,
      gap: 9,
      borderBottomColor: theme.colors.border,
      borderBottomWidth: 1,
    },
    track: { flex: 1, flexDirection: 'row', gap: 2, alignItems: 'center' },
    bar: { height: 16, flex: 1, borderRadius: 2 },
    grow: { flex: 1 },
    note: {
      flexDirection: 'row',
      gap: 14,
      alignItems: 'center',
      paddingVertical: 17,
      borderBottomColor: theme.colors.border,
      borderBottomWidth: 1,
    },
    legend: { flexDirection: 'row', gap: 12, marginTop: 14, flexWrap: 'wrap' },
    key: { flexDirection: 'row', alignItems: 'center', gap: 7, flexShrink: 1 },
    summary: {
      marginTop: 24,
      gap: 9,
      paddingTop: 16,
      borderTopWidth: 1,
      borderTopColor: theme.colors.border,
    },
    subtitle: { fontFamily: theme.font.bodyBold, fontSize: 18, color: theme.colors.ink },
    total: { flex: 1, alignItems: 'center', gap: 4 },
  });
