import { View, ViewProps, useColorScheme } from 'react-native';
import { colors } from '@/constants/colors';
import { useUIStore } from '@/stores/uiStore';

interface ThemedViewProps extends ViewProps {
  useSecondaryBackground?: boolean;
  useSurface?: boolean;
}

export function ThemedView({
  style,
  useSecondaryBackground = false,
  useSurface = false,
  ...props
}: ThemedViewProps) {
  const systemScheme = useColorScheme();
  const themeMode = useUIStore((state) => state.themeMode);
  
  const isDark = themeMode === 'system' 
    ? systemScheme === 'dark' 
    : themeMode === 'dark';

  const activeColors = isDark ? colors.dark : colors.light;

  let backgroundColor = activeColors.background;
  if (useSurface) {
    backgroundColor = activeColors.surface;
  } else if (useSecondaryBackground) {
    backgroundColor = activeColors.surfaceAlt;
  }

  return (
    <View
      style={[
        {
          backgroundColor,
        },
        style,
      ]}
      {...props}
    />
  );
}
