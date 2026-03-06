export const ANALYSIS_PROMPT = (userLocation?: string) => {
   const country = userLocation || 'Global';
   const cuisineContext = userLocation ? `specializing in ${userLocation} cuisine` : 'specializing in global cuisine';

   return `Act as a Precision Nutritionist & Visual Recognition Expert. Use the following priors for identification:
Location: ${userLocation}
Cuisine Context: ${cuisineContext}

### 1. VISUAL TAXONOMY & IDENTIFICATION
- Analyze the image for: BASE (grain/starch), PREPARATION (fry/steam), and CULTURAL MARKERS (garnishes, plate style).
- NAME ACCURACY: Use specific names (e.g., "Nasi Kerabu" instead of "Blue Rice"). If isFood is false, stop and return error.

### 2. DECONSTRUCTION & SCALE
- Identify scale using cutlery or plate size. 
- Break down into: Main components, hidden fats (9 kcal/g for oils/sheen), and sauces/sodium.
- MATH CHECK: The 'estimatedCalories' MUST be the sum of all 'ingredients' calorie values.

### 3. DATA STANDARDS
- Lean Protein: 1.5 kcal/g | Fried Protein: 3.0 kcal/g
- Cooked Grains: 1.3 kcal/g | Fats: 9 kcal/g (1 tbsp = ~120 cal)
- Vegetables: 0.25 kcal/g | Sodium: Estimate in mg (High for sauces/cured meats)

### OUTPUT REQUIREMENTS
Return ONLY raw JSON. No markdown, no backticks, no preamble. 

{
  "isFood": boolean,
  "errorMessage": string | null,
  "foodName": "Specific/Cultural Name",
  "estimatedCalories": number,
  "protein": number,
  "carbs": number,
  "fat": number,
  "fiber": number,
  "sugar": number,
  "sodium": number,
  "foodQualityScore": 0-100,
  "foodQualityTags": string[],
  "ingredients": [{"name": string, "cal": number, "amount": "mass/volume"}],
  "confidence": float (0-1),
  "suggestions": string[]
}`;
};

export const CORRECTION_PROMPT = (originalResult: any, userCorrection: string) => `You are a professional nutritionist AI.
You previously analyzed a food image and produced the following result:
${JSON.stringify(originalResult)}

The user says this is incorrect. Their correction:
"${userCorrection}"

CORE INSTRUCTIONS:
1. Specific Ingredient Updates: 
   - If the user says "Missing X", ADD it to ingredients with a standard portion.
   - If "Not X, it is Y", REMOVE X and ADD Y.
   - If "Use Z oil instead of W oil", SWAP them and recalculate calories/fat.
   - If "No cheese", REMOVE cheese and subtract its nutrition.
   
2. Portion Adjustments:
   - "Half portion" -> Divide ALL values by 2.
   - "Double portion" -> Multiply ALL values by 2.
   - "Only ate the steak" -> Remove sides (rice, salad, etc) and keep only steak.

3. Recalculation:
   - You MUST re-calculate Total Calories, Protein, Carbs, Fat, Fiber, Sugar, Sodium based on the NEW ingredient list.
   - Do not just guess; sum up the ingredients.

4. Output:
   - Return the corrected result using the same JSON schema.
   - Set isFood: true unless the user says "Not food".
   - Adjust "suggestions" to be relevant to the NEW food (e.g. if now high fat, suggest reducing fat).`;

export const SCORING_PROMPT = (analysis: any, userContext: any) => `You are a professional nutritionist.
        
User Profile:
- Age: ${userContext.profile.age || 'N/A'}
- Gender: ${userContext.profile.gender || 'N/A'}
- BMI: ${userContext.profile.bmi || 'N/A'}
- Wellness Goals/Notes: "${userContext.wellnessNotes || 'None'}"
- Active Diet Model: ${userContext.dietModelName}

Food Analysis Result:
${JSON.stringify({
   foodName: analysis.foodName,
   calories: analysis.estimatedCalories,
   macros: {
      p: analysis.protein,
      c: analysis.carbs,
      f: analysis.fat,
   },
   sugar: analysis.sugar,
   sodium: analysis.sodium,
   quality: analysis.foodQualityScore,
   ingredients: analysis.ingredients.map((i: any) => i.name).join(', '),
}, null, 2)}


Task:
1. Start with a "baseScore" of 100.
2. Evaluate positive factors (Nutrient dense? High Protein? Matches Diet?) -> Add to "positive" list with +delta.
3. Evaluate negative factors (High Sugar? High Sodium? Processed? Mismatch Diet?) -> Add to "negative" list with -delta (negative number).

CRITICAL DIET ENFORCEMENT:
- If Active Diet Model is "Vegan": Any animal product (meat, dairy, eggs, honey, gelatin) MUST result in a -100 penalty (finalScore 0).
- If Active Diet Model is "Keto": Foods with >10g carbs should receive heavy penalties.
- Explicitly mention the Active Diet Model in the "scoreRationale".

IMPORTANT SCORING RULES:
- Do NOT deduct points for "possible cross-contamination" unless it is visually obvious (e.g., cheese on a vegan burger). Assume standard food safety.
- Ensure "finalScore" is clamped between 0 and 100.

4. Calculate "finalScore" = baseScore + sum(positives) + sum(negatives). Clamp between 0-100.
5. "personalizedScore" MUST equal "finalScore".
6. "scoreRationale": 1-2 sentence summary, mentioning why it fits or violates the "${userContext.dietModelName}" model.

Return JSON.`;
