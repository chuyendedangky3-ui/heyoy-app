import axios from 'axios';
import * as FileSystem from 'expo-file-system/legacy';
import { FileSystemUploadType } from 'expo-file-system/legacy';
import { DriveAuth } from './DriveAuth';
import { DriveAccount } from '@/types/drive';

export class DriveService {
  private static async getHeaders(accountId: string) {
    const accessToken = await DriveAuth.getValidAccessToken(accountId);
    return {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    };
  }

  static async getStorageQuota(accountId: string): Promise<{ used: number; total: number }> {
    const headers = await this.getHeaders(accountId);
    const response = await axios.get(
      'https://www.googleapis.com/drive/v3/about?fields=storageQuota',
      { headers }
    );
    const quota = response.data.storageQuota;
    return {
      used: parseInt(quota.usage, 10),
      total: parseInt(quota.limit, 10),
    };
  }

  static async findOrCreateFolder(
    accountId: string,
    folderName: string,
    parentFolderId?: string
  ): Promise<string> {
    const headers = await this.getHeaders(accountId);
    
    // Search for existing folder
    let query = `name = '${folderName}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`;
    if (parentFolderId) {
      query += ` and '${parentFolderId}' in parents`;
    } else {
      query += ` and 'root' in parents`;
    }

    const searchUrl = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(query)}&fields=files(id)`;
    const searchResponse = await axios.get(searchUrl, { headers });
    
    const files = searchResponse.data.files;
    if (files && files.length > 0) {
      return files[0].id;
    }

    // Create new folder
    const createUrl = 'https://www.googleapis.com/drive/v3/files';
    const body = {
      name: folderName,
      mimeType: 'application/vnd.google-apps.folder',
      parents: parentFolderId ? [parentFolderId] : ['root'],
    };

    const createResponse = await axios.post(createUrl, body, { headers });
    return createResponse.data.id;
  }

  static async getFolderForDate(accountId: string, date: Date): Promise<string> {
    // 1. Check or create 'Heyoy' root folder
    const rootFolderId = await this.findOrCreateFolder(accountId, 'Heyoy');
    
    // 2. Check or create Year folder
    const yearStr = date.getFullYear().toString();
    const yearFolderId = await this.findOrCreateFolder(accountId, yearStr, rootFolderId);
    
    // 3. Check or create Month folder (padded, e.g. '06')
    const monthStr = (date.getMonth() + 1).toString().padStart(2, '0');
    const monthFolderId = await this.findOrCreateFolder(accountId, monthStr, yearFolderId);

    return monthFolderId;
  }

  static async uploadMediaFile(
    accountId: string,
    localUri: string,
    fileName: string,
    mimeType: string,
    createdDate: Date,
    onProgress?: (progress: number) => void
  ): Promise<{ driveFileId: string; drivePath: string }> {
    // Get headers (and valid access token)
    const accessToken = await DriveAuth.getValidAccessToken(accountId);
    
    // 1. Get folder ID for date
    const parentFolderId = await this.getFolderForDate(accountId, createdDate);
    
    // 2. Create the file metadata
    const metadataUrl = 'https://www.googleapis.com/drive/v3/files';
    const metadataBody = {
      name: fileName,
      parents: [parentFolderId],
    };
    
    const metadataResponse = await axios.post(metadataUrl, metadataBody, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
    });
    
    const fileId = metadataResponse.data.id;
    if (!fileId) {
      throw new Error('Failed to create file metadata on Google Drive');
    }

    // 3. Upload content binary using expo-file-system uploadAsync (supporting file streaming)
    const uploadUrl = `https://www.googleapis.com/upload/drive/v3/files/${fileId}?uploadType=media`;
    
    const uploadResult = await FileSystem.uploadAsync(uploadUrl, localUri, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': mimeType,
      },
      httpMethod: 'PATCH',
      uploadType: FileSystemUploadType.BINARY_CONTENT,
    });

    if (uploadResult.status < 200 || uploadResult.status >= 300) {
      // Clean up metadata if media content upload failed
      try {
        await axios.delete(`https://www.googleapis.com/drive/v3/files/${fileId}`, {
          headers: { Authorization: `Bearer ${accessToken}` },
        });
      } catch (err) {
        console.warn('Could not clean up dangling metadata file after upload failure:', err);
      }
      
      throw new Error(`Binary content upload failed with status ${uploadResult.status}: ${uploadResult.body}`);
    }

    const yearStr = createdDate.getFullYear().toString();
    const monthStr = (createdDate.getMonth() + 1).toString().padStart(2, '0');
    const drivePath = `Heyoy/${yearStr}/${monthStr}/${fileName}`;

    return {
      driveFileId: fileId,
      drivePath,
    };
  }

  static async deleteFile(accountId: string, fileId: string): Promise<void> {
    const headers = await this.getHeaders(accountId);
    await axios.delete(`https://www.googleapis.com/drive/v3/files/${fileId}`, { headers });
  }
}
