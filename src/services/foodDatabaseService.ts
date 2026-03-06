import { supabase } from './supabase';
import { FoodDatabaseItem, SavedFood, FoodEntry } from '../types';

const FOOD_DB_TABLE = 'food_database';
const SAVED_FOODS_TABLE = 'saved_foods';

export const FoodDatabaseService = {
    // ─── Global Food Database ─────────────────────────────────────────

    async seedInitialFoods(): Promise<void> {
        // Implementation for seeding if needed
        // For Supabase, we might prefer a SQL migration or a separate seed script
        console.log('Seed function called - meaningful implementation deferred or handled via SQL');
    },

    async searchFoods(queryText: string): Promise<FoodDatabaseItem[]> {
        if (!queryText.trim()) {return [];}

        const { data, error } = await supabase
            .from(FOOD_DB_TABLE)
            .select('*')
            .ilike('name', `%${queryText}%`)
            .limit(20);

        if (error) {
            console.error('Error searching foods:', error);
            return [];
        }

        return data as FoodDatabaseItem[];
    },

    async getAllFoods(): Promise<FoodDatabaseItem[]> {
        const { data, error } = await supabase
            .from(FOOD_DB_TABLE)
            .select('*')
            .order('name');

        if (error) {
            console.error('Error getting all foods:', error);
            return [];
        }
        return data as FoodDatabaseItem[];
    },

    async getFoodById(id: string): Promise<FoodDatabaseItem | null> {
        const { data, error } = await supabase
            .from(FOOD_DB_TABLE)
            .select('*')
            .eq('id', id)
            .single();

        if (error) {
            console.error('Error getting food by ID:', error);
            return null;
        }
        return data as FoodDatabaseItem;
    },

    async addFoodToDatabase(food: Omit<FoodDatabaseItem, 'id'>): Promise<void> {
        const { error } = await supabase
            .from(FOOD_DB_TABLE)
            .insert(food);

        if (error) {throw error;}
    },

    // ─── User Saved Foods ─────────────────────────────────────────────

    async saveFood(userId: string, food: FoodEntry | any): Promise<void> {
        const foodName = food.foodName || food.name;
        // Check if already saved?
        // Let's rely on unique constraint or just insert

        const savedFood = {
            user_id: userId,
            food_id: food.id || food.foodId, // Reference to original food source ID if available
            name: foodName,
            calories: food.calories,
            protein: food.protein,
            carbs: food.carbs,
            fat: food.fat,
            saved_at: new Date().toISOString(),
            original_source: food.source === 'ai' || food.originalSource === 'user_entry' ? 'user_entry' : 'database',
            image_url: food.imageUrl,
            ingredients: food.ingredients,
        };

        const { error } = await supabase
            .from(SAVED_FOODS_TABLE)
            .insert(savedFood);

        if (error) {throw error;}
    },

    async unsaveFood(userId: string, savedFoodId: string): Promise<void> {
        const { error } = await supabase
            .from(SAVED_FOODS_TABLE)
            .delete()
            .eq('id', savedFoodId)
            .eq('user_id', userId);

        if (error) {throw error;}
    },

    async getSavedFoods(userId: string): Promise<SavedFood[]> {
        const { data, error } = await supabase
            .from(SAVED_FOODS_TABLE)
            .select('*')
            .eq('user_id', userId)
            .order('saved_at', { ascending: false });

        if (error) {
            console.error('Error getting saved foods:', error);
            return [];
        }

        return data.map(item => ({
            id: item.id,
            foodId: item.food_id,
            name: item.name,
            calories: item.calories,
            protein: item.protein,
            carbs: item.carbs,
            fat: item.fat,
            savedAt: item.saved_at,
            originalSource: item.original_source,
            imageUrl: item.image_url,
            ingredients: item.ingredients,
        })) as SavedFood[];
    },

    async checkIsSaved(userId: string, foodName: string): Promise<string | null> {
        const { data, error } = await supabase
            .from(SAVED_FOODS_TABLE)
            .select('id')
            .eq('user_id', userId)
            .eq('name', foodName)
            .limit(1)
            .single();

        if (error && error.code !== 'PGRST116') { // PGRST116 is "no rows returned"
            console.error('Error checking saved status:', error);
        }

        return data ? data.id : null;
    },

    subscribeToSavedFoods(userId: string, onUpdate: (foods: SavedFood[]) => void): () => void {
        // Initial fetch
        this.getSavedFoods(userId).then(onUpdate);

        const channel = supabase
            .channel(`public:${SAVED_FOODS_TABLE}:user_id=eq.${userId}`)
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: SAVED_FOODS_TABLE,
                    filter: `user_id=eq.${userId}`,
                },
                () => {
                    // Refetch list on any change to ensure consistency
                    this.getSavedFoods(userId).then(onUpdate);
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    },
};
