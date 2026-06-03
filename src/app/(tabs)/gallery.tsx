import React from 'react';
import { StyleSheet, View, ScrollView, Dimensions, TouchableOpacity, useColorScheme, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { ThemedText } from '@/components/ui/ThemedText';
import { ThemedView } from '@/components/ui/ThemedView';
import { useJournalStore } from '@/stores/journalStore';
import { getMonthYearGroup } from '@/utils/date';
import { spacing, layout } from '@/constants/spacing';
import { colors } from '@/constants/colors';
import { useUIStore } from '@/stores/uiStore';
import { MediaFile } from '@/types/media';
import { SymbolView } from 'expo-symbols';

interface MediaWithDate extends MediaFile {
  entryDateString: string;
}

export default function GalleryScreen() {
  const router = useRouter();
  const systemScheme = useColorScheme();
  const themeMode = useUIStore((state) => state.themeMode);
  const isDark = themeMode === 'system' ? systemScheme === 'dark' : themeMode === 'dark';
  const activeColors = isDark ? colors.dark : colors.light;

  const { entries, isLoading } = useJournalStore();

  // 1. Extract and flatten all media from entries, adding entry date context
  const allMedia: MediaWithDate[] = entries.flatMap((entry) =>
    entry.media.map((m) => ({
      ...m,
      entryDateString: entry.createdAt,
    }))
  );

  // 2. Group media by Month/Year (e.g. "June 2026")
  const groups: { [key: string]: MediaWithDate[] } = {};
  for (const mediaItem of allMedia) {
    const key = getMonthYearGroup(mediaItem.entryDateString);
    if (!groups[key]) {
      groups[key] = [];
    }
    groups[key].push(mediaItem);
  }

  const groupKeys = Object.keys(groups).sort((a, b) => {
    // Sort keys chronologically descending (latest first)
    return new Date(b).getTime() - new Date(a).getTime();
  });

  const handleMediaPress = (entryId: string) => {
    router.push(`/entry/${entryId}`);
  };

  const windowWidth = Dimensions.get('window').width;
  // Calculate column widths (3 columns)
  const columnsCount = 3;
  const gridGap = 4;
  const totalPadding = spacing.lg * 2;
  const availableWidth = windowWidth - totalPadding - (gridGap * (columnsCount - 1));
  const imageSize = availableWidth / columnsCount;

  return (
    <ThemedView style={styles.container}>
      {isLoading && entries.length === 0 ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={activeColors.primary} />
        </View>
      ) : allMedia.length === 0 ? (
        <View style={styles.centerContainer}>
          <SymbolView
            name="photo.fill.on.rectangle.fill"
            size={60}
            tintColor={activeColors.textMuted}
            style={{ marginBottom: spacing.md }}
          />
          <ThemedText type="heading" weight="semiBold" style={{ marginBottom: spacing.xs }}>
            Empty Vault
          </ThemedText>
          <ThemedText type="body" muted style={styles.emptyText}>
            Photos and videos from your notes will show up here.
          </ThemedText>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {groupKeys.map((monthKey) => {
            const items = groups[monthKey];
            const photosCount = items.filter((i) => i.type === 'photo').length;
            const videosCount = items.filter((i) => i.type === 'video').length;

            return (
              <View key={monthKey} style={styles.section}>
                {/* Section Header */}
                <View style={styles.sectionHeader}>
                  <ThemedText type="heading" weight="bold">
                    {monthKey}
                  </ThemedText>
                  <ThemedText type="caption" muted>
                    {photosCount} photos{videosCount > 0 ? `, ${videosCount} videos` : ''}
                  </ThemedText>
                </View>

                {/* Grid */}
                <View style={styles.grid}>
                  {items.map((item) => {
                    const isVideo = item.type === 'video';
                    return (
                      <TouchableOpacity
                        key={item.id}
                        activeOpacity={0.9}
                        onPress={() => handleMediaPress(item.entryId)}
                        style={[
                          styles.gridItem,
                          {
                            width: imageSize,
                            height: imageSize,
                            marginRight: gridGap,
                            marginBottom: gridGap,
                          },
                        ]}
                      >
                        <Image
                          source={{ uri: item.localPath }}
                          style={styles.image}
                          contentFit="cover"
                        />
                        {isVideo && (
                          <View style={styles.videoIndicator}>
                            <SymbolView name="video.fill" size={14} tintColor="#FFFFFF" />
                          </View>
                        )}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            );
          })}
        </ScrollView>
      )}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.lg,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xxl,
  },
  emptyText: {
    textAlign: 'center',
  },
  section: {
    marginBottom: spacing.xl,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: spacing.md,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  gridItem: {
    position: 'relative',
    borderRadius: layout.borderRadiusSm,
    overflow: 'hidden',
    backgroundColor: '#00000010',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  videoIndicator: {
    position: 'absolute',
    bottom: spacing.xs,
    right: spacing.xs,
    backgroundColor: '#00000060',
    paddingHorizontal: 4,
    paddingVertical: 2,
    borderRadius: 4,
  },
});
