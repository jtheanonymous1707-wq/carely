import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Switch, Alert, Linking, Image, ActivityIndicator, Platform, Modal } from 'react-native';
import { Colors, Spacing, BorderRadius, FontSize, FontWeight, Shadows } from '../../constants/theme';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../../context/AuthContext';
import { useFamily } from '../../context/FamilyContext';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system';
import { Image as ExpoImage } from 'expo-image';
import RNDateTimePicker from '@react-native-community/datetimepicker';
import { getSettings, saveSettings, UserSettings } from '../../services/settingsService';
import { exportAllUserData } from '../../services/dataExportService';
import { supabase } from '../../services/supabase';
import { registerForPushNotificationsAsync, removePushToken } from '../../services/pushNotificationService';

// Helper to format time (e.g., "8:00 AM")
const formatTime = (ms: number) => {
    return new Date(ms).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
};

export default function SettingsScreen() {
    const navigation = useNavigation<any>();
    const insets = useSafeAreaInsets();
    const { user, deleteAccount, signOut } = useAuth();
    const { family, leaveFamily } = useFamily();

    const [settings, setSettings] = useState<UserSettings | null>(null);
    const [loading, setLoading] = useState(true);
    const [exporting, setExporting] = useState(false);

    // Time picker state
    const [showPicker, setShowPicker] = useState(false);
    const [pickerMode, setPickerMode] = useState<'breakfast' | 'lunch' | 'dinner'>('breakfast');
    const [tempDate, setTempDate] = useState(new Date());

    const loadSettings = async () => {
        const data = await getSettings();
        setSettings(data);
        setLoading(false);
    };

    useFocusEffect(
        useCallback(() => {
            loadSettings();
        }, [])
    );

    const updateSetting = async (key: keyof UserSettings, value: any) => {
        if (!settings) {return;}
        const newSettings = { ...settings, [key]: value };
        setSettings(newSettings);
        await saveSettings(newSettings);
    };

    const handleTimeChange = (event: any, selectedDate?: Date) => {
        if (Platform.OS === 'android') {setShowPicker(false);}

        if (selectedDate) {
            const timeMs = selectedDate.getTime();
            if (pickerMode === 'breakfast') {updateSetting('breakfastTime', timeMs);}
            if (pickerMode === 'lunch') {updateSetting('lunchTime', timeMs);}
            if (pickerMode === 'dinner') {updateSetting('dinnerTime', timeMs);}
        }
    };

    const openTimePicker = (mode: 'breakfast' | 'lunch' | 'dinner') => {
        if (!settings) {return;}

        const currentMs = mode === 'breakfast' ? settings.breakfastTime :
            mode === 'lunch' ? settings.lunchTime : settings.dinnerTime;

        setTempDate(new Date(currentMs));
        setPickerMode(mode);
        setShowPicker(true);
    };

    const handleExportData = async () => {
        if (!user) {return;}

        try {
            setExporting(true);

            // 1. Gather all data
            const exportData = await exportAllUserData(user.id);

            // 2. Prepare file
            const fileName = `carelysis_export_${new Date().toISOString().split('T')[0]}.json`;
            const docDir = (FileSystem as any).documentDirectory;
            if (!docDir) {throw new Error('Device storage not available');}
            const fileUri = docDir + fileName;

            await FileSystem.writeAsStringAsync(fileUri, JSON.stringify(exportData, null, 2));

            // 3. Share file
            if (await Sharing.isAvailableAsync()) {
                await Sharing.shareAsync(fileUri, {
                    mimeType: 'application/json',
                    dialogTitle: 'Export Carelysis Data',
                    UTI: 'public.json', // helps iOS recognize it
                });
            } else {
                Alert.alert('Error', 'Sharing is not available on this device');
            }
        } catch (e: any) {
            console.error(e);
            Alert.alert('Export Failed', 'There was an error exporting your data. Please try again later.');
        } finally {
            setExporting(false);
        }
    };

    const handleClearCache = async () => {
        Alert.alert(
            'Clear Cache',
            'This will clear stored images and temporary files. You will not lose any data.',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Clear',
                    onPress: async () => {
                        try {
                            await ExpoImage.clearDiskCache();
                            await ExpoImage.clearMemoryCache();
                            Alert.alert('Success', 'Cache cleared successfully');
                        } catch (e) {
                            console.error(e);
                        }
                    },
                },
            ]
        );
    };

    const handleLeaveFamily = () => {
        Alert.alert(
            'Leave Family',
            'Are you sure you want to leave your family group? You will lose access to shared data.',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Leave',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await leaveFamily();
                            navigation.goBack();
                        } catch (e: any) {
                            Alert.alert('Error', e.message);
                        }
                    },
                },
            ]
        );
    };

    const handleDeleteAccount = () => {
        Alert.alert(
            'Delete Account',
            'Are you sure you want to delete your account? This action cannot be undone and all your data will be permanently lost.',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await deleteAccount();
                            // AuthContext handles redirect
                        } catch (error: any) {
                            Alert.alert('Error', error.message);
                        }
                    },
                },
            ]
        );
    };

    if (loading || !settings) {
        return (
            <View style={[styles.container, styles.center]}>
                <ActivityIndicator size="large" color={Colors.primary} />
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <View style={[styles.header, { paddingTop: insets.top + Spacing.sm }]}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color={Colors.textPrimary} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Settings</Text>
                <View style={{ width: 40 }} />
            </View>

            <ScrollView contentContainerStyle={styles.scrollContent}>

                {/* Notifications */}
                <View style={styles.section}>
                    <Text style={styles.sectionHeader}>NOTIFICATIONS</Text>

                    <View style={styles.card}>
                        {/* Meal Logging */}
                        <View style={styles.settingRow}>
                            <View style={styles.settingContent}>
                                <Text style={styles.settingLabel}>Meal Logging Reminders</Text>
                                <Text style={styles.settingDesc}>Get reminded to log meals</Text>
                            </View>
                            <Switch
                                trackColor={{ false: '#E9E9EA', true: '#34C759' }}
                                thumbColor={'#FFFFFF'}
                                ios_backgroundColor="#E9E9EA"
                                value={settings.mealLoggingReminder}
                                onValueChange={(val) => updateSetting('mealLoggingReminder', val)}
                            />
                        </View>

                        {/* Push Notifications */}
                        <View style={[styles.settingRow, { borderBottomWidth: 0 }]}>
                            <View style={styles.settingContent}>
                                <Text style={styles.settingLabel}>Push Notifications</Text>
                                <Text style={styles.settingDesc}>Receive alerts on this device</Text>
                            </View>
                            <Switch
                                trackColor={{ false: '#E9E9EA', true: '#34C759' }}
                                thumbColor={'#FFFFFF'}
                                ios_backgroundColor="#E9E9EA"
                                value={settings.pushNotificationsEnabled}
                                onValueChange={async (val) => {
                                    updateSetting('pushNotificationsEnabled', val);
                                    if (val) {
                                        if (user) {await registerForPushNotificationsAsync(user.id);}
                                    } else {
                                        if (user) {await removePushToken(user.id);}
                                    }
                                }}
                            />
                        </View>

                        {/* Time Pickers (Indented) */}
                        {settings.mealLoggingReminder && (
                            <View style={styles.timePickerContainer}>
                                <View style={styles.verticalLine} />
                                <View style={styles.timePickerContent}>
                                    <TouchableOpacity style={styles.timeRow} onPress={() => openTimePicker('breakfast')}>
                                        <Text style={styles.timeLabel}>Breakfast</Text>
                                        <Text style={styles.timeValue}>{formatTime(settings.breakfastTime)}</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity style={styles.timeRow} onPress={() => openTimePicker('lunch')}>
                                        <Text style={styles.timeLabel}>Lunch</Text>
                                        <Text style={styles.timeValue}>{formatTime(settings.lunchTime)}</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity style={[styles.timeRow, { marginBottom: 0 }]} onPress={() => openTimePicker('dinner')}>
                                        <Text style={styles.timeLabel}>Dinner</Text>
                                        <Text style={styles.timeValue}>{formatTime(settings.dinnerTime)}</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        )}

                        {/* Leaderboard Updates */}
                        <View style={[styles.settingRow, { borderTopWidth: 1, borderTopColor: Colors.border, marginTop: Spacing.sm }]}>
                            <View style={styles.settingContent}>
                                <Text style={styles.settingLabel}>Leaderboard Updates</Text>
                                <Text style={styles.settingDesc}>Weekly ranking summary</Text>
                            </View>
                            <Switch
                                trackColor={{ false: '#E9E9EA', true: '#34C759' }}
                                thumbColor={'#FFFFFF'}
                                ios_backgroundColor="#E9E9EA"
                                value={settings.leaderboardNotification}
                                onValueChange={(val) => updateSetting('leaderboardNotification', val)}
                            />
                        </View>
                    </View>
                </View>

                {/* Account */}
                <View style={styles.section}>
                    <Text style={styles.sectionHeader}>ACCOUNT</Text>
                    <View style={styles.card}>
                        <TouchableOpacity style={styles.settingRow} onPress={() => navigation.navigate('ChangePassword')}>
                            <Text style={styles.settingLabel}>Change Password</Text>
                            <Ionicons name="chevron-forward" size={20} color="#C7C7CC" />
                        </TouchableOpacity>

                        <TouchableOpacity style={[styles.settingRow, { borderTopWidth: 1, borderTopColor: '#F2F2F7' }]} onPress={() => navigation.navigate('BlockedUsers')}>
                            <Text style={styles.settingLabel}>Manage Blocked Users</Text>
                            <Ionicons name="chevron-forward" size={20} color="#C7C7CC" />
                        </TouchableOpacity>

                        {family && (
                            <TouchableOpacity style={[styles.settingRow, { borderTopWidth: 1, borderTopColor: '#F2F2F7' }]} onPress={handleLeaveFamily}>
                                <Text style={styles.settingLabel}>Leave Family</Text>
                                <Ionicons name="chevron-forward" size={20} color="#C7C7CC" />
                            </TouchableOpacity>
                        )}

                        <TouchableOpacity style={[styles.settingRow, { borderTopWidth: 1, borderTopColor: '#F2F2F7' }]} onPress={signOut}>
                            <Text style={styles.settingLabel}>Sign Out</Text>
                            <Ionicons name="log-out-outline" size={20} color="#C7C7CC" />
                        </TouchableOpacity>
                    </View>
                </View>

                {/* Data Management */}
                <View style={styles.section}>
                    <Text style={styles.sectionHeader}>DATA MANAGEMENT</Text>
                    <View style={styles.card}>
                        <TouchableOpacity style={styles.settingRow} onPress={handleExportData} disabled={exporting}>
                            <View style={styles.settingContent}>
                                <Text style={styles.settingLabel}>Export Data</Text>
                                <Text style={styles.settingDesc}>Download your food logs as JSON</Text>
                            </View>
                            {exporting ? <ActivityIndicator size="small" /> : <Ionicons name="download-outline" size={20} color="#C7C7CC" />}
                        </TouchableOpacity>

                        <TouchableOpacity style={[styles.settingRow, { borderTopWidth: 1, borderTopColor: '#F2F2F7' }]} onPress={handleClearCache}>
                            <View style={styles.settingContent}>
                                <Text style={styles.settingLabel}>Clear Cache</Text>
                                <Text style={styles.settingDesc}>Free up space on your device</Text>
                            </View>
                            <Ionicons name="trash-outline" size={20} color="#C7C7CC" />
                        </TouchableOpacity>
                    </View>
                </View>

                {/* Legal & About */}
                <View style={styles.section}>
                    <Text style={styles.sectionHeader}>ABOUT</Text>
                    <View style={styles.card}>
                        <TouchableOpacity style={styles.settingRow} onPress={() => Linking.openURL('https://carelysis.tech/privacy-policy')}>
                            <Text style={styles.settingLabel}>Privacy Policy</Text>
                            <Ionicons name="chevron-forward" size={20} color="#C7C7CC" />
                        </TouchableOpacity>

                        <TouchableOpacity style={[styles.settingRow, { borderTopWidth: 1, borderTopColor: '#F2F2F7' }]} onPress={() => Linking.openURL('https://carelysis.tech/terms')}>
                            <Text style={styles.settingLabel}>Terms of Service</Text>
                            <Ionicons name="open-outline" size={20} color="#C7C7CC" />
                        </TouchableOpacity>

                        <TouchableOpacity style={[styles.settingRow, { borderTopWidth: 1, borderTopColor: '#F2F2F7' }]} onPress={() => Linking.openURL('mailto:support@carelysis.tech')}>
                            <Text style={styles.settingLabel}>Contact Support</Text>
                            <Ionicons name="mail-outline" size={20} color="#C7C7CC" />
                        </TouchableOpacity>

                        <View style={[styles.settingRow, { borderTopWidth: 1, borderTopColor: '#F2F2F7' }]}>
                            <Text style={styles.settingLabel}>Version</Text>
                            <Text style={styles.settingValue}>1.0.0 (Build 1)</Text>
                        </View>
                    </View>
                </View>

                {/* Danger Zone */}
                <View style={styles.section}>
                    <Text style={[styles.sectionHeader, { color: Colors.error }]}>DANGER ZONE</Text>
                    <View style={styles.card}>
                        <TouchableOpacity
                            style={styles.settingRow}
                            onPress={handleDeleteAccount}
                        >
                            <Text style={[styles.settingLabel, { color: Colors.error }]}>Delete Account</Text>
                            <Ionicons name="trash" size={20} color={Colors.error} />
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[styles.settingRow, { borderTopWidth: 1, borderTopColor: '#F2F2F7', marginTop: Spacing.sm }]}
                            onPress={() => Linking.openURL('https://carelysis.tech/account-delete')}
                        >
                            <View style={styles.settingContent}>
                                <Text style={styles.settingLabel}>Request Account Deletion</Text>
                                <Text style={styles.settingDesc}>Alternative way to request data removal</Text>
                            </View>
                            <Ionicons name="open-outline" size={20} color="#C7C7CC" />
                        </TouchableOpacity>
                    </View>
                </View>

                <View style={styles.footer}>
                    <Text style={styles.footerText}>Carelysis © 2026</Text>
                </View>

            </ScrollView>

            {/* Time Picker Modal (Platform specific handling mostly done by component) */}
            {Platform.OS === 'android' && showPicker && (
                <RNDateTimePicker
                    value={tempDate}
                    mode="time"
                    display="default"
                    onChange={handleTimeChange}
                />
            )}

            {/* iOS specific modal wrapper for picker if needed, but default modal often enough */}
            {Platform.OS === 'ios' && showPicker && (
                <Modal
                    transparent={true}
                    animationType="fade"
                    visible={showPicker}
                    onRequestClose={() => setShowPicker(false)}
                >
                    <View style={styles.iosPickerOverlay}>
                        <View style={styles.iosPickerContainer}>
                            <View style={styles.iosPickerHeader}>
                                <TouchableOpacity onPress={() => setShowPicker(false)}>
                                    <Text style={styles.iosPickerCancel}>Cancel</Text>
                                </TouchableOpacity>
                                <Text style={styles.iosPickerTitle}>Set {pickerMode} time</Text>
                                <TouchableOpacity onPress={() => {
                                    handleTimeChange({}, tempDate);
                                    setShowPicker(false);
                                }}>
                                    <Text style={styles.iosPickerDone}>Done</Text>
                                </TouchableOpacity>
                            </View>
                            <RNDateTimePicker
                                value={tempDate}
                                mode="time"
                                display="spinner"
                                onChange={(_, date) => date && setTempDate(date)}
                                style={{ height: 200 }}
                                textColor={Colors.textPrimary}
                                themeVariant="light"
                            />
                        </View>
                    </View>
                </Modal>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.background },
    center: { justifyContent: 'center', alignItems: 'center' },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: Spacing.xl,
        paddingBottom: Spacing.lg,
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
        backgroundColor: Colors.surface,
    },
    backButton: { padding: 4 },
    headerTitle: { fontSize: FontSize.lg, fontWeight: FontWeight.bold, color: Colors.textPrimary },
    scrollContent: { paddingVertical: Spacing.xl },
    section: { marginBottom: Spacing.xxl },
    sectionHeader: {
        fontSize: FontSize.xs,
        fontWeight: '600',
        color: '#8A8A8E', // iOS section header gray
        textTransform: 'uppercase',
        letterSpacing: 0.5,
        marginLeft: Spacing.xl,
        marginBottom: Spacing.sm,
    },
    card: {
        backgroundColor: '#FFFFFF',
        borderRadius: 20,
        marginHorizontal: Spacing.lg,
        paddingVertical: Spacing.lg,
        paddingHorizontal: Spacing.lg,
        ...Shadows.sm,
    },
    settingRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: Spacing.sm + 4,
    },
    settingContent: { flex: 1, marginRight: Spacing.md },
    settingLabel: {
        fontSize: 17,
        fontWeight: '600',
        color: '#1C1C1E',
        marginBottom: 2,
    },
    settingDesc: {
        fontSize: 13,
        color: '#8A8A8E',
    },
    settingValue: {
        fontSize: 17,
        color: '#8A8A8E',
    },
    timePickerContainer: {
        flexDirection: 'row',
        marginTop: Spacing.xs,
        marginBottom: Spacing.md,
        paddingLeft: Spacing.sm,
    },
    verticalLine: {
        width: 2,
        backgroundColor: '#F2F2F7',
        marginRight: Spacing.lg,
        borderRadius: 1,
    },
    timePickerContent: {
        flex: 1,
    },
    timeRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    timeLabel: {
        fontSize: 15,
        color: '#3A3A3C',
        fontWeight: '500',
    },
    timeValue: {
        fontSize: 15,
        color: '#34C759', // Green color
        fontWeight: '700',
    },

    footer: { padding: Spacing.xl, alignItems: 'center' },
    footerText: { fontSize: FontSize.xs, color: Colors.textMuted },

    // iOS Picker Styles
    iosPickerOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.4)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    iosPickerContainer: {
        backgroundColor: Colors.surface,
        borderRadius: BorderRadius.xl,
        paddingBottom: Spacing.lg,
        width: '85%',
        ...Shadows.lg,
    },
    iosPickerHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: Spacing.md,
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
    },
    iosPickerTitle: { fontWeight: FontWeight.bold, fontSize: FontSize.md },
    iosPickerDone: { color: Colors.primary, fontWeight: FontWeight.bold, fontSize: FontSize.md },
    iosPickerCancel: { color: Colors.textMuted, fontSize: FontSize.md },
});
