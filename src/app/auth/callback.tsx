import { useLinkingURL } from 'expo-linking';
import { Redirect, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { handleAuthCallbackUrl } from '../../auth/signInWithEmail';
import BackButton from '../../components/BackButton';
import { isSupabaseConfigured } from '../../lib/supabase';
import { activeAccount } from '../../storage/account';

import Screen from '../../components/Screen';
import { useThemedStyles } from '../../ui/theme';

export default function AuthCallbackScreen() {
  const { t } = useTranslation('common');
  const [failed, setFailed] = useState(false);
  const url = useLinkingURL();
  const router = useRouter();
  const signedIn = !!activeAccount().userId;
  const styles = useThemedStyles((theme) =>
    StyleSheet.create({
      container: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        padding: theme.spacing.lg,
      },
      title: {
        fontSize: 18,
        ...theme.font.display,
        color: theme.colors.ink,
        textAlign: 'center',
      },
      body: {
        marginTop: theme.spacing.sm,
        color: theme.colors.inkMuted,
        textAlign: 'center',
        ...theme.font.body,
      },
    }),
  );

  useEffect(() => {
    if (Platform.OS === 'web' && (window.location.search || window.location.hash)) {
      router.replace('/auth/callback');
    }
    if (signedIn || !url) return;
    let active = true;
    handleAuthCallbackUrl(url).then(
      (ok) => {
        if (active && !ok) setFailed(true);
      },
      () => {
        if (active) setFailed(true);
      },
    );
    return () => {
      active = false;
    };
  }, [router, signedIn, url]);

  if (signedIn) return <Redirect href="/settings" />;
  const unavailable = isSupabaseConfigured
    ? 'settings.sync.callbackFail'
    : 'settings.sync.callbackUnavailable';

  return (
    <Screen edges={['top', 'bottom']}>
      <View style={styles.container}>
        <Text style={styles.title}>{t('app.name')}</Text>
        <Text style={styles.body}>{t(failed ? unavailable : 'common.loadingSimple')}</Text>
        <BackButton
          label={t(failed ? 'nav.settings' : 'notFound.backHome')}
          onPress={() => router.replace(failed ? '/settings' : '/')}
        />
      </View>
    </Screen>
  );
}
