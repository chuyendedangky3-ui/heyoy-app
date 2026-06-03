import React, { useEffect } from 'react';
import { StyleSheet, View, FlatList, useColorScheme, ActivityIndicator, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { ThemedText } from '@/components/ui/ThemedText';
import { ThemedView } from '@/components/ui/ThemedView';
import { EntryCard } from '@/components/journal/EntryCard';
import { FloatingButton } from '@/components/fab/FloatingButton';
import { useJournalStore } from '@/stores/journalStore';
import { colors } from '@/constants/colors';
import { spacing } from '@/constants/spacing';
import { useUIStore } from '@/stores/uiStore';
import { SymbolView } from 'expo-symbols';

export default function TimelineScreen() {
  const router = useRouter();
  const systemScheme = useColorScheme();
  const themeMode = useUIStore((state) => state.themeMode);
  const isDark = themeMode === 'system' ? systemScheme === 'dark' : themeMode === 'dark';
  const activeColors = isDark ? colors.dark : colors.light;

  const { entries, isLoading, loadEntries } = useJournalStore();

  useEffect(() => {
    loadEntries();
  }, []);

  // Request permissions helper
  const checkPermissions = async (isCamera = false) => {
    if (isCamera) {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        alert('Camera permission is required to take photos/videos.');
        return false;
      }
    } else {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        alert('Gallery permission is required to select photos/videos.');
        return false;
      }
    }
    return true;
  };

  const handleTakePhoto = async () => {
    const hasPermission = await checkPermissions(true);
    if (!hasPermission) return;

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      quality: 0.9,
    });

    if (!result.canceled && result.assets && result.assets.length > 0) {
      const asset = result.assets[0];
      router.push({
        pathname: '/entry/create',
        params: { mediaUri: asset.uri, mediaType: 'photo' },
      });
    }
  };

  const handleRecordVideo = async () => {
    const hasPermission = await checkPermissions(true);
    if (!hasPermission) return;

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['videos'],
      quality: 0.8,
    });

    if (!result.canceled && result.assets && result.assets.length > 0) {
      const asset = result.assets[0];
      router.push({
        pathname: '/entry/create',
        params: { mediaUri: asset.uri, mediaType: 'video' },
      });
    }
  };

  const handleChooseGallery = async () => {
    const hasPermission = await checkPermissions(false);
    if (!hasPermission) return;

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images', 'videos'],
      allowsMultipleSelection: true,
      quality: 0.9,
    });

    if (!result.canceled && result.assets && result.assets.length > 0) {
      // Pass the selected assets via params or global state. 
      // Since router parameters are serialized, we can pass it as a JSON string
      const serializedAssets = JSON.stringify(
        result.assets.map((a) => ({ uri: a.uri, type: a.type === 'video' ? 'video' : 'photo' }))
      );
      router.push({
        pathname: '/entry/create',
        params: { assets: serializedAssets },
      });
    }
  };

  const handleWriteNote = () => {
    router.push('/entry/create');
  };

  return (
    <ThemedView style={styles.container}>
      {/* Search Header Bar */}
      <Pressable
        onPress={() => router.push('/search')}
        style={({ pressed }) => [
          styles.searchBar,
          {
            backgroundColor: isDark ? activeColors.surface : '#E5E7EB',
            borderColor: activeColors.border,
            opacity: pressed ? 0.9 : 1.0,
          },
        ]}
      >
        <SymbolView name="magnifyingglass" size={18} tintColor={activeColors.textMuted} />
        <ThemedText type="body" muted style={styles.searchBarText}>
          Search memories, tags, description...
        </ThemedText>
      </Pressable>

      {/* Timeline entries list */}
      {isLoading && entries.length === 0 ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={activeColors.primary} />
        </View>
      ) : entries.length === 0 ? (
        <View style={styles.centerContainer}>
          <SymbolView
            name="photo.on.rectangle.angled"
            size={60}
            tintColor={activeColors.textMuted}
            style={{ marginBottom: spacing.md }}
          />
          <ThemedText type="heading" weight="semiBold" style={{ marginBottom: spacing.xs }}>
            No memories yet
          </ThemedText>
          <ThemedText type="body" muted style={styles.emptyText}>
            Capture your first moment using the button below.
          </ThemedText>
        </View>
      ) : (
        <FlatList
          data={entries}
          renderItem={({ item }) => <EntryCard entry={item} />}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          onRefresh={loadEntries}
          refreshing={isLoading}
        />
      )}

      {/* Expandable FAB Actions */}
      <FloatingButton
        onTakePhoto={handleTakePhoto}
        onRecordVideo={handleRecordVideo}
        onChooseGallery={handleChooseGallery}
        onWriteNote={handleWriteNote}
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
    paddingHorizontal: spacing.md,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
  },
  searchBarText: {
    marginLeft: spacing.sm,
    fontSize: 14,
  },
  listContent: {
    padding: spacing.lg,
    paddingBottom: 100, // Make room for FAB
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xxl,
  },
  emptyText: {
    textAlign: 'center',
    lineHeight: 22,
  },
});
