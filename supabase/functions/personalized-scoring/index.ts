import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { corsHeaders } from '../_shared/cors.ts';
import { initGemini } from '../_shared/gemini.ts';

const SCORING_PROMPT_TEMPLATE = `You are a Personal Nutrition Coach.

User Profile:
- Age: {{AGE}}
- Gender: {{GENDER}}
- BMI: {{BMI}}
- Wellness Goals: "{{WELLNESS_GOALS}}"
- Active Diet Model: {{DIET_MODEL}} ({{DIET_DESCRIPTION}})

Food Analysis:
{{FOOD_ANALYSIS}}

Scoring Task
Step 1: Base Score (Always 100)
All foods start with a base score of 100.

Step 2: Processing & Core Deductions (0 to -70)
Evaluate general food quality and apply deductions:

Ultra-processed foods: -70

Moderately processed foods: -45

Whole, minimally processed foods: 0

High Sugar (>15g added) or High Sodium (>800mg): -15

Step 2: Diet Model Adjustments (±20 max)
Apply modifiers based on macronutrient alignment with {{DIET_MODEL}}:

Keto: High carbs (>20g) = -20, High fat (>30g) = +15

Low-carb: Carbs >50g = -15

High-protein: Protein >30g = +15

Balanced: Well-distributed macros = +10

Mediterranean: Whole grains + healthy fats = +15

Plant-based: Animal products = -20, Whole plants = +15

High-fiber: Fiber >8g = +15

Athlete: High protein (>30g) + complex carbs = +15

Step 3: Wellness Goal Adjustments (±10 max)
Apply modifiers for {{WELLNESS_GOALS}}:

Weight loss: High calorie (>500 kcal) + low satiety = -10

Muscle gain: High protein (>30g) = +10

Energy/Performance: Complex carbs (>40g) = +10

Blood sugar control: High fiber (>5g) + low GI = +10

Final Score Range: 0-100 (Cap at boundaries)

Score Rationale Requirements

Write 1-2 sentences (max 40 words) that:

State the primary nutritional factor affecting the score

Explain the mechanism relevant to their diet/goal

Use "because" or "which" to link cause and effect

Format: [Factor] + [Mechanism] + [Impact on user's goal]

Compliance
Educational and coaching tone

NO medical advice, prescriptions, or mentions of medical conditions. Do NOT mention hypertension, diabetes, heart disease, or any illnesses.

Frame all rationales strictly around general nutrition and fitness goals, never medical management.

Return JSON:
{
  "personalizedScore": number,
  "scoreRationale": string,
  "scoreBreakdown": {
    "baseScore": 100,
    "description": "Starting Score",
    "positive": [{"reason": string, "delta": number}],
    "negative": [{"reason": string, "delta": number}],
    "finalScore": number
  }
}`;

const DIET_MODEL_DESCRIPTIONS: Record<string, string> = {
    'balanced': 'Balanced macro intake with whole foods.',
    'high-protein': 'Prioritize protein (high-satiety).',
    'low-carb': 'Minimize carbohydrates.',
    'keto': 'Strictly low carb, high fat.',
    'mediterranean': 'Whole grains, healthy fats, moderate protein, low processed food.',
    'intermittent-fasting': 'Nutrient density to maximize satiety during eating windows.',
    'plant-based': 'Plant-derived foods only (or predominantly), avoid animal products.',
    'high-fiber': 'Maximize fiber intake for gut health.',
    'athlete': 'High energy/protein needs for performance and recovery.',
    'custom': 'Custom user-defined goals.',
};

serve(async (req) => {
    // Handle CORS
    if (req.method === 'OPTIONS') {
        return new Response('ok', { headers: corsHeaders });
    }

    try {
        const { analysis, userContext } = await req.json();

        if (!analysis || !userContext) {
            throw new Error('Missing analysis or userContext');
        }

        // Initialize Gemini
        const genAI = initGemini();
        const model = genAI.getGenerativeModel({
            model: 'gemini-2.5-flash-lite',
            generationConfig: {
                responseMimeType: 'application/json',
                temperature: 0,
            },
        });

        const dietModelId = userContext.dietModelName || 'balanced';
        let dietDescription = DIET_MODEL_DESCRIPTIONS[dietModelId] || DIET_MODEL_DESCRIPTIONS.balanced;

        // If custom, the details are in wellnessNotes, so we point the description there
        if (dietModelId === 'custom') {
            dietDescription = 'Custom plan. See Wellness Goals for specific constraints and targets.';
        }

        // Prepare Prompt
        const prompt = SCORING_PROMPT_TEMPLATE
            .replace('{{AGE}}', userContext.age || 'N/A')
            .replace('{{GENDER}}', userContext.gender || 'N/A')
            .replace('{{BMI}}', userContext.bmi || 'N/A')
            .replaceAll('{{WELLNESS_GOALS}}', userContext.wellnessNotes || 'None')
            .replaceAll('{{DIET_MODEL}}', dietModelId)
            .replace('{{DIET_DESCRIPTION}}', dietDescription)
            .replace('{{FOOD_ANALYSIS}}', JSON.stringify({
                foodName: analysis.foodName,
                calories: analysis.estimatedCalories,
                macros: { p: analysis.protein, c: analysis.carbs, f: analysis.fat },
                ingredients: analysis.ingredients,
            }, null, 2));

        // Generate Content
        const result = await model.generateContent(prompt);
        const responseText = result.response.text();

        console.log('Scoring Response:', responseText);

        // Parse JSON
        const cleanedText = responseText.replace(/```json/g, '').replace(/```/g, '').trim();
        let scoringResult = JSON.parse(cleanedText);

        // --- ENFORCE ARITHMETIC CONSISTENCY ---
        // The LLM is sometimes bad at math. We trust its *reasoning* (the items) but not its *sum*.
        if (scoringResult.scoreBreakdown) {
            const { baseScore, positive, negative } = scoringResult.scoreBreakdown;

            // 1. Calculate total positive impact
            const positiveSum = Array.isArray(positive)
                ? positive.reduce((sum: number, item: any) => sum + Math.abs(item.delta || 0), 0)
                : 0;

            // 2. Calculate total negative impact (ensure negatives are actually subtracted)
            const negativeSum = Array.isArray(negative)
                ? negative.reduce((sum: number, item: any) => sum + Math.abs(item.delta || 0), 0)
                : 0;

            // 3. Recalculate Final Score
            // formula: base + positives - negatives
            let calculatedScore = 100 + positiveSum - negativeSum;

            // 4. Clamp between 0 and 100
            calculatedScore = Math.max(0, Math.min(100, calculatedScore));

            // 5. Override the LLM's finalScore with our calculated one
            scoringResult.scoreBreakdown.finalScore = calculatedScore;
            scoringResult.personalizedScore = calculatedScore;

            // Ensure deltas in the breakdown are correctly signed for API consistency if needed
            if (Array.isArray(scoringResult.scoreBreakdown.negative)) {
                scoringResult.scoreBreakdown.negative = scoringResult.scoreBreakdown.negative.map((item: any) => ({
                    ...item,
                    delta: -Math.abs(item.delta), // Ensure it's negative
                }));
            }
            if (Array.isArray(scoringResult.scoreBreakdown.positive)) {
                scoringResult.scoreBreakdown.positive = scoringResult.scoreBreakdown.positive.map((item: any) => ({
                    ...item,
                    delta: Math.abs(item.delta), // Ensure it's positive
                }));
            }
        }

        // Add usage metadata if available
        if (result.response.usageMetadata) {
            scoringResult.usageMetadata = result.response.usageMetadata;
        }

        return new Response(JSON.stringify(scoringResult), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });

    } catch (error) {
        console.error('Error in personalized-scoring:', error);
        return new Response(JSON.stringify({ error: (error as any).message }), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
    }
});
