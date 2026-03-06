# Gemini API Usage & Cost Tracking Plan

## 1. Overview
This plan outlines the implementation of a robust tracking system for Gemini API usage within the application. The goal is to log every API request, capture token usage (input/output), identify the features triggering the requests, and calculate cost estimates based on the active model.

## 2. Architecture

### 2.1 Database Schema (Firestore)
We will create a new collection `ai_usage_logs` to store individual request logs.

**Collection:** `ai_usage_logs`
**Document Structure:**
```typescript
interface AiUsageLog {
  id: string;               // Auto-generated
  timestamp: Timestamp;     // Server timestamp
  userId: string;           // User making the request
  feature: string;          // e.g., 'food_analysis', 'food_correction', 'knowledge_extract'
  model: string;            // e.g., 'gemini-2.5-flash-lite'
  
  // Token Counts
  promptTokens: number;     // Input tokens (text + images)
  outputTokens: number;     // Generated response tokens
  totalTokens: number;
  
  // Cost (USD)
  cost: number;             // Calculated cost for this call
  
  // Metadata (Optional)
  success: boolean;         // If the call succeeded
  latencyMs?: number;       // Time taken for the call
  errorMessage?: string;    // If failed
}
```

### 2.2 Pricing Configuration
Centralized configuration for model pricing to allow easy updates.

*Note: Pricing is based on Gemini 1.5 Flash rates (assumed for 2.5 Flash Lite).*
- **Input (Text/Image)**: $0.075 per 1,000,000 tokens
- **Output**: $0.30 per 1,000,000 tokens

## 3. Implementation Steps

### Step 1: Create `AiUsageService`
A dedicated service to handle usage calculations and Firestore logging.

**File:** `src/services/aiUsageService.ts`

**Responsibilities:**
- `calculateCost(model, inputTokens, outputTokens)`: Returns cost in USD.
- `logUsage(params)`: Writes to Firestore.

### Step 2: Integrate into AI Services
Modify existing AI loops to capture `usageMetadata` from the Gemini response and send it to `AiUsageService`.

**Target Files:**
1.  `src/services/aiAnalysisService.ts`
    - `analyzeFoodImage`: Feature = `'food_analysis'`
    - `correctAnalysis`: Feature = `'food_correction'`
    - `getPersonalizedScoring`: Feature = `'personalized_scoring'`
2.  `src/services/knowledgeService.ts`
    - `extractMetadata`: Feature = `'knowledge_extract'`

### Step 3: Usage Reporting (Admin View)
Create a simple utility or UI to aggregate these logs.
- **Aggregation**: Group by `feature` and `model`.
- **Metrics**: Total Request Count, Total Cost, Average Latency.

## 4. Detailed Implementation Guide

### 4.1 Pricing Constants (`src/constants/aiPricing.ts`)
```typescript
export const GEMINI_PRICING = {
  'gemini-2.5-flash-lite': {
    inputCostPer1M: 0.075,
    outputCostPer1M: 0.30,
  },
  // Fallback for unknown models
  'default': {
    inputCostPer1M: 0.10,
    outputCostPer1M: 0.40,
  }
};
```

### 4.2 AI Usage Service (`src/services/aiUsageService.ts`)
```typescript
import { addDoc, collection, Timestamp } from '@react-native-firebase/firestore';
import { db } from './firebase';
import { GEMINI_PRICING } from '../constants/aiPricing';
import { getAuth } from '@react-native-firebase/auth';

const LOGS_COLLECTION = 'ai_usage_logs';

interface LogParams {
  feature: string;
  model: string;
  usageMetadata?: {
    promptTokenCount?: number;
    candidatesTokenCount?: number;
    totalTokenCount?: number;
  };
  startTime: number;
  isError?: boolean;
  errorMessage?: string;
}

export const logAiUsage = async (params: LogParams) => {
  try {
    const { feature, model, usageMetadata, startTime, isError, errorMessage } = params;
    const endTime = Date.now();
    const userId = getAuth().currentUser?.uid || 'anonymous';

    const promptTokens = usageMetadata?.promptTokenCount || 0;
    const outputTokens = usageMetadata?.candidatesTokenCount || 0;
    const totalTokens = usageMetadata?.totalTokenCount || (promptTokens + outputTokens);

    // Calculate Cost
    const pricing = GEMINI_PRICING[model as keyof typeof GEMINI_PRICING] || GEMINI_PRICING['default'];
    const inputCost = (promptTokens / 1_000_000) * pricing.inputCostPer1M;
    const outputCost = (outputTokens / 1_000_000) * pricing.outputCostPer1M;
    const totalCost = inputCost + outputCost;

    await addDoc(collection(db, LOGS_COLLECTION), {
      userId,
      feature,
      model,
      timestamp: Timestamp.now(),
      promptTokens,
      outputTokens,
      totalTokens,
      costUSD: Number(totalCost.toFixed(8)), // Store with high precision
      latencyMs: endTime - startTime,
      success: !isError,
      errorMessage: errorMessage || null,
    });

  } catch (error) {
    // Fail silently to not impact user experience
    console.error('[AiUsageService] Failed to log usage:', error);
  }
};
```

### 4.3 Integration Examples

**In `src/services/aiAnalysisService.ts`**:

```typescript
// Import the logger
import { logAiUsage } from './aiUsageService';

export async function analyzeFoodImage(...) {
  const startTime = Date.now();
  const MODEL_NAME = 'gemini-2.5-flash-lite';
  
  try {
    // ... setup model ...
    const result = await model.generateContent(...);
    
    // Log Success
    logAiUsage({
      feature: 'food_analysis',
      model: MODEL_NAME,
      usageMetadata: result.response.usageMetadata, // Ensure your SDK version supports this
      startTime,
    });

    return parsed;
  } catch (error: any) {
    // Log Error
    logAiUsage({
      feature: 'food_analysis',
      model: MODEL_NAME,
      startTime,
      isError: true,
      errorMessage: error.message
    });
    throw error;
  }
}
```

## 5. Next Steps
1.  **Approval**: Confirm this plan meets your needs.
2.  **Execution**: I will create the files and modify the services as described.
3.  **Verification**: specific details on how we will verify the logging works.
