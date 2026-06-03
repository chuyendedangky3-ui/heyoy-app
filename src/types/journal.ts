import { MediaFile } from './media';

export interface JournalEntry {
  id: string;
  title?: string;
  description?: string;
  location?: string;
  createdAt: string; // ISO String for date serialization/deserialization across stores
  updatedAt: string;
  deletedAt?: string;
  tags: string[];
  media: MediaFile[];
  isSynced: boolean;
}

export interface CreateEntryInput {
  title?: string;
  description?: string;
  location?: string;
  tags?: string[];
  media: {
    type: 'photo' | 'video';
    localPath: string;
    width?: number;
    height?: number;
    durationMs?: number;
  }[];
}
