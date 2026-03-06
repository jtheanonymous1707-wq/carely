import { GoogleGenerativeAI } from 'npm:@google/generative-ai';

export const initGemini = () => {
    const apiKey = Deno.env.get('GEMINI_API_KEY');
    if (!apiKey) {
        throw new Error('GEMINI_API_KEY is not set');
    }
    return new GoogleGenerativeAI(apiKey);
};
