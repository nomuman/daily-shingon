import DateTimePicker from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { parseTimeToTrigger } from '../lib/notifications';
import { useTheme, useThemedStyles } from '../ui/theme';
import AppButton from './AppButton';

type Props = {
  label: string;
  time: string;
  disabled: boolean;
  onConfirm: (time: string) => void;
};

export default function ReminderTime({ label, time, disabled, onConfirm }: Props) {
  const { t } = useTranslation('common');
  const { colorScheme } = useTheme();
  const [draft, setDraft] = useState<Date | null>(null);
  const styles = useThemedStyles((theme) =>
    StyleSheet.create({
      field: {
        minHeight: 54,
        flexDirection: 'row',
        alignItems: 'center',
        gap: theme.spacing.sm,
        paddingVertical: theme.spacing.xs,
        paddingHorizontal: theme.spacing.md,
        borderColor: theme.colors.border,
        borderWidth: 1,
        borderRadius: theme.radius.md,
      },
      label: { flex: 1, ...theme.font.bodyMedium, color: theme.colors.ink },
      time: {
        ...theme.font.bodyBold,
        fontSize: 19,
        color: theme.colors.accentDark,
        fontVariant: ['tabular-nums'],
      },
      pressed: { backgroundColor: theme.colors.surfaceMuted },
      shade: { flex: 1, backgroundColor: 'rgba(5,12,30,0.46)' },
      body: {
        flexGrow: 1,
        padding: theme.spacing.md,
        justifyContent: 'center',
        alignItems: 'center',
      },
      dialog: {
        width: '100%',
        maxWidth: 400,
        borderRadius: theme.radius.xl,
        backgroundColor: theme.colors.surface,
        paddingVertical: theme.spacing.lg,
      },
      title: {
        paddingHorizontal: theme.spacing.md,
        fontSize: 19,
        color: theme.colors.ink,
        ...theme.font.displayBold,
        textAlign: 'center',
      },
      actions: {
        paddingHorizontal: theme.spacing.md,
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: theme.spacing.sm,
      },
      action: { flexGrow: 1, flexBasis: 110, minHeight: 48 },
    }),
  );
  function open() {
    const value = parseTimeToTrigger(time);
    setDraft(value ? new Date(2000, 0, 15, value.hour, value.minute) : new Date());
  }
  function close() {
    setDraft(null);
  }
  function confirm(value: Date) {
    close();
    const next = [value.getHours(), value.getMinutes()]
      .map((n) => String(n).padStart(2, '0'))
      .join(':');
    if (!disabled && next !== time) onConfirm(next);
  }
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityValue={{ text: time }}
        disabled={disabled}
        onPress={open}
        style={({ pressed }) => [styles.field, pressed && styles.pressed]}
      >
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.time}>{time}</Text>
      </Pressable>
      {draft &&
        (Platform.OS === 'ios' ? (
          <Modal transparent animationType="fade" onRequestClose={close}>
            <ScrollView
              style={styles.shade}
              contentContainerStyle={styles.body}
              contentInsetAdjustmentBehavior="automatic"
            >
              <View accessibilityViewIsModal style={styles.dialog}>
                <Text accessibilityRole="header" style={styles.title}>
                  {label}
                </Text>
                <DateTimePicker
                  mode="time"
                  display="spinner"
                  themeVariant={colorScheme}
                  value={draft}
                  onValueChange={(_, date) => setDraft(date)}
                />
                <View style={styles.actions}>
                  <AppButton
                    style={styles.action}
                    label={t('common.cancel')}
                    variant="outline"
                    onPress={close}
                  />
                  <AppButton
                    style={styles.action}
                    label={t('common.done')}
                    disabled={disabled}
                    onPress={() => confirm(draft)}
                  />
                </View>
              </View>
            </ScrollView>
          </Modal>
        ) : (
          <DateTimePicker
            mode="time"
            value={draft}
            onValueChange={(_, date) => confirm(date)}
            onDismiss={close}
          />
        ))}
    </>
  );
}
