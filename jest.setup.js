import mockAsyncStorage from '@react-native-async-storage/async-storage/jest/async-storage-mock';

// Set dummy env variables for Supabase initialization during tests
process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://dummy.supabase.co';
process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'dummy-key';

jest.mock('@react-native-async-storage/async-storage', () => mockAsyncStorage);

// Mock Supabase to avoid environment variable errors
jest.mock('@supabase/supabase-js', () => ({
    createClient: jest.fn(() => ({
        auth: {
            onAuthStateChange: jest.fn(() => ({ data: { subscription: { unsubscribe: jest.fn() } } })),
            getSession: jest.fn(() => Promise.resolve({ data: { session: null }, error: null })),
            startAutoRefresh: jest.fn(),
            stopAutoRefresh: jest.fn(),
        },
        from: jest.fn(() => ({
            select: jest.fn().mockReturnThis(),
            insert: jest.fn().mockReturnThis(),
            update: jest.fn().mockReturnThis(),
            delete: jest.fn().mockReturnThis(),
            eq: jest.fn().mockReturnThis(),
            single: jest.fn().mockReturnThis(),
        })),
    })),
}));

// Mock WatermelonDB
jest.mock('@nozbe/watermelondb', () => ({
    Database: jest.fn().mockImplementation(() => ({
        get: jest.fn().mockReturnThis(),
        query: jest.fn().mockReturnThis(),
        observe: jest.fn().mockReturnThis(),
        collections: {
            get: jest.fn().mockReturnValue({
                query: jest.fn().mockReturnThis(),
                observe: jest.fn().mockReturnThis(),
            }),
        },
    })),
    Model: class { },
    Q: {
        where: jest.fn(),
        and: jest.fn(),
        or: jest.fn(),
    },
    tableSchema: jest.fn(config => config),
    appSchema: jest.fn(config => config),
}));

jest.mock('@nozbe/watermelondb/adapters/sqlite', () => {
    return jest.fn().mockImplementation(() => ({}));
});

// Mock expo-notifications
jest.mock('expo-notifications', () => ({
    setNotificationHandler: jest.fn(),
    addNotificationReceivedListener: jest.fn(),
    addNotificationResponseReceivedListener: jest.fn(),
    removeNotificationSubscription: jest.fn(),
    getPermissionsAsync: jest.fn().mockResolvedValue({ status: 'granted' }),
    requestPermissionsAsync: jest.fn().mockResolvedValue({ status: 'granted' }),
    getExpoPushTokenAsync: jest.fn().mockResolvedValue({ data: 'dummy-token' }),
    setNotificationChannelAsync: jest.fn(),
}));

// Mock Notifee
jest.mock('@notifee/react-native', () => ({
    displayNotification: jest.fn(),
    createChannel: jest.fn(),
    requestPermission: jest.fn().mockResolvedValue({ status: 1 }),
    onForegroundEvent: jest.fn(),
    onBackgroundEvent: jest.fn(),
    TriggerType: { TIMESTAMP: 0 },
    AndroidImportance: { HIGH: 4 },
}));

// Mock other common native modules if they cause issues
jest.mock('react-native/Libraries/EventEmitter/NativeEventEmitter');
jest.mock('expo-constants', () => ({
    expoConfig: {
        extra: {
            eas: {
                projectId: 'dummy-id',
            },
        },
    },
}));
