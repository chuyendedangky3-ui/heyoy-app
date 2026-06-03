import { Text, TextProps, useColorScheme } from 'react-native';
import { colors } from '@/constants/colors';
import { typography } from '@/constants/typography';
import { useUIStore } from '@/stores/uiStore';

export type TextType = 'display' | 'heading' | 'body' | 'caption' | 'label';
export type FontWeight = 'regular' | 'medium' | 'semiBold' | 'bold';

interface ThemedTextProps extends TextProps {
  type?: TextType;
  weight?: FontWeight;
  color?: string;
  muted?: boolean;
}

export function ThemedText({
  style,
  type = 'body',
  weight,
  color,
  muted = false,
  ...props
}: ThemedTextProps) {
  const systemScheme = useColorScheme();
  const themeMode = useUIStore((state) => state.themeMode);
  
  const isDark = themeMode === 'system' 
    ? systemScheme === 'dark' 
    : themeMode === 'dark';
    
  const activeColors = isDark ? colors.dark : colors.light;

  const fontSizes = {
    display: typography.fontSize.display,
    heading: typography.fontSize.heading,
    body: typography.fontSize.body,
    caption: typography.fontSize.caption,
    label: typography.fontSize.label,
  };

  const lineHeights = {
    display: typography.lineHeight.display,
    heading: typography.lineHeight.heading,
    body: typography.lineHeight.body,
    caption: typography.lineHeight.caption,
    label: typography.lineHeight.label,
  };

  const resolvedColor = color 
    ? color 
    : muted 
      ? activeColors.textMuted 
      : activeColors.text;

  // Map weight to style (system fonts usually support fontWeight string, but since we defined tokens, we'll support both)
  let resolvedFontWeight: 'normal' | 'bold' | '500' | '600' | '700' = 'normal';
  if (weight === 'bold' || type === 'display') {
    resolvedFontWeight = 'bold';
  } else if (weight === 'semiBold' || type === 'heading') {
    resolvedFontWeight = '600';
  } else if (weight === 'medium' || type === 'label') {
    resolvedFontWeight = '500';
  }

  return (
    <Text
      style={[
        {
          fontSize: fontSizes[type],
          lineHeight: lineHeights[type],
          color: resolvedColor,
          fontWeight: resolvedFontWeight,
        },
        style,
      ]}
      {...props}
    />
  );
}
