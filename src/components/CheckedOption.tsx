import type { ReactNode } from 'react';
import { Pressable, type StyleProp, type ViewStyle } from 'react-native';

export type CheckedOptionProps = {
  checked: boolean;
  group?: string;
  disabled?: boolean;
  accessibilityLabel: string;
  onPress: () => void;
  style: (state: { pressed: boolean }) => StyleProp<ViewStyle>;
  children: ReactNode;
};

export default function CheckedOption({ group, checked, ...props }: CheckedOptionProps) {
  return (
    <Pressable
      {...props}
      accessibilityRole={group ? 'radio' : 'checkbox'}
      accessibilityState={{ checked, disabled: props.disabled }}
    />
  );
}
