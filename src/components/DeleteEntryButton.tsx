import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';

import { useThemedStyles } from '../ui/theme';
import AppButton from './AppButton';

export default function DeleteEntryButton({
  label,
  detail,
  disabled,
  onDelete,
}: {
  label: string;
  detail: string;
  disabled: boolean;
  onDelete: () => Promise<void>;
}) {
  const { t } = useTranslation('common');
  const [confirming, setConfirming] = useState(false);
  const styles = useThemedStyles((theme) =>
    StyleSheet.create({
      wrap: { gap: theme.spacing.sm },
      buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm },
      button: { flexGrow: 1, flexBasis: 116 },
      prompt: {
        fontFamily: theme.font.bodyMedium,
        color: theme.colors.ink,
        lineHeight: 23,
        fontSize: 15,
      },
      remove: { color: theme.colors.danger },
    }),
  );
  if (!confirming)
    return (
      <AppButton
        label={label}
        variant="link"
        textStyle={styles.remove}
        disabled={disabled}
        onPress={() => setConfirming(true)}
      />
    );
  return (
    <View style={styles.wrap}>
      <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.prompt}>
        {detail}
      </Text>
      <View style={styles.buttons}>
        <AppButton
          style={styles.button}
          label={t('common.cancel')}
          disabled={disabled}
          variant="ghost"
          onPress={() => setConfirming(false)}
        />
        <AppButton
          style={styles.button}
          label={t('common.confirmDelete')}
          disabled={disabled}
          variant="danger"
          onPress={async () => {
            if (disabled) return;
            setConfirming(false);
            await onDelete();
          }}
        />
      </View>
    </View>
  );
}
