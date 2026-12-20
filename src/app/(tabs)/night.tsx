import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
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
import * as Haptics from 'expo-haptics';
import AppButton from '../../components/AppButton';
import DeleteEntryButton from '../../components/DeleteEntryButton';
import { AppIcon } from '../../components/AppIcon';
import BackButton from '../../components/BackButton';
import InlineTerm from '../../components/InlineTerm';
import Screen from '../../components/Screen';
import SurfaceCard from '../../components/SurfaceCard';
import ErrorState from '../../components/ErrorState';
import { getDayCard } from '../../content/curriculum30';
import { useContentLang } from '../../content/useContentLang';
import { activeAccount, requireActive } from '../../storage/account';
import { isDayKey, parseISODateLocal, toISODateLocal } from '../../lib/date';
import { clearNightLog, getNightLog, isNightComplete, setNightLog } from '../../lib/nightLog';
import { savedAction } from '../../lib/actionChoices';
import { getTodayActionSelection } from '../../lib/todayLog';
import { getProgramDayInfo } from '../../lib/programDay';
import type { EntryEko, EntryPick } from '../../storage/entryStore.types';
import { useResponsiveLayout } from '../../ui/responsive';
import { useTheme, useThemedStyles, type Theme } from '../../ui/theme';

type SanmitsuChoice = Exclude<EntryPick, null>;
type EkoChoice = Exclude<EntryEko, null>;
type NightStyles = ReturnType<typeof createStyles>;

const sanmitsuChoices: SanmitsuChoice[] = ['body', 'speech', 'mind'];
const ekoChoices: EkoChoice[] = ['self', 'family', 'team', 'all'];

const ChoiceChip = ({
  label,
  selected,
  onPress,
  styles,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  styles: NightStyles;
}) => (
  <Pressable
    onPress={onPress}
    accessibilityRole="button"
    accessibilityState={{ selected }}
    style={({ pressed }) => [
      styles.choiceChip,
      selected && styles.choiceChipSelected,
      pressed && styles.choiceChipPressed,
    ]}
  >
    <Text style={[styles.choiceText, selected && styles.choiceTextSelected]}>{label}</Text>
  </Pressable>
);

export default function NightScreen() {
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
  const [dayTitle, setDayTitle] = useState('');
  const [nightQuestion, setNightQuestion] = useState('');
  const [sange, setSange] = useState<EntryPick>(null);
  const [hotsugan, setHotsugan] = useState<EntryPick>(null);
  const [ekou, setEkou] = useState<EntryEko>(null);
  const [legacySelectionMissing, setLegacySelectionMissing] = useState(false);
  const [note, setNote] = useState('');
  const [syncNote, setSyncNote] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const triggerHaptic = () => {
    if (Platform.OS === 'web') return;
    void Haptics.selectionAsync().catch(() => undefined);
  };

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
    Promise.all([getProgramDayInfo(date), getNightLog(date), getTodayActionSelection(date)])
      .then(([info, saved, selection]) => {
        if (!active) return;
        const card = getDayCard(contentLang, info.dayNumber);
        setDayTitle(savedAction(card, selection)?.text ?? '');
        setNightQuestion(card.nightQuestion);

        if (saved) {
          setSange(saved.sange ?? null);
          setHotsugan(saved.hotsugan ?? null);
          setEkou(saved.ekou ?? null);
          setLegacySelectionMissing(
            isNightComplete(saved) && (!saved.sange || !saved.hotsugan || !saved.ekou),
          );
          setNote(saved.note ?? '');
          setSyncNote(saved.syncNote ?? false);
        } else {
          setSange(null);
          setHotsugan(null);
          setEkou(null);
          setLegacySelectionMissing(false);
          setNote('');
          setSyncNote(false);
        }
        setError(null);
      })
      .catch(() => {
        if (active) setError(t('errors.nightLoadFail'));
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

  const complete = useMemo(() => {
    return isNightComplete({
      dateISO: dateParam ? toISODateLocal(dateParam) : 'today',
      sangeDone: !!sange,
      hotsuganDone: !!hotsugan,
      ekouDone: !!ekou,
      sange,
      hotsugan,
      ekou,
      note,
      savedAtISO: '',
    });
  }, [dateParam, ekou, hotsugan, note, sange]);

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
          <Text accessibilityRole="header" style={styles.title}>
            {t('night.title')}
          </Text>
          <Text style={styles.entryDate}>
            {dateParam.toLocaleDateString(contentLang === 'ja' ? 'ja-JP' : 'en-US', {
              year: 'numeric',
              month: 'long',
              day: 'numeric',
              weekday: 'short',
            })}
          </Text>

          <SurfaceCard style={styles.card} elevated={false} variant="muted">
            {dayTitle ? (
              <>
                <Text style={styles.mutedText}>{t('home.todayAction')}</Text>
                <Text style={styles.cardTitle}>{dayTitle}</Text>
              </>
            ) : null}

            <Text style={styles.sectionTitle}>{t('night.nightQuestion')}</Text>
            <Text style={styles.bodyText}>{nightQuestion}</Text>

            <View style={styles.statusRow}>
              <Text style={styles.statusText}>
                {t('common.statusWithValue', {
                  value: complete ? t('common.done') : t('common.incomplete'),
                })}
              </Text>
              <AppIcon
                name={complete ? 'check' : 'uncheck'}
                size={16}
                color={complete ? theme.colors.accentDark : theme.colors.inkMuted}
              />
            </View>

            {legacySelectionMissing && (
              <SurfaceCard style={styles.legacyCard} elevated={false} padding="sm">
                <Text style={styles.legacyText}>{t('night.legacyNote')}</Text>
              </SurfaceCard>
            )}
          </SurfaceCard>

          <SurfaceCard style={styles.card}>
            <Text style={styles.sectionTitle}>{t('night.stepsTitle')}</Text>

            <View style={styles.stepBlock}>
              <InlineTerm termId="practice.zange" textStyle={styles.fieldTitle}>
                {t('night.steps.sange.title')}
              </InlineTerm>
              <Text style={styles.fieldPrompt}>{t('night.fields.sangePrompt')}</Text>
              <View style={styles.choiceWrap}>
                {sanmitsuChoices.map((choice) => (
                  <ChoiceChip
                    key={choice}
                    label={t(`night.choices.${choice}`)}
                    selected={sange === choice}
                    onPress={() => {
                      triggerHaptic();
                      setSange((current) => (current === choice ? null : choice));
                      setLegacySelectionMissing(false);
                    }}
                    styles={styles}
                  />
                ))}
              </View>
            </View>

            <View style={styles.stepBlock}>
              <InlineTerm termId="practice.hotsugan" textStyle={styles.fieldTitle}>
                {t('night.steps.hotsugan.title')}
              </InlineTerm>
              <Text style={styles.fieldPrompt}>{t('night.fields.hotsuganPrompt')}</Text>
              <View style={styles.choiceWrap}>
                {sanmitsuChoices.map((choice) => (
                  <ChoiceChip
                    key={choice}
                    label={t(`night.choices.${choice}`)}
                    selected={hotsugan === choice}
                    onPress={() => {
                      triggerHaptic();
                      setHotsugan((current) => (current === choice ? null : choice));
                      setLegacySelectionMissing(false);
                    }}
                    styles={styles}
                  />
                ))}
              </View>
            </View>

            <View style={styles.stepBlock}>
              <InlineTerm termId="practice.ekou" textStyle={styles.fieldTitle}>
                {t('night.steps.ekou.title')}
              </InlineTerm>
              <Text style={styles.fieldPrompt}>{t('night.fields.ekouPrompt')}</Text>
              <View style={styles.choiceWrap}>
                {ekoChoices.map((choice) => (
                  <ChoiceChip
                    key={choice}
                    label={t(`night.choices.${choice}`)}
                    selected={ekou === choice}
                    onPress={() => {
                      triggerHaptic();
                      setEkou((current) => (current === choice ? null : choice));
                      setLegacySelectionMissing(false);
                    }}
                    styles={styles}
                  />
                ))}
              </View>
            </View>
          </SurfaceCard>

          <SurfaceCard style={styles.card} elevated={false} variant="muted">
            <Text style={styles.sectionTitle}>{t('night.noteTitle')}</Text>
            {account.userId && (
              <View style={styles.syncRow}>
                <Text style={styles.syncLabel}>{t('night.syncNote')}</Text>
                <Switch
                  accessibilityLabel={t('night.syncNote')}
                  value={syncNote}
                  onValueChange={setSyncNote}
                  disabled={saving}
                />
              </View>
            )}
            <Text style={styles.mutedText}>
              {t(
                !account.userId
                  ? 'night.noteHint'
                  : syncNote
                    ? 'night.noteSynced'
                    : 'night.noteLocal',
              )}
            </Text>
            <TextInput
              accessibilityLabel={t('night.noteTitle')}
              value={note}
              editable={!saving}
              onChangeText={setNote}
              placeholder={t('night.notePlaceholder')}
              placeholderTextColor={theme.colors.inkMuted}
              multiline
              style={styles.noteInput}
            />
          </SurfaceCard>

          {writeError && (
            <Text accessibilityRole="alert" style={styles.writeError}>
              {writeError}
            </Text>
          )}
          <AppButton
            label={t('night.saveButton')}
            loading={saving}
            variant="primary"
            size="lg"
            onPress={async () => {
              if (saving) return;
              setSaving(true);
              setWriteError(null);
              try {
                const targetDate = getTargetDate();
                await setNightLog(
                  {
                    sange,
                    hotsugan,
                    ekou,
                    note,
                    syncNote,
                    date: targetDate,
                  },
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
            label={t('night.resetButton')}
            detail={t('night.deletePrompt')}
            disabled={saving}
            onDelete={async () => {
              if (saving) return;
              setSaving(true);
              setWriteError(null);
              try {
                const targetDate = getTargetDate();
                await clearNightLog(targetDate, account);
                setSange(null);
                setHotsugan(null);
                setEkou(null);
                setLegacySelectionMissing(false);
                setNote('');
                setSyncNote(false);
              } catch {
                if (account === activeAccount()) setWriteError(t('errors.updateFail'));
              } finally {
                setSaving(false);
              }
            }}
          />
        </ScrollView>
      </KeyboardAvoidingView>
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
    kicker: {
      fontSize: 12,
      color: theme.colors.inkMuted,
      fontFamily: theme.font.body,
    },
    card: {
      borderRadius: theme.radius.lg,
      gap: theme.spacing.sm,
    },
    legacyCard: {
      marginTop: theme.spacing.xs,
    },
    legacyText: {
      color: theme.colors.inkMuted,
      fontFamily: theme.font.body,
      lineHeight: 20,
    },
    cardTitle: {
      fontSize: 16,
      color: theme.colors.ink,
      fontFamily: theme.font.bodyBold,
      lineHeight: 22,
    },
    sectionTitle: {
      fontSize: 16,
      color: theme.colors.ink,
      fontFamily: theme.font.bodyBold,
    },
    fieldTitle: {
      fontSize: 15,
      color: theme.colors.ink,
      fontFamily: theme.font.bodyBold,
    },
    fieldPrompt: {
      color: theme.colors.ink,
      lineHeight: 22,
      fontFamily: theme.font.body,
    },
    bodyText: {
      lineHeight: 22,
      color: theme.colors.ink,
      fontFamily: theme.font.body,
    },
    mutedText: {
      color: theme.colors.inkMuted,
      fontFamily: theme.font.body,
      lineHeight: 20,
    },
    statusText: {
      color: theme.colors.inkMuted,
      fontFamily: theme.font.body,
    },
    statusRow: {
      marginTop: 6,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    stepBlock: {
      gap: theme.spacing.xs,
      paddingVertical: theme.spacing.xs,
    },
    choiceWrap: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: theme.spacing.xs,
    },
    choiceChip: {
      minWidth: 44,
      minHeight: 44,
      paddingHorizontal: 12,
      paddingVertical: 10,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: theme.colors.border,
      backgroundColor: theme.colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
    },
    choiceChipSelected: {
      borderColor: theme.colors.ink,
      borderWidth: 2,
      backgroundColor: theme.colors.accentSoft,
    },
    choiceChipPressed: {
      opacity: 0.85,
    },
    choiceText: {
      color: theme.colors.ink,
      fontFamily: theme.font.bodyMedium,
    },
    choiceTextSelected: {
      fontFamily: theme.font.bodyBold,
    },
    syncRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
    syncLabel: { flex: 1, color: theme.colors.ink, fontFamily: theme.font.body },
    noteInput: {
      minHeight: 90,
      borderWidth: 1,
      borderColor: theme.colors.border,
      borderRadius: theme.radius.md,
      padding: 12,
      textAlignVertical: 'top',
      backgroundColor: theme.colors.surfaceMuted,
      color: theme.colors.ink,
      fontFamily: theme.font.body,
    },
  });
