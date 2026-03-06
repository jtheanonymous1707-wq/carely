import { database } from '../database';
import { FoodEntry } from '../database/models';
import { Q } from '@nozbe/watermelondb';
import { analyzeFoodImage, getPersonalizedScoring } from './aiAnalysisService';
import { uploadFoodImage } from './storageService';
import { recalculateDailyScore } from './scoringService';
import { getUserCountry } from './locationService';
import { DietSetting } from '../database/models';
import { SCORING_MODELS } from '../constants/scoringModels';
import NetInfo from '@react-native-community/netinfo';
import { supabase } from './supabase';

const TAG = '[OfflineAnalysisService]';

class OfflineAnalysisService {
    // Manual processing trigger
    async processEntry(entry: FoodEntry): Promise<void> {
        console.log(TAG, `Processing entry ${entry.id}...`);

        try {
            // Check connectivity first
            const state = await NetInfo.fetch();
            if (!state.isConnected) {
                console.log(TAG, 'Offline. Cannot process entry.');
                throw new Error('No internet connection');
            }

            // Update status to analyzing
            await database.write(async () => {
                await entry.update(record => {
                    record.processingStatus = 'analyzing';
                });
            });

            // 1. Upload Image (if local)
            let imageUrl = entry.imageUrl || '';
            if (entry.localImagePath && !imageUrl.startsWith('http')) {
                try {
                    imageUrl = await uploadFoodImage(entry.userId, entry.localImagePath);
                } catch (error) {
                    console.error(TAG, 'Image upload failed:', error);
                    throw new Error('Image upload failed');
                }
            }

            // 2. Analyze
            const userLocation = await getUserCountry();
            const analysisResult = await analyzeFoodImage(imageUrl, userLocation || undefined);

            // 3. Personalize
            let personalizedResult: { personalizedScore: number; scoreRationale: string; scoreBreakdown: any } | undefined;
            if (analysisResult.isFood) {
                personalizedResult = await this.getPersonalization(entry.userId, analysisResult);
            }

            // 4. Update Entry (Content only, keep status analyzing)
            await database.write(async () => {
                await entry.update(record => {
                    record.foodName = analysisResult.foodName;
                    record.calories = analysisResult.estimatedCalories;
                    record.protein = analysisResult.protein;
                    record.carbs = analysisResult.carbs;
                    record.fat = analysisResult.fat;
                    record.fiber = analysisResult.fiber;
                    record.sugar = analysisResult.sugar;
                    record.sodium = analysisResult.sodium;
                    record.ingredients = analysisResult.ingredients;
                    record.isFood = analysisResult.isFood;
                    record.imageUrl = imageUrl;
                    // record.processingStatus = 'completed'; // Move to end

                    if (personalizedResult) {
                        record.personalizedScore = personalizedResult.scoreBreakdown?.finalScore ?? personalizedResult.personalizedScore;
                        record.scoreRationale = personalizedResult.scoreRationale;
                        record.scoreBreakdown = personalizedResult.scoreBreakdown;
                    }
                });
            });

            // 5. Recalculate Score
            await recalculateDailyScore(entry.userId);

            // 6. Upsert directly to Supabase so DigestScreen sees the entry
            try {
                const { error: upsertError } = await supabase.from('food_entries').upsert({
                    id: entry.id,
                    user_id: entry.userId,
                    family_id: entry.familyId || null,
                    food_name: analysisResult.foodName,
                    calories: analysisResult.estimatedCalories,
                    protein: analysisResult.protein,
                    carbs: analysisResult.carbs,
                    fat: analysisResult.fat,
                    fiber: analysisResult.fiber,
                    sugar: analysisResult.sugar,
                    sodium: analysisResult.sodium,
                    ingredients: analysisResult.ingredients,
                    meal_type: entry.mealType,
                    source: entry.source || 'ai',
                    image_url: imageUrl,
                    logged_at: entry.loggedAt instanceof Date ? entry.loggedAt.toISOString() : new Date(entry.loggedAt).toISOString(),
                    is_food: analysisResult.isFood,
                    processing_status: 'completed',
                    personalized_score: personalizedResult?.scoreBreakdown?.finalScore ?? personalizedResult?.personalizedScore ?? null,
                    score_rationale: personalizedResult?.scoreRationale ?? null,
                    score_breakdown: personalizedResult?.scoreBreakdown ?? null,
                });
                if (upsertError) {
                    console.warn(TAG, 'Supabase upsert failed:', upsertError);
                } else {
                    console.log(TAG, `Entry ${entry.id} upserted to Supabase.`);
                }
            } catch (upsertErr) {
                console.warn(TAG, 'Supabase upsert error:', upsertErr);
            }

            // 7. Mark as Completed LOCALLY (triggers UI update)
            await database.write(async () => {
                await entry.update(record => {
                    record.processingStatus = 'completed';
                });
            });

            console.log(TAG, `Entry ${entry.id} processed successfully.`);

        } catch (error: any) {
            console.error(TAG, `Failed to process entry ${entry.id}:`, error);
            await database.write(async () => {
                await entry.update(record => {
                    record.processingStatus = 'failed';
                    // record.errorMessage = error.message; // optional: add error message field
                });
            });
            throw error; // Re-throw so UI can handle it
        }
    }

    private async getPersonalization(userId: string, analysis: any) {
        let settings: any = { healthProfile: {}, activeScoringModelId: 'balanced' };
        try {
            const settingsCollection = database.get<DietSetting>('diet_settings');
            const settingsRecords = await settingsCollection.query(Q.where('user_id', userId)).fetch();
            const data = settingsRecords.length > 0 ? settingsRecords[0] : null;

            if (data) {
                settings = {
                    ...data,
                    healthProfile: data.healthProfile || {},
                    activeScoringModelId: data.activeScoringModelId,
                };
            }
        } catch (fetchErr) {
            console.warn(TAG, 'Could not fetch diet settings:', fetchErr);
        }

        // Helper to get diet details string (duplicated from Context, could be shared util)
        const getDietDetails = (s?: any) => {
            if (!s) {return '';}
            const goals = s.healthGoals?.join(', ') || 'None';
            const restrictions = s.dietaryRestrictions?.filter((r: string) => r !== 'none').join(', ') || 'None';
            const strictness = s.strictnessLevel || 'balanced';
            return `Custom Plan Goals: ${goals}; Restrictions: ${restrictions}; Strictness: ${strictness}`;
        };

        return await getPersonalizedScoring(analysis, {
            profile: settings.healthProfile || {},
            dietModelName: settings.activeScoringModelId || 'balanced',
            wellnessNotes: (settings.healthProfile?.wellnessNotes || '') + '\n' + getDietDetails(settings),
        });
    }
}

export const offlineAnalysisService = new OfflineAnalysisService();
