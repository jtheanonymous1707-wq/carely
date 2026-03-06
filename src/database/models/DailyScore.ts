import { Model } from '@nozbe/watermelondb';
import { field, date, readonly, text } from '@nozbe/watermelondb/decorators';

export default class DailyScore extends Model {
    static table = 'daily_scores';

    @field('user_id') userId!: string;
    @field('family_id') familyId?: string;
    @text('day_id') dayId!: string;

    @field('calorie_score') calorieScore!: number;
    @field('macro_score') macroScore!: number;
    @field('nutrient_score') nutrientScore!: number;
    @field('quality_score') qualityScore!: number;
    @field('consistency_score') consistencyScore!: number;
    @field('total_score') totalScore!: number;
    @field('health_multiplier') healthMultiplier!: number;
    @field('streak') streak!: number;

    @date('date') date!: Date;

    @readonly @date('created_at') createdAt!: Date;
    @readonly @date('updated_at') updatedAt!: Date;
}
