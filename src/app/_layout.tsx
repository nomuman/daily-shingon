import { configureNotificationHandler } from '../lib/notifications';
import { Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import WebPageTitle from '../components/WebPageTitle';
import { useAppFonts } from '../ui/useAppFonts';

import { initI18n } from '../lib/i18n';
import { supabase } from '../lib/supabase';
import { activeAccount, activateAccount, type Account } from '../storage/account';
import { ThemeProvider, useTheme, useThemedStyles } from '../ui/theme';

configureNotificationHandler();

export default function RootLayout() {
  const [attempt, setAttempt] = useState(0);
  return (
    <SafeAreaProvider>
      <FontGate key={attempt} retry={() => setAttempt((value) => value + 1)} />
    </SafeAreaProvider>
  );
}

function FontGate({ retry }: { retry: () => void }) {
  const fonts = useAppFonts();
  return (
    <ThemeProvider fonts={fonts && fonts !== 'retry' ? fonts : undefined}>
      <RootLayoutContent
        fontsLoaded={fonts !== null && fonts !== 'retry'}
        retry={fonts === 'retry' ? retry : undefined}
      />
    </ThemeProvider>
  );
}

function RootLayoutContent({ fontsLoaded, retry }: { fontsLoaded: boolean; retry?: () => void }) {
  const [ready, setReady] = useState(false);
  const [account, setAccount] = useState<Account | null>(() => (supabase ? null : activeAccount()));

  useEffect(() => {
    if (!supabase) return;
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setAccount(activateAccount(session?.user.id ?? null));
    });
    return () => data.subscription.unsubscribe();
  }, []);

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

  if (retry) {
    return (
      <View style={styles.loadingOverlay}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="フォントの読み込みを再試行 / Retry loading fonts"
          onPress={retry}
          hitSlop={12}
        >
          <Svg width={48} height={48} viewBox="0 0 24 24">
            <Path
              d="M20 11a8 8 0 1 0-2 6 M20 5v6h-6"
              stroke={theme.colors.accent}
              fill="none"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </Svg>
        </Pressable>
      </View>
    );
  }

  if (!account || !ready || !fontsLoaded) {
    return (
      <View style={styles.loadingOverlay}>
        <ActivityIndicator color={theme.colors.accent} />
      </View>
    );
  }

  return (
    <>
      {Platform.OS === 'web' && <WebPageTitle />}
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
    </>
  );
}
