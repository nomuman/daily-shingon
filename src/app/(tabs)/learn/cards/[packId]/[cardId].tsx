import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';

import { useTranslation } from 'react-i18next';
import BackButton from '../../../../../components/BackButton';
import SourceLink from '../../../../../components/SourceLink';
import Screen from '../../../../../components/Screen';
import SurfaceCard from '../../../../../components/SurfaceCard';
import { getCardById, getCardPacks, getPackById } from '../../../../../content/cards';
import { useContentLang } from '../../../../../content/useContentLang';
import { useResponsiveLayout } from '../../../../../ui/responsive';
import { useThemedStyles, type Theme } from '../../../../../ui/theme';

export function generateStaticParams(): { packId: string; cardId: string }[] {
  return getCardPacks().flatMap(({ packId }) =>
    (getPackById(packId)?.cards ?? []).map(({ id }) => ({ packId, cardId: id })),
  );
}

export default function CardDetailScreen() {
  const { t } = useTranslation('common');
  const styles = useThemedStyles(createStyles);
  const responsive = useResponsiveLayout();
  const lang = useContentLang();
  const { packId, cardId } = useLocalSearchParams<{
    packId?: string | string[];
    cardId?: string | string[];
  }>();
  const resolvedPackId = Array.isArray(packId) ? packId[0] : packId;
  const resolvedCardId = Array.isArray(cardId) ? cardId[0] : cardId;

  const { pack, card } =
    resolvedPackId && resolvedCardId
      ? getCardById(lang, resolvedPackId, resolvedCardId)
      : { pack: undefined, card: undefined };

  if (!pack || !card) {
    return (
      <Screen edges={['top']}>
        <View style={styles.emptyWrap}>
          <BackButton style={styles.backButton} />
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>
              {t('learnCards.cardNotFound', {
                packId: resolvedPackId ?? t('common.unknown'),
                cardId: resolvedCardId ?? t('common.unknown'),
              })}
            </Text>
          </View>
        </View>
      </Screen>
    );
  }

  return (
    <Screen edges={['top']}>
      <ScrollView
        style={styles.screen}
        contentContainerStyle={[styles.content, responsive.contentStyle]}
      >
        <BackButton />
        <View style={styles.header}>
          <Text accessibilityRole="header" style={styles.title}>
            {card.title}
          </Text>
          <Text style={styles.meta}>
            {pack.meta.title} ・{' '}
            {t(card.type === 'learn' ? 'learnCards.typeLearn' : 'learnCards.typePractice')} ・{' '}
            {levelLabel(t, card.level)}
          </Text>
        </View>

        <SurfaceCard style={styles.card}>
          <Text style={styles.sectionTitle}>{t('learnCards.summary')}</Text>
          <Text style={styles.bodyText}>{card.summary}</Text>
        </SurfaceCard>

        <SurfaceCard style={styles.card}>
          <Text style={styles.sectionTitle}>{t('learnCards.body')}</Text>
          <Text style={styles.bodyText}>{card.body_md}</Text>
        </SurfaceCard>

        {!!card.tags?.length && (
          <SurfaceCard style={styles.card}>
            <Text style={styles.sectionTitle}>{t('learnCards.tags')}</Text>
            <Text style={styles.bodyText}>{card.tags.join(' / ')}</Text>
          </SurfaceCard>
        )}

        {!!card.micro_practice && (
          <SurfaceCard style={styles.card}>
            <Text style={styles.sectionTitle}>{t('learnCards.microPractice')}</Text>
            {!!card.micro_practice.morning && (
              <Text style={styles.bodyText}>
                {t('common.morning')}: {card.micro_practice.morning}
              </Text>
            )}
            {!!card.micro_practice.day && (
              <Text style={styles.bodyText}>
                {t('common.daytime')}: {card.micro_practice.day}
              </Text>
            )}
            {!!card.micro_practice.night && (
              <Text style={styles.bodyText}>
                {t('common.night')}: {card.micro_practice.night}
              </Text>
            )}
          </SurfaceCard>
        )}

        {!!card.reflection_questions?.length && (
          <SurfaceCard style={styles.card}>
            <Text style={styles.sectionTitle}>{t('learnCards.questions')}</Text>
            {card.reflection_questions.map((q, idx) => (
              <Text key={idx} style={styles.bodyText}>
                ・{q}
              </Text>
            ))}
          </SurfaceCard>
        )}

        <SurfaceCard style={styles.card}>
          <Text style={styles.sectionTitle}>{t('learnCards.sources')}</Text>
          {card.sources.map((key) => {
            const ref = pack.bibliography?.[key];
            return ref ? <SourceLink key={key} url={ref.url} title={ref.title} /> : null;
          })}
        </SurfaceCard>
      </ScrollView>
    </Screen>
  );
}

function levelLabel(t: (key: string) => string, level: 'beginner' | 'intermediate' | 'advanced') {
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
    backButton: {
      paddingHorizontal: theme.spacing.lg,
      paddingTop: theme.spacing.sm,
    },
    emptyWrap: {
      flex: 1,
    },
    screen: {
      flex: 1,
      backgroundColor: 'transparent',
    },
    content: {
      padding: theme.spacing.lg,
      paddingBottom: 40,
      gap: theme.spacing.md,
    },
    header: {
      gap: 6,
    },
    title: {
      fontSize: 22,
      ...theme.font.display,
      color: theme.colors.ink,
      letterSpacing: 0.4,
      lineHeight: 30,
    },
    meta: {
      color: theme.colors.inkMuted,
      ...theme.font.body,
    },
    card: {
      borderRadius: theme.radius.lg,
      gap: theme.spacing.sm,
    },
    sectionTitle: {
      fontSize: 16,
      color: theme.colors.ink,
      ...theme.font.bodyBold,
    },
    bodyText: {
      lineHeight: 22,
      color: theme.colors.ink,
      ...theme.font.body,
    },

    emptyState: {
      padding: theme.spacing.lg,
    },
    emptyText: {
      color: theme.colors.inkMuted,
      ...theme.font.body,
    },
  });
