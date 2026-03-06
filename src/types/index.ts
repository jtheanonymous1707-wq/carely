// ─── Firestore Timestamp alias ───────────────────────────────────
// Supabase/Postgres returns ISO 8601 strings for timestamptz
export type Timestamp = string;

// ─── User ────────────────────────────────────────────────────────
export type UserRole = 'admin' | 'member' | 'child';

export interface User {
    id: string;
    email: string;
    displayName: string;
    avatarUrl: string;
    familyId: string | null;
    role: UserRole;
    inviteCode?: string;
    hasCompletedOnboarding?: boolean;
    createdAt: Timestamp;
}

// ─── Health Profile ──────────────────────────────────────────────
export type Gender = 'male' | 'female' | 'other' | 'prefer_not_to_say';
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';

export interface UserHealthProfile {
    age: number | null;
    gender: Gender | null;
    heightCm: number | null;
    weightKg: number | null;
    bmi: number | null;           // auto-calculated from height + weight
    activityLevel?: ActivityLevel; // stored for auto-calc
    wellnessNotes: string;        // free-text, e.g. "watching sodium intake"
}

// ─── Family ──────────────────────────────────────────────────────
export interface Family {
    id: string;
    name: string;
    inviteCode: string;
    createdBy: string;
    memberIds: string[];
    createdAt: Timestamp;
}

// ─── Food Entry ──────────────────────────────────────────────────
export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';
export type FoodSource = 'manual' | 'ai';

export interface FoodEntry {
    id: string;
    userId: string;
    loggedAt: string | Date; // Allow string (Supabase) or Date (Legacy)
    originalInput?: string;
    imageUrl?: string | null;
    foodName: string;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    familyId: string;
    fiber: number;
    sugar?: number;
    sodium?: number;
    ingredients?: { name: string; cal?: number }[];
    mealType: MealType;
    source: FoodSource;
    personalizedScore?: number;
    scoreBreakdown?: ScoreBreakdown;
    processingStatus?: 'pending' | 'analyzing' | 'completed' | 'failed';
    isFood?: boolean;
    errorMessage?: string;
}

// ─── Diet Plan ───────────────────────────────────────────────────
export interface DietPlan {
    id: string;
    userId: string;
    familyId: string;
    planName: string;
    templateId: string | null;
    dailyCalorieTarget: number;
    proteinTarget: number; // percentage
    carbTarget: number;
    fatTarget: number;
    restrictions: string[];
    isActive: boolean;
    createdAt: Timestamp;
}

export interface DietTemplate {
    id: string;
    name: string;
    description: string;
    dailyCalorieTarget: number;
    proteinTarget: number;
    carbTarget: number;
    fatTarget: number;
    restrictions: string[];
    icon: string;
}

// ─── Scoring ─────────────────────────────────────────────────────
export interface DailyScore {
    id: string;
    dayId: string; // YYYY-MM-DD
    userId: string;
    familyId: string;
    calorieScore: number; // 0-100
    macroScore: number;
    nutrientScore: number;       // Sugar + Sodium + Fiber combined score
    consistencyScore: number;
    qualityScore: number;        // AI-assessed Food Quality (0-100)
    totalScore: number;
    healthMultiplier: number;    // 0.8–1.2, derived from health profile context
    streak: number;
    date: Timestamp;
}


// ─── Achievements ────────────────────────────────────────────────
export interface Achievement {
    id: string;
    userId: string;
    badgeId: string;
    badgeName: string;
    unlockedAt: Timestamp;
}

export interface BadgeDefinition {
    id: string;
    name: string;
    description: string;
    icon: string;
    condition: string;
}

// ─── Scoring Models ──────────────────────────────────────────────
export interface ScoringModel {
    id: string;
    name: string;
    subtitle: string;
    icon: string;
    iconBgColor: string;
    isDefault?: boolean;
    scoringImpact: {
        label: string;
        impact: string;
        color: string;
        type: 'penalty' | 'bonus';
    }[];
    infoNote: string;
}

export interface DietSettings {
    userId: string;
    familyId: string;
    activeScoringModelId: string;
    strictMode: boolean;
    healthProfile: UserHealthProfile;
    dailyCalorieTarget?: number; // daily calorie target
    proteinTargetG?: number;     // daily protein target in grams
    carbTargetG?: number;        // daily carb target in grams
    fatTargetG?: number;         // daily fat target in grams
    sugarTargetG: number;        // daily target in grams (default: 25)
    sodiumTargetMg: number;      // daily target in mg (default: 2300)
    fiberTargetG: number;        // daily target in grams (default: 25)

    // Custom Diet Plan Fields
    healthGoals?: string[];        // e.g. ['lose_weight', 'build_muscle']
    dietaryRestrictions?: string[]; // e.g. ['gluton_free', 'vegan']
    strictnessLevel?: 'relaxed' | 'balanced' | 'strict';

    updatedAt: Timestamp;
}

// ─── AI Analysis ─────────────────────────────────────────────────
export interface AIFoodAnalysis {
    foodName: string;
    estimatedCalories: number;
    protein: number;
    carbs: number;
    fat: number;
    fiber: number;
    sugar: number;
    sodium: number; // in mg
    foodQualityScore: number;      // 0-100 (e.g., 100 = whole/unprocessed, 0 = ultra-processed junk)
    foodQualityTags: string[];     // ["Ultra-Processed", "High Sugar", "Nutrient Dense", "Whole Grain"]
    ingredients: { name: string; cal: number }[];
    confidence: number; // 0-1
    suggestions: string[];
    isFood: boolean;
    errorMessage?: string | null;
    scoreBreakdown?: ScoreBreakdown;
    personalizedScore?: number;
    scoreRationale?: string;
    usageMetadata?: {
        promptTokenCount: number;
        candidatesTokenCount: number;
        totalTokenCount: number;
    };
}

export interface ScoreBreakdown {
    baseScore: number; // e.g., 100
    description?: string; // e.g., "Max Score", "Starting Base"
    positive: { reason: string; delta: number }[];
    negative: { reason: string; delta: number }[];
    finalScore: number;
}

export interface PersonalizedScoring {
    personalizedScore: number;    // 0-100
    scoreRationale: string;       // AI explanation of scoring logic
    scoreBreakdown?: ScoreBreakdown;
    usageMetadata?: {
        promptTokenCount: number;
        candidatesTokenCount: number;
        totalTokenCount: number;
    };
}

// ─── Food Database ──────────────────────────────────────────────
export interface FoodDatabaseItem {
    id: string;
    name: string;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    fiber: number;
    sugar: number;
    sodium: number;
    category: string; // e.g., 'Fruits', 'Vegetables', 'Protein', 'Grains'
    imageUrl?: string;
    servingSize: string; // e.g., "1 medium (120g)"
}

export interface SavedFood {
    id: string; // Document ID in saved_foods subcollection
    foodId: string; // ID from food_database or food_entries
    name: string;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    savedAt: Timestamp;
    originalSource: 'database' | 'user_entry';
    imageUrl?: string | null;
    ingredients?: { name: string; cal?: number }[];
}

// ─── Knowledge ───────────────────────────────────────────────────
export type SummaryStyle = 'brief' | 'detailed' | 'key_points' | 'eli5';

export interface KnowledgePost {
    id: string;
    familyId: string;
    userId: string;
    userName: string;
    userAvatarUrl?: string;
    url: string;
    title: string;
    summary?: string;
    summaryStyle?: SummaryStyle;
    notes?: string;
    tags: string[];
    sourceType: 'article' | 'video' | 'social' | 'other';
    thumbnailUrl?: string;
    createdAt: Timestamp;
}

// ─── Community ───────────────────────────────────────────────────
export interface CommunityPost {
    id: string;
    familyId: string;
    userId: string;
    userName: string;
    userAvatarUrl?: string;
    content: string;
    type: 'feedback' | 'question' | 'suggestion';
    likesCount: number;
    replyCount: number;
    hasLiked: boolean;   // computed client-side
    createdAt: Timestamp;
}


// ─── Navigation Param Types ──────────────────────────────────────
export type AuthStackParamList = {
    Login: undefined;
    SignUp: { inviteCode?: string };
    ForgotPassword: undefined;
};

export type DigestStackParamList = {
    Digest: undefined;
    FoodLog: undefined;
    CameraScanner: undefined;
    AnalysisComplete: {
        analysisId: string;
        preloadedData?: any;
    };
    Dashboard: undefined;
};


// ─── Supportive Messages (Cheers) ────────────────────────────────
export interface SupportiveMessage {
    id: string;
    familyId: string;
    senderId: string;
    receiverId: string;
    message: string;
    emoji?: string;
    isRead: boolean;
    createdAt: Timestamp;
}

export interface UserReport {
    id: string;
    reporterId: string;
    reportedUserId: string;
    messageId?: string;
    reason: string;
    details?: string;
    status: 'pending' | 'reviewed' | 'dismissed';
    createdAt: Timestamp;
}

export interface BlockedUser {
    id: string;
    blockerId: string;
    blockedId: string;
    createdAt: Timestamp;
}

export type LeaderboardStackParamList = {
    Leaderboard: undefined;
    Achievements: undefined;
    Family: undefined;
    SupportiveMessages: undefined;
};


export type KnowledgeStackParamList = {
    KnowledgeFeed: undefined;
    AddKnowledge: undefined;
    KnowledgeDetail: { postId: string };
    Family: undefined;
};

export type CommunityStackParamList = {
    CommunityFeed: undefined;
    Family: undefined;
    ThreadDetail: { postId: string };
};

export type ProfileStackParamList = {
    Profile: undefined;
    EditProfile: undefined;
    CommunityFeed: undefined;
    Family: undefined;
    Settings: undefined;
    ChangePassword: undefined;
    DietSettings: undefined;
    HealthProfile: undefined;
    DailyTargets: undefined;
    BlockedUsers: undefined;
    ThreadDetail: { postId: string };
};

export type MainTabParamList = {
    DigestTab: undefined;
    LeaderboardTab: undefined;
    KnowledgeTab: undefined;
    ProfileTab: undefined;
};

export type RootStackParamList = {
    Auth: undefined;
    Main: undefined;
    Onboarding: undefined;
};

// ─── Push Notifications ──────────────────────────────────────────
export type NotificationType =
    | 'meal_reminder'
    | 'leaderboard_update'
    | 'supportive_message'
    | 'achievement_unlocked'
    | 'family_invite'
    | 'report_content';

export interface PushNotificationData {
    type: NotificationType;
    screen?: string;
    params?: Record<string, string>;
}

