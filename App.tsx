/**
 * Carelysis — AI-Powered Family Nutrition App
 * @format
 */

import React, { useEffect, useCallback } from 'react';
import { StatusBar, View, ActivityIndicator } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from './src/context/AuthContext';
import { FamilyProvider } from './src/context/FamilyContext';
import { AnalysisProvider } from './src/context/AnalysisContext';
import RootNavigator from './src/navigation/RootNavigator';
import { setupNotificationChannel } from './src/services/notificationService';
import { setupNotificationListeners } from './src/services/pushNotificationService';
import {
  useFonts,
  Nunito_400Regular,
  Nunito_600SemiBold,
  Nunito_700Bold,
  Nunito_800ExtraBold,
} from '@expo-google-fonts/nunito';

import { offlineAnalysisService } from './src/services/OfflineAnalysisService';
import * as Notifications from 'expo-notifications';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

function App() {
  const [fontsLoaded] = useFonts({
    Nunito_400Regular,
    Nunito_600SemiBold,
    Nunito_700Bold,
    Nunito_800ExtraBold,
  });



  // Set up Push Notification listeners
  useEffect(() => {
    // Register for push notifications if user is already logged in (checked in AuthContext)
    // or just set up listeners for when a notification comes in.

    const cleanup = setupNotificationListeners(
      (notification) => {
        console.log('Notification received:', notification);
      },
      (response) => {
        console.log('Notification tapped:', response);
        // Handle deep linking here based on response.notification.request.content.data
        const data = response.notification.request.content.data;

        if (data?.type === 'supportive_message') {
          // Navigate to SupportiveMessages Screen
          // We need to navigate to Main -> LeaderboardTab -> SupportiveMessages
          // The structure might be nested: MainTabs (LeaderboardTab) -> LeaderboardStack (SupportiveMessages)
          // Using navigationRef from RootNavigator

          // Import navigationRef at top level (need to move this import)
          const { navigationRef } = require('./src/navigation/RootNavigator');

          if (navigationRef.current) {
            navigationRef.current.navigate('Main', {
              screen: 'LeaderboardTab',
              params: {
                screen: 'SupportiveMessages',
              },
            });
          }
        }
      }
    );

    return () => {
      cleanup();
    };
  }, []);

  useEffect(() => {
    setupNotificationChannel().catch(console.error);
  }, []);

  if (!fontsLoaded) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#FCA5A5" />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar
        barStyle="dark-content"
        backgroundColor="transparent"
        translucent
      />
      <AuthProvider>
        <FamilyProvider>
          <AnalysisProvider>
            <RootNavigator />
          </AnalysisProvider>
        </FamilyProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}

export default App;
