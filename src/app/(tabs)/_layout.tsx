import React from 'react';
import { Tabs } from 'expo-router';
import { useColorScheme, View, StyleSheet } from 'react-native';
import { colors } from '@/constants/colors';
import { useUIStore } from '@/stores/uiStore';
import { SymbolView } from 'expo-symbols';

export default function TabLayout() {
  const systemScheme = useColorScheme();
  const themeMode = useUIStore((state) => state.themeMode);
  const isDark = themeMode === 'system' ? systemScheme === 'dark' : themeMode === 'dark';
  const activeColors = isDark ? colors.dark : colors.light;

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: activeColors.tabIconSelected,
        tabBarInactiveTintColor: activeColors.tabIconDefault,
        headerShown: true,
        headerStyle: {
          backgroundColor: activeColors.surface,
          borderBottomWidth: 1,
          borderBottomColor: activeColors.border,
          elevation: 0,
          shadowOpacity: 0,
        },
        headerTitleStyle: {
          fontWeight: '700',
          fontSize: 20,
          color: activeColors.text,
        },
        tabBarStyle: {
          backgroundColor: activeColors.surface,
          borderTopColor: activeColors.border,
          borderTopWidth: 1,
          height: 60,
          paddingBottom: 8,
          paddingTop: 8,
          elevation: 0,
          shadowOpacity: 0,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Timeline',
          headerTitle: 'Memories',
          tabBarIcon: ({ color, focused }) => (
            <SymbolView
              name={focused ? 'doc.plaintext.fill' : 'doc.plaintext'}
              size={22}
              tintColor={color}
              fallback={<View style={[styles.fallbackIcon, { backgroundColor: color }]} />}
            />
          ),
        }}
      />
      
      <Tabs.Screen
        name="gallery"
        options={{
          title: 'Gallery',
          headerTitle: 'Gallery Grid',
          tabBarIcon: ({ color, focused }) => (
            <SymbolView
              name={focused ? 'square.grid.3x3.fill' : 'square.grid.3x3'}
              size={22}
              tintColor={color}
              fallback={<View style={[styles.fallbackIcon, { backgroundColor: color }]} />}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="settings"
        options={{
          title: 'Settings',
          headerTitle: 'Settings',
          tabBarIcon: ({ color, focused }) => (
            <SymbolView
              name={focused ? 'gearshape.fill' : 'gearshape'}
              size={22}
              tintColor={color}
              fallback={<View style={[styles.fallbackIcon, { backgroundColor: color }]} />}
            />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  fallbackIcon: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
});
