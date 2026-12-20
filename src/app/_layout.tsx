import { configureNotificationHandler } from '../lib/notifications';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ZenOldMincho_400Regular, ZenOldMincho_700Bold } from '@expo-google-fonts/zen-old-mincho';
import {
  ZenKakuGothicNew_400Regular,
  ZenKakuGothicNew_500Medium,
  ZenKakuGothicNew_700Bold,
} from '@expo-google-fonts/zen-kaku-gothic-new';

import { initI18n } from '../lib/i18n';
import { supabase } from '../lib/supabase';
import { activeAccount, activateAccount, type Account } from '../storage/account';
import { ThemeProvider, useTheme, useThemedStyles } from '../ui/theme';

configureNotificationHandler();

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <RootLayoutContent />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

function RootLayoutContent() {
  const [ready, setReady] = useState(false);
  const [account, setAccount] = useState<Account | null>(() => (supabase ? null : activeAccount()));

  useEffect(() => {
    if (!supabase) return;
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setAccount(activateAccount(session?.user.id ?? null));
    });
    return () => data.subscription.unsubscribe();
  }, []);
  const [fontsLoaded] = useFonts({
    ZenOldMincho_400Regular,
    ZenOldMincho_700Bold,
    ZenKakuGothicNew_400Regular,
    ZenKakuGothicNew_500Medium,
    ZenKakuGothicNew_700Bold,
  });
  const { theme } = useTheme();
  const styles = useThemedStyles((theme) =>
    StyleSheet.create({
      loadingOverlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: theme.colors.background,
      },
    }),
  );

  useEffect(() => {
    let mounted = true;
    initI18n()
      .then(() => mounted && setReady(true))
      .catch(() => mounted && setReady(true));
    return () => {
      mounted = false;
    };
  }, []);

  if (!account || !ready || !fontsLoaded) {
    return (
      <View style={styles.loadingOverlay}>
        <ActivityIndicator color={theme.colors.accent} />
      </View>
    );
  }

  return (
    <Stack
      key={account.userId ?? 'guest'}
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: theme.colors.background },
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen name="onboarding" />
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="+not-found" />
    </Stack>
  );
}
