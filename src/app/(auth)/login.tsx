import React, { useState } from 'react';
import { StyleSheet, View, TextInput, useColorScheme, Dimensions, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { ThemedText } from '@/components/ui/ThemedText';
import { ThemedView } from '@/components/ui/ThemedView';
import { Button } from '@/components/ui/Button';
import { useAuthStore } from '@/stores/authStore';
import { colors } from '@/constants/colors';
import { spacing, layout } from '@/constants/spacing';
import { useUIStore } from '@/stores/uiStore';
import { SymbolView } from 'expo-symbols';

export default function LoginScreen() {
  const router = useRouter();
  const systemScheme = useColorScheme();
  const themeMode = useUIStore((state) => state.themeMode);
  const isDark = themeMode === 'system' ? systemScheme === 'dark' : themeMode === 'dark';
  const activeColors = isDark ? colors.dark : colors.light;

  const login = useAuthStore((state) => state.login);
  const [email, setEmail] = useState('demo@heyoy.com');
  const [name, setName] = useState('John Doe');
  const [loading, setLoading] = useState(false);
  const [showDeveloperMode, setShowDeveloperMode] = useState(false);

  const handleGoogleSignIn = async () => {
    setLoading(true);
    try {
      // Simulate Google Auth exchange
      await new Promise((resolve) => setTimeout(resolve, 1500));
      
      await login({
        email: email.trim() || 'demo@heyoy.com',
        name: name.trim() || 'John Doe',
        photoUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&h=150&q=80',
      });
      
      router.replace('/(tabs)');
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ThemedView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.container}
      >
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          {/* Top visual brand section */}
          <View style={styles.brandSection}>
            <View style={[styles.logoCircle, { backgroundColor: activeColors.primary }]}>
              <SymbolView
                name="heart.text.square.fill"
                size={40}
                tintColor="#FFFFFF"
                fallback={<View style={styles.fallbackLogo} />}
              />
            </View>
            <ThemedText type="display" weight="bold" style={styles.appName}>
              Heyoy
            </ThemedText>
            <ThemedText type="body" muted style={styles.tagline}>
              Your private visual memory vault.
            </ThemedText>
          </View>

          {/* Core Sign-in button */}
          <View style={styles.actionSection}>
            <Button
              title="Sign in with Google"
              variant="primary"
              loading={loading}
              onPress={handleGoogleSignIn}
              style={[styles.googleButton, { backgroundColor: activeColors.primary }]}
            />
            
            <ThemedText type="caption" muted style={styles.privacyText}>
              By signing in, you agree to secure your journal data locally and sync to your private Google Drive accounts.
            </ThemedText>
          </View>

          {/* Developer Mock login panel */}
          <View style={styles.devSection}>
            <Button
              title={showDeveloperMode ? "Hide Dev Mode" : "Show Developer Login"}
              variant="text"
              onPress={() => setShowDeveloperMode(!showDeveloperMode)}
            />

            {showDeveloperMode && (
              <View style={[styles.devPanel, { borderColor: activeColors.border }]}>
                <ThemedText type="caption" weight="medium" style={styles.devTitle}>
                  DEVELOPER CREDENTIALS SIMULATOR
                </ThemedText>
                
                <TextInput
                  style={[styles.input, { color: activeColors.text, borderColor: activeColors.border }]}
                  placeholder="Demo Email"
                  placeholderTextColor={activeColors.textMuted}
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                />

                <TextInput
                  style={[styles.input, { color: activeColors.text, borderColor: activeColors.border }]}
                  placeholder="Demo Display Name"
                  placeholderTextColor={activeColors.textMuted}
                  value={name}
                  onChangeText={setName}
                />
              </View>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ThemedView>
  );
}

const { height } = Dimensions.get('window');

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'space-between',
    paddingVertical: spacing.huge,
    paddingHorizontal: spacing.xl,
  },
  brandSection: {
    alignItems: 'center',
    marginTop: height * 0.1,
    gap: spacing.md,
  },
  logoCircle: {
    width: 90,
    height: 90,
    borderRadius: 45,
    justifyContent: 'center',
    alignItems: 'center',
    shadowOpacity: 0.15,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  fallbackLogo: {
    width: 20,
    height: 20,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
  },
  appName: {
    fontSize: 36,
    lineHeight: 42,
    letterSpacing: -0.5,
  },
  tagline: {
    textAlign: 'center',
  },
  actionSection: {
    gap: spacing.lg,
    marginVertical: spacing.xl,
  },
  googleButton: {
    height: 52,
    borderRadius: layout.borderRadiusLg,
  },
  privacyText: {
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: spacing.md,
  },
  devSection: {
    alignItems: 'center',
  },
  devPanel: {
    width: '100%',
    padding: spacing.md,
    borderWidth: 1,
    borderRadius: layout.borderRadiusMd,
    marginTop: spacing.md,
    gap: spacing.sm,
  },
  devTitle: {
    textAlign: 'center',
    marginBottom: spacing.xs,
  },
  input: {
    height: 40,
    borderWidth: 1,
    borderRadius: layout.borderRadiusSm,
    paddingHorizontal: spacing.md,
    fontSize: 14,
  },
});
