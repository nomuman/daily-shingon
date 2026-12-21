import { useEffect, useRef } from 'react';
import {
  type FlatList,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { useTranslation } from 'react-i18next';
import AppButton from './AppButton';
import { useTheme, useThemedStyles } from '../ui/theme';

export function useSearchList<T>(query: string, filter: string | null) {
  const list = useRef<FlatList<T>>(null);
  useEffect(() => {
    list.current?.scrollToOffset({ offset: 0, animated: false });
  }, [query, filter]);
  return list;
}

type SearchInputProps = {
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  containerStyle?: StyleProp<ViewStyle>;
};

export default function SearchInput({
  value,
  onChangeText,
  placeholder,
  containerStyle,
}: SearchInputProps) {
  const { t } = useTranslation('common');
  const { theme } = useTheme();
  const styles = useThemedStyles((theme) =>
    StyleSheet.create({
      wrap: {
        paddingHorizontal: theme.spacing.lg,
        paddingTop: theme.spacing.md,
        paddingBottom: theme.spacing.sm,
      },
      input: {
        minHeight: 44,
        borderWidth: 1,
        borderColor: theme.colors.border,
        borderRadius: theme.radius.md,
        paddingHorizontal: 12,
        paddingVertical: 10,
        fontSize: 16,
        backgroundColor: theme.colors.surface,
        color: theme.colors.ink,
        ...theme.font.body,
      },
    }),
  );
  const resolvedPlaceholder = placeholder ?? t('common.search');

  return (
    <View style={[styles.wrap, containerStyle]}>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        accessibilityLabel={resolvedPlaceholder}
        placeholder={resolvedPlaceholder}
        placeholderTextColor={theme.colors.inkMuted}
        autoCapitalize="none"
        autoCorrect={false}
        clearButtonMode="while-editing"
        style={styles.input}
      />
    </View>
  );
}

export function NoSearchResults({ onReset }: { onReset: () => void }) {
  const { t } = useTranslation('common');
  const { theme } = useTheme();
  return (
    <View style={{ padding: theme.spacing.lg, gap: theme.spacing.md, alignItems: 'center' }}>
      <Text style={{ ...theme.font.body, color: theme.colors.ink }}>{t('common.noResults')}</Text>
      <AppButton variant="outline" label={t('common.resetSearch')} onPress={onReset} />
    </View>
  );
}
