import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { useTranslation } from 'react-i18next';
import BackButton from '../../../../components/BackButton';
import Screen from '../../../../components/Screen';
import SurfaceCard from '../../../../components/SurfaceCard';
import SearchInput from '../../../../components/SearchInput';
import TagRow from '../../../../components/TagRow';
import { getGlossary } from '../../../../content/glossary';
import { useContentLang } from '../../../../content/useContentLang';
import { useResponsiveLayout } from '../../../../ui/responsive';
import { useThemedStyles, type Theme } from '../../../../ui/theme';

export default function GlossaryListScreen() {
  const router = useRouter();
  const { t } = useTranslation('common');
  const styles = useThemedStyles(createStyles);
  const responsive = useResponsiveLayout();
  const lang = useContentLang();
  const glossary = useMemo(() => getGlossary(lang), [lang]);
  const [q, setQ] = useState('');
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  const categories = useMemo(() => {
    const fromTaxonomy = glossary.taxonomy?.categories ?? [];
    if (fromTaxonomy.length) return fromTaxonomy;
    return Array.from(new Set(glossary.entries.map((e) => e.category).filter(Boolean))) as string[];
  }, [glossary]);

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    return glossary.entries.filter((e) => {
      const matchesQuery =
        !query ||
        e.term.toLowerCase().includes(query) ||
        (e.reading ?? '').toLowerCase().includes(query) ||
        e.short.toLowerCase().includes(query) ||
        e.definition.toLowerCase().includes(query);

      const matchesCategory = !activeCategory || e.category === activeCategory;

      return matchesQuery && matchesCategory;
    });
  }, [glossary, q, activeCategory]);

  return (
    <Screen edges={['top']}>
      <View style={responsive.contentStyle}>
        <BackButton style={styles.backButton} />
      </View>
      <SearchInput
        value={q}
        onChangeText={setQ}
        placeholder={t('glossary.search')}
        containerStyle={responsive.contentStyle}
      />
      <TagRow
        tags={categories}
        activeTag={activeCategory}
        onSelect={setActiveCategory}
        allLabel={t('common.all')}
        containerStyle={responsive.contentStyle}
      />

      <FlatList
        style={styles.list}
        data={filtered}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={styles.title}>{t('glossary.title')}</Text>
            <Text style={styles.subtitle}>{t('glossary.subtitle')}</Text>
            <Text style={styles.meta}>{t('glossary.count', { total: filtered.length })}</Text>
          </View>
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() => router.push(`/learn/glossary/${item.id}`)}
            style={({ pressed }) => [styles.rowPressable, pressed && styles.rowPressed]}
          >
            <SurfaceCard style={styles.row}>
              <Text style={styles.term}>{item.term}</Text>
              <Text style={styles.rowMeta}>
                {item.reading ? `${item.reading} ・ ` : ''}
                {item.category ?? ''}
              </Text>
              <Text style={styles.desc} numberOfLines={2}>
                {item.short}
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
      backgroundColor: 'transparent',
    },
    backButton: {
      paddingHorizontal: theme.spacing.lg,
      paddingTop: theme.spacing.sm,
    },
    header: {
      paddingHorizontal: theme.spacing.lg,
      paddingBottom: theme.spacing.sm,
      gap: 6,
    },
    title: {
      fontSize: 22,
      fontFamily: theme.font.display,
      color: theme.colors.ink,
      letterSpacing: 0.4,
      lineHeight: 28,
    },
    subtitle: {
      color: theme.colors.inkMuted,
      fontFamily: theme.font.body,
    },
    meta: {
      color: theme.colors.inkMuted,
      fontFamily: theme.font.body,
      fontSize: 12,
    },
    listContent: {
      paddingBottom: 66,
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
    term: {
      fontSize: 16,
      fontFamily: theme.font.display,
      color: theme.colors.ink,
    },
    rowMeta: {
      color: theme.colors.inkMuted,
      fontFamily: theme.font.body,
      fontSize: 12,
    },
    desc: {
      color: theme.colors.ink,
      fontFamily: theme.font.body,
      lineHeight: 20,
    },
  });
