import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useTranslation } from 'react-i18next';
import { selectionProps } from './AppButton';
import { AppIcon } from './AppIcon';
import { useThemedStyles } from '../ui/theme';

type TagRowProps = {
  tags: string[];
  activeTag: string | null;
  onSelect: (tag: string | null) => void;
  count: string;
};

export default function TagRow({ tags, activeTag, onSelect, count }: TagRowProps) {
  const { t } = useTranslation('common');
  const [expanded, setExpanded] = useState(false);
  const styles = useThemedStyles((theme) =>
    StyleSheet.create({
      bar: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: theme.spacing.lg,
      },
      count: { ...theme.font.body, fontSize: 14, color: theme.colors.inkMuted },
      toggle: {
        flexDirection: 'row',
        alignItems: 'center',
        minHeight: 44,
        gap: theme.spacing.xs,
        maxWidth: '100%',
      },
      label: {
        ...theme.font.bodyBold,
        flexShrink: 1,
        color: theme.colors.accentDark,
        fontSize: 14,
      },
      wrap: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: theme.spacing.xs,
        paddingHorizontal: theme.spacing.lg,
        paddingBottom: theme.spacing.sm,
      },
      chip: {
        paddingHorizontal: 10,
        minHeight: 44,
        justifyContent: 'center',
        paddingVertical: 6,
        borderRadius: 999,
        borderWidth: 1,
        borderColor: theme.colors.border,
        backgroundColor: theme.colors.surface,
      },
      chipActive: {
        backgroundColor: theme.colors.ink,
        borderColor: theme.colors.ink,
      },
      chipPressed: {
        opacity: 0.85,
      },
      chipText: {
        fontSize: 14,
        color: theme.colors.inkMuted,
        ...theme.font.body,
      },
      chipTextActive: {
        color: theme.colors.surface,
        ...theme.font.bodyMedium,
      },
    }),
  );

  return (
    <View>
      <View style={styles.bar}>
        <Text accessibilityLiveRegion="polite" style={styles.count}>
          {count}
        </Text>
        {tags.length > 0 && (
          <Pressable
            accessibilityRole="button"
            aria-expanded={expanded}
            style={({ pressed }) => [styles.toggle, pressed && styles.chipPressed]}
            onPress={() => setExpanded(!expanded)}
          >
            <Text style={styles.label}>
              {expanded ? t('common.hideFilters') : (activeTag ?? t('common.filter'))}
            </Text>
            <View style={{ transform: [{ rotate: expanded ? '-90deg' : '90deg' }] }} aria-hidden>
              <AppIcon name="arrow-forward" size={17} color={styles.label.color} />
            </View>
          </Pressable>
        )}
      </View>
      {expanded && (
        <View style={styles.wrap}>
          {[null, ...new Set(tags)].map((tag) => {
            const selected = activeTag === tag;
            return (
              <Pressable
                key={tag ?? ''}
                accessibilityRole="button"
                {...selectionProps(selected)}
                onPress={() => onSelect(selected ? null : tag)}
                style={({ pressed }) => [
                  styles.chip,
                  selected && styles.chipActive,
                  pressed && styles.chipPressed,
                ]}
              >
                <Text style={[styles.chipText, selected && styles.chipTextActive]}>
                  {tag ?? t('common.all')}
                </Text>
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
}
