import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { useTranslation } from 'react-i18next';
import BackButton from '../../../../components/BackButton';
import Screen from '../../../../components/Screen';
import SurfaceCard from '../../../../components/SurfaceCard';
import SearchInput, { NoSearchResults, useSearchList } from '../../../../components/SearchInput';
import { learningSearch } from '../../../../lib/learningSearch';
import TagRow from '../../../../components/TagRow';
import { getCardPacks, getPackById } from '../../../../content/cards';
import type { Card } from '../../../../content/types';
import { useContentLang } from '../../../../content/useContentLang';
import { useResponsiveLayout } from '../../../../ui/responsive';
import { useThemedStyles, type Theme } from '../../../../ui/theme';

export function generateStaticParams(): { packId: string }[] {
  return getCardPacks().map(({ packId }) => ({ packId }));
}

export default function CardListScreen() {
  const router = useRouter();
  const { t } = useTranslation('common');
  const styles = useThemedStyles(createStyles);
  const responsive = useResponsiveLayout();
  const lang = useContentLang();
  const { packId } = useLocalSearchParams<{ packId?: string | string[] }>();
  const resolvedPackId = Array.isArray(packId) ? packId[0] : packId;
  const pack = resolvedPackId ? getPackById(lang, resolvedPackId) : undefined;

  const [q, setQ] = useState('');
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const list = useSearchList<Card>(q, activeTag);

  const allTags = useMemo(() => {
    if (!pack) return [];
    return pack.cards.flatMap((c) => c.tags ?? []);
  }, [pack]);

  const filtered = useMemo(() => {
    if (!pack) return [];
    const matches = learningSearch(q);
    return pack.cards.filter(
      (card) =>
        (!activeTag || card.tags?.includes(activeTag)) &&
        matches(card.title, card.summary, ...(card.tags ?? [])),
    );
  }, [pack, q, activeTag]);

  if (!pack) {
    return (
      <Screen edges={['top']}>
        <View style={styles.emptyWrap}>
          <BackButton style={styles.backButton} />
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>
              {t('learnCards.packNotFound', { packId: resolvedPackId ?? t('common.unknown') })}
            </Text>
          </View>
        </View>
      </Screen>
    );
  }

  return (
    <Screen edges={['top']}>
      <View style={responsive.contentStyle}>
        <BackButton style={styles.backButton} />
      </View>
      <SearchInput
        value={q}
        onChangeText={setQ}
        placeholder={t('learnCards.search')}
        containerStyle={responsive.contentStyle}
      />
      <FlatList
        ref={list}
        style={styles.list}
        data={filtered}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={
          <NoSearchResults
            onReset={() => {
              setQ('');
              setActiveTag(null);
            }}
          />
        }
        keyExtractor={(item) => item.id}
        ListHeaderComponent={
          <>
            <View style={styles.header}>
              <Text accessibilityRole="header" style={styles.title}>
                {pack.meta.title}
              </Text>
              {!q.trim() && !!pack.meta.description && (
                <Text style={styles.subtitle}>{pack.meta.description}</Text>
              )}
            </View>
            <TagRow
              count={t('learnCards.resultCount', {
                shown: filtered.length,
                total: pack.cards.length,
              })}
              tags={allTags}
              activeTag={activeTag}
              onSelect={setActiveTag}
            />
          </>
        }
        renderItem={({ item }) => (
          <CardRow
            card={item}
            onPress={() => router.push(`/learn/cards/${pack.meta.pack_id}/${item.id}`)}
            typeLabel={t(
              item.type === 'learn' ? 'learnCards.typeLearn' : 'learnCards.typePractice',
            )}
            levelLabel={levelLabel(t, item.level)}
            styles={styles}
          />
        )}
        contentContainerStyle={[styles.listContent, responsive.contentStyle]}
      />
    </Screen>
  );
}

type Styles = ReturnType<typeof createStyles>;

function CardRow({
  card,
  onPress,
  typeLabel,
  levelLabel,
  styles,
}: {
  card: Card;
  onPress: () => void;
  typeLabel: string;
  levelLabel: string;
  styles: Styles;
}) {
  return (
    <Pressable
      accessibilityRole="link"
      onPress={onPress}
      style={({ pressed }) => [styles.rowPressable, pressed && styles.rowPressed]}
    >
      <SurfaceCard style={styles.row}>
        <Text style={styles.rowTitle}>{card.title}</Text>
        <Text style={styles.rowMeta}>
          {typeLabel} ・ {levelLabel}
        </Text>
        <Text style={styles.rowSummary} numberOfLines={2}>
          {card.summary}
        </Text>
      </SurfaceCard>
    </Pressable>
  );
}

function levelLabel(t: (key: string) => string, level: Card['level']) {
  switch (level) {
    case 'beginner':
      return t('learnCards.level.beginner');
    case 'intermediate':
      return t('learnCards.level.intermediate');
    case 'advanced':
      return t('learnCards.level.advanced');
  }
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    list: {
      backgroundColor: 'transparent',
    },
    backButton: {
      paddingHorizontal: theme.spacing.lg,
      paddingTop: theme.spacing.sm,
    },
    emptyWrap: {
      flex: 1,
    },
    emptyState: {
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.lg,
    },
    emptyText: {
      color: theme.colors.inkMuted,
      ...theme.font.body,
    },
    header: {
      paddingHorizontal: theme.spacing.lg,
      paddingBottom: theme.spacing.sm,
      gap: 6,
    },
    title: {
      fontSize: 20,
      ...theme.font.display,
      color: theme.colors.ink,
      letterSpacing: 0.4,
      lineHeight: 28,
    },
    subtitle: {
      color: theme.colors.inkMuted,
      ...theme.font.body,
    },
    listContent: {
      paddingBottom: 32,
      gap: theme.spacing.md,
    },
    rowPressable: {
      marginHorizontal: theme.spacing.lg,
      borderRadius: theme.radius.lg,
    },
    row: {
      borderRadius: theme.radius.lg,
      gap: 6,
    },
    rowPressed: {
      opacity: 0.9,
    },
    rowTitle: {
      fontSize: 16,
      ...theme.font.display,
      color: theme.colors.ink,
      letterSpacing: 0.2,
      lineHeight: 22,
    },
    rowMeta: {
      color: theme.colors.inkMuted,
      ...theme.font.body,
      fontSize: 12,
    },
    rowSummary: {
      color: theme.colors.ink,
      ...theme.font.body,
      lineHeight: 20,
    },
  });
