import { encode } from 'https://deno.land/std@0.168.0/encoding/base64.ts';
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { corsHeaders } from '../_shared/cors.ts';
import { initGemini } from '../_shared/gemini.ts';

const ANALYSIS_PROMPT = `Act as an Expert Food Scientist & Culinary Analyst.
### 1. VISUAL TAXONOMY & CULINARY ANALYSIS
- IDENTIFY: Precise dish names (e.g., "Sourdough Toast with Smashed Avocado" vs "Bread with Avocado").
- DETECT: Specific ingredients, cooking methods (e.g., "sautéed", "deep-fried", "blanched"), and quality markers (freshness, blistering, caramelization).
- CONTEXT: If cultural markers are present, use authentic terminology.

### 2. NUTRITIONAL DECONSTRUCTION
- QUANTIFY: Estimate portion sizes using visual cues (plate size, cutlery).
- COMPOSITION: Break down macronutrients based on ingredients + preparation method (e.g., oil absorption in fried foods).
- HIDDEN CALORIES: Account for cooking fats, sauces, and dressings (approx. 9kcal/g for fats).

### 3. COMPLIANCE & SAFETY
- SAFETY: If the image is NOT food or contains unsafe non-food items, set "isFood" to false.
- DISCLAIMER: Provide nutritional data and culinary science ONLY. Do NOT provide medical advice, diagnoses, or treatment suggestions. Do NOT mention specific medical conditions (like hypertension or diabetes).

### OUTPUT REQUIREMENTS
Return ONLY raw JSON with this structure:
{
  "isFood": boolean,
  "errorMessage": string | null,
  "foodName": string, // Specific and descriptive
  "estimatedCalories": number,
  "protein": number,
  "carbs": number,
  "fat": number,
  "fiber": number,
  "sugar": number,
  "sodium": number,
  "foodQualityScore": number, // 0-100 based on nutrient density and processing level
  "foodQualityTags": string[], // e.g., "High Protein", "Processed", "Rich in Fiber"
  "ingredients": [{"name": string, "cal": number, "amount": string}],
  "confidence": number,
  "suggestions": string[] // Culinary notes or nutritional highlights (e.g., "Rich in healthy monounsaturated fats from the avocado.")
}`;

serve(async (req) => {
    // Handle CORS
    if (req.method === 'OPTIONS') {
        return new Response('ok', { headers: corsHeaders });
    }

    try {
        const { imageUri, userLocation, mimeType = 'image/jpeg', dietModelName, dietDetails } = await req.json();

        if (!imageUri) {
            throw new Error('No imageUri provided');
        }

        // Initialize Gemini
        const genAI = initGemini();
        // NOTE: Verifying model name. Assuming gemini-2.5-flash is valid per user request.
        // If 500 persists, check model availability.
        const model = genAI.getGenerativeModel({
            model: 'gemini-2.5-flash-lite',
            generationConfig: {
                responseMimeType: 'application/json',
                temperature: 0,
            },
        });

        // Fetch image data
        console.log(`Fetching image from: ${imageUri}`);
        const imageResponse = await fetch(imageUri);
        if (!imageResponse.ok) {
            throw new Error(`Failed to fetch image from URL: ${imageResponse.statusText}`);
        }
        const arrayBuffer = await imageResponse.arrayBuffer();

        // Prepare image for Gemini using efficient encoding
        const base64String = encode(new Uint8Array(arrayBuffer));

        const imagePart = {
            inlineData: {
                data: base64String,
                mimeType: mimeType,
            },
        };

        // Construct prompt with user location context if available
        let prompt = ANALYSIS_PROMPT;
        if (userLocation) {
            prompt += `\n\nContext: User is in ${userLocation}. Consider local cuisine standards.`;
        }

        if (dietDetails) {
            prompt += `\n\nUser Diet Context (Use this to refine identification, e.g. "cauliflower rice" vs "rice"): \n${dietDetails}`;
            if (dietModelName) { prompt += `\nActive Diet Goal: ${dietModelName}`; }
        }

        // Generate Content
        console.log('Sending request to Gemini...');
        const result = await model.generateContent([prompt, imagePart]);
        const responseText = result.response.text();

        console.log('Gemini Response:', responseText);

        // Parse JSON
        const cleanedText = responseText.replace(/```json/g, '').replace(/```/g, '').trim();
        const analysis = JSON.parse(cleanedText);

        // Add usage metadata if available
        if (result.response.usageMetadata) {
            analysis.usageMetadata = result.response.usageMetadata;
        }

        return new Response(JSON.stringify(analysis), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });

    } catch (error: any) {
        console.error('Error in analyze-food:', error);
        return new Response(JSON.stringify({ error: error.message }), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
    }
});
