import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {
    View, Text, FlatList, TouchableOpacity, StyleSheet,
    Image, ActivityIndicator, Linking, TextInput, Alert,
    Keyboard,
    KeyboardAvoidingView,
    Platform,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Icon from 'react-native-vector-icons/Ionicons';
import { formatDistanceToNow } from 'date-fns';

import { KnowledgeStackParamList, KnowledgePost } from '../../types';
import { subscribeToFamilyKnowledge, subscribeToUserKnowledge, fetchUrlMetadata, addKnowledgePost } from '../../services/knowledgeService';
import { useAuth } from '../../context/AuthContext';
import { useFamily } from '../../context/FamilyContext';
import { Colors, Spacing, BorderRadius, FontSize, FontWeight, Shadows } from '../../constants/theme';

type NavProp = NativeStackNavigationProp<KnowledgeStackParamList, 'KnowledgeFeed'>;

const getSourceIcon = (type: KnowledgePost['sourceType']) => {
    switch (type) {
        case 'video': return 'play-circle';
        case 'social': return 'people-circle';
        case 'article': return 'newspaper';
        default: return 'link';
    }
};

interface KnowledgeInputCardProps {
    url: string;
    setUrl: (url: string) => void;
    notes: string;
    setNotes: (notes: string) => void;
    isAnalyzing: boolean;
    metadata: { title?: string; author?: string; sourceType?: string; thumbnailUrl?: string | null } | null;
    onClear: () => void;
    onPost: () => void;
}

const KnowledgeInputCard = React.memo(({
    url,
    setUrl,
    notes,
    setNotes,
    isAnalyzing,
    metadata,
    onClear,
    onPost,
}: KnowledgeInputCardProps) => {
    return (
        <View style={styles.inputCard}>
            {/* Header: Source Detected */}
            <View style={styles.inputCardHeader}>
                {isAnalyzing ? (
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <ActivityIndicator size="small" color={Colors.primary} style={{ marginRight: 8 }} />
                        <Text style={styles.sourceDetectedText}>DETECTING SOURCE...</Text>
                    </View>
                ) : metadata ? (
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <Icon name="checkmark-circle" size={16} color={Colors.success} style={{ marginRight: 6 }} />
                        <Text style={styles.sourceDetectedText}>
                            {metadata.sourceType?.toUpperCase()} • {metadata.title ? metadata.title.substring(0, 20).toUpperCase() + (metadata.title.length > 20 ? '...' : '') : 'SOURCE DETECTED'}
                        </Text>
                    </View>
                ) : (
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <Icon name="globe-outline" size={16} color={Colors.textSecondary} style={{ marginRight: 6 }} />
                        <Text style={styles.sourceDetectedText}>SHARE A LINK</Text>
                    </View>
                )}
                <TouchableOpacity onPress={onClear}>
                    <Icon name="close" size={18} color={Colors.textSecondary} />
                </TouchableOpacity>
            </View>

            {/* URL Input */}
            <View style={styles.inputWrapper}>
                <TextInput
                    style={styles.urlInput}
                    placeholder="https://youtube.com/watch?v=..."
                    placeholderTextColor={Colors.textMuted}
                    value={url}
                    onChangeText={setUrl}
                    autoCapitalize="none"
                    autoCorrect={false}
                />
            </View>

            {/* Notes Input & Post Button - shown only after source is detected */}
            {metadata && !isAnalyzing && (
                <>
                    <Text style={styles.notesLabel}>FAMILY NOTES (Optional)</Text>
                    <View style={styles.notesWrapper}>
                        <TextInput
                            style={styles.notesInput}
                            placeholder="• Add key takeaways for the family...&#10;• What did you find interesting?"
                            placeholderTextColor={Colors.textMuted}
                            value={notes}
                            onChangeText={setNotes}
                            multiline
                            textAlignVertical="top"
                        />
                        <Icon name="list" size={20} color={Colors.textMuted} style={styles.notesIcon} />
                    </View>

                    <TouchableOpacity
                        style={styles.postBtn}
                        onPress={onPost}
                    >
                        <Text style={styles.postBtnText}>Post to Family Feed</Text>
                        <Icon name="arrow-forward" size={16} color={'#FFFFFF'} />
                    </TouchableOpacity>
                </>
            )}
        </View>
    );
});

const KnowledgeFeedItem = React.memo(({ item, onOpenLink }: { item: KnowledgePost; onOpenLink: (url: string) => void }) => (
    <View style={styles.card}>
        {/* Header: Source & Time */}
        <View style={styles.cardHeader}>
            <View style={styles.sourceRow}>
                <View style={[styles.sourceIconBg, {
                    backgroundColor: item.sourceType === 'video' ? '#FFEBEE' : '#E3F2FD',
                }]}>
                    <Icon
                        name={getSourceIcon(item.sourceType)}
                        size={16}
                        color={item.sourceType === 'video' ? '#D32F2F' : '#1976D2'}
                    />
                </View>
                <View>
                    <Text style={styles.sourceName}>
                        {item.sourceType.toUpperCase()} • {(item.url || '').replace(/^https?:\/\/(www\.)?/, '').split('/')[0].split('.')[0].toUpperCase()}
                    </Text>
                    <Text style={styles.timestamp}>
                        {formatDistanceToNow(new Date(item.createdAt), { addSuffix: true })}
                    </Text>
                </View>
            </View>
            <TouchableOpacity>
                <Icon name="ellipsis-horizontal" size={20} color={Colors.textSecondary} />
            </TouchableOpacity>
        </View>

        {/* Title */}
        <Text style={styles.title}>{item.title}</Text>

        {/* Notes Section (or Fallback to AI Summary for legacy) */}
        {item.notes ? (
            <View style={styles.notesBox}>
                <View style={styles.notesHeader}>
                    <Icon name="create-outline" size={14} color="#D97706" />
                    <Text style={styles.notesTitle}>NOTES BY {item.userName.toUpperCase()}</Text>
                </View>
                <Text style={styles.notesText}>{item.notes}</Text>
            </View>
        ) : item.summary ? (
            <View style={[styles.notesBox, { backgroundColor: '#F0F9FF', borderColor: '#BAE6FD' }]}>
                <View style={styles.notesHeader}>
                    <Icon name="sparkles" size={14} color="#0284C7" />
                    <Text style={[styles.notesTitle, { color: '#0284C7' }]}>AI SUMMARY ({item.summaryStyle?.toUpperCase() || 'AI'})</Text>
                </View>
                <Text style={styles.notesText}>{item.summary}</Text>
            </View>
        ) : null}

        {/* Footer: User & Actions */}
        <View style={styles.cardFooter}>
            <View style={styles.userInfo}>
                {item.userAvatarUrl ? (
                    <Image source={{ uri: item.userAvatarUrl }} style={styles.avatar} />
                ) : (
                    <View style={[styles.avatar, { backgroundColor: Colors.textSecondary }]}>
                        <Text style={{ color: 'white', fontWeight: 'bold' }}>{item.userName.charAt(0)}</Text>
                    </View>
                )}
                <Text style={styles.sharedByText}>
                    Shared by <Text style={styles.sharedByName}>{item.userName}</Text>
                </Text>
            </View>

            <TouchableOpacity
                style={styles.watchBtn}
                onPress={() => onOpenLink(item.url)}
            >
                <Icon
                    name={item.sourceType === 'video' ? 'play-circle' : 'open-outline'}
                    size={18}
                    color={Colors.textPrimary}
                />
                <Text style={styles.watchBtnText}>
                    {item.sourceType === 'video' ? 'Watch Video' : 'View Link'}
                </Text>
            </TouchableOpacity>
        </View>
    </View>
));

export default function KnowledgeFeedScreen() {
    const navigation = useNavigation<NavProp>();
    const { user, userProfile } = useAuth();
    const { family, members } = useFamily();
    const [posts, setPosts] = useState<KnowledgePost[]>([]);
    const [loading, setLoading] = useState(true);

    // Input State
    const [url, setUrl] = useState('');
    const [notes, setNotes] = useState('');
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [metadata, setMetadata] = useState<{ title?: string; author?: string; sourceType?: string; thumbnailUrl?: string | null } | null>(null);

    // Access the raw Supabase data (snake_case) with camelCase fallback
    const profileFamilyId = (userProfile as any)?.family_id || userProfile?.familyId;
    const profileDisplayName = (userProfile as any)?.display_name || userProfile?.displayName || 'Unknown';
    const profileAvatarUrl = (userProfile as any)?.avatar_url || userProfile?.avatarUrl;

    useEffect(() => {
        if (profileFamilyId) {
            const unsubscribe = subscribeToFamilyKnowledge(profileFamilyId, (newPosts) => {
                setPosts(newPosts);
                setLoading(false);
            });
            return () => unsubscribe();
        } else if (userProfile?.id) {
            const unsubscribe = subscribeToUserKnowledge(userProfile.id, (newPosts) => {
                setPosts(newPosts);
                setLoading(false);
            });
            return () => unsubscribe();
        }
    }, [profileFamilyId, userProfile?.id]);

    // Metadata extraction logic
    useEffect(() => {
        const fetchMetadata = async () => {
            if (!url.trim() || !url.startsWith('http')) {
                setMetadata(null);
                return;
            }

            setIsAnalyzing(true);
            try {
                const result = await fetchUrlMetadata(url);
                setMetadata({
                    title: result.title,
                    sourceType: result.sourceType,
                    author: result.author,
                    thumbnailUrl: result.thumbnailUrl,
                });
            } catch (e) {
                console.log('Metadata extraction failed', e);
            } finally {
                setIsAnalyzing(false);
            }
        };

        const timer = setTimeout(() => {
            if (url.length > 10) {fetchMetadata();}
        }, 1000);

        return () => clearTimeout(timer);
    }, [url]);

    const handlePost = useCallback(async () => {
        if (!url.trim()) {return;}

        Keyboard.dismiss();

        try {
            // Use existing metadata or fetch if needed
            let currentMetadata = metadata;
            if (!currentMetadata) {
                setIsAnalyzing(true);
                try {
                    const result = await fetchUrlMetadata(url);
                    currentMetadata = {
                        title: result.title,
                        sourceType: result.sourceType,
                        author: result.author,
                        thumbnailUrl: result.thumbnailUrl,
                    };
                } catch (e) {
                    currentMetadata = { title: 'Shared Link', sourceType: 'other', author: 'Link' };
                }
                setIsAnalyzing(false);
            }

            if (user && userProfile) {
                const postData: any = {
                    familyId: profileFamilyId || '',
                    userId: user.id, // Supabase Auth ID (uuid)
                    userName: profileDisplayName,
                    url: url,
                    title: currentMetadata?.title || 'Shared Link',
                    notes: notes,
                    sourceType: currentMetadata?.sourceType || 'other',
                    tags: [], // No longer auto-generating tags
                };

                if (currentMetadata?.thumbnailUrl) {
                    postData.thumbnailUrl = currentMetadata.thumbnailUrl;
                }
                if (profileAvatarUrl) {
                    postData.userAvatarUrl = profileAvatarUrl;
                }
                await addKnowledgePost(postData);

                // Reset
                setUrl('');
                setNotes('');
                setMetadata(null);
            }
        } catch (error: any) {
            Alert.alert('Failed to Post', 'Could not share this link. Please try again.');
        }
    }, [url, notes, metadata, user, userProfile, profileFamilyId, profileDisplayName, profileAvatarUrl]);

    const handleOpenLink = useCallback((url: string) => {
        Linking.openURL(url).catch(err => console.error("Couldn't load page", err));
    }, []);

    const renderItem = useCallback(({ item }: { item: KnowledgePost }) => (
        <KnowledgeFeedItem item={item} onOpenLink={handleOpenLink} />
    ), [handleOpenLink]);

    const renderFooter = useCallback(() => (
        <View style={styles.footerContainer}>
            {loading ? null : (
                <>
                    <View style={styles.checkIconBg}>
                        <Icon name="checkmark" size={24} color={'#FFFFFF'} />
                    </View>
                    <Text style={styles.footerText}>You're all caught up!</Text>
                </>
            )}
            <View style={{ height: 100 }} />
        </View>
    ), [loading]);

    return (
        <KeyboardAvoidingView
            style={styles.container}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
        >
            <View style={styles.header}>
                <View>
                    <Text style={styles.headerTitle}>Knowledge</Text>
                    {family && (
                        <Text style={styles.familySubtitle}>
                            Shared with {family.name}
                        </Text>
                    )}
                </View>
                {family ? (
                    <View style={styles.familyBadge}>
                        <Icon name="people" size={14} color={Colors.salmon} />
                        <Text style={styles.familyBadgeText}>{members.length}</Text>
                    </View>
                ) : (
                    <TouchableOpacity onPress={() => navigation.navigate('Family')}>
                        <Icon name="person-circle-outline" size={30} color={Colors.textSecondary} />
                    </TouchableOpacity>
                )}
            </View>

            <View style={styles.listContainer}>
                {loading ? (
                    <View style={styles.center}>
                        <ActivityIndicator size="large" color={Colors.primary} />
                    </View>
                ) : (
                    <FlatList
                        data={posts}
                        renderItem={renderItem}
                        keyExtractor={item => item.id}
                        contentContainerStyle={styles.listContent}
                        ListHeaderComponent={
                            <>
                                {!family && !loading && (
                                    <View style={styles.emptyStateBanner}>
                                        <View style={styles.emptyStateContent}>
                                            <View style={styles.emptyStateIconBg}>
                                                <Icon name="home" size={20} color={Colors.primary} />
                                            </View>
                                            <View style={styles.emptyStateTextContainer}>
                                                <Text style={styles.emptyStateTitle}>Share knowledge with family</Text>
                                                <Text style={styles.emptyStateDescription}>
                                                    Join a family to share articles, videos, and insights with your loved ones.
                                                </Text>
                                            </View>
                                        </View>
                                        <TouchableOpacity
                                            style={styles.joinFamilyBtn}
                                            onPress={() => navigation.navigate('Family')}
                                        >
                                            <Text style={styles.joinFamilyBtnText}>Join Family</Text>
                                            <Icon name="arrow-forward" size={14} color="#FFFFFF" />
                                        </TouchableOpacity>
                                    </View>
                                )}
                                <KnowledgeInputCard
                                    url={url}
                                    setUrl={setUrl}
                                    notes={notes}
                                    setNotes={setNotes}
                                    isAnalyzing={isAnalyzing}
                                    metadata={metadata}
                                    onClear={() => { setUrl(''); setNotes(''); setMetadata(null); }}
                                    onPost={handlePost}
                                />
                            </>
                        }
                        ListFooterComponent={renderFooter}
                    />
                )}
            </View>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingTop: 60,
        paddingHorizontal: Spacing.lg,
        paddingBottom: Spacing.md,
        backgroundColor: Colors.background,
    },
    headerTitle: {
        fontSize: FontSize.xxl,
        fontWeight: FontWeight.extraBold,
        color: Colors.textPrimary,
    },
    familySubtitle: {
        fontSize: FontSize.sm,
        color: Colors.textSecondary,
        fontWeight: FontWeight.bold,
        marginTop: 2,
    },
    familyBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFF1F2', // Light salmon
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: BorderRadius.full,
        gap: 6,
    },
    familyBadgeText: {
        fontSize: FontSize.sm,
        fontWeight: FontWeight.bold,
        color: Colors.salmon,
    },
    emptyStateBanner: {
        backgroundColor: '#F0F9FF', // Light blue
        borderRadius: BorderRadius.lg,
        padding: Spacing.md,
        marginBottom: Spacing.lg,
        borderWidth: 1,
        borderColor: '#BAE6FD',
    },
    emptyStateContent: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        marginBottom: Spacing.md,
        gap: 12,
    },
    emptyStateIconBg: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: '#FFFFFF',
        justifyContent: 'center',
        alignItems: 'center',
    },
    emptyStateTextContainer: {
        flex: 1,
    },
    emptyStateTitle: {
        fontSize: 14,
        fontWeight: FontWeight.bold,
        color: '#0369A1', // Dark blue
        marginBottom: 4,
    },
    emptyStateDescription: {
        fontSize: 12,
        color: '#334155',
        lineHeight: 18,
    },
    joinFamilyBtn: {
        backgroundColor: '#0284C7', // Blue
        borderRadius: BorderRadius.md,
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: 10,
        gap: 6,
    },
    joinFamilyBtnText: {
        fontSize: 13,
        fontWeight: FontWeight.bold,
        color: '#FFFFFF',
    },
    listContainer: {
        flex: 1,
    },
    center: {
        marginTop: 50,
        alignItems: 'center',
    },
    listContent: {
        paddingHorizontal: Spacing.md,
        paddingBottom: 40,
    },

    // Input Card Styles
    inputCard: {
        backgroundColor: '#FFFFFF',
        borderRadius: BorderRadius.xl,
        padding: Spacing.lg,
        marginBottom: Spacing.lg,
        ...Shadows.md,
    },
    inputCardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: Spacing.md,
    },
    sourceDetectedText: {
        fontSize: 10,
        fontWeight: FontWeight.bold,
        color: Colors.textSecondary,
        letterSpacing: 1,
        textTransform: 'uppercase',
    },
    inputWrapper: {
        backgroundColor: '#F7F9FC', // Light background for input
        borderRadius: BorderRadius.lg,
        paddingHorizontal: Spacing.md,
        paddingVertical: 2, // Fine tune height
        marginBottom: Spacing.md,
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    urlInput: {
        fontSize: FontSize.md,
        color: Colors.textPrimary,
        height: 48,
    },
    notesLabel: {
        fontSize: 11,
        fontWeight: FontWeight.bold,
        color: Colors.textSecondary,
        marginBottom: 8,
        letterSpacing: 0.5,
    },
    notesWrapper: {
        borderWidth: 1,
        borderColor: '#E2E8F0',
        borderRadius: BorderRadius.lg,
        padding: Spacing.md,
        marginBottom: Spacing.lg,
        height: 100,
        position: 'relative',
    },
    notesInput: {
        fontSize: 14,
        color: Colors.textPrimary,
        height: '100%',
        textAlignVertical: 'top',
    },
    notesIcon: {
        position: 'absolute',
        bottom: 12,
        right: 12,
        opacity: 0.5,
    },
    postBtn: {
        backgroundColor: '#2563EB', // Blue
        borderRadius: BorderRadius.lg,
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: 14,
        gap: 8,
    },
    disabledBtn: {
        opacity: 0.5,
    },
    postBtnText: {
        color: '#FFFFFF',
        fontWeight: FontWeight.bold,
        fontSize: 16,
    },

    // Feed Item Styles
    card: {
        backgroundColor: '#FFFFFF',
        borderRadius: BorderRadius.xl,
        padding: Spacing.lg,
        marginBottom: Spacing.lg,
        ...Shadows.sm,
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: Spacing.sm,
    },
    sourceRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    sourceIconBg: {
        width: 32,
        height: 32,
        borderRadius: 16,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: Spacing.sm,
    },
    sourceName: {
        fontSize: 10,
        fontWeight: FontWeight.bold,
        color: Colors.textSecondary,
        letterSpacing: 0.5,
    },
    timestamp: {
        fontSize: 10,
        color: Colors.textMuted,
    },
    title: {
        fontSize: 18,
        fontWeight: FontWeight.bold,
        color: Colors.textPrimary,
        marginBottom: Spacing.md,
        lineHeight: 26,
    },

    // Notes/Summary Box
    notesBox: {
        backgroundColor: '#FFFBEB', // Light yellow for user notes
        borderRadius: BorderRadius.lg,
        padding: Spacing.md,
        marginBottom: Spacing.lg,
        borderWidth: 1,
        borderColor: '#FEF3C7',
    },
    notesHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 8,
        gap: 6,
    },
    notesTitle: {
        fontSize: 11,
        fontWeight: FontWeight.bold,
        color: '#B45309', // Dark yellow/orange
        letterSpacing: 0.5,
    },
    notesText: {
        fontSize: 15,
        color: '#4B5563',
        lineHeight: 24,
    },

    // Footer
    cardFooter: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginTop: Spacing.xs,
    },
    userInfo: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    avatar: {
        width: 28,
        height: 28,
        borderRadius: 14,
        marginRight: 8,
        justifyContent: 'center',
        alignItems: 'center',
    },
    sharedByText: {
        fontSize: 13,
        color: Colors.textSecondary,
    },
    sharedByName: {
        fontWeight: FontWeight.bold,
        color: Colors.textPrimary,
    },
    watchBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#E2E8F0',
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: BorderRadius.md,
        gap: 6,
    },
    watchBtnText: {
        fontSize: 13,
        fontWeight: '600',
        color: Colors.textPrimary,
    },

    // List Footer
    footerContainer: {
        alignItems: 'center',
        paddingTop: Spacing.xl,
        paddingBottom: 50,
    },
    checkIconBg: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#CBD5E1',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: Spacing.md,
    },
    footerText: {
        fontSize: FontSize.md,
        color: Colors.textSecondary,
    },
});
