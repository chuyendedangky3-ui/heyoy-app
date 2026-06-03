import React, { useEffect, useState } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { ActivityIndicator, View, StyleSheet, useColorScheme } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { getDatabaseConnection, migrateDbIfNeeded } from '@/db/database';
import { useAuthStore } from '@/stores/authStore';
import { useUIStore } from '@/stores/uiStore';
import { useUploadStore } from '@/stores/uploadStore';
import { useDriveStore } from '@/stores/driveStore';
import { registerBackgroundSyncTask } from '@/services/upload/BackgroundSync';
import { colors } from '@/constants/colors';

export default function RootLayout() {
  const [dbReady, setDbReady] = useState(false);
  const router = useRouter();
  const segments = useSegments();
  const systemScheme = useColorScheme();

  const { isAuthenticated, isLoading: authLoading, initializeAuth } = useAuthStore();
  const { themeMode, initializeUI } = useUIStore();
  const initializeUploadStore = useUploadStore((state) => state.initializeStore);
  const loadDriveAccounts = useDriveStore((state) => state.loadAccounts);

  const isDark = themeMode === 'system' ? systemScheme === 'dark' : themeMode === 'dark';
  const activeColors = isDark ? colors.dark : colors.light;

  // 1. Initialize SQLite Database
  useEffect(() => {
    async function initDb() {
      try {
        const db = await getDatabaseConnection();
        await migrateDbIfNeeded(db);
        setDbReady(true);
        
        // Register periodic background sync tasks
        await registerBackgroundSyncTask();
      } catch (e) {
        console.error('Failed to initialize database:', e);
      }
    }
    initDb();
  }, []);

  // 2. Initialize Stores
  useEffect(() => {
    if (!dbReady) return;
    
    initializeAuth();
    initializeUI();
    loadDriveAccounts();
    const cleanupUpload = initializeUploadStore();

    return () => {
      cleanupUpload();
    };
  }, [dbReady]);

  // 3. Navigation Guard (Auth redirects)
  useEffect(() => {
    if (authLoading || !dbReady) return;

    const inAuthGroup = segments[0] === '(auth)';

    if (!isAuthenticated && !inAuthGroup) {
      // Redirect to login if not authenticated
      router.replace('/login');
    } else if (isAuthenticated && inAuthGroup) {
      // Redirect to main tabs if authenticated and on login screen
      router.replace('/(tabs)');
    }
  }, [isAuthenticated, authLoading, dbReady, segments]);

  if (!dbReady || authLoading) {
    return (
      <View style={[styles.loading, { backgroundColor: activeColors.background }]}>
        <ActivityIndicator size="large" color={activeColors.primary} />
      </View>
    );
  }

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(auth)/login" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="entry/[id]" options={{ presentation: 'card' }} />
        <Stack.Screen name="entry/create" options={{ presentation: 'modal' }} />
        <Stack.Screen name="entry/edit/[id]" options={{ presentation: 'modal' }} />
        <Stack.Screen name="search" options={{ presentation: 'card' }} />
      </Stack>
    </>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
