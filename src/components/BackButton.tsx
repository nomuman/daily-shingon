import { useRouter } from 'expo-router';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTranslation } from 'react-i18next';
import AppButton from './AppButton';
import { useThemedStyles } from '../ui/theme';

type BackButtonProps = {
  label?: string;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
};

export default function BackButton({ label, onPress, style, disabled }: BackButtonProps) {
  const router = useRouter();
  const { t } = useTranslation('common');
  const styles = useThemedStyles((theme) =>
    StyleSheet.create({
      container: {
        alignSelf: 'flex-start',
        marginBottom: theme.spacing.sm,
      },
    }),
  );

  return (
    <View style={[styles.container, style]}>
      <AppButton
        label={label ?? t('common.back')}
        onPress={
          onPress ?? (() => (router.canGoBack() ? router.back() : router.replace('/(tabs)')))
        }
        accessibilityLabel={label ?? t('common.back')}
        variant="link"
        size="sm"
        disabled={disabled}
      />
    </View>
  );
}
