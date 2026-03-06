import React, { useState, useEffect, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    Image,
    TouchableOpacity,
    TextInput,
    StatusBar,
    ActivityIndicator,
    Alert,
    Keyboard,
    ScrollView,
    ActionSheetIOS,
} from 'react-native';
import { launchImageLibrary } from 'react-native-image-picker';
import { useSafeAreaInsets, SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Ionicons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { formatDistanceToNow } from 'date-fns';
import { Colors, Theme, FontSize, Spacing, BorderRadius } from '../../constants/theme';
import { CommunityPost, CommunityStackParamList } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useFamily } from '../../context/FamilyContext';
import {
    subscribeToCommunityPosts,
    addCommunityPost,
    toggleLike,
    deleteCommunityPost,
} from '../../services/communityService';
import { submitReport, blockUser, getBlockedUserIds, REPORT_REASONS } from '../../services/moderationService';

type TabOption = 'recent' | 'top_rated' | 'my_feedback';

const EMOJIS = ['😀', '😂', '😍', '🙏', '👏', '💪', '🔥', '✨', '❤️', '👍', '😊', '🙌', '💯', '🚀', '⭐'];

export default function CommunityScreen() {
    const insets = useSafeAreaInsets();
    const navigation = useNavigation<NativeStackNavigationProp<CommunityStackParamList>>();
    const { user, userProfile } = useAuth();
    const { family } = useFamily();

    const [activeTab, setActiveTab] = useState<TabOption>('recent');
    const [posts, setPosts] = useState<CommunityPost[]>([]);
    const [inputText, setInputText] = useState('');
    const [loading, setLoading] = useState(true);
    const [posting, setPosting] = useState(false);
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);
    const [blockedIds, setBlockedIds] = useState<string[]>([]);

    useEffect(() => {
        if (user?.id) {
            getBlockedUserIds(user.id).then(setBlockedIds).catch(console.error);
        }
    }, [user?.id]);

    // Subscribe to posts
    useEffect(() => {
        if (!family?.id || !user?.id) {
            setLoading(false);
            return;
        }

        setLoading(true);
        const unsubscribe = subscribeToCommunityPosts(
            family.id,
            user.id,
            activeTab,
            (updatedPosts) => {
                setPosts(updatedPosts);
                setLoading(false);
            },
        );

        return unsubscribe;
    }, [family?.id, user?.id, activeTab]);

    // ─── Post a new feedback ────────────────────────────────────

    const handlePost = useCallback(async () => {
        if (!inputText.trim() || !user?.id || !userProfile || !family?.id) {
            return;
        }

        Keyboard.dismiss();
        setPosting(true);
        try {
            await addCommunityPost({
                familyId: family.id,
                userId: user.id,
                userName: userProfile.displayName || 'Anonymous',
                userAvatarUrl: userProfile.avatarUrl || undefined,
                content: inputText.trim(),
                type: 'feedback',
            });
            setInputText('');
            setShowEmojiPicker(false);
        } catch (err) {
            Alert.alert('Error', 'Failed to post. Please try again.');
        } finally {
            setPosting(false);
        }
    }, [inputText, user?.id, userProfile, family?.id]);

    const handleEmojiSelect = (emoji: string) => {
        setInputText(prev => prev + emoji);
    };

    const handleSelectImage = async () => {
        const result = await launchImageLibrary({
            mediaType: 'photo',
            quality: 0.8,
        });

        if (result.didCancel) {return;}
        if (result.errorCode) {
            Alert.alert('Error', result.errorMessage || 'Failed to select image');
            return;
        }

        const asset = result.assets?.[0];
        if (asset?.uri) {
            // For now, we just notify that we have the image.
            // Full upload logic would require a storage service.
            Alert.alert('Image Selected', 'Photo upload feature is being integrated with backend storage.');
        }
    };

    // ─── Toggle like ────────────────────────────────────────────

    const handleToggleLike = useCallback(async (post: CommunityPost) => {
        if (!user?.id) {
            return;
        }
        try {
            await toggleLike(post.id, user.id, post.hasLiked);
        } catch (err) {
            console.error('Failed to toggle like:', err);
        }
    }, [user?.id]);

    // ─── Delete own post ────────────────────────────────────────

    const handleDeletePost = useCallback((post: CommunityPost) => {
        if (post.userId !== user?.id) {
            return;
        }
        Alert.alert('Delete Post', 'Are you sure you want to delete this post?', [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Delete',
                style: 'destructive',
                onPress: async () => {
                    try {
                        // Optimistically remove from state for immediate UI update
                        setPosts((prevPosts) => prevPosts.filter((p) => p.id !== post.id));
                        await deleteCommunityPost(post.id);
                    } catch (err) {
                        // Revert on error (optional, but good UX)
                        setPosts((prevPosts) => [...prevPosts, post]);
                        Alert.alert('Error', 'Failed to delete post.');
                    }
                },
            },
        ]);
    }, [user?.id]);

    const handleReport = (item: CommunityPost) => {
        if (!user) {return;}
        const options = REPORT_REASONS.map(r => r.label);
        options.push('Cancel');
        const cancelButtonIndex = options.length - 1;

        ActionSheetIOS.showActionSheetWithOptions(
            {
                options,
                cancelButtonIndex,
                title: 'Report Content',
                message: 'Why are you reporting this post?',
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

    const handleBlock = (item: CommunityPost) => {
        if (!user) {return;}
        Alert.alert(
            'Block User?',
            `You will no longer see posts from ${item.userName}.`,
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

    const handleMoreOptions = (item: CommunityPost) => {
        if (!user) {return;}

        if (item.userId === user.id) {
            ActionSheetIOS.showActionSheetWithOptions(
                {
                    options: ['Delete Post', 'Cancel'],
                    destructiveButtonIndex: 0,
                    cancelButtonIndex: 1,
                },
                (buttonIndex) => {
                    if (buttonIndex === 0) {
                        handleDeletePost(item);
                    }
                }
            );
        } else {
            ActionSheetIOS.showActionSheetWithOptions(
                {
                    options: ['Report Post', 'Block User', 'Cancel'],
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

    // ─── Time formatting ────────────────────────────────────────

    const formatTime = (dateStr: string) => {
        try {
            return formatDistanceToNow(new Date(dateStr), { addSuffix: false }).toUpperCase() + ' AGO';
        } catch {
            return '';
        }
    };

    // ─── Render post card ───────────────────────────────────────

    const renderPost = ({ item }: { item: CommunityPost }) => (
        <View style={styles.postCard}>
            <View style={styles.postHeader}>
                {item.userAvatarUrl ? (
                    <Image source={{ uri: item.userAvatarUrl }} style={styles.avatar} />
                ) : (
                    <View style={[styles.avatar, styles.avatarPlaceholder]}>
                        <Icon name="person" size={20} color={Colors.textMuted} />
                    </View>
                )}
                <View style={styles.userInfo}>
                    <Text style={styles.userName}>{item.userName}</Text>
                    <Text style={styles.timeAgo}>{formatTime(item.createdAt)}</Text>
                </View>
                <TouchableOpacity
                    style={styles.moreButton}
                    onPress={() => handleMoreOptions(item)}
                >
                    <Icon name="ellipsis-horizontal" size={20} color={Colors.textMuted} />
                </TouchableOpacity>
            </View>

            <Text style={styles.postContent}>{item.content}</Text>

            <View style={styles.postFooter}>
                <View style={styles.actionsLeft}>
                    <TouchableOpacity
                        style={styles.actionButton}
                        onPress={() => handleToggleLike(item)}
                    >
                        <Icon
                            name={item.hasLiked ? 'heart' : 'heart-outline'}
                            size={20}
                            color={item.hasLiked ? Colors.salmon : Colors.textSecondary}
                        />
                        <Text style={[
                            styles.actionText,
                            item.hasLiked && { color: Colors.textPrimary },
                        ]}>
                            {item.likesCount}
                        </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={styles.actionButton}
                        onPress={() => navigation.navigate('ThreadDetail', { postId: item.id })}
                    >
                        <Icon name="chatbubble-outline" size={20} color={Colors.textSecondary} />
                        <Text style={styles.actionText}>
                            {item.replyCount > 0 ? `${item.replyCount} Replies` : 'Reply'}
                        </Text>
                    </TouchableOpacity>
                </View>

                {item.replyCount > 0 && (
                    <TouchableOpacity onPress={() => navigation.navigate('ThreadDetail', { postId: item.id })}>
                        <Text style={styles.viewThreadText}>View Thread</Text>
                    </TouchableOpacity>
                )}
            </View>
        </View>
    );

    // ─── Empty / No family states ───────────────────────────────

    const renderEmptyState = () => {
        if (!family?.id) {
            return (
                <View style={styles.emptyContainer}>
                    <Icon name="people-outline" size={48} color={Colors.textMuted} />
                    <Text style={styles.emptyTitle}>Join a Family First</Text>
                    <Text style={styles.emptySubtitle}>
                        You need to be part of a family to see and post community feedback.
                    </Text>
                </View>
            );
        }
        return (
            <View style={styles.emptyContainer}>
                <Icon name="chatbubbles-outline" size={48} color={Colors.textMuted} />
                <Text style={styles.emptyTitle}>No posts yet</Text>
                <Text style={styles.emptySubtitle}>
                    Be the first to share your feedback with the family!
                </Text>
            </View>
        );
    };

    return (
        <View style={styles.container}>
            <StatusBar barStyle="dark-content" backgroundColor={Colors.background} />

            {/* Header */}
            <SafeAreaView edges={['top']} style={styles.headerContainer}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                        <Icon name="arrow-back" size={24} color={Colors.textPrimary} />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>COMMUNITY FEEDBACK</Text>
                    <View style={styles.headerSpacer} />
                </View>
            </SafeAreaView>

            <FlatList
                data={posts.filter(post => !blockedIds.includes(post.userId))}
                keyExtractor={(item) => item.id}
                renderItem={renderPost}
                contentContainerStyle={[
                    styles.listContent,
                    { paddingBottom: insets.bottom + 100 },
                ]}
                showsVerticalScrollIndicator={false}
                ListHeaderComponent={(
                    <View>
                        <View style={styles.heroSection}>
                            <Text style={styles.heroTitle}>Help us improve.</Text>
                            <Text style={styles.heroSubtitle}>
                                Your insights help us build a better experience for everyone.
                            </Text>

                            {family?.id && (
                                <View style={styles.inputCard}>
                                    <TextInput
                                        style={styles.textInput}
                                        placeholder="What's on your mind?"
                                        placeholderTextColor={Colors.textMuted}
                                        multiline
                                        value={inputText}
                                        onChangeText={setInputText}
                                        editable={!posting}
                                    />
                                    <View style={styles.inputActions}>
                                        <View style={styles.inputIcons}>
                                            <TouchableOpacity
                                                style={styles.iconButton}
                                                onPress={handleSelectImage}
                                            >
                                                <Icon name="camera-outline" size={22} color={Colors.textMuted} />
                                            </TouchableOpacity>
                                            <TouchableOpacity
                                                style={styles.iconButton}
                                                onPress={() => setShowEmojiPicker(!showEmojiPicker)}
                                            >
                                                <Icon
                                                    name={showEmojiPicker ? 'happy' : 'happy-outline'}
                                                    size={22}
                                                    color={showEmojiPicker ? Colors.primary : Colors.textMuted}
                                                />
                                            </TouchableOpacity>
                                        </View>
                                        <TouchableOpacity
                                            style={[
                                                styles.postButton,
                                                (!inputText.trim() || posting) && styles.postButtonDisabled,
                                            ]}
                                            onPress={handlePost}
                                            disabled={!inputText.trim() || posting}
                                        >
                                            {posting ? (
                                                <ActivityIndicator size="small" color="white" />
                                            ) : (
                                                <>
                                                    <Text style={styles.postButtonText}>Post</Text>
                                                    <Icon name="arrow-up" size={16} color="white" style={styles.postButtonIcon} />
                                                </>
                                            )}
                                        </TouchableOpacity>
                                    </View>

                                    {showEmojiPicker && (
                                        <View style={styles.emojiPicker}>
                                            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                                                {EMOJIS.map((emoji, index) => (
                                                    <TouchableOpacity
                                                        key={index}
                                                        style={styles.emojiButton}
                                                        onPress={() => handleEmojiSelect(emoji)}
                                                    >
                                                        <Text style={styles.emojiText}>{emoji}</Text>
                                                    </TouchableOpacity>
                                                ))}
                                            </ScrollView>
                                        </View>
                                    )}
                                </View>
                            )}
                        </View>

                        {/* Tabs */}
                        <View style={styles.tabsContainer}>
                            {(['recent', 'top_rated', 'my_feedback'] as TabOption[]).map((tab) => (
                                <TouchableOpacity
                                    key={tab}
                                    style={[styles.tab, activeTab === tab && styles.activeTab]}
                                    onPress={() => setActiveTab(tab)}
                                >
                                    <Text style={[styles.tabText, activeTab === tab && styles.activeTabText]}>
                                        {tab === 'recent' ? 'Recent' : tab === 'top_rated' ? 'Top Rated' : 'My Feedback'}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                    </View>
                )}
                ListEmptyComponent={loading ? (
                    <View style={styles.emptyContainer}>
                        <ActivityIndicator size="large" color={Colors.primary} />
                    </View>
                ) : renderEmptyState()}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background,
    },
    headerContainer: {
        backgroundColor: Colors.background,
        borderBottomWidth: 1,
        borderBottomColor: 'transparent',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: Spacing.lg,
        paddingVertical: Spacing.sm,
        height: 60,
    },
    backButton: {
        padding: 4,
        width: 40,
    },
    headerTitle: {
        fontSize: FontSize.xs,
        fontFamily: Theme.FontFamily.bold,
        color: Colors.textPrimary,
        letterSpacing: 0.5,
    },
    listContent: {
        paddingHorizontal: Spacing.lg,
        paddingTop: Spacing.md,
    },
    heroSection: {
        marginBottom: Spacing.xl,
    },
    heroTitle: {
        fontSize: FontSize.xxl,
        fontFamily: Theme.FontFamily.extraBold,
        color: Colors.textPrimary,
        marginBottom: Spacing.xs,
        letterSpacing: -0.5,
    },
    heroSubtitle: {
        fontSize: FontSize.sm,
        fontFamily: Theme.FontFamily.regular,
        color: Colors.textSecondary,
        marginBottom: Spacing.lg,
        lineHeight: 22,
    },
    inputCard: {
        backgroundColor: Colors.surface,
        borderRadius: BorderRadius.xl,
        padding: Spacing.lg,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.03,
        shadowRadius: 8,
        elevation: 2,
        minHeight: 180,
        justifyContent: 'space-between',
    },
    textInput: {
        fontSize: FontSize.md,
        fontFamily: Theme.FontFamily.regular,
        color: Colors.textPrimary,
        textAlignVertical: 'top',
        flex: 1,
    },
    inputActions: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: Spacing.md,
    },
    inputIcons: {
        flexDirection: 'row',
        gap: Spacing.md,
    },
    iconButton: {
        padding: 4,
    },
    postButton: {
        backgroundColor: '#1E1E1E',
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 10,
        paddingHorizontal: 20,
        borderRadius: BorderRadius.full,
    },
    postButtonDisabled: {
        opacity: 0.4,
    },
    postButtonText: {
        color: 'white',
        fontFamily: Theme.FontFamily.bold,
        fontSize: FontSize.sm,
    },
    tabsContainer: {
        flexDirection: 'row',
        backgroundColor: '#F1F5F9',
        borderRadius: BorderRadius.lg,
        padding: 4,
        marginBottom: Spacing.lg,
        justifyContent: 'space-between',
    },
    tab: {
        flex: 1,
        paddingVertical: 8,
        alignItems: 'center',
        borderRadius: BorderRadius.md,
    },
    activeTab: {
        backgroundColor: Colors.surface,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 1,
    },
    tabText: {
        fontSize: FontSize.xs,
        fontFamily: Theme.FontFamily.medium,
        color: Colors.textSecondary,
    },
    activeTabText: {
        color: Colors.textPrimary,
        fontFamily: Theme.FontFamily.bold,
    },
    postCard: {
        backgroundColor: Colors.surface,
        borderRadius: BorderRadius.xl,
        padding: Spacing.lg,
        marginBottom: Spacing.lg,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.03,
        shadowRadius: 8,
        elevation: 2,
    },
    postHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: Spacing.md,
    },
    avatar: {
        width: 40,
        height: 40,
        borderRadius: 20,
        marginRight: Spacing.sm,
    },
    avatarPlaceholder: {
        backgroundColor: Colors.primaryLight,
        justifyContent: 'center',
        alignItems: 'center',
    },
    userInfo: {
        flex: 1,
    },
    userName: {
        fontSize: FontSize.sm,
        fontFamily: Theme.FontFamily.bold,
        color: Colors.textPrimary,
    },
    timeAgo: {
        fontSize: 11,
        fontFamily: Theme.FontFamily.medium,
        color: Colors.textMuted,
        marginTop: 2,
    },
    moreButton: {
        padding: 4,
    },
    postContent: {
        fontSize: FontSize.md,
        fontFamily: Theme.FontFamily.regular,
        color: Colors.textPrimary,
        lineHeight: 24,
        marginBottom: Spacing.lg,
    },
    postFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    actionsLeft: {
        flexDirection: 'row',
        gap: Spacing.lg,
    },
    actionButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    actionText: {
        fontSize: FontSize.sm,
        fontFamily: Theme.FontFamily.medium,
        color: Colors.textPrimary,
    },
    viewThreadText: {
        fontSize: FontSize.sm,
        fontFamily: Theme.FontFamily.bold,
        color: Colors.salmon,
    },
    emptyContainer: {
        alignItems: 'center',
        paddingVertical: 60,
        paddingHorizontal: 40,
    },
    emptyTitle: {
        fontSize: FontSize.lg,
        fontFamily: Theme.FontFamily.bold,
        color: Colors.textPrimary,
        marginTop: Spacing.lg,
        marginBottom: Spacing.sm,
    },
    emptySubtitle: {
        fontSize: FontSize.sm,
        fontFamily: Theme.FontFamily.regular,
        color: Colors.textSecondary,
        textAlign: 'center',
        lineHeight: 22,
    },
    emojiPicker: {
        flexDirection: 'row',
        paddingVertical: Spacing.xs,
        marginTop: Spacing.sm,
        borderTopWidth: 1,
        borderTopColor: '#F1F5F9',
    },
    emojiButton: {
        paddingHorizontal: Spacing.sm,
        paddingVertical: Spacing.xs,
    },
    emojiText: {
        fontSize: 24,
    },
    headerSpacer: {
        width: 40,
    },
    postButtonIcon: {
        marginLeft: 4,
    },
});
