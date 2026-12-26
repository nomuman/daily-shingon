import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import type { ExploreLesson } from '../content/explore';
import type { useExploreBookmark } from '../lib/exploreBookmark';
import { useTheme } from '../ui/theme';
import AppButton from './AppButton';

export default function BookmarkError({
  bookmark,
  lessons,
}: {
  bookmark: ReturnType<typeof useExploreBookmark>;
  lessons: ExploreLesson[];
}) {
  const { t } = useTranslation('common');
  const { theme } = useTheme();
  const target = lessons.find((lesson) => lesson.id === bookmark.attempted);
  if (!bookmark.error) return null;
  return (
    <View>
      <Text
        accessibilityRole="alert"
        style={[theme.font.body, { color: theme.colors.danger, textAlign: 'center' }]}
      >
        {bookmark.error === 'read'
          ? t('explore.bookmarkReadError')
          : target
            ? t('explore.bookmarkWriteError', { question: target.shortQuestion })
            : t('explore.bookmarkRemoveError')}
      </Text>
      <View style={{ flexDirection: 'row', justifyContent: 'space-evenly', flexWrap: 'wrap' }}>
        <AppButton label={t('common.retry')} variant="link" onPress={bookmark.retry} />
        {bookmark.error === 'write' && (
          <AppButton
            label={t('explore.dismissError')}
            variant="link"
            onPress={bookmark.dismissError}
          />
        )}
      </View>
    </View>
  );
}
