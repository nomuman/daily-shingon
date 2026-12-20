import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useThemedStyles } from '../ui/theme';

type CardVariant = 'default' | 'muted' | 'outlined';
type CardPadding = 'sm' | 'md' | 'lg';

type SurfaceCardProps = {
  children: ReactNode;
  variant?: CardVariant;
  padding?: CardPadding | number;
  elevated?: boolean;
  style?: StyleProp<ViewStyle>;
};

export default function SurfaceCard({
  children,
  variant = 'default',
  padding = 'lg',
  elevated = false,
  style,
}: SurfaceCardProps) {
  const styles = useThemedStyles((theme, cardShadow) => {
    const paddingMap = {
      sm: theme.spacing.sm,
      md: theme.spacing.md,
      lg: theme.spacing.lg,
    };
    const resolvedPadding = typeof padding === 'number' ? padding : paddingMap[padding];

    return StyleSheet.create({
      base: {
        padding: resolvedPadding,
        borderRadius: theme.radius.lg,
        backgroundColor: theme.colors.surface,
      },
      elevated: {
        ...cardShadow,
      },
      muted: {
        backgroundColor: theme.colors.surfaceMuted,
      },
      outlined: {
        borderWidth: 1,
        borderColor: theme.colors.border,
      },
    });
  });

  return (
    <View
      style={[
        styles.base,
        elevated && variant === 'default' && styles.elevated,
        variant === 'muted' && styles.muted,
        variant === 'outlined' && styles.outlined,
        style,
      ]}
    >
      {children}
    </View>
  );
}
