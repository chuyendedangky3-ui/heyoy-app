import React from 'react';
import { View, StyleSheet, TouchableOpacity, Dimensions } from 'react-native';
import { Image } from 'expo-image';
import { ThemedText } from '../ui/ThemedText';
import { MediaFile } from '@/types/media';
import { layout, spacing } from '@/constants/spacing';
import { SymbolView } from 'expo-symbols';

interface MediaGridProps {
  media: MediaFile[];
  onPressItem?: (index: number) => void;
  maxVisible?: number;
}

export function MediaGrid({ media, onPressItem, maxVisible = 4 }: MediaGridProps) {
  if (!media || media.length === 0) return null;

  const count = media.length;
  const visibleMedia = media.slice(0, maxVisible);
  const remainingCount = count - maxVisible;

  const handlePress = (index: number) => {
    if (onPressItem) onPressItem(index);
  };

  const renderMediaItem = (item: MediaFile, index: number, style: any, isLast = false) => {
    const isVideo = item.type === 'video';

    return (
      <TouchableOpacity
        key={item.id}
        activeOpacity={onPressItem ? 0.9 : 1.0}
        onPress={() => handlePress(index)}
        style={[styles.itemContainer, style]}
      >
        <Image
          source={{ uri: item.localPath }}
          style={styles.image}
          contentFit="cover"
          transition={200}
        />
        
        {/* Play Icon overlay for Videos */}
        {isVideo && (
          <View style={styles.playOverlay}>
            <SymbolView
              name="play.fill"
              size={24}
              tintColor="#FFFFFF"
              fallback={<View style={styles.playBackup} />}
            />
          </View>
        )}

        {/* More items overlay */}
        {isLast && remainingCount > 0 && (
          <View style={styles.remainingOverlay}>
            <ThemedText type="heading" weight="bold" style={styles.remainingText}>
              +{remainingCount}
            </ThemedText>
          </View>
        )}
      </TouchableOpacity>
    );
  };

  // 1 Item: Full card aspect ratio
  if (count === 1) {
    return (
      <View style={[styles.container, { height: 300 }]}>
        {renderMediaItem(media[0], 0, styles.full)}
      </View>
    );
  }

  // 2 Items: Side by side
  if (count === 2) {
    return (
      <View style={[styles.container, styles.row, { height: 200 }]}>
        {renderMediaItem(media[0], 0, styles.half)}
        <View style={styles.divider} />
        {renderMediaItem(media[1], 1, styles.half)}
      </View>
    );
  }

  // 3 Items: 1 Large Left, 2 Stacked Right
  if (count === 3) {
    return (
      <View style={[styles.container, styles.row, { height: 260 }]}>
        {renderMediaItem(media[0], 0, styles.twoThirds)}
        <View style={styles.divider} />
        <View style={styles.columnStacked}>
          {renderMediaItem(media[1], 1, styles.stackedItem)}
          <View style={styles.divider} />
          {renderMediaItem(media[2], 2, styles.stackedItem)}
        </View>
      </View>
    );
  }

  // 4 or more items: 1 Large Left, 3 Stacked Right
  return (
    <View style={[styles.container, styles.row, { height: 280 }]}>
      {renderMediaItem(media[0], 0, styles.twoThirds)}
      <View style={styles.divider} />
      <View style={styles.columnStacked}>
        {renderMediaItem(media[1], 1, styles.stackedThird)}
        <View style={styles.divider} />
        {renderMediaItem(media[2], 2, styles.stackedThird)}
        <View style={styles.divider} />
        {renderMediaItem(media[3], 3, styles.stackedThird, true)}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    borderRadius: layout.borderRadiusLg,
    overflow: 'hidden',
    backgroundColor: '#00000010',
  },
  row: {
    flexDirection: 'row',
  },
  divider: {
    width: 2,
    height: '100%',
    backgroundColor: 'transparent', // gap spacing handled by margin if needed, but solid borders look cleaner
  },
  itemContainer: {
    position: 'relative',
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  full: {
    width: '100%',
    height: '100%',
  },
  half: {
    flex: 1,
    height: '100%',
  },
  twoThirds: {
    flex: 2,
    height: '100%',
  },
  columnStacked: {
    flex: 1,
    height: '100%',
  },
  stackedItem: {
    flex: 1,
    width: '100%',
  },
  stackedThird: {
    flex: 1,
    width: '100%',
  },
  playOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: '#00000030',
    justifyContent: 'center',
    alignItems: 'center',
  },
  playBackup: {
    width: 0,
    height: 0,
    backgroundColor: 'transparent',
    borderStyle: 'solid',
    borderLeftWidth: 16,
    borderRightWidth: 0,
    borderBottomWidth: 10,
    borderTopWidth: 10,
    borderLeftColor: '#FFFFFF',
    borderRightColor: 'transparent',
    borderBottomColor: 'transparent',
    borderTopColor: 'transparent',
  },
  remainingOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: '#00000080',
    justifyContent: 'center',
    alignItems: 'center',
  },
  remainingText: {
    color: '#FFFFFF',
  },
});
