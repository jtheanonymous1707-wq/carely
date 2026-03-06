import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Linking, Alert } from 'react-native';
import { useRoute, useNavigation, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Icon from 'react-native-vector-icons/Ionicons';
import { format } from 'date-fns';

import { KnowledgeStackParamList, KnowledgePost } from '../../types';
import { deleteKnowledgePost } from '../../services/knowledgeService';
import { useAuth } from '../../context/AuthContext';
import { Colors, Spacing, BorderRadius, FontSize, FontWeight, Shadows } from '../../constants/theme';

type RouteProps = RouteProp<KnowledgeStackParamList, 'KnowledgeDetail'>;
type NavProps = NativeStackNavigationProp<KnowledgeStackParamList, 'KnowledgeDetail'>;

// We need to pass the full post object ideally, or fetch it.
// For simplicity, we'll assume we can pass the data via params or fetch it.
// Given the Firestore subscription in feed, passing params is easiest for now if serializable,
// but IDs are safer. Let's fetch it or valid assumption it's passed if we change nav params.
// Actually, since we only established ID in params, we need to fetch it.
// BUT, to save time/complexity, let's update params to allow passing data OR fetch.
// For this MVP, I'll fetch it from the feed list state if I could, but here I'll just use a direct Firestore fetch
// or simple trick: The feed *has* the data.
// Let's implement a simple fetch by ID hook in this component or just pass data.
// Re-reading types: KnowledgeDetail: { postId: string };
// note: passing full object is anti-pattern in React Navigation but practical for MVPs.
// Let's stick to ID and fetch.


import { supabase } from '../../services/supabase';

export default function KnowledgeDetailScreen() {
    const route = useRoute<RouteProps>();
    const navigation = useNavigation<NavProps>();
    const { postId } = route.params;
    const { user } = useAuth();

    const [post, setPost] = React.useState<KnowledgePost | null>(null);

    React.useEffect(() => {
        const fetchPost = async () => {
            const { data, error } = await supabase
                .from('knowledge_posts')
                .select('*')
                .eq('id', postId)
                .single();

            if (data) {
                setPost(data as KnowledgePost);
            }
            if (error) {
                console.error('Error fetching post:', error);
            }
        };
        fetchPost();
    }, [postId]);

    const handleDelete = async () => {
        Alert.alert(
            'Delete Post',
            'Are you sure you want to delete this?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        const { error } = await supabase.from('knowledge_posts').delete().eq('id', postId);
                        if (error) {console.error('Error deleting post:', error);}
                        navigation.goBack();
                    },
                },
            ]
        );
    };

    if (!post) {
        return (
            <View style={[styles.container, styles.center]}>
                <Text>Loading...</Text>
            </View>
        );
    }

    const isOwner = user?.id === post.userId;

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <Icon name="arrow-back" size={24} color={Colors.textPrimary} />
                </TouchableOpacity>
                <View style={styles.headerActions}>
                    {isOwner && (
                        <TouchableOpacity onPress={handleDelete} style={styles.actionIcon}>
                            <Icon name="trash-outline" size={22} color={Colors.error} />
                        </TouchableOpacity>
                    )}
                </View>
            </View>

            <ScrollView contentContainerStyle={styles.content}>
                <View style={[styles.sourceBadge, { alignSelf: 'flex-start' }]}>
                    <Text style={styles.sourceText}>{post.sourceType}</Text>
                </View>

                <Text style={styles.title}>{post.title}</Text>

                <View style={styles.metaRow}>
                    <Text style={styles.author}>Shared by {post.userName}</Text>
                    <Text style={styles.date}> • {format(new Date(post.createdAt), 'MMM d, yyyy')}</Text>
                </View>

                {post.notes && (
                    <View style={styles.card}>
                        <Text style={styles.label}>NOTES BY {post.userName.toUpperCase()}</Text>
                        <Text style={styles.summary}>{post.notes}</Text>
                    </View>
                )}

                {post.summary && (
                    <View style={styles.card}>
                        <Text style={styles.label}>AI SUMMARY ({post.summaryStyle?.toUpperCase() || 'AI'})</Text>
                        <Text style={styles.summary}>{post.summary}</Text>
                    </View>
                )}

                <View style={styles.tagsContainer}>
                    {post.tags.map(tag => (
                        <View key={tag} style={styles.tag}>
                            <Text style={styles.tagText}>#{tag}</Text>
                        </View>
                    ))}
                </View>

                <TouchableOpacity
                    style={styles.openBtn}
                    onPress={() => Linking.openURL(post.url)}
                >
                    <Text style={styles.openBtnText}>Open Original Link</Text>
                    <Icon name="open-outline" size={20} color={'#FFFFFF'} />
                </TouchableOpacity>

            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background,
    },
    center: {
        justifyContent: 'center',
        alignItems: 'center',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingTop: 60,
        paddingHorizontal: Spacing.lg,
        paddingBottom: Spacing.md,
    },
    backBtn: {
        padding: 8,
    },
    headerActions: {
        flexDirection: 'row',
    },
    actionIcon: {
        padding: 8,
    },
    content: {
        padding: Spacing.xl,
    },
    sourceBadge: {
        backgroundColor: Colors.primaryLight,
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 4,
        marginBottom: Spacing.sm,
    },
    sourceText: {
        fontSize: 12,
        color: Colors.primaryDark,
        fontWeight: 'bold',
        textTransform: 'uppercase',
    },
    title: {
        fontSize: FontSize.xxl,
        fontWeight: FontWeight.extraBold,
        color: Colors.textPrimary,
        marginBottom: Spacing.sm,
    },
    metaRow: {
        flexDirection: 'row',
        marginBottom: Spacing.xl,
    },
    author: {
        fontSize: FontSize.sm,
        color: Colors.textPrimary,
        fontWeight: 'bold',
    },
    date: {
        fontSize: FontSize.sm,
        color: Colors.textSecondary,
    },
    card: {
        backgroundColor: Colors.surface,
        borderRadius: BorderRadius.xl,
        padding: Spacing.lg,
        ...Shadows.sm,
        marginBottom: Spacing.xl,
    },
    label: {
        fontSize: FontSize.xs,
        fontWeight: FontWeight.bold,
        color: Colors.textSecondary,
        marginBottom: Spacing.md,
        letterSpacing: 1,
    },
    summary: {
        fontSize: FontSize.md,
        lineHeight: 26,
        color: Colors.textPrimary,
    },
    tagsContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
        marginBottom: Spacing.xxl,
    },
    tag: {
        backgroundColor: Colors.surface,
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: BorderRadius.md,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    tagText: {
        color: Colors.textSecondary,
        fontSize: 12,
    },
    openBtn: {
        backgroundColor: Colors.primary,
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: Spacing.lg,
        borderRadius: BorderRadius.xl,
        gap: 8,
        ...Shadows.md,
    },
    openBtnText: {
        color: '#FFFFFF',
        fontWeight: FontWeight.bold,
        fontSize: FontSize.md,
    },
});
