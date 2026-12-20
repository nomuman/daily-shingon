import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { useTranslation } from 'react-i18next';
import * as Haptics from 'expo-haptics';
import AppButton from '../../components/AppButton';
import DeleteEntryButton from '../../components/DeleteEntryButton';
import { AppIcon } from '../../components/AppIcon';
import BackButton from '../../components/BackButton';
import { getGlossaryEntry } from '../../content/glossary';
import Screen from '../../components/Screen';
import SurfaceCard from '../../components/SurfaceCard';
import { getDayCard } from '../../content/curriculum30';
import { useContentLang } from '../../content/useContentLang';
import { activeAccount, requireActive } from '../../storage/account';
import { isDayKey, parseISODateLocal } from '../../lib/date';
import { getLearnLog } from '../../lib/learnLog';
import ErrorState from '../../components/ErrorState';
import { clearMorningLog, getMorningLog, setMorningLog } from '../../lib/morningLog';
import { getProgramDayInfo } from '../../lib/programDay';
import {
  clearTodayActionSelection,
  getTodayActionSelection,
  setTodayActionSelection,
  type TodayActionSelection,
} from '../../lib/todayLog';
import {
  actionChoices,
  recommendedAction,
  savedAction as readAction,
} from '../../lib/actionChoices';
import type { CurriculumDay, CurriculumActionOption } from '../../types/curriculum';
import { useResponsiveLayout } from '../../ui/responsive';
import { useTheme, useThemedStyles, type Theme } from '../../ui/theme';

type CheckKey = 'body' | 'speech' | 'mind';

function CheckItem({
  item,
  checked,
  onPress,
  disabled,
}: {
  item: CheckKey;
  checked: boolean;
  onPress: () => void;
  disabled: boolean;
}) {
  const { t } = useTranslation('common');
  const lang = useContentLang();
  const { theme } = useTheme();
  const styles = useThemedStyles(createStyles);
  const [expanded, setExpanded] = useState(false);
  const entry = getGlossaryEntry(lang, `practice.sanmitsu_${item}`);
  const title = t(`morning.check.${item}.title`);
  const desc = t(`morning.check.${item}.desc`);
  return (
    <View>
      <View style={styles.checkRow}>
        <Pressable
          onPress={() => {
            if (Platform.OS !== 'web') void Haptics.selectionAsync().catch(() => undefined);
            onPress();
          }}
          accessibilityRole="checkbox"
          accessibilityState={{ checked, disabled }}
          disabled={disabled}
          accessibilityLabel={title + ' ' + desc}
          style={({ pressed }) => [
            styles.checkItem,
            checked && styles.checkItemSelected,
            pressed && styles.checkItemPressed,
          ]}
        >
          <AppIcon
            name={checked ? 'check' : 'uncheck'}
            size={22}
            color={checked ? theme.colors.accentDark : theme.colors.inkMuted}
          />
          <View style={styles.copy}>
            <Text style={styles.checkTitle}>{title}</Text>
            <Text style={styles.checkDesc}>{desc}</Text>
          </View>
        </Pressable>
        {entry && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('morning.explain', { term: entry.term })}
            accessibilityState={{ expanded }}
            onPress={() => setExpanded((value) => !value)}
            style={({ pressed }) => [styles.explain, pressed && styles.checkItemPressed]}
          >
            <AppIcon name="learn" size={20} color={theme.colors.accentDark} />
          </Pressable>
        )}
      </View>
      {expanded && entry && (
        <Text style={styles.definition}>
          {entry.term}　{entry.short}
        </Text>
      )}
    </View>
  );
}

export default function MorningScreen() {
  const router = useRouter();
  const [account] = useState(activeAccount);
  const [saving, setSaving] = useState(false);
  const { t } = useTranslation('common');
  const { theme } = useTheme();
  const styles = useThemedStyles(createStyles);
  const responsive = useResponsiveLayout();
  const contentLang = useContentLang();
  const { date } = useLocalSearchParams<{ date?: string }>();

  const dateParam = useMemo(
    () => (date === undefined ? new Date() : isDayKey(date) ? parseISODateLocal(date) : null),
    [date],
  );
  const [writeError, setWriteError] = useState<string | null>(null);
  const getTargetDate = useCallback(() => {
    if (!dateParam) throw new Error('Invalid entry date');
    return dateParam;
  }, [dateParam]);

  const [loading, setLoading] = useState(true);
  const [bodyDone, setBodyDone] = useState(false);
  const [speechDone, setSpeechDone] = useState(false);
  const [mindDone, setMindDone] = useState(false);
  const [prior, setPrior] = useState<TodayActionSelection | null>(null);
  const [card, setCard] = useState<CurriculumDay | null>(null);
  const [selectedAction, setSelectedAction] = useState<CurriculumActionOption | null>(null);
  const [error, setError] = useState<string | null>(null);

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
    if (!dateParam) return;
    let active = true;
    const date = getTargetDate();
    Promise.all([getProgramDayInfo(date), getMorningLog(date), getTodayActionSelection(date)])
      .then(([info, saved, savedAction]) => {
        if (!active) return;
        const dayCard = getDayCard(contentLang, info.dayNumber);
        setCard(dayCard);
        setPrior(savedAction);
        setBodyDone(saved?.bodyDone ?? false);
        setSpeechDone(saved?.speechDone ?? false);
        setMindDone(saved?.mindDone ?? false);
        setSelectedAction(readAction(dayCard, savedAction) ?? recommendedAction(dayCard));
        setError(null);
      })
      .catch(() => {
        if (active) setError(t('errors.morningLoadFail'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [contentLang, dateParam, getTargetDate, t, reload]);

  const retry = () => {
    setLoading(true);
    setReload((value) => value + 1);
  };

  const toggle = (k: CheckKey) => {
    if (k === 'body') setBodyDone((v) => !v);
    if (k === 'speech') setSpeechDone((v) => !v);
    if (k === 'mind') setMindDone((v) => !v);
  };

  if (!dateParam) return <ErrorState message={t('errors.invalidDate')} showBack />;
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

  if (!card || !selectedAction) {
    return <ErrorState message={t('errors.dataLoadFail')} onRetry={retry} showBack />;
  }

  return (
    <Screen edges={['top']}>
      <ScrollView
        style={styles.screen}
        contentContainerStyle={[responsive.contentStyle, styles.content]}
      >
        <BackButton />
        <Text accessibilityRole="header" style={styles.title}>
          {t('morning.title')}
        </Text>
        <Text style={styles.entryDate}>
          {dateParam.toLocaleDateString(contentLang === 'ja' ? 'ja-JP' : 'en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            weekday: 'short',
          })}
        </Text>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>{t('morning.checkTitle')}</Text>
          <Text style={styles.bodyText}>{t('morning.policyBody')}</Text>
          <CheckItem
            item="body"
            checked={bodyDone}
            onPress={() => toggle('body')}
            disabled={saving}
          />
          <CheckItem
            item="speech"
            checked={speechDone}
            onPress={() => toggle('speech')}
            disabled={saving}
          />
          <CheckItem
            item="mind"
            checked={mindDone}
            onPress={() => toggle('mind')}
            disabled={saving}
          />
        </View>

        <SurfaceCard style={styles.card}>
          <Text style={styles.sectionTitle}>{t('morning.actionTitle')}</Text>

          {actionChoices(card, prior).map((option, index) => {
            const isSelected =
              selectedAction.key === option.key && selectedAction.text === option.text;
            const isRecommended = option === recommendedAction(card);

            return (
              <Pressable
                key={`${option.key}-${index}`}
                disabled={saving}
                onPress={() => setSelectedAction({ key: option.key, text: option.text })}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                style={({ pressed }) => [
                  styles.option,
                  isSelected && styles.optionSelected,
                  pressed && styles.optionPressed,
                ]}
              >
                <Text style={[styles.optionText, isSelected && styles.optionTextSelected]}>
                  {option.text}
                </Text>
                <View style={styles.optionMeta}>
                  {isRecommended && <Text style={styles.optionTag}>{t('common.recommended')}</Text>}
                  {isSelected && <Text style={styles.optionTag}>{t('common.selected')}</Text>}
                </View>
              </Pressable>
            );
          })}

          <Text style={styles.footnote}>{t('morning.actionFootnote')}</Text>
        </SurfaceCard>

        {writeError && (
          <Text accessibilityRole="alert" style={styles.writeError}>
            {writeError}
          </Text>
        )}
        <AppButton
          label={t('morning.saveButton')}
          loading={saving}
          variant="primary"
          size="lg"
          onPress={async () => {
            if (saving) return;
            setSaving(true);
            setWriteError(null);
            try {
              const targetDate = getTargetDate();
              await setMorningLog(
                {
                  bodyDone,
                  speechDone,
                  mindDone,
                  actionPick: selectedAction.key,
                  date: targetDate,
                },
                account,
              );
              await setTodayActionSelection(
                {
                  selectedKey: selectedAction.key,
                  selectedText: selectedAction.text,
                },
                targetDate,
                account,
              );
              requireActive(account);

              goBackOrHome();
            } catch {
              if (account === activeAccount()) setWriteError(t('errors.saveFail'));
            } finally {
              setSaving(false);
            }
          }}
        />

        <DeleteEntryButton
          label={t('morning.resetButton')}
          detail={t('morning.deletePrompt')}
          disabled={saving}
          onDelete={async () => {
            if (saving) return;
            setSaving(true);
            setWriteError(null);
            try {
              const targetDate = getTargetDate();
              await clearMorningLog(targetDate, account);
              if (!(await getLearnLog(targetDate)))
                await clearTodayActionSelection(targetDate, account);
              setBodyDone(false);
              setSpeechDone(false);
              setMindDone(false);
              setPrior(null);
              setSelectedAction(recommendedAction(card));
            } catch {
              if (account === activeAccount()) setWriteError(t('errors.updateFail'));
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
    entryDate: {
      fontFamily: theme.font.bodyMedium,
      fontSize: 15,
      color: theme.colors.inkMuted,
      marginTop: -6,
    },
    writeError: {
      color: theme.colors.danger,
      fontFamily: theme.font.bodyBold,
      fontSize: 15,
      lineHeight: 22,
    },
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
    sectionTitle: {
      fontSize: 16,
      color: theme.colors.ink,
      fontFamily: theme.font.bodyBold,
    },
    bodyText: {
      lineHeight: 22,
      color: theme.colors.ink,
      fontFamily: theme.font.body,
    },
    checkRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    checkItem: {
      flexDirection: 'row',
      alignItems: 'center',
      flex: 1,
      gap: 12,
      paddingVertical: 11,
      paddingHorizontal: 12,
      borderRadius: theme.radius.md,
      backgroundColor: theme.colors.surface,
    },
    checkItemSelected: { backgroundColor: theme.colors.accentSoft },
    checkItemPressed: { opacity: 0.75 },
    checkTitle: {
      fontSize: 16,
      lineHeight: 24,
      fontFamily: theme.font.bodyBold,
      color: theme.colors.ink,
    },
    checkDesc: {
      fontFamily: theme.font.body,
      color: theme.colors.inkMuted,
      fontSize: 14,
      lineHeight: 22,
    },
    explain: { width: 44, height: 48, justifyContent: 'center', alignItems: 'center' },
    definition: {
      fontFamily: theme.font.bodyMedium,
      color: theme.colors.ink,
      fontSize: 15,
      lineHeight: 24,
      paddingVertical: 8,
    },
    copy: { flex: 1, gap: 3 },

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
    },
    optionPressed: {
      opacity: 0.85,
      backgroundColor: theme.colors.surfaceMuted,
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
  });
