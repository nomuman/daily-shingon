import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { useTranslation } from 'react-i18next';
import BackButton from '../../../../components/BackButton';
import Screen from '../../../../components/Screen';
import SurfaceCard from '../../../../components/SurfaceCard';
import SearchInput, { NoSearchResults, useSearchList } from '../../../../components/SearchInput';
import { learningSearch } from '../../../../lib/learningSearch';
import TagRow from '../../../../components/TagRow';
import type { GlossaryEntry } from '../../../../content/types';
import { getGlossary, getGlossaryEntry, nextRelatedTerm } from '../../../../content/glossary';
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
  const otherLang = lang === 'ja' ? 'en' : 'ja';
  const [recall, setRecall] = useState(false);
  const [round, setRound] = useState<{ ids: string[]; shown: boolean } | null>(null);
  const toggleLabel = t(recall ? 'glossary.browse' : 'glossary.recall');
  const list = useSearchList<GlossaryEntry>(q, activeCategory);

  const categories = useMemo(() => {
    const fromTaxonomy = glossary.taxonomy?.categories ?? [];
    if (fromTaxonomy.length) return fromTaxonomy;
    return Array.from(new Set(glossary.entries.map((e) => e.category).filter(Boolean))) as string[];
  }, [glossary]);

  const filtered = useMemo(() => {
    const matches = learningSearch(q);
    return glossary.entries.filter((entry) => {
      if (activeCategory && entry.category !== activeCategory) return false;
      const other = getGlossaryEntry(otherLang, entry.id);
      return matches(
        entry.term,
        entry.reading ?? '',
        entry.short,
        entry.definition,
        other?.term ?? '',
        other?.reading ?? '',
      );
    });
  }, [glossary, q, activeCategory, otherLang]);

  // The related clue replaces its starting card, even when both match the search.
  const relatedId = round && round.ids.length > 1 ? round.ids[round.ids.length - 1] : null;
  const rows = relatedId ? filtered.filter((entry) => entry.id !== relatedId) : filtered;

  return (
    <Screen edges={['top']}>
      <View style={responsive.contentStyle}>
        <BackButton style={styles.backButton} />
      </View>
      <SearchInput
        value={q}
        onChangeText={(value) => {
          setRound(null);
          setQ(value);
        }}
        placeholder={t('glossary.search')}
        containerStyle={responsive.contentStyle}
      />
      <FlatList
        ref={list}
        style={styles.list}
        data={rows}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={
          <NoSearchResults
            onReset={() => {
              setRound(null);
              setQ('');
              setActiveCategory(null);
            }}
          />
        }
        keyExtractor={(item) => item.id}
        ListHeaderComponent={
          <>
            <View style={styles.header}>
              <Text accessibilityRole="header" style={styles.title}>
                {t('glossary.title')}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: recall }}
                style={styles.toggle}
                onPress={() => {
                  setRecall(!recall);
                  setRound(null);
                }}
              >
                <Text style={styles.hint}>{toggleLabel}</Text>
              </Pressable>
            </View>
            <TagRow
              count={t('glossary.count', { total: rows.length })}
              tags={categories}
              activeTag={activeCategory}
              onSelect={(category) => {
                setRound(null);
                setActiveCategory(category);
              }}
            />
          </>
        }
        renderItem={({ item: root }) => {
          const active = round?.ids[0] === root.id ? round : null;
          const ids = active?.ids ?? [root.id];
          const item = getGlossaryEntry(lang, ids[ids.length - 1]) ?? root;
          const hidden = recall && !active?.shown;
          const other = getGlossaryEntry(otherLang, item.id);
          const next = active?.shown ? nextRelatedTerm(lang, ids) : undefined;
          const previous = ids.length > 1 ? getGlossaryEntry(lang, ids[ids.length - 2]) : undefined;
          return (
            <View>
              {previous && (
                <Pressable
                  accessibilityRole="button"
                  style={[styles.rowPressable, styles.toggle]}
                  onPress={() => setRound({ ids: ids.slice(0, -1), shown: true })}
                >
                  <Text style={styles.hint}>
                    {t('glossary.backToTerm', { term: previous.term })}
                  </Text>
                </Pressable>
              )}
              <Pressable
                accessibilityRole={hidden ? 'button' : 'link'}
                onPress={() => {
                  if (hidden) setRound({ ids, shown: true });
                  else router.push(`/learn/glossary/${item.id}`);
                }}
                style={({ pressed }) => [styles.rowPressable, pressed && styles.rowPressed]}
              >
                <SurfaceCard style={styles.row}>
                  {hidden ? (
                    <>
                      <Text style={styles.desc}>{item.short}</Text>
                      <Text style={styles.hint}>{t('glossary.reveal')}</Text>
                    </>
                  ) : (
                    <>
                      <Text style={styles.term}>{item.term}</Text>
                      {other && (recall || !!q.trim()) && (
                        <Text style={styles.desc}>{other.term}</Text>
                      )}
                      <Text style={styles.rowMeta}>
                        {item.reading ? `${item.reading} ・ ` : ''}
                        {item.category ?? ''}
                      </Text>
                      <Text style={styles.desc} numberOfLines={recall ? undefined : 2}>
                        {item.short}
                      </Text>
                      {recall && <Text style={styles.hint}>{t('glossary.definition')}</Text>}
                    </>
                  )}
                </SurfaceCard>
              </Pressable>
              {next && (
                <Pressable
                  accessibilityRole="button"
                  style={[styles.rowPressable, styles.toggle]}
                  onPress={() => setRound({ ids: [...ids, next.id], shown: false })}
                >
                  <Text style={styles.hint}>{t('glossary.nextClue')}</Text>
                </Pressable>
              )}
            </View>
          );
        }}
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
    toggle: {
      minHeight: 44,
      justifyContent: 'center',
      alignSelf: 'flex-start',
    },
    hint: {
      ...theme.font.body,
      color: theme.colors.ink,
      fontSize: 14,
      textDecorationLine: 'underline',
    },
    title: {
      fontSize: 22,
      ...theme.font.display,
      color: theme.colors.ink,
      letterSpacing: 0.4,
      lineHeight: 28,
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
      ...theme.font.display,
      color: theme.colors.ink,
    },
    rowMeta: {
      color: theme.colors.inkMuted,
      ...theme.font.body,
      fontSize: 12,
    },
    desc: {
      color: theme.colors.ink,
      ...theme.font.body,
      lineHeight: 20,
    },
  });
