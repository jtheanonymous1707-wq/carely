/**
 * Scoring weights for different diet models.
 * Used by scoringService to calculate daily health scores.
 */

export interface ScoringWeights {
    calorieWeight: number;
    macroWeight: number;
    nutrientWeight: number;
    qualityWeight: number;
    consistencyWeight: number;
    // Sub-weights for nutrient score
    sugarSubWeight: number;
    sodiumSubWeight: number;
    fiberSubWeight: number;
}

/** Default balanced weights — all categories weighted equally */
export const SCORING_WEIGHTS: ScoringWeights = {
    calorieWeight: 0.25,
    macroWeight: 0.25,
    nutrientWeight: 0.20,
    qualityWeight: 0.20,
    consistencyWeight: 0.10,
    sugarSubWeight: 0.34,
    sodiumSubWeight: 0.33,
    fiberSubWeight: 0.33,
};

const WEIGHTS_BY_MODEL: Record<string, ScoringWeights> = {
    balanced: SCORING_WEIGHTS,
    'high-protein': {
        calorieWeight: 0.20,
        macroWeight: 0.35,
        nutrientWeight: 0.15,
        qualityWeight: 0.20,
        consistencyWeight: 0.10,
        sugarSubWeight: 0.30,
        sodiumSubWeight: 0.30,
        fiberSubWeight: 0.40,
    },
    'low-carb': {
        calorieWeight: 0.20,
        macroWeight: 0.30,
        nutrientWeight: 0.20,
        qualityWeight: 0.20,
        consistencyWeight: 0.10,
        sugarSubWeight: 0.45,
        sodiumSubWeight: 0.25,
        fiberSubWeight: 0.30,
    },
    keto: {
        calorieWeight: 0.15,
        macroWeight: 0.40,
        nutrientWeight: 0.15,
        qualityWeight: 0.20,
        consistencyWeight: 0.10,
        sugarSubWeight: 0.50,
        sodiumSubWeight: 0.20,
        fiberSubWeight: 0.30,
    },
    mediterranean: {
        calorieWeight: 0.20,
        macroWeight: 0.20,
        nutrientWeight: 0.25,
        qualityWeight: 0.25,
        consistencyWeight: 0.10,
        sugarSubWeight: 0.30,
        sodiumSubWeight: 0.30,
        fiberSubWeight: 0.40,
    },
    'intermittent-fasting': {
        calorieWeight: 0.30,
        macroWeight: 0.15,
        nutrientWeight: 0.20,
        qualityWeight: 0.25,
        consistencyWeight: 0.10,
        sugarSubWeight: 0.35,
        sodiumSubWeight: 0.30,
        fiberSubWeight: 0.35,
    },
    'plant-based': {
        calorieWeight: 0.20,
        macroWeight: 0.20,
        nutrientWeight: 0.25,
        qualityWeight: 0.25,
        consistencyWeight: 0.10,
        sugarSubWeight: 0.25,
        sodiumSubWeight: 0.30,
        fiberSubWeight: 0.45,
    },
    'high-fiber': {
        calorieWeight: 0.15,
        macroWeight: 0.15,
        nutrientWeight: 0.35,
        qualityWeight: 0.25,
        consistencyWeight: 0.10,
        sugarSubWeight: 0.20,
        sodiumSubWeight: 0.25,
        fiberSubWeight: 0.55,
    },
    athlete: {
        calorieWeight: 0.25,
        macroWeight: 0.35,
        nutrientWeight: 0.15,
        qualityWeight: 0.15,
        consistencyWeight: 0.10,
        sugarSubWeight: 0.30,
        sodiumSubWeight: 0.30,
        fiberSubWeight: 0.40,
    },
};

/**
 * Returns the scoring weights for a given model ID.
 * Falls back to balanced weights if the model is not found.
 */
export function getScoringWeights(modelId: string): ScoringWeights {
    return WEIGHTS_BY_MODEL[modelId] || SCORING_WEIGHTS;
}
