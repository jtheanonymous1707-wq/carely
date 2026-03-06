import { supabase } from './supabase';
import { AIFoodAnalysis } from '../types';
import { logAiUsage } from './aiUsageService';

/**
 * AI Food Analysis Service - Client Side
 *
 * Invokes Supabase Edge Functions to perform AI analysis.
 * API Keys and Logic are stored securely on the backend.
 */

/**
 * Gets a valid access token, refreshing the session only if needed.
 * Avoids unnecessary token revocations that can cause 401 race conditions.
 */
async function getAccessToken(): Promise<string> {
    let { data: sessionData } = await supabase.auth.getSession();

    if (!sessionData?.session) {
        console.log('[Auth] No active session, attempting refresh...');
        const { data: refreshData, error: refreshError } = await supabase.auth.refreshSession();
        if (refreshError || !refreshData?.session) {
            console.error('[Auth] Session refresh failed:', refreshError);
            throw new Error('Authentication required. Please sign in again.');
        }
        sessionData = refreshData;
    }

    return sessionData.session!.access_token;
}

export async function analyzeFoodImage(
    input: string,
    userLocation?: string,
    mimeType: string = 'image/jpeg',
    dietModelName?: string,
    dietDetails?: string
): Promise<AIFoodAnalysis> {
    const startTime = Date.now();
    try {
        const accessToken = await getAccessToken();

        // Call the Edge Function with explicit auth header
        const { data, error } = await supabase.functions.invoke('analyze-food', {
            body: {
                imageUri: input,
                userLocation,
                mimeType,
                dietModelName,
                dietDetails,
            },
            headers: {
                Authorization: `Bearer ${accessToken}`,
            },
        });

        if (error) {
            console.error('[AI Analysis] Edge Function error:', error);
            throw new Error(error.message || 'Analysis failed');
        }

        const result = data as AIFoodAnalysis;

        // Log usage
        logAiUsage({
            feature: 'food_analysis_image',
            model: 'gemini-2.5-flash-lite',
            usageMetadata: result.usageMetadata,
            startTime,
            isError: false,
        });

        return result;

    } catch (error: any) {
        logAiUsage({
            feature: 'food_analysis_image',
            model: 'gemini-2.5-flash-lite',
            startTime,
            isError: true,
            errorMessage: error.message,
        });
        console.error('[AI Analysis] Error:', error);
        throw error;
    }
}

export async function correctAnalysis(
    originalResult: AIFoodAnalysis,
    userCorrection: string,
    dietModelName?: string,
    dietDetails?: string
): Promise<AIFoodAnalysis> {
    const startTime = Date.now();
    try {
        const accessToken = await getAccessToken();

        const { data, error } = await supabase.functions.invoke('correct-analysis', {
            body: {
                originalResult,
                userCorrection,
                dietModelName,
                dietDetails,
            },
            headers: {
                Authorization: `Bearer ${accessToken}`,
            },
        });

        if (error) {throw new Error(error.message);}

        const result = data as AIFoodAnalysis;

        logAiUsage({
            feature: 'food_correction',
            model: 'gemini-2.5-flash-lite',
            usageMetadata: result.usageMetadata,
            startTime,
        });

        return result;
    } catch (error: any) {
        logAiUsage({
            feature: 'food_correction',
            model: 'gemini-2.5-flash-lite',
            startTime,
            isError: true,
            errorMessage: error.message,
        });
        console.error('[AI Correction] Error:', error);
        throw error;
    }
}

export async function getPersonalizedScoring(
    analysis: AIFoodAnalysis,
    userContext: {
        profile: any;
        dietModelName: string;
        wellnessNotes: string;
    }
): Promise<{ personalizedScore: number; scoreRationale: string; scoreBreakdown: any }> {
    const startTime = Date.now();
    try {
        const accessToken = await getAccessToken();

        const { data, error } = await supabase.functions.invoke('personalized-scoring', {
            body: {
                analysis,
                userContext,
            },
            headers: {
                Authorization: `Bearer ${accessToken}`,
            },
        });

        if (error) {throw new Error(error.message);}

        // Log usage
        if (data.usageMetadata) {
            logAiUsage({
                feature: 'personalized_scoring',
                model: 'gemini-2.5-flash-lite',
                usageMetadata: data.usageMetadata,
                startTime,
            });
        }

        return data;
    } catch (error: any) {
        logAiUsage({
            feature: 'personalized_scoring',
            model: 'gemini-2.5-flash-lite',
            startTime,
            isError: true,
            errorMessage: error.message,
        });
        console.error('[Personalized Scoring] Error:', error);
        // Fallback if AI fails: return neutral data so app doesn't crash
        return {
            personalizedScore: analysis.foodQualityScore,
            scoreRationale: 'Could not generate personalized insights at this time.',
            scoreBreakdown: {
                baseScore: analysis.foodQualityScore,
                description: 'Base Quality Score',
                positive: [],
                negative: [],
                finalScore: analysis.foodQualityScore,
            },
        };
    }
}
