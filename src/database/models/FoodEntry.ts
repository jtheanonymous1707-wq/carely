import { Model } from '@nozbe/watermelondb';
import { date, field, json, readonly, text } from '@nozbe/watermelondb/decorators';

const sanitizeJson = (raw: any) => {
    if (typeof raw === 'string') {
        try {
            return JSON.parse(raw);
        } catch (e) {
            return {};
        }
    }
    return raw || {};
};

export default class FoodEntry extends Model {
    static table = 'food_entries';

    @field('user_id') userId!: string;
    @field('family_id') familyId?: string;
    @text('food_name') foodName!: string;
    @field('calories') calories!: number;
    @field('protein') protein!: number;
    @field('carbs') carbs!: number;
    @field('fat') fat!: number;
    @field('fiber') fiber!: number;
    @field('sugar') sugar?: number;
    @field('sodium') sodium?: number;

    @json('ingredients', sanitizeJson) ingredients?: any;

    @text('meal_type') mealType!: string;
    @text('source') source!: string;
    @text('image_url') imageUrl?: string;

    @date('logged_at') loggedAt!: Date;
    @field('is_food') isFood!: boolean;

    @json('score_breakdown', sanitizeJson) scoreBreakdown?: any;

    @field('personalized_score') personalizedScore?: number;
    @text('score_rationale') scoreRationale?: string;

    @text('processing_status') processingStatus?: 'pending' | 'analyzing' | 'completed' | 'failed';
    @text('local_image_path') localImagePath?: string | null;
    @text('error_message') errorMessage?: string | null;



    @readonly @date('created_at') createdAt!: Date;
    @readonly @date('updated_at') updatedAt!: Date;
}
