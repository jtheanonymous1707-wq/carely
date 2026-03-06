import { Model } from '@nozbe/watermelondb';
import { field, date, json, readonly, text } from '@nozbe/watermelondb/decorators';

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

export default class DietSetting extends Model {
    static table = 'diet_settings';

    @field('user_id') userId!: string;
    @field('family_id') familyId?: string;
    @text('active_scoring_model_id') activeScoringModelId!: string;

    @json('health_profile', sanitizeJson) healthProfile?: any;

    @field('sugar_target_g') sugarTargetG!: number;
    @field('sodium_target_mg') sodiumTargetMg!: number;
    @field('fiber_target_g') fiberTargetG!: number;

    @readonly @date('created_at') createdAt!: Date;
    @readonly @date('updated_at') updatedAt!: Date;
}
