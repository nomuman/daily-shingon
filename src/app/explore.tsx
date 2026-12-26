import { useLocalSearchParams, useRouter } from 'expo-router';
import { type ComponentRef, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import AppButton from '../components/AppButton';
import { AppIcon } from '../components/AppIcon';
import BookmarkError from '../components/BookmarkError';
import Screen from '../components/Screen';
import SourceLink from '../components/SourceLink';
import { getExploreLessons, type ExploreLesson } from '../content/explore';
import { useContentLang } from '../content/useContentLang';
import { useExploreBookmark } from '../lib/exploreBookmark';
import { useResponsiveLayout } from '../ui/responsive';
import { type Theme, useTheme, useThemedStyles } from '../ui/theme';

export default function ExploreScreen() {
  const { topic } = useLocalSearchParams<{ topic?: string | string[] }>();
  const router = useRouter();
  const { t } = useTranslation('common');
  const lang = useContentLang();
  const { theme } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { contentStyle, width } = useResponsiveLayout();
  const lessons = getExploreLessons(lang);
  const lesson = typeof topic === 'string' ? lessons.find((item) => item.id === topic) : undefined;
  const hasTopic = topic !== undefined;
  const pageKey = `${lang}:${hasTopic ? (lesson?.id ?? 'missing') : 'questions'}`;
  const page = useRef<ComponentRef<typeof ScrollView>>(null);
  const goHome = () => router.dismissTo('/(tabs)');
  const showQuestions = () => router.dismissTo('/explore');

  return (
    <Screen style={styles.paper}>
      <ScrollView
        ref={page}
        key={pageKey}
        style={styles.screen}
        contentContainerStyle={[contentStyle, styles.page, width < 360 && styles.narrow]}
      >
        <View style={styles.navigation}>
          <AppButton
            label={t('explore.home')}
            variant="link"
            size="sm"
            style={styles.rowButton}
            onPress={goHome}
            leftIcon={
              <View style={styles.backArrow}>
                <AppIcon name="arrow-forward" size={18} color={theme.colors.accentDark} />
              </View>
            }
          />
          {lesson && (
            <AppButton
              label={t('explore.title')}
              variant="link"
              size="sm"
              style={styles.rowButton}
              onPress={showQuestions}
              rightIcon={<View style={styles.indexIcon} />}
            />
          )}
        </View>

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
          <LessonReading
            lesson={lesson}
            lessons={lessons}
            onHome={goHome}
            onReread={() => page.current?.scrollTo({ y: 0 })}
          />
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
  lessons,
  onHome,
  onReread,
}: {
  lesson: ExploreLesson;
  lessons: ExploreLesson[];
  onHome: () => void;
  onReread: () => void;
}) {
  const router = useRouter();
  const { t } = useTranslation('common');
  const styles = useThemedStyles(createStyles);
  const next = lessons.find((item) => item.id === lesson.nextId);

  return (
    <View style={styles.reading}>
      <Text accessibilityRole="header" accessibilityLabel={lesson.question} style={styles.title}>
        {lesson.question.replace(/、(?:なぜ)?/, '$&\n')}
      </Text>
      {lesson.paragraphs.map((paragraph, index) => (
        <Text key={index} style={styles.body}>
          {paragraph}
        </Text>
      ))}
      <LessonSources sources={lesson.sources} />

      <View style={styles.example}>
        <Text accessibilityRole="header" style={styles.exampleTitle}>
          {t('explore.adaptation')}
        </Text>
        <Text style={styles.body}>{lesson.connection}</Text>
        <Text style={[styles.body, styles.reflection]}>{lesson.reflection}</Text>
        {lesson.observationLink && (
          <SourceLink title={lesson.observationLink.title} url={lesson.observationLink.url} />
        )}
      </View>

      {next && (
        <NextQuestion suggestion={next} lessons={lessons} reading={lesson} onReread={onReread} />
      )}
      <AppButton label={t('explore.allQuestions')} variant="link" onPress={onHome} />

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
      </View>
    </View>
  );
}

function LessonSources({ sources }: { sources: ExploreLesson['sources'] }) {
  const { t } = useTranslation('common');
  const styles = useThemedStyles(createStyles);
  const [expanded, setExpanded] = useState(false);

  return (
    <View>
      <View style={styles.sourceRow}>
        <Text accessibilityRole="header" style={[styles.caption, styles.sourceLabel]}>
          {t('explore.source')}
        </Text>
        <View style={styles.sourceLinks}>
          {sources.map((source) => (
            <SourceLink
              key={`${source.url}:${source.section}`}
              title={source.title}
              url={source.url}
            />
          ))}
        </View>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('explore.sourceDetails')}
        accessibilityState={{ expanded }}
        aria-expanded={expanded}
        onPress={() => setExpanded((open) => !open)}
        style={({ pressed }) => [styles.disclosure, pressed && styles.pressed]}
      >
        <View style={[styles.triangle, expanded && styles.expanded]} />
        <Text style={styles.disclosureText}>{t('explore.sourceDetails')}</Text>
      </Pressable>
      {expanded && (
        <View style={styles.details}>
          <Text style={styles.caption}>{t('explore.sourceNote')}</Text>
          {sources.map((source) => (
            <View key={`${source.url}:${source.section}`} style={styles.source}>
              {sources.length > 1 && <Text style={styles.sectionTitle}>{source.title}</Text>}
              <Text style={styles.caption}>
                {t('explore.sourceSection', { section: source.section })}
              </Text>
              <Text style={styles.sourceSummary}>{source.supports}</Text>
              <Text style={styles.caption}>
                {t('explore.sourceAccessed', { date: source.accessed })}
              </Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

function NextQuestion({
  suggestion,
  lessons,
  reading,
  onReread,
}: {
  suggestion: ExploreLesson;
  lessons: ExploreLesson[];
  reading: ExploreLesson;
  onReread: () => void;
}) {
  const [next, setNext] = useState(suggestion);
  const [choosing, setChoosing] = useState(false);
  const router = useRouter();
  const { t } = useTranslation('common');
  const { theme } = useTheme();
  const styles = useThemedStyles(createStyles);
  const bookmark = useExploreBookmark();
  const { id, loading, saving, error, save } = bookmark;
  const current = lessons.find((item) => item.id === id);
  const marked = id === next.id;
  const label = marked
    ? t('explore.removeBookmark')
    : current
      ? t('explore.moveBookmark')
      : t('explore.addBookmark');
  const note = marked
    ? t('explore.bookmarkSaved')
    : current
      ? t('explore.bookmarkMoveNote', { question: current.shortQuestion })
      : t('explore.bookmarkNote');

  return (
    <View style={styles.next}>
      <View style={styles.navigation}>
        <Text style={styles.caption}>{t('explore.next')}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: choosing, disabled: saving }}
          disabled={saving}
          onPress={() => setChoosing(!choosing)}
          style={({ pressed }) => [styles.disclosure, pressed && styles.pressed]}
        >
          <Text style={styles.choiceLabel}>
            {choosing ? t('explore.closeChoices') : t('explore.chooseNext')}
          </Text>
          <View style={[styles.triangle, choosing && styles.expanded]} />
        </Pressable>
      </View>
      {choosing ? (
        <View>
          {lessons.map((item) => (
            <Pressable
              key={item.id}
              accessibilityRole="button"
              accessibilityState={{ selected: item.id === next.id }}
              onPress={() => {
                setNext(item);
                setChoosing(false);
              }}
              style={({ pressed }) => [styles.choice, pressed && styles.pressed]}
            >
              <Text style={[styles.choiceTitle, item.id === next.id && styles.chosen]}>
                {item.shortQuestion}
              </Text>
              {item.id === reading.id && <Text style={styles.caption}>{t('explore.here')}</Text>}
            </Pressable>
          ))}
        </View>
      ) : (
        <>
          <Text
            accessibilityRole="header"
            accessibilityLiveRegion="polite"
            style={styles.nextTitle}
          >
            {next.shortQuestion}
          </Text>
          <View style={styles.actions}>
            <AppButton
              label={next.id === reading.id ? t('explore.reread') : t('explore.readNow')}
              style={styles.readButton}
              rightIcon={<AppIcon name="arrow-forward" size={22} color={theme.colors.surface} />}
              onPress={
                next.id === reading.id
                  ? onReread
                  : () => router.replace({ pathname: '/explore', params: { topic: next.id } })
              }
            />
            {!error && (
              <AppButton
                label={label}
                variant="link"
                style={styles.rowButton}
                loading={loading || saving}
                leftIcon={
                  <AppIcon
                    name={marked ? 'bookmark' : 'bookmark-outline'}
                    size={20}
                    color={marked ? theme.colors.bookmark : theme.colors.accentDark}
                  />
                }
                onPress={() => void save(marked ? null : next.id)}
              />
            )}
          </View>
          {error ? (
            <BookmarkError bookmark={bookmark} lessons={lessons} />
          ) : (
            <Text accessibilityLiveRegion="polite" style={styles.caption}>
              {loading ? t('common.loading') : note}
            </Text>
          )}
        </>
      )}
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    paper: { backgroundColor: theme.colors.homeBackground },
    screen: { flex: 1 },
    page: {
      maxWidth: 660,
      paddingHorizontal: 27,
      paddingTop: theme.spacing.md,
      paddingBottom: theme.spacing.xl * 2,
    },
    narrow: { paddingHorizontal: theme.spacing.lg },
    navigation: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      flexWrap: 'wrap',
      columnGap: theme.spacing.md,
    },
    backArrow: { transform: [{ rotate: '180deg' }] },
    indexIcon: {
      width: 19,
      height: 9,
      borderTopWidth: 1,
      borderBottomWidth: 1,
      borderColor: theme.colors.accentDark,
    },
    header: { gap: theme.spacing.md, paddingVertical: theme.spacing.md },
    title: {
      ...theme.font.displayBold,
      fontSize: 26,
      lineHeight: 41,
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
    reading: { paddingTop: theme.spacing.md, gap: theme.spacing.sm },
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
    sourceRow: { flexDirection: 'row', flexWrap: 'wrap', columnGap: theme.spacing.sm },
    sourceLabel: { paddingTop: 5 },
    sourceLinks: { flexBasis: 200, flexGrow: 1, flexShrink: 1 },
    details: { gap: theme.spacing.sm, paddingBottom: theme.spacing.sm },
    source: { gap: theme.spacing.xs },
    sourceSummary: {
      ...theme.font.body,
      fontSize: 15,
      lineHeight: 26,
      color: theme.colors.ink,
    },
    example: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderColor: theme.colors.border,
      paddingVertical: theme.spacing.md,
      gap: 8,
    },
    exampleTitle: {
      ...theme.font.bodyBold,
      fontSize: 13,
      lineHeight: 22,
      color: theme.colors.bookmark,
    },
    reflection: { ...theme.font.bodyBold },
    disclosure: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.xs,
      minHeight: 44,
    },
    disclosureText: {
      ...theme.font.bodyBold,
      flexShrink: 1,
      fontSize: 13,
      lineHeight: 22,
      color: theme.colors.inkMuted,
    },
    triangle: {
      borderTopWidth: 5,
      borderBottomWidth: 5,
      borderLeftWidth: 8,
      borderColor: 'transparent',
      borderLeftColor: theme.colors.inkMuted,
    },
    expanded: { transform: [{ rotate: '90deg' }] },
    caption: {
      ...theme.font.body,
      fontSize: 13,
      lineHeight: 22,
      color: theme.colors.inkMuted,
    },
    next: { gap: theme.spacing.xs },
    nextTitle: {
      ...theme.font.displayBold,
      fontSize: 19,
      lineHeight: 30,
      color: theme.colors.ink,
    },
    actions: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      flexWrap: 'wrap',
      columnGap: theme.spacing.md,
      rowGap: theme.spacing.xs,
      marginVertical: theme.spacing.xs,
    },
    rowButton: { maxWidth: '100%' },
    readButton: { maxWidth: '100%', minHeight: 50, paddingHorizontal: 18, borderRadius: 40 },
    choiceLabel: {
      ...theme.font.bodyBold,
      fontSize: 13,
      lineHeight: 22,
      flexShrink: 1,
      color: theme.colors.accentDark,
    },
    choice: {
      minHeight: 52,
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderColor: theme.colors.border,
    },
    choiceTitle: {
      flex: 1,
      ...theme.font.bodyMedium,
      fontSize: 16,
      lineHeight: 26,
      color: theme.colors.ink,
    },
    chosen: { ...theme.font.bodyBold, color: theme.colors.accentDark },
    related: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderColor: theme.colors.border,
      paddingTop: theme.spacing.lg,
      gap: theme.spacing.md,
    },
  });
