import { StyleSheet, Text, View } from 'react-native';

import { useResponsiveLayout } from '../ui/responsive';
import { type Theme, useThemedStyles } from '../ui/theme';
import AppButton from './AppButton';

type Props = {
  label: string;
  saving: boolean;
  disabled?: boolean;
  hint?: string;
  error: string | null;
  onSave: () => Promise<void>;
};

export default function EntrySaveBar({ label, saving, disabled, hint, error, onSave }: Props) {
  const { contentStyle } = useResponsiveLayout();
  const styles = useThemedStyles(createStyles);
  return (
    <View style={[contentStyle, styles.bar]}>
      {hint && !error && <Text style={styles.hint}>{hint}</Text>}
      {error && (
        <Text accessibilityRole="alert" style={styles.error}>
          {error}
        </Text>
      )}
      <AppButton label={label} loading={saving} disabled={disabled} size="lg" onPress={onSave} />
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    bar: {
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.sm,
      gap: theme.spacing.sm,
      maxWidth: 720,
    },
    hint: { color: theme.colors.inkMuted, ...theme.font.body, fontSize: 13, lineHeight: 19 },
    error: { color: theme.colors.danger, ...theme.font.bodyBold, fontSize: 15, lineHeight: 22 },
  });
