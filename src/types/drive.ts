export interface DriveAccount {
  id: string;
  email: string;
  displayName?: string;
  priority: number;
  isActive: boolean;
  storageUsed?: number;
  storageTotal?: number;
  lastCheckedAt?: string; // ISO String
}

export interface DriveTokenResponse {
  accessToken: string;
  refreshToken?: string;
  expiresIn: number;
  email: string;
  name?: string;
}
