export const CONFIG = {
  // Google Drive config
  DRIVE_APP_FOLDER_NAME: 'Heyoy',
  DRIVE_CLIENT_ID: 'YOUR_GOOGLE_DRIVE_CLIENT_ID.apps.googleusercontent.com', // To be replaced by User or configured in environment
  
  // Upload queue configs
  MAX_UPLOAD_ATTEMPTS: 5,
  UPLOAD_BATCH_SIZE: 3,
  
  // Background fetch configs
  BACKGROUND_SYNC_TASK_NAME: 'HEYOY_BACKGROUND_SYNC_TASK',
  BACKGROUND_SYNC_INTERVAL_SECS: 15 * 60, // 15 minutes (minimum allowed by OS)
  
  // Network retry configs
  RETRY_BACKOFF_MULTIPLIER: 2, // Double the delay each time
  RETRY_INITIAL_DELAY_MS: 30 * 1000, // 30 seconds
  
  // Video sizes
  MAX_VIDEO_SIZE_MB: 100, // Safe warning threshold
};
