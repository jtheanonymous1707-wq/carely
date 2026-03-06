import React, { useState, useMemo, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Image,
    TouchableOpacity,
    ScrollView,
    StatusBar,
    Alert,
    ActivityIndicator,
    Dimensions,
    Modal,
    TextInput,
    KeyboardAvoidingView,
    Platform,
    TouchableWithoutFeedback,
    Keyboard,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { DigestStackParamList, FoodEntry } from '../../types';
import { Colors, Spacing, BorderRadius, FontSize, FontWeight, Shadows, FontFamily } from '../../constants/theme';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { ScoreRing } from '../../components/common/ScoreRing';
import { supabase } from '../../services/supabase';
import { useAuth } from '../../context/AuthContext';
import { DietSettings } from '../../types';

type Props = NativeStackScreenProps<DigestStackParamList, 'AnalysisComplete'>;

const { width } = Dimensions.get('window');

// Ingredient colors palette
// Ingredient colors palette (keeping for reference if needed, but unused in new list)
// const INGREDIENT_COLORS = [ ... ];
// const getIngredientColor = (index: number) => ...

import { useAnalysis } from '../../context/AnalysisContext';
import { getMealTypeByTime } from '../../utils/dateHelpers';
import ScoreBreakdownCard from '../../components/tracker/ScoreBreakdownCard';
import { startOfDay, endOfDay, isSameDay } from 'date-fns';


// ... (keep props and other imports)

export default function AnalysisCompleteScreen({ route, navigation }: Props) {
    const { analysisId, preloadedData } = route.params;
    const { pendingAnalysis, clearAnalysis, correctAnalysisRequest, updatePendingResult } = useAnalysis();
    const { userProfile } = useAuth();
    const [modalVisible, setModalVisible] = useState(false);
    const [correctionText, setCorrectionText] = useState('');
    const [historyMeal, setHistoryMeal] = useState<any | null>(null);
    const [loadingHistory, setLoadingHistory] = useState(false);
    const [dietSettings, setDietSettings] = useState<DietSettings | null>(null);
    const [dailyEntries, setDailyEntries] = useState<FoodEntry[]>([]);
    const [showDailyProgress, setShowDailyProgress] = useState(true);

    // Servings Modal State
    const [servingsModalVisible, setServingsModalVisible] = useState(false);
    const [servingMultiplier, setServingMultiplier] = useState(1);
    const [originalAnalysis, setOriginalAnalysis] = useState<any | null>(null);

    const CORRECTION_CHIPS = [
        'Half portion',
        'Double portion',
        'Wrong food',
        'Missing ingredient',
        'Wrong calories',
    ];

    // Fetch Daily Entries for Progress
    useEffect(() => {
        if (!userProfile?.id) {return;}

        // If viewing a historical entry, find IT'S day. If new analysis, use today.
        // We'll trust 'historyMeal.loggedAt' if available, otherwise Today.
        let targetDate = new Date();
        if (historyMeal?.loggedAt) {
            targetDate = new Date(historyMeal.loggedAt); // Supabase stores as string ISO
        } else if (preloadedData?.loggedAt) {
            targetDate = new Date(preloadedData.loggedAt);
        }

        const start = startOfDay(targetDate);
        const end = endOfDay(targetDate);

        const fetchDailyEntries = async () => {
            const { data, error } = await supabase
                .from('food_entries')
                .select('*')
                .eq('user_id', userProfile.id)
                .gte('logged_at', start.toISOString())
                .lte('logged_at', end.toISOString());

            if (data) {
                const items = data.map((d: any) => ({
                    ...d,
                    loggedAt: d.logged_at,
                    foodName: d.food_name,
                    estimatedCalories: d.estimated_calories || d.calories, // Handle both potential field names
                    calories: d.calories || d.estimated_calories,
                    mealType: d.meal_type,
                    userId: d.user_id,
                    imageUrl: d.image_url,
                    personalizedScore: d.personalized_score,
                    foodQualityScore: d.food_quality_score,
                    scoreRationale: d.score_rationale,
                    scoreBreakdown: d.score_breakdown,
                    isFood: d.is_food,
                    errorMessage: d.error_message,
                    // Map other fields as necessary
                })) as unknown as FoodEntry[];
                setDailyEntries(items);
            }
        };

        fetchDailyEntries();

        // Subscribe to changes
        const subscription = supabase
            .channel(`food_entries_daily:${userProfile.id}`)
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'food_entries',
                    filter: `user_id=eq.${userProfile.id}`,
                },
                () => {
                    fetchDailyEntries();
                }
            )
            .subscribe();

        return () => {
            subscription.unsubscribe();
        };
    }, [userProfile?.id, historyMeal, preloadedData]);

    // Fetch Diet Settings (Daily Targets)
    useEffect(() => {
        if (!userProfile?.id) {return;}
        const fetchSettings = async () => {
            try {
                const { data, error } = await supabase
                    .from('diet_settings')
                    .select('*')
                    .eq('user_id', userProfile.id)
                    .single();

                if (data) {
                    // Map snake_case to camelCase
                    setDietSettings({
                        ...data,
                        dailyCalorieTarget: data.daily_calorie_target,
                        proteinTargetG: data.protein_target_g,
                        carbTargetG: data.carb_target_g,
                        fatTargetG: data.fat_target_g,
                        sugarTargetG: data.sugar_target_g,
                        sodiumTargetMg: data.sodium_target_mg,
                        fiberTargetG: data.fiber_target_g,
                        // Add other mappings if DietSettings type requires them
                    } as unknown as DietSettings);
                }
            } catch (error) {
                console.error('Error fetching diet settings:', error);
            }
        };
        fetchSettings();
    }, [userProfile?.id]);

    // Fetch history from Supabase if needed
    useEffect(() => {
        const fetchHistory = async () => {
            // Check if this is NOT the current pending analysis AND no preloaded data
            const isPending = pendingAnalysis && (pendingAnalysis.savedEntryId === analysisId || pendingAnalysis.id === analysisId);
            if (isPending || preloadedData) {return;}

            setLoadingHistory(true);
            try {
                const { data, error } = await supabase
                    .from('food_entries')
                    .select('*')
                    .eq('id', analysisId)
                    .single();

                if (data) {
                    setHistoryMeal({
                        ...data,
                        loggedAt: data.logged_at,
                        foodName: data.food_name,
                        estimatedCalories: data.estimated_calories || data.calories,
                        calories: data.calories || data.estimated_calories,
                        mealType: data.meal_type,
                        userId: data.user_id,
                        imageUrl: data.image_url,
                        personalizedScore: data.personalized_score,
                        foodQualityScore: data.food_quality_score,
                        scoreRationale: data.score_rationale,
                        scoreBreakdown: data.score_breakdown,
                        isFood: data.is_food,
                        errorMessage: data.error_message,
                    });
                }
            } catch (error) {
                console.error('Error fetching history meal:', error);
            } finally {
                setLoadingHistory(false);
            }
        };

        fetchHistory();
    }, [analysisId, pendingAnalysis]);

    const [correcting, setCorrecting] = useState(false);

    const handleCorrection = async () => {
        if (!correctionText.trim()) {return;}
        Keyboard.dismiss();
        setModalVisible(false);

        // Check if we are editing a historical entry
        if (historyMeal && !pendingAnalysis) {
            setCorrecting(true);
            try {
                // Construct a valid AIFoodAnalysis object safely
                const currentResult: any = {
                    foodName: historyMeal.foodName,
                    estimatedCalories: historyMeal.calories,
                    protein: historyMeal.protein,
                    carbs: historyMeal.carbs,
                    fat: historyMeal.fat,
                    fiber: historyMeal.fiber,
                    sugar: historyMeal.sugar,
                    sodium: historyMeal.sodium,
                    ingredients: historyMeal.ingredients || [],
                    isFood: historyMeal.isFood,
                    confidence: 1, // Fallback
                    foodQualityScore: historyMeal.foodQualityScore || 0,
                    foodQualityTags: [],
                    suggestions: historyMeal.suggestions || [],
                };

                const newResult = await correctAnalysisRequest(correctionText, {
                    id: analysisId,
                    result: currentResult,
                });

                if (newResult) {
                    // Merge new results into historyMeal to update UI immediately
                    setHistoryMeal((prev: any) => ({
                        ...prev,
                        foodName: newResult.foodName,
                        calories: newResult.estimatedCalories,
                        protein: newResult.protein,
                        carbs: newResult.carbs,
                        fat: newResult.fat,
                        fiber: newResult.fiber,
                        sugar: newResult.sugar,
                        sodium: newResult.sodium,
                        ingredients: newResult.ingredients,
                        isFood: newResult.isFood,
                        errorMessage: newResult.errorMessage,
                        // Update scoring fields from the enriched result
                        personalizedScore: newResult.personalizedScore ?? prev.personalizedScore,
                        scoreRationale: newResult.scoreRationale ?? prev.scoreRationale,
                        scoreBreakdown: newResult.scoreBreakdown ?? prev.scoreBreakdown,
                    }));
                }
            } catch (error) {
                Alert.alert('Correction Failed', 'Could not re-analyze this entry.');
            } finally {
                setCorrecting(false);
                setCorrectionText('');
            }
        }
        // Otherwise use the context's pending flow
        else {
            await correctAnalysisRequest(correctionText);
            setCorrectionText('');
        }
    };

    const handleChipPress = (chip: string) => {
        setCorrectionText((prev) => (prev ? `${prev}, ${chip}` : chip));
    };

    const handleDone = () => {
        clearAnalysis();
        navigation.goBack(); // Navigation logic update: goBack is safer for history views
    };

    const [addingToLog, setAddingToLog] = useState(false);

    const handleAddToLog = async () => {
        if (!userProfile?.id || !analysis) {return;}
        setAddingToLog(true);
        try {
            const mealType = getMealTypeByTime();
            const { error } = await supabase
                .from('food_entries')
                .insert({
                    user_id: userProfile.id,
                    family_id: userProfile.familyId || null,
                    food_name: analysis.foodName,
                    calories: analysis.estimatedCalories || 0,
                    protein: analysis.protein || 0,
                    carbs: analysis.carbs || 0,
                    fat: analysis.fat || 0,
                    fiber: analysis.fiber || 0,
                    sugar: analysis.sugar || 0,
                    sodium: analysis.sodium || 0,
                    ingredients: analysis.ingredients || [],
                    meal_type: mealType,
                    source: 'manual',
                    image_url: preloadedData?.imageUrl || null,
                    personalized_score: analysis.personalizedScore || null,
                    score_breakdown: analysis.scoreBreakdown || null,
                    is_food: true,
                    status: 'completed',
                    logged_at: new Date().toISOString(),
                });

            if (error) {throw error;}

            Alert.alert('Added!', `${analysis.foodName} has been logged.`, [
                { text: 'OK', onPress: () => navigation.goBack() },
            ]);
        } catch (error) {
            console.error('Error adding to log:', error);
            Alert.alert('Error', 'Failed to add food to log.');
        } finally {
            setAddingToLog(false);
        }
    };

    const handleOpenServingsModal = () => {
        if (!analysis) {return;}
        setOriginalAnalysis(analysis); // Capture current state as base for modification
        setServingMultiplier(1);
        setServingsModalVisible(true);
    };

    const handleApplyServings = async () => {
        if (!originalAnalysis || !analysis) {return;}

        const multiplier = servingMultiplier;

        // Calculate new values based on ORIGINAL analysis captured when modal opened
        const newCalories = Math.round(originalAnalysis.estimatedCalories * multiplier);
        const newProtein = Math.round(originalAnalysis.protein * multiplier * 10) / 10;
        const newCarbs = Math.round(originalAnalysis.carbs * multiplier * 10) / 10;
        const newFat = Math.round(originalAnalysis.fat * multiplier * 10) / 10;
        const newFiber = Math.round(originalAnalysis.fiber * multiplier * 10) / 10;
        const newSugar = Math.round((originalAnalysis.sugar || 0) * multiplier * 10) / 10;
        const newSodium = Math.round((originalAnalysis.sodium || 0) * multiplier);

        const newIngredients = (originalAnalysis.ingredients || []).map((ing: any) => ({
            ...ing,
            cal: Math.round((ing.cal || 0) * multiplier),
            amount: ing.amount ? `${multiplier}x ${ing.amount}` : undefined, // Optional: indicate multiplier in amount text? Maybe just scale stats
        }));

        const updatedAnalysis = {
            ...originalAnalysis,
            estimatedCalories: newCalories,
            protein: newProtein,
            carbs: newCarbs,
            fat: newFat,
            fiber: newFiber,
            sugar: newSugar,
            sodium: newSodium,
            ingredients: newIngredients,
        };

        // 1. Update UI immediately via local state override (if we add one) OR update source of truth

        // Update Pending Analysis (if active)
        if (pendingAnalysis && (pendingAnalysis.id === analysisId || pendingAnalysis.savedEntryId === analysisId)) {
            updatePendingResult(updatedAnalysis);
        }

        // Update History Meal State (if viewing history)
        if (historyMeal) {
            setHistoryMeal((prev: any) => ({
                ...prev,
                ...updatedAnalysis,
            }));
        }

        // 2. Persist to Supabase
        try {
            const entryId = analysisId || pendingAnalysis?.savedEntryId;
            if (entryId) {
                await supabase
                    .from('food_entries')
                    .update({
                        calories: newCalories,
                        protein: newProtein,
                        carbs: newCarbs,
                        fat: newFat,
                        fiber: newFiber,
                        sugar: newSugar,
                        sodium: newSodium,
                        ingredients: newIngredients,
                    })
                    .eq('id', entryId);
            }
        } catch (error) {
            console.error('Failed to update servings:', error);
            Alert.alert('Error', 'Failed to save serving changes.');
        }

        setServingsModalVisible(false);
    };

    // Safe access - check pending, then history
    const analysis = useMemo(() => {
        if (pendingAnalysis && (pendingAnalysis.savedEntryId === analysisId || pendingAnalysis.id === analysisId) && pendingAnalysis.result) {
            return {
                ...pendingAnalysis.result,
                personalizedScore: pendingAnalysis.personalizedScore,
                scoreRationale: pendingAnalysis.scoreRationale,
                scoreBreakdown: pendingAnalysis.scoreBreakdown,
            };
        }
        if (preloadedData) {
            return {
                foodName: preloadedData.foodName || preloadedData.name,
                estimatedCalories: preloadedData.calories || preloadedData.estimatedCalories,
                protein: preloadedData.protein,
                carbs: preloadedData.carbs,
                fat: preloadedData.fat,
                fiber: preloadedData.fiber,
                sugar: preloadedData.sugar,
                sodium: preloadedData.sodium,
                ingredients: preloadedData.ingredients || [],
                personalizedScore: preloadedData.personalizedScore,
                scoreRationale: preloadedData.scoreRationale,
                foodQualityScore: preloadedData.foodQualityScore,
                suggestions: preloadedData.suggestions || [],
                isFood: preloadedData.isFood ?? true,
                errorMessage: preloadedData.errorMessage || null,
            };
        }
        if (historyMeal) {
            return {
                foodName: historyMeal.foodName,
                estimatedCalories: historyMeal.calories,
                protein: historyMeal.protein,
                carbs: historyMeal.carbs,
                fat: historyMeal.fat,
                fiber: historyMeal.fiber,
                sugar: historyMeal.sugar,
                sodium: historyMeal.sodium,
                ingredients: historyMeal.ingredients || [],
                personalizedScore: historyMeal.personalizedScore,
                scoreRationale: historyMeal.scoreRationale,
                foodQualityScore: historyMeal.foodQualityScore,
                suggestions: historyMeal.suggestions || [],
                isFood: historyMeal.isFood ?? true, // Default to true for legacy entries
                errorMessage: historyMeal.errorMessage || null,
                scoreBreakdown: historyMeal.scoreBreakdown,
            };
        }
        return null;
    }, [historyMeal, pendingAnalysis, analysisId, preloadedData]);

    // Calculate Cumulative Daily Totals (up to and including the current meal)
    const dailyTotals = useMemo(() => {
        const totals = {
            carbs: 0,
            protein: 0,
            fat: 0,
            fiber: 0,
            sugar: 0,
            sodium: 0,
        };

        const currentId = analysisId || (pendingAnalysis?.savedEntryId);

        // Determine the current meal's loggedAt time for cumulative cutoff
        let currentLoggedAt: Date | null = null;
        if (historyMeal?.loggedAt) {
            currentLoggedAt = new Date(historyMeal.loggedAt);
        } else if (preloadedData?.loggedAt) {
            currentLoggedAt = new Date(preloadedData.loggedAt);
        } else {
            // New/pending analysis — use "now" so all previous entries are included
            currentLoggedAt = new Date();
        }

        // Filter: only entries logged BEFORE this meal (exclude current entry by ID)
        const earlierEntries = dailyEntries.filter(e => {
            if (e.id === currentId) {return false;} // skip current meal (we add it separately)
            if (!currentLoggedAt) {return true;}
            // Handle both Firestore timestamp (legacy) and Supabase ISO string
            let entryTimeMs = 0;
            if ((e.loggedAt as any) instanceof Date) {
                entryTimeMs = (e.loggedAt as Date).getTime();
            } else if (typeof e.loggedAt === 'string') {
                entryTimeMs = new Date(e.loggedAt).getTime();
            }

            return entryTimeMs <= currentLoggedAt.getTime();
        });

        // Sum earlier entries
        earlierEntries.forEach(e => {
            totals.carbs += e.carbs || 0;
            totals.protein += e.protein || 0;
            totals.fat += e.fat || 0;
            totals.fiber += e.fiber || 0;
            totals.sugar += e.sugar || 0;
            totals.sodium += e.sodium || 0;
        });

        // Add current analysis on top
        if (analysis) {
            totals.carbs += analysis.carbs || 0;
            totals.protein += analysis.protein || 0;
            totals.fat += analysis.fat || 0;
            totals.fiber += analysis.fiber || 0;
            totals.sugar += analysis.sugar || 0;
            totals.sodium += analysis.sodium || 0;
        }

        return totals;
    }, [dailyEntries, analysis, analysisId, pendingAnalysis, historyMeal, preloadedData]);

    const imageUri = (pendingAnalysis && (pendingAnalysis.id === analysisId || pendingAnalysis.savedEntryId === analysisId))
        ? pendingAnalysis.imageUri
        : (preloadedData?.imageUrl || historyMeal?.imageUrl);

    const score = useMemo(() => {
        if (!analysis) {return 0;}

        // Prioritize the score defined in the detailed breakdown for absolute consistency
        if (analysis.scoreBreakdown?.finalScore !== undefined) {
            return analysis.scoreBreakdown.finalScore;
        }

        if (analysis.personalizedScore !== undefined) {return analysis.personalizedScore;}
        if (analysis.foodQualityScore !== undefined) {return analysis.foodQualityScore;}

        // Final fallback if nothing exists (shouldn't happen with AI)
        let s = 70;
        if (analysis.protein > 20) {s += 10;}
        if (analysis.fiber > 5) {s += 10;}
        return Math.min(s, 98);
    }, [analysis]);

    // If no analysis matching ID (or it's cleared), check pendingAnalysis result
    if (!analysis && !loadingHistory) {
        return (
            <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
                <ActivityIndicator size="large" color={Colors.primary} />
                <Text style={{ marginTop: Spacing.md, color: Colors.textSecondary }}>Waiting for analysis...</Text>
            </View>
        );
    }

    if (loadingHistory) {
        return (
            <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
                <ActivityIndicator size="large" color={Colors.primary} />
                <Text style={{ marginTop: Spacing.md, color: Colors.textSecondary }}>Loading history...</Text>
            </View>
        );
    }

    // Explicit null check to satisfy TypeScript for remaining code
    if (!analysis) {return null;}

    // Handle Non-Food / Error State
    if (analysis.isFood === false) {
        return (
            <View style={styles.container}>
                <StatusBar barStyle="dark-content" backgroundColor={Colors.background} />
                <View style={styles.header}>
                    <TouchableOpacity style={styles.iconButton} onPress={handleDone}>
                        <Icon name="close" size={24} color={Colors.textSecondary} />
                    </TouchableOpacity>
                    <View style={styles.headerTitleContainer}>
                        <Text style={styles.headerTitle} numberOfLines={1} ellipsizeMode="tail">Analysis Failed</Text>
                    </View>
                    <View style={{ width: 40 }} />
                </View>

                <View style={[styles.scrollContent, { flex: 1, alignItems: 'center', paddingHorizontal: Spacing.xl }]}>
                    <View style={styles.imageContainer}>
                        <Image source={{ uri: imageUri }} style={styles.foodImage} resizeMode="cover" />
                        <View style={[styles.imageOverlay, { backgroundColor: 'rgba(239, 68, 68, 0.1)' }]} />
                    </View>

                    <View style={[styles.card, { marginTop: -40, width: '100%', alignItems: 'center', borderColor: Colors.error }]}>
                        <View style={{ marginBottom: Spacing.md }}>
                            <Icon name="error-outline" size={48} color={Colors.error} />
                        </View>
                        <Text style={[styles.sectionTitle, { color: Colors.error, textAlign: 'center', marginBottom: Spacing.sm }]}>
                            Not Food Detected
                        </Text>
                        <Text style={styles.analysisText}>
                            {analysis.errorMessage || "We couldn't identify any food in this image."}
                        </Text>
                    </View>

                    <TouchableOpacity
                        style={[styles.editButton, { marginTop: Spacing.xl }]}
                        onPress={() => setModalVisible(true)}
                    >
                        <Text style={styles.editButtonText}>IS THIS A MISTAKE?</Text>
                    </TouchableOpacity>
                </View>

                {/* Bottom Action Bar for Error State */}
                <View style={styles.bottomBar}>
                    <TouchableOpacity
                        style={[styles.logButton, { backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border }]}
                        onPress={handleDone}
                    >
                        <Text style={[styles.logButtonText, { color: Colors.textPrimary }]}>Discard</Text>
                    </TouchableOpacity>
                </View>

                {/* Reuse existing Modal and Loading Overlay */}
                {(pendingAnalysis?.correcting || correcting) && (
                    <View style={styles.loadingOverlay}>
                        <View style={styles.loadingContainer}>
                            <ActivityIndicator size="large" color={Colors.primary} />
                            <Text style={styles.loadingText}>Correcting analysis...</Text>
                        </View>
                    </View>
                )}

                <Modal
                    animationType="slide"
                    transparent={true}
                    visible={modalVisible}
                    onRequestClose={() => setModalVisible(false)}
                >
                    <KeyboardAvoidingView
                        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                        style={styles.modalOverlay}
                    >
                        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
                            <View style={styles.modalContent}>
                                <View style={styles.modalHeader}>
                                    <Text style={styles.modalTitle}>What is this food?</Text>
                                    <TouchableOpacity onPress={() => setModalVisible(false)}>
                                        <Icon name="close" size={24} color={Colors.textSecondary} />
                                    </TouchableOpacity>
                                </View>

                                <TextInput
                                    style={styles.textInput}
                                    placeholder="e.g. This is actually a fruit salad..."
                                    placeholderTextColor={Colors.textMuted}
                                    multiline
                                    numberOfLines={4}
                                    value={correctionText}
                                    onChangeText={setCorrectionText}
                                />

                                <TouchableOpacity
                                    style={[styles.submitButton, !correctionText.trim() && styles.submitButtonDisabled]}
                                    onPress={handleCorrection}
                                    disabled={!correctionText.trim()}
                                >
                                    <Text style={styles.submitButtonText}>RE-ANALYZE</Text>
                                </TouchableOpacity>
                            </View>
                        </TouchableWithoutFeedback>
                    </KeyboardAvoidingView>
                </Modal>
            </View>
        );
    }

    const radius = 44;
    const strokeWidth = 10;
    const circumference = 2 * Math.PI * radius;
    const progress = score / 100;
    const strokeDashoffset = circumference - progress * circumference;

    const ingredients = analysis.ingredients || [];

    return (
        <View style={styles.container}>
            <StatusBar barStyle="dark-content" backgroundColor={Colors.background} />

            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity
                    style={styles.iconButton}
                    onPress={handleDone}
                >
                    <Icon name="arrow-back" size={24} color={Colors.textSecondary} />
                </TouchableOpacity>
                <View style={styles.headerTitleContainer}>
                    <Text style={styles.headerTitle} numberOfLines={1} ellipsizeMode="tail">
                        {analysis.foodName}
                    </Text>
                </View>
                <TouchableOpacity style={styles.iconButton}>
                    <Icon name="more-horiz" size={24} color={Colors.primary} />
                </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                {/* Hero Image Section */}
                <View style={styles.imageSection}>
                    <View style={styles.imageContainer}>
                        <Image source={{ uri: imageUri }} style={styles.foodImage} resizeMode="cover" />
                        <View style={styles.imageOverlay} />
                    </View>
                </View>

                {/* Score & Summary Section (Negative Margin to overlap) */}
                <View style={styles.summarySection}>
                    {/* Score Ring Card */}
                    <View style={styles.scoreCard}>
                        <ScoreRing
                            score={score}
                            size={100}
                            strokeWidth={10}
                            showText={true}
                            textStyle={{ transform: [{ translateY: -8 }] }}
                        />
                        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', paddingTop: 30 }}>
                            <Text style={styles.scoreLabel}>SCORE</Text>
                        </View>
                    </View>

                    <View style={styles.textSummary}>
                        <ScoreBreakdownCard
                            breakdown={analysis.scoreBreakdown}
                            fallbackRationale={analysis.scoreRationale}
                        />
                    </View>
                </View>

                {/* Ingredients Grid */}
                <View style={styles.sectionContainer}>
                    <View style={styles.sectionHeader}>
                        <Text style={styles.sectionTitle}>INGREDIENTS COLLECTED</Text>
                        <View style={styles.caloriesContainer}>
                            <Text style={styles.totalCalories}>{analysis.estimatedCalories}</Text>
                            <Text style={styles.kcalLabel}>KCAL</Text>
                        </View>
                    </View>

                    <View style={styles.ingredientsList}>
                        {ingredients.map((ing: any, index: number) => {
                            return (
                                <View key={index} style={styles.ingredientRow}>
                                    <View style={styles.ingredientInfo}>
                                        <Text style={styles.ingredientName}>{ing.name}</Text>
                                        <View style={styles.ingredientMeta}>
                                            <Text style={styles.ingredientCal}>{ing.cal} kcal</Text>
                                            {ing.amount && (
                                                <>
                                                    <Text style={styles.metaDot}>•</Text>
                                                    <Text style={styles.ingredientCal}>{ing.amount}</Text>
                                                </>
                                            )}
                                        </View>
                                    </View>
                                </View>
                            );
                        })}
                    </View>

                    <TouchableOpacity
                        style={styles.editButton}
                        onPress={handleOpenServingsModal}
                    >
                        <Text style={styles.editButtonText}>+ EDIT SERVINGS</Text>
                    </TouchableOpacity>
                </View>

                {/* Stat Sheet */}
                <View style={[styles.card, styles.statCard]}>
                    <View style={styles.statHeader}>
                        <Text style={styles.sectionTitle}>STAT SHEET</Text>
                        {!preloadedData && (
                            <TouchableOpacity
                                style={[
                                    styles.progressBadge,
                                    {
                                        backgroundColor: Colors.surface,
                                        borderWidth: 1,
                                        borderColor: Colors.border,
                                        paddingHorizontal: Spacing.md,
                                        paddingVertical: Spacing.xs,
                                        flexDirection: 'row',
                                        alignItems: 'center',
                                        gap: Spacing.xs,
                                        elevation: 1,
                                        shadowColor: '#000',
                                        shadowOffset: { width: 0, height: 1 },
                                        shadowOpacity: 0.1,
                                        shadowRadius: 1,
                                    },
                                    !showDailyProgress && { backgroundColor: Colors.primaryLight, borderColor: Colors.primary },
                                ]}
                                onPress={() => setShowDailyProgress(prev => !prev)}
                                activeOpacity={0.7}
                            >
                                <Icon
                                    name="swap-horiz"
                                    size={16}
                                    color={!showDailyProgress ? Colors.primary : Colors.textSecondary}
                                />
                                <Text style={[
                                    styles.progressBadgeText,
                                    { color: Colors.textSecondary, fontSize: FontSize.xs, letterSpacing: 0.5 },
                                    !showDailyProgress && { color: Colors.primary, fontFamily: FontFamily.bold },
                                ]}>
                                    {showDailyProgress ? 'DAILY PROGRESS' : 'THIS MEAL'}
                                </Text>
                            </TouchableOpacity>
                        )}
                    </View>

                    {/* Helper to calculate width */}
                    {(() => {
                        const getProgressWidth = (value: number, target?: number): any => {
                            if (!target || target === 0) {return '0%';}
                            const percentage = Math.min((value / target) * 100, 100);
                            return `${percentage}%`;
                        };

                        // Use individual analysis values when viewing from Food Database or "This Meal" mode
                        const mealOnly = {
                            carbs: analysis.carbs || 0,
                            protein: analysis.protein || 0,
                            fat: analysis.fat || 0,
                            fiber: analysis.fiber || 0,
                            sugar: analysis.sugar || 0,
                            sodium: analysis.sodium || 0,
                        };
                        const displayValues = preloadedData ? mealOnly : (showDailyProgress ? dailyTotals : mealOnly);

                        // default targets if not set (fallback)
                        const defaultTargets = {
                            carbs: 300,      // ~300g for a 2000 calorie diet
                            protein: 50,     // ~50g minimum recommended
                            fat: 65,         // ~65g for a 2000 calorie diet
                            sugar: 30,
                            sodium: 2300,
                            fiber: 25,
                        };

                        return (
                            <>
                                <View style={styles.statRow}>
                                    <View style={styles.statLabelContainer}>
                                        <Icon name="grain" size={20} color={Colors.nutrient.carbs} />
                                        <Text style={styles.statLabel}>Carbs</Text>
                                    </View>
                                    <View style={styles.progressBarBg}>
                                        <View style={[styles.progressBarFill, { width: getProgressWidth(displayValues.carbs, dietSettings?.carbTargetG || defaultTargets.carbs), backgroundColor: Colors.nutrient.carbs }]} />
                                    </View>
                                    <Text style={styles.statValue}>{displayValues.carbs}g {!preloadedData && <Text style={{ fontSize: 10, color: Colors.textSecondary }}>/ {dietSettings?.carbTargetG || defaultTargets.carbs}g</Text>}</Text>
                                </View>

                                <View style={styles.statRow}>
                                    <View style={styles.statLabelContainer}>
                                        <Icon name="fitness-center" size={20} color={Colors.nutrient.protein} />
                                        <Text style={styles.statLabel}>Protein</Text>
                                    </View>
                                    <View style={styles.progressBarBg}>
                                        <View style={[styles.progressBarFill, { width: getProgressWidth(displayValues.protein, dietSettings?.proteinTargetG || defaultTargets.protein), backgroundColor: Colors.nutrient.protein }]} />
                                    </View>
                                    <Text style={styles.statValue}>{displayValues.protein}g {!preloadedData && <Text style={{ fontSize: 10, color: Colors.textSecondary }}>/ {dietSettings?.proteinTargetG || defaultTargets.protein}g</Text>}</Text>
                                </View>

                                <View style={styles.statRow}>
                                    <View style={styles.statLabelContainer}>
                                        <Icon name="favorite" size={20} color={Colors.nutrient.fat} />
                                        <Text style={styles.statLabel}>Fats</Text>
                                    </View>
                                    <View style={styles.progressBarBg}>
                                        <View style={[styles.progressBarFill, { width: getProgressWidth(displayValues.fat, dietSettings?.fatTargetG || defaultTargets.fat), backgroundColor: Colors.nutrient.fat }]} />
                                    </View>
                                    <Text style={styles.statValue}>{displayValues.fat}g {!preloadedData && <Text style={{ fontSize: 10, color: Colors.textSecondary }}>/ {dietSettings?.fatTargetG || defaultTargets.fat}g</Text>}</Text>
                                </View>

                                <View style={styles.divider} />

                                <View style={styles.statRow}>
                                    <View style={styles.statLabelContainer}>
                                        <Icon name="grass" size={20} color={Colors.nutrient.fiber} />
                                        <Text style={styles.statLabel}>Fiber</Text>
                                    </View>
                                    <View style={styles.progressBarBg}>
                                        <View style={[styles.progressBarFill, { width: getProgressWidth(displayValues.fiber, dietSettings?.fiberTargetG || defaultTargets.fiber), backgroundColor: Colors.nutrient.fiber }]} />
                                    </View>
                                    <Text style={styles.statValue}>{displayValues.fiber}g {!preloadedData && <Text style={{ fontSize: 10, color: Colors.textSecondary }}>/ {dietSettings?.fiberTargetG || defaultTargets.fiber}g</Text>}</Text>
                                </View>

                                <View style={styles.statRow}>
                                    <View style={styles.statLabelContainer}>
                                        <Icon name="cake" size={20} color={Colors.nutrient.sugar} />
                                        <Text style={styles.statLabel}>Sugar</Text>
                                    </View>
                                    <View style={styles.progressBarBg}>
                                        <View style={[styles.progressBarFill, { width: getProgressWidth(displayValues.sugar, dietSettings?.sugarTargetG || defaultTargets.sugar), backgroundColor: Colors.nutrient.sugar }]} />
                                    </View>
                                    <Text style={styles.statValue}>{displayValues.sugar || 0}g {!preloadedData && <Text style={{ fontSize: 10, color: Colors.textSecondary }}>/ {dietSettings?.sugarTargetG || defaultTargets.sugar}g</Text>}</Text>
                                </View>

                                <View style={styles.statRow}>
                                    <View style={styles.statLabelContainer}>
                                        <Icon name="water-drop" size={20} color={Colors.nutrient.sodium} />
                                        <Text style={styles.statLabel}>Sodium</Text>
                                    </View>
                                    <View style={styles.progressBarBg}>
                                        <View style={[styles.progressBarFill, { width: getProgressWidth(displayValues.sodium, dietSettings?.sodiumTargetMg || defaultTargets.sodium), backgroundColor: Colors.nutrient.sodium }]} />
                                    </View>
                                    <Text style={styles.statValue}>{displayValues.sodium || 0}mg {!preloadedData && <Text style={{ fontSize: 10, color: Colors.textSecondary }}>/ {dietSettings?.sodiumTargetMg || defaultTargets.sodium}mg</Text>}</Text>
                                </View>
                            </>
                        );
                    })()}

                    <TouchableOpacity style={styles.viewFullButton}>
                        <Text style={styles.viewFullText}>VIEW FULL ANALYSIS</Text>
                    </TouchableOpacity>
                </View>

                <View style={[styles.infoBox, { marginTop: Spacing.xl, marginHorizontal: Spacing.xl, backgroundColor: Colors.surface }]}>
                    <Icon name="info-outline" size={20} color={Colors.textSecondary} style={{ marginRight: Spacing.sm }} />
                    <Text style={[styles.infoText, { textAlign: 'left' }]}>
                        DISCLAIMER: This analysis is for informational purposes only and does not constitute medical advice. Consult a healthcare professional for dietary recommendations.
                    </Text>
                </View>

                <View style={{ height: 120 }} />
            </ScrollView >

            {/* Bottom Action Bar */}
            < View style={styles.bottomBar} >
                <View style={styles.bottomBarContent}>
                    {preloadedData ? (
                        <TouchableOpacity
                            style={[styles.logButton, { flex: 1 }, addingToLog && { opacity: 0.6 }]}
                            onPress={handleAddToLog}
                            disabled={addingToLog}
                        >
                            {addingToLog ? (
                                <ActivityIndicator size="small" color="#FFF" style={{ marginRight: 8 }} />
                            ) : (
                                <Icon name="add-circle" size={24} color="#FFF" style={{ marginRight: 8 }} />
                            )}
                            <Text style={styles.logButtonText}>{addingToLog ? 'Adding...' : 'Add to Log'}</Text>
                        </TouchableOpacity>
                    ) : (
                        <>
                            <TouchableOpacity
                                style={styles.editDetailsButton}
                                onPress={() => setModalVisible(true)}
                            >
                                <Icon name="report-problem" size={20} color={Colors.textPrimary} />
                                <Text style={styles.editDetailsText}>FIX ISSUE</Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={[styles.logButton]}
                                onPress={handleDone}
                            >
                                <Icon name="check-circle" size={24} color="#FFF" style={{ marginRight: 8 }} />
                                <Text style={styles.logButtonText}>Done</Text>
                            </TouchableOpacity>
                        </>
                    )}
                </View>
            </View >

            {/* Loading Overlay for Correction */}
            {
                (pendingAnalysis?.correcting || correcting) && (
                    <View style={styles.loadingOverlay}>
                        <View style={styles.loadingContainer}>
                            <ActivityIndicator size="large" color={Colors.primary} />
                            <Text style={styles.loadingText}>Correcting analysis...</Text>
                        </View>
                    </View>
                )
            }

            <Modal
                animationType="slide"
                transparent={true}
                visible={modalVisible}
                onRequestClose={() => setModalVisible(false)}
            >
                <KeyboardAvoidingView
                    behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                    style={styles.modalOverlay}
                >
                    <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
                        <View style={styles.modalContent}>
                            <View style={styles.modalHeader}>
                                <Text style={styles.modalTitle}>What did we get wrong?</Text>
                                <TouchableOpacity onPress={() => setModalVisible(false)}>
                                    <Icon name="close" size={24} color={Colors.textSecondary} />
                                </TouchableOpacity>
                            </View>

                            <TextInput
                                style={styles.textInput}
                                placeholder="e.g. I only have half of the portion"
                                placeholderTextColor={Colors.textMuted}
                                multiline
                                numberOfLines={4}
                                value={correctionText}
                                onChangeText={setCorrectionText}
                            />

                            <View style={styles.chipContainer}>
                                {CORRECTION_CHIPS.map((chip, index) => (
                                    <TouchableOpacity
                                        key={index}
                                        style={styles.chip}
                                        onPress={() => handleChipPress(chip)}
                                    >
                                        <Text style={styles.chipText}>{chip}</Text>
                                    </TouchableOpacity>
                                ))}
                            </View>

                            <TouchableOpacity
                                style={[styles.submitButton, !correctionText.trim() && styles.submitButtonDisabled]}
                                onPress={handleCorrection}
                                disabled={!correctionText.trim()}
                            >
                                <Text style={styles.submitButtonText}>RE-ANALYZE</Text>
                            </TouchableOpacity>
                        </View>
                    </TouchableWithoutFeedback>
                </KeyboardAvoidingView>
            </Modal>

            {/* Edit Servings Modal */}
            <Modal
                animationType="slide"
                transparent={true}
                visible={servingsModalVisible}
                onRequestClose={() => setServingsModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Adjust Serving Size</Text>
                            <TouchableOpacity onPress={() => setServingsModalVisible(false)}>
                                <Icon name="close" size={24} color={Colors.textSecondary} />
                            </TouchableOpacity>
                        </View>

                        <View style={{ alignItems: 'center', marginVertical: Spacing.xl }}>
                            <Text style={{ fontSize: 16, color: Colors.textSecondary, marginBottom: Spacing.sm }}>
                                Multiplier
                            </Text>

                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.lg }}>
                                <TouchableOpacity
                                    style={[styles.iconButton, { backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border }]}
                                    onPress={() => setServingMultiplier(prev => Math.max(0.25, prev - 0.25))}
                                >
                                    <Icon name="remove" size={24} color={Colors.textPrimary} />
                                </TouchableOpacity>

                                <Text style={{ fontSize: 32, fontFamily: FontFamily.extraBold, color: Colors.primary }}>
                                    {servingMultiplier}x
                                </Text>

                                <TouchableOpacity
                                    style={[styles.iconButton, { backgroundColor: Colors.primary, borderWidth: 0 }]}
                                    onPress={() => setServingMultiplier(prev => prev + 0.25)}
                                >
                                    <Icon name="add" size={24} color="#FFF" />
                                </TouchableOpacity>
                            </View>

                            {originalAnalysis && (
                                <Text style={{ marginTop: Spacing.md, color: Colors.textSecondary, fontSize: 14 }}>
                                    {Math.round(originalAnalysis.estimatedCalories * servingMultiplier)} kcal
                                    <Text style={{ fontSize: 12 }}> (was {originalAnalysis.estimatedCalories})</Text>
                                </Text>
                            )}
                        </View>

                        <View style={[styles.chipContainer, { justifyContent: 'center', marginBottom: Spacing.xl }]}>
                            {[0.5, 1, 1.5, 2].map((m) => (
                                <TouchableOpacity
                                    key={m}
                                    style={[
                                        styles.chip,
                                        servingMultiplier === m && { backgroundColor: Colors.primary, borderColor: Colors.primary },
                                    ]}
                                    onPress={() => setServingMultiplier(m)}
                                >
                                    <Text style={[
                                        styles.chipText,
                                        servingMultiplier === m && { color: '#FFF' },
                                    ]}>{m}x</Text>
                                </TouchableOpacity>
                            ))}
                        </View>

                        <TouchableOpacity
                            style={styles.submitButton}
                            onPress={handleApplyServings}
                        >
                            <Text style={styles.submitButtonText}>APPLY CHANGES</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
        </View >
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: Spacing.xl,
        paddingTop: 60,
        paddingBottom: Spacing.sm,
        zIndex: 10,
    },
    iconButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: Colors.surface,
        alignItems: 'center',
        justifyContent: 'center',
        ...Shadows.sm,
    },
    headerTitleContainer: {
        flex: 1,
        marginHorizontal: Spacing.md,
        alignItems: 'center',
    },
    headerTitle: {
        fontSize: FontSize.xl,
        fontFamily: FontFamily.extraBold,
        color: Colors.textPrimary,
        textAlign: 'center',
    },
    scrollContent: {
        paddingBottom: 40,
    },
    imageSection: {
        paddingHorizontal: Spacing.xl,
        zIndex: 1,
    },
    imageContainer: {
        width: '100%',
        aspectRatio: 4 / 3,
        borderRadius: BorderRadius['3xl'],
        overflow: 'hidden',
        borderWidth: 4,
        borderColor: Colors.surface,
        ...Shadows.float,
    },
    foodImage: {
        width: '100%',
        height: '100%',
    },
    imageOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.1)', // Light overlay instead of gradient
    },
    summarySection: {
        marginTop: -50,
        zIndex: 2,
        alignItems: 'center',
        paddingHorizontal: Spacing.xl,
    },
    scoreCard: {
        backgroundColor: Colors.surface,
        padding: Spacing.sm,
        borderRadius: 100, // Circle
        ...Shadows.float,
        borderWidth: 8,
        borderColor: Colors.background,
    },
    scoreTextContainer: {
        position: 'absolute',
        alignItems: 'center',
        justifyContent: 'center',
    },
    scoreValue: {
        fontSize: 32,
        fontFamily: FontFamily.extraBold, // Black weight
        color: Colors.textPrimary,
        lineHeight: 36,
    },
    scoreLabel: {
        fontSize: 10,
        fontFamily: FontFamily.extraBold,
        color: Colors.textSecondary,
        letterSpacing: 1,
    },
    textSummary: {
        marginTop: Spacing.lg,
        alignItems: 'center',
    },
    // Insights Card Styles
    insightsCard: {
        backgroundColor: Colors.surface,
        borderRadius: BorderRadius.xl,
        padding: Spacing.lg,
        width: '100%',
        marginTop: Spacing.sm,
        borderWidth: 1,
        borderColor: Colors.primaryLight + '40', // Subtle border
        ...Shadows.sm,
    },
    insightsHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: Spacing.xs,
    },
    insightsTitle: {
        fontSize: FontSize.xs,
        fontFamily: FontFamily.extraBold,
        color: Colors.primary,
        letterSpacing: 1,
    },
    insightsText: {
        fontSize: FontSize.sm,
        fontFamily: FontFamily.medium,
        color: Colors.textSecondary,
        lineHeight: 20,
    },
    /*
    badgeContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#DCFCE7', // Green-100
        paddingHorizontal: Spacing.lg,
        paddingVertical: 6,
        borderRadius: BorderRadius.full,
        marginBottom: Spacing.md,
    },
    badgeText: {
        color: '#15803D', // Green-700
        fontSize: FontSize.xs,
        fontFamily: FontFamily.extraBold,
        letterSpacing: 0.5,
    },
    */
    analysisText: {
        textAlign: 'center',
        color: Colors.textSecondary,
        fontSize: FontSize.sm,
        fontFamily: FontFamily.medium,
        maxWidth: 280,
        lineHeight: 20,
    },
    highlightText: {
        color: Colors.primaryDark,
        fontFamily: FontFamily.bold,
    },
    sectionContainer: {
        paddingHorizontal: Spacing.xl,
        marginTop: Spacing.xxl,
    },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-end',
        marginBottom: Spacing.md,
    },
    sectionTitle: {
        fontSize: FontSize.lg,
        fontFamily: FontFamily.extraBold,
        color: Colors.textPrimary,
        letterSpacing: -0.5,
    },
    caloriesContainer: {
        flexDirection: 'row',
        alignItems: 'baseline',
    },
    totalCalories: {
        fontSize: FontSize.xxl,
        fontFamily: FontFamily.extraBold,
        color: Colors.primary,
    },
    kcalLabel: {
        fontSize: 10,
        fontFamily: FontFamily.bold,
        color: Colors.textSecondary,
        marginLeft: 4,
    },
    ingredientsList: {
        flexDirection: 'column',
        gap: Spacing.sm,
    },
    ingredientRow: {
        width: '100%',
        backgroundColor: Colors.surface,
        borderRadius: BorderRadius.lg,
        padding: Spacing.md,
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: Colors.border,
        ...Shadows.sm,
    },
    ingredientInfo: {
        flex: 1,
    },
    ingredientName: {
        fontSize: FontSize.sm,
        fontFamily: FontFamily.bold,
        color: Colors.textPrimary,
        marginBottom: 2,
    },
    ingredientMeta: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    ingredientCal: {
        fontSize: FontSize.xs,
        color: Colors.textSecondary,
        fontFamily: FontFamily.medium,
    },
    metaDot: {
        fontSize: FontSize.xs,
        color: Colors.textSecondary,
        marginHorizontal: 6,
    },
    /*
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: Spacing.md,
    },
    gridItem: {
        width: (width - 48 - 12) / 2, // (Screen - padding - gap) / 2
        backgroundColor: Colors.surface,
        borderRadius: BorderRadius.lg,
        padding: Spacing.md,
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: Colors.border,
        ...Shadows.sm,
    },
    ingredientIcon: {
        width: 40,
        height: 40,
        borderRadius: BorderRadius.md,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: Spacing.md,
    },
    */
    editButton: {
        marginTop: Spacing.md,
        paddingVertical: Spacing.sm,
        alignItems: 'center',
    },
    editButtonText: {
        color: Colors.primary,
        fontFamily: FontFamily.extraBold,
        fontSize: FontSize.xs,
        letterSpacing: 1,
    },
    card: {
        backgroundColor: Colors.surface,
        borderRadius: BorderRadius['3xl'],
        padding: Spacing.lg,
        ...Shadows.md,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    statCard: {
        marginHorizontal: Spacing.xl,
        marginTop: Spacing.xl,
    },
    statHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: Spacing.lg,
    },
    progressBadge: {
        backgroundColor: Colors.primaryLight + '40', // 25% opacity
        paddingHorizontal: Spacing.md,
        paddingVertical: 4,
        borderRadius: BorderRadius.full,
    },
    progressBadgeText: {
        fontSize: 10,
        color: Colors.primaryDark,
        fontFamily: FontFamily.bold,
    },
    statRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: Spacing.lg,
    },
    statLabelContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        width: 80,
        gap: Spacing.sm,
    },
    statLabel: {
        fontSize: FontSize.sm,
        fontFamily: FontFamily.bold,
        color: Colors.textSecondary,
    },
    progressBarBg: {
        flex: 1,
        height: 10,
        backgroundColor: Colors.surfaceLight,
        borderRadius: 5,
        marginHorizontal: Spacing.md,
    },
    progressBarFill: {
        height: '100%',
        borderRadius: 5,
    },
    statValue: {
        width: 40,
        textAlign: 'right',
        fontSize: FontSize.sm,
        fontFamily: FontFamily.extraBold,
        color: Colors.textPrimary,
    },
    divider: {
        height: 1,
        backgroundColor: Colors.border,
        marginVertical: Spacing.md,
    },
    viewFullButton: {
        backgroundColor: Colors.surfaceLight,
        paddingVertical: Spacing.md,
        borderRadius: BorderRadius.xl,
        alignItems: 'center',
        marginTop: Spacing.sm,
    },
    viewFullText: {
        fontSize: FontSize.xs,
        fontFamily: FontFamily.extraBold,
        color: Colors.textSecondary,
        letterSpacing: 1,
    },
    bottomBar: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        padding: Spacing.xl,
        paddingBottom: 40,
        backgroundColor: 'rgba(253, 252, 246, 0.9)', // Colors.background with opacity
    },
    bottomBarContent: {
        flexDirection: 'row',
        gap: Spacing.md,
    },
    editDetailsButton: {
        flex: 1,
        backgroundColor: Colors.surface,
        borderWidth: 2,
        borderColor: Colors.border,
        borderRadius: BorderRadius.xl,
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: Spacing.lg,
        ...Shadows.sm,
    },
    editDetailsText: {
        fontSize: 10,
        fontFamily: FontFamily.extraBold,
        color: Colors.textPrimary,
        marginTop: 4,
        letterSpacing: 1,
    },
    logButton: {
        flex: 2,
        backgroundColor: Colors.success,
        borderRadius: BorderRadius.xl,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: Spacing.lg,
        ...Shadows.glow, // Green glow would be better, but standard glow is OK
        shadowColor: Colors.success,
    },
    logButtonText: {
        color: '#FFF',
        fontSize: FontSize.lg,
        fontFamily: FontFamily.extraBold,
    },
    // Modal Styles
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: Colors.background,
        borderTopLeftRadius: BorderRadius['3xl'],
        borderTopRightRadius: BorderRadius['3xl'],
        padding: Spacing.xl,
        paddingBottom: Platform.OS === 'ios' ? 40 : Spacing.xl,
        ...Shadows.lg,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: Spacing.lg,
    },
    modalTitle: {
        fontSize: FontSize.lg,
        fontFamily: FontFamily.extraBold,
        color: Colors.textPrimary,
    },
    textInput: {
        backgroundColor: Colors.surface,
        borderRadius: BorderRadius.xl,
        borderWidth: 1,
        borderColor: Colors.border,
        padding: Spacing.md,
        fontSize: FontSize.md,
        fontFamily: FontFamily.medium,
        color: Colors.textPrimary,
        height: 100,
        textAlignVertical: 'top',
        marginBottom: Spacing.lg,
    },
    chipContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: Spacing.sm,
        marginBottom: Spacing.xl,
    },
    chip: {
        backgroundColor: Colors.surface,
        paddingHorizontal: Spacing.md,
        paddingVertical: Spacing.xs,
        borderRadius: BorderRadius.full,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    chipText: {
        fontSize: FontSize.xs,
        fontFamily: FontFamily.bold,
        color: Colors.textSecondary,
    },
    submitButton: {
        backgroundColor: Colors.primary,
        borderRadius: BorderRadius.xl,
        paddingVertical: Spacing.lg,
        alignItems: 'center',
        ...Shadows.glow,
    },
    submitButtonDisabled: {
        backgroundColor: Colors.border,
        elevation: 0,
        shadowOpacity: 0,
    },
    submitButtonText: {
        color: '#FFF',
        fontSize: FontSize.md,
        fontFamily: FontFamily.extraBold,
        letterSpacing: 1,
    },
    // Loading Overlay
    loadingOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(255,255,255,0.8)',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 100,
    },
    loadingContainer: {
        backgroundColor: Colors.surface,
        padding: Spacing.xl,
        borderRadius: BorderRadius['2xl'],
        alignItems: 'center',
        ...Shadows.lg,
    },
    loadingText: {
        marginTop: Spacing.md,
        fontFamily: FontFamily.bold,
        color: Colors.textPrimary,
        fontSize: FontSize.md,
    },
    infoBox: {
        flexDirection: 'row',
        backgroundColor: Colors.surface,
        padding: Spacing.md,
        borderRadius: BorderRadius.lg,
        alignItems: 'center',
    },
    infoIcon: {
        fontSize: 18,
        marginRight: Spacing.md,
    },
    infoText: {
        flex: 1,
        fontSize: FontSize.xs,
        color: Colors.textSecondary,
        lineHeight: 18,
    },
});
