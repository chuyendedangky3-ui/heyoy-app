import React, { useState } from 'react';
import { StyleSheet, View, ScrollView, Switch, Alert, TouchableOpacity, useColorScheme, TextInput } from 'react-native';
import { useRouter } from 'expo-router';
import { ThemedText } from '@/components/ui/ThemedText';
import { ThemedView } from '@/components/ui/ThemedView';
import { Button } from '@/components/ui/Button';
import { useAuthStore } from '@/stores/authStore';
import { useDriveStore } from '@/stores/driveStore';
import { useUploadStore } from '@/stores/uploadStore';
import { useUIStore, ThemeMode } from '@/stores/uiStore';
import { spacing, layout } from '@/constants/spacing';
import { colors } from '@/constants/colors';
import { SymbolView } from 'expo-symbols';

export default function SettingsScreen() {
  const router = useRouter();
  const systemScheme = useColorScheme();
  
  const { user, logout } = useAuthStore();
  const { themeMode, setThemeMode } = useUIStore();
  const { accounts, setAccountActive, removeAccount, addAccount, changeAccountPriority, updateAllQuotas } = useDriveStore();
  const { isWorkerRunning, retryFailed, activeUploads } = useUploadStore();

  const isDark = themeMode === 'system' ? systemScheme === 'dark' : themeMode === 'dark';
  const activeColors = isDark ? colors.dark : colors.light;

  // Drive account mock add state
  const [showAddMockDrive, setShowAddMockDrive] = useState(false);
  const [mockEmail, setMockEmail] = useState('');
  const [mockName, setMockName] = useState('');

  const handleLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: logout },
    ]);
  };

  const handleToggleAccount = async (id: string, currentStatus: boolean) => {
    await setAccountActive(id, !currentStatus);
  };

  const handleRemoveAccount = (id: string, email: string) => {
    Alert.alert('Disconnect Account', `Disconnect Google Drive account ${email}?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Disconnect', style: 'destructive', onPress: () => removeAccount(id) },
    ]);
  };

  const handleAddMockDriveAccount = async () => {
    if (!mockEmail.trim()) {
      alert('Please enter an email.');
      return;
    }
    
    try {
      const email = mockEmail.trim().toLowerCase();
      const displayName = mockName.trim() || 'Drive Backup';
      
      // Setup typical token values
      const mockTokens = {
        accessToken: 'mock_access_token_' + Date.now(),
        refreshToken: 'mock_refresh_token_' + Date.now(),
        expiresIn: 3600,
      };

      await addAccount(email, displayName, {
        accessToken: mockTokens.accessToken,
        refreshToken: mockTokens.refreshToken,
        expiresAt: Date.now() + mockTokens.expiresIn * 1000,
      });

      setMockEmail('');
      setMockName('');
      setShowAddMockDrive(false);
      Alert.alert('Account Added', `Connected ${email} successfully. Initial storage simulated.`, [
        { text: 'OK' }
      ]);
    } catch (e: any) {
      alert(e.message);
    }
  };

  // Quota bar formatter helper
  const renderQuotaBar = (used = 0, total = 0) => {
    if (total === 0) return null;
    const ratio = used / total;
    const percentage = Math.round(ratio * 100);
    const gbUsed = (used / (1024 * 1024 * 1024)).toFixed(1);
    const gbTotal = (total / (1024 * 1024 * 1024)).toFixed(0);

    return (
      <View style={styles.quotaContainer}>
        <View style={styles.quotaHeader}>
          <ThemedText type="caption" muted>
            Storage: {percentage}% Used ({gbUsed} GB of {gbTotal} GB)
          </ThemedText>
        </View>
        <View style={[styles.progressBarBg, { backgroundColor: isDark ? activeColors.border : '#E5E7EB' }]}>
          <View
            style={[
              styles.progressBarFill,
              {
                width: `${percentage}%`,
                backgroundColor: ratio > 0.9 ? activeColors.error : ratio > 0.75 ? activeColors.warning : activeColors.success,
              },
            ]}
          />
        </View>
      </View>
    );
  };

  const handlePriorityUp = async (index: number) => {
    if (index === 0) return;
    const itemA = accounts[index];
    const itemB = accounts[index - 1];
    await changeAccountPriority(itemA.id, index - 1);
    await changeAccountPriority(itemB.id, index);
  };

  const handlePriorityDown = async (index: number) => {
    if (index === accounts.length - 1) return;
    const itemA = accounts[index];
    const itemB = accounts[index + 1];
    await changeAccountPriority(itemA.id, index + 1);
    await changeAccountPriority(itemB.id, index);
  };

  return (
    <ThemedView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        
        {/* 1. User Profile Section */}
        {user && (
          <View style={[styles.profileCard, { backgroundColor: activeColors.surface, borderColor: activeColors.border }]}>
            <View style={[styles.avatarCircle, { backgroundColor: activeColors.primary }]}>
              <SymbolView name="person.fill" size={32} tintColor="#FFFFFF" />
            </View>
            <View style={styles.profileDetails}>
              <ThemedText type="heading" weight="semiBold">
                {user.name || 'User Profile'}
              </ThemedText>
              <ThemedText type="body" muted>
                {user.email}
              </ThemedText>
            </View>
            <TouchableOpacity onPress={handleLogout} style={styles.logoutBtn}>
              <SymbolView name="rectangle.portrait.and.arrow.right" size={20} tintColor={activeColors.error} />
            </TouchableOpacity>
          </View>
        )}

        {/* 2. Theme Settings */}
        <View style={styles.section}>
          <ThemedText type="heading" weight="semiBold" style={styles.sectionTitle}>
            Appearance
          </ThemedText>
          <View style={[styles.settingsList, { backgroundColor: activeColors.surface, borderColor: activeColors.border }]}>
            {(['system', 'light', 'dark'] as ThemeMode[]).map((mode) => (
              <TouchableOpacity
                key={mode}
                onPress={() => setThemeMode(mode)}
                style={[
                  styles.settingsRow,
                  { borderBottomColor: activeColors.border },
                ]}
              >
                <ThemedText type="body" style={{ textTransform: 'capitalize' }}>
                  {mode} Mode
                </ThemedText>
                {themeMode === mode && (
                  <SymbolView name="checkmark" size={18} tintColor={activeColors.primary} />
                )}
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* 3. Google Drive Accounts Management */}
        <View style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <ThemedText type="heading" weight="semiBold">
              Google Drive Cloud Accounts
            </ThemedText>
            {accounts.length > 0 && (
              <TouchableOpacity onPress={updateAllQuotas}>
                <SymbolView name="arrow.clockwise" size={16} tintColor={activeColors.primary} />
              </TouchableOpacity>
            )}
          </View>

          {accounts.length === 0 ? (
            <View style={[styles.emptyDriveContainer, { borderColor: activeColors.border }]}>
              <SymbolView name="cloud.fill" size={36} tintColor={activeColors.textMuted} style={{ marginBottom: spacing.xs }} />
              <ThemedText type="caption" muted style={{ textAlign: 'center', marginBottom: spacing.md }}>
                No Google Drive accounts connected. Add an account to sync journal media.
              </ThemedText>
              <Button title="Connect Drive Account" variant="outline" onPress={() => setShowAddMockDrive(true)} />
            </View>
          ) : (
            <View style={styles.accountsContainer}>
              {accounts.map((acc, index) => (
                <View
                  key={acc.id}
                  style={[
                    styles.accountCard,
                    { backgroundColor: activeColors.surface, borderColor: activeColors.border },
                  ]}
                >
                  <View style={styles.accountCardHeader}>
                    <View>
                      <ThemedText type="body" weight="semiBold">
                        {acc.displayName || 'Backup Account'}
                      </ThemedText>
                      <ThemedText type="caption" muted>
                        {acc.email} (Priority {index + 1})
                      </ThemedText>
                    </View>
                    
                    <View style={styles.accountCardActions}>
                      {/* Priority Controls */}
                      <TouchableOpacity onPress={() => handlePriorityUp(index)} disabled={index === 0} style={styles.iconActionBtn}>
                        <SymbolView name="chevron.up" size={16} tintColor={index === 0 ? activeColors.textMuted + '40' : activeColors.primary} />
                      </TouchableOpacity>
                      
                      <TouchableOpacity onPress={() => handlePriorityDown(index)} disabled={index === accounts.length - 1} style={styles.iconActionBtn}>
                        <SymbolView name="chevron.down" size={16} tintColor={index === accounts.length - 1 ? activeColors.textMuted + '40' : activeColors.primary} />
                      </TouchableOpacity>

                      {/* Active toggle */}
                      <Switch
                        value={acc.isActive}
                        onValueChange={() => handleToggleAccount(acc.id, acc.isActive)}
                        trackColor={{ true: activeColors.primary }}
                      />

                      {/* Delete account */}
                      <TouchableOpacity onPress={() => handleRemoveAccount(acc.id, acc.email)} style={styles.iconActionBtn}>
                        <SymbolView name="trash.fill" size={16} tintColor={activeColors.error} />
                      </TouchableOpacity>
                    </View>
                  </View>

                  {/* Simulated Storage quota */}
                  {renderQuotaBar(acc.storageUsed, acc.storageTotal)}
                </View>
              ))}

              <Button title="Add Another Drive Account" variant="outline" onPress={() => setShowAddMockDrive(true)} />
            </View>
          )}

          {/* Add Mock Drive account overlay */}
          {showAddMockDrive && (
            <View style={[styles.devPanel, { borderColor: activeColors.border, backgroundColor: activeColors.surfaceAlt }]}>
              <ThemedText type="caption" weight="bold" style={styles.devPanelTitle}>
                SIMULATED DRIVE ACCOUNT AUTHENTICATOR
              </ThemedText>

              <TextInput
                style={[styles.input, { color: activeColors.text, borderColor: activeColors.border, backgroundColor: activeColors.surface }]}
                placeholder="Google Drive Email"
                placeholderTextColor={activeColors.textMuted}
                value={mockEmail}
                onChangeText={setMockEmail}
                autoCapitalize="none"
                keyboardType="email-address"
              />

              <TextInput
                style={[styles.input, { color: activeColors.text, borderColor: activeColors.border, backgroundColor: activeColors.surface }]}
                placeholder="Account Label (e.g. Personal Drive)"
                placeholderTextColor={activeColors.textMuted}
                value={mockName}
                onChangeText={setMockName}
              />

              <View style={styles.devPanelRow}>
                <Button title="Cancel" variant="text" onPress={() => setShowAddMockDrive(false)} />
                <Button title="Authorize" variant="primary" onPress={handleAddMockDriveAccount} />
              </View>
            </View>
          )}
        </View>

        {/* 4. Upload Queue Status Details */}
        <View style={styles.section}>
          <ThemedText type="heading" weight="semiBold" style={styles.sectionTitle}>
            Backup Queue Metrics
          </ThemedText>
          <View
            style={[
              styles.infoCard,
              { backgroundColor: activeColors.surface, borderColor: activeColors.border },
            ]}
          >
            <View style={styles.infoRow}>
              <ThemedText type="body" muted>
                Queue Status:
              </ThemedText>
              <ThemedText type="body" weight="medium" color={isWorkerRunning ? activeColors.success : activeColors.textMuted}>
                {isWorkerRunning ? 'Uploading Active' : 'Idle'}
              </ThemedText>
            </View>
            
            <View style={styles.infoRow}>
              <TabCountItem label="Active uploads" count={Object.keys(activeUploads).length} />
            </View>

            <Button
              title="Force Sync / Retry Failed"
              variant="secondary"
              onPress={retryFailed}
              style={{ marginTop: spacing.md }}
            />
          </View>
        </View>

      </ScrollView>
    </ThemedView>
  );
}

function TabCountItem({ label, count }: { label: string; count: number }) {
  return (
    <View style={styles.countRow}>
      <ThemedText type="body" muted>{label}</ThemedText>
      <ThemedText type="body" weight="bold">{count}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.lg,
    paddingBottom: 40,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.lg,
    borderRadius: layout.borderRadiusXl,
    borderWidth: 1,
    marginBottom: spacing.xl,
  },
  avatarCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileDetails: {
    flex: 1,
    marginLeft: spacing.lg,
  },
  logoutBtn: {
    padding: spacing.sm,
  },
  section: {
    marginBottom: spacing.xl,
  },
  sectionTitle: {
    marginBottom: spacing.md,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  settingsList: {
    borderRadius: layout.borderRadiusLg,
    borderWidth: 1,
    overflow: 'hidden',
  },
  settingsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
  },
  emptyDriveContainer: {
    padding: spacing.xl,
    borderRadius: layout.borderRadiusLg,
    borderWidth: 1,
    borderStyle: 'dashed',
    alignItems: 'center',
  },
  accountsContainer: {
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  accountCard: {
    borderRadius: layout.borderRadiusLg,
    borderWidth: 1,
    padding: spacing.md,
  },
  accountCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  accountCardActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  iconActionBtn: {
    padding: spacing.xs,
  },
  quotaContainer: {
    marginTop: spacing.sm,
  },
  quotaHeader: {
    marginBottom: 4,
  },
  progressBarBg: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  devPanel: {
    borderWidth: 1,
    borderRadius: layout.borderRadiusLg,
    padding: spacing.lg,
    marginTop: spacing.md,
    gap: spacing.md,
  },
  devPanelTitle: {
    textAlign: 'center',
  },
  devPanelRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.md,
  },
  input: {
    height: 44,
    borderWidth: 1,
    borderRadius: layout.borderRadiusMd,
    paddingHorizontal: spacing.md,
    fontSize: 14,
  },
  infoCard: {
    borderRadius: layout.borderRadiusLg,
    borderWidth: 1,
    padding: spacing.lg,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  countRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
  },
});
