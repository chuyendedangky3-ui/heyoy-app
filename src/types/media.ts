export type MediaType = 'photo' | 'video';
export type UploadStatus = 'PENDING' | 'UPLOADING' | 'COMPLETED' | 'FAILED';

export interface MediaFile {
  id: string;
  entryId: string;
  type: MediaType;
  localPath: string;
  thumbnailPath?: string;
  fileSize?: number;
  durationMs?: number;
  width?: number;
  height?: number;
  sortOrder: number;
  createdAt: string; // ISO String
  driveFileId?: string;
  driveAccountId?: string;
  drivePath?: string;
  uploadStatus: UploadStatus;
  uploadedAt?: string; // ISO String
  uploadError?: string;
}
