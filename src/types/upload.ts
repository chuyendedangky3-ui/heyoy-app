import { UploadStatus } from './media';

export interface UploadQueueItem {
  id: string;
  mediaFileId: string;
  entryId: string; // convenient reference to entry
  priority: number;
  status: UploadStatus;
  attemptCount: number;
  maxAttempts: number;
  nextRetryAt?: string; // ISO String
  lastError?: string;
  createdAt: string; // ISO String
  updatedAt: string; // ISO String
}
