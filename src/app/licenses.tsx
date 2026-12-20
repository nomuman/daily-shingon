import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { useTranslation } from 'react-i18next';
import BackButton from '../components/BackButton';
import Screen from '../components/Screen';
import SurfaceCard from '../components/SurfaceCard';
import { FONT_LICENSE, OSS_LICENSES } from '../content/oss-licenses';
import { useResponsiveLayout } from '../ui/responsive';
import { useThemedStyles, type Theme } from '../ui/theme';

export default function LicensesScreen() {
  const { t } = useTranslation('common');
  const styles = useThemedStyles(createStyles);
  const responsive = useResponsiveLayout();
  const [fontsOpen, setFontsOpen] = useState(false);

  return (
    <Screen edges={['top', 'bottom']}>
      <FlatList
        data={OSS_LICENSES}
        keyExtractor={(entry) => entry.name + '@' + entry.version}
        style={styles.screen}
        contentContainerStyle={[styles.content, responsive.contentStyle]}
        ListHeaderComponent={
          <View style={styles.headerCard}>
            <BackButton />
            <SurfaceCard style={styles.headerCard}>
              <Text style={styles.headerTitle}>{t('licenses.title')}</Text>
              <Text style={styles.headerBody}>{t('licenses.subtitle')}</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: fontsOpen }}
                onPress={() => setFontsOpen((value) => !value)}
              >
                <Text style={styles.licenseName}>
                  {t('licenses.fonts')} {fontsOpen ? '−' : '+'}
                </Text>
              </Pressable>
              {fontsOpen && (
                <Text selectable style={styles.headerBody}>
                  {FONT_LICENSE}
                </Text>
              )}
            </SurfaceCard>
          </View>
        }
        ListEmptyComponent={<Text style={styles.emptyText}>{t('licenses.empty')}</Text>}
        renderItem={({ item }) => (
          <View style={styles.licenseRow}>
            <View style={styles.licenseText}>
              <Text style={styles.licenseName}>{item.name}</Text>
              <Text style={styles.licenseMeta}>{t('licenses.version', { v: item.version })}</Text>
            </View>
            <View style={styles.licenseBadge}>
              <Text style={styles.licenseBadgeText}>{item.license}</Text>
            </View>
          </View>
        )}
      />
    </Screen>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: 'transparent',
    },
    content: {
      padding: theme.spacing.lg,
      paddingBottom: 74,
      gap: theme.spacing.xs,
    },
    headerCard: {
      borderRadius: theme.radius.xl,
      gap: theme.spacing.sm,
    },
    headerTitle: {
      fontSize: 18,
      fontFamily: theme.font.display,
      color: theme.colors.ink,
      lineHeight: 26,
      letterSpacing: 0.3,
    },
    headerBody: {
      color: theme.colors.inkMuted,
      lineHeight: 22,
      fontFamily: theme.font.body,
    },

    licenseRow: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: theme.colors.border,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.sm,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: theme.spacing.sm,
    },

    licenseText: {
      flex: 1,
      gap: 2,
    },
    licenseName: {
      color: theme.colors.ink,
      fontFamily: theme.font.body,
      fontSize: 15,
    },
    licenseMeta: {
      color: theme.colors.inkMuted,
      fontFamily: theme.font.body,
      fontSize: 12,
    },
    licenseBadge: {
      maxWidth: '42%',
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 999,
      backgroundColor: theme.colors.accentSoft,
    },
    licenseBadgeText: {
      color: theme.colors.accentDark,
      fontFamily: theme.font.bodyBold,
      fontSize: 12,
    },
    emptyText: {
      padding: theme.spacing.md,
      color: theme.colors.inkMuted,
      fontFamily: theme.font.body,
    },
  });
