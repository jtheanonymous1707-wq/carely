import { supabase } from './supabase';
import { AI_PRICING } from '../constants/aiPricing';

const LOGS_TABLE = 'ai_usage_logs';

export interface UsageMetadata {
    promptTokenCount: number;
    candidatesTokenCount?: number;
    totalTokenCount: number;
}

export interface LogParams {
    feature: string;
    model: string;
    usageMetadata?: UsageMetadata;
    startTime: number;
    isError?: boolean;
    errorMessage?: string;
}

/**
 * logs AI usage to Supabase for tracking costs and performance.
 */
export const logAiUsage = async (params: LogParams) => {
    try {
        const { feature, model, usageMetadata, startTime, isError, errorMessage } = params;
        const endTime = Date.now();

        const { data: { session } } = await supabase.auth.getSession();
        const userId = session?.user?.id || 'anonymous';

        const latencyMs = endTime - startTime;

        const promptTokens = usageMetadata?.promptTokenCount || 0;
        const outputTokens = usageMetadata?.candidatesTokenCount || 0;
        const totalTokens = usageMetadata?.totalTokenCount || (promptTokens + outputTokens);

        // Calculate Cost
        const pricing = AI_PRICING[model as keyof typeof AI_PRICING] || AI_PRICING.default;

        const inputCost = (promptTokens / 1_000_000) * pricing.inputCostPer1M;
        const outputCost = (outputTokens / 1_000_000) * pricing.outputCostPer1M;
        const totalCostUSD = inputCost + outputCost;

        await supabase.from(LOGS_TABLE).insert({
            user_id: userId,
            feature,
            model,
            timestamp: new Date().toISOString(),
            prompt_tokens: promptTokens,
            output_tokens: outputTokens,
            total_tokens: totalTokens,
            cost_usd: Number(totalCostUSD.toFixed(9)),
            latency_ms: latencyMs,
            success: !isError,
            error_message: errorMessage || null,
        });

        console.log(`[AI Usage] Logged: ${feature} (${model}) | Cost: $${totalCostUSD.toFixed(6)} | Latency: ${latencyMs}ms`);

    } catch (error) {
        console.error('[AiUsageService] Failed to log usage:', error);
    }
};
