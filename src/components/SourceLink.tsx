import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text } from 'react-native';

import { type Theme, useThemedStyles } from '../ui/theme';

export default function SourceLink({ title, url }: { title: string; url?: string }) {
  const { t } = useTranslation('common');
  const styles = useThemedStyles(createStyles);
  const [failed, setFailed] = useState(false);
  if (!url) return <Text style={styles.title}>{title}</Text>;

  const open = async () => {
    setFailed(false);
    try {
      await WebBrowser.openBrowserAsync(url);
    } catch {
      setFailed(true);
    }
  };

  return (
    <Pressable
      accessibilityRole="link"
      onPress={open}
      style={({ pressed }) => [styles.link, pressed && styles.pressed]}
    >
      <Text style={[styles.title, styles.underline]}>{title}</Text>
      <Text style={styles.detail}>{new URL(url).hostname}</Text>
      {failed && (
        <Text accessibilityRole="alert" style={styles.detail}>
          {t('learn.sourceUnavailable')}
        </Text>
      )}
    </Pressable>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    link: { gap: 2, paddingVertical: 5 },
    pressed: { opacity: 0.75 },
    title: { fontFamily: theme.font.body, lineHeight: 22, color: theme.colors.ink },
    underline: { textDecorationLine: 'underline' },
    detail: {
      fontFamily: theme.font.body,
      color: theme.colors.inkMuted,
      fontSize: 12,
      lineHeight: 18,
    },
  });
