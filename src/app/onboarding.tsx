import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, type ScrollViewInstance, StyleSheet, Text, View } from 'react-native';

import AppButton from '../components/AppButton';
import Dawn from '../components/Dawn';
import Screen from '../components/Screen';
import { completeOnboarding } from '../lib/onboarding';
import { useResponsiveLayout } from '../ui/responsive';
import { type Theme, useThemedStyles } from '../ui/theme';

const steps = ['concept', 'sanmitsu', 'return'] as const;

export default function OnboardingScreen() {
  const router = useRouter();
  const { t } = useTranslation('common');
  const styles = useThemedStyles(createStyles);
  const { width, contentStyle } = useResponsiveLayout();
  const wide = width >= 820;
  const [index, setIndex] = useState(0);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const scroll = useRef<ScrollViewInstance>(null);
  const step = steps[index];
  const last = index === steps.length - 1;
  const progress = t('onboarding.progress', { current: index + 1, total: steps.length });

  const finish = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await completeOnboarding();
      router.replace('/(tabs)');
    } catch {
      setFailed(true);
      setBusy(false);
    }
  };
  const move = (next: number) => {
    setFailed(false);
    setIndex(Math.max(0, Math.min(steps.length - 1, next)));
    scroll.current?.scrollTo({ y: 0, animated: false });
  };

  return (
    <Screen>
      <ScrollView ref={scroll} contentContainerStyle={[contentStyle, styles.page]}>
        <View style={styles.bar}>
          <Text style={styles.brand}>{t('app.name')}</Text>
          {!last && (
            <AppButton
              variant="link"
              size="sm"
              label={t('common.skip')}
              disabled={busy}
              onPress={finish}
            />
          )}
        </View>
        <View style={[styles.main, wide && styles.wide]}>
          <View style={wide && styles.picture}>
            <Dawn expanded={wide} />
          </View>
          <View style={[styles.lesson, wide && styles.column]}>
            <View
              style={styles.position}
              accessibilityRole="progressbar"
              accessibilityLabel={t('onboarding.kicker')}
              aria-valuemin={1}
              aria-valuemax={steps.length}
              aria-valuenow={index + 1}
              aria-valuetext={progress}
            >
              {steps.map((key, i) => (
                <View key={key} style={[styles.segment, i <= index && styles.current]} />
              ))}
              <Text style={styles.number}>{progress}</Text>
            </View>
            <Text
              accessibilityRole="header"
              accessibilityLiveRegion="polite"
              style={styles.heading}
            >
              {t(`onboarding.steps.${step}.title`)}
            </Text>
            <Text style={styles.text}>{t(`onboarding.steps.${step}.body`)}</Text>
            {step === 'sanmitsu' && (
              <View style={styles.examples}>
                {(['body', 'speech', 'mind'] as const).map((key) => (
                  <View key={key} style={styles.example}>
                    <Text style={styles.word}>{t(`onboarding.sanmitsu.${key}.title`)}</Text>
                    <Text style={styles.exampleText}>{t(`onboarding.sanmitsu.${key}.body`)}</Text>
                  </View>
                ))}
              </View>
            )}
            <Text style={styles.hint}>{t(`onboarding.steps.${step}.note`)}</Text>
            {failed && (
              <Text accessibilityRole="alert" style={styles.error}>
                {t('onboarding.saveFail')}
              </Text>
            )}
            <View style={[styles.actions, !wide && styles.pushDown]}>
              {index !== 0 && (
                <AppButton
                  variant="link"
                  label={t('common.back')}
                  disabled={busy}
                  style={styles.back}
                  onPress={() => move(index - 1)}
                />
              )}
              <AppButton
                size="lg"
                style={styles.next}
                label={last ? t('common.start') : t('common.next')}
                loading={busy}
                onPress={() => (last ? finish() : move(index + 1))}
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
    page: { flexGrow: 1, paddingHorizontal: theme.spacing.lg, paddingTop: 12, paddingBottom: 26 },
    bar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      minHeight: 48,
      gap: 14,
    },
    brand: {
      ...theme.font.displayBold,
      fontSize: 21,
      color: theme.colors.ink,
      flexShrink: 1,
      letterSpacing: 0.6,
    },
    main: { flexGrow: 1, gap: 22, marginTop: 16 },
    wide: { flexDirection: 'row', alignItems: 'center', gap: 44 },
    picture: { flex: 1.15 },
    lesson: { flexGrow: 1, gap: 14 },
    column: { flexBasis: 0 },
    position: { flexDirection: 'row', gap: 6, alignItems: 'center', marginVertical: 4 },
    segment: { height: 3, flex: 1, backgroundColor: theme.colors.border },
    current: { backgroundColor: theme.colors.accentDark },
    number: {
      color: theme.colors.inkMuted,
      ...theme.font.bodyMedium,
      fontSize: 13,
      marginLeft: 8,
    },
    heading: {
      ...theme.font.displayBold,
      fontSize: 26,
      lineHeight: 39,
      color: theme.colors.ink,
    },
    text: {
      ...theme.font.bodyMedium,
      color: theme.colors.ink,
      fontSize: 17,
      lineHeight: 29,
    },
    hint: {
      ...theme.font.body,
      color: theme.colors.inkMuted,
      fontSize: 15,
      lineHeight: 24,
    },
    examples: { gap: 10 },
    example: { flexDirection: 'row', alignItems: 'baseline', gap: 15 },
    word: {
      ...theme.font.displayBold,
      color: theme.colors.accentDark,
      fontSize: 19,
      minWidth: 54,
    },
    exampleText: {
      flex: 1,
      ...theme.font.bodyMedium,
      fontSize: 15,
      color: theme.colors.ink,
      lineHeight: 23,
    },
    actions: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingTop: 22 },
    next: { flex: 1 },
    back: { minWidth: 64 },
    pushDown: { marginTop: 'auto' },
    error: { color: theme.colors.danger, ...theme.font.bodyMedium },
  });
