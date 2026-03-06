import notifee, { TimestampTrigger, TriggerType, AndroidImportance } from '@notifee/react-native';

const CHANNEL_ID = 'carelysis-reminders';

/**
 * Ensures the notification channel exists (Android only).
 */
export async function setupNotificationChannel(): Promise<void> {
    await notifee.createChannel({
        id: CHANNEL_ID,
        name: 'Carelysis Reminders',
        importance: AndroidImportance.HIGH,
    });
}

/**
 * Schedules a local notification at a specific date/time.
 */
export async function scheduleReminder(params: {
    id: string;
    title: string;
    body: string;
    fireDate: Date;
}): Promise<string> {
    const trigger: TimestampTrigger = {
        type: TriggerType.TIMESTAMP,
        timestamp: params.fireDate.getTime(),
    };

    return notifee.createTriggerNotification(
        {
            id: params.id,
            title: params.title,
            body: params.body,
            android: {
                channelId: CHANNEL_ID,
                importance: AndroidImportance.HIGH,
                smallIcon: 'ic_launcher',
                pressAction: { id: 'default' },
            },
            ios: {
                sound: 'default',
            },
        },
        trigger,
    );
}

/**
 * Cancels a scheduled notification by ID.
 */
export async function cancelReminder(id: string): Promise<void> {
    await notifee.cancelNotification(id);
}

/**
 * Cancels all scheduled notifications.
 */
export async function cancelAllReminders(): Promise<void> {
    await notifee.cancelAllNotifications();
}
