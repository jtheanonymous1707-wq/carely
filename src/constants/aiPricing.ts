export const GEMINI_PRICING = {
    // Assuming pricing similar to Gemini 1.5 Flash for '2.5-flash-lite'
    // Input: $0.075 / 1M tokens
    // Output: $0.30 / 1M tokens
    'gemini-2.5-flash': {
        inputCostPer1M: 0.1,
        outputCostPer1M: 0.4,
    },
    'gemini-2.5-flash-lite': {
        inputCostPer1M: 0.075,
        outputCostPer1M: 0.30,
    },
    'Qwen/Qwen2.5-VL-7B-Instruct': {
        inputCostPer1M: 0.35,
        outputCostPer1M: 0.35,
    },
    'Qwen/Qwen2.5-7B-Instruct': {
        inputCostPer1M: 0.35,
        outputCostPer1M: 0.35,
    },
    'Qwen/Qwen2.5-VL-72B-Instruct': {
        inputCostPer1M: 1.0, // Estimated placeholder
        outputCostPer1M: 1.0, // Estimated placeholder
    },
    // Default fallback (using Flash pricing)
    'default': {
        inputCostPer1M: 0.1,
        outputCostPer1M: 0.4,
    },
};

export const AI_PRICING = GEMINI_PRICING;
