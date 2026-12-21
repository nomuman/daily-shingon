import { useRouter, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useTranslation } from 'react-i18next';
import { useEntryWriter } from '../../../lib/useEntryWriter';
import ActionPicker from '../../../components/ActionPicker';
import AppButton from '../../../components/AppButton';
import BackButton from '../../../components/BackButton';
import ErrorState from '../../../components/ErrorState';
import SourceLink from '../../../components/SourceLink';
import Screen from '../../../components/Screen';
import { getCurriculum30, getDayCard } from '../../../content/curriculum30';
import { useContentLang } from '../../../content/useContentLang';
import { isDayKey, parseISODateLocal } from '../../../lib/date';
import { getLearnLog, isLearnComplete, setLearnLog } from '../../../lib/learnLog';
import EntrySaveBar from '../../../components/EntrySaveBar';
import { getProgramDayInfo } from '../../../lib/programDay';
import type { TodayActionSelection } from '../../../lib/todayLog';
import { getTodayActionSelection, setTodayActionSelection } from '../../../lib/todayLog';
import { recommendedAction, savedAction as readAction } from '../../../lib/actionChoices';
import type { CurriculumDay, CurriculumActionOption } from '../../../types/curriculum';
import { useResponsiveLayout } from '../../../ui/responsive';
import { useTheme, useThemedStyles, type Theme } from '../../../ui/theme';

export default function LearnScreen() {
  const router = useRouter();
  const { date: key } = useLocalSearchParams<{ date?: string }>();
  const date = useMemo(
    () => (key === undefined ? new Date() : isDayKey(key) ? parseISODateLocal(key) : null),
    [key],
  );
  const { account, saving, writeError, save } = useEntryWriter();
  const { t } = useTranslation('common');
  const { theme } = useTheme();
  const styles = useThemedStyles(createStyles);
  const responsive = useResponsiveLayout();
  const contentLang = useContentLang();

  const [loading, setLoading] = useState(true);
  const [dayInfo, setDayInfo] = useState<{ dayNumber: number; isComplete: boolean } | null>(null);
  const [prior, setPrior] = useState<TodayActionSelection | null>(null);
  const [card, setCard] = useState<CurriculumDay | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [learnDone, setLearnDone] = useState(false);

  const [selected, setSelected] = useState<CurriculumActionOption | null>(null);

  const [reload, setReload] = useState(0);
  useEffect(() => {
    let active = true;
    if (!date) return;
    Promise.all([getProgramDayInfo(date), getTodayActionSelection(date), getLearnLog(date)])
      .then(([info, saved, learnLog]) => {
        if (!active) return;
        const dayCard = getDayCard(contentLang, info.dayNumber);
        setDayInfo({ dayNumber: info.dayNumber, isComplete: info.isComplete });
        setCard(dayCard);
        setPrior(saved);
        setSelected(readAction(dayCard, saved) ?? recommendedAction(dayCard));
        setLearnDone(isLearnComplete(learnLog));
        setError(null);
      })
      .catch(() => {
        if (active) setError(t('errors.learnLoadFail'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [contentLang, date, t, reload]);

  const retry = () => {
    setLoading(true);
    setReload((value) => value + 1);
  };

  const sourceLinks = useMemo(() => {
    if (!card?.sources?.length) return [];
    const curriculum = getCurriculum30(contentLang);
    return card.sources
      .map((id) => ({ id, url: curriculum.sourceIndex[id] }))
      .filter((x): x is { id: string; url: string } => !!x.url);
  }, [card, contentLang]);

  if (!date) return <ErrorState message={t('errors.invalidDate')} showBack />;
  if (loading) {
    return (
      <Screen edges={['top']}>
        <View style={styles.loadingWrap}>
          <BackButton style={styles.backButton} disabled={loading} />
          <View style={styles.loading}>
            <ActivityIndicator color={theme.colors.accent} />
          </View>
        </View>
      </Screen>
    );
  }

  if (error) {
    return <ErrorState message={error} onRetry={retry} showBack />;
  }

  if (!card || !dayInfo || !selected) {
    return (
      <Screen edges={['top']}>
        <View style={styles.emptyWrap}>
          <BackButton style={styles.backButton} />
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>{t('learn.emptyCard')}</Text>
          </View>
        </View>
      </Screen>
    );
  }

  return (
    <Screen>
      <ScrollView
        style={styles.screen}
        contentContainerStyle={[responsive.contentStyle, styles.content]}
      >
        <BackButton disabled={saving} />
        <Text accessibilityRole="header" style={styles.title}>
          {card.title}
        </Text>

        <Text style={styles.mutedText}>
          {t('learn.dayLabel', { day: dayInfo.dayNumber, total: 30 })}
          {'　'}
          {date.toLocaleDateString(contentLang === 'ja' ? 'ja-JP' : 'en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
          })}
        </Text>
        <View style={styles.card}>
          <Text style={styles.bodyText}>{card.learn}</Text>
          {!!card.example && (
            <Text style={styles.mutedText}>{t('learn.example', { text: card.example })}</Text>
          )}
        </View>
        <ActionPicker
          card={card}
          prior={prior}
          selected={selected}
          onSelect={setSelected}
          disabled={saving}
        />
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>{t('learn.nightQuestion')}</Text>
          <Text style={styles.bodyText}>{card.nightQuestion}</Text>
        </View>

        {!!sourceLinks.length && (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>{t('learn.sources')}</Text>
            {sourceLinks.map((s) => (
              <SourceLink key={s.id} url={s.url} title={t(`learn.references.${s.id}`)} />
            ))}
          </View>
        )}

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>{t('learn.moreTitle')}</Text>
          <View style={styles.linkRow}>
            <AppButton
              label={t('learn.moreCards')}
              variant="ghost"
              size="sm"
              style={styles.linkButton}
              onPress={() => router.push('/learn/cards')}
            />
            <AppButton
              label={t('learn.moreGlossary')}
              variant="ghost"
              size="sm"
              style={styles.linkButton}
              onPress={() => router.push('/learn/glossary')}
            />
          </View>
        </View>
      </ScrollView>
      <EntrySaveBar
        label={learnDone ? t('learn.saveAgain') : t('learn.completeButton')}
        saving={saving}
        error={writeError}
        onSave={() =>
          save(async () => {
            await setTodayActionSelection(
              {
                selectedKey: selected.key,
                selectedText: selected.text,
              },
              date,
              account,
            );
            await setLearnLog(date, account);
          })
        }
      />
    </Screen>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: 'transparent',
    },
    content: {
      maxWidth: 720,
      padding: theme.spacing.lg,
      paddingBottom: theme.spacing.lg,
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
    },
    emptyWrap: {
      flex: 1,
    },
    emptyState: {
      padding: theme.spacing.lg,
    },
    emptyText: {
      color: theme.colors.inkMuted,
      ...theme.font.body,
    },
    title: {
      fontSize: 24,
      ...theme.font.displayBold,
      color: theme.colors.ink,
      letterSpacing: 0.4,
      lineHeight: 34,
    },
    card: {
      borderRadius: theme.radius.lg,
      gap: theme.spacing.sm,
    },
    sectionTitle: {
      fontSize: 16,
      color: theme.colors.ink,
      ...theme.font.bodyBold,
      letterSpacing: 0.2,
    },
    bodyText: {
      lineHeight: 22,
      color: theme.colors.ink,
      ...theme.font.body,
    },
    mutedText: {
      lineHeight: 22,
      color: theme.colors.inkMuted,
      ...theme.font.body,
    },
    linkRow: {
      flexDirection: 'row',
      gap: theme.spacing.sm,
      marginTop: theme.spacing.sm,
    },
    linkButton: {
      flex: 1,
    },
  });
