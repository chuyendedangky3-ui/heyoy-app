import * as TaskManager from 'expo-task-manager';
import * as BackgroundFetch from 'expo-background-fetch';
import { UploadWorker } from './UploadWorker';
import { CONFIG } from '@/constants/config';

// Define the background task
TaskManager.defineTask(CONFIG.BACKGROUND_SYNC_TASK_NAME, async () => {
  console.log('[BackgroundFetch] Background sync task invoked by OS.');
  try {
    // Check if worker is already running or start it
    await UploadWorker.start();
    return BackgroundFetch.BackgroundFetchResult.NewData;
  } catch (error) {
    console.error('[BackgroundFetch] Background task execution failed:', error);
    return BackgroundFetch.BackgroundFetchResult.Failed;
  }
});

export async function registerBackgroundSyncTask(): Promise<void> {
  try {
    const isRegistered = await TaskManager.isTaskRegisteredAsync(CONFIG.BACKGROUND_SYNC_TASK_NAME);
    
    if (!isRegistered) {
      await BackgroundFetch.registerTaskAsync(CONFIG.BACKGROUND_SYNC_TASK_NAME, {
        minimumInterval: CONFIG.BACKGROUND_SYNC_INTERVAL_SECS,
        stopOnTerminate: false, // Continue running after app is killed
        startOnBoot: true,      // Auto-start after device reboots
      });
      console.log('[BackgroundFetch] Task registered successfully.');
    } else {
      console.log('[BackgroundFetch] Task already registered.');
    }
  } catch (error) {
    console.error('[BackgroundFetch] Failed to register background task:', error);
  }
}

export async function unregisterBackgroundSyncTask(): Promise<void> {
  try {
    const isRegistered = await TaskManager.isTaskRegisteredAsync(CONFIG.BACKGROUND_SYNC_TASK_NAME);
    if (isRegistered) {
      await BackgroundFetch.unregisterTaskAsync(CONFIG.BACKGROUND_SYNC_TASK_NAME);
      console.log('[BackgroundFetch] Task unregistered.');
    }
  } catch (error) {
    console.error('[BackgroundFetch] Failed to unregister background task:', error);
  }
}
