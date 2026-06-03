import { create } from 'zustand';
import { JournalEntry, CreateEntryInput } from '@/types/journal';
import { EntryRepository } from '@/db/repositories/entryRepository';
import { MediaService } from '@/services/media/MediaService';
import { UploadWorker } from '@/services/upload/UploadWorker';

interface JournalState {
  entries: JournalEntry[];
  searchResults: JournalEntry[] | null;
  selectedEntry: JournalEntry | null;
  searchQuery: string;
  isLoading: boolean;

  // Actions
  loadEntries: () => Promise<void>;
  createEntry: (input: {
    title?: string;
    description?: string;
    location?: string;
    tags?: string[];
    media: { uri: string; type: 'photo' | 'video' }[];
  }) => Promise<JournalEntry>;
  updateEntry: (id: string, updates: Partial<Omit<JournalEntry, 'id' | 'media'>>) => Promise<void>;
  softDeleteEntry: (id: string) => Promise<void>;
  restoreEntry: (id: string) => Promise<void>;
  setSearchQuery: (query: string) => void;
  performSearch: () => Promise<void>;
  clearSearch: () => void;
  setSelectedEntry: (entry: JournalEntry | null) => void;
}

export const useJournalStore = create<JournalState>((set, get) => ({
  entries: [],
  searchResults: null,
  selectedEntry: null,
  searchQuery: '',
  isLoading: false,

  loadEntries: async () => {
    set({ isLoading: true });
    try {
      const entries = await EntryRepository.getAll(false);
      set({ entries, isLoading: false });
    } catch (error) {
      console.error('[JournalStore] Failed to load entries:', error);
      set({ isLoading: false });
    }
  },

  createEntry: async (input) => {
    set({ isLoading: true });
    try {
      // 1. Copy media files to permanent local storage
      const savedMedia = await Promise.all(
        input.media.map(async (m) => {
          const savedPath = await MediaService.saveMediaLocally(m.uri, m.type);
          return {
            type: m.type,
            localPath: savedPath,
          };
        })
      );

      // 2. Create the database record (inserts entry, media files and links tags, adds to queue)
      const newEntry = await EntryRepository.create({
        title: input.title,
        description: input.description,
        location: input.location,
        tags: input.tags,
        media: savedMedia,
      });

      // 3. Trigger the UploadWorker to run asynchronously
      UploadWorker.start().catch((err) =>
        console.error('[JournalStore] Failed to start UploadWorker:', err)
      );

      // 4. Reload entries list
      const updatedEntries = await EntryRepository.getAll(false);
      set({ entries: updatedEntries, isLoading: false });
      
      return newEntry;
    } catch (error) {
      console.error('[JournalStore] Failed to create entry:', error);
      set({ isLoading: false });
      throw error;
    }
  },

  updateEntry: async (id, updates) => {
    set({ isLoading: true });
    try {
      await EntryRepository.update(id, updates);
      
      // Update selected entry if open
      const currentSelected = get().selectedEntry;
      if (currentSelected && currentSelected.id === id) {
        const updated = await EntryRepository.getById(id);
        set({ selectedEntry: updated });
      }

      // Reload
      const entries = await EntryRepository.getAll(false);
      set({ entries, isLoading: false });
    } catch (error) {
      console.error('[JournalStore] Failed to update entry:', error);
      set({ isLoading: false });
      throw error;
    }
  },

  softDeleteEntry: async (id) => {
    set({ isLoading: true });
    try {
      await EntryRepository.softDelete(id);
      
      // Clear selection if deleted
      const currentSelected = get().selectedEntry;
      if (currentSelected && currentSelected.id === id) {
        set({ selectedEntry: null });
      }

      // Reload
      const entries = await EntryRepository.getAll(false);
      set({ entries, isLoading: false });
    } catch (error) {
      console.error('[JournalStore] Failed to delete entry:', error);
      set({ isLoading: false });
      throw error;
    }
  },

  restoreEntry: async (id) => {
    set({ isLoading: true });
    try {
      await EntryRepository.restore(id);
      const entries = await EntryRepository.getAll(false);
      set({ entries, isLoading: false });
    } catch (error) {
      console.error('[JournalStore] Failed to restore entry:', error);
      set({ isLoading: false });
      throw error;
    }
  },

  setSearchQuery: (query) => {
    set({ searchQuery: query });
    if (!query.trim()) {
      set({ searchResults: null });
    }
  },

  performSearch: async () => {
    const { searchQuery } = get();
    if (!searchQuery.trim()) {
      set({ searchResults: null });
      return;
    }

    set({ isLoading: true });
    try {
      const results = await EntryRepository.search(searchQuery);
      set({ searchResults: results, isLoading: false });
    } catch (error) {
      console.error('[JournalStore] Search failed:', error);
      set({ isLoading: false });
    }
  },

  clearSearch: () => {
    set({ searchQuery: '', searchResults: null });
  },

  setSelectedEntry: (entry) => {
    set({ selectedEntry: entry });
  },
}));
