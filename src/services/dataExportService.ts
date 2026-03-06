
import { supabase } from './supabase';
import { getSettings } from './settingsService';

export interface ExportData {
    user: any;
    diet_settings: any;
    app_settings: any;
    food_entries: any[];
    daily_scores: any[];
    saved_foods: any[];
    knowledge_posts: any[];
    achievements: any[];
    generated_at: string;
}

export const exportAllUserData = async (userId: string): Promise<ExportData> => {
    try {
        console.log('[DataExport] Starting export for user:', userId);

        // 1. Fetch User Profile
        const { data: userData, error: userError } = await supabase
            .from('users')
            .select('*')
            .eq('id', userId)
            .single();

        if (userError && userError.code !== 'PGRST116') {throw userError;}

        // 2. Fetch Diet Settings
        const { data: dietData, error: dietError } = await supabase
            .from('diet_settings')
            .select('*')
            .eq('user_id', userId)
            .single();

        if (dietError && dietError.code !== 'PGRST116') {throw dietError;}

        // 3. Fetch App Settings (Local)
        const appSettings = await getSettings();

        // 4. Fetch Food Entries (paginate if necessary, but 1000 limit is a good start)
        // For a full export, we should try to get everything.
        // 1000 items is a reasonable batch, maybe loop if needed?
        // For now, let's grab up to 5000 which covers ~1 year of heavy usage (3 meals + snacks * 365 = ~2000)
        const { data: foodEntries, error: foodError } = await supabase
            .from('food_entries')
            .select('*')
            .eq('user_id', userId)
            .order('logged_at', { ascending: false })
            .limit(5000);

        if (foodError) {throw foodError;}

        // 5. Fetch Daily Scores
        const { data: scores, error: scoresError } = await supabase
            .from('daily_scores')
            .select('*')
            .eq('user_id', userId)
            .order('date', { ascending: false })
            .limit(1000); // 3 years of daily scores

        if (scoresError) {throw scoresError;}

        // 6. Fetch Saved Foods
        const { data: savedFoods, error: savedError } = await supabase
            .from('saved_foods')
            .select('*')
            .eq('user_id', userId);

        if (savedError) {throw savedError;}

        // 7. Fetch Knowledge Posts (bookmarks/created)
        const { data: knowledge, error: knowledgeError } = await supabase
            .from('knowledge_posts')
            .select('*')
            .eq('user_id', userId);

        if (knowledgeError) {throw knowledgeError;}

        // 8. Fetch Achievements
        const { data: achievements, error: achError } = await supabase
            .from('achievements')
            .select('*')
            .eq('user_id', userId);

        if (achError) {throw achError;}

        return {
            user: userData || null,
            diet_settings: dietData || null,
            app_settings: appSettings,
            food_entries: foodEntries || [],
            daily_scores: scores || [],
            saved_foods: savedFoods || [],
            knowledge_posts: knowledge || [],
            achievements: achievements || [],
            generated_at: new Date().toISOString(),
        };

    } catch (error) {
        console.error('[DataExport] Export failed:', error);
        throw error;
    }
};
