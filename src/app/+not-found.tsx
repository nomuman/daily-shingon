import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { useTranslation } from 'react-i18next';
import BackButton from '../components/BackButton';
import Screen from '../components/Screen';
import { useResponsiveLayout } from '../ui/responsive';
import { useThemedStyles } from '../ui/theme';

export default function NotFoundScreen() {
  const router = useRouter();
  const { t } = useTranslation('common');
  const responsive = useResponsiveLayout();
  const styles = useThemedStyles((theme) =>
    StyleSheet.create({
      container: {
        flex: 1,
        gap: theme.spacing.sm,
        padding: theme.spacing.lg,
      },
      backButton: {
        paddingTop: theme.spacing.xs,
      },
      content: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        gap: theme.spacing.sm,
      },
      title: {
        fontSize: 18,
        fontFamily: theme.font.display,
        color: theme.colors.ink,
        textAlign: 'center',
      },
      body: {
        color: theme.colors.inkMuted,
        textAlign: 'center',
        fontFamily: theme.font.body,
      },
    }),
  );

  return (
    <Screen edges={['top', 'bottom']}>
      <View style={[styles.container, responsive.contentStyle]}>
        <BackButton
          label={t('notFound.backHome')}
          onPress={() => router.replace('/')}
          style={styles.backButton}
        />
        <View style={styles.content}>
          <Text style={styles.title}>{t('notFound.title')}</Text>
          <Text style={styles.body}>{t('notFound.body')}</Text>
        </View>
      </View>
    </Screen>
  );
}
