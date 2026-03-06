import React from 'react';
import { Platform, View, StyleSheet } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { getFocusedRouteNameFromRoute } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/Ionicons';
import { Colors, FontSize } from '../constants/theme';
import {
    MainTabParamList,
    DigestStackParamList,
    LeaderboardStackParamList,
    ProfileStackParamList,
    KnowledgeStackParamList,
} from '../types';

// ─── Screens ────────────────────────────────────────────────────
import CommunityScreen from '../screens/community/CommunityScreen';
import DigestScreen from '../screens/digest/DigestScreen';
import FoodLogScreen from '../screens/tracker/FoodLogScreen';
import CameraScannerScreen from '../screens/tracker/CameraScannerScreen';
import DashboardScreen from '../screens/tracker/DashboardScreen';


import LeaderboardScreen from '../screens/leaderboard/LeaderboardScreen';
import AchievementsScreen from '../screens/leaderboard/AchievementsScreen';


import KnowledgeFeedScreen from '../screens/knowledge/KnowledgeFeedScreen';
import AddKnowledgeScreen from '../screens/knowledge/AddKnowledgeScreen';
import KnowledgeDetailScreen from '../screens/knowledge/KnowledgeDetailScreen';
import FamilyScreen from '../screens/profile/FamilyScreen';

import ProfileScreen from '../screens/profile/ProfileScreen';
import EditProfileScreen from '../screens/profile/EditProfileScreen';
import SettingsScreen from '../screens/profile/SettingsScreen';
import ChangePasswordScreen from '../screens/profile/ChangePasswordScreen';
import DietSettingsScreen from '../screens/diet/DietSettingsScreen';
import HealthProfileScreen from '../screens/profile/HealthProfileScreen';
import DailyTargetsScreen from '../screens/profile/DailyTargetsScreen';
import BlockedUsersScreen from '../screens/profile/BlockedUsersScreen';

// ─── Stack Navigators ───────────────────────────────────────────
const DigestStack = createNativeStackNavigator<DigestStackParamList>();
const LeaderboardStack = createNativeStackNavigator<LeaderboardStackParamList>();
const KnowledgeStack = createNativeStackNavigator<KnowledgeStackParamList>();
const ProfileStack = createNativeStackNavigator<ProfileStackParamList>();

const stackScreenOptions = {
    headerShown: false,
    animation: 'slide_from_right' as const,
};

import AnalysisCompleteScreen from '../screens/tracker/AnalysisCompleteScreen';

function DigestNavigator() {
    return (
        <DigestStack.Navigator screenOptions={stackScreenOptions}>
            <DigestStack.Screen name="Digest" component={DigestScreen} />
            <DigestStack.Screen name="FoodLog" component={FoodLogScreen} />
            <DigestStack.Screen
                name="CameraScanner"
                component={CameraScannerScreen}
                options={{ animation: 'slide_from_bottom', headerShown: false, presentation: 'fullScreenModal' }}
            />
            <DigestStack.Screen name="AnalysisComplete" component={AnalysisCompleteScreen} />
            <DigestStack.Screen name="Dashboard" component={DashboardScreen} />
        </DigestStack.Navigator>
    );
}



import SupportiveMessagesScreen from '../screens/leaderboard/SupportiveMessagesScreen';

function LeaderboardNavigator() {
    return (
        <LeaderboardStack.Navigator screenOptions={stackScreenOptions}>
            <LeaderboardStack.Screen name="Leaderboard" component={LeaderboardScreen} />
            <LeaderboardStack.Screen name="Achievements" component={AchievementsScreen} />
            <LeaderboardStack.Screen name="Family" component={FamilyScreen} />
            <LeaderboardStack.Screen name="SupportiveMessages" component={SupportiveMessagesScreen} />
        </LeaderboardStack.Navigator>
    );
}


function KnowledgeNavigator() {
    return (
        <KnowledgeStack.Navigator screenOptions={stackScreenOptions}>
            <KnowledgeStack.Screen name="KnowledgeFeed" component={KnowledgeFeedScreen} />
            <KnowledgeStack.Screen name="AddKnowledge" component={AddKnowledgeScreen} />
            <KnowledgeStack.Screen name="KnowledgeDetail" component={KnowledgeDetailScreen} />
            <KnowledgeStack.Screen name="Family" component={FamilyScreen} />
        </KnowledgeStack.Navigator>
    );
}



import ThreadDetailScreen from '../screens/community/ThreadDetailScreen';

function ProfileNavigator() {
    return (
        <ProfileStack.Navigator screenOptions={stackScreenOptions}>
            <ProfileStack.Screen name="Profile" component={ProfileScreen} />
            <ProfileStack.Screen name="CommunityFeed" component={CommunityScreen} />
            <ProfileStack.Screen name="ThreadDetail" component={ThreadDetailScreen} />
            <ProfileStack.Screen
                name="EditProfile"
                component={EditProfileScreen}
                options={{ presentation: 'modal' }}
            />
            <ProfileStack.Screen name="Family" component={FamilyScreen} />
            <ProfileStack.Screen name="Settings" component={SettingsScreen} />
            <ProfileStack.Screen name="ChangePassword" component={ChangePasswordScreen} />
            <ProfileStack.Screen name="DietSettings" component={DietSettingsScreen} />
            <ProfileStack.Screen name="HealthProfile" component={HealthProfileScreen} />
            <ProfileStack.Screen name="DailyTargets" component={DailyTargetsScreen} />
            <ProfileStack.Screen name="BlockedUsers" component={BlockedUsersScreen} />
        </ProfileStack.Navigator>
    );
}


// ─── Tab Navigator ──────────────────────────────────────────────
const Tab = createBottomTabNavigator<MainTabParamList>();

const TAB_ICONS: Record<keyof MainTabParamList, { active: string; inactive: string }> = {
    DigestTab: { active: 'grid', inactive: 'grid-outline' },
    LeaderboardTab: { active: 'stats-chart', inactive: 'stats-chart-outline' },
    KnowledgeTab: { active: 'book', inactive: 'book-outline' },
    ProfileTab: { active: 'person', inactive: 'person-outline' },
};

export default function MainTabs() {
    return (
        <Tab.Navigator
            screenOptions={({ route }) => ({
                headerShown: false,
                tabBarActiveTintColor: Colors.salmon,
                tabBarInactiveTintColor: Colors.textMuted,
                tabBarStyle: {
                    backgroundColor: Colors.surface,
                    borderTopColor: 'transparent',
                    borderTopWidth: 0,
                    height: Platform.OS === 'ios' ? 95 : 70,
                    paddingTop: 10,
                    paddingBottom: Platform.OS === 'ios' ? 30 : 10,
                    borderTopLeftRadius: 30,
                    borderTopRightRadius: 30,
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    bottom: 0,
                    elevation: 10,
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: -2 },
                    shadowOpacity: 0.1,
                    shadowRadius: 10,
                    display: ((route) => {
                        const routeName = getFocusedRouteNameFromRoute(route);
                        if (route.name === 'DigestTab') {
                            return (routeName === undefined || routeName === 'Digest') ? 'flex' : 'none';
                        }
                        if (route.name === 'LeaderboardTab') {
                            return (routeName === undefined || routeName === 'Leaderboard') ? 'flex' : 'none';
                        }
                        if (route.name === 'KnowledgeTab') {
                            return (routeName === undefined || routeName === 'KnowledgeFeed') ? 'flex' : 'none';
                        }
                        if (route.name === 'ProfileTab') {
                            return (routeName === undefined || routeName === 'Profile' || routeName === 'CommunityFeed') ? 'flex' : 'none';
                        }
                        return 'flex';
                    })(route) as 'flex' | 'none',
                },
                tabBarLabelStyle: {
                    fontSize: FontSize.xs,
                    fontWeight: '700',
                    fontFamily: 'Nunito_700Bold',
                },
                tabBarIcon: ({ focused, color, size }) => {
                    const icons = TAB_ICONS[route.name];
                    const iconName = focused ? icons.active : icons.inactive;

                    if (focused) {
                        return (
                            <View style={{
                                width: 48,
                                height: 48,
                                borderRadius: 24,
                                backgroundColor: Colors.salmon,
                                justifyContent: 'center',
                                alignItems: 'center',
                                marginBottom: 30, // Lifts the active icon up away from the label
                                shadowColor: Colors.salmon,
                                shadowOffset: { width: 0, height: 4 },
                                shadowOpacity: 0.4,
                                shadowRadius: 10,
                                elevation: 8,
                            }}>
                                <Icon name={iconName} size={24} color="white" />
                            </View>
                        );
                    }

                    return <Icon name={iconName} size={size} color={color} />;
                },
            })}
        >
            <Tab.Screen name="DigestTab" component={DigestNavigator} options={{ title: 'Digest' }} />
            <Tab.Screen name="LeaderboardTab" component={LeaderboardNavigator} options={{ title: 'Insights' }} />
            <Tab.Screen name="KnowledgeTab" component={KnowledgeNavigator} options={{ title: 'Knowledge' }} />
            <Tab.Screen name="ProfileTab" component={ProfileNavigator} options={{ title: 'Profile' }} />
        </Tab.Navigator>
    );
}
