import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import Screen from '../components/Screen';
import { hasCompletedOnboarding } from '../lib/onboarding';
import { useTheme, useThemedStyles } from '../ui/theme';

export default function AppEntryScreen() {
  const { theme } = useTheme();
  const styles = useThemedStyles((theme) =>
    StyleSheet.create({
      loadingWrap: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
      },
    }),
  );
  const [completed, setCompleted] = useState<boolean | null>(null);

  useEffect(() => {
    let mounted = true;
    hasCompletedOnboarding()
      .then((value) => {
        if (!mounted) return;
        setCompleted(value);
      })
      .catch(() => {
        if (!mounted) return;
        setCompleted(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  if (completed === null) {
    return (
      <Screen edges={['top', 'bottom']}>
        <View style={styles.loadingWrap}>
          <ActivityIndicator color={theme.colors.accent} />
        </View>
      </Screen>
    );
  }

  return <Redirect href={completed ? '/(tabs)' : '/onboarding'} />;
}
