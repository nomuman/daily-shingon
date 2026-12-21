import { useLocalSearchParams } from 'expo-router';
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
import { useEntryWriter } from '../../lib/useEntryWriter';
import * as Haptics from 'expo-haptics';
import { selectionProps } from '../../components/AppButton';
import DeleteEntryButton from '../../components/DeleteEntryButton';
import BackButton from '../../components/BackButton';
import InlineTerm from '../../components/InlineTerm';
import Screen from '../../components/Screen';
import ErrorState from '../../components/ErrorState';
import { getDayCard } from '../../content/curriculum30';
import { useContentLang } from '../../content/useContentLang';
import EntrySaveBar from '../../components/EntrySaveBar';
import { isDayKey, parseISODateLocal } from '../../lib/date';
import { clearNightLog, getNightLog, isNightComplete, setNightLog } from '../../lib/nightLog';
import { savedAction } from '../../lib/actionChoices';
import { getTodayActionSelection } from '../../lib/todayLog';
import { getProgramDayInfo } from '../../lib/programDay';
import type { EntryEko, EntryPick } from '../../storage/entryStore.types';
import { useResponsiveLayout } from '../../ui/responsive';
import { useTheme, useThemedStyles, type Theme } from '../../ui/theme';

type SanmitsuChoice = Exclude<EntryPick, null>;
type EkoChoice = Exclude<EntryEko, null>;

const sanmitsuChoices: SanmitsuChoice[] = ['body', 'speech', 'mind'];
const ekoChoices: EkoChoice[] = ['self', 'family', 'team', 'all'];

type StepProps<T> = {
  termId: string;
  title: string;
  prompt: string;
  choices: T[];
  selected: T | null;
  disabled: boolean;
  onChange: (choice: T | null) => void;
};

function ReflectionStep<T extends SanmitsuChoice | EkoChoice>({
  termId,
  title,
  prompt,
  choices,
  selected,
  disabled,
  onChange,
}: StepProps<T>) {
  const styles = useThemedStyles(createStyles);
  const { t } = useTranslation('common');
  const choiceLabel = (choice: SanmitsuChoice | EkoChoice) => t(`night.choices.${choice}`);
  return (
    <View style={styles.stepBlock}>
      <InlineTerm termId={termId} textStyle={styles.fieldTitle}>
        {title}
      </InlineTerm>
      <Text style={styles.fieldPrompt}>{prompt}</Text>
      <View style={styles.choiceWrap}>
        {choices.map((choice) => {
          const checked = selected === choice;
          const label = choiceLabel(choice);
          return (
            <Pressable
              key={choice}
              accessibilityRole="button"
              disabled={disabled}
              accessibilityLabel={t('night.choiceLabel', { title, label })}
              {...selectionProps(checked)}
              onPress={() => onChange(checked ? null : choice)}
              style={({ pressed }) => [
                styles.choiceChip,
                checked && styles.choiceChipSelected,
                pressed && styles.choiceChipPressed,
              ]}
            >
              <Text style={[styles.choiceText, checked && styles.choiceTextSelected]}>{label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function NightScreen() {
  const { account, saving, writeError, save, remove } = useEntryWriter();
  const [hasEntry, setHasEntry] = useState(false);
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

  const [reload, setReload] = useState(0);
  useEffect(() => {
    if (!dateParam) return;
    let active = true;
    const date = getTargetDate();
    Promise.all([getProgramDayInfo(date), getNightLog(date), getTodayActionSelection(date)])
      .then(([info, saved, selection]) => {
        if (!active) return;
        setHasEntry(!!saved);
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

  const empty = !hasEntry && !note.trim() && !sange && !hotsugan && !ekou;

  const retry = () => {
    setLoading(true);
    setReload((value) => value + 1);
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

  return (
    <Screen>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          style={styles.screen}
          contentContainerStyle={[responsive.contentStyle, styles.content]}
        >
          <BackButton disabled={saving} />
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

          {dayTitle ? (
            <View style={styles.card}>
              <Text style={styles.mutedText}>{t('home.todayAction')}</Text>
              <Text style={styles.cardTitle}>{dayTitle}</Text>
            </View>
          ) : null}
          <Text accessibilityRole="header" style={styles.question}>
            {nightQuestion}
          </Text>
          <View style={styles.card}>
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
          </View>
          <View style={styles.card}>
            <Text accessibilityRole="header" style={styles.sectionTitle}>
              {t('night.stepsTitle')}
            </Text>
            {legacySelectionMissing && (
              <Text style={styles.legacyText}>{t('night.legacyNote')}</Text>
            )}
            <ReflectionStep
              termId="practice.zange"
              title={t('night.steps.sange.title')}
              prompt={t('night.fields.sangePrompt')}
              choices={sanmitsuChoices}
              selected={sange}
              disabled={saving}
              onChange={(choice) => {
                triggerHaptic();
                setSange(choice);
                setLegacySelectionMissing(false);
              }}
            />
            <ReflectionStep
              termId="practice.hotsugan"
              title={t('night.steps.hotsugan.title')}
              prompt={t('night.fields.hotsuganPrompt')}
              choices={sanmitsuChoices}
              selected={hotsugan}
              disabled={saving}
              onChange={(choice) => {
                triggerHaptic();
                setHotsugan(choice);
                setLegacySelectionMissing(false);
              }}
            />
            <ReflectionStep
              termId="practice.ekou"
              title={t('night.steps.ekou.title')}
              prompt={t('night.fields.ekouPrompt')}
              choices={ekoChoices}
              selected={ekou}
              disabled={saving}
              onChange={(choice) => {
                triggerHaptic();
                setEkou(choice);
                setLegacySelectionMissing(false);
              }}
            />
          </View>

          {hasEntry && (
            <DeleteEntryButton
              label={t('night.resetButton')}
              detail={t('night.deletePrompt')}
              disabled={saving}
              onDelete={() =>
                remove(async () => {
                  const targetDate = getTargetDate();
                  await clearNightLog(targetDate, account);
                  setHasEntry(false);
                  setSange(null);
                  setHotsugan(null);
                  setEkou(null);
                  setLegacySelectionMissing(false);
                  setNote('');
                  setSyncNote(false);
                })
              }
            />
          )}
        </ScrollView>
        <EntrySaveBar
          label={t('night.saveButton')}
          saving={saving}
          error={writeError}
          disabled={empty}
          hint={empty ? t('night.emptyHint') : undefined}
          onSave={() =>
            save(async () => {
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
            })
          }
        />
      </KeyboardAvoidingView>
    </Screen>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    entryDate: {
      ...theme.font.bodyMedium,
      fontSize: 15,
      color: theme.colors.inkMuted,
      marginTop: -4,
    },
    screen: {
      flex: 1,
      backgroundColor: 'transparent',
    },
    content: {
      maxWidth: 720,
      padding: theme.spacing.lg,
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
      ...theme.font.displayBold,
      color: theme.colors.ink,
      letterSpacing: 0.4,
      lineHeight: 34,
    },
    question: { ...theme.font.bodyBold, color: theme.colors.ink, fontSize: 18, lineHeight: 28 },
    card: {
      gap: theme.spacing.sm,
    },
    legacyText: {
      color: theme.colors.inkMuted,
      ...theme.font.body,
      lineHeight: 20,
    },
    cardTitle: {
      fontSize: 16,
      color: theme.colors.ink,
      ...theme.font.bodyBold,
      lineHeight: 22,
    },
    sectionTitle: {
      fontSize: 16,
      color: theme.colors.ink,
      ...theme.font.bodyBold,
    },
    fieldTitle: {
      fontSize: 15,
      color: theme.colors.ink,
      ...theme.font.bodyBold,
    },
    fieldPrompt: {
      color: theme.colors.ink,
      lineHeight: 22,
      ...theme.font.body,
    },
    mutedText: {
      color: theme.colors.inkMuted,
      ...theme.font.body,
      lineHeight: 20,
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
      borderRadius: theme.radius.md,
      flexGrow: 1,
      borderWidth: 1,
      borderColor: theme.colors.border,
      backgroundColor: theme.colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
    },
    choiceChipSelected: {
      borderColor: theme.colors.ink,
      backgroundColor: theme.colors.ink,
    },
    choiceChipPressed: {
      opacity: 0.85,
    },
    choiceText: {
      color: theme.colors.ink,
      ...theme.font.bodyMedium,
    },
    choiceTextSelected: {
      color: theme.colors.surface,
      ...theme.font.bodyBold,
    },
    syncRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
    syncLabel: { flex: 1, color: theme.colors.ink, ...theme.font.body },
    noteInput: {
      minHeight: 90,
      fontSize: 16,
      lineHeight: 24,
      borderWidth: 1,
      borderColor: theme.colors.border,
      borderRadius: theme.radius.md,
      padding: 12,
      textAlignVertical: 'top',
      backgroundColor: theme.colors.surface,
      color: theme.colors.ink,
      ...theme.font.body,
    },
  });
