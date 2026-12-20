import { StyleSheet, Text, View } from 'react-native';

import { useTranslation } from 'react-i18next';
import AppButton from './AppButton';
import BackButton from './BackButton';
import Screen from './Screen';
import { useResponsiveLayout } from '../ui/responsive';
import { useThemedStyles } from '../ui/theme';

type ErrorStateProps = {
  title?: string;
  message: string;
  retryLabel?: string;
  onRetry?: () => void;
  secondaryLabel?: string;
  onSecondaryPress?: () => void;
  showBack?: boolean;
  backLabel?: string;
};

export default function ErrorState({
  title,
  message,
  retryLabel,
  onRetry,
  secondaryLabel,
  onSecondaryPress,
  showBack = false,
  backLabel,
}: ErrorStateProps) {
  const { t } = useTranslation('common');
  const responsive = useResponsiveLayout();
  const styles = useThemedStyles((theme) =>
    StyleSheet.create({
      wrapper: {
        flex: 1,
      },
      backButton: {
        paddingHorizontal: theme.spacing.lg,
        paddingTop: theme.spacing.lg,
      },
      container: {
        flex: 1,
        padding: theme.spacing.lg,
        gap: theme.spacing.sm,
        justifyContent: 'center',
      },
      title: {
        fontSize: 18,
        fontFamily: theme.font.display,
        color: theme.colors.ink,
      },
      message: {
        lineHeight: 20,
        color: theme.colors.inkMuted,
        fontFamily: theme.font.body,
      },
    }),
  );
  const resolvedTitle = title ?? t('errors.defaultTitle');
  const resolvedRetryLabel = retryLabel ?? t('common.retry');

  return (
    <Screen edges={['top', 'bottom']}>
      <View style={styles.wrapper}>
        {showBack && <BackButton label={backLabel} style={styles.backButton} />}
        <View style={[styles.container, responsive.contentStyle]}>
          <Text style={styles.title}>{resolvedTitle}</Text>
          <Text style={styles.message}>{message}</Text>

          {onRetry && <AppButton label={resolvedRetryLabel} onPress={onRetry} variant="primary" />}

          {secondaryLabel && onSecondaryPress && (
            <AppButton label={secondaryLabel} onPress={onSecondaryPress} variant="ghost" />
          )}
        </View>
      </View>
    </Screen>
  );
}
