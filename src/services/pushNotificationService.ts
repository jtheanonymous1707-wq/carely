import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { supabase } from './supabase';

/**
 * Registers the device for push notifications and returns the Expo push token.
 * Also saves the token to the Supabase `push_tokens` table.
 */
export async function registerForPushNotificationsAsync(userId?: string): Promise<string | undefined> {
    if (!Device.isDevice) {
        console.log('Must use physical device for Push Notifications');
        return;
    }

    // 1. Check/Request Permissions
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
    }

    if (finalStatus !== 'granted') {
        console.log('Failed to get push token for push notification!');
        return;
    }

    // 2. Get Expo Push Token
    // We use the projectId from app config (EAS project ID)
    const projectId = Constants?.expoConfig?.extra?.eas?.projectId ?? Constants?.easConfig?.projectId;
    if (!projectId) {
        console.error('Project ID not found in app config');
        return;
    }

    try {
        const pushTokenString = (
            await Notifications.getExpoPushTokenAsync({
                projectId,
            })
        ).data;

        console.log('Expo Push Token:', pushTokenString);

        // 3. Save to Supabase if user is authenticated
        if (userId && pushTokenString) {
            await savePushToken(userId, pushTokenString);
        }

        // 4. Set channel for Android
        if (Platform.OS === 'android') {
            await Notifications.setNotificationChannelAsync('default', {
                name: 'default',
                importance: Notifications.AndroidImportance.MAX,
                vibrationPattern: [0, 250, 250, 250],
                lightColor: '#FF231F7C',
            });
        }

        return pushTokenString;

    } catch (e: unknown) {
        console.error('Error getting push token:', e);
        return undefined;
    }
}

/**
 * Saves the push token to Supabase `push_tokens` table.
 */
async function savePushToken(userId: string, token: string) {
    try {
        const { error } = await supabase
            .from('push_tokens')
            .upsert(
                {
                    user_id: userId,
                    token: token,
                    device_platform: Platform.OS,
                    updated_at: new Date().toISOString(),
                },
                { onConflict: 'user_id, token' } // Composite unique key
            );

        if (error) {
            console.error('Failed to save push token to Supabase:', error);
        } else {
            console.log('Push token saved to Supabase');
        }
    } catch (e) {
        console.error('Error saving push token:', e);
    }
}

/**
 * Removes the push token from Supabase (e.g. on sign out).
 * Note: We need the token to delete the specific row, or we delete all for this device.
 * For simplicity in this v1, we'll delete by user_id AND token if possible,
 * or just rely on the user having multiple tokens if they share a device (rare).
 */
export async function removePushToken(userId: string) {
    try {
        // We need the current token to delete just this device's token
        // But getExpoPushTokenAsync might fail if permissions revoked.
        // We'll try to get it, if not, we might need to store it locally or just skip.
        const projectId = Constants?.expoConfig?.extra?.eas?.projectId ?? Constants?.easConfig?.projectId;
        if (!projectId) {return;}

        const pushTokenString = (
            await Notifications.getExpoPushTokenAsync({
                projectId,
            })
        ).data;

        if (pushTokenString) {
            const { error } = await supabase
                .from('push_tokens')
                .delete()
                .match({ user_id: userId, token: pushTokenString });

            if (error) {
                console.error('Failed to remove push token:', error);
            } else {
                console.log('Push token removed');
            }
        }
    } catch (e) {
        console.log('Error removing push token (likely permissions revoked or no token):', e);
    }
}

/**
 * Sets up notification listeners.
 * Returns a cleanup function.
 */
export function setupNotificationListeners(
    onNotificationReceived: (notification: Notifications.Notification) => void,
    onNotificationResponse: (response: Notifications.NotificationResponse) => void
) {
    const receivedSubscription = Notifications.addNotificationReceivedListener(onNotificationReceived);
    const responseSubscription = Notifications.addNotificationResponseReceivedListener(onNotificationResponse);

    return () => {
        receivedSubscription.remove();
        responseSubscription.remove();
    };
}
