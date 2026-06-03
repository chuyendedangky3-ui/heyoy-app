import { create } from 'zustand';
import { DriveAccount } from '@/types/drive';
import { DriveRepository } from '@/db/repositories/driveRepository';
import { DriveAuth } from '@/services/drive/DriveAuth';
import { DriveService } from '@/services/drive/DriveService';
import * as Crypto from 'expo-crypto';

interface DriveState {
  accounts: DriveAccount[];
  isLoading: boolean;

  // Actions
  loadAccounts: () => Promise<void>;
  addAccount: (email: string, displayName: string, tokens: { accessToken: string; refreshToken?: string; expiresAt: number }) => Promise<void>;
  removeAccount: (id: string) => Promise<void>;
  setAccountActive: (id: string, isActive: boolean) => Promise<void>;
  updateAccountStorage: (id: string) => Promise<void>;
  updateAllQuotas: () => Promise<void>;
  changeAccountPriority: (id: string, newPriority: number) => Promise<void>;
}

export const useDriveStore = create<DriveState>((set, get) => ({
  accounts: [],
  isLoading: false,

  loadAccounts: async () => {
    set({ isLoading: true });
    try {
      const accounts = await DriveRepository.getAll(false);
      set({ accounts, isLoading: false });
    } catch (error) {
      console.error('[DriveStore] Failed to load accounts:', error);
      set({ isLoading: false });
    }
  },

  addAccount: async (email, displayName, tokens) => {
    set({ isLoading: true });
    try {
      // Find account by email first
      const existing = await DriveRepository.getByEmail(email);
      const accountId = existing?.id || Crypto.randomUUID();

      // 1. Store credentials securely
      await DriveAuth.storeTokens(accountId, email, tokens);

      // 2. Save in local database
      await DriveRepository.addOrUpdate({
        id: accountId,
        email,
        displayName,
      });

      // 3. Fetch initial storage quota
      try {
        const quota = await DriveService.getStorageQuota(accountId);
        await DriveRepository.updateQuota(accountId, quota.used, quota.total);
      } catch (quotaError) {
        console.warn(`[DriveStore] Failed to fetch storage quota for ${email}:`, quotaError);
      }

      // 4. Reload
      const accounts = await DriveRepository.getAll(false);
      set({ accounts, isLoading: false });
    } catch (error) {
      console.error('[DriveStore] Failed to add Google Drive account:', error);
      set({ isLoading: false });
      throw error;
    }
  },

  removeAccount: async (id) => {
    set({ isLoading: true });
    try {
      // 1. Remove secure tokens
      await DriveAuth.deleteTokens(id);

      // 2. Remove from database
      await DriveRepository.remove(id);

      // 3. Reload
      const accounts = await DriveRepository.getAll(false);
      set({ accounts, isLoading: false });
    } catch (error) {
      console.error('[DriveStore] Failed to remove account:', error);
      set({ isLoading: false });
      throw error;
    }
  },

  setAccountActive: async (id, isActive) => {
    set({ isLoading: true });
    try {
      await DriveRepository.setAccountActive(id, isActive);
      const accounts = await DriveRepository.getAll(false);
      set({ accounts, isLoading: false });
    } catch (error) {
      console.error('[DriveStore] Failed to toggle account active status:', error);
      set({ isLoading: false });
      throw error;
    }
  },

  updateAccountStorage: async (id) => {
    try {
      const quota = await DriveService.getStorageQuota(id);
      await DriveRepository.updateQuota(id, quota.used, quota.total);
      
      // Update state without full reload to prevent flicker
      set((state) => ({
        accounts: state.accounts.map((acc) =>
          acc.id === id
            ? { ...acc, storageUsed: quota.used, storageTotal: quota.total, lastCheckedAt: new Date().toISOString() }
            : acc
        ),
      }));
    } catch (error) {
      console.error(`[DriveStore] Failed to update storage quota for ${id}:`, error);
    }
  },

  updateAllQuotas: async () => {
    const { accounts } = get();
    for (const acc of accounts) {
      if (acc.isActive) {
        await get().updateAccountStorage(acc.id);
      }
    }
  },

  changeAccountPriority: async (id, newPriority) => {
    set({ isLoading: true });
    try {
      await DriveRepository.updatePriority(id, newPriority);
      const accounts = await DriveRepository.getAll(false);
      set({ accounts, isLoading: false });
    } catch (error) {
      console.error('[DriveStore] Failed to update priority:', error);
      set({ isLoading: false });
      throw error;
    }
  },
}));
