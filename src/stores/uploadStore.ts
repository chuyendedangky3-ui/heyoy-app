import { create } from 'zustand';
import { UploadWorker } from '@/services/upload/UploadWorker';
import { UploadRepository } from '@/db/repositories/uploadRepository';

interface UploadState {
  activeUploads: Record<string, number>; // maps mediaFileId -> progress (0.0 to 1.0)
  isWorkerRunning: boolean;

  // Actions
  initializeStore: () => () => void; // returns cleanup function
  startWorker: () => Promise<void>;
  stopWorker: () => void;
  retryFailed: () => Promise<void>;
  getProgressForMedia: (mediaId: string) => number;
}

export const useUploadStore = create<UploadState>((set, get) => {
  let unsubscribeProgress: (() => void) | null = null;
  let unsubscribeState: (() => void) | null = null;

  return {
    activeUploads: {},
    isWorkerRunning: false,

    initializeStore: () => {
      // Subscribe to UploadWorker progress
      unsubscribeProgress = UploadWorker.subscribeToProgress((mediaId, progress) => {
        set((state) => {
          const newUploads = { ...state.activeUploads };
          if (progress >= 1.0 || progress <= 0.0) {
            delete newUploads[mediaId]; // Remove from active once complete or failed
          } else {
            newUploads[mediaId] = progress;
          }
          return { activeUploads: newUploads };
        });
      });

      // Subscribe to UploadWorker state
      unsubscribeState = UploadWorker.subscribeToState((isWorkerRunning) => {
        set({ isWorkerRunning });
      });

      // Return cleanup
      return () => {
        if (unsubscribeProgress) unsubscribeProgress();
        if (unsubscribeState) unsubscribeState();
      };
    },

    startWorker: async () => {
      await UploadWorker.start();
    },

    stopWorker: () => {
      UploadWorker.stop();
    },

    retryFailed: async () => {
      await UploadRepository.resetFailedQueue();
      await UploadWorker.start();
    },

    getProgressForMedia: (mediaId) => {
      return get().activeUploads[mediaId] ?? 0;
    },
  };
});
