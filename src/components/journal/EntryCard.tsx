import React from 'react';
import { StyleSheet, TouchableOpacity, View, useColorScheme } from 'react-native';
import { useRouter } from 'expo-router';
import { ThemedText } from '../ui/ThemedText';
import { ThemedView } from '../ui/ThemedView';
import { MediaGrid } from './MediaGrid';
import { TagChip } from './TagChip';
import { UploadStatus } from './UploadStatus';
import { JournalEntry } from '@/types/journal';
import { formatDate } from '@/utils/date';
import { spacing, layout } from '@/constants/spacing';
import { colors } from '@/constants/colors';
import { useUIStore } from '@/stores/uiStore';
import { useUploadStore } from '@/stores/uploadStore';
import { SymbolView } from 'expo-symbols';

interface EntryCardProps {
  entry: JournalEntry;
}

export function EntryCard({ entry }: EntryCardProps) {
  const router = useRouter();
  const systemScheme = useColorScheme();
  const themeMode = useUIStore((state) => state.themeMode);
  const isDark = themeMode === 'system' ? systemScheme === 'dark' : themeMode === 'dark';
  const activeColors = isDark ? colors.dark : colors.light;

  const activeUploads = useUploadStore((state) => state.activeUploads);

  // Determine overall upload status of the entry
  const getEntryUploadStatus = () => {
    const mediaList = entry.media;
    if (mediaList.length === 0) return { status: 'COMPLETED', progress: 1 };

    let pendingCount = 0;
    let uploadingCount = 0;
    let failedCount = 0;
    let totalProgress = 0;

    for (const m of mediaList) {
      if (m.uploadStatus === 'UPLOADING') {
        uploadingCount++;
        totalProgress += activeUploads[m.id] ?? 0.5;
      } else if (m.uploadStatus === 'PENDING') {
        pendingCount++;
      } else if (m.uploadStatus === 'FAILED') {
        failedCount++;
      } else if (m.uploadStatus === 'COMPLETED') {
        totalProgress += 1.0;
      }
    }

    const averageProgress = totalProgress / mediaList.length;

    if (uploadingCount > 0) return { status: 'UPLOADING', progress: averageProgress };
    if (failedCount > 0) return { status: 'FAILED', progress: averageProgress };
    if (pendingCount > 0) return { status: 'PENDING', progress: averageProgress };
    return { status: 'COMPLETED', progress: 1.0 };
  };

  const uploadState = getEntryUploadStatus();

  const handlePress = () => {
    router.push(`/entry/${entry.id}`);
  };

  return (
    <TouchableOpacity
      activeOpacity={0.9}
      onPress={handlePress}
      style={[
        styles.card,
        {
          backgroundColor: activeColors.cardBackground,
          borderColor: activeColors.border,
        },
      ]}
    >
      {/* Header Info */}
      <View style={styles.header}>
        <View style={styles.headerTextGroup}>
          <ThemedText type="caption" weight="medium" muted>
            {formatDate(entry.createdAt)}
          </ThemedText>
          
          {entry.location && (
            <View style={styles.locationContainer}>
              <SymbolView
                name="mappin.circle.fill"
                size={12}
                tintColor={activeColors.textMuted}
                fallback={<View style={styles.locationFallbackDot} />}
              />
              <ThemedText type="caption" muted style={styles.locationText}>
                {entry.location}
              </ThemedText>
            </View>
          )}
        </View>

        {/* Upload indicator */}
        <UploadStatus
          status={uploadState.status as any}
          progress={uploadState.progress}
        />
      </View>

      {/* Main Image Grid */}
      {entry.media && entry.media.length > 0 && (
        <View style={styles.mediaContainer}>
          <MediaGrid
            media={entry.media}
            onPressItem={() => handlePress()}
          />
        </View>
      )}

      {/* Content Details */}
      <View style={styles.content}>
        {entry.title ? (
          <ThemedText type="heading" weight="semiBold" style={styles.title}>
            {entry.title}
          </ThemedText>
        ) : null}

        {entry.description ? (
          <ThemedText
            type="body"
            numberOfLines={3}
            style={styles.description}
            muted={!entry.title} // If no title, description acts as body text
          >
            {entry.description}
          </ThemedText>
        ) : null}

        {/* Tags */}
        {entry.tags && entry.tags.length > 0 && (
          <View style={styles.tagList}>
            {entry.tags.map((tag) => (
              <TagChip key={tag} name={tag} />
            ))}
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: layout.borderRadiusXl,
    borderWidth: 1,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  headerTextGroup: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: spacing.md,
  },
  locationText: {
    marginLeft: spacing.xs,
  },
  locationFallbackDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#9CA3AF',
  },
  mediaContainer: {
    marginBottom: spacing.md,
  },
  content: {
    gap: spacing.sm,
  },
  title: {
    marginBottom: spacing.xs,
  },
  description: {
    lineHeight: 20,
  },
  tagList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: spacing.sm,
  },
});
