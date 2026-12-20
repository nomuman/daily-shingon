import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { useThemedStyles } from '../ui/theme';

type ScreenProps = {
  children: ReactNode;
  edges?: Edge[];
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
};

export default function Screen({
  children,
  edges = ['top', 'bottom'],
  style,
  contentStyle,
}: ScreenProps) {
  const styles = useThemedStyles((theme) =>
    StyleSheet.create({
      root: { flex: 1, backgroundColor: theme.colors.background },
      safeArea: { flex: 1 },
    }),
  );
  return (
    <View style={[styles.root, style]}>
      <SafeAreaView style={[styles.safeArea, contentStyle]} edges={edges}>
        {children}
      </SafeAreaView>
    </View>
  );
}
