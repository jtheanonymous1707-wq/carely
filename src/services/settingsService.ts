import AsyncStorage from '@react-native-async-storage/async-storage';

const SETTINGS_KEY = 'carelysis_user_settings';

export interface UserSettings {
    mealLoggingReminder: boolean;
    pushNotificationsEnabled: boolean; // Global toggle
    leaderboardNotification: boolean;
    breakfastTime: number; // millisecond timestamp (only time part matters)
    lunchTime: number;
    dinnerTime: number;
}

const DEFAULT_SETTINGS: UserSettings = {
    mealLoggingReminder: true,
    pushNotificationsEnabled: true,
    leaderboardNotification: false,
    // Default times: 8:00 AM, 12:30 PM, 7:00 PM
    breakfastTime: new Date().setHours(8, 0, 0, 0),
    lunchTime: new Date().setHours(12, 30, 0, 0),
    dinnerTime: new Date().setHours(19, 0, 0, 0),
};

export const getSettings = async (): Promise<UserSettings> => {
    try {
        const jsonValue = await AsyncStorage.getItem(SETTINGS_KEY);
        if (jsonValue != null) {
            const parsed = JSON.parse(jsonValue);
            return {
                ...DEFAULT_SETTINGS, // Ensure new keys are populated if missing
                ...parsed,
            };
        }
        return DEFAULT_SETTINGS;
    } catch (e) {
        console.error('Failed to load settings:', e);
        return DEFAULT_SETTINGS;
    }
};

export const saveSettings = async (settings: UserSettings): Promise<void> => {
    try {
        const jsonValue = JSON.stringify(settings);
        await AsyncStorage.setItem(SETTINGS_KEY, jsonValue);
    } catch (e) {
        console.error('Failed to save settings:', e);
    }
};

export const clearSettings = async (): Promise<void> => {
    try {
        await AsyncStorage.removeItem(SETTINGS_KEY);
    } catch (e) {
        console.error('Failed to clear settings:', e);
    }
};
