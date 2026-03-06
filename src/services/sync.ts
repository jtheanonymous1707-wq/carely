import { synchronize } from '@nozbe/watermelondb/sync';
import { database } from '../database';
import { supabase } from './supabase';
import { Q } from '@nozbe/watermelondb';

// Helper to convert date to ISO string for Supabase
const toISO = (date: number) => new Date(date).toISOString();

export async function sync() {
    await synchronize({
        database,
        pullChanges: async ({ lastPulledAt, schemaVersion, migration }) => {
            console.log(`[Sync] Pulling changes since ${lastPulledAt ? new Date(lastPulledAt).toISOString() : 'beginning'}`);

            const lastPulledAtISO = lastPulledAt ? toISO(lastPulledAt) : new Date(0).toISOString();
            const { data: { user } } = await supabase.auth.getUser();

            if (!user) {
                throw new Error('User not logged in during sync');
            }

            // 1. Fetch Food Entries
            const { data: foodEntries, error: foodError } = await supabase
                .from('food_entries')
                .select('*')
                .gt('updated_at', lastPulledAtISO);

            if (foodError) {throw foodError;}

            // 2. Fetch Daily Scores
            const { data: dailyScores, error: scoreError } = await supabase
                .from('daily_scores')
                .select('*')
                .gt('updated_at', lastPulledAtISO);

            if (scoreError) {throw scoreError;}

            // 3. Fetch Diet Settings
            const { data: dietSettings, error: settingsError } = await supabase
                .from('diet_settings')
                .select('*')
                .gt('updated_at', lastPulledAtISO);

            if (settingsError) {throw settingsError;}

            // 4. Fetch Deletions
            const { data: deletions, error: deletionError } = await supabase
                .from('deleted_records')
                .select('*')
                .gt('deleted_at', lastPulledAtISO);

            if (deletionError) {throw deletionError;}

            const changes = {
                food_entries: {
                    created: foodEntries?.filter(e => new Date(e.created_at).getTime() > (lastPulledAt || 0)).map(mapFoodEntryFromServer) || [],
                    updated: foodEntries?.filter(e => new Date(e.created_at).getTime() <= (lastPulledAt || 0)).map(mapFoodEntryFromServer) || [],
                    deleted: deletions?.filter(d => d.table_name === 'food_entries').map(d => d.record_id) || [],
                },
                daily_scores: {
                    created: dailyScores?.filter(e => new Date(e.created_at).getTime() > (lastPulledAt || 0)).map(mapDailyScoreFromServer) || [],
                    updated: dailyScores?.filter(e => new Date(e.created_at).getTime() <= (lastPulledAt || 0)).map(mapDailyScoreFromServer) || [],
                    deleted: deletions?.filter(d => d.table_name === 'daily_scores').map(d => d.record_id) || [],
                },
                diet_settings: {
                    created: dietSettings?.filter(e => new Date(e.created_at).getTime() > (lastPulledAt || 0)).map(mapDietSettingFromServer) || [],
                    updated: dietSettings?.filter(e => new Date(e.created_at).getTime() <= (lastPulledAt || 0)).map(mapDietSettingFromServer) || [],
                    deleted: deletions?.filter(d => d.table_name === 'diet_settings').map(d => d.record_id) || [],
                },
            };

            return { changes, timestamp: Date.now() };
        },
        pushChanges: async ({ changes, lastPulledAt }) => {
            console.log('[Sync] Pushing changes...', changes);
            const changesAny = changes as any;

            // Helper to handle push safely
            const pushData = async (tableName: string, created: any[], updated: any[], deleted: any[], mapper: any) => {
                if (created.length > 0) {
                    await supabase.from(tableName).insert(created.map(mapper));
                }
                for (const entry of updated) {
                    await supabase.from(tableName).update(mapper(entry)).eq('id', entry.id);
                }
                if (deleted.length > 0) {
                    await supabase.from(tableName).delete().in('id', deleted);
                }
            };

            if (changesAny.food_entries) {
                const { created, updated, deleted } = changesAny.food_entries;
                await pushData('food_entries', created, updated, deleted, mapFoodEntryToServer);
            }

            if (changesAny.daily_scores) {
                const { created, updated, deleted } = changesAny.daily_scores;
                await pushData('daily_scores', created, updated, deleted, mapDailyScoreToServer);
            }

            if (changesAny.diet_settings) {
                const { created, updated, deleted } = changesAny.diet_settings;
                await pushData('diet_settings', created, updated, deleted, mapDietSettingToServer);
            }
        },
    });
}

// Mappers

const mapFoodEntryFromServer = (raw: any) => ({
    id: raw.id,
    user_id: raw.user_id,
    family_id: raw.family_id,
    food_name: raw.food_name,
    calories: Number(raw.calories),
    protein: Number(raw.protein),
    carbs: Number(raw.carbs),
    fat: Number(raw.fat),
    fiber: Number(raw.fiber),
    sugar: Number(raw.sugar),
    sodium: Number(raw.sodium),
    ingredients: typeof raw.ingredients === 'string' ? raw.ingredients : JSON.stringify(raw.ingredients || []),
    meal_type: raw.meal_type,
    source: raw.source,
    image_url: raw.image_url,
    logged_at: new Date(raw.logged_at).getTime(),
    is_food: raw.is_food,
    score_breakdown: typeof raw.score_breakdown === 'string' ? raw.score_breakdown : JSON.stringify(raw.score_breakdown || {}),
    personalized_score: Number(raw.personalized_score),
    score_rationale: raw.score_rationale,
    processing_status: raw.processing_status,
    created_at: new Date(raw.created_at).getTime(),
    updated_at: new Date(raw.updated_at).getTime(),
});

const mapFoodEntryToServer = (model: any) => ({
    id: model.id,
    user_id: model.user_id,
    family_id: model.family_id,
    food_name: model.food_name,
    calories: model.calories,
    protein: model.protein,
    carbs: model.carbs,
    fat: model.fat,
    fiber: model.fiber,
    sugar: model.sugar,
    sodium: model.sodium,
    ingredients: typeof model.ingredients === 'string' ? JSON.parse(model.ingredients || '[]') : model.ingredients,
    meal_type: model.meal_type,
    source: model.source,
    image_url: model.image_url,
    logged_at: new Date(model.logged_at).toISOString(),
    is_food: model.is_food,
    score_breakdown: typeof model.score_breakdown === 'string' ? JSON.parse(model.score_breakdown || '{}') : model.score_breakdown,
    personalized_score: model.personalized_score,
    score_rationale: model.score_rationale,
    processing_status: model.processing_status,
    created_at: new Date(model.created_at).toISOString(),
    updated_at: new Date().toISOString(),
});

const mapDailyScoreFromServer = (raw: any) => ({
    id: raw.id,
    user_id: raw.user_id,
    family_id: raw.family_id,
    day_id: raw.day_id,
    calorie_score: Number(raw.calorie_score),
    macro_score: Number(raw.macro_score),
    nutrient_score: Number(raw.nutrient_score),
    quality_score: Number(raw.quality_score),
    consistency_score: Number(raw.consistency_score),
    total_score: Number(raw.total_score),
    health_multiplier: Number(raw.health_multiplier),
    streak: raw.streak,
    date: new Date(raw.date).getTime(),
    created_at: new Date(raw.created_at).getTime(),
    updated_at: new Date(raw.updated_at).getTime(),
});

const mapDailyScoreToServer = (model: any) => ({
    id: model.id,
    user_id: model.user_id,
    family_id: model.family_id,
    day_id: model.day_id,
    calorie_score: model.calorie_score,
    macro_score: model.macro_score,
    nutrient_score: model.nutrient_score,
    quality_score: model.quality_score,
    consistency_score: model.consistency_score,
    total_score: model.total_score,
    health_multiplier: model.health_multiplier,
    streak: model.streak,
    date: new Date(model.date).toISOString(),
    created_at: new Date(model.created_at).toISOString(),
    updated_at: new Date().toISOString(),
});


const mapDietSettingFromServer = (raw: any) => ({
    id: raw.id,
    user_id: raw.user_id,
    family_id: raw.family_id,
    active_scoring_model_id: raw.active_scoring_model_id,
    health_profile: typeof raw.health_profile === 'string' ? raw.health_profile : JSON.stringify(raw.health_profile || {}),
    sugar_target_g: Number(raw.sugar_target_g),
    sodium_target_mg: Number(raw.sodium_target_mg),
    fiber_target_g: Number(raw.fiber_target_g),
    created_at: new Date(raw.created_at).getTime(),
    updated_at: new Date(raw.updated_at).getTime(),
});

const mapDietSettingToServer = (model: any) => ({
    id: model.id,
    user_id: model.user_id,
    family_id: model.family_id,
    active_scoring_model_id: model.active_scoring_model_id,
    health_profile: typeof model.health_profile === 'string' ? JSON.parse(model.health_profile || '{}') : model.health_profile,
    sugar_target_g: model.sugar_target_g,
    sodium_target_mg: model.sodium_target_mg,
    fiber_target_g: model.fiber_target_g,
    created_at: new Date(model.created_at).toISOString(),
    updated_at: new Date().toISOString(),
});
