import { supabase } from './supabase';
import { CommunityPost } from '../types';

const POSTS_TABLE = 'community_posts';
const LIKES_TABLE = 'community_likes';

// ─── Mappers ─────────────────────────────────────────────────────

const mapToPost = (row: any, likedPostIds: Set<string>): CommunityPost => ({
    id: row.id,
    familyId: row.family_id,
    userId: row.user_id,
    userName: row.user_name,
    userAvatarUrl: row.user_avatar_url,
    content: row.content,
    type: row.type,
    likesCount: row.likes_count ?? 0,
    replyCount: row.reply_count ?? 0,
    hasLiked: likedPostIds.has(row.id),
    createdAt: row.created_at,
});

// ─── Fetch liked post IDs for current user ──────────────────────

const fetchLikedPostIds = async (userId: string, familyId: string): Promise<Set<string>> => {
    const { data } = await supabase
        .from(LIKES_TABLE)
        .select('post_id')
        .eq('user_id', userId);
    return new Set((data || []).map((r: any) => r.post_id));
};

// ─── Subscribe to Community Posts ────────────────────────────────

export const subscribeToCommunityPosts = (
    familyId: string,
    userId: string,
    tab: 'recent' | 'top_rated' | 'my_feedback',
    onUpdate: (posts: CommunityPost[]) => void,
) => {
    const fetchPosts = async () => {
        const likedIds = await fetchLikedPostIds(userId, familyId);

        let query = supabase
            .from(POSTS_TABLE)
            .select('*')
            .eq('family_id', familyId)
            .limit(50);

        if (tab === 'my_feedback') {
            query = query.eq('user_id', userId);
        }

        if (tab === 'top_rated') {
            query = query.order('likes_count', { ascending: false });
        } else {
            query = query.order('created_at', { ascending: false });
        }

        const { data, error } = await query;
        if (error) {
            console.error('Error fetching community posts:', error);
        } else if (data) {
            onUpdate(data.map((row: any) => mapToPost(row, likedIds)));
        }
    };

    // Initial fetch
    fetchPosts();

    // Realtime subscription — refetch on any change
    const channel = supabase
        .channel(`community:${familyId}:${tab}`)
        .on(
            'postgres_changes',
            {
                event: '*',
                schema: 'public',
                table: POSTS_TABLE,
                filter: `family_id=eq.${familyId}`,
            },
            () => fetchPosts(),
        )
        .on(
            'postgres_changes',
            {
                event: '*',
                schema: 'public',
                table: LIKES_TABLE,
            },
            () => fetchPosts(),
        )
        .subscribe();

    return () => {
        supabase.removeChannel(channel);
    };
};

// ─── Add a Community Post ────────────────────────────────────────

export const addCommunityPost = async (post: {
    familyId: string;
    userId: string;
    userName: string;
    userAvatarUrl?: string;
    content: string;
    type: 'feedback' | 'question' | 'suggestion';
}) => {
    const { error } = await supabase.from(POSTS_TABLE).insert({
        family_id: post.familyId,
        user_id: post.userId,
        user_name: post.userName,
        user_avatar_url: post.userAvatarUrl,
        content: post.content,
        type: post.type,
    });
    if (error) {
        console.error('Error adding community post:', error);
        throw error;
    }
};

// ─── Toggle Like ─────────────────────────────────────────────────

export const toggleLike = async (postId: string, userId: string, currentlyLiked: boolean) => {
    if (currentlyLiked) {
        // Unlike
        const { error } = await supabase
            .from(LIKES_TABLE)
            .delete()
            .eq('post_id', postId)
            .eq('user_id', userId);
        if (error) {
            console.error('Error unliking post:', error);
            throw error;
        }
    } else {
        // Like
        const { error } = await supabase.from(LIKES_TABLE).insert({
            post_id: postId,
            user_id: userId,
        });
        if (error) {
            console.error('Error liking post:', error);
            throw error;
        }
    }
};

// ─── Delete a Community Post ─────────────────────────────────────

export const deleteCommunityPost = async (postId: string) => {
    const { error } = await supabase.from(POSTS_TABLE).delete().eq('id', postId);
    if (error) {
        console.error('Error deleting community post:', error);
        throw error;
    }
};

// ─── Replies ─────────────────────────────────────────────────────
const REPLIES_TABLE = 'community_replies';

export interface CommunityReply {
    id: string;
    postId: string;
    userId: string;
    userName: string;
    userAvatarUrl?: string;
    content: string;
    createdAt: string;
}

export const subscribeToReplies = (
    postId: string,
    onUpdate: (replies: CommunityReply[]) => void,
) => {
    const fetchReplies = async () => {
        const { data, error } = await supabase
            .from(REPLIES_TABLE)
            .select('*')
            .eq('post_id', postId)
            .order('created_at', { ascending: true });

        if (error) {
            console.error('Error fetching replies:', error);
        } else if (data) {
            onUpdate(data.map((row: any) => ({
                id: row.id,
                postId: row.post_id,
                userId: row.user_id,
                userName: row.user_name,
                userAvatarUrl: row.user_avatar_url,
                content: row.content,
                createdAt: row.created_at,
            })));
        }
    };

    fetchReplies();

    const channel = supabase
        .channel(`replies:${postId}`)
        .on(
            'postgres_changes',
            {
                event: '*',
                schema: 'public',
                table: REPLIES_TABLE,
                filter: `post_id=eq.${postId}`,
            },
            () => fetchReplies(),
        )
        .subscribe();

    return () => {
        supabase.removeChannel(channel);
    };
};

export const addCommunityReply = async (reply: {
    postId: string;
    userId: string;
    userName: string;
    userAvatarUrl?: string;
    content: string;
}) => {
    const { error } = await supabase.from(REPLIES_TABLE).insert({
        post_id: reply.postId,
        user_id: reply.userId,
        user_name: reply.userName,
        user_avatar_url: reply.userAvatarUrl,
        content: reply.content,
    });

    if (error) {
        console.error('Error adding community reply:', error);
        throw error;
    }
};

export const deleteCommunityReply = async (replyId: string) => {
    const { error } = await supabase.from(REPLIES_TABLE).delete().eq('id', replyId);
    if (error) {
        console.error('Error deleting community reply:', error);
        throw error;
    }
};

