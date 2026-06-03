import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';

interface UserProfile {
  email: string;
  name?: string;
  photoUrl?: string;
}

interface AuthState {
  isAuthenticated: boolean;
  user: UserProfile | null;
  isLoading: boolean;

  // Actions
  initializeAuth: () => Promise<void>;
  login: (user: UserProfile) => Promise<void>;
  logout: () => Promise<void>;
}

const AUTH_USER_KEY = 'heyoy_auth_user';

export const useAuthStore = create<AuthState>((set) => ({
  isAuthenticated: false,
  user: null,
  isLoading: true,

  initializeAuth: async () => {
    try {
      const storedUser = await SecureStore.getItemAsync(AUTH_USER_KEY);
      if (storedUser) {
        set({
          user: JSON.parse(storedUser),
          isAuthenticated: true,
          isLoading: false,
        });
      } else {
        set({ isAuthenticated: false, user: null, isLoading: false });
      }
    } catch (error) {
      console.error('[AuthStore] Failed to initialize authentication:', error);
      set({ isAuthenticated: false, user: null, isLoading: false });
    }
  },

  login: async (user) => {
    set({ isLoading: true });
    try {
      await SecureStore.setItemAsync(AUTH_USER_KEY, JSON.stringify(user));
      set({ user, isAuthenticated: true, isLoading: false });
    } catch (error) {
      console.error('[AuthStore] Login failed:', error);
      set({ isLoading: false });
      throw error;
    }
  },

  logout: async () => {
    set({ isLoading: true });
    try {
      await SecureStore.deleteItemAsync(AUTH_USER_KEY);
      set({ user: null, isAuthenticated: false, isLoading: false });
    } catch (error) {
      console.error('[AuthStore] Logout failed:', error);
      set({ isLoading: false });
    }
  },
}));
