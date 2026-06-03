import React from 'react';
import { TouchableOpacity, TouchableOpacityProps, StyleSheet, ActivityIndicator, useColorScheme } from 'react-native';
import { ThemedText } from './ThemedText';
import { colors } from '@/constants/colors';
import { spacing, layout } from '@/constants/spacing';
import { useUIStore } from '@/stores/uiStore';

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'text';

interface ButtonProps extends TouchableOpacityProps {
  title: string;
  variant?: ButtonVariant;
  loading?: boolean;
}

export function Button({
  title,
  variant = 'primary',
  loading = false,
  disabled,
  style,
  ...props
}: ButtonProps) {
  const systemScheme = useColorScheme();
  const themeMode = useUIStore((state) => state.themeMode);
  const isDark = themeMode === 'system' ? systemScheme === 'dark' : themeMode === 'dark';
  const activeColors = isDark ? colors.dark : colors.light;

  const buttonStyle = [
    styles.base,
    variant === 'primary' && { backgroundColor: activeColors.primary },
    variant === 'secondary' && { backgroundColor: activeColors.secondary },
    variant === 'outline' && { borderColor: activeColors.border, borderWidth: 1, backgroundColor: 'transparent' },
    variant === 'text' && { backgroundColor: 'transparent', paddingHorizontal: spacing.sm },
    disabled && styles.disabled,
    style,
  ];

  const getTextColor = () => {
    if (disabled) return activeColors.textMuted;
    if (variant === 'primary' || variant === 'secondary') return '#FFFFFF';
    if (variant === 'outline') return activeColors.text;
    return activeColors.primary;
  };

  return (
    <TouchableOpacity
      activeOpacity={0.7}
      disabled={disabled || loading}
      style={buttonStyle}
      {...props}
    >
      {loading ? (
        <ActivityIndicator color={getTextColor()} size="small" />
      ) : (
        <ThemedText
          type="body"
          weight="medium"
          style={{ color: getTextColor() }}
        >
          {title}
        </ThemedText>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  base: {
    height: 48,
    borderRadius: layout.borderRadiusMd,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    flexDirection: 'row',
  },
  disabled: {
    opacity: 0.5,
  },
});
