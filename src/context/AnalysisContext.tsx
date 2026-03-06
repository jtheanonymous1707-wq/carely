import NetInfo from '@react-native-community/netinfo';
import React, { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import { database } from '../database';
import { FoodEntry } from '../database/models';
import { analyzeFoodImage, correctAnalysis, getPersonalizedScoring } from '../services/aiAnalysisService';
import { getUserCountry } from '../services/locationService';
import { recalculateDailyScore } from '../services/scoringService';
import { uploadFoodImage } from '../services/storageService';
import { supabase } from '../services/supabase'; // Need to import supabase instance for upsert
import { AIFoodAnalysis } from '../types';
import { getMealTypeByTime } from '../utils/dateHelpers';
import { useAuth } from './AuthContext';

interface PendingAnalysis {
    id: string; // unique id (timestamp)
    imageUri: string;
    status: 'analyzing' | 'complete' | 'error';
    result: AIFoodAnalysis | null;
    errorMessage: string | null;
    startedAt: number;
    correcting?: boolean;
    savedEntryId?: string; // ID of the Supabase row
    personalizedScore?: number;
    scoreRationale?: string;
    scoreBreakdown?: any; // ScoreBreakdown type
    remoteImageUrl?: string;
}

interface AnalysisContextType {
    pendingAnalysis: PendingAnalysis | null;
    startAnalysis: (imageUri: string) => Promise<{ result: AIFoodAnalysis; savedEntryId?: string; personalizedResult?: any; remoteImageUrl?: string } | void>;
    retryAnalysis: (entryId: string) => Promise<void>;
    clearAnalysis: () => void;
    correctAnalysisRequest: (correction: string, historicalContext?: { id: string, result: AIFoodAnalysis }) => Promise<AIFoodAnalysis | undefined>;
    updatePendingResult: (newResult: AIFoodAnalysis) => void;
}// Helper to generate UUID
const uuidv4 = () => {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
        var r = Math.random() * 16 | 0, v = c == 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16);
    });
};

const AnalysisContext = createContext<AnalysisContextType | undefined>(undefined);

export function AnalysisProvider({ children }: { children: ReactNode }) {
    const [pendingAnalysis, setPendingAnalysis] = useState<PendingAnalysis | null>(null);
    const { user, userProfile } = useAuth();

    // Listen to user changes to clear state on logout
    useEffect(() => {
        if (!user) {
            setPendingAnalysis(null);
        }
    }, [user]);

    // (Removed useEffect observing pending entry - now handled directly in startAnalysis)



    // Helper to get diet details string (for AI context only)
    const getDietDetails = (settings?: any) => {
        if (!settings) {return '';}
        // Handle both camelCase (app) and snake_case (DB) just in case
        const goals = (settings.healthGoals || settings.health_goals || []).join(', ') || 'None';
        const restrictions = (settings.dietaryRestrictions || settings.dietary_restrictions || []).filter((r: string) => r !== 'none').join(', ') || 'None';
        const strictness = settings.strictnessLevel || settings.strictness_level || 'balanced';
        return `Custom Plan Goals: ${goals}; Restrictions: ${restrictions}; Strictness: ${strictness}`;
    };

    // Helper to fetch diet settings from Supabase (Source of Truth for Custom Plans)
    const fetchDietSettingsFromSupabase = async (userId: string) => {
        try {
            const { data, error } = await supabase
                .from('diet_settings')
                .select('*')
                .eq('user_id', userId)
                .single();

            if (error || !data) {
                console.warn('[AnalysisContext] Could not fetch diet settings from Supabase:', error);
                return { healthProfile: {}, activeScoringModelId: 'balanced' };
            }

            return {
                ...data,
                healthProfile: data.health_profile || {},
                activeScoringModelId: data.active_scoring_model_id,
                // Supabase returns snake_case, we might need these for getDietDetails
                healthGoals: data.health_goals,
                dietaryRestrictions: data.dietary_restrictions,
                strictnessLevel: data.strictness_level,
            };
        } catch (err) {
            console.warn('[AnalysisContext] Error fetching diet settings:', err);
            return { healthProfile: {}, activeScoringModelId: 'balanced' };
        }
    };

    const retryAnalysis = async (entryId: string) => {
        try {
            // 1. Check Network Connectivity
            const state = await NetInfo.fetch();
            if (!state.isConnected) {
                throw new Error('No internet connection');
            }

            const foodEntries = database.get<FoodEntry>('food_entries');
            const entry = await foodEntries.find(entryId);

            // UI Update: mark as analyzing
            await database.write(async () => {
                await entry.update(record => {
                    record.processingStatus = 'analyzing';
                    record.errorMessage = null; // Clear previous error
                });
            });

            // 2. Prepare Image URL
            let imageUrl = entry.imageUrl || '';
            // If local and not uploaded, upload it
            if (entry.localImagePath && !imageUrl.startsWith('http')) {
                try {
                    imageUrl = await uploadFoodImage(entry.userId, entry.localImagePath);
                } catch (uploadError) {
                    throw new Error('Image upload failed');
                }
            }

            // 3. Fetch Diet Settings (Supabase)
            const settings = await fetchDietSettingsFromSupabase(entry.userId);
            const dietDetails = getDietDetails(settings);
            const dietModelName = settings.activeScoringModelId || 'balanced';

            // 4. Analyze (Pass Diet Context)
            const userLocation = await getUserCountry();
            const analysisResult = await analyzeFoodImage(
                imageUrl,
                userLocation || undefined,
                'image/jpeg', // mimeType assumption
                dietModelName,
                dietDetails
            );

            // 5. Personalize
            let personalizedResult: { personalizedScore: number; scoreRationale: string; scoreBreakdown?: any } | undefined;
            if (analysisResult.isFood) {
                personalizedResult = await getPersonalizedScoring(analysisResult, {
                    profile: settings.healthProfile || {},
                    dietModelName: dietModelName,
                    wellnessNotes: (settings.healthProfile?.wellnessNotes || '') + '\n' + dietDetails,
                });
            }

            // 6. Update Entry (WatermelonDB)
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
                    record.processingStatus = 'completed';

                    if (personalizedResult) {
                        record.personalizedScore = personalizedResult.scoreBreakdown?.finalScore ?? personalizedResult.personalizedScore;
                        record.scoreRationale = personalizedResult.scoreRationale;
                        record.scoreBreakdown = personalizedResult.scoreBreakdown;
                    }
                });
            });

            // 7. Recalculate Score
            if (user) {await recalculateDailyScore(user.id);}

            // 8. Upsert to Supabase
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
                    console.warn('[AnalysisContext] Supabase upsert failed during retry:', upsertError);
                }
            } catch (upsertErr) {
                console.warn('[AnalysisContext] Supabase upsert error during retry:', upsertErr);
            }

        } catch (error: any) {
            console.error('Retry failed:', error);
            // Update status to failed
            try {
                const foodEntries = database.get<FoodEntry>('food_entries');
                const entry = await foodEntries.find(entryId);
                await database.write(async () => {
                    await entry.update(record => {
                        record.processingStatus = 'failed';
                        record.errorMessage = error.message || 'Retry failed';
                    });
                });
            } catch (dbError) {
                console.error('Failed to update status on retry failure:', dbError);
            }
            throw error;
        }
    };

    const correctAnalysisRequest = async (correction: string, historicalContext?: { id: string, result: AIFoodAnalysis }) => {
        // Case 1: Re-analyzing a historical entry (not currently pending)
        if (historicalContext) {
            try {
                // Fetch settings for Correction
                const settings = await fetchDietSettingsFromSupabase(user?.id || '');
                const dietDetails = getDietDetails(settings);
                const dietModelName = settings.activeScoringModelId || 'balanced';

                const newResult = await correctAnalysis(
                    historicalContext.result,
                    correction,
                    dietModelName,
                    dietDetails
                );

                // Recalculate personalized scoring for the corrected result
                let personalizedResult: { personalizedScore: number; scoreRationale: string; scoreBreakdown?: any } | undefined;
                if (user && newResult.isFood) {
                    // Fetch settings from Supabase
                    let settings: any = await fetchDietSettingsFromSupabase(user.id);
                    const dietDetails = getDietDetails(settings);
                    const dietModelName = settings.activeScoringModelId || 'balanced';

                    // Note: We are NOT re-calling analyze-food here to change the food name/ingredients based on diet.
                    // We are only re-calculating the SCORE.
                    // If the user corrected the analysis (e.g. "This is keto bread"), the AI correction
                    // should have handled the nutritional change.

                    personalizedResult = await getPersonalizedScoring(newResult, {
                        profile: settings.healthProfile || {},
                        dietModelName: dietModelName,
                        wellnessNotes: (settings.healthProfile?.wellnessNotes || '') + '\n' + dietDetails,
                    });
                }

                // Update WatermelonDB
                if (user) {
                    await database.write(async () => {
                        const foodEntries = database.get<FoodEntry>('food_entries');
                        const entry = await foodEntries.find(historicalContext.id);
                        await entry.update(record => {
                            record.foodName = newResult.foodName;
                            record.calories = newResult.estimatedCalories;
                            record.protein = newResult.protein;
                            record.carbs = newResult.carbs;
                            record.fat = newResult.fat;
                            record.fiber = newResult.fiber;
                            record.sugar = newResult.sugar;
                            record.sodium = newResult.sodium;
                            record.ingredients = newResult.ingredients;
                            record.isFood = newResult.isFood;
                            if (personalizedResult) {
                                record.personalizedScore = personalizedResult.scoreBreakdown?.finalScore ?? personalizedResult.personalizedScore;
                                record.scoreRationale = personalizedResult.scoreRationale;
                                record.scoreBreakdown = personalizedResult.scoreBreakdown || null;
                            }
                        });
                    });
                    // Recalculate daily score
                    await recalculateDailyScore(user.id);
                }

                // Return enriched result to caller so UI can update immediately
                return {
                    ...newResult,
                    personalizedScore: personalizedResult?.personalizedScore,
                    scoreRationale: personalizedResult?.scoreRationale,
                    scoreBreakdown: personalizedResult?.scoreBreakdown,
                };
            } catch (error: any) {
                console.error('Historical correction failed:', error);
                throw error;
            }
        }

        // Case 2: Re-analyzing the currently pending active analysis
        if (!pendingAnalysis || !pendingAnalysis.result) {return;}

        setPendingAnalysis((prev) => (prev ? { ...prev, correcting: true } : null));

        try {
            // Fetch settings for Correction Prompt
            const userId = user?.id;
            if (!userId) {throw new Error('User not authenticated');}

            const settings = await fetchDietSettingsFromSupabase(userId);
            const dietDetails = getDietDetails(settings);
            const dietModelName = settings.activeScoringModelId || 'balanced';

            const newResult = await correctAnalysis(
                pendingAnalysis.result,
                correction,
                // Pass diet context to correction
                dietModelName,
                dietDetails
            );

            let finalSavedEntryId = pendingAnalysis.savedEntryId;
            let finalImageUri = pendingAnalysis.remoteImageUrl || pendingAnalysis.imageUri;

            // Ensure image is uploaded if it hasn't been already (and isn't just a local path)
            // If it starts with http, it is already remote.
            if (user && !finalImageUri.startsWith('http')) {
                try {
                    finalImageUri = await uploadFoodImage(user.id, pendingAnalysis.imageUri);
                } catch (uploadError) {
                    console.error('Failed to upload image during correction:', uploadError);
                }
            }

            let personalizedResult: { personalizedScore: number; scoreRationale: string; scoreBreakdown?: any } | undefined;

            if (user && newResult.isFood) {
                // Fetch settings from Supabase
                const settings = await fetchDietSettingsFromSupabase(user.id);
                const dietDetails = getDietDetails(settings);
                const dietModelName = settings.activeScoringModelId || 'balanced';

                personalizedResult = await getPersonalizedScoring(newResult, {
                    profile: settings.healthProfile || {},
                    dietModelName: dietModelName,
                    wellnessNotes: (settings.healthProfile?.wellnessNotes || '') + '\n' + dietDetails,
                });
            }

            if (user) {
                await database.write(async () => {
                    const foodEntries = database.get<FoodEntry>('food_entries');

                    // If we have an existing entry, update it
                    if (pendingAnalysis.savedEntryId) {
                        const entry = await foodEntries.find(pendingAnalysis.savedEntryId);
                        await entry.update(record => {
                            // ... existing update logic ...
                            record.foodName = newResult.foodName;
                            record.calories = newResult.estimatedCalories;
                            record.protein = newResult.protein;
                            record.carbs = newResult.carbs;
                            record.fat = newResult.fat;
                            record.fiber = newResult.fiber;
                            record.sugar = newResult.sugar;
                            record.sodium = newResult.sodium;
                            record.ingredients = newResult.ingredients;
                            record.isFood = newResult.isFood;
                            record.imageUrl = finalImageUri;
                            if (personalizedResult) {
                                record.scoreBreakdown = personalizedResult.scoreBreakdown || null;
                                record.personalizedScore = personalizedResult.scoreBreakdown?.finalScore ?? personalizedResult.personalizedScore;
                                record.scoreRationale = personalizedResult.scoreRationale;
                            }
                        });
                    }
                    // If no entry exists (e.g. was previously non-food) AND it is now food, create it
                    else if (!pendingAnalysis.savedEntryId && newResult.isFood) {
                        const mealType = getMealTypeByTime();
                        const newId = uuidv4();
                        const newEntry = await foodEntries.create(record => {
                            record._raw.id = newId; // Force UUID for Supabase compatibility
                            record.userId = user.id;
                            record.familyId = userProfile?.familyId || undefined;
                            record.foodName = newResult.foodName;
                            record.calories = newResult.estimatedCalories;
                            record.protein = newResult.protein;
                            record.carbs = newResult.carbs;
                            record.fat = newResult.fat;
                            record.fiber = newResult.fiber;
                            record.sugar = newResult.sugar || 0;
                            record.sodium = newResult.sodium || 0;
                            record.ingredients = newResult.ingredients || [];
                            record.mealType = mealType;
                            record.source = 'ai';
                            record.imageUrl = finalImageUri;
                            record.loggedAt = new Date();
                            record.isFood = true;
                            record.scoreBreakdown = newResult.scoreBreakdown || null;
                            if (personalizedResult) {
                                record.personalizedScore = personalizedResult.scoreBreakdown?.finalScore ?? personalizedResult.personalizedScore;
                                record.scoreRationale = personalizedResult.scoreRationale;
                                record.scoreBreakdown = personalizedResult.scoreBreakdown;
                            }
                        });
                        finalSavedEntryId = newEntry.id;
                    }
                });
                // Recalculate daily score
                await recalculateDailyScore(user.id);
            }

            setPendingAnalysis((prev) =>
                prev
                    ? {
                        ...prev,
                        result: newResult,
                        correcting: false,
                        savedEntryId: finalSavedEntryId,
                        errorMessage: newResult.errorMessage || null,
                        personalizedScore: personalizedResult?.personalizedScore,
                        scoreRationale: personalizedResult?.scoreRationale,
                        scoreBreakdown: personalizedResult?.scoreBreakdown,
                        remoteImageUrl: finalImageUri.startsWith('http') ? finalImageUri : undefined,
                    }
                    : null,
            );

            return newResult;
        } catch (error: any) {
            setPendingAnalysis((prev) =>
                prev
                    ? {
                        ...prev,
                        correcting: false,
                        errorMessage: error.message || 'Correction failed',
                    }
                    : null,
            );
            throw error;
        }
    };

    const startAnalysis = async (imageUri: string) => {
        const id = Date.now().toString();

        // 1. Check Network Connectivity
        const state = await NetInfo.fetch();
        if (!state.isConnected) {
            setPendingAnalysis({
                id,
                imageUri,
                status: 'error',
                result: null,
                errorMessage: 'No internet connection. Please try again when online.',
                startedAt: Date.now(),
            });
            return;
        }

        // 2. Set initial local state
        setPendingAnalysis({
            id,
            imageUri,
            status: 'analyzing', // UI state
            result: null,
            errorMessage: null,
            startedAt: Date.now(),
        });

        const mealType = getMealTypeByTime();

        try {
            if (!user) {throw new Error('User not authenticated');}

            // 3. Upload Image (if local)
            // If it starts with http, it is already remote.
            let finalImageUri = imageUri;
            if (!finalImageUri.startsWith('http')) {
                try {
                    finalImageUri = await uploadFoodImage(user.id, imageUri);
                } catch (uploadError) {
                    console.error('Failed to upload image:', uploadError);
                    // If upload fails, we might still want to try analyzing if possible, or fail?
                    // Usually analysis needs a public URL or base64. analyzeFoodImage expects URI/URL.
                    // If upload fails, we likely can't proceed with edge analysis if it expects a URL.
                    // Assuming analyzeFoodImage handles local file by uploading itself or erroring.
                    // But here we explicitly upload to get a persistent URL for the record.
                    throw new Error('Failed to upload image. Please check your connection.');
                }
            }

            // 4. Fetch Diet Settings (Supabase) - DO THIS BEFORE ANALYSIS
            const settings = await fetchDietSettingsFromSupabase(user.id);
            const dietDetails = getDietDetails(settings);
            const dietModelName = settings.activeScoringModelId || 'balanced';

            // 5. Analyze Image (Pass Diet Context)
            const userLocation = await getUserCountry();
            const analysisResult = await analyzeFoodImage(
                finalImageUri,
                userLocation || undefined,
                'image/jpeg',
                dietModelName,
                dietDetails
            );

            // 6. Personalize Scoring
            let personalizedResult: { personalizedScore: number; scoreRationale: string; scoreBreakdown?: any } | undefined;

            if (analysisResult.isFood) {
                // Settings are already fetched above
                personalizedResult = await getPersonalizedScoring(analysisResult, {
                    profile: settings.healthProfile || {},
                    dietModelName: dietModelName,
                    wellnessNotes: (settings.healthProfile?.wellnessNotes || '') + '\n' + dietDetails,
                });
            }

            // 6. Save Result (WatermelonDB + Supabase)
            let savedEntryId: string | undefined;

            await database.write(async () => {
                const foodEntries = database.get<FoodEntry>('food_entries');
                const newId = uuidv4();
                const newEntry = await foodEntries.create(record => {
                    record._raw.id = newId; // Force UUID for Supabase compatibility
                    record.userId = user.id;
                    record.familyId = userProfile?.familyId || undefined;
                    record.foodName = analysisResult.foodName;
                    record.calories = analysisResult.estimatedCalories;
                    record.protein = analysisResult.protein;
                    record.carbs = analysisResult.carbs;
                    record.fat = analysisResult.fat;
                    record.fiber = analysisResult.fiber;
                    record.sugar = analysisResult.sugar || 0;
                    record.sodium = analysisResult.sodium || 0;
                    record.ingredients = analysisResult.ingredients || [];
                    record.mealType = mealType;
                    record.source = 'ai';
                    record.imageUrl = finalImageUri;
                    record.localImagePath = imageUri; // Keep original local path just in case
                    record.loggedAt = new Date();
                    record.isFood = analysisResult.isFood;
                    record.processingStatus = 'completed'; // Mark as completed immediately
                    record.scoreBreakdown = analysisResult.scoreBreakdown || null;

                    if (personalizedResult) {
                        record.personalizedScore = personalizedResult.scoreBreakdown?.finalScore ?? personalizedResult.personalizedScore;
                        record.scoreRationale = personalizedResult.scoreRationale;
                        record.scoreBreakdown = personalizedResult.scoreBreakdown;
                    }
                });
                savedEntryId = newEntry.id;
            });

            // 7. Upsert directly to Supabase
            if (savedEntryId) {
                try {
                    const { error: upsertError } = await supabase.from('food_entries').upsert({
                        id: savedEntryId,
                        user_id: user.id,
                        family_id: userProfile?.familyId || null,
                        food_name: analysisResult.foodName,
                        calories: analysisResult.estimatedCalories,
                        protein: analysisResult.protein,
                        carbs: analysisResult.carbs,
                        fat: analysisResult.fat,
                        fiber: analysisResult.fiber,
                        sugar: analysisResult.sugar,
                        sodium: analysisResult.sodium,
                        ingredients: analysisResult.ingredients,
                        meal_type: mealType,
                        source: 'ai',
                        image_url: finalImageUri,
                        logged_at: new Date().toISOString(),
                        is_food: analysisResult.isFood,
                        processing_status: 'completed',
                        personalized_score: personalizedResult?.scoreBreakdown?.finalScore ?? personalizedResult?.personalizedScore ?? null,
                        score_rationale: personalizedResult?.scoreRationale ?? null,
                        score_breakdown: personalizedResult?.scoreBreakdown ?? null,
                    });
                    if (upsertError) {
                        console.warn('[AnalysisContext] Supabase upsert failed:', upsertError);
                    }
                } catch (upsertErr) {
                    console.warn('[AnalysisContext] Supabase upsert error:', upsertErr);
                }
            }

            // 8. Recalculate Score
            await recalculateDailyScore(user.id);

            // 9. Update Local State
            setPendingAnalysis(prev => prev ? {
                ...prev,
                status: 'complete',
                result: analysisResult,
                savedEntryId: savedEntryId,
                personalizedScore: personalizedResult?.personalizedScore,
                scoreRationale: personalizedResult?.scoreRationale,
                scoreBreakdown: personalizedResult?.scoreBreakdown,
                remoteImageUrl: finalImageUri,
            } : null);

            return {
                result: analysisResult,
                savedEntryId,
                personalizedResult,
                remoteImageUrl: finalImageUri,
            };

        } catch (error: any) {
            setPendingAnalysis(prev => {
                if (prev && prev.id === id) {
                    return {
                        ...prev,
                        status: 'error',
                        errorMessage: error.message || 'Failed to analyze image',
                    };
                }
                return prev;
            });
            console.error('[AnalysisContext] Analysis start error:', error);
        }
    };

    const clearAnalysis = () => {
        setPendingAnalysis(null);
    };

    const updatePendingResult = (newResult: AIFoodAnalysis) => {
        setPendingAnalysis(prev => prev ? { ...prev, result: newResult } : null);
    };



    return (
        <AnalysisContext.Provider value={{ pendingAnalysis, startAnalysis, retryAnalysis, clearAnalysis, correctAnalysisRequest, updatePendingResult }}>
            {children}
        </AnalysisContext.Provider>
    );
}

export function useAnalysis() {
    const context = useContext(AnalysisContext);
    if (context === undefined) {
        throw new Error('useAnalysis must be used within an AnalysisProvider');
    }
    return context;
}
