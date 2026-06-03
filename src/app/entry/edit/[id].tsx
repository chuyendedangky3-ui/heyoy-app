import React, { useState, useEffect } from 'react';
import { StyleSheet, View, ScrollView, TextInput, KeyboardAvoidingView, Platform, TouchableOpacity, useColorScheme } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { ThemedText } from '@/components/ui/ThemedText';
import { ThemedView } from '@/components/ui/ThemedView';
import { useJournalStore } from '@/stores/journalStore';
import { EntryRepository } from '@/db/repositories/entryRepository';
import { spacing, layout } from '@/constants/spacing';
import { colors } from '@/constants/colors';
import { useUIStore } from '@/stores/uiStore';
import { SymbolView } from 'expo-symbols';

export default function EditEntryScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const systemScheme = useColorScheme();
  const themeMode = useUIStore((state) => state.themeMode);
  const isDark = themeMode === 'system' ? systemScheme === 'dark' : themeMode === 'dark';
  const activeColors = isDark ? colors.dark : colors.light;

  const updateEntry = useJournalStore((state) => state.updateEntry);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Load existing data
  useEffect(() => {
    async function load() {
      const data = await EntryRepository.getById(id as string);
      if (data) {
        setTitle(data.title || '');
        setDescription(data.description || '');
        setLocation(data.location || '');
        setTagsInput(data.tags.join(' '));
        setLoading(false);
      } else {
        router.back();
      }
    }
    load();
  }, [id]);

  const handleSave = async () => {
    setSaving(true);
    try {
      // Parse tags separated by comma or space
      const tags = tagsInput
        .split(/[\s,]+/)
        .map((t) => t.replace('#', '').trim())
        .filter((t) => t.length > 0);

      await updateEntry(id as string, {
        title: title.trim() || undefined,
        description: description.trim() || undefined,
        location: location.trim() || undefined,
        tags,
      });

      router.back();
    } catch (e: any) {
      alert(`Failed to update memory: ${e.message}`);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <ThemedView style={styles.loadingContainer}>
        <ThemedText>Loading memory details...</ThemedText>
      </ThemedView>
    );
  }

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
            Edit Memory
          </ThemedText>
          <TouchableOpacity onPress={handleSave} disabled={saving} style={styles.headerBtn}>
            <ThemedText type="body" weight="bold" color={activeColors.primary}>
              Done
            </ThemedText>
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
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
  headerBtn: {
    padding: spacing.sm,
    minWidth: 44,
    alignItems: 'center',
  },
  scrollContent: {
    flexGrow: 1,
    paddingVertical: spacing.md,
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
