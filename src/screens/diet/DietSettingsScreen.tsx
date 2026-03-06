import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    Alert,
    ActivityIndicator,
} from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { Colors, Spacing, BorderRadius, FontSize, FontWeight, Shadows } from '../../constants/theme';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ProfileStackParamList, DietSettings, ScoringModel } from '../../types';
import { supabase } from '../../services/supabase';
import { SCORING_MODELS } from '../../constants/scoringModels';
import { database } from '../../database';
import { DietSetting } from '../../database/models';
import { Q } from '@nozbe/watermelondb';

type Nav = NativeStackNavigationProp<ProfileStackParamList, 'DietSettings'>;

// --- Constants for Questionnaire ---

const HEALTH_GOALS = [
    {
        section: 'Weight & Body (Choose 1)',
        singleSelect: true,
        items: [
            { id: 'lose_weight', label: '🔥 Lose weight' },
            { id: 'build_muscle', label: '💪 Build muscle / Gain weight' },
            { id: 'maintain_weight', label: '⚖️ Maintain current weight' },
        ],
    },
    {
        section: 'Nutrition Quality',
        items: [
            { id: 'eat_whole_foods', label: '🥗 Eat more whole foods' },
            { id: 'avoid_processed', label: '🚫 Avoid processed / ultra-processed foods' },
            { id: 'eat_fruits_veggies', label: '🥦 Eat more fruits & vegetables' },
            { id: 'organic', label: '🌿 Organic / Non-GMO' },
            { id: 'home_cooked', label: '🏠 More home-cooked meals' },
            { id: 'balanced_macros', label: '📊 Balanced Macronutrients' },
        ],
    },
    {
        section: 'Specific Nutrients',
        items: [
            { id: 'reduce_sugar', label: '🍬 Reduce sugar intake' },
            { id: 'reduce_sodium', label: '🧂 Reduce sodium / salt' },
            { id: 'increase_protein', label: '🥩 Increase protein intake' },
            { id: 'increase_fiber', label: '🌾 Increase fiber intake' },
            { id: 'low_carb', label: '🍞 Low Carb / Keto-friendly' },
            { id: 'healthy_fats', label: '🥑 Increase healthy fats' },
            { id: 'hydration', label: '💧 Better hydration' },
        ],
    },
    {
        section: 'Wellness',
        items: [
            { id: 'improve_energy', label: '⚡ Improve energy levels' },
            { id: 'better_sleep', label: '😴 Better sleep quality' },
            { id: 'skin_health', label: '✨ Clearer skin' },
            { id: 'boost_immunity', label: '🛡️ Boost immunity' },
        ],
    },
];

const DIETARY_RESTRICTIONS = [
    { id: 'none', label: '✅ No restrictions' },
    { id: 'halal', label: '🕌 Must follow Halal' },
    { id: 'kosher', label: '✡️ Must follow Kosher' },
    { id: 'vegetarian', label: '🥬 Vegetarian (no meat)' },
    { id: 'vegan', label: '🌱 Vegan (no animal products)' },
    { id: 'no_seafood', label: '🐟 No seafood / shellfish' },
    { id: 'no_dairy', label: '🥛 No dairy (lactose-free)' },
    { id: 'no_gluten', label: '🌾 No gluten (celiac / intolerance)' },
    { id: 'no_nuts', label: '🥜 No nuts / peanuts' },
    { id: 'pescatarian', label: '🐟 Pescatarian' },
    { id: 'paleo', label: '🦕 Paleo' },
    { id: 'keto', label: '🥑 Keto' },
];

const STRICTNESS_LEVELS = [
    { id: 'relaxed', label: '😌 Relaxed', desc: 'Gentle nudges, no harsh penalties' },
    { id: 'balanced', label: '⚖️ Balanced', desc: 'Fair scoring with moderate penalties' },
    { id: 'strict', label: '🔥 Strict', desc: 'Zero tolerance for violations' },
];

const DEFAULT_SETTINGS: Partial<DietSettings> = {
    activeScoringModelId: 'balanced',
    strictMode: false,
    healthProfile: {
        age: null,
        gender: null,
        heightCm: null,
        weightKg: null,
        bmi: null,
        wellnessNotes: '',
    },
    sugarTargetG: 25,
    sodiumTargetMg: 2300,
    fiberTargetG: 25,
};

export default function DietSettingsScreen() {
    const navigation = useNavigation<Nav>();
    const { userProfile, user } = useAuth();

    const [activeModelId, setActiveModelId] = useState<string>('balanced');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [settingsDocId, setSettingsDocId] = useState<string | null>(null);

    // Custom Diet State
    const [showQuestionnaire, setShowQuestionnaire] = useState(false);
    const [currentStep, setCurrentStep] = useState(1);
    const TOTAL_STEPS = 4;

    const [customGoals, setCustomGoals] = useState<string[]>([]);
    const [customRestrictions, setCustomRestrictions] = useState<string[]>(['none']);
    const [customStrictness, setCustomStrictness] = useState<'relaxed' | 'balanced' | 'strict'>('balanced');
    const [healthProfile, setHealthProfile] = useState<any>({});

    useEffect(() => {
        if (!user) {return;}

        const fetchSettings = async () => {
            try {
                const { data, error } = await supabase
                    .from('diet_settings')
                    .select('*')
                    .eq('user_id', user.id)
                    .single();

                if (data) {
                    // Map snake_case to camelCase
                    // Note: Supabase returns data matching the schema (snake_case)
                    // We need to map it to our DietSettings type (camelCase)
                    // or update DietSettings type to match simpler
                    // For now, manual mapping:
                    const mappedSettings: DietSettings = {
                        ...DEFAULT_SETTINGS, // fallbacks
                        userId: data.user_id,
                        familyId: data.family_id,
                        activeScoringModelId: data.active_scoring_model_id,
                        strictMode: data.strict_mode,
                        healthProfile: data.health_profile,
                        dailyCalorieTarget: data.daily_calorie_target,
                        sugarTargetG: data.sugar_target_g ?? 25,
                        sodiumTargetMg: data.sodium_target_mg ?? 2300,
                        fiberTargetG: data.fiber_target_g ?? 25,
                        updatedAt: data.updated_at,
                        healthGoals: data.health_goals,
                        dietaryRestrictions: data.dietary_restrictions,
                        strictnessLevel: data.strictness_level,
                    };

                    setActiveModelId(mappedSettings.activeScoringModelId || 'balanced');
                    setSettingsDocId(data.id); // Assuming we need this for updates, but with Supabase upsert we usually just need user_id

                    if (mappedSettings.healthGoals) {setCustomGoals(mappedSettings.healthGoals);}
                    if (mappedSettings.dietaryRestrictions) {setCustomRestrictions(mappedSettings.dietaryRestrictions);}
                    if (mappedSettings.strictnessLevel) {setCustomStrictness(mappedSettings.strictnessLevel);}
                    if (data.health_profile) {setHealthProfile(data.health_profile);}
                }
            } catch (error) {
                console.error('Failed to load diet settings:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchSettings();
    }, [user]);

    const handleSelectModel = async (modelId: string) => {
        if (!user) {return;}

        if (modelId === 'custom') {
            setShowQuestionnaire(true);
            setCurrentStep(1);
            return;
        }

        setActiveModelId(modelId);
        await saveSettings(modelId);
    };

    const saveSettings = async (modelId: string, customData?: any) => {
        if (!user) {return;}
        setSaving(true);
        try {
            const updateData: any = {
                active_scoring_model_id: modelId,
                updated_at: new Date().toISOString(),
            };

            if (customData) {
                updateData.health_goals = customData.goals;
                updateData.dietary_restrictions = customData.restrictions;
                updateData.strictness_level = customData.strictness;
            }

            // Upsert based on user_id
            const { error } = await supabase.from('diet_settings').upsert({
                user_id: user.id,
                family_id: userProfile?.familyId || null,
                active_scoring_model_id: modelId,
                strict_mode: false,
                health_profile: healthProfile, // Merged existing
                sugar_target_g: 25,
                sodium_target_mg: 2300,
                fiber_target_g: 25,
                ...updateData,
            }, { onConflict: 'user_id' });

            if (error) {throw error;}

            // Also write to WatermelonDB so AnalysisContext can read it locally
            try {
                const settingsCollection = database.get<DietSetting>('diet_settings');
                const existingRecords = await settingsCollection.query(Q.where('user_id', user.id)).fetch();

                await database.write(async () => {
                    if (existingRecords.length > 0) {
                        await existingRecords[0].update(record => {
                            record.activeScoringModelId = modelId;
                        });
                    } else {
                        await settingsCollection.create(record => {
                            record.userId = user.id;
                            record.familyId = userProfile?.familyId || undefined;
                            record.activeScoringModelId = modelId;
                            record.sugarTargetG = 25;
                            record.sodiumTargetMg = 2300;
                            record.fiberTargetG = 25;
                        });
                    }
                });
                console.log('[DietSettings] WatermelonDB updated with model:', modelId);
            } catch (dbError) {
                console.warn('[DietSettings] Failed to update WatermelonDB:', dbError);
            }

            if (modelId === 'custom') {
                setActiveModelId('custom');
                setShowQuestionnaire(false);
                setCurrentStep(1);
            }
        } catch (error) {
            console.error('Failed to save settings:', error);
            Alert.alert('Error', 'Failed to save settings. Please try again.');
        } finally {
            setSaving(false);
        }
    };

    const handleNextStep = () => {
        if (currentStep === 1) {
            // Validate Step 1: Must select a primary goal
            const primaryGoals = HEALTH_GOALS[0].items.map(i => i.id);
            const hasPrimary = customGoals.some(g => primaryGoals.includes(g));
            if (!hasPrimary) {
                Alert.alert('Required', 'Please select a primary health goal.');
                return;
            }
        }

        if (currentStep < TOTAL_STEPS) {
            setCurrentStep(prev => prev + 1);
        } else {
            handleSaveQuestionnaire();
        }
    };

    const handlePrevStep = () => {
        if (currentStep > 1) {
            setCurrentStep(prev => prev - 1);
        } else {
            setShowQuestionnaire(false);
        }
    };

    const handleSaveQuestionnaire = () => {
        saveSettings('custom', {
            goals: customGoals,
            restrictions: customRestrictions,
            strictness: customStrictness,
        });
    };

    const toggleGoal = (id: string, section: typeof HEALTH_GOALS[0]) => {
        if (section.singleSelect) {
            // Single Select Logic (e.g. Weight & Body)
            const sectionIds = section.items.map(i => i.id);
            // Remove any other items from this section
            const otherGoals = customGoals.filter(g => !sectionIds.includes(g));

            // Allow deselecting if clicking the same one? Using standard radio behavior:
            // Usually radio buttons can't be deselected once one is picked.
            // But this is "custom", maybe they don't want any weight goal?
            // "Choose 1" suggests mandatory. I'll enforce 1.
            // Actually, let's just swap.
            setCustomGoals([...otherGoals, id]);
        } else {
            // Multi Select Logic
            setCustomGoals(prev =>
                prev.includes(id) ? prev.filter(g => g !== id) : [...prev, id]
            );
        }
    };

    const toggleRestriction = (id: string) => {
        // Single Select Logic for Restrictions
        // If clicking the already selected one, allow deselect?
        // Or "Choose 1" including "None"?
        // "None" is an option. So we just swap.
        setCustomRestrictions([id]);
    };

    if (loading) {
        return (
            <View style={[styles.container, styles.centered]}>
                <ActivityIndicator size="large" color={Colors.primary} />
            </View>
        );
    }

    if (showQuestionnaire) {
        return (
            <View style={styles.container}>
                {/* Wizard Header */}
                <View style={styles.header}>
                    <TouchableOpacity onPress={handlePrevStep} style={styles.backButton}>
                        <Text style={styles.backText}>‹</Text>
                    </TouchableOpacity>
                    <View style={{ flex: 1, alignItems: 'center' }}>
                        <Text style={styles.stepIndicator}>Step {currentStep} of {TOTAL_STEPS}</Text>
                        <Text style={styles.headerTitleSmall}>Custom Plan</Text>
                    </View>
                    <View style={{ width: 40 }} />
                </View>

                {/* Progress Bar */}
                <View style={styles.progressBarContainer}>
                    <View style={[styles.progressBarFill, { width: `${(currentStep / TOTAL_STEPS) * 100}%` }]} />
                </View>

                <ScrollView contentContainerStyle={styles.questionnaireContent} showsVerticalScrollIndicator={false}>

                    {/* STEP 1: Primary Goal */}
                    {currentStep === 1 && (
                        <View>
                            <Text style={styles.stepTitle}>What is your primary goal?</Text>
                            <Text style={styles.stepSubtitle}>We'll use this to set your base calorie and macro targets.</Text>

                            <View style={styles.goalSection}>
                                {HEALTH_GOALS[0].items.map(item => (
                                    <TouchableOpacity
                                        key={item.id}
                                        style={[styles.optionCard, customGoals.includes(item.id) && styles.optionCardSelected]}
                                        onPress={() => toggleGoal(item.id, HEALTH_GOALS[0])}
                                    >
                                        <Text style={styles.optionEmoji}>{item.label.split(' ')[0]}</Text>
                                        <Text style={[styles.optionCardTitle, customGoals.includes(item.id) && styles.optionTextSelected]}>
                                            {item.label.substring(item.label.indexOf(' ') + 1)}
                                        </Text>
                                        {customGoals.includes(item.id) && <View style={styles.radioSelected} />}
                                    </TouchableOpacity>
                                ))}
                            </View>
                        </View>
                    )}

                    {/* STEP 2: Secondary Goals */}
                    {currentStep === 2 && (
                        <View>
                            <Text style={styles.stepTitle}>What else do you care about?</Text>
                            <Text style={styles.stepSubtitle}>Select as many as you like to fine-tune your scoring.</Text>

                            {HEALTH_GOALS.slice(1).map((section, idx) => (
                                <View key={idx} style={styles.goalSection}>
                                    <Text style={styles.sectionHeader}>{section.section}</Text>
                                    <View style={styles.chipContainer}>
                                        {section.items.map(item => (
                                            <TouchableOpacity
                                                key={item.id}
                                                style={[styles.chip, customGoals.includes(item.id) && styles.chipSelected]}
                                                onPress={() => toggleGoal(item.id, section)}
                                            >
                                                <Text style={[styles.chipText, customGoals.includes(item.id) && styles.chipTextSelected]}>
                                                    {item.label}
                                                </Text>
                                            </TouchableOpacity>
                                        ))}
                                    </View>
                                </View>
                            ))}
                        </View>
                    )}

                    {/* STEP 3: Restrictions */}
                    {currentStep === 3 && (
                        <View>
                            <Text style={styles.stepTitle}>Any dietary restrictions?</Text>
                            <Text style={styles.stepSubtitle}>We'll help you avoid foods that don't fit your needs.</Text>

                            <View style={styles.goalSection}>
                                {DIETARY_RESTRICTIONS.map(item => (
                                    <TouchableOpacity
                                        key={item.id}
                                        style={[styles.optionRow, customRestrictions.includes(item.id) && styles.optionSelected]}
                                        onPress={() => toggleRestriction(item.id)}
                                    >
                                        <Text style={[styles.optionText, customRestrictions.includes(item.id) && styles.optionTextSelected]}>
                                            {item.label}
                                        </Text>
                                        {customRestrictions.includes(item.id) && <Text style={styles.checkmark}>✓</Text>}
                                    </TouchableOpacity>
                                ))}
                            </View>
                        </View>
                    )}

                    {/* STEP 4: Review & Settings */}
                    {currentStep === 4 && (
                        <View>
                            <Text style={styles.stepTitle}>Review your plan</Text>
                            <Text style={styles.stepSubtitle}>Adjust strictness and save your custom plan.</Text>

                            <View style={styles.summaryCard}>
                                <Text style={styles.summaryLabel}>GOALS</Text>
                                <View style={styles.summaryTags}>
                                    {customGoals.length > 0 ? customGoals.map(gId => {
                                        // Find label
                                        let label = gId;
                                        HEALTH_GOALS.forEach(s => s.items.forEach(i => { if (i.id === gId) {label = i.label;} }));
                                        return (
                                            <View key={gId} style={styles.summaryTag}>
                                                <Text style={styles.summaryTagText}>{label}</Text>
                                            </View>
                                        );
                                    }) : <Text style={styles.summaryEmpty}>None selected</Text>}
                                </View>
                                <TouchableOpacity onPress={() => setCurrentStep(1)} style={styles.editLink}>
                                    <Text style={styles.editLinkText}>Edit</Text>
                                </TouchableOpacity>
                            </View>

                            <View style={styles.summaryCard}>
                                <Text style={styles.summaryLabel}>RESTRICTIONS</Text>
                                <View style={styles.summaryTags}>
                                    {customRestrictions.map(rId => {
                                        const label = DIETARY_RESTRICTIONS.find(r => r.id === rId)?.label || rId;
                                        return (
                                            <View key={rId} style={styles.summaryTag}>
                                                <Text style={styles.summaryTagText}>{label}</Text>
                                            </View>
                                        );
                                    })}
                                </View>
                                <TouchableOpacity onPress={() => setCurrentStep(3)} style={styles.editLink}>
                                    <Text style={styles.editLinkText}>Edit</Text>
                                </TouchableOpacity>
                            </View>

                            <Text style={[styles.sectionTitle, { marginTop: Spacing.xl }]}>How strict should we be?</Text>
                            <View style={styles.goalSection}>
                                {STRICTNESS_LEVELS.map(item => (
                                    <TouchableOpacity
                                        key={item.id}
                                        style={[styles.optionRow, customStrictness === item.id && styles.optionSelected]}
                                        onPress={() => setCustomStrictness(item.id as any)}
                                    >
                                        <View>
                                            <Text style={[styles.optionText, customStrictness === item.id && styles.optionTextSelected]}>
                                                {item.label}
                                            </Text>
                                            <Text style={styles.optionDesc}>{item.desc}</Text>
                                        </View>
                                        {customStrictness === item.id && <Text style={styles.checkmark}>✓</Text>}
                                    </TouchableOpacity>
                                ))}
                            </View>
                        </View>
                    )}
                </ScrollView>

                {/* Footer Actions */}
                <View style={styles.wizardFooter}>
                    <TouchableOpacity
                        style={[styles.saveButton, saving && { opacity: 0.7 }]}
                        onPress={handleNextStep}
                        disabled={saving}
                    >
                        {saving ? (
                            <ActivityIndicator color="#FFF" />
                        ) : (
                            <Text style={styles.saveButtonText}>
                                {currentStep === TOTAL_STEPS ? 'Save Custom Plan' : 'Next'}
                            </Text>
                        )}
                    </TouchableOpacity>
                </View>
            </View>
        );
    }

    return (
        <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                    <Text style={styles.backText}>‹</Text>
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Diet Scoring Model</Text>
            </View>

            <Text style={styles.description}>
                Choose how we evaluate your meals. Each model weighs nutrients differently based on your dietary goals.
            </Text>

            {SCORING_MODELS.map((model) => {
                const isActive = activeModelId === model.id;
                return (
                    <TouchableOpacity
                        key={model.id}
                        style={[styles.modelCard, isActive && styles.modelCardActive]}
                        onPress={() => handleSelectModel(model.id)}
                        activeOpacity={0.7}
                    >
                        <View style={styles.modelHeader}>
                            <View style={[styles.iconBg, { backgroundColor: model.iconBgColor }]}>
                                <Text style={styles.icon}>{model.icon}</Text>
                            </View>
                            <View style={styles.modelInfo}>
                                <Text style={styles.modelName}>{model.name}</Text>
                                <Text style={styles.modelSubtitle}>{model.subtitle}</Text>
                            </View>
                            <View style={[styles.radio, isActive && styles.radioActive]}>
                                {isActive && <View style={styles.radioDot} />}
                            </View>
                        </View>

                        {isActive && (
                            <View style={styles.impactSection}>
                                {model.id === 'custom' ? (
                                    <View>
                                        <Text style={styles.customSummary}>
                                            Goals: {customGoals.length} selected{'\n'}
                                            Restrictions: {customRestrictions[0] === 'none' ? 'None' : customRestrictions[0]}{'\n'}
                                            Strictness: {customStrictness.charAt(0).toUpperCase() + customStrictness.slice(1)}
                                        </Text>
                                        <TouchableOpacity
                                            style={styles.editButton}
                                            onPress={() => {
                                                setShowQuestionnaire(true);
                                                setCurrentStep(1);
                                            }}
                                        >
                                            <Text style={styles.editButtonText}>Edit Custom Plan</Text>
                                            <Text style={styles.editArrow}>→</Text>
                                        </TouchableOpacity>
                                    </View>
                                ) : (
                                    model.scoringImpact.map((impact, idx) => (
                                        <View key={idx} style={styles.impactRow}>
                                            <View style={[styles.impactDot, { backgroundColor: impact.color }]} />
                                            <Text style={styles.impactLabel}>{impact.label}</Text>
                                            <Text style={[styles.impactBadge, { color: impact.color }]}>
                                                {impact.impact}
                                            </Text>
                                        </View>
                                    ))
                                )}
                                <Text style={styles.infoNote}>{model.infoNote}</Text>
                            </View>
                        )}
                    </TouchableOpacity>
                );
            })}

            {saving && !showQuestionnaire && (
                <View style={styles.savingOverlay}>
                    <ActivityIndicator size="small" color={Colors.primary} />
                    <Text style={styles.savingText}>Saving...</Text>
                </View>
            )}

            <View style={{ height: 40 }} />
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.background },
    scrollContent: { paddingBottom: 40 },
    questionnaireContent: { padding: Spacing.xl, paddingBottom: 60 },
    centered: { justifyContent: 'center', alignItems: 'center' },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: Spacing.xl,
        paddingTop: 60,
        paddingBottom: Spacing.lg,
    },
    backButton: {
        marginRight: Spacing.md,
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: Colors.surface,
        justifyContent: 'center',
        alignItems: 'center',
        ...Shadows.sm,
    },
    backText: {
        fontSize: 28,
        color: Colors.textPrimary,
        marginTop: -2,
    },
    headerTitle: {
        fontSize: FontSize.xxl,
        fontWeight: FontWeight.extraBold,
        color: Colors.textPrimary,
    },
    description: {
        fontSize: FontSize.sm,
        color: Colors.textSecondary,
        marginHorizontal: Spacing.xl,
        marginBottom: Spacing.xl,
        lineHeight: 20,
    },
    modelCard: {
        backgroundColor: Colors.surface,
        borderRadius: 20,
        padding: Spacing.lg,
        marginHorizontal: Spacing.xl,
        marginBottom: Spacing.md,
        borderWidth: 2,
        borderColor: 'transparent',
        ...Shadows.sm,
    },
    modelCardActive: {
        borderColor: Colors.primary,
        ...Shadows.md,
    },
    modelHeader: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    iconBg: {
        width: 48,
        height: 48,
        borderRadius: 24,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: Spacing.md,
    },
    icon: {
        fontSize: 24,
    },
    modelInfo: {
        flex: 1,
    },
    modelName: {
        fontSize: FontSize.md,
        fontWeight: FontWeight.bold,
        color: Colors.textPrimary,
    },
    modelSubtitle: {
        fontSize: FontSize.xs,
        color: Colors.textSecondary,
        marginTop: 2,
    },
    radio: {
        width: 22,
        height: 22,
        borderRadius: 11,
        borderWidth: 2,
        borderColor: Colors.border,
        justifyContent: 'center',
        alignItems: 'center',
    },
    radioActive: {
        borderColor: Colors.primary,
    },
    radioDot: {
        width: 12,
        height: 12,
        borderRadius: 6,
        backgroundColor: Colors.primary,
    },
    impactSection: {
        marginTop: Spacing.md,
        paddingTop: Spacing.md,
        borderTopWidth: 1,
        borderTopColor: Colors.border,
    },
    impactRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: Spacing.sm,
    },
    impactDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        marginRight: Spacing.sm,
    },
    impactLabel: {
        flex: 1,
        fontSize: FontSize.sm,
        color: Colors.textPrimary,
    },
    impactBadge: {
        fontSize: FontSize.xs,
        fontWeight: FontWeight.bold,
    },
    infoNote: {
        fontSize: FontSize.xs,
        color: Colors.textMuted,
        fontStyle: 'italic',
        marginTop: Spacing.sm,
    },
    savingOverlay: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: Spacing.md,
    },
    savingText: {
        marginLeft: Spacing.sm,
        fontSize: FontSize.sm,
        color: Colors.textSecondary,
    },
    // New Styles
    sectionTitle: {
        fontSize: FontSize.lg,
        fontWeight: '800',
        color: Colors.textPrimary,
        marginTop: Spacing.lg,
        marginBottom: Spacing.md,
    },
    subTitle: {
        fontSize: FontSize.sm,
        fontWeight: 'bold',
        color: Colors.textSecondary,
        marginTop: Spacing.sm,
        marginBottom: Spacing.xs,
    },
    goalSection: {
        marginBottom: Spacing.md,
    },
    optionRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: Colors.surface,
        padding: Spacing.md,
        borderRadius: BorderRadius.md,
        marginBottom: Spacing.sm,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    optionSelected: {
        borderColor: Colors.primary,
        backgroundColor: Colors.primary + '10',
    },
    optionText: {
        fontSize: FontSize.md,
        color: Colors.textPrimary,
    },
    optionTextSelected: {
        fontWeight: 'bold',
        color: Colors.primaryDark,
    },
    optionDesc: {
        fontSize: FontSize.xs,
        color: Colors.textSecondary,
        marginTop: 2,
    },
    checkmark: {
        color: Colors.primary,
        fontWeight: 'bold',
        fontSize: FontSize.lg,
    },
    divider: {
        height: 1,
        backgroundColor: Colors.border,
        marginVertical: Spacing.md,
    },
    saveButton: {
        backgroundColor: Colors.primary,
        padding: Spacing.lg,
        borderRadius: BorderRadius.full,
        alignItems: 'center',
        marginTop: Spacing.xl,
        ...Shadows.md,
    },
    saveButtonText: {
        color: '#FFF',
        fontSize: FontSize.lg,
        fontWeight: 'bold',
    },
    customSummary: {
        fontSize: FontSize.sm,
        color: Colors.textSecondary,
        lineHeight: 20,
        marginBottom: Spacing.md,
    },
    editButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: Colors.surface,
        borderWidth: 1,
        borderColor: Colors.primary,
        padding: Spacing.sm,
        borderRadius: BorderRadius.full,
    },
    editButtonText: {
        color: Colors.primary,
        fontWeight: 'bold',
        fontSize: FontSize.sm,
    },
    editArrow: {
        color: Colors.primary,
        fontSize: FontSize.lg,
        marginLeft: Spacing.xs,
        marginTop: -2,
    },
    // Wizard Styles
    stepIndicator: {
        fontSize: FontSize.xs,
        color: Colors.textSecondary,
        fontWeight: 'bold',
        textTransform: 'uppercase',
        letterSpacing: 1,
    },
    headerTitleSmall: {
        fontSize: FontSize.lg,
        fontWeight: FontWeight.extraBold,
        color: Colors.textPrimary,
    },
    progressBarContainer: {
        height: 6,
        backgroundColor: Colors.surface,
        flexDirection: 'row',
        zIndex: 10,
    },
    progressBarFill: {
        height: '100%',
        backgroundColor: Colors.primary,
        borderTopRightRadius: 3,
        borderBottomRightRadius: 3,
    },
    stepTitle: {
        fontSize: 28,
        fontWeight: '800',
        color: Colors.textPrimary,
        marginTop: Spacing.md,
        textAlign: 'center',
    },
    stepSubtitle: {
        fontSize: FontSize.md,
        color: Colors.textSecondary,
        marginTop: Spacing.sm,
        marginBottom: Spacing.xl,
        textAlign: 'center',
        lineHeight: 22,
        paddingHorizontal: Spacing.lg,
    },
    optionCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.surface,
        padding: Spacing.lg,
        borderRadius: BorderRadius.xl,
        marginBottom: Spacing.md,
        borderWidth: 1,
        borderColor: Colors.border,
        ...Shadows.sm,
    },
    optionCardSelected: {
        borderColor: Colors.primary,
        backgroundColor: Colors.primary + '08', // Very light tint
    },
    optionEmoji: {
        fontSize: 32,
        marginRight: Spacing.md,
    },
    optionCardTitle: {
        flex: 1,
        fontSize: FontSize.lg,
        fontWeight: '600',
        color: Colors.textPrimary,
    },
    radioSelected: {
        width: 24,
        height: 24,
        borderRadius: 12,
        backgroundColor: Colors.primary,
        borderWidth: 4,
        borderColor: Colors.surfaceLight,
        ...Shadows.sm,
    },
    chipContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: Spacing.sm,
    },
    chip: {
        paddingHorizontal: Spacing.md,
        paddingVertical: Spacing.sm,
        backgroundColor: Colors.surface,
        borderRadius: BorderRadius.full,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    chipSelected: {
        backgroundColor: Colors.primary,
        borderColor: Colors.primary,
    },
    chipText: {
        fontSize: FontSize.sm,
        color: Colors.textSecondary,
        fontWeight: '600',
    },
    chipTextSelected: {
        color: Colors.textInverted,
    },
    sectionHeader: {
        fontSize: FontSize.sm,
        fontWeight: 'bold',
        color: Colors.textSecondary,
        marginBottom: Spacing.sm,
        marginTop: Spacing.md,
        textTransform: 'uppercase',
    },
    summaryCard: {
        backgroundColor: Colors.surface,
        borderRadius: BorderRadius.lg,
        padding: Spacing.lg,
        marginBottom: Spacing.md,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    summaryLabel: {
        fontSize: FontSize.xs,
        fontWeight: 'bold',
        color: Colors.textSecondary,
        marginBottom: Spacing.sm,
        letterSpacing: 1,
    },
    summaryTags: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 6,
    },
    summaryTag: {
        backgroundColor: Colors.surfaceLight,
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 4,
    },
    summaryTagText: {
        fontSize: FontSize.xs,
        color: Colors.textPrimary,
    },
    summaryEmpty: {
        fontSize: FontSize.sm,
        color: Colors.textMuted,
        fontStyle: 'italic',
    },
    editLink: {
        position: 'absolute',
        top: Spacing.md,
        right: Spacing.md,
    },
    editLinkText: {
        fontSize: FontSize.sm,
        color: Colors.primary,
        fontWeight: 'bold',
    },
    wizardFooter: {
        padding: Spacing.lg,
        backgroundColor: Colors.surface,
        borderTopWidth: 1,
        borderTopColor: Colors.border,
        ...Shadows.lg,
    },
});
