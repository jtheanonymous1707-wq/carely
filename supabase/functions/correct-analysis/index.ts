import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { initGemini } from '../_shared/gemini.ts';
import { corsHeaders } from '../_shared/cors.ts';

const CORRECTION_PROMPT = `You are an Intelligent Nutrition Assistant.
A user has corrected a previous food analysis.
Your task is to RE-EVALUATE the nutrition based on their input.

Original Analysis:
{{ORIGINAL_JSON}}

User Correction:
"{{USER_CORRECTION}}"

Instructions:
1. TRUST THE USER: Their correction regarding identity/quantity is the ground truth.
2. DEDUCE IMPLICATIONS: If they say "fried" instead of "grilled", increase fat/calories (approx +30-50%). If they say "half portion", cut all values by 50%.
3. RECALCULATE: detailed macros (Protein/Carbs/Fat/Fiber/Sugar/Sodium) based on the new truth.
4. COMPLIANCE: Suggestions must be educational (e.g., "Adding cheese increases calcium but also saturated fat") not medical.
5. Return the FULL updated JSON in the same format.

Return ONLY raw JSON.`;

serve(async (req) => {
    // Handle CORS
    if (req.method === 'OPTIONS') {
        return new Response('ok', { headers: corsHeaders });
    }

    try {
        const { originalResult, userCorrection, dietModelName, dietDetails } = await req.json();

        if (!originalResult || !userCorrection) {
            throw new Error('Missing originalResult or userCorrection');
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

        let prompt = CORRECTION_PROMPT
            .replace('{{ORIGINAL_JSON}}', JSON.stringify(originalResult, null, 2))
            .replace('{{USER_CORRECTION}}', userCorrection);

        if (dietDetails) {
            prompt += `\n\nUser Diet Context (Use this to interpret vague corrections, e.g. "make it consistent with my diet"): \n${dietDetails}`;
        }

        // Generate Content
        const result = await model.generateContent(prompt);
        const responseText = result.response.text();

        console.log('Correction Response:', responseText);

        // Parse JSON
        const cleanedText = responseText.replace(/```json/g, '').replace(/```/g, '').trim();
        const updatedAnalysis = JSON.parse(cleanedText);

        // Add usage metadata if available
        if (result.response.usageMetadata) {
            updatedAnalysis.usageMetadata = result.response.usageMetadata;
        }

        return new Response(JSON.stringify(updatedAnalysis), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });

    } catch (error) {
        console.error('Error in correct-analysis:', error);
        return new Response(JSON.stringify({ error: error.message }), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
    }
});
