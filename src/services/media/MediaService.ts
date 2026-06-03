import * as FileSystem from 'expo-file-system/legacy';
import { documentDirectory } from 'expo-file-system/legacy';
import * as Crypto from 'expo-crypto';

const MEDIA_DIRECTORY = `${documentDirectory}heyoy_media/`;

export class MediaService {
  private static async ensureDirectoryExists(): Promise<void> {
    const dirInfo = await FileSystem.getInfoAsync(MEDIA_DIRECTORY);
    if (!dirInfo.exists) {
      await FileSystem.makeDirectoryAsync(MEDIA_DIRECTORY, { intermediates: true });
    }
  }

  static async saveMediaLocally(tempUri: string, type: 'photo' | 'video'): Promise<string> {
    await this.ensureDirectoryExists();
    
    // Extract file extension
    const ext = tempUri.split('.').pop()?.toLowerCase() || (type === 'video' ? 'mp4' : 'jpg');
    const newFileName = `${type}_${Crypto.randomUUID()}.${ext}`;
    const destinationUri = `${MEDIA_DIRECTORY}${newFileName}`;

    // Copy file to permanent storage
    await FileSystem.copyAsync({
      from: tempUri,
      to: destinationUri,
    });

    return destinationUri;
  }

  static async deleteLocalMedia(uri: string): Promise<void> {
    try {
      const info = await FileSystem.getInfoAsync(uri);
      if (info.exists) {
        await FileSystem.deleteAsync(uri, { idempotent: true });
        console.log(`[MediaService] Cleaned up local file: ${uri}`);
      }
    } catch (err) {
      console.warn(`[MediaService] Failed to delete local file: ${uri}`, err);
    }
  }
}
