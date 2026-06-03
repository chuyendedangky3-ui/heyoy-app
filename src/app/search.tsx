import React, { useEffect, useRef } from 'react';
import { StyleSheet, View, TextInput, FlatList, TouchableOpacity, useColorScheme, ActivityIndicator, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { ThemedText } from '@/components/ui/ThemedText';
import { ThemedView } from '@/components/ui/ThemedView';
import { EntryCard } from '@/components/journal/EntryCard';
import { useJournalStore } from '@/stores/journalStore';
import { spacing, layout } from '@/constants/spacing';
import { colors } from '@/constants/colors';
import { useUIStore } from '@/stores/uiStore';
import { SymbolView } from 'expo-symbols';

export default function SearchScreen() {
  const router = useRouter();
  const systemScheme = useColorScheme();
  const themeMode = useUIStore((state) => state.themeMode);
  const isDark = themeMode === 'system' ? systemScheme === 'dark' : themeMode === 'dark';
  const activeColors = isDark ? colors.dark : colors.light;

  const { searchQuery, searchResults, isLoading, setSearchQuery, performSearch, clearSearch } = useJournalStore();
  const inputRef = useRef<TextInput>(null);

  // Focus input on mount
  useEffect(() => {
    setTimeout(() => {
      inputRef.current?.focus();
    }, 100);
  }, []);

  // Run search when query changes (with debouncing, or simple trigger on submit. Let's do simple on submit or on change debouncing)
  useEffect(() => {
    const delayDebounce = setTimeout(() => {
      if (searchQuery.trim()) {
        performSearch();
      }
    }, 300); // 300ms debounce

    return () => clearTimeout(delayDebounce);
  }, [searchQuery]);

  const handleClear = () => {
    clearSearch();
    inputRef.current?.focus();
  };

  return (
    <ThemedView style={styles.container}>
      {/* Search Header Input bar */}
      <View style={[styles.header, { borderBottomColor: activeColors.border }]}>
        <TouchableOpacity onPress={() => { clearSearch(); router.back(); }} style={styles.backBtn}>
          <SymbolView name="chevron.left" size={20} tintColor={activeColors.text} />
        </TouchableOpacity>
        
        <View style={[styles.inputWrapper, { backgroundColor: isDark ? activeColors.surface : '#E5E7EB', borderColor: activeColors.border }]}>
          <SymbolView name="magnifyingglass" size={16} tintColor={activeColors.textMuted} />
          <TextInput
            ref={inputRef}
            style={[styles.input, { color: activeColors.text }]}
            placeholder="Search title, details, tags..."
            placeholderTextColor={activeColors.textMuted}
            value={searchQuery}
            onChangeText={setSearchQuery}
            returnKeyType="search"
            onSubmitEditing={performSearch}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={handleClear} style={styles.clearBtn}>
              <SymbolView name="xmark.circle.fill" size={16} tintColor={activeColors.textMuted} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Results content */}
      {isLoading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={activeColors.primary} />
        </View>
      ) : searchResults === null ? (
        // Initial state prior to search typing
        <View style={styles.centerContainer}>
          <SymbolView
            name="sparkles"
            size={40}
            tintColor={activeColors.textMuted}
            style={{ marginBottom: spacing.md }}
          />
          <ThemedText type="body" muted style={{ textAlign: 'center' }}>
            Find specific journal entries by keywords, hashtags, location names, or calendar dates.
          </ThemedText>
        </View>
      ) : searchResults.length === 0 ? (
        // No matches found
        <View style={styles.centerContainer}>
          <SymbolView
            name="exclamationmark.magnifyingglass"
            size={40}
            tintColor={activeColors.textMuted}
            style={{ marginBottom: spacing.md }}
          />
          <ThemedText type="heading" weight="semiBold" style={{ marginBottom: spacing.xs }}>
            No results found
          </ThemedText>
          <ThemedText type="body" muted style={{ textAlign: 'center' }}>
            We couldn't find any entries matching "{searchQuery}".
          </ThemedText>
        </View>
      ) : (
        // Show matching cards
        <FlatList
          data={searchResults}
          renderItem={({ item }) => <EntryCard entry={item} />}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        />
      )}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    height: 56,
    borderBottomWidth: 1,
    paddingTop: Platform.OS === 'ios' ? 12 : 0,
    gap: spacing.sm,
  },
  backBtn: {
    padding: spacing.sm,
  },
  inputWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
  },
  input: {
    flex: 1,
    marginLeft: spacing.sm,
    fontSize: 15,
    height: '100%',
    padding: 0,
  },
  clearBtn: {
    padding: spacing.xs,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xxl,
  },
  listContent: {
    padding: spacing.lg,
  },
});
