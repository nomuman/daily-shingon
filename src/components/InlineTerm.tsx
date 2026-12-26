import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View, type TextStyle } from 'react-native';

import { getGlossaryEntry } from '../content/glossary';
import { useContentLang } from '../content/useContentLang';
import { useTheme, useThemedStyles } from '../ui/theme';
import type { Theme } from '../ui/theme';

type Props = {
  termId: string;
  children: string;
  textStyle?: TextStyle | TextStyle[];
};

export default function InlineTerm({ termId, children, textStyle }: Props) {
  const [expanded, setExpanded] = useState(false);
  const contentLang = useContentLang();
  const entry = getGlossaryEntry(contentLang, termId);
  const { theme } = useTheme();
  const styles = useThemedStyles(createStyles);

  if (!entry) {
    return <Text style={[theme.font.body, textStyle]}>{children}</Text>;
  }

  return (
    <View style={styles.wrap}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={children}
        aria-expanded={expanded}
        onPress={() => setExpanded((v) => !v)}
        style={styles.row}
      >
        <Text style={[theme.font.body, textStyle]}>{children}</Text>
        <Text style={[styles.icon, { color: theme.colors.inkMuted }]}>
          {expanded ? '－' : '＋'}
        </Text>
      </Pressable>
      {expanded && (
        <View style={styles.bubble}>
          <Text style={styles.bubbleText}>{entry.short}</Text>
          {!!entry.reading && (
            <Text style={styles.reading}>
              {contentLang === 'ja' ? `読み：${entry.reading}` : `Reading: ${entry.reading}`}
            </Text>
          )}
        </View>
      )}
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    wrap: {
      marginVertical: 2,
    },
    row: {
      minHeight: 44,
      flexDirection: 'row',
      alignItems: 'center',
    },
    icon: {
      ...theme.font.bodyBold,
      fontSize: 16,
      marginLeft: 6,
    },
    bubble: {
      marginTop: 6,
      padding: theme.spacing.sm,
      borderRadius: theme.radius.md,
      backgroundColor: theme.colors.surfaceMuted,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    bubbleText: {
      color: theme.colors.ink,
      ...theme.font.body,
      lineHeight: 20,
    },
    reading: {
      color: theme.colors.inkMuted,
      ...theme.font.body,
      fontSize: 12,
      marginTop: 4,
    },
  });
