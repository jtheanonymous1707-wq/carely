import { ActivityLevel, Gender } from '../types';

export interface MacroTargets {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
}

export const calculateBMR = (
    weightKg: number,
    heightCm: number,
    age: number,
    gender: Gender
): number => {
    // Mifflin-St Jeor Equation
    let bmr = (10 * weightKg) + (6.25 * heightCm) - (5 * age);
    if (gender === 'male') {
        bmr += 5;
    } else {
        bmr -= 161;
    }
    return Math.round(bmr);
};

export const calculateTDEE = (
    bmr: number,
    activityLevel: ActivityLevel
): number => {
    const multipliers: Record<ActivityLevel, number> = {
        sedentary: 1.2,
        light: 1.375,
        moderate: 1.55,
        active: 1.725,
        very_active: 1.9,
    };
    return Math.round(bmr * (multipliers[activityLevel] || 1.2));
};

export const calculateMacroTargets = (
    weightKg: number,
    tdee: number
): MacroTargets => {
    // Balanced Approach
    // Protein: 1.6g per kg of bodyweight (good baseline for active/general health)
    const proteinG = Math.round(weightKg * 1.6);
    const proteinCals = proteinG * 4;

    // Fat: 30% of TDEE
    const fatCals = tdee * 0.3;
    const fatG = Math.round(fatCals / 9);

    // Carbs: Remainder
    const remainingCals = Math.max(0, tdee - proteinCals - fatCals);
    const carbG = Math.round(remainingCals / 4);

    return {
        calories: tdee,
        protein: proteinG,
        fat: fatG,
        carbs: carbG,
    };
};
