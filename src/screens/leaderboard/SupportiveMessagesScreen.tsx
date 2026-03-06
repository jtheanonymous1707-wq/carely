import React, { useEffect, useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    TouchableOpacity,
    ActivityIndicator,
    Alert,
    ActionSheetIOS,
    Platform,
} from 'react-native';
import { Image } from 'expo-image';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Icon from 'react-native-vector-icons/Ionicons';
import { formatDistanceToNow } from 'date-fns';

import { supabase } from '../../services/supabase';
import { useAuth } from '../../context/AuthContext';
import { SupportiveMessage, LeaderboardStackParamList, User } from '../../types';
import { Colors, Shadows } from '../../constants/theme';
import { submitReport, blockUser, getBlockedUserIds, REPORT_REASONS } from '../../services/moderationService';

type Nav = NativeStackNavigationProp<LeaderboardStackParamList, 'SupportiveMessages'>;

export default function SupportiveMessagesScreen() {
    const navigation = useNavigation<Nav>();
    const { user, userProfile } = useAuth();
    const [messages, setMessages] = useState<(SupportiveMessage & { sender?: User })[]>([]);
    const [loading, setLoading] = useState(true);
    const [blockedIds, setBlockedIds] = useState<string[]>([]);

    useEffect(() => {
        if (!user) {return;}

        fetchMessages();
        markAsRead();

        // Subscribe to new messages while on this screen
        const channel = supabase
            .channel(`public:supportive_messages:receiver_id=eq.${user.id}`)
            .on(
                'postgres_changes',
                {
                    event: 'INSERT',
                    schema: 'public',
                    table: 'supportive_messages',
                    filter: `receiver_id=eq.${user.id}`,
                },
                () => {
                    fetchMessages();
                    markAsRead();
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [user]);

    const fetchMessages = async () => {
        try {
            if (!user) {return;}

            // 1. Fetch blocked users first
            const bIds = await getBlockedUserIds(user.id);
            setBlockedIds(bIds);

            // Fetch messages
            const { data: messagesData, error: messagesError } = await supabase
                .from('supportive_messages')
                .select('*')
                .eq('receiver_id', user.id)
                .order('created_at', { ascending: false })
                .limit(50);

            if (messagesError) {throw messagesError;}

            if (!messagesData || messagesData.length === 0) {
                setMessages([]);
                setLoading(false);
                return;
            }

            // Get unique sender IDs
            const senderIds = [...new Set(messagesData.map(m => m.sender_id))];

            // Fetch sender profiles
            const { data: usersData, error: usersError } = await supabase
                .from('users')
                .select('id, display_name, avatar_url')
                .in('id', senderIds);

            if (usersError) {throw usersError;}

            // Map senders to messages
            const usersMap = new Map(usersData?.map(u => [u.id, {
                ...u,
                // Map snake_case from DB to camelCase for User type
                displayName: u.display_name,
                avatarUrl: u.avatar_url,
                familyId: null, // Partial data
                email: '', // Partial data
                role: 'member', // Default
                createdAt: '',
            } as User]) || []);

            const enrichedMessages = messagesData
                .filter(m => !bIds.includes(m.sender_id)) // Filter out blocked users
                .map(m => ({
                    id: m.id,
                    familyId: m.family_id,
                    senderId: m.sender_id,
                    receiverId: m.receiver_id,
                    message: m.message,
                    emoji: m.emoji,
                    isRead: m.is_read,
                    createdAt: m.created_at,
                    sender: usersMap.get(m.sender_id),
                }));

            setMessages(enrichedMessages);
        } catch (error) {
            console.error('Error fetching messages:', error);
            Alert.alert('Error', 'Failed to load messages');
        } finally {
            setLoading(false);
        }
    };

    const markAsRead = async () => {
        if (!user) {return;}

        await supabase
            .from('supportive_messages')
            .update({ is_read: true })
            .eq('receiver_id', user.id)
            .eq('is_read', false);
    };

    const handleReport = (item: SupportiveMessage & { sender?: User }) => {
        if (!user) {return;}

        const options = REPORT_REASONS.map(r => r.label);
        options.push('Cancel');
        const cancelButtonIndex = options.length - 1;

        ActionSheetIOS.showActionSheetWithOptions(
            {
                options,
                cancelButtonIndex,
                title: 'Report Content',
                message: 'Why are you reporting this message?',
            },
            async (buttonIndex) => {
                if (buttonIndex !== cancelButtonIndex) {
                    try {
                        const reason = REPORT_REASONS[buttonIndex].value;
                        await submitReport(user.id, item.senderId, reason, item.id);
                        Alert.alert('Reported', 'Thank you for helping keep our community safe.');
                    } catch (error) {
                        console.error('Error reporting:', error);
                        Alert.alert('Error', 'Could not submit report.');
                    }
                }
            }
        );
    };

    const handleBlock = (item: SupportiveMessage & { sender?: User }) => {
        if (!user) {return;}

        Alert.alert(
            'Block User?',
            `You will no longer receive messages from ${item.sender?.displayName || 'this user'}.`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Block',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await blockUser(user.id, item.senderId);
                            setBlockedIds(prev => [...prev, item.senderId]);
                            setMessages(prev => prev.filter(m => m.senderId !== item.senderId));
                            Alert.alert('Blocked', 'User has been blocked.');
                        } catch (error) {
                            console.error('Error blocking user:', error);
                            Alert.alert('Error', 'Could not block user.');
                        }
                    },
                },
            ]
        );
    };

    const handleLongPress = (item: SupportiveMessage & { sender?: User }) => {
        if (Platform.OS === 'ios') {
            ActionSheetIOS.showActionSheetWithOptions(
                {
                    options: ['Report Message', 'Block User', 'Cancel'],
                    destructiveButtonIndex: 1,
                    cancelButtonIndex: 2,
                },
                (buttonIndex) => {
                    if (buttonIndex === 0) {
                        handleReport(item);
                    } else if (buttonIndex === 1) {
                        handleBlock(item);
                    }
                }
            );
        } else {
            Alert.alert(
                'Message Options',
                '',
                [
                    { text: 'Report Message', onPress: () => handleReport(item) },
                    { text: 'Block User', onPress: () => handleBlock(item), style: 'destructive' },
                    { text: 'Cancel', style: 'cancel' },
                ]
            );
        }
    };

    const renderItem = ({ item }: { item: SupportiveMessage & { sender?: User } }) => {
        return (
            <TouchableOpacity
                style={styles.messageCard}
                onLongPress={() => handleLongPress(item)}
                delayLongPress={500}
                activeOpacity={0.8}
            >
                <View style={styles.avatarContainer}>
                    {item.sender?.avatarUrl ? (
                        <Image
                            source={{ uri: item.sender.avatarUrl }}
                            style={styles.avatarImage}
                            cachePolicy="memory-disk"
                        />
                    ) : (
                        <View style={[styles.avatarImage, { backgroundColor: '#E0E7FF', alignItems: 'center', justifyContent: 'center' }]}>
                            <Text style={{ fontSize: 16, fontWeight: '800', color: '#4F46E5', fontFamily: 'Nunito_800ExtraBold' }}>
                                {(item.sender?.displayName || '?').substring(0, 2).toUpperCase()}
                            </Text>
                        </View>
                    )}
                    {item.emoji && (
                        <View style={styles.emojiBadge}>
                            <Text style={{ fontSize: 14 }}>{item.emoji}</Text>
                        </View>
                    )}
                </View>

                <View style={styles.contentContainer}>
                    <View style={styles.headerRow}>
                        <Text style={styles.senderName}>{item.sender?.displayName || 'Family Member'}</Text>
                        <Text style={styles.timeText}>
                            {formatDistanceToNow(new Date(item.createdAt), { addSuffix: true })}
                        </Text>
                    </View>
                    <Text style={styles.messageText}>{item.message}</Text>
                </View>
            </TouchableOpacity>
        );
    };

    return (
        <View style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                    <Icon name="arrow-back" size={24} color={Colors.textPrimary} />
                </TouchableOpacity>
                <Text style={styles.title}>Inbox</Text>
                <View style={{ width: 40 }} />
            </View>
            <Text style={{ textAlign: 'center', fontSize: 12, color: Colors.textSecondary, marginBottom: 8, paddingHorizontal: 20 }}>Long-press any message to Report or Block the user.</Text>

            {loading ? (
                <View style={styles.centerContainer}>
                    <ActivityIndicator size="large" color={Colors.primary} />
                </View>
            ) : (
                <FlatList
                    data={messages}
                    renderItem={renderItem}
                    keyExtractor={item => item.id}
                    contentContainerStyle={styles.listContent}
                    ListEmptyComponent={
                        <View style={styles.emptyState}>
                            <View style={styles.emptyIconContainer}>
                                <Icon name="chatbubbles-outline" size={48} color={Colors.textSecondary} />
                            </View>
                            <Text style={styles.emptyTitle}>No cheers yet</Text>
                            <Text style={styles.emptyText}>
                                Encourage your family members to start a conversation! 🎉
                            </Text>
                        </View>
                    }
                />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingTop: 60,
        paddingBottom: 20,
        backgroundColor: Colors.background,
    },
    backButton: {
        padding: 8,
        backgroundColor: Colors.surface,
        borderRadius: 20,
        ...Shadows.sm,
    },
    title: {
        fontSize: 20,
        fontWeight: '800',
        color: Colors.textPrimary,
        fontFamily: 'Nunito_800ExtraBold',
    },
    centerContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    listContent: {
        padding: 20,
        paddingBottom: 40,
    },
    messageCard: {
        flexDirection: 'row',
        backgroundColor: Colors.surface,
        borderRadius: 20,
        padding: 16,
        marginBottom: 12,
        ...Shadows.sm,
    },
    avatarContainer: {
        marginRight: 16,
    },
    avatarImage: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: '#F3F4F6',
    },
    emojiBadge: {
        position: 'absolute',
        bottom: -4,
        right: -4,
        width: 24,
        height: 24,
        borderRadius: 12,
        backgroundColor: '#FFFFFF',
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 2,
        borderColor: Colors.surface,
        elevation: 2,
    },
    contentContainer: {
        flex: 1,
        justifyContent: 'center',
    },
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 4,
    },
    senderName: {
        fontSize: 16,
        fontWeight: '800',
        color: Colors.textPrimary,
        fontFamily: 'Nunito_800ExtraBold',
    },
    timeText: {
        fontSize: 12,
        color: Colors.textSecondary,
        fontFamily: 'Nunito_400Regular',
    },
    messageText: {
        fontSize: 14,
        color: '#4B5563',
        lineHeight: 20,
        fontFamily: 'Nunito_600SemiBold',
    },
    emptyState: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingTop: 100,
        paddingHorizontal: 40,
    },
    emptyIconContainer: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: '#F3F4F6',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 20,
    },
    emptyTitle: {
        fontSize: 18,
        fontWeight: '800',
        color: Colors.textPrimary,
        marginBottom: 8,
        fontFamily: 'Nunito_800ExtraBold',
    },
    emptyText: {
        fontSize: 14,
        color: Colors.textSecondary,
        textAlign: 'center',
        fontFamily: 'Nunito_600SemiBold',
        lineHeight: 22,
    },
});
