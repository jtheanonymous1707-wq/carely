import { supabase } from './supabase';
import { KnowledgePost } from '../types';

const KNOWLEDGE_TABLE = 'knowledge_posts';

// ─── Universal Metadata Extraction ─────────────────────────────

function detectSourceType(url: string): { sourceType: 'article' | 'video' | 'social' | 'other'; sourceName: string } {
    try {
        const domainMatch = url.match(/:\/\/(www[0-9]?\.)?(.[^/:]+)/i);
        const rawDomain = domainMatch ? domainMatch[2] : '';
        const domain = rawDomain.toLowerCase();

        if (!domain) {return { sourceType: 'other', sourceName: 'Link' };}

        if (/youtube\.com|youtu\.be/.test(domain)) {return { sourceType: 'video', sourceName: 'YouTube' };}
        if (/tiktok\.com/.test(domain)) {return { sourceType: 'video', sourceName: 'TikTok' };}
        if (/instagram\.com|instagr\.am/.test(domain)) {return { sourceType: 'social', sourceName: 'Instagram' };}
        if (/twitter\.com|x\.com/.test(domain)) {return { sourceType: 'social', sourceName: 'X' };}
        if (/facebook\.com|fb\.watch|fb\.com/.test(domain)) {return { sourceType: 'social', sourceName: 'Facebook' };}

        // Fallback: Capitalize first letter of domain
        const name = domain.split('.')[0];
        return { sourceType: 'article', sourceName: name.charAt(0).toUpperCase() + name.slice(1) };
    } catch (e) {
        return { sourceType: 'other', sourceName: 'Link' };
    }
}

function decodeHtmlEntities(text: string): string {
    return text
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&#x27;/g, "'")
        .replace(/&#x2F;/g, '/');
}

function parseOgTags(html: string) {
    const get = (prop: string) => {
        const match = html.match(new RegExp(`<meta[^>]+property=["']${prop}["'][^>]+content=["']([^"']+)["']`, 'i'))
            || html.match(new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+property=["']${prop}["']`, 'i'));
        return match?.[1] || '';
    };

    const getName = (name: string) => {
        const match = html.match(new RegExp(`<meta[^>]+name=["']${name}["'][^>]+content=["']([^"']+)["']`, 'i'))
            || html.match(new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+name=["']${name}["']`, 'i'));
        return match?.[1] || '';
    };

    const titleFallback = html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1] || '';

    return {
        title: decodeHtmlEntities(get('og:title') || getName('title') || titleFallback),
        siteName: decodeHtmlEntities(get('og:site_name') || getName('author') || getName('og:site_name')),
        image: get('og:image') || getName('image'),
    };
}

const fetchOembed = async (url: string, sourceName: string): Promise<string | null> => {
    let oembedUrl = '';
    if (sourceName === 'TikTok') {
        oembedUrl = `https://www.tiktok.com/oembed?url=${encodeURIComponent(url)}`;
    } else if (sourceName === 'X') {
        // use publish.twitter.com for X/Twitter
        oembedUrl = `https://publish.twitter.com/oembed?url=${encodeURIComponent(url)}`;
    } else if (sourceName === 'YouTube') {
        oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(url)}&format=json`;
    }

    if (!oembedUrl) {return null;}

    try {
        const response = await fetch(oembedUrl);
        if (!response.ok) {return null;}
        const data = await response.json();
        return data.title || data.author_name || null;
    } catch (e) {
        return null;
    }
};

export const fetchUrlMetadata = async (url: string) => {
    const { sourceType, sourceName } = detectSourceType(url);

    // 1. Try OEmbed for supported platforms
    if (['TikTok', 'X', 'YouTube'].includes(sourceName)) {
        const oembedTitle = await fetchOembed(url, sourceName);
        if (oembedTitle) {
            return {
                title: oembedTitle,
                author: sourceName,
                sourceType,
                thumbnailUrl: null, // OEmbed often doesn't give a simple image covering everything, can fallback or leave null
            };
        }
    }

    // 2. Fallback to Scraping
    try {
        const response = await fetch(url, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
                'Accept': 'text/html',
            },
        });
        const html = await response.text();
        const og = parseOgTags(html);

        let title = og.title || '';

        // Clean up common suffixes
        title = title.replace(/ \| Facebook$/, '').replace(/ - YouTube$/, '');

        // Detect generic/login pages and provide better defaults
        const isGeneric =
            !title ||
            title === 'Instagram' ||
            title.includes('Login • Instagram') ||
            title === 'Facebook' ||
            title.includes('Log into Facebook') ||
            title === 'TikTok - Make Your Day' ||
            title === 'X';

        if (isGeneric) {
            if (sourceName === 'Instagram') {title = 'Instagram Post';}
            else if (sourceName === 'Facebook') {title = 'Facebook Post';}
            else if (sourceName === 'TikTok') {title = 'TikTok Video';}
            else if (sourceName === 'X') {title = 'X Post';}
            else {title = 'Shared Link';}
        }

        return {
            title,
            author: og.siteName || sourceName,
            sourceType,
            thumbnailUrl: og.image || null,
        };
    } catch (error) {
        console.log('Metadata fetch failed, falling back to basic info', error);

        // Final fallback if fetch completely fails
        let fallbackTitle = 'Shared Link';
        if (sourceName === 'Instagram') {fallbackTitle = 'Instagram Post';}
        else if (sourceName === 'Facebook') {fallbackTitle = 'Facebook Post';}
        else if (sourceName === 'TikTok') {fallbackTitle = 'TikTok Video';}
        else if (sourceName === 'X') {fallbackTitle = 'X Post';}

        return {
            title: fallbackTitle,
            author: sourceName,
            sourceType,
            thumbnailUrl: undefined,
        };
    }
};

// ─── Supabase Operations ──────────────────────────────────────

const mapToKnowledgePost = (data: any): KnowledgePost => ({
    id: data.id,
    familyId: data.family_id,
    userId: data.user_id,
    userName: data.user_name,
    userAvatarUrl: data.user_avatar_url,
    url: data.url,
    title: data.title,
    summary: data.summary,
    summaryStyle: data.summary_style,
    notes: data.notes,
    tags: data.tags || [],
    sourceType: data.source_type,
    thumbnailUrl: data.thumbnail_url,
    createdAt: data.created_at,
});

export const addKnowledgePost = async (postData: Omit<KnowledgePost, 'id' | 'createdAt'>) => {
    const dbData = {
        family_id: postData.familyId,
        user_id: postData.userId,
        user_name: postData.userName,
        user_avatar_url: postData.userAvatarUrl,
        url: postData.url,
        title: postData.title,
        summary: postData.summary,
        summary_style: postData.summaryStyle,
        notes: postData.notes,
        tags: postData.tags,
        source_type: postData.sourceType,
        thumbnail_url: postData.thumbnailUrl,
        created_at: new Date().toISOString(),
    };

    try {
        const { error } = await supabase.from(KNOWLEDGE_TABLE).insert(dbData);
        if (error) {throw error;}
    } catch (error) {
        console.error('Error adding knowledge post:', error);
        throw error;
    }
};

export const deleteKnowledgePost = async (postId: string) => {
    try {
        const { error } = await supabase.from(KNOWLEDGE_TABLE).delete().eq('id', postId);
        if (error) {throw error;}
    } catch (error) {
        console.error('Error deleting knowledge post:', error);
        throw error;
    }
};

export const subscribeToFamilyKnowledge = (
    familyId: string,
    onUpdate: (posts: KnowledgePost[]) => void
) => {
    // Initial fetch
    supabase
        .from(KNOWLEDGE_TABLE)
        .select('*')
        .eq('family_id', familyId)
        .order('created_at', { ascending: false })
        .limit(50)
        .then(({ data, error }) => {
            if (error) {console.error('Error fetching family knowledge:', error);}
            else if (data) {onUpdate(data.map(mapToKnowledgePost));}
        });

    const channel = supabase
        .channel(`public:${KNOWLEDGE_TABLE}:family_id=eq.${familyId}`)
        .on(
            'postgres_changes',
            {
                event: '*',
                schema: 'public',
                table: KNOWLEDGE_TABLE,
                filter: `family_id=eq.${familyId}`,
            },
            () => {
                supabase
                    .from(KNOWLEDGE_TABLE)
                    .select('*')
                    .eq('family_id', familyId)
                    .order('created_at', { ascending: false })
                    .limit(50)
                    .then(({ data }) => {
                        if (data) {onUpdate(data.map(mapToKnowledgePost));}
                    });
            }
        )
        .subscribe();

    return () => {
        supabase.removeChannel(channel);
    };
};

export const subscribeToUserKnowledge = (
    userId: string,
    onUpdate: (posts: KnowledgePost[]) => void
) => {
    // Initial fetch
    supabase
        .from(KNOWLEDGE_TABLE)
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(20)
        .then(({ data, error }) => {
            if (error) {console.error('Error fetching user knowledge:', error);}
            else if (data) {onUpdate(data.map(mapToKnowledgePost));}
        });

    const channel = supabase
        .channel(`public:${KNOWLEDGE_TABLE}:user_id=eq.${userId}`)
        .on(
            'postgres_changes',
            {
                event: '*',
                schema: 'public',
                table: KNOWLEDGE_TABLE,
                filter: `user_id=eq.${userId}`,
            },
            () => {
                supabase
                    .from(KNOWLEDGE_TABLE)
                    .select('*')
                    .eq('user_id', userId)
                    .order('created_at', { ascending: false })
                    .limit(20)
                    .then(({ data }) => {
                        if (data) {onUpdate(data.map(mapToKnowledgePost));}
                    });
            }
        )
        .subscribe();

    return () => {
        supabase.removeChannel(channel);
    };
};
