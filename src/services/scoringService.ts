import { supabase } from './supabase';
import { format } from 'date-fns';
import { SCORING_WEIGHTS, getScoringWeights } from '../constants/scoringWeights';
import { UserHealthProfile, DietSettings, DietPlan } from '../types';

interface MacroTargets {
    dailyCalorieTarget: number;
    proteinTarget: number; // percentage
    carbTarget: number;
    fatTarget: number;
}

interface NutrientTargets {
    sugarTargetG: number;
    sodiumTargetMg: number;
    fiberTargetG: number;
}

interface DayTotals {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    sugar: number;
    sodium: number;
    fiber: number;
    qualityScoreAvg: number; // Average quality score of all foods logged today
}

/**
 * Calculates accuracy score: 100 - |actual - target| / target * 100
 * Clamped between 0 and 100.
 */
function accuracyScore(actual: number, target: number): number {
    if (target <= 0) { return 0; }
    const deviation = Math.abs(actual - target) / target;
    return Math.max(0, Math.round(100 - deviation * 100));
}

/**
 * Calculates penalty score: Starts at 100, drops if actual > target.
 * Hard drop: if actual > 1.5 * target, score is 0.
 */
function penaltyScore(actual: number, limit: number): number {
    if (actual <= limit) {return 100;}
    const overage = (actual - limit) / limit;
    // 50% over limit = 0 score
    return Math.max(0, Math.round(100 - overage * 200));
}

/**
 * Calculates minimum requirement score: Starts at 0, rises to 100 if actual >= target.
 */
function minimumScore(actual: number, target: number): number {
    if (target <= 0) {return 100;}
    if (actual >= target) {return 100;}
    return Math.round((actual / target) * 100);
}

/**
 * Calculates the calorie score (0–100).
 */
export function calcCalorieScore(actualCalories: number, targetCalories: number): number {
    return accuracyScore(actualCalories, targetCalories);
}

/**
 * Calculates the macro score (0–100) as an average of protein, carbs, and fat accuracy.
 */
export function calcMacroScore(totals: DayTotals, targets: MacroTargets): number {
    const totalCalories = targets.dailyCalorieTarget;
    // Calculate target grams from percentage
    const targetProteinG = (targets.proteinTarget / 100) * totalCalories / 4;
    const targetCarbsG = (targets.carbTarget / 100) * totalCalories / 4;
    const targetFatG = (targets.fatTarget / 100) * totalCalories / 9;

    const proteinAcc = accuracyScore(totals.protein, targetProteinG);
    const carbAcc = accuracyScore(totals.carbs, targetCarbsG);
    const fatAcc = accuracyScore(totals.fat, targetFatG);

    return Math.round((proteinAcc + carbAcc + fatAcc) / 3);
}

/**
 * Calculates nutrient score based on Sugar (penalty), Sodium (penalty), and Fiber (minimum).
 */
export function calcNutrientScore(
    totals: DayTotals,
    targets: NutrientTargets,
    weights: { sugar: number; sodium: number; fiber: number }
): number {
    const sugarScore = penaltyScore(totals.sugar, targets.sugarTargetG);
    const sodiumScore = penaltyScore(totals.sodium, targets.sodiumTargetMg);
    const fiberScore = minimumScore(totals.fiber, targets.fiberTargetG);

    return Math.round(
        sugarScore * weights.sugar +
        sodiumScore * weights.sodium +
        fiberScore * weights.fiber
    );
}

/**
 * Calculates the consistency score (0–100) based on streak.
 */
export function calcConsistencyScore(streak: number): number {
    return Math.min(streak * 10, 100);
}

/**
 * Calculates health multiplier based on Age/BMI/Wellness context.
 * Range: 0.85 - 1.15
 */
function calcHealthMultiplier(profile: UserHealthProfile | undefined): number {
    let multiplier = 1.0;

    if (!profile) {return multiplier;}

    // BMI Impact (Reward for maintaining healthy BMI, or working on it)
    if (profile.bmi && profile.bmi >= 18.5 && profile.bmi <= 24.9) {
        multiplier += 0.05;
    }

    // Age factor (Slight boost for older adults maintaining tracking)
    if (profile.age && profile.age > 50) {
        multiplier += 0.05;
    }

    return parseFloat(multiplier.toFixed(2));
}

import { database } from '../database';
import { DailyScore, FoodEntry, DietSetting } from '../database/models';
import { Q } from '@nozbe/watermelondb';

// ... (keep existing helper functions like accuracyScore, etc. - they are pure functions)

/**
 * Recalculates and updates the daily score in WatermelonDB.
 */
export async function recalculateDailyScore(userId: string): Promise<DailyScore | void> {
    const dayId = format(new Date(), 'yyyy-MM-dd');

    try {
        // 1. Fetch Diet Settings
        const settingsCollection = database.get<DietSetting>('diet_settings');
        const settingsRecords = await settingsCollection.query(Q.where('user_id', userId)).fetch();
        // Default settings if missing
        const settingsData = settingsRecords.length > 0 ? settingsRecords[0] : null;

        // Construct DietSettings object (simplified)
        const dietSettings: DietSettings | any = settingsData ? {
            activeScoringModelId: settingsData.activeScoringModelId,
            sugarTargetG: settingsData.sugarTargetG,
            sodiumTargetMg: settingsData.sodiumTargetMg,
            fiberTargetG: settingsData.fiberTargetG,
            healthProfile: settingsData.healthProfile || {},
            userId: settingsData.userId,
            familyId: settingsData.familyId,
        } : {
            activeScoringModelId: 'balanced',
            sugarTargetG: 30,
            sodiumTargetMg: 2300,
            fiberTargetG: 25,
            healthProfile: {},
            userId: userId,
            familyId: '',
        };

        // 2. Fetch Today's Food Entries
        // Need to query by date range for "today"
        const startOfDay = new Date();
        startOfDay.setHours(0, 0, 0, 0);
        const endOfDay = new Date();
        endOfDay.setHours(23, 59, 59, 999);

        const foodCollection = database.get<FoodEntry>('food_entries');
        const todaysEntries = await foodCollection.query(
            Q.where('user_id', userId),
            Q.where('logged_at', Q.gte(startOfDay.getTime())),
            Q.where('logged_at', Q.lte(endOfDay.getTime())),
            // Filter out non-food if 'is_food' is reliable? It should be true.
            // Q.where('is_food', true) // assuming boolean
        ).fetch();

        // 3. Calculate Totals
        const totals: DayTotals = {
            calories: 0,
            protein: 0,
            carbs: 0,
            fat: 0,
            sugar: 0,
            sodium: 0,
            fiber: 0,
            qualityScoreAvg: 0,
        };

        let qualityScoreSum = 0;
        let qualityCount = 0;

        todaysEntries.forEach(entry => {
            if (entry.isFood) {
                totals.calories += entry.calories || 0;
                totals.protein += entry.protein || 0;
                totals.carbs += entry.carbs || 0;
                totals.fat += entry.fat || 0;
                totals.sugar += entry.sugar || 0;
                totals.sodium += entry.sodium || 0;
                totals.fiber += entry.fiber || 0;

                // Assuming personalizedScore is the quality score for now, or use mapped quality score if available
                if (entry.personalizedScore) {
                    qualityScoreSum += entry.personalizedScore;
                    qualityCount++;
                }
            }
        });

        totals.qualityScoreAvg = qualityCount > 0 ? qualityScoreSum / qualityCount : 0;

        // 4. Calculate Scores
        const modelId = dietSettings.activeScoringModelId;
        const weights = getScoringWeights(modelId);

        const DEFAULT_CALORIE_TARGET = 2000; // specific target could be in settings
        const calorieScore = calcCalorieScore(totals.calories, DEFAULT_CALORIE_TARGET);

        const macroTargets: MacroTargets = {
            dailyCalorieTarget: DEFAULT_CALORIE_TARGET,
            proteinTarget: 30,
            carbTarget: 45,
            fatTarget: 25,
        };
        const macroScore = calcMacroScore(totals, macroTargets);

        const nutrientTargets: NutrientTargets = {
            sugarTargetG: dietSettings.sugarTargetG || 30,
            sodiumTargetMg: dietSettings.sodiumTargetMg || 2300,
            fiberTargetG: dietSettings.fiberTargetG || 25,
        };

        const nutrientScore = calcNutrientScore(totals, nutrientTargets, {
            sugar: weights.sugarSubWeight,
            sodium: weights.sodiumSubWeight,
            fiber: weights.fiberSubWeight,
        });

        const qualityScore = Math.round(totals.qualityScoreAvg);
        // Streak: Need to fetch previous day score or track streak separately.
        // For offline MVP, request streak from existing DailyScore or default to 0/1.
        let streak = 0;

        // Fetch existing daily score to preserve streak or ID
        const scoreCollection = database.get<DailyScore>('daily_scores');
        const existingScores = await scoreCollection.query(
            Q.where('user_id', userId),
            Q.where('day_id', dayId)
        ).fetch();

        const existingDaily = existingScores.length > 0 ? existingScores[existingScores.length - 1] : null;
        if (existingDaily) {
            streak = existingDaily.streak;
        } else {
            // Logic to calc streak from yesterday would go here.
            // For now assume 1 if entries exist? Or 0.
            streak = 1;
        }

        const consistencyScore = calcConsistencyScore(streak);

        // Total
        let rawScore =
            (calorieScore * weights.calorieWeight) +
            (macroScore * weights.macroWeight) +
            (nutrientScore * weights.nutrientWeight) +
            (qualityScore * weights.qualityWeight) +
            (consistencyScore * weights.consistencyWeight);

        const healthMultiplier = calcHealthMultiplier(dietSettings.healthProfile);
        const totalScore = Math.round(Math.min(100, rawScore * healthMultiplier));


        // 5. Update/Create DailyScore in WatermelonDB
        let savedScore;
        await database.write(async () => {
            if (existingDaily) {
                await existingDaily.update(score => {
                    score.calorieScore = calorieScore;
                    score.macroScore = macroScore;
                    score.nutrientScore = nutrientScore;
                    score.qualityScore = qualityScore;
                    score.consistencyScore = consistencyScore;
                    score.totalScore = totalScore;
                    score.streak = streak; // update if logic changed
                    score.healthMultiplier = healthMultiplier;
                    // Updated At handled by model/sync usually?
                });
                savedScore = existingDaily;
            } else {
                savedScore = await scoreCollection.create(score => {
                    score.userId = userId;
                    score.familyId = dietSettings.familyId || '';
                    score.dayId = dayId;
                    score.date = new Date(); // store as timestamp
                    score.calorieScore = calorieScore;
                    score.macroScore = macroScore;
                    score.nutrientScore = nutrientScore;
                    score.qualityScore = qualityScore;
                    score.consistencyScore = consistencyScore;
                    score.totalScore = totalScore;
                    score.streak = streak;
                    score.healthMultiplier = healthMultiplier;
                });
            }
        });

        return savedScore;

    } catch (error) {
        console.error('Error recalculating daily score:', error);
    }
}
