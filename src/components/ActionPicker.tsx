import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';

import { actionChoices } from '../lib/actionChoices';
import type { TodayActionSelection } from '../lib/todayLog';
import type { CurriculumActionOption, CurriculumDay } from '../types/curriculum';
import { type Theme, useTheme, useThemedStyles } from '../ui/theme';
import CheckedOption from './CheckedOption';

type Props = {
  card: CurriculumDay;
  prior: TodayActionSelection | null;
  selected: CurriculumActionOption;
  onSelect: (choice: CurriculumActionOption) => void;
  disabled: boolean;
};

export default function ActionPicker({ card, prior, selected, onSelect, disabled }: Props) {
  const group = useId();
  const { theme } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { t } = useTranslation('common');
  const title = t('morning.actionTitle');
  return (
    <View style={styles.group} accessibilityRole="radiogroup" accessibilityLabel={title}>
      <Text style={styles.title}>{title}</Text>
      {actionChoices(card, prior).map((option) => {
        const checked = selected.key === option.key && selected.text === option.text;
        return (
          <CheckedOption
            key={option.key + option.text}
            group={group}
            checked={checked}
            disabled={disabled}
            onPress={() => onSelect(option)}
            accessibilityLabel={option.text}
            style={({ pressed }) => [
              styles.option,
              checked && styles.selected,
              pressed && styles.pressed,
            ]}
          >
            <View
              style={[
                styles.ring,
                { borderColor: checked ? theme.colors.accentDark : theme.colors.inkMuted },
              ]}
            >
              {checked && <View style={styles.point} />}
            </View>
            <Text style={[styles.label, checked && styles.chosen]}>{option.text}</Text>
          </CheckedOption>
        );
      })}
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    group: { gap: theme.spacing.sm },
    title: { ...theme.font.bodyBold, fontSize: 17, lineHeight: 25, color: theme.colors.ink },
    option: {
      minHeight: 50,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      borderRadius: theme.radius.md,
      borderWidth: 1,
      borderColor: theme.colors.border,
      backgroundColor: theme.colors.surface,
      paddingHorizontal: 14,
      paddingVertical: 11,
    },
    selected: { borderColor: theme.colors.accentDark },
    pressed: { backgroundColor: theme.colors.surfaceMuted },
    ring: {
      width: 20,
      height: 20,
      borderWidth: 1.5,
      borderRadius: 10,
      alignItems: 'center',
      justifyContent: 'center',
    },
    point: { width: 10, height: 10, borderRadius: 5, backgroundColor: theme.colors.accentDark },
    label: {
      flex: 1,
      color: theme.colors.ink,
      ...theme.font.bodyMedium,
      fontSize: 16,
      lineHeight: 24,
    },
    chosen: { ...theme.font.bodyBold },
  });
