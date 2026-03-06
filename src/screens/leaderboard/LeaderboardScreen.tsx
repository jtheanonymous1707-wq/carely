import React, { useEffect, useState, useMemo } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    Modal,
    TextInput,
    Alert,
} from 'react-native';
import { Image } from 'expo-image';

import { supabase } from '../../services/supabase';
import { useFamily } from '../../context/FamilyContext';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { LeaderboardStackParamList, User } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { Colors, Shadows } from '../../constants/theme';
import { startOfDay, endOfDay, subDays, format, isSameDay } from 'date-fns';
import Icon from 'react-native-vector-icons/Ionicons';
import HealthScoreTrendsChart from '../../components/HealthScoreTrendsChart';
import { getBlockedUserIds } from '../../services/moderationService';

type Nav = NativeStackNavigationProp<LeaderboardStackParamList, 'Leaderboard'>;

interface MemberStats {
    user: User;
    averageScore: number;
    totalScore: number;
    entryCount: number;
    streak: number;
    trendPercentage: number; // Percentage change (Today vs Yesterday)
}

type SortMode = 'score' | 'streak' | 'name';

export default function LeaderboardScreen() {
    const navigation = useNavigation<Nav>();
    const { family, members, loading: familyLoading } = useFamily();
    const { userProfile } = useAuth();
    const [stats, setStats] = useState<MemberStats[]>([]);
    const [chartData, setChartData] = useState<{ userId: string; scores: { date: string; score: number }[] }[]>([]);
    const [sortBy, setSortBy] = useState<SortMode>('score');

    // Cheer System State
    const [cheerModalVisible, setCheerModalVisible] = useState(false);
    const [selectedMember, setSelectedMember] = useState<User | null>(null);
    const [cheerMessage, setCheerMessage] = useState('');
    const [unreadCheers, setUnreadCheers] = useState(0);
    const [blockedIds, setBlockedIds] = useState<string[]>([]);

    const PRESET_MESSAGES = [
        { text: 'Keep it up!', emoji: '🔥' },
        { text: 'Amazing streak!', emoji: '💪' },
        { text: 'Great progress!', emoji: '🌟' },
        { text: 'Proud of you!', emoji: '❤️' },
        { text: 'Goals crusher!', emoji: '🎯' },
        { text: 'Eating so well!', emoji: '🥗' },
    ];


    useEffect(() => {
        if (!userProfile) {
            setStats([]);
            setChartData([]);
            return;
        }
        if (familyLoading) { return; }

        // Fetch blocked users first
        const loadBlockedProfiles = async () => {
            try {
                const bIds = await getBlockedUserIds(userProfile.id);
                setBlockedIds(bIds);
            } catch (e) {
                console.error('Failed to fetch blocked users', e);
            }
        };
        loadBlockedProfiles();

        const endDate = endOfDay(new Date());
        const startDate = startOfDay(subDays(new Date(), 6)); // 7 days inclusive
        const startDateIso = startDate.toISOString();
        const endDateIso = endDate.toISOString();

        const fetchData = async () => {
            let query = supabase
                .from('food_entries')
                .select('*')
                .gte('logged_at', startDateIso)
                .lte('logged_at', endDateIso)
                .order('logged_at', { ascending: false })
                .limit(100);

            if (family?.id) {
                query = query.eq('family_id', family.id);
            } else if (userProfile?.id) {
                query = query.eq('user_id', userProfile.id);
            } else {
                return;
            }

            const { data, error } = await query;

            if (error) {
                console.error('Leaderboard error:', error);
                return;
            }

            processData(data);
        };

        const processData = (data: any[]) => {
            const entriesByUser: Record<string, any[]> = {};

            data.forEach((entry: any) => {
                const date = new Date(entry.logged_at);
                const userId = entry.user_id;

                if (!entriesByUser[userId]) {
                    entriesByUser[userId] = [];
                }
                entriesByUser[userId].push({ ...entry, date, personalizedScore: entry.personalized_score });
            });

            // Process stats for each member
            const membersList = family ? members : (userProfile ? [userProfile] : []);

            const processedStats: MemberStats[] = membersList.map((member) => {
                const userEntries = entriesByUser[member.id] || [];
                const validScores = userEntries.filter(e => typeof e.personalizedScore === 'number');

                // 1. Average Score (Last 7 days)
                const totalScore = validScores.reduce((sum, e) => sum + e.personalizedScore, 0);
                const averageScore = validScores.length > 0 ? Math.round(totalScore / validScores.length) : 0;

                // 2. Trend Percentage (Today vs Yesterday)
                const today = new Date();
                const yesterday = subDays(today, 1);

                const todayEntries = validScores.filter(e => isSameDay(e.date, today));
                const yesterdayEntries = validScores.filter(e => isSameDay(e.date, yesterday));

                const todayAvg = todayEntries.length > 0
                    ? todayEntries.reduce((sum, e) => sum + e.personalizedScore, 0) / todayEntries.length
                    : 0;

                const yesterdayAvg = yesterdayEntries.length > 0
                    ? yesterdayEntries.reduce((sum, e) => sum + e.personalizedScore, 0) / yesterdayEntries.length
                    : 0;

                let trendPercentage = 0;
                if (yesterdayAvg > 0) {
                    trendPercentage = Math.round(((todayAvg - yesterdayAvg) / yesterdayAvg) * 100);
                } else if (todayAvg > 0) {
                    trendPercentage = 100; // New activity
                }

                // 3. Streak
                const uniqueDays = new Set(
                    userEntries.map(e => format(e.date, 'yyyy-MM-dd'))
                );
                let currentStreak = 0;
                const todayStr = format(new Date(), 'yyyy-MM-dd');
                const yesterdayStr = format(subDays(new Date(), 1), 'yyyy-MM-dd');

                if (uniqueDays.has(todayStr) || uniqueDays.has(yesterdayStr)) {
                    let checkDate = new Date();
                    if (!uniqueDays.has(todayStr)) {
                        checkDate = subDays(checkDate, 1);
                    }

                    while (true) {
                        const dateStr = format(checkDate, 'yyyy-MM-dd');
                        if (uniqueDays.has(dateStr)) {
                            currentStreak++;
                            checkDate = subDays(checkDate, 1);
                        } else {
                            break;
                        }
                    }
                }

                return {
                    user: member,
                    averageScore,
                    totalScore,
                    entryCount: userEntries.length,
                    streak: currentStreak,
                    trendPercentage,
                    activeDays: uniqueDays.size,
                };
            });


            setStats(processedStats);

            // Process Chart Data
            const pChartData = membersList.map(member => {
                const userEntries = entriesByUser[member.id] || [];
                // Sort by time ascending to ensure correct line drawing order if needed (though chart will process)
                const validScores = userEntries
                    .filter(e => typeof e.personalizedScore === 'number' && e.personalizedScore > 0)
                    .map(e => ({
                        date: e.date.toISOString(), // Full timestamp for 1D view
                        score: e.personalizedScore,
                    }))
                    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

                return {
                    userId: member.id,
                    scores: validScores,
                };
            });
            setChartData(pChartData);
        };

        fetchData();
        fetchUnreadCheers();

        // Realtime Subscription
        const filter = family?.id
            ? `family_id=eq.${family.id}`
            : userProfile?.id ? `user_id=eq.${userProfile.id}` : '';

        if (!filter) {return;}

        const channel = supabase
            .channel('public:food_entries:leaderboard')
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'food_entries',
                    filter: filter,
                },
                () => {
                    fetchData();
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };

    }, [family, members, userProfile, familyLoading]);

    // Unread Cheers Listener
    useEffect(() => {
        if (!userProfile?.id) {return;}

        const channel = supabase
            .channel(`public:supportive_messages:receiver_id=eq.${userProfile.id}`)
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'supportive_messages',
                    filter: `receiver_id=eq.${userProfile.id}`,
                },
                () => {
                    fetchUnreadCheers();
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [userProfile?.id]);

    const fetchUnreadCheers = async () => {
        if (!userProfile?.id) {return;}
        const { count, error } = await supabase
            .from('supportive_messages')
            .select('*', { count: 'exact', head: true })
            .eq('receiver_id', userProfile.id)
            .eq('is_read', false);

        if (!error && count !== null) {
            setUnreadCheers(count);
        }
    };

    const handleSendCheer = async (text: string, emoji?: string) => {
        if (!userProfile || !selectedMember || !family?.id) {return;}

        try {
            const { error } = await supabase
                .from('supportive_messages')
                .insert({
                    family_id: family.id,
                    sender_id: userProfile.id,
                    receiver_id: selectedMember.id,
                    message: text,
                    emoji: emoji,
                    is_read: false,
                });

            if (error) {throw error;}

            Alert.alert('Cheer Sent!', `You sent a cheer to ${selectedMember.displayName}`);
            setCheerModalVisible(false);
            setCheerMessage('');

            // Send Push Notification via Edge Function
            try {
                const { data, error: funcError } = await supabase.functions.invoke('send-push', {
                    body: {
                        userId: selectedMember.id,
                        title: `New Cheer from ${userProfile?.displayName || 'a family member'}!`,
                        body: text || (emoji ? `${emoji} sent!` : 'Sent a cheer!'),
                        data: {
                            type: 'supportive_message',
                            screen: 'SupportiveMessages',
                        },
                    },
                });
                if (funcError) {
                    console.error('Function error:', funcError);
                } else {
                    console.log('Push result:', data);
                }

            } catch (pushError) {
                console.error('Failed to trigger push notification:', pushError);
            }
        } catch (error) {
            console.error('Error sending cheer:', error);
            Alert.alert('Error', 'Failed to send message');
        }
    };

    const openCheerModal = (member: User) => {
        setSelectedMember(member);
        setCheerMessage('');
        setCheerModalVisible(true);
    };

    const sortedMembers = useMemo(() => {
        return [...stats].sort((a, b) => {
            if (sortBy === 'score') {return b.averageScore - a.averageScore;}
            if (sortBy === 'streak') {return b.streak - a.streak;}
            if (sortBy === 'name') {return a.user.displayName.localeCompare(b.user.displayName);}
            return 0;
        });
    }, [stats, sortBy]);

    const cycleSort = () => {
        if (sortBy === 'score') {setSortBy('streak');}
        else if (sortBy === 'streak') {setSortBy('name');}
        else {setSortBy('score');}
    };

    const getAvatar = (user?: User) => {
        if (user?.avatarUrl) {return { uri: user.avatarUrl };}
        return { uri: 'https://ui-avatars.com/api/?name=' + (user?.displayName || 'User') + '&background=random' };
    };

    return (
        <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
            {/* Header */}
            <View style={styles.header}>
                <View>
                    <Text style={styles.subtitle}>HEALTH HUB</Text>
                    <Text style={styles.title}>Insights</Text>
                </View>
                <View style={styles.headerIcons}>

                    <TouchableOpacity style={styles.iconButton} onPress={() => navigation.navigate('SupportiveMessages')}>
                        <Icon name="notifications-outline" size={24} color={Colors.textPrimary} />
                        {unreadCheers > 0 && (
                            <View style={styles.notificationBadge}>
                                <Text style={{ color: 'white', fontSize: 9, fontWeight: 'bold' }}>
                                    {unreadCheers > 9 ? '9+' : unreadCheers}
                                </Text>
                            </View>
                        )}
                    </TouchableOpacity>
                </View>
            </View>

            {/* Health Score Trends Chart */}
            <HealthScoreTrendsChart
                data={chartData}
                members={family ? members : (userProfile ? [userProfile] : [])}
                currentUserId={userProfile?.id}
            />




            {/* Leaderboard Header */}
            <View style={styles.tableHeaderContainer}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <Icon name="trophy" size={20} color="#EF4444" />
                    <Text style={{ fontSize: 18, fontWeight: '900', color: '#111827', fontFamily: 'Nunito_900Black' }}>Leaderboard</Text>
                </View>
                <TouchableOpacity onPress={cycleSort} style={{ backgroundColor: '#FFFFFF', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12, borderWidth: 1, borderColor: '#E5E7EB' }}>
                    <Text style={{ fontSize: 11, fontWeight: '700', color: '#3B82F6', fontFamily: 'Nunito_700Bold' }}>SORT: {sortBy.toUpperCase()}</Text>
                </TouchableOpacity>
            </View>

            <View style={styles.columnHeaders}>
                <Text style={[styles.colHeader, { width: 30, textAlign: 'center', marginRight: 8 }]}>#</Text>
                <Text style={[styles.colHeader, { flex: 1 }]}>MEMBER</Text>
                <Text style={[styles.colHeader, { width: 60, textAlign: 'center' }]}>SCORE</Text>
                <Text style={[styles.colHeader, { width: 70, textAlign: 'center' }]}>TREND</Text>
            </View>

            {/* List */}
            <View style={styles.listContainer}>
                {sortedMembers.map((member, index) => {
                    const isFirst = index === 0;
                    // Mock avatar colors for demo
                    const avatarBg = ['#DBEAFE', '#FCE7F3', '#FFEDD5'][index % 3];
                    const avatarText = ['#1E40AF', '#BE185D', '#9A3412'][index % 3];

                    const isSelf = member.user.id === userProfile?.id;
                    const isBlocked = blockedIds.includes(member.user.id);
                    const canCheer = !isSelf && !isBlocked;

                    return (
                        <TouchableOpacity
                            key={member.user.id}
                            style={styles.memberRow}
                            onPress={() => canCheer && openCheerModal(member.user)}
                            activeOpacity={canCheer ? 0.7 : 1}
                        >
                            {/* Rank */}
                            <View style={{ width: 30, alignItems: 'center', justifyContent: 'center', marginRight: 8 }}>
                                {isFirst ? (
                                    <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: '#FCD34D', alignItems: 'center', justifyContent: 'center', ...Shadows.sm }}>
                                        <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '900', fontFamily: 'Nunito_900Black' }}>1</Text>
                                    </View>
                                ) : (
                                    <Text style={{ color: '#9CA3AF', fontSize: 14, fontWeight: '700', fontFamily: 'Nunito_700Bold' }}>{index + 1}</Text>
                                )}
                            </View>

                            <View style={styles.memberInfo}>
                                <View style={[styles.avatar, { backgroundColor: avatarBg, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }]}>
                                    {member.user.avatarUrl ? (
                                        <Image
                                            source={{ uri: member.user.avatarUrl }}
                                            style={{ width: '100%', height: '100%' }}
                                            cachePolicy="memory-disk"
                                        />
                                    ) : (
                                        <Text style={{ fontSize: 16, fontWeight: '800', fontFamily: 'Nunito_800ExtraBold', color: avatarText }}>
                                            {member.user.displayName.substring(0, 2).toUpperCase()}
                                        </Text>
                                    )}
                                </View>
                                <View style={{ justifyContent: 'center' }}>
                                    <Text style={styles.memberName} numberOfLines={1}>
                                        {member.user.displayName}
                                    </Text>
                                    <Text style={{ fontSize: 12, fontWeight: '600', color: '#9CA3AF', fontFamily: 'Nunito_600SemiBold' }}>
                                        {member.streak}d Streak {member.streak > 0 ? '🔥' : ''}
                                    </Text>
                                </View>
                            </View>

                            {/* Score */}
                            <Text style={{ width: 60, textAlign: 'center', fontSize: 20, fontWeight: '800', color: '#1F2937', fontFamily: 'Nunito_800ExtraBold' }}>
                                {member.averageScore}
                            </Text>

                            {/* Trend */}
                            <View style={{ width: 70, paddingVertical: 6, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: member.trendPercentage >= 0 ? '#DCFCE7' : '#FEE2E2' }}>
                                <Text style={{ fontSize: 12, fontWeight: '800', fontFamily: 'Nunito_800ExtraBold', color: member.trendPercentage >= 0 ? '#166534' : '#991B1B' }}>
                                    {member.trendPercentage > 0 ? '+' : ''}{member.trendPercentage}%
                                </Text>
                            </View>
                        </TouchableOpacity>
                    );
                })}

                {sortedMembers.length === 0 && (
                    <View style={styles.emptyState}>
                        <Text style={styles.emptyText}>No data yet directly linked to members.</Text>
                    </View>
                )}
            </View>

            {/* Add Family Member Button */}
            <TouchableOpacity
                style={styles.addMemberButton}
                onPress={() => navigation.navigate('Family')}
            >
                <Icon name="add-circle" size={20} color={Colors.textSecondary} />
                <Text style={styles.addMemberText}>INVITE MEMBER</Text>
            </TouchableOpacity>

            {/* Cheer Modal */}
            <Modal
                animationType="slide"
                transparent={true}
                visible={cheerModalVisible}
                onRequestClose={() => setCheerModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Send a Cheer 🎉</Text>
                            <TouchableOpacity onPress={() => setCheerModalVisible(false)}>
                                <Icon name="close" size={24} color={Colors.textSecondary} />
                            </TouchableOpacity>
                        </View>
                        <Text style={styles.modalSubtitle}>
                            Motivate {selectedMember?.displayName}!
                        </Text>

                        <View style={styles.presetContainer}>
                            {PRESET_MESSAGES.map((preset, index) => (
                                <TouchableOpacity
                                    key={index}
                                    style={styles.presetButton}
                                    onPress={() => handleSendCheer(preset.text, preset.emoji)}
                                >
                                    <Text style={styles.presetEmoji}>{preset.emoji}</Text>
                                    <Text style={styles.presetText}>{preset.text}</Text>
                                </TouchableOpacity>
                            ))}
                        </View>

                        <Text style={styles.inputLabel}>Or write your own:</Text>
                        <TextInput
                            style={styles.textInput}
                            placeholder="Type a supportive message..."
                            value={cheerMessage}
                            onChangeText={setCheerMessage}
                            multiline
                            numberOfLines={3}
                        />

                        <TouchableOpacity
                            style={[styles.sendButton, !cheerMessage.trim() && styles.disabledButton]}
                            onPress={() => handleSendCheer(cheerMessage, undefined)}
                            disabled={!cheerMessage.trim()}
                        >
                            <Text style={styles.sendButtonText}>SEND MESSAGE</Text>
                        </TouchableOpacity>
                        <Text style={{ textAlign: 'center', fontSize: 10, color: Colors.textSecondary, marginTop: 12 }}>All messages are subject to moderation.</Text>
                    </View>
                </View>
            </Modal>

        </ScrollView >
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background,
    },
    scrollContent: {
        paddingBottom: 130,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingTop: 60,
        marginBottom: 24,
    },
    subtitle: {
        fontSize: 12,
        fontWeight: '700',
        color: '#14B8A6',
        letterSpacing: 1,
        marginBottom: 4,
        fontFamily: 'Nunito_700Bold',
    },
    title: {
        fontSize: 28,
        fontWeight: '800',
        color: Colors.textPrimary,
        fontFamily: 'Nunito_800ExtraBold',
    },
    headerIcons: {
        flexDirection: 'row',
        gap: 16,
    },
    iconButton: {
        padding: 8,
        backgroundColor: Colors.surface,
        borderRadius: 20,
        ...Shadows.sm,
    },
    notificationBadge: {
        position: 'absolute',
        top: 8,
        right: 8,
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: '#EF4444',
        borderWidth: 1,
        borderColor: Colors.surface,
    },
    tableHeaderContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        marginBottom: 16,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '800',
        color: '#6B7280',
        letterSpacing: 0.5,
        fontFamily: 'Nunito_800ExtraBold',
        textTransform: 'uppercase',
    },
    sortButton: {
        fontSize: 12,
        fontWeight: '700',
        color: '#3B82F6',
        fontFamily: 'Nunito_700Bold',
    },
    columnHeaders: {
        flexDirection: 'row',
        paddingHorizontal: 36, // 20 (screen pad) + 16 (card pad)
        marginBottom: 12,
    },
    colHeader: {
        fontSize: 11,
        fontWeight: '700',
        color: '#9CA3AF',
        letterSpacing: 0.5,
        fontFamily: 'Nunito_700Bold',
        textTransform: 'uppercase',
    },
    listContainer: {
        paddingHorizontal: 20,
        marginBottom: 24,
    },
    memberRow: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.surface,
        borderRadius: 20,
        padding: 16,
        marginBottom: 12,
        ...Shadows.sm,
    },
    memberInfo: {
        flex: 2,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    rankCircle: {
        width: 24,
        height: 24,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
    },
    rankText: {
        fontSize: 12,
        fontWeight: '800',
        color: '#FFFFFF',
        fontFamily: 'Nunito_800ExtraBold',
    },
    avatar: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#E5E7EB',
    },
    memberName: {
        fontSize: 16,
        fontWeight: '800',
        color: '#1F2937',
        fontFamily: 'Nunito_800ExtraBold',
    },
    scoreText: {
        width: 50,
        textAlign: 'center',
        fontSize: 18,
        fontWeight: '800',
        fontFamily: 'Nunito_800ExtraBold',
    },
    streakText: {
        width: 50,
        textAlign: 'center',
        fontSize: 15,
        fontWeight: '600',
        color: '#6B7280',
        fontFamily: 'Nunito_600SemiBold',
    },
    trendContainer: {
        width: 50,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'flex-end',
    },
    trendText: {
        fontSize: 13,
        fontWeight: '800',
        fontFamily: 'Nunito_800ExtraBold',
        textAlign: 'right',
    },
    emptyState: {
        padding: 20,
        alignItems: 'center',
    },
    emptyText: {
        color: Colors.textSecondary,
        fontFamily: 'Nunito_600SemiBold',
    },
    inviteCard: {
        marginHorizontal: 20,
        backgroundColor: Colors.surface,
        borderRadius: 20,
        padding: 16,
        marginBottom: 24,
        borderWidth: 1,
        borderColor: Colors.primary + '20',
        ...Shadows.sm,
    },
    inviteCardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        marginBottom: 8,
    },
    inviteCardLabel: {
        fontSize: 11,
        fontWeight: '700',
        color: Colors.textSecondary,
        letterSpacing: 0.5,
        fontFamily: 'Nunito_700Bold',
    },
    inviteCodeText: {
        fontSize: 24,
        fontWeight: '800',
        color: Colors.primary,
        letterSpacing: 4,
        textAlign: 'center',
        marginBottom: 12,
        fontFamily: 'Nunito_800ExtraBold',
    },
    inviteActions: {
        flexDirection: 'row',
        gap: 12,
        justifyContent: 'center',
    },
    inviteCopyBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingVertical: 8,
        paddingHorizontal: 16,
        borderRadius: 20,
        borderWidth: 1.5,
        borderColor: Colors.primary,
    },
    inviteCopyText: {
        fontSize: 13,
        fontWeight: '700',
        color: Colors.primary,
        fontFamily: 'Nunito_700Bold',
    },
    inviteShareBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingVertical: 8,
        paddingHorizontal: 16,
        borderRadius: 20,
        backgroundColor: Colors.primary,
    },
    inviteShareText: {
        fontSize: 13,
        fontWeight: '700',
        color: '#FFFFFF',
        fontFamily: 'Nunito_700Bold',
    },
    addMemberButton: {
        marginTop: 24,
        marginHorizontal: 20,
        backgroundColor: '#FF9F9F',
        paddingVertical: 16,
        borderRadius: 20,
        alignItems: 'center',
        ...Shadows.md,
    },
    addMemberText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: '800',
        fontFamily: 'Nunito_800ExtraBold',
    },
    // Cheer Styles
    cheerButton: {
        justifyContent: 'center',
        alignItems: 'center',
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: Colors.background,
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        padding: 24,
        minHeight: 500,
        ...Shadows.lg,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    modalTitle: {
        fontSize: 24,
        fontWeight: '800',
        color: Colors.textPrimary,
        fontFamily: 'Nunito_800ExtraBold',
    },
    modalSubtitle: {
        fontSize: 16,
        color: Colors.textSecondary,
        fontFamily: 'Nunito_600SemiBold',
        marginBottom: 24,
    },
    presetContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 12,
        marginBottom: 24,
    },
    presetButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.surface,
        paddingVertical: 12,
        paddingHorizontal: 16,
        borderRadius: 16,
        gap: 8,
        borderWidth: 1,
        borderColor: Colors.border,
        ...Shadows.sm,
    },
    presetEmoji: {
        fontSize: 18,
    },
    presetText: {
        fontSize: 14,
        fontWeight: '700',
        color: Colors.textPrimary,
        fontFamily: 'Nunito_700Bold',
    },
    inputLabel: {
        fontSize: 14,
        fontWeight: '700',
        color: Colors.textSecondary,
        marginBottom: 8,
        fontFamily: 'Nunito_700Bold',
    },
    textInput: {
        backgroundColor: Colors.surface,
        borderRadius: 16,
        padding: 16,
        height: 100,
        textAlignVertical: 'top',
        fontSize: 16,
        fontFamily: 'Nunito_600SemiBold',
        color: Colors.textPrimary,
        marginBottom: 24,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    sendButton: {
        backgroundColor: Colors.primary,
        paddingVertical: 16,
        borderRadius: 20,
        alignItems: 'center',
        ...Shadows.md,
    },
    disabledButton: {
        backgroundColor: Colors.textMuted,
        opacity: 0.7,
    },
    sendButtonText: {
        color: 'white',
        fontSize: 16,
        fontWeight: '800',
        fontFamily: 'Nunito_800ExtraBold',
    },
});
