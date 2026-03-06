import React, { useState, useEffect, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    TextInput,
    TouchableOpacity,
    KeyboardAvoidingView,
    Platform,
    Image,
    SafeAreaView,
    Alert,
    ActionSheetIOS,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import Icon from 'react-native-vector-icons/Ionicons';
import { format } from 'date-fns';
import { Colors, FontSize, Spacing } from '../../constants/theme';
import { CommunityStackParamList, ProfileStackParamList, CommunityPost } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { subscribeToReplies, addCommunityReply, deleteCommunityReply, CommunityReply } from '../../services/communityService';
import { submitReport, blockUser, getBlockedUserIds, REPORT_REASONS } from '../../services/moderationService';

type Props = NativeStackScreenProps<CommunityStackParamList & ProfileStackParamList, 'ThreadDetail'>;

const ThreadDetailScreen: React.FC<Props> = ({ route, navigation }) => {
    const { postId } = route.params;
    const { user } = useAuth();
    const [replies, setReplies] = useState<CommunityReply[]>([]);
    const [newReply, setNewReply] = useState('');
    const [sending, setSending] = useState(false);
    const [blockedIds, setBlockedIds] = useState<string[]>([]);
    const flatListRef = useRef<FlatList>(null);

    useEffect(() => {
        if (user?.id) {
            getBlockedUserIds(user.id).then(setBlockedIds).catch(console.error);
        }
    }, [user?.id]);

    useEffect(() => {
        const unsubscribe = subscribeToReplies(postId, (updatedReplies) => {
            setReplies(updatedReplies);
        });
        return () => unsubscribe();
    }, [postId]);

    const handleSendReply = async () => {
        if (!newReply.trim() || !user) {return;}

        setSending(true);
        try {
            await addCommunityReply({
                postId,
                userId: user.id,
                userName: user.user_metadata?.full_name || user.email || 'Anonymous',
                userAvatarUrl: user.user_metadata?.avatar_url,
                content: newReply.trim(),
            });
            setNewReply('');
            // Scroll to bottom after reply
            setTimeout(() => flatListRef.current?.scrollToEnd(), 300);
        } catch (error) {
            console.error('Failed to send reply:', error);
        } finally {
            setSending(false);
        }
    };

    const handleDeleteReply = (replyId: string) => {
        Alert.alert(
            'Delete Reply',
            'Are you sure you want to delete this reply?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        // Find the original reply to revert
                        const replyToDelete = replies.find(r => r.id === replyId);
                        // Optimistically remove
                        setReplies(prev => prev.filter(r => r.id !== replyId));
                        try {
                            await deleteCommunityReply(replyId);
                        } catch (error) {
                            // Revert if error
                            if (replyToDelete) {
                                setReplies(prev => [...prev, replyToDelete].sort((a, b) =>
                                    new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
                                ));
                            }
                            console.error('Failed to delete reply:', error);
                            Alert.alert('Error', 'Failed to delete reply');
                        }
                    },
                },
            ]
        );
    };

    const handleReport = (item: CommunityReply) => {
        if (!user) {return;}
        const options = REPORT_REASONS.map(r => r.label);
        options.push('Cancel');
        const cancelButtonIndex = options.length - 1;

        ActionSheetIOS.showActionSheetWithOptions(
            {
                options,
                cancelButtonIndex,
                title: 'Report Reply',
                message: 'Why are you reporting this reply?',
            },
            async (buttonIndex) => {
                if (buttonIndex !== cancelButtonIndex) {
                    try {
                        const reason = REPORT_REASONS[buttonIndex].value;
                        await submitReport(user.id, item.userId, reason, item.id);
                        Alert.alert('Reported', 'Thank you for helping keep our community safe.');
                    } catch (error) {
                        console.error('Error reporting:', error);
                        Alert.alert('Error', 'Could not submit report.');
                    }
                }
            }
        );
    };

    const handleBlock = (item: CommunityReply) => {
        if (!user) {return;}
        Alert.alert(
            'Block User?',
            `You will no longer see replies from ${item.userName}.`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Block',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await blockUser(user.id, item.userId);
                            setBlockedIds(prev => [...prev, item.userId]);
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

    const handleMoreOptions = (item: CommunityReply) => {
        if (!user) {return;}

        if (item.userId === user.id) {
            ActionSheetIOS.showActionSheetWithOptions(
                {
                    options: ['Delete Reply', 'Cancel'],
                    destructiveButtonIndex: 0,
                    cancelButtonIndex: 1,
                },
                (buttonIndex) => {
                    if (buttonIndex === 0) {
                        handleDeleteReply(item.id);
                    }
                }
            );
        } else {
            ActionSheetIOS.showActionSheetWithOptions(
                {
                    options: ['Report Reply', 'Block User', 'Cancel'],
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
        }
    };

    const renderReply = ({ item }: { item: CommunityReply }) => (
        <View style={styles.replyContainer}>
            <View style={styles.replyHeader}>
                {item.userAvatarUrl ? (
                    <Image source={{ uri: item.userAvatarUrl }} style={styles.avatar} />
                ) : (
                    <View style={[styles.avatar, styles.placeholderAvatar]}>
                        <Icon name="person" size={20} color={Colors.textMuted} />
                    </View>
                )}
                <View style={styles.replyInfo}>
                    <Text style={styles.userName}>{item.userName}</Text>
                    <Text style={styles.timestamp}>{format(new Date(item.createdAt), 'MMM d, h:mm a')}</Text>
                </View>
                <TouchableOpacity onPress={() => handleMoreOptions(item)} style={{ padding: Spacing.xs }}>
                    <Icon name="ellipsis-horizontal" size={20} color={Colors.textMuted} />
                </TouchableOpacity>
            </View>
            <Text style={styles.replyContent}>{item.content}</Text>
        </View>
    );

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                    <Icon name="chevron-back" size={28} color={Colors.textPrimary} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Thread</Text>
                <View style={{ width: 40 }} />
            </View>

            <FlatList
                ref={flatListRef}
                data={replies.filter(reply => !blockedIds.includes(reply.userId))}
                keyExtractor={(item) => item.id}
                renderItem={renderReply}
                contentContainerStyle={styles.listContent}
                ListEmptyComponent={
                    <View style={styles.emptyContainer}>
                        <Icon name="chatbubbles-outline" size={48} color={Colors.textMuted} />
                        <Text style={styles.emptyText}>No replies yet. Be the first to reply!</Text>
                    </View>
                }
            />

            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
            >
                <View style={styles.inputContainer}>
                    <TextInput
                        style={styles.input}
                        placeholder="Write a reply..."
                        value={newReply}
                        onChangeText={setNewReply}
                        multiline
                    />
                    <TouchableOpacity
                        onPress={handleSendReply}
                        disabled={!newReply.trim() || sending}
                        style={[styles.sendButton, (!newReply.trim() || sending) && styles.sendButtonDisabled]}
                    >
                        <Icon name="send" size={24} color="white" />
                    </TouchableOpacity>
                </View>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: Spacing.md,
        paddingVertical: Spacing.sm,
        borderBottomWidth: 1,
        borderBottomColor: Colors.divider,
    },
    backButton: {
        padding: Spacing.xs,
    },
    headerTitle: {
        fontSize: FontSize.lg,
        fontWeight: '700',
        color: Colors.textPrimary,
        fontFamily: 'Nunito_700Bold',
    },
    listContent: {
        padding: Spacing.md,
        paddingBottom: 100,
    },
    replyContainer: {
        backgroundColor: Colors.surface,
        borderRadius: 16,
        padding: Spacing.md,
        marginBottom: Spacing.md,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
    },
    replyHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: Spacing.sm,
    },
    avatar: {
        width: 36,
        height: 36,
        borderRadius: 18,
        marginRight: Spacing.sm,
    },
    placeholderAvatar: {
        backgroundColor: Colors.divider,
        justifyContent: 'center',
        alignItems: 'center',
    },
    replyInfo: {
        flex: 1,
    },
    userName: {
        fontSize: FontSize.sm,
        fontWeight: '700',
        color: Colors.textPrimary,
        fontFamily: 'Nunito_700Bold',
    },
    timestamp: {
        fontSize: FontSize.xs,
        color: Colors.textMuted,
    },
    replyContent: {
        fontSize: FontSize.md,
        color: Colors.textPrimary,
        lineHeight: 20,
    },
    emptyContainer: {
        alignItems: 'center',
        marginTop: 100,
    },
    emptyText: {
        marginTop: Spacing.md,
        color: Colors.textMuted,
        fontSize: FontSize.md,
        textAlign: 'center',
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: Spacing.md,
        backgroundColor: Colors.surface,
        borderTopWidth: 1,
        borderTopColor: Colors.divider,
    },
    input: {
        flex: 1,
        backgroundColor: Colors.background,
        borderRadius: 20,
        paddingHorizontal: Spacing.md,
        paddingVertical: Spacing.sm,
        marginRight: Spacing.sm,
        fontSize: FontSize.md,
        maxHeight: 100,
    },
    sendButton: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: Colors.salmon,
        justifyContent: 'center',
        alignItems: 'center',
    },
    sendButtonDisabled: {
        backgroundColor: Colors.textMuted,
    },
});

export default ThreadDetailScreen;
