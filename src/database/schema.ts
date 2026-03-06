import { appSchema, tableSchema } from '@nozbe/watermelondb';

export const schema = appSchema({
    version: 3,
    tables: [
        tableSchema({
            name: 'food_entries',
            columns: [
                { name: 'user_id', type: 'string', isIndexed: true },
                { name: 'family_id', type: 'string', isOptional: true, isIndexed: true },
                { name: 'food_name', type: 'string' },
                { name: 'calories', type: 'number' },
                { name: 'protein', type: 'number' },
                { name: 'carbs', type: 'number' },
                { name: 'fat', type: 'number' },
                { name: 'fiber', type: 'number' },
                { name: 'sugar', type: 'number', isOptional: true },
                { name: 'sodium', type: 'number', isOptional: true },
                { name: 'ingredients', type: 'string', isOptional: true }, // JSON stringified
                { name: 'meal_type', type: 'string' },
                { name: 'source', type: 'string' },
                { name: 'image_url', type: 'string', isOptional: true },
                { name: 'logged_at', type: 'number', isIndexed: true }, // Timestamp
                { name: 'is_food', type: 'boolean' },
                { name: 'score_breakdown', type: 'string', isOptional: true }, // JSON stringified
                { name: 'personalized_score', type: 'number', isOptional: true },
                { name: 'score_rationale', type: 'string', isOptional: true },
                { name: 'processing_status', type: 'string', isOptional: true }, // 'pending', 'analyzing', 'completed', 'failed'
                { name: 'local_image_path', type: 'string', isOptional: true },
                { name: 'error_message', type: 'string', isOptional: true },
                { name: 'created_at', type: 'number' },
                { name: 'updated_at', type: 'number' },
            ],
        }),
        tableSchema({
            name: 'daily_scores',
            columns: [
                { name: 'user_id', type: 'string', isIndexed: true },
                { name: 'family_id', type: 'string', isOptional: true },
                { name: 'day_id', type: 'string', isIndexed: true }, // YYYY-MM-DD
                { name: 'calorie_score', type: 'number' },
                { name: 'macro_score', type: 'number' },
                { name: 'nutrient_score', type: 'number' },
                { name: 'quality_score', type: 'number' },
                { name: 'consistency_score', type: 'number' },
                { name: 'total_score', type: 'number' },
                { name: 'health_multiplier', type: 'number' },
                { name: 'streak', type: 'number' },
                { name: 'date', type: 'number' }, // Timestamp
                { name: 'created_at', type: 'number' },
                { name: 'updated_at', type: 'number' },
            ],
        }),
        tableSchema({
            name: 'diet_settings',
            columns: [
                { name: 'user_id', type: 'string', isIndexed: true },
                { name: 'family_id', type: 'string', isOptional: true },
                { name: 'active_scoring_model_id', type: 'string' },
                { name: 'health_profile', type: 'string', isOptional: true }, // JSON stringified
                { name: 'sugar_target_g', type: 'number' },
                { name: 'sodium_target_mg', type: 'number' },
                { name: 'fiber_target_g', type: 'number' },
                { name: 'created_at', type: 'number' },
                { name: 'updated_at', type: 'number' },
            ],
        }),
    ],
});
