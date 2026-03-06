import { registerRootComponent } from 'expo';
import * as Notifications from 'expo-notifications';

// Set default notification handler (foreground display)
Notifications.setNotificationHandler({
    handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
    }),
});

// Enforce strict mode for Firebase modular API to detect legacy usage
// @ts-ignore
global.RNFB_MODULAR_DEPRECATION_STRICT_MODE = true;

import App from './App';

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately
registerRootComponent(App);
