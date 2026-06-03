import * as Keychain from 'react-native-keychain';
import axios from 'axios';
import { DriveTokenResponse } from '@/types/drive';

export class DriveAuth {
  private static getServiceKey(accountId: string): string {
    return `heyoy_drive_account_${accountId}`;
  }

  static async storeTokens(
    accountId: string,
    email: string,
    tokens: { accessToken: string; refreshToken?: string; expiresAt: number }
  ): Promise<void> {
    const service = this.getServiceKey(accountId);
    
    // Fetch existing first to preserve refresh token if new response doesn't contain it
    let existingRefreshToken = tokens.refreshToken;
    if (!existingRefreshToken) {
      const existing = await this.getTokens(accountId);
      if (existing?.refreshToken) {
        existingRefreshToken = existing.refreshToken;
      }
    }

    const credentials = {
      accessToken: tokens.accessToken,
      refreshToken: existingRefreshToken,
      expiresAt: tokens.expiresAt,
      email,
    };

    await Keychain.setGenericPassword(
      email,
      JSON.stringify(credentials),
      {
        service,
        accessible: Keychain.ACCESSIBLE.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
      }
    );
  }

  static async getTokens(accountId: string): Promise<{
    accessToken: string;
    refreshToken?: string;
    expiresAt: number;
    email: string;
  } | null> {
    const service = this.getServiceKey(accountId);
    try {
      const credentials = await Keychain.getGenericPassword({ service });
      if (!credentials) return null;
      return JSON.parse(credentials.password);
    } catch (e) {
      console.error('Error fetching secure tokens from Keychain:', e);
      return null;
    }
  }

  static async deleteTokens(accountId: string): Promise<void> {
    const service = this.getServiceKey(accountId);
    await Keychain.resetGenericPassword({ service });
  }

  static async refreshAccessToken(accountId: string): Promise<string> {
    const tokens = await this.getTokens(accountId);
    if (!tokens || !tokens.refreshToken) {
      throw new Error(`No refresh token available for account ${accountId}`);
    }

    try {
      // Perform token exchange with Google OAuth endpoint
      const response = await axios.post('https://oauth2.googleapis.com/token', {
        client_id: 'YOUR_GOOGLE_DRIVE_CLIENT_ID.apps.googleusercontent.com', // In production, loaded from Config
        refresh_token: tokens.refreshToken,
        grant_type: 'refresh_token',
      });

      const data = response.data;
      const expiresAt = Date.now() + data.expires_in * 1000;

      await this.storeTokens(accountId, tokens.email, {
        accessToken: data.access_token,
        expiresAt,
      });

      return data.access_token;
    } catch (error: any) {
      console.error(`Failed to refresh token for ${tokens.email}:`, error?.response?.data || error.message);
      throw new Error(`Token refresh failed: ${error.message}`);
    }
  }

  static async getValidAccessToken(accountId: string): Promise<string> {
    const tokens = await this.getTokens(accountId);
    if (!tokens) {
      throw new Error(`Credentials not found for account ${accountId}`);
    }

    // Refresh token if it expires in less than 5 minutes (300,000 ms)
    const isExpired = Date.now() + 300000 >= tokens.expiresAt;
    if (isExpired) {
      return await this.refreshAccessToken(accountId);
    }

    return tokens.accessToken;
  }
}
