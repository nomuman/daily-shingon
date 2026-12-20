import { useRouter, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useTranslation } from 'react-i18next';
import AppButton from '../../../components/AppButton';
import BackButton from '../../../components/BackButton';
import ErrorState from '../../../components/ErrorState';
import SourceLink from '../../../components/SourceLink';
import Screen from '../../../components/Screen';
import SurfaceCard from '../../../components/SurfaceCard';
import { getCurriculum30, getDayCard } from '../../../content/curriculum30';
import { useContentLang } from '../../../content/useContentLang';
import { isDayKey, parseISODateLocal } from '../../../lib/date';
import { getLearnLog, isLearnComplete, setLearnLog } from '../../../lib/learnLog';
import { activeAccount, requireActive } from '../../../storage/account';
import { getProgramDayInfo } from '../../../lib/programDay';
import type { TodayActionSelection } from '../../../lib/todayLog';
import { getTodayActionSelection, setTodayActionSelection } from '../../../lib/todayLog';
import {
  actionChoices,
  recommendedAction,
  savedAction as readAction,
} from '../../../lib/actionChoices';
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
  const [writeError, setWriteError] = useState(false);
  const [account] = useState(activeAccount);
  const { t } = useTranslation('common');
  const { theme } = useTheme();
  const styles = useThemedStyles(createStyles);
  const responsive = useResponsiveLayout();
  const contentLang = useContentLang();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dayInfo, setDayInfo] = useState<{ dayNumber: number; isComplete: boolean } | null>(null);
  const [prior, setPrior] = useState<TodayActionSelection | null>(null);
  const [card, setCard] = useState<CurriculumDay | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [learnDone, setLearnDone] = useState(false);

  const [selected, setSelected] = useState<CurriculumActionOption | null>(null);

  const goBackOrHome = () => {
    if ('canGoBack' in router && typeof router.canGoBack === 'function') {
      if (router.canGoBack()) {
        router.back();
        return;
      }
      router.replace('/');
      return;
    }
    router.back();
  };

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
    <Screen edges={['top']}>
      <ScrollView
        style={styles.screen}
        contentContainerStyle={[responsive.contentStyle, styles.content]}
      >
        <BackButton />
        <Text accessibilityRole="header" style={styles.title}>
          {t('learn.dayLabel', { day: dayInfo.dayNumber, total: 30 })}
        </Text>

        <Text style={styles.mutedText}>
          {date.toLocaleDateString(contentLang === 'ja' ? 'ja-JP' : 'en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
          })}
        </Text>
        <SurfaceCard style={styles.card}>
          <Text style={styles.cardTitle}>{card.title}</Text>
          <Text style={styles.bodyText}>{card.learn}</Text>

          {!!card.example && (
            <Text style={styles.mutedText}>{t('learn.example', { text: card.example })}</Text>
          )}
        </SurfaceCard>

        <SurfaceCard style={styles.card} elevated={false} variant="muted">
          <Text style={styles.sectionTitle}>{t('learn.selectedActionTitle')}</Text>
          <Text style={styles.mutedText}>{t('learn.selectedActionBody')}</Text>

          {actionChoices(card, prior).map((opt, idx) => {
            const isSelected = selected.key === opt.key && selected.text === opt.text;
            const isRecommended = opt === recommendedAction(card);

            return (
              <Pressable
                key={`${opt.key}-${idx}`}
                disabled={saving}
                onPress={() => setSelected({ key: opt.key, text: opt.text })}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                style={({ pressed }) => [
                  styles.option,
                  isSelected && styles.optionSelected,
                  pressed && styles.optionPressed,
                ]}
              >
                <Text style={[styles.optionText, isSelected && styles.optionTextSelected]}>
                  {opt.text}
                </Text>

                <View style={styles.optionMeta}>
                  {isRecommended && <Text style={styles.optionTag}>{t('common.recommended')}</Text>}
                  {isSelected && <Text style={styles.optionTag}>{t('common.selected')}</Text>}
                </View>
              </Pressable>
            );
          })}

          <Text style={styles.footnote}>{t('learn.actionFootnote')}</Text>
        </SurfaceCard>

        <SurfaceCard style={styles.card} elevated={false} variant="muted">
          <Text style={styles.sectionTitle}>{t('learn.nightQuestion')}</Text>
          <Text style={styles.bodyText}>{card.nightQuestion}</Text>
        </SurfaceCard>

        {!!sourceLinks.length && (
          <SurfaceCard style={styles.card} elevated={false} variant="muted">
            <Text style={styles.sectionTitle}>{t('learn.sources')}</Text>
            {sourceLinks.map((s) => (
              <SourceLink key={s.id} url={s.url} title={t(`learn.references.${s.id}`)} />
            ))}
          </SurfaceCard>
        )}

        <SurfaceCard style={styles.card} elevated={false} variant="muted">
          <Text style={styles.sectionTitle}>{t('learn.moreTitle')}</Text>
          <Text style={styles.mutedText}>{t('learn.moreBody')}</Text>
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
        </SurfaceCard>

        {writeError && (
          <Text accessibilityRole="alert" style={{ color: theme.colors.danger }}>
            {t('errors.saveFail')}
          </Text>
        )}
        <AppButton
          label={learnDone ? t('learn.saveAgain') : t('learn.completeButton')}
          variant="primary"
          size="lg"
          loading={saving}
          disabled={saving}
          onPress={async () => {
            if (saving) return;
            setSaving(true);
            try {
              setWriteError(false);
              await setTodayActionSelection(
                {
                  selectedKey: selected.key,
                  selectedText: selected.text,
                },
                date,
                account,
              );
              await setLearnLog(date, account);
              requireActive(account);
              goBackOrHome();
            } catch {
              if (account === activeAccount()) setWriteError(true);
            } finally {
              setSaving(false);
            }
          }}
        />
      </ScrollView>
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
    },
    emptyWrap: {
      flex: 1,
    },
    emptyState: {
      padding: theme.spacing.lg,
    },
    emptyText: {
      color: theme.colors.inkMuted,
      fontFamily: theme.font.body,
    },
    title: {
      fontSize: 24,
      fontFamily: theme.font.displayBold,
      color: theme.colors.ink,
      letterSpacing: 0.4,
      lineHeight: 34,
    },
    card: {
      borderRadius: theme.radius.lg,
      gap: theme.spacing.sm,
    },
    cardTitle: {
      fontSize: 18,
      fontFamily: theme.font.display,
      color: theme.colors.ink,
      letterSpacing: 0.3,
      lineHeight: 26,
    },
    sectionTitle: {
      fontSize: 16,
      color: theme.colors.ink,
      fontFamily: theme.font.bodyBold,
      letterSpacing: 0.2,
    },
    bodyText: {
      lineHeight: 22,
      color: theme.colors.ink,
      fontFamily: theme.font.body,
    },
    mutedText: {
      lineHeight: 22,
      color: theme.colors.inkMuted,
      fontFamily: theme.font.body,
    },
    option: {
      minHeight: 44,
      paddingVertical: 12,
      paddingHorizontal: 12,
      borderRadius: theme.radius.md,
      borderWidth: 1,
      borderColor: theme.colors.border,
      backgroundColor: theme.colors.surface,
    },
    optionSelected: {
      borderColor: theme.colors.ink,
      borderWidth: 2,
      backgroundColor: theme.colors.accentSoft,
    },
    optionPressed: {
      opacity: 0.85,
    },
    optionText: {
      lineHeight: 22,
      color: theme.colors.ink,
      fontFamily: theme.font.bodyMedium,
    },
    optionTextSelected: {
      fontFamily: theme.font.bodyBold,
    },
    optionMeta: {
      flexDirection: 'row',
      gap: 8,
      marginTop: 6,
    },
    optionTag: {
      fontSize: 12,
      color: theme.colors.inkMuted,
      fontFamily: theme.font.body,
    },
    footnote: {
      fontSize: 12,
      color: theme.colors.inkMuted,
      fontFamily: theme.font.body,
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
