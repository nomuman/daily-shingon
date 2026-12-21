import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import BackButton from '../components/BackButton';
import Screen from '../components/Screen';
import { useResponsiveLayout } from '../ui/responsive';
import { type Theme, useThemedStyles } from '../ui/theme';

export default function GuideScreen() {
  const { t } = useTranslation('common');
  const styles = useThemedStyles(createStyles);
  const { contentStyle } = useResponsiveLayout();

  return (
    <Screen>
      <ScrollView contentContainerStyle={[contentStyle, styles.page]}>
        <BackButton />
        <Text accessibilityRole="header" style={styles.title}>
          {t('onboarding.kicker')}
        </Text>
        <Text style={styles.body}>{t('onboarding.morning')}</Text>
        <Text accessibilityRole="header" style={styles.heading}>
          {t('onboarding.greeting')}
        </Text>
        {(['body', 'speech', 'mind'] as const).map((key) => (
          <View key={key} style={styles.example}>
            <Text style={styles.word}>{t(`onboarding.sanmitsu.${key}.title`)}</Text>
            <Text style={[styles.body, styles.exampleText]}>
              {t(`onboarding.sanmitsu.${key}.body`)}
            </Text>
          </View>
        ))}
        <Text accessibilityRole="header" style={styles.heading}>
          {t('night.title')}
        </Text>
        <Text style={styles.body}>{t('onboarding.evening')}</Text>
        <Text style={styles.body}>{t('onboarding.storage')}</Text>
      </ScrollView>
    </Screen>
  );
}
const createStyles = (theme: Theme) =>
  StyleSheet.create({
    page: { maxWidth: 680, padding: theme.spacing.lg, gap: theme.spacing.md },
    title: { ...theme.font.displayBold, fontSize: 26, lineHeight: 38, color: theme.colors.ink },
    heading: {
      ...theme.font.bodyBold,
      fontSize: 18,
      lineHeight: 28,
      marginTop: theme.spacing.md,
      color: theme.colors.ink,
    },
    body: { ...theme.font.body, color: theme.colors.ink, fontSize: 16, lineHeight: 27 },
    example: { flexDirection: 'row', alignItems: 'baseline', gap: theme.spacing.md },
    word: { ...theme.font.displayBold, fontSize: 18, minWidth: 60, color: theme.colors.accentDark },
    exampleText: { flex: 1 },
  });
