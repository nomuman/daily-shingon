import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import AppButton from '../components/AppButton';
import { AppIcon } from '../components/AppIcon';
import BackButton from '../components/BackButton';
import Screen from '../components/Screen';
import SourceLink from '../components/SourceLink';
import { getExploreLessons, type ExploreLesson } from '../content/explore';
import { useContentLang } from '../content/useContentLang';
import { useResponsiveLayout } from '../ui/responsive';
import { type Theme, useTheme, useThemedStyles } from '../ui/theme';

export default function ExploreScreen() {
  const { topic } = useLocalSearchParams<{ topic?: string | string[] }>();
  const router = useRouter();
  const { t } = useTranslation('common');
  const lang = useContentLang();
  const { theme } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { contentStyle } = useResponsiveLayout();
  const lessons = getExploreLessons(lang);
  const lesson = typeof topic === 'string' ? lessons.find((item) => item.id === topic) : undefined;
  const hasTopic = topic !== undefined;
  const pageKey = `${lang}:${hasTopic ? (lesson?.id ?? 'missing') : 'questions'}`;
  const showQuestions = () => router.dismissTo('/explore');

  return (
    <Screen>
      <ScrollView
        key={pageKey}
        style={styles.screen}
        contentContainerStyle={[contentStyle, styles.page]}
      >
        {hasTopic ? (
          <BackButton label={t('explore.allQuestions')} onPress={showQuestions} />
        ) : (
          <BackButton label={t('explore.home')} onPress={() => router.dismissTo('/(tabs)')} />
        )}

        {!hasTopic ? (
          <>
            <View style={styles.header}>
              <Text accessibilityRole="header" style={styles.title}>
                {t('explore.title')}
              </Text>
              <Text style={styles.intro}>{t('explore.intro')}</Text>
            </View>

            <View style={styles.questions}>
              {lessons.map((item) => (
                <Pressable
                  key={item.id}
                  accessibilityRole="button"
                  accessibilityLabel={item.question}
                  accessibilityHint={item.lead}
                  onPress={() => router.push({ pathname: '/explore', params: { topic: item.id } })}
                  style={({ pressed }) => [styles.question, pressed && styles.pressed]}
                >
                  <View style={styles.questionCopy}>
                    <Text style={styles.questionTitle}>{item.question}</Text>
                    <Text style={styles.questionLead}>{item.lead}</Text>
                  </View>
                  <AppIcon name="arrow-forward" size={20} color={theme.colors.accentDark} />
                </Pressable>
              ))}
            </View>
          </>
        ) : lesson ? (
          <LessonReading key={pageKey} lesson={lesson} onShowQuestions={showQuestions} />
        ) : (
          <View style={styles.header}>
            <Text accessibilityRole="header" style={styles.title}>
              {t('explore.missing')}
            </Text>
            <AppButton label={t('explore.allQuestions')} onPress={showQuestions} />
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}

function LessonReading({
  lesson,
  onShowQuestions,
}: {
  lesson: ExploreLesson;
  onShowQuestions: () => void;
}) {
  const router = useRouter();
  const { t } = useTranslation('common');
  const styles = useThemedStyles(createStyles);
  const [exampleOpen, setExampleOpen] = useState(false);
  const [sourceDetailsOpen, setSourceDetailsOpen] = useState(false);

  return (
    <View style={styles.reading}>
      <View style={styles.header}>
        <Text accessibilityRole="header" style={styles.title}>
          {lesson.question}
        </Text>
        <Text style={styles.intro}>{lesson.lead}</Text>
      </View>

      <View style={styles.section}>
        <Text accessibilityRole="header" style={styles.sectionTitle}>
          {t('explore.teaching')}
        </Text>
        {lesson.paragraphs.map((paragraph, index) => (
          <Text key={index} style={styles.body}>
            {paragraph}
          </Text>
        ))}
      </View>

      <View style={styles.section}>
        <Text accessibilityRole="header" style={styles.sectionTitle}>
          {t('explore.source')}
        </Text>
        <Text style={styles.caption}>{t('explore.sourceNote')}</Text>
        {lesson.sources.map((source) => (
          <View key={`${source.url}:${source.section}`} style={styles.source}>
            <SourceLink title={source.title} url={source.url} />
            {sourceDetailsOpen && (
              <View style={styles.source}>
                <Text style={styles.caption}>
                  {t('explore.sourceSection', { section: source.section })}
                </Text>
                <Text style={styles.sourceSummary}>{source.supports}</Text>
                <Text style={styles.caption}>
                  {t('explore.sourceAccessed', { date: source.accessed })}
                </Text>
              </View>
            )}
          </View>
        ))}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('explore.sourceDetails')}
          accessibilityState={{ expanded: sourceDetailsOpen }}
          aria-expanded={sourceDetailsOpen}
          onPress={() => setSourceDetailsOpen((open) => !open)}
          style={({ pressed }) => [styles.disclosure, pressed && styles.pressed]}
        >
          <Text style={styles.disclosureText}>{t('explore.sourceDetails')}</Text>
          <Text accessible={false} aria-hidden style={styles.disclosureMark}>
            {sourceDetailsOpen ? '−' : '+'}
          </Text>
        </Pressable>
      </View>

      <View style={[styles.section, styles.connection]}>
        <Text style={styles.caption}>{t('explore.adaptation')}</Text>
        <Text accessibilityRole="header" style={styles.sectionTitle}>
          {t('explore.connection')}
        </Text>
        <Text style={styles.body}>{lesson.connection}</Text>
        {lesson.observationLink && (
          <SourceLink title={lesson.observationLink.title} url={lesson.observationLink.url} />
        )}
      </View>

      <View style={styles.example}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('explore.try')}
          accessibilityState={{ expanded: exampleOpen }}
          aria-expanded={exampleOpen}
          onPress={() => setExampleOpen((open) => !open)}
          style={({ pressed }) => [styles.disclosure, pressed && styles.pressed]}
        >
          <Text style={styles.disclosureText}>{t('explore.try')}</Text>
          <Text accessible={false} aria-hidden style={styles.disclosureMark}>
            {exampleOpen ? '−' : '+'}
          </Text>
        </Pressable>
        {exampleOpen && (
          <View style={styles.exampleBody}>
            <Text style={styles.body}>{lesson.reflection}</Text>
          </View>
        )}
      </View>

      <View style={styles.related}>
        <Text accessibilityRole="header" style={styles.sectionTitle}>
          {t('explore.related')}
        </Text>
        <AppButton
          label={lesson.related.label}
          variant="outline"
          onPress={() =>
            router.push({
              pathname: '/learn/cards/[packId]/[cardId]',
              params: { packId: lesson.related.packId, cardId: lesson.related.cardId },
            })
          }
        />
        <AppButton label={t('explore.allQuestions')} variant="link" onPress={onShowQuestions} />
      </View>
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    screen: { flex: 1 },
    page: {
      maxWidth: 660,
      paddingHorizontal: theme.spacing.lg,
      paddingTop: theme.spacing.md,
      paddingBottom: theme.spacing.xl * 2,
    },
    header: { gap: theme.spacing.md, paddingVertical: theme.spacing.md },
    title: {
      ...theme.font.displayBold,
      fontSize: 28,
      lineHeight: 42,
      color: theme.colors.ink,
    },
    intro: {
      ...theme.font.body,
      fontSize: 16,
      lineHeight: 28,
      color: theme.colors.inkMuted,
    },
    questions: { marginTop: theme.spacing.xl },
    question: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
      paddingVertical: theme.spacing.xl,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderColor: theme.colors.border,
      minHeight: 72,
    },
    questionCopy: { flex: 1, gap: theme.spacing.sm },
    questionTitle: {
      ...theme.font.displayBold,
      fontSize: 21,
      lineHeight: 33,
      color: theme.colors.ink,
    },
    questionLead: {
      ...theme.font.body,
      fontSize: 15,
      lineHeight: 25,
      color: theme.colors.inkMuted,
    },
    pressed: { opacity: 0.75 },
    reading: { gap: theme.spacing.xl },
    section: { gap: theme.spacing.md },
    sectionTitle: {
      ...theme.font.bodyBold,
      fontSize: 15,
      lineHeight: 25,
      color: theme.colors.inkMuted,
    },
    body: {
      ...theme.font.body,
      fontSize: 17,
      lineHeight: 31,
      color: theme.colors.ink,
    },
    source: { gap: theme.spacing.xs },
    sourceSummary: {
      ...theme.font.body,
      fontSize: 15,
      lineHeight: 26,
      color: theme.colors.ink,
    },
    connection: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderColor: theme.colors.border,
      paddingTop: theme.spacing.lg,
    },
    example: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderColor: theme.colors.border,
    },
    disclosure: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: theme.spacing.md,
      minHeight: 52,
      paddingVertical: theme.spacing.md,
    },
    disclosureText: {
      ...theme.font.bodyMedium,
      flex: 1,
      fontSize: 16,
      lineHeight: 27,
      color: theme.colors.accentDark,
    },
    disclosureMark: {
      ...theme.font.body,
      fontSize: 22,
      lineHeight: 30,
      color: theme.colors.accentDark,
    },
    exampleBody: { gap: theme.spacing.md, paddingBottom: theme.spacing.lg },
    caption: {
      ...theme.font.body,
      fontSize: 13,
      lineHeight: 22,
      color: theme.colors.inkMuted,
    },
    related: { gap: theme.spacing.md },
  });
