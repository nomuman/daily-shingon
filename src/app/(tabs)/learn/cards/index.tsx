import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View, FlatList } from 'react-native';
import { useRouter } from 'expo-router';

import { useTranslation } from 'react-i18next';
import BackButton from '../../../../components/BackButton';
import Screen from '../../../../components/Screen';
import SurfaceCard from '../../../../components/SurfaceCard';
import { getCardPacks } from '../../../../content/cards';
import { useContentLang } from '../../../../content/useContentLang';
import { useResponsiveLayout } from '../../../../ui/responsive';
import { useThemedStyles, type Theme } from '../../../../ui/theme';

export default function CardPackListScreen() {
  const router = useRouter();
  const { t } = useTranslation('common');
  const styles = useThemedStyles(createStyles);
  const responsive = useResponsiveLayout();
  const lang = useContentLang();
  const packs = useMemo(() => getCardPacks(lang), [lang]);

  return (
    <Screen edges={['top']}>
      <FlatList
        style={styles.list}
        data={packs}
        keyExtractor={(item) => item.packId}
        ListHeaderComponent={
          <View style={styles.header}>
            <BackButton />
            <Text style={styles.title}>{t('learnCards.title')}</Text>
            <Text style={styles.subtitle}>{t('learnCards.subtitle')}</Text>
          </View>
        }
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="link"
            onPress={() => router.push(`/learn/cards/${item.packId}`)}
            style={({ pressed }) => [styles.cardPressable, pressed && styles.cardPressed]}
          >
            <SurfaceCard style={styles.card}>
              <Text style={styles.cardTitle}>{item.title}</Text>
              <Text style={styles.cardMeta}>
                {t('learnCards.count', { total: item.count })}
                {item.description ? ` ・ ${item.description}` : ''}
              </Text>
            </SurfaceCard>
          </Pressable>
        )}
        contentContainerStyle={[styles.listContent, responsive.contentStyle]}
      />
    </Screen>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    list: {
      flex: 1,
      backgroundColor: 'transparent',
    },
    listContent: {
      paddingHorizontal: theme.spacing.lg,
      paddingBottom: 58,
      gap: theme.spacing.md,
    },
    header: {
      paddingTop: theme.spacing.sm,
      gap: 6,
    },
    title: {
      fontSize: 22,
      ...theme.font.display,
      color: theme.colors.ink,
      letterSpacing: 0.4,
      lineHeight: 28,
    },
    subtitle: {
      color: theme.colors.inkMuted,
      ...theme.font.body,
    },
    cardPressable: {
      borderRadius: theme.radius.lg,
    },
    card: {
      borderRadius: theme.radius.lg,
      gap: theme.spacing.sm,
    },
    cardPressed: {
      opacity: 0.9,
    },
    cardTitle: {
      fontSize: 16,
      ...theme.font.display,
      color: theme.colors.ink,
    },
    cardMeta: {
      color: theme.colors.inkMuted,
      ...theme.font.body,
      lineHeight: 20,
    },
  });
