import React from 'react';
import { View, StyleSheet, ActivityIndicator, useColorScheme } from 'react-native';
import { ThemedText } from '../ui/ThemedText';
import { colors } from '@/constants/colors';
import { spacing } from '@/constants/spacing';
import { useUIStore } from '@/stores/uiStore';
import { UploadStatus as StatusType } from '@/types/media';

interface UploadStatusProps {
  status: StatusType;
  progress?: number; // 0.0 to 1.0
  size?: 'small' | 'medium';
}

export function UploadStatus({ status, progress = 0, size = 'small' }: UploadStatusProps) {
  const systemScheme = useColorScheme();
  const themeMode = useUIStore((state) => state.themeMode);
  const isDark = themeMode === 'system' ? systemScheme === 'dark' : themeMode === 'dark';
  const activeColors = isDark ? colors.dark : colors.light;

  if (status === 'COMPLETED') {
    return (
      <View style={[styles.dot, { backgroundColor: activeColors.success }]} />
    );
  }

  if (status === 'UPLOADING') {
    const percent = Math.round(progress * 100);
    return (
      <View style={styles.uploadingContainer}>
        <ActivityIndicator size="small" color={activeColors.primary} />
        {size === 'medium' && (
          <ThemedText type="label" weight="medium" style={{ marginLeft: spacing.xs, color: activeColors.primary }}>
            {percent > 0 ? `${percent}%` : 'Uploading...'}
          </ThemedText>
        )}
      </View>
    );
  }

  if (status === 'FAILED') {
    return (
      <View style={[styles.dot, { backgroundColor: activeColors.error }]} />
    );
  }

  // PENDING
  return (
    <View style={[styles.dot, { backgroundColor: activeColors.warning }]} />
  );
}

const styles = StyleSheet.create({
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  uploadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
