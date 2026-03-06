import React, { useState, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    Alert,
    Dimensions,
} from 'react-native';
import { Image } from 'expo-image';
import { useAuth } from '../../context/AuthContext';
import { Colors, Spacing, BorderRadius, FontSize, FontWeight, Shadows } from '../../constants/theme';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ProfileStackParamList } from '../../types';
import { ScreenHeader } from '../../components/common/ScreenHeader';
import { LinearGradient } from 'expo-linear-gradient';
import Icon from 'react-native-vector-icons/Ionicons';
import { supabase } from '../../services/supabase';

type Nav = NativeStackNavigationProp<ProfileStackParamList, 'Profile'>;

export default function ProfileScreen() {
    const navigation = useNavigation<Nav>();
    const { userProfile, user, signOut } = useAuth();
    const [activeTab, setActiveTab] = useState<'personal' | 'app'>('personal');

    // Currently unused but kept for potential future use or context passing
    // const [activeScoringModelId, setActiveScoringModelId] = useState<string>('balanced');
    // const [strictMode, setStrictMode] = useState(false);
    // const [existingHealthProfile, setExistingHealthProfile] = useState<any>(null);

    useFocusEffect(
        useCallback(() => {
            if (!user) {return;}
            // Fetch logic if needed
        }, [user])
    );

    const handleSignOut = () => {
        Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Sign Out', style: 'destructive', onPress: signOut },
        ]);
    };

    return (
        <View style={styles.container}>
            <ScreenHeader title="Profile" transparent showBack={false} />

            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

                {/* Feedback Banner */}
                <TouchableOpacity
                    style={styles.feedbackCard}
                    activeOpacity={0.9}
                    onPress={() => navigation.navigate('CommunityFeed')}
                >
                    <View style={styles.feedbackIconContainer}>
                        <Icon name="megaphone" size={24} color="#3B82F6" />
                    </View>
                    <View style={styles.feedbackContent}>
                        <Text style={styles.feedbackTitle}>We value your input!</Text>
                        <Text style={styles.feedbackSubtitle}>Share your feedback.</Text>
                    </View>
                    <Icon name="chevron-forward" size={20} color="#3B82F6" />
                </TouchableOpacity>

                {/* Profile Header Card */}
                <View style={styles.headerCardContainer}>
                    <LinearGradient
                        colors={['#E0F7FA', '#F3E5F5']} // Light cyan to light purple gradient
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.headerCardGradient}
                    >
                        <View style={styles.avatarRow}>
                            <View style={styles.avatarWrapper}>
                                {userProfile?.avatarUrl ? (
                                    <Image
                                        source={{ uri: userProfile.avatarUrl }}
                                        style={styles.avatarImage}
                                        cachePolicy="memory-disk"
                                    />
                                ) : (
                                    <View style={[styles.avatarPlaceholder, { backgroundColor: '#4ADE80' }]}>
                                        {/* Green placeholder matching design */}
                                        <Text style={styles.avatarText}>
                                            {userProfile?.displayName?.charAt(0)?.toUpperCase() || '?'}
                                        </Text>
                                    </View>
                                )}
                                <TouchableOpacity
                                    style={styles.editButton}
                                    onPress={() => navigation.navigate('EditProfile')}
                                    activeOpacity={0.8}
                                >
                                    <Icon name="pencil" size={14} color={Colors.primary} />
                                </TouchableOpacity>
                            </View>

                            <View style={styles.userInfo}>
                                <Text style={styles.userName}>{userProfile?.displayName || 'User'}</Text>
                                <Text style={styles.userEmail}>{userProfile?.email}</Text>
                                <View style={styles.premiumBadge}>
                                    <Text style={styles.premiumText}>PREMIUM</Text>
                                </View>
                            </View>
                        </View>
                    </LinearGradient>
                </View>

                {/* Tab Switcher */}
                <View style={styles.tabContainer}>
                    <TouchableOpacity
                        style={[styles.tabButton, activeTab === 'personal' && styles.activeTabButton]}
                        onPress={() => setActiveTab('personal')}
                        activeOpacity={0.9}
                    >
                        <Text style={[styles.tabText, activeTab === 'personal' && styles.activeTabText]}>
                            Personal Settings
                        </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={[styles.tabButton, activeTab === 'app' && styles.activeTabButton]}
                        onPress={() => setActiveTab('app')}
                        activeOpacity={0.9}
                    >
                        <Text style={[styles.tabText, activeTab === 'app' && styles.activeTabText]}>
                            App Preferences
                        </Text>
                    </TouchableOpacity>
                </View>

                {/* Content based on Active Tab */}
                {activeTab === 'personal' ? (
                    <View style={styles.sectionContainer}>
                        <View style={styles.sectionHeader}>
                            <Text style={styles.sectionTitle}>Your Profile</Text>
                            <Text style={styles.sectionSubtitle}>Personalize for better analysis</Text>
                        </View>

                        <ProfileOptionCard
                            title="Manage Personal Details"
                            subtitle="Update age, gender, height, weight & goals"
                            icon="person"
                            iconColor="#3B82F6" // Blue
                            iconBg="#DBEAFE"
                            onPress={() => navigation.navigate('HealthProfile')}
                        />

                        <ProfileOptionCard
                            title="Daily Targets"
                            subtitle="Set calorie, macro & micro nutrient goals"
                            icon="disc-outline" // Using disc-outline for target look
                            iconColor="#EF4444" // Red
                            iconBg="#FEE2E2"
                            onPress={() => navigation.navigate('DailyTargets')}
                        />

                        <ProfileOptionCard
                            title="Diet Scoring Model"
                            subtitle="Choose how we score your food"
                            icon="restaurant"
                            iconColor="#10B981" // Green
                            iconBg="#D1FAE5"
                            onPress={() => navigation.navigate('DietSettings')}
                        />
                    </View>
                ) : (
                    <View style={styles.sectionContainer}>
                        <View style={styles.sectionHeader}>
                            <Text style={styles.sectionTitle}>App Settings</Text>
                            <Text style={styles.sectionSubtitle}>Manage your preferences</Text>
                        </View>

                        <ProfileOptionCard
                            title="General Settings"
                            subtitle="Notifications, preferences"
                            icon="settings-outline"
                            iconColor="#6B7280" // Gray
                            iconBg="#F3F4F6"
                            onPress={() => navigation.navigate('Settings')}
                        />

                        <ProfileOptionCard
                            title="Change Password"
                            subtitle="Update your security credentials"
                            icon="lock-closed-outline"
                            iconColor="#F59E0B" // Orange
                            iconBg="#FEF3C7"
                            onPress={() => navigation.navigate('ChangePassword')}
                        />

                        <TouchableOpacity
                            style={styles.signOutButton}
                            onPress={handleSignOut}
                            activeOpacity={0.8}
                        >
                            <Text style={styles.signOutText}>Sign Out</Text>
                        </TouchableOpacity>
                    </View>
                )}

                <View style={{ height: 100 }} />
            </ScrollView>
        </View>
    );
}

// Reusable Option Card Component
const ProfileOptionCard = ({
    title,
    subtitle,
    icon,
    iconColor,
    iconBg,
    onPress,
}: {
    title: string;
    subtitle: string;
    icon: string;
    iconColor: string;
    iconBg: string;
    onPress: () => void;
}) => (
    <TouchableOpacity
        style={styles.optionCard}
        onPress={onPress}
        activeOpacity={0.7}
    >
        <View style={[styles.iconContainer, { backgroundColor: iconBg }]}>
            <Icon name={icon} size={24} color={iconColor} />
        </View>
        <View style={styles.optionContent}>
            <Text style={styles.optionTitle}>{title}</Text>
            <Text style={styles.optionSubtitle} numberOfLines={2}>{subtitle}</Text>
        </View>
        <Icon name="chevron-forward" size={20} color="#9CA3AF" />
    </TouchableOpacity>
);

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background, // Should be white or very light gray
    },
    scrollContent: {
        paddingTop: Spacing.sm,
        paddingBottom: Spacing.xl,
    },
    // Feedback Card
    feedbackCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#EFF6FF', // Light blue
        marginHorizontal: Spacing.lg,
        marginTop: Spacing.md,
        marginBottom: Spacing.lg,
        padding: Spacing.md,
        borderRadius: 24,
        borderWidth: 1,
        borderColor: '#DBEAFE',
    },
    feedbackIconContainer: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: '#FFFFFF',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: Spacing.md,
        shadowColor: '#3B82F6',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 2,
    },
    feedbackContent: {
        flex: 1,
    },
    feedbackTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#1E3A8A', // Darker blue
        marginBottom: 2,
    },
    feedbackSubtitle: {
        fontSize: 14,
        color: '#6B7280', // Gray text for subtitle to match image more closely
    },
    // Header Card
    headerCardContainer: {
        marginHorizontal: Spacing.lg,
        marginBottom: Spacing.lg,
        borderRadius: 24,
        overflow: 'hidden',
        // Shadow
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 12,
        elevation: 5,
    },
    headerCardGradient: {
        padding: Spacing.xl,
        paddingVertical: 30,
    },
    avatarRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    avatarWrapper: {
        position: 'relative',
        marginRight: Spacing.lg,
    },
    avatarImage: {
        width: 80,
        height: 80,
        borderRadius: 40,
    },
    avatarPlaceholder: {
        width: 80,
        height: 80,
        borderRadius: 40,
        justifyContent: 'center',
        alignItems: 'center',
    },
    avatarText: {
        fontSize: 32,
        fontWeight: 'bold',
        color: '#FFFFFF',
    },
    editButton: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        backgroundColor: '#FFFFFF',
        width: 28,
        height: 28,
        borderRadius: 14,
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 2,
    },
    userInfo: {
        flex: 1,
        justifyContent: 'center',
    },
    userName: {
        fontSize: 22,
        fontWeight: 'bold',
        color: '#1F2937', // Dark gray
        marginBottom: 4,
    },
    userEmail: {
        fontSize: 14,
        color: '#6B7280', // Medium gray
        marginBottom: 8,
    },
    premiumBadge: {
        backgroundColor: '#DDD6FE', // Light purple
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 12,
        alignSelf: 'flex-start',
    },
    premiumText: {
        fontSize: 10,
        fontWeight: 'bold',
        color: '#7C3AED', // Purple
        letterSpacing: 0.5,
    },
    // Tab Switcher
    tabContainer: {
        flexDirection: 'row',
        backgroundColor: '#F3F4F6', // Light gray background
        marginHorizontal: Spacing.lg,
        borderRadius: 16,
        padding: 4,
        marginBottom: Spacing.xl,
    },
    tabButton: {
        flex: 1,
        paddingVertical: 12,
        alignItems: 'center',
        borderRadius: 12,
    },
    activeTabButton: {
        backgroundColor: '#FFFFFF',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 1,
    },
    tabText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#6B7280',
    },
    activeTabText: {
        color: '#F97316', // Orange/Salmon accent color from theme, or use Colors.primary
    },
    // Section Headers
    sectionContainer: {
        paddingHorizontal: Spacing.lg,
    },
    sectionHeader: {
        marginBottom: Spacing.md,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#111827',
        marginBottom: 4,
    },
    sectionSubtitle: {
        fontSize: 14,
        color: '#6B7280',
    },
    // Option Cards
    optionCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFFFFF',
        padding: Spacing.md,
        borderRadius: 20,
        marginBottom: Spacing.md,
        borderWidth: 1,
        borderColor: '#F3F4F6', // Very subtle border
        // shadowColor: '#000',
        // shadowOffset: { width: 0, height: 2 },
        // shadowOpacity: 0.03,
        // shadowRadius: 8,
        // elevation: 1,
    },
    iconContainer: {
        width: 48,
        height: 48,
        borderRadius: 24,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: Spacing.md,
    },
    optionContent: {
        flex: 1,
    },
    optionTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: '#1F2937',
        marginBottom: 2,
    },
    optionSubtitle: {
        fontSize: 13,
        color: '#6B7280',
        lineHeight: 18,
    },
    signOutButton: {
        marginTop: Spacing.md,
        backgroundColor: '#FEF2F2', // Light red
        paddingVertical: Spacing.lg,
        borderRadius: 20,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#FECACA',
    },
    signOutText: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#DC2626', // Red
    },
});
