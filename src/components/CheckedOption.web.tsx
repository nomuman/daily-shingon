import { useState } from 'react';
import { View } from 'react-native';

import { useTheme } from '../ui/theme';
import type { CheckedOptionProps } from './CheckedOption';

export default function CheckedOption({
  checked,
  group,
  disabled,
  accessibilityLabel,
  onPress,
  style,
  children,
}: CheckedOptionProps) {
  const { theme } = useTheme();
  const [focused, setFocused] = useState(false);
  return (
    <label
      style={{
        position: 'relative',
        borderRadius: group ? 0 : theme.radius.md,
        display: 'flex',
        minWidth: 0,
        flex: group ? undefined : 1,
        cursor: disabled ? 'default' : 'pointer',
        outline: focused ? `2px solid ${theme.colors.accentDark}` : undefined,
        outlineOffset: -3,
      }}
    >
      <View aria-hidden style={[style({ pressed: false }), !!group && { width: '100%' }]}>
        {children}
      </View>
      <input
        type={group ? 'radio' : 'checkbox'}
        name={group}
        aria-label={accessibilityLabel}
        checked={checked}
        disabled={disabled}
        onFocus={(event) => setFocused(event.currentTarget.matches(':focus-visible'))}
        onBlur={() => setFocused(false)}
        onChange={onPress}
        style={{
          position: 'absolute',
          width: 22,
          height: 22,
          top: '50%',
          left: 12,
          margin: '-11px 0 0',
          opacity: 0,
          cursor: 'inherit',
        }}
      />
    </label>
  );
}
