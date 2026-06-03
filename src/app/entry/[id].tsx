import React, { useState, useEffect } from 'react';
import { StyleSheet, View, ScrollView, Dimensions, TouchableOpacity, useColorScheme, Alert, Platform } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Image } from 'expo-image';
import { Video, ResizeMode } from 'expo-av';
import { ThemedText } from '@/components/ui/ThemedText';
import { ThemedView } from '@/components/ui/ThemedView';
import { TagChip } from '@/components/journal/TagChip';
import { useJournalStore } from '@/stores/journalStore';
import { EntryRepository } from '@/db/repositories/entryRepository';
import { formatDate, formatTime } from '@/utils/date';
import { spacing, layout } from '@/constants/spacing';
import { colors } from '@/constants/colors';
import { useUIStore } from '@/stores/uiStore';
import { useUploadStore } from '@/stores/uploadStore';
import { JournalEntry } from '@/types/journal';
import { SymbolView } from 'expo-symbols';

export default function EntryDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const systemScheme = useColorScheme();
  const themeMode = useUIStore((state) => state.themeMode);
  const isDark = themeMode === 'system' ? systemScheme === 'dark' : themeMode === 'dark';
  const activeColors = isDark ? colors.dark : colors.light;

  const { softDeleteEntry, entries } = useJournalStore();
  const activeUploads = useUploadStore((state) => state.activeUploads);
  
  const [entry, setEntry] = useState<JournalEntry | null>(null);
  const [activeMediaIndex, setActiveMediaIndex] = useState(0);

  // Load entry
  useEffect(() => {
    async function load() {
      const data = await EntryRepository.getById(id as string);
      if (data) {
        setEntry(data);
      } else {
        router.back();
      }
    }
    load();
  }, [id, entries]);

  if (!entry) {
    return (
      <ThemedView style={styles.loadingContainer}>
        <ThemedText>Loading memory...</ThemedText>
      </ThemedView>
    );
  }

  const handleDelete = () => {
    Alert.alert('Delete Memory', 'Are you sure you want to delete this memory?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await softDeleteEntry(entry.id);
          router.dismissAll();
          router.replace('/(tabs)');
        },
      },
    ]);
  };

  const handleEdit = () => {
    router.push(`/entry/edit/${entry.id}`);
  };

  // Determine overall backup text
  const getBackupDetails = () => {
    if (entry.media.length === 0) return 'No media in this note';
    
    const completed = entry.media.filter(m => m.uploadStatus === 'COMPLETED');
    const uploading = entry.media.filter(m => m.uploadStatus === 'UPLOADING');
    const pending = entry.media.filter(m => m.uploadStatus === 'PENDING');
    const failed = entry.media.filter(m => m.uploadStatus === 'FAILED');

    if (completed.length === entry.media.length) {
      return `Fully Backed Up (${completed.length}/${entry.media.length} files)`;
    }

    if (uploading.length > 0) {
      return `Backing up... (${completed.length} complete, ${uploading.length} uploading)`;
    }

    if (failed.length > 0) {
      return `Sync Incomplete (${failed.length} failed, ${completed.length} complete)`;
    }

    return `Waiting for connection (${pending.length} pending)`;
  };

  const windowWidth = Dimensions.get('window').width;
  const sliderHeight = 350;

  return (
    <ThemedView style={styles.container}>
      {/* Custom Header Actions */}
      <View style={[styles.header, { borderBottomColor: activeColors.border }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.headerBtn}>
          <SymbolView name="chevron.left" size={20} tintColor={activeColors.text} />
        </TouchableOpacity>
        <ThemedText type="heading" weight="semiBold">
          Memory Details
        </ThemedText>
        <View style={styles.headerRightActions}>
          <TouchableOpacity onPress={handleEdit} style={styles.headerBtn}>
            <SymbolView name="pencil" size={18} tintColor={activeColors.primary} />
          </TouchableOpacity>
          <TouchableOpacity onPress={handleDelete} style={styles.headerBtn}>
            <SymbolView name="trash" size={18} tintColor={activeColors.error} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Media Slider (Horizontal ScrollView) */}
        {entry.media && entry.media.length > 0 && (
          <View style={styles.sliderContainer}>
            <ScrollView
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              onScroll={(e) => {
                const offsetX = e.nativeEvent.contentOffset.x;
                const index = Math.round(offsetX / windowWidth);
                setActiveMediaIndex(index);
              }}
              scrollEventThrottle={16}
              style={{ width: windowWidth, height: sliderHeight }}
            >
              {entry.media.map((item) => {
                const isVideo = item.type === 'video';
                return (
                  <View key={item.id} style={{ width: windowWidth, height: sliderHeight, backgroundColor: '#000' }}>
                    {isVideo ? (
                      <Video
                        source={{ uri: item.localPath }}
                        rate={1.0}
                        volume={1.0}
                        isMuted={false}
                        resizeMode={ResizeMode.CONTAIN}
                        shouldPlay={false}
                        useNativeControls
                        style={styles.mediaFrame}
                      />
                    ) : (
                      <Image
                        source={{ uri: item.localPath }}
                        style={styles.mediaFrame}
                        contentFit="contain"
                      />
                    )}
                  </View>
                );
              })}
            </ScrollView>

            {/* Indicator dots for multiple images */}
            {entry.media.length > 1 && (
              <View style={styles.indicatorContainer}>
                {entry.media.map((_, i) => (
                  <View
                    key={i}
                    style={[
                      styles.indicatorDot,
                      {
                        backgroundColor: i === activeMediaIndex ? activeColors.primary : '#FFFFFF80',
                      },
                    ]}
                  />
                ))}
              </View>
            )}
          </View>
        )}

        {/* Text Contents */}
        <View style={styles.detailContainer}>
          {/* Metadata Card */}
          <View style={styles.metadataCard}>
            <View style={styles.metadataRow}>
              <SymbolView name="calendar" size={14} tintColor={activeColors.textMuted} />
              <ThemedText type="caption" muted style={styles.metadataText}>
                {formatDate(entry.createdAt)} at {formatTime(entry.createdAt)}
              </ThemedText>
            </View>

            {entry.location && (
              <View style={styles.metadataRow}>
                <SymbolView name="mappin.circle" size={14} tintColor={activeColors.textMuted} />
                <ThemedText type="caption" muted style={styles.metadataText}>
                  {entry.location}
                </ThemedText>
              </View>
            )}

            {/* Sync status metrics */}
            <View style={styles.metadataRow}>
              <SymbolView name="cloud.fill" size={14} tintColor={activeColors.textMuted} />
              <ThemedText type="caption" muted style={styles.metadataText}>
                {getBackupDetails()}
              </ThemedText>
            </View>
          </View>

          {/* Main notes content */}
          <View style={styles.notesBox}>
            {entry.title ? (
              <ThemedText type="display" weight="bold" style={styles.title}>
                {entry.title}
              </ThemedText>
            ) : null}

            {entry.description ? (
              <ThemedText type="body" style={styles.description}>
                {entry.description}
              </ThemedText>
            ) : (
              <ThemedText type="body" muted style={styles.noDescription}>
                No written notes in this journal entry.
              </ThemedText>
            )}
          </View>

          {/* Tags */}
          {entry.tags && entry.tags.length > 0 && (
            <View style={styles.tagSection}>
              <ThemedText type="caption" weight="medium" muted style={{ marginBottom: spacing.sm }}>
                TAGS
              </ThemedText>
              <View style={styles.tagList}>
                {entry.tags.map((tag) => (
                  <TagChip key={tag} name={tag} />
                ))}
              </View>
            </View>
          )}
        </View>
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    height: 56,
    borderBottomWidth: 1,
    paddingTop: Platform.OS === 'ios' ? 12 : 0,
  },
  headerRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  headerBtn: {
    padding: spacing.sm,
    minWidth: 40,
    alignItems: 'center',
  },
  scrollContent: {
    flexGrow: 1,
  },
  sliderContainer: {
    position: 'relative',
  },
  mediaFrame: {
    width: '100%',
    height: '100%',
  },
  indicatorContainer: {
    position: 'absolute',
    bottom: spacing.md,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
  indicatorDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  detailContainer: {
    padding: spacing.lg,
    gap: spacing.xl,
  },
  metadataCard: {
    gap: spacing.sm,
  },
  metadataRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metadataText: {
    marginLeft: spacing.sm,
  },
  notesBox: {
    gap: spacing.sm,
  },
  title: {
    fontSize: 26,
    lineHeight: 32,
  },
  description: {
    lineHeight: 24,
  },
  noDescription: {
    fontStyle: 'italic',
  },
  tagSection: {
    marginTop: spacing.sm,
  },
  tagList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
});
