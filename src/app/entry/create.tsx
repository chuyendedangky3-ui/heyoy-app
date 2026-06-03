import React, { useState, useEffect } from 'react';
import { StyleSheet, View, ScrollView, TextInput, KeyboardAvoidingView, Platform, TouchableOpacity, useColorScheme, FlatList } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Image } from 'expo-image';
import { ThemedText } from '@/components/ui/ThemedText';
import { ThemedView } from '@/components/ui/ThemedView';
import { Button } from '@/components/ui/Button';
import { useJournalStore } from '@/stores/journalStore';
import { spacing, layout } from '@/constants/spacing';
import { colors } from '@/constants/colors';
import { useUIStore } from '@/stores/uiStore';
import { SymbolView } from 'expo-symbols';

interface SelectedMedia {
  uri: string;
  type: 'photo' | 'video';
}

export default function CreateEntryScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const systemScheme = useColorScheme();
  const themeMode = useUIStore((state) => state.themeMode);
  const isDark = themeMode === 'system' ? systemScheme === 'dark' : themeMode === 'dark';
  const activeColors = isDark ? colors.dark : colors.light;

  const createEntry = useJournalStore((state) => state.createEntry);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [selectedMedia, setSelectedMedia] = useState<SelectedMedia[]>([]);
  const [saving, setSaving] = useState(false);

  // Parse incoming media assets
  useEffect(() => {
    let mediaList: SelectedMedia[] = [];

    if (params.mediaUri && params.mediaType) {
      mediaList.push({
        uri: params.mediaUri as string,
        type: params.mediaType as 'photo' | 'video',
      });
    } else if (params.assets) {
      try {
        const parsed = JSON.parse(params.assets as string);
        if (Array.isArray(parsed)) {
          mediaList = parsed;
        }
      } catch (err) {
        console.error('Failed to parse assets param:', err);
      }
    }

    setSelectedMedia(mediaList);
  }, [params]);

  const handleSave = async () => {
    setSaving(true);
    try {
      // Parse tags separated by comma or space
      const tags = tagsInput
        .split(/[\s,]+/)
        .map((t) => t.replace('#', '').trim())
        .filter((t) => t.length > 0);

      await createEntry({
        title: title.trim() || undefined,
        description: description.trim() || undefined,
        location: location.trim() || undefined,
        tags,
        media: selectedMedia,
      });

      router.dismissAll();
      router.replace('/(tabs)');
    } catch (e: any) {
      alert(`Failed to save entry: ${e.message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveMedia = (index: number) => {
    setSelectedMedia((prev) => prev.filter((_, i) => i !== index));
  };

  return (
    <ThemedView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        {/* Header Actions */}
        <View style={[styles.header, { borderBottomColor: activeColors.border }]}>
          <TouchableOpacity onPress={() => router.back()} style={styles.headerBtn}>
            <SymbolView name="chevron.left" size={20} tintColor={activeColors.text} />
          </TouchableOpacity>
          <ThemedText type="heading" weight="semiBold">
            New Memory
          </ThemedText>
          <TouchableOpacity onPress={handleSave} disabled={saving} style={styles.headerBtn}>
            <ThemedText type="body" weight="bold" color={activeColors.primary}>
              Save
            </ThemedText>
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          
          {/* Media horizontal preview list */}
          {selectedMedia.length > 0 && (
            <View style={styles.mediaContainer}>
              <FlatList
                horizontal
                data={selectedMedia}
                keyExtractor={(_, index) => index.toString()}
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.mediaList}
                renderItem={({ item, index }) => (
                  <View style={styles.mediaItem}>
                    <Image source={{ uri: item.uri }} style={styles.mediaThumbnail} />
                    {item.type === 'video' && (
                      <View style={styles.videoIndicator}>
                        <SymbolView name="video.fill" size={12} tintColor="#FFFFFF" />
                      </View>
                    )}
                    <TouchableOpacity
                      onPress={() => handleRemoveMedia(index)}
                      style={[styles.removeMediaBtn, { backgroundColor: activeColors.error }]}
                    >
                      <SymbolView name="xmark" size={10} tintColor="#FFFFFF" />
                    </TouchableOpacity>
                  </View>
                )}
              />
            </View>
          )}

          {/* Form Content */}
          <View style={styles.form}>
            {/* Title */}
            <TextInput
              style={[styles.titleInput, { color: activeColors.text }]}
              placeholder="Title (Optional)"
              placeholderTextColor={activeColors.textMuted}
              value={title}
              onChangeText={setTitle}
              maxLength={100}
            />

            {/* Location */}
            <View style={[styles.inputRow, { borderColor: activeColors.border }]}>
              <SymbolView name="mappin.circle" size={18} tintColor={activeColors.textMuted} />
              <TextInput
                style={[styles.rowInput, { color: activeColors.text }]}
                placeholder="Add location (Optional)"
                placeholderTextColor={activeColors.textMuted}
                value={location}
                onChangeText={setLocation}
                maxLength={80}
              />
            </View>

            {/* Tags */}
            <View style={[styles.inputRow, { borderColor: activeColors.border }]}>
              <SymbolView name="tag" size={18} tintColor={activeColors.textMuted} />
              <TextInput
                style={[styles.rowInput, { color: activeColors.text }]}
                placeholder="Tags (separated by space, e.g. travel beach)"
                placeholderTextColor={activeColors.textMuted}
                value={tagsInput}
                onChangeText={setTagsInput}
                autoCapitalize="none"
              />
            </View>

            {/* Description */}
            <TextInput
              style={[
                styles.descriptionInput,
                { color: activeColors.text, borderColor: activeColors.border },
              ]}
              placeholder="Write down your memory..."
              placeholderTextColor={activeColors.textMuted}
              value={description}
              onChangeText={setDescription}
              multiline
              textAlignVertical="top"
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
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
  headerBtn: {
    padding: spacing.sm,
    minWidth: 44,
    alignItems: 'center',
  },
  scrollContent: {
    flexGrow: 1,
    paddingVertical: spacing.md,
  },
  mediaContainer: {
    height: 120,
    marginBottom: spacing.lg,
  },
  mediaList: {
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  mediaItem: {
    position: 'relative',
    width: 100,
    height: 100,
    borderRadius: layout.borderRadiusMd,
    overflow: 'hidden',
    backgroundColor: '#00000010',
  },
  mediaThumbnail: {
    width: '100%',
    height: '100%',
  },
  videoIndicator: {
    position: 'absolute',
    bottom: spacing.xs,
    right: spacing.xs,
    backgroundColor: '#00000060',
    padding: 3,
    borderRadius: 4,
  },
  removeMediaBtn: {
    position: 'absolute',
    top: spacing.xs,
    right: spacing.xs,
    width: 18,
    height: 18,
    borderRadius: 9,
    justifyContent: 'center',
    alignItems: 'center',
  },
  form: {
    paddingHorizontal: spacing.lg,
    gap: spacing.lg,
  },
  titleInput: {
    fontSize: 22,
    fontWeight: '700',
    height: 48,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    height: 44,
    gap: spacing.sm,
  },
  rowInput: {
    flex: 1,
    fontSize: 15,
  },
  descriptionInput: {
    fontSize: 16,
    height: 200,
    borderRadius: layout.borderRadiusLg,
    borderWidth: 1,
    padding: spacing.md,
    lineHeight: 22,
    marginTop: spacing.sm,
  },
});
