import React from 'react';
import { StyleSheet, TouchableOpacity, useColorScheme } from 'react-native';
import { ThemedText } from '../ui/ThemedText';
import { colors } from '@/constants/colors';
import { spacing, layout } from '@/constants/spacing';
import { useUIStore } from '@/stores/uiStore';

interface TagChipProps {
  name: string;
  onPress?: () => void;
  selected?: boolean;
}

export function TagChip({ name, onPress, selected = false }: TagChipProps) {
  const systemScheme = useColorScheme();
  const themeMode = useUIStore((state) => state.themeMode);
  const isDark = themeMode === 'system' ? systemScheme === 'dark' : themeMode === 'dark';
  const activeColors = isDark ? colors.dark : colors.light;

  return (
    <TouchableOpacity
      activeOpacity={onPress ? 0.7 : 1}
      disabled={!onPress}
      onPress={onPress}
      style={[
        styles.chip,
        {
          backgroundColor: selected 
            ? activeColors.primary 
            : isDark ? activeColors.surfaceAlt : '#E5E7EB',
        },
      ]}
    >
      <ThemedText
        type="caption"
        weight="medium"
        style={{
          color: selected 
            ? '#FFFFFF' 
            : activeColors.text,
        }}
      >
        #{name}
      </ThemedText>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: layout.borderRadiusSm,
    marginRight: spacing.sm,
    marginBottom: spacing.sm,
  },
});
