import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text } from 'react-native';

import { activeAccount } from '../storage/account';
import { readSyncState, watchSync, type SyncState } from '../sync/syncNow';
import { useThemedStyles, type Theme } from '../ui/theme';

export default function SyncNotice({ openSettings }: { openSettings?: () => void }) {
  const { t } = useTranslation('common');
  const styles = useThemedStyles(createStyles);
  const [account] = useState(activeAccount);
  const [state, setState] = useState<SyncState>('idle');

  useFocusEffect(
    useCallback(() => {
      if (!account.userId) return;
      let revision = 0;
      const refresh = () => {
        const ticket = ++revision;
        const update = (next: SyncState) => {
          if (revision === ticket && activeAccount() === account) setState(next);
        };
        void readSyncState(account).then(update, () => update('unknown'));
      };
      const stop = watchSync(account, refresh);
      refresh();
      return () => {
        revision++;
        stop();
      };
    }, [account]),
  );

  if (state === 'idle' || account !== activeAccount()) return null;
  const text = (
    <Text style={styles.body} accessibilityLiveRegion="polite">
      {t(`settings.sync.${state}`)}
    </Text>
  );
  if (!openSettings || state === 'working') return text;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={openSettings}
      style={({ pressed }) => [styles.notice, pressed && styles.pressed]}
    >
      {text}
      <Text style={styles.link}>{t('settings.sync.open')}</Text>
    </Pressable>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    notice: {
      padding: 14,
      borderRadius: 12,
      backgroundColor: theme.colors.surfaceMuted,
      gap: 5,
      marginBottom: 14,
    },
    body: {
      fontFamily: theme.font.bodyMedium,
      fontSize: 14,
      lineHeight: 22,
      color: theme.colors.ink,
    },
    link: { fontFamily: theme.font.bodyBold, fontSize: 14, color: theme.colors.accentDark },
    pressed: { opacity: 0.75 },
  });
