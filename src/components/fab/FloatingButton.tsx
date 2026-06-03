import React, { useState } from 'react';
import { StyleSheet, View, TouchableOpacity, Pressable, useColorScheme, Dimensions } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withSpring, withTiming } from 'react-native-reanimated';
import { ThemedText } from '../ui/ThemedText';
import { colors } from '@/constants/colors';
import { spacing, layout } from '@/constants/spacing';
import { useUIStore } from '@/stores/uiStore';
import { SymbolView } from 'expo-symbols';

interface ActionItem {
  icon: string;
  label: string;
  onPress: () => void;
  color: string;
}

interface FloatingButtonProps {
  onTakePhoto: () => void;
  onRecordVideo: () => void;
  onChooseGallery: () => void;
  onWriteNote: () => void;
}

export function FloatingButton({
  onTakePhoto,
  onRecordVideo,
  onChooseGallery,
  onWriteNote,
}: FloatingButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const systemScheme = useColorScheme();
  const themeMode = useUIStore((state) => state.themeMode);
  const isDark = themeMode === 'system' ? systemScheme === 'dark' : themeMode === 'dark';
  const activeColors = isDark ? colors.dark : colors.light;

  // Animation values
  const animation = useSharedValue(0);

  const toggleMenu = () => {
    const toValue = isOpen ? 0 : 1;
    animation.value = withSpring(toValue);
    setIsOpen(!isOpen);
  };

  const handleAction = (callback: () => void) => {
    toggleMenu();
    // Tiny delay to allow closing animation to start before navigating
    setTimeout(callback, 100);
  };

  // Main button rotation style
  const mainBtnStyle = useAnimatedStyle(() => {
    const rotation = animation.value * 45; // rotate 45 deg
    return {
      transform: [{ rotate: `${rotation}deg` }],
    };
  });

  // Action button styles (translating upward)
  const getActionStyle = (index: number) => {
    return useAnimatedStyle(() => {
      const translateY = -1 * (animation.value * (70 * (index + 1)));
      const scale = animation.value;
      const opacity = animation.value;
      
      return {
        transform: [{ translateY }, { scale }],
        opacity,
      };
    });
  };

  const actions: ActionItem[] = [
    { icon: 'square.and.pencil', label: 'Write Note', onPress: onWriteNote, color: activeColors.primary },
    { icon: 'photo.on.rectangle', label: 'Choose Gallery', onPress: onChooseGallery, color: '#3B82F6' },
    { icon: 'video.fill', label: 'Record Video', onPress: onRecordVideo, color: '#10B981' },
    { icon: 'camera.fill', label: 'Take Photo', onPress: onTakePhoto, color: activeColors.secondary },
  ];

  return (
    <View style={styles.container}>
      {/* Backdrop overlay when open */}
      {isOpen && (
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={toggleMenu}
        >
          <View style={styles.backdrop} />
        </Pressable>
      )}

      {/* Action Buttons */}
      <View style={styles.buttonWrapper}>
        {actions.map((act, index) => (
          <Animated.View
            key={act.label}
            style={[
              styles.actionButtonContainer,
              getActionStyle(index),
            ]}
          >
            {/* Label */}
            {isOpen && (
              <View style={[styles.labelCard, { backgroundColor: activeColors.cardBackground }]}>
                <ThemedText type="caption" weight="medium">
                  {act.label}
                </ThemedText>
              </View>
            )}
            
            {/* Button */}
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => handleAction(act.onPress)}
              style={[styles.actionBtn, { backgroundColor: act.color }]}
            >
              <SymbolView
                name={act.icon as any}
                size={20}
                tintColor="#FFFFFF"
                fallback={<View style={styles.fallbackDot} />}
              />
            </TouchableOpacity>
          </Animated.View>
        ))}

        {/* Main Floating Button */}
        <TouchableOpacity
          activeOpacity={0.9}
          onPress={toggleMenu}
          style={[styles.mainBtn, { backgroundColor: activeColors.primary }]}
        >
          <Animated.View style={mainBtnStyle}>
            <SymbolView
              name="plus"
              size={24}
              tintColor="#FFFFFF"
              fallback={<View style={styles.fallbackPlus} />}
            />
          </Animated.View>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const { width, height } = Dimensions.get('window');

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFill,
    pointerEvents: 'box-none',
    zIndex: 99,
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: '#00000030',
  },
  buttonWrapper: {
    position: 'absolute',
    bottom: spacing.xl,
    right: spacing.xl,
    alignItems: 'center',
  },
  mainBtn: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 8,
  },
  actionButtonContainer: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    right: 4,
    bottom: 4,
  },
  actionBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  labelCard: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: layout.borderRadiusSm,
    marginRight: spacing.md,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  fallbackPlus: {
    width: 14,
    height: 2,
    backgroundColor: '#FFFFFF',
  },
  fallbackDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#FFFFFF',
  },
});
