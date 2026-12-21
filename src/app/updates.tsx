import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import BackButton from '../components/BackButton';
import Screen from '../components/Screen';
import { getUpdatesContent } from '../content/updates';
import { useContentLang } from '../content/useContentLang';
import { useResponsiveLayout } from '../ui/responsive';
import { type Theme, useThemedStyles } from '../ui/theme';

export default function UpdatesScreen() {
  const { t } = useTranslation('common');
  const lang = useContentLang();
  const { contentStyle } = useResponsiveLayout();
  const styles = useThemedStyles(createStyles);
  return (
    <Screen>
      <ScrollView contentContainerStyle={[contentStyle, styles.content]}>
        <BackButton />
        <Text accessibilityRole="header" style={styles.title}>
          {t('settings.updates.open')}
        </Text>
        {getUpdatesContent(lang).map(({ date, changes }) => (
          <View key={date} style={styles.release}>
            <Text style={styles.date}>{date}</Text>
            {changes.map(({ title, body }) => (
              <View key={title} style={styles.change}>
                <Text accessibilityRole="header" style={styles.heading}>
                  {title}
                </Text>
                <Text style={styles.body}>{body}</Text>
              </View>
            ))}
          </View>
        ))}
      </ScrollView>
    </Screen>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    content: { maxWidth: 680, padding: theme.spacing.lg, gap: theme.spacing.lg },
    title: { ...theme.font.displayBold, color: theme.colors.ink, fontSize: 26, lineHeight: 36 },
    release: {
      gap: theme.spacing.md,
      paddingTop: theme.spacing.md,
      borderTopWidth: 1,
      borderColor: theme.colors.border,
    },
    date: { ...theme.font.bodyMedium, color: theme.colors.inkMuted, fontSize: 14 },
    change: { gap: theme.spacing.xs },
    heading: { ...theme.font.bodyBold, color: theme.colors.ink, fontSize: 17, lineHeight: 25 },
    body: { ...theme.font.body, color: theme.colors.ink, fontSize: 16, lineHeight: 27 },
  });
