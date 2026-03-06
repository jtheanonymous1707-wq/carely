import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { supabase } from '../../services/supabase';
// Duplicate import removed
import { useAuth } from '../../context/AuthContext';
import { Achievement } from '../../types';
import { BADGES } from '../../constants/achievements';
import { Colors, Spacing, BorderRadius, FontSize, FontWeight, Shadows } from '../../constants/theme';
import { useNavigation } from '@react-navigation/native';
import { format } from 'date-fns';

export default function AchievementsScreen() {
    const navigation = useNavigation();
    const { userProfile } = useAuth();
    const [unlocked, setUnlocked] = useState<Set<string>>(new Set());
    const [achievements, setAchievements] = useState<Achievement[]>([]);

    useEffect(() => {
        if (!userProfile) { return; }

        const fetchAchievements = async () => {
            const { data, error } = await supabase
                .from('achievements')
                .select('*')
                .eq('user_id', userProfile.id);

            if (data) {
                // Map snake_case to camelCase and handle dates
                const items = data.map((d: any) => ({
                    ...d,
                    badgeId: d.badge_id,
                    unlockedAt: d.unlocked_at, // Keep as string for now, parse later
                    userId: d.user_id,
                })) as unknown as Achievement[];
                setAchievements(items);
                setUnlocked(new Set(items.map((a: Achievement) => a.badgeId)));
            }
        };

        fetchAchievements();

        const subscription = supabase
            .channel(`achievements:${userProfile.id}`)
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'achievements',
                    filter: `user_id=eq.${userProfile.id}`,
                },
                (payload) => {
                    // Simple re-fetch on any change
                    fetchAchievements();
                }
            )
            .subscribe();

        return () => {
            subscription.unsubscribe();
        };
    }, [userProfile]);

    return (
        <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()}>
                    <Text style={styles.backButton}>← Back</Text>
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Achievements</Text>
                <View style={{ width: 60 }} />
            </View>

            <View style={styles.progressCard}>
                <Text style={styles.progressCount}>{unlocked.size}/{BADGES.length}</Text>
                <Text style={styles.progressLabel}>Badges Unlocked</Text>
                <View style={styles.progressBar}>
                    <View style={[styles.progressFill, { width: `${(unlocked.size / BADGES.length) * 100}%` }]} />
                </View>
            </View>

            <View style={styles.badgeGrid}>
                {BADGES.map((badge) => {
                    const isUnlocked = unlocked.has(badge.id);
                    const achievement = achievements.find((a) => a.badgeId === badge.id);
                    return (
                        <View
                            key={badge.id}
                            style={[styles.badgeCard, !isUnlocked && styles.badgeLocked]}
                        >
                            <Text style={[styles.badgeIcon, !isUnlocked && styles.badgeIconLocked]}>
                                {badge.icon}
                            </Text>
                            <Text style={[styles.badgeName, !isUnlocked && styles.textLocked]}>
                                {badge.name}
                            </Text>
                            <Text style={[styles.badgeDesc, !isUnlocked && styles.textLocked]} numberOfLines={2}>
                                {badge.description}
                            </Text>
                            {isUnlocked && achievement?.unlockedAt && (
                                <Text style={styles.unlockedDate}>
                                    {format(new Date(achievement.unlockedAt as unknown as string), 'MMM d')}
                                </Text>
                            )}
                        </View>
                    );
                })}
            </View>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.background },
    scrollContent: { paddingBottom: 40 },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: Spacing.xl,
        paddingTop: 60,
        paddingBottom: Spacing.lg,
    },
    backButton: { fontSize: FontSize.md, color: Colors.primaryLight, fontWeight: FontWeight.medium },
    headerTitle: { fontSize: FontSize.xl, fontWeight: FontWeight.bold, color: Colors.textPrimary },
    progressCard: {
        marginHorizontal: Spacing.xl,
        backgroundColor: Colors.surface,
        borderRadius: BorderRadius.xl,
        padding: Spacing.xl,
        alignItems: 'center',
        marginBottom: Spacing.xl,
        ...Shadows.md,
    },
    progressCount: { fontSize: FontSize.xxxl, fontWeight: FontWeight.extraBold, color: Colors.primary },
    progressLabel: { fontSize: FontSize.sm, color: Colors.textSecondary, marginTop: Spacing.xs, marginBottom: Spacing.lg },
    progressBar: { width: '100%', height: 6, backgroundColor: Colors.surfaceLight, borderRadius: 3, overflow: 'hidden' },
    progressFill: { height: '100%', backgroundColor: Colors.primary, borderRadius: 3 },
    badgeGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        paddingHorizontal: Spacing.lg,
        gap: Spacing.md,
    },
    badgeCard: {
        width: '47%',
        backgroundColor: Colors.surface,
        borderRadius: BorderRadius.lg,
        padding: Spacing.lg,
        alignItems: 'center',
        ...Shadows.sm,
    },
    badgeLocked: { opacity: 0.4 },
    badgeIcon: { fontSize: 40, marginBottom: Spacing.sm },
    badgeIconLocked: { filter: 'grayscale(1)' },
    badgeName: { fontSize: FontSize.sm, fontWeight: FontWeight.bold, color: Colors.textPrimary, textAlign: 'center' },
    badgeDesc: { fontSize: FontSize.xs, color: Colors.textMuted, textAlign: 'center', marginTop: 4, lineHeight: 16 },
    textLocked: { color: Colors.textMuted },
    unlockedDate: { fontSize: FontSize.xs, color: Colors.success, fontWeight: FontWeight.medium, marginTop: Spacing.sm },
});
