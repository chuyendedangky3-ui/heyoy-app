import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';

export type ThemeMode = 'light' | 'dark' | 'system';
export type ViewMode = 'timeline' | 'gallery';

interface UIState {
  themeMode: ThemeMode;
  viewMode: ViewMode;
  isInitialized: boolean;

  // Actions
  initializeUI: () => Promise<void>;
  setThemeMode: (mode: ThemeMode) => Promise<void>;
  setViewMode: (mode: ViewMode) => Promise<void>;
}

const UI_THEME_KEY = 'heyoy_ui_theme';
const UI_VIEW_KEY = 'heyoy_ui_view_mode';

export const useUIStore = create<UIState>((set) => ({
  themeMode: 'system',
  viewMode: 'timeline',
  isInitialized: false,

  initializeUI: async () => {
    try {
      const storedTheme = await SecureStore.getItemAsync(UI_THEME_KEY) as ThemeMode | null;
      const storedView = await SecureStore.getItemAsync(UI_VIEW_KEY) as ViewMode | null;
      
      set({
        themeMode: storedTheme || 'system',
        viewMode: storedView || 'timeline',
        isInitialized: true,
      });
    } catch {
      set({ isInitialized: true });
    }
  },

  setThemeMode: async (mode) => {
    try {
      await SecureStore.setItemAsync(UI_THEME_KEY, mode);
      set({ themeMode: mode });
    } catch (e) {
      console.error(e);
    }
  },

  setViewMode: async (mode) => {
    try {
      await SecureStore.setItemAsync(UI_VIEW_KEY, mode);
      set({ viewMode: mode });
    } catch (e) {
      console.error(e);
    }
  },
}));
