import React, { useState, useMemo, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    Alert,
    ActivityIndicator,
    ScrollView,
    KeyboardAvoidingView,
    Platform,
    Share,
    StatusBar,
    TextInput,
    Linking,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../context/AuthContext';
import { useFamily } from '../../context/FamilyContext';
import { Colors, Spacing, FontSize, FontWeight, BorderRadius, Shadows, FontFamily } from '../../constants/theme';
import { supabase } from '../../services/supabase';
import { SCORING_MODELS } from '../../constants/scoringModels';
import * as Clipboard from 'expo-clipboard';
import { database } from '../../database';
import { DietSetting } from '../../database/models';
import { Q } from '@nozbe/watermelondb';
import { calculateBMR, calculateTDEE, calculateMacroTargets } from '../../utils/nutrition';
import { ActivityLevel } from '../../types';
import { AppButton } from '../../components/common/AppButton';
import { AppInput } from '../../components/common/AppInput';
import { ScreenHeader } from '../../components/common/ScreenHeader';
import { AppCard } from '../../components/common/AppCard';
import Animated, { FadeInRight, FadeInLeft, FadeOutLeft, FadeOutRight, Layout } from 'react-native-reanimated';
import Icon from 'react-native-vector-icons/Ionicons';

// --- Constants ---
const TOTAL_STEPS = 3;

// Reused from DietSettingsScreen (should be centralized in a constants file ideally, but duplicating for now as per plan to minimal file changes)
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
    { id: 'gluten_free', label: '🌾 Gluten-free' },
    { id: 'dairy_free', label: '🥛 Dairy-free' },
    { id: 'nut_free', label: '🥜 Nut-free' },
];

const STRICTNESS_LEVELS = [
    { id: 'relaxed', label: '😌 Relaxed', desc: 'Gentle nudges, no harsh penalties' },
    { id: 'balanced', label: '⚖️ Balanced', desc: 'Fair scoring with moderate penalties' },
    { id: 'strict', label: '🔥 Strict', desc: 'Zero tolerance for violations' },
];

export default function OnboardingScreen() {
    const { user, userProfile, updateProfile } = useAuth();
    const { joinFamily } = useFamily();
    const insets = useSafeAreaInsets();
    const [step, setStep] = useState(1);
    const [loading, setLoading] = useState(false);

    // --- Step 1: Personal Details State ---
    const [displayName, setDisplayName] = useState('');
    const [age, setAge] = useState('');
    const [gender, setGender] = useState<'male' | 'female' | null>(null);
    const [height, setHeight] = useState(''); // cm
    const [weight, setWeight] = useState(''); // kg
    const [activityLevel, setActivityLevel] = useState<ActivityLevel>('moderate');

    // --- Step 2: Diet Model State ---
    const [activeModelId, setActiveModelId] = useState<string>('balanced');
    const [showQuestionnaire, setShowQuestionnaire] = useState(false);

    // Custom Plan Wizard State
    const [wizardStep, setWizardStep] = useState(1);
    const WIZARD_STEPS = 4;

    const [customGoals, setCustomGoals] = useState<string[]>([]);
    const [customRestrictions, setCustomRestrictions] = useState<string[]>(['none']);
    const [customStrictness, setCustomStrictness] = useState<'relaxed' | 'balanced' | 'strict'>('balanced');


    // --- Step 3: Family State ---
    const [joinCode, setJoinCode] = useState('');
    const [joining, setJoining] = useState(false);
    const [isAgreed, setIsAgreed] = useState(false);

    // Initialize display name
    useEffect(() => {
        if (userProfile?.displayName) {
            setDisplayName(userProfile.displayName);
        }
    }, [userProfile]);

    const bmi = useMemo(() => {
        const h = parseFloat(height);
        const w = parseFloat(weight);
        if (!h || !w || h <= 0) {return null;}
        return (w / ((h / 100) * (h / 100))).toFixed(1);
    }, [height, weight]);

    // --- Handlers ---

    const handleNext = async () => {
        if (step === 1) {
            if (!displayName.trim()) {
                Alert.alert('Required', 'Please enter your name.');
                return;
            }
            if (!isAgreed) {
                Alert.alert('Agreement Required', 'Please read and agree to the Privacy Policy and Terms of Service to continue.');
                return;
            }
            if (!age || !height || !weight || !gender) {
                Alert.alert('Required', 'Please complete all fields to get your personalized score.');
                return;
            }

            // Save Personal Details
            setLoading(true);
            try {
                // Calculate Health Metrics & Targets
                const healthProfile = {
                    age: parseInt(age),
                    gender,
                    heightCm: parseFloat(height),
                    weightKg: parseFloat(weight),
                    bmi: bmi ? parseFloat(bmi) : null,
                    activityLevel,
                    wellnessNotes: '',
                };

                // Auto-calculate targets
                const bmr = calculateBMR(healthProfile.weightKg, healthProfile.heightCm, healthProfile.age, healthProfile.gender!);
                const tdee = calculateTDEE(bmr, activityLevel);
                const macros = calculateMacroTargets(healthProfile.weightKg, tdee);

                await supabase.from('diet_settings').upsert({
                    user_id: user?.id,
                    health_profile: healthProfile,
                    updated_at: new Date().toISOString(),
                    // Defaults + Auto-calculated
                    active_scoring_model_id: 'balanced',
                    strict_mode: false,
                    daily_calorie_target: macros.calories,
                    protein_target_g: macros.protein,
                    fat_target_g: macros.fat,
                    carb_target_g: macros.carbs,
                    sugar_target_g: 25,
                    sodium_target_mg: 2300,
                    fiber_target_g: 25,

                }, { onConflict: 'user_id' });

                // Also update display name if changed
                if (displayName !== userProfile?.displayName) {
                    await updateProfile({ displayName });
                }

                setStep(2);
            } catch (error) {
                console.error('Step 1 Save Error:', error);
                Alert.alert('Error', 'Failed to save details. Please try again.');
            } finally {
                setLoading(false);
            }

        } else if (step === 2) {
            // Save Diet Model
            setLoading(true);
            try {
                const updateData: any = {
                    active_scoring_model_id: activeModelId,
                    updated_at: new Date().toISOString(),
                };

                if (activeModelId === 'custom') {
                    if (customGoals.length === 0) {
                        Alert.alert('Required', 'Please select at least one health goal for your custom plan.');
                        setLoading(false);
                        return;
                    }
                    updateData.health_goals = customGoals;
                    updateData.dietary_restrictions = customRestrictions;
                    updateData.strictness_level = customStrictness;
                }

                const { error } = await supabase.from('diet_settings').upsert({
                    user_id: user?.id,
                    ...updateData,
                }, { onConflict: 'user_id' });

                if (error) {throw error;}

                // Sync to WatermelonDB for local access (Basic effort sync)
                try {
                    const settingsCollection = database.get<DietSetting>('diet_settings');
                    const existingRecords = await settingsCollection.query(Q.where('user_id', user!.id)).fetch();

                    await database.write(async () => {
                        if (existingRecords.length > 0) {
                            await existingRecords[0].update(record => {
                                record.activeScoringModelId = activeModelId;
                            });
                        } else {
                            await settingsCollection.create(record => {
                                record.userId = user!.id;
                                record.activeScoringModelId = activeModelId;
                                record.sugarTargetG = 25;
                                record.sodiumTargetMg = 2300;
                                record.fiberTargetG = 25;
                            });
                        }
                    });
                } catch (dbError) {
                    console.log('WatermelonDB sync skipped/failed', dbError);
                }

                setStep(3);
            } catch (error) {
                console.error('Step 2 Save Error:', error);
                Alert.alert('Error', 'Failed to save plan.');
            } finally {
                setLoading(false);
            }
        } else if (step === 3) {
            // Finish
            setLoading(true);
            try {
                await updateProfile({ hasCompletedOnboarding: true });
            } catch (error) {
                Alert.alert('Error', 'Failed to complete setup.');
            } finally {
                setLoading(false);
            }
        }
    };

    const handleBack = () => {
        if (showQuestionnaire) {
            setShowQuestionnaire(false);
            return;
        }
        if (step > 1) {setStep(step - 1);}
    };

    const handleJoinFamily = async () => {
        if (!joinCode.trim()) {
            Alert.alert('Enter Code', 'Please enter a valid invite code.');
            return;
        }
        setJoining(true);
        try {
            await joinFamily(joinCode.trim());
            Alert.alert('Success', 'You joined the family!');
            await updateProfile({ hasCompletedOnboarding: true });
        } catch (error: any) {
            Alert.alert('Error', error.message || 'Failed to join family.');
            setJoining(false);
        }
    };

    const handleCopyCode = async () => {
        if (userProfile?.inviteCode) {
            await Clipboard.setStringAsync(userProfile.inviteCode);
            Alert.alert('Copied!', 'Invite code copied to clipboard.');
        }
    };

    const handleShareCode = async () => {
        if (userProfile?.inviteCode) {
            try {
                await Share.share({
                    message: `Join my family on Carelysis! My invite code is: ${userProfile.inviteCode}`,
                });
            } catch { }
        }
    };

    // --- Custom Diet Questionnaire Logic ---
    const toggleGoal = (id: string, section: any) => {
        if (section.singleSelect) {
            const sectionIds = section.items.map((i: any) => i.id);
            const otherGoals = customGoals.filter(g => !sectionIds.includes(g));
            setCustomGoals([...otherGoals, id]);
        } else {
            setCustomGoals(prev => prev.includes(id) ? prev.filter(g => g !== id) : [...prev, id]);
        }
    };

    const toggleRestriction = (id: string) => {
        if (id === 'none') {
            setCustomRestrictions(['none']);
        } else {
            const newRestrictions = customRestrictions.filter(r => r !== 'none');
            if (customRestrictions.includes(id)) {
                const remaining = newRestrictions.filter(r => r !== id);
                setCustomRestrictions(remaining.length ? remaining : ['none']);
            } else {
                setCustomRestrictions([...newRestrictions, id]);
            }
        }
    };

    // --- Render Components ---

    const renderStepIndicator = () => (
        <View style={styles.stepsContainer}>
            {[1, 2, 3].map((s) => (
                <View key={s} style={[styles.stepDot, s <= step && styles.stepDotActive, s === step && styles.stepDotCurrent]} />
            ))}
        </View>
    );

    const renderStep1 = () => (
        <ScrollView contentContainerStyle={styles.stepContent} showsVerticalScrollIndicator={false}>
            <View style={styles.heroSection}>
                <Text style={styles.heroEmoji}>👋</Text>
                <Text style={styles.stepTitle}>Tell us about you</Text>
                <Text style={styles.stepSubtitle}>
                    We use these details to calculate your personalized health score and nutritional needs.
                </Text>
            </View>

            <AppCard padding={Spacing.lg}>
                <AppInput
                    label="Display Name"
                    placeholder="Your Name"
                    value={displayName}
                    onChangeText={setDisplayName}
                    leftIcon="person-outline"
                />

                <View style={styles.row}>
                    <View style={[styles.col, { marginRight: Spacing.md }]}>
                        <AppInput
                            label="Age"
                            placeholder="Age"
                            value={age}
                            onChangeText={setAge}
                            keyboardType="number-pad"
                            maxLength={3}
                        />
                    </View>
                    <View style={styles.col}>
                        <Text style={styles.label}>Gender</Text>
                        <View style={styles.toggleRow}>
                            <TouchableOpacity
                                style={[styles.toggleBtn, gender === 'male' && styles.toggleBtnActive]}
                                onPress={() => setGender('male')}
                            >
                                <Text style={[styles.toggleText, gender === 'male' && styles.toggleTextActive]}>M</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.toggleBtn, gender === 'female' && styles.toggleBtnActive]}
                                onPress={() => setGender('female')}
                            >
                                <Text style={[styles.toggleText, gender === 'female' && styles.toggleTextActive]}>F</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>

                <View style={styles.row}>
                    <View style={[styles.col, { marginRight: Spacing.md }]}>
                        <AppInput
                            label="Height (cm)"
                            placeholder="cm"
                            value={height}
                            onChangeText={setHeight}
                            keyboardType="number-pad"
                            maxLength={3}
                        />
                    </View>
                    <View style={styles.col}>
                        <AppInput
                            label="Weight (kg)"
                            placeholder="kg"
                            value={weight}
                            onChangeText={setWeight}
                            keyboardType="number-pad"
                            maxLength={3}
                        />
                    </View>
                </View>

                <View style={styles.section}>
                    <Text style={[styles.label, { marginTop: Spacing.sm }]}>Activity Level</Text>
                    <Text style={styles.helperText}>Used to calculate your daily calorie & macro targets.</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsScroll}>
                        {(['sedentary', 'light', 'moderate', 'active', 'very_active'] as ActivityLevel[]).map((level) => (
                            <TouchableOpacity
                                key={level}
                                style={[
                                    styles.chip,
                                    activityLevel === level && styles.chipSelected,
                                ]}
                                onPress={() => setActivityLevel(level)}
                            >
                                <Text style={[
                                    styles.chipText,
                                    activityLevel === level && styles.chipTextSelected,
                                ]}>
                                    {level.replace('_', ' ')}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </ScrollView>
                </View>

                {bmi && (
                    <View style={styles.bmiContainer}>
                        <Text style={styles.bmiLabel}>Your Estimated BMI</Text>
                        <Text style={styles.bmiValue}>{bmi}</Text>
                    </View>
                )}

                <View style={[styles.section, { marginTop: Spacing.md }]}>
                    <TouchableOpacity
                        style={styles.consentRow}
                        onPress={() => setIsAgreed(!isAgreed)}
                        activeOpacity={0.7}
                    >
                        <View style={[styles.checkbox, isAgreed && styles.checkboxActive]}>
                            {isAgreed && <Icon name="checkmark" size={16} color="#FFF" />}
                        </View>
                        <Text style={styles.consentText}>
                            I agree to the{' '}
                            <Text style={styles.linkText} onPress={() => Linking.openURL('https://carelysis.tech/privacy-policy')}>Privacy Policy</Text>
                            {' '}and{' '}
                            <Text style={styles.linkText} onPress={() => Linking.openURL('https://carelysis.tech/terms')}>Terms of Service</Text>.
                        </Text>
                    </TouchableOpacity>
                </View>
            </AppCard>
            <View style={{ height: 100 }} />
        </ScrollView>
    );

    const handleNextWizardStep = () => {
        if (wizardStep < WIZARD_STEPS) {
            setWizardStep(prev => prev + 1);
        } else {
            // Save/Close
            setShowQuestionnaire(false);
        }
    };

    const handlePrevWizardStep = () => {
        if (wizardStep > 1) {
            setWizardStep(prev => prev - 1);
        } else {
            setShowQuestionnaire(false);
        }
    };

    const renderQuestionnaire = () => (
        <View style={styles.wizardContainer}>
            {/* Wizard Header */}
            <View style={styles.wizardHeader}>
                <TouchableOpacity onPress={handlePrevWizardStep} style={styles.wizardBackBtn}>
                    <Text style={styles.wizardBackText}>‹</Text>
                </TouchableOpacity>
                <View style={{ flex: 1, alignItems: 'center' }}>
                    <Text style={styles.wizardStepIndicator}>Step {wizardStep} of {WIZARD_STEPS}</Text>
                    <Text style={styles.wizardTitleSmall}>Custom Plan</Text>
                </View>
                <View style={{ width: 40 }} />
            </View>

            {/* Progress Bar */}
            <View style={styles.progressBarContainer}>
                <View style={[styles.progressBarFill, { width: `${(wizardStep / WIZARD_STEPS) * 100}%` }]} />
            </View>

            <ScrollView contentContainerStyle={styles.wizardContent} showsVerticalScrollIndicator={false}>

                {/* STEP 1: Primary Goal */}
                {wizardStep === 1 && (
                    <View>
                        <Text style={styles.stepTitle}>What is your primary goal?</Text>
                        <Text style={styles.stepSubtitle}>We'll use this to set your base calorie and macro targets.</Text>

                        <View style={styles.goalSection}>
                            {HEALTH_GOALS[0].items.map(item => (
                                <TouchableOpacity
                                    key={item.id}
                                    style={[styles.wizardOptionCard, customGoals.includes(item.id) && styles.wizardOptionCardSelected]}
                                    onPress={() => toggleGoal(item.id, HEALTH_GOALS[0])}
                                >
                                    <Text style={styles.optionEmoji}>{item.label.split(' ')[0]}</Text>
                                    <Text style={[styles.wizardOptionTitle, customGoals.includes(item.id) && styles.wizardOptionTextSelected]}>
                                        {item.label.substring(item.label.indexOf(' ') + 1)}
                                    </Text>
                                    {customGoals.includes(item.id) && <View style={styles.radioSelected} />}
                                </TouchableOpacity>
                            ))}
                        </View>
                    </View>
                )}

                {/* STEP 2: Secondary Goals */}
                {wizardStep === 2 && (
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
                                            style={[styles.wizardChip, customGoals.includes(item.id) && styles.chipSelected]}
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
                {wizardStep === 3 && (
                    <View>
                        <Text style={styles.stepTitle}>Any dietary restrictions?</Text>
                        <Text style={styles.stepSubtitle}>We'll help you avoid foods that don't fit your needs.</Text>

                        <View style={styles.goalSection}>
                            {DIETARY_RESTRICTIONS.map(item => (
                                <TouchableOpacity
                                    key={item.id}
                                    style={[styles.wizardOptionRow, customRestrictions.includes(item.id) && styles.wizardOptionSelected]}
                                    onPress={() => toggleRestriction(item.id)}
                                >
                                    <Text style={[styles.wizardOptionText, customRestrictions.includes(item.id) && styles.wizardOptionTextSelected]}>
                                        {item.label}
                                    </Text>
                                    {customRestrictions.includes(item.id) && <Text style={styles.checkmark}>✓</Text>}
                                </TouchableOpacity>
                            ))}
                        </View>
                    </View>
                )}

                {/* STEP 4: Review & Settings */}
                {wizardStep === 4 && (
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
                            <TouchableOpacity onPress={() => setWizardStep(1)} style={styles.editLink}>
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
                            <TouchableOpacity onPress={() => setWizardStep(3)} style={styles.editLink}>
                                <Text style={styles.editLinkText}>Edit</Text>
                            </TouchableOpacity>
                        </View>

                        <Text style={[styles.sectionTitle, { marginTop: Spacing.xl }]}>How strict should we be?</Text>
                        <View style={styles.goalSection}>
                            {STRICTNESS_LEVELS.map(item => (
                                <TouchableOpacity
                                    key={item.id}
                                    style={[styles.wizardOptionRow, customStrictness === item.id && styles.wizardOptionSelected]}
                                    onPress={() => setCustomStrictness(item.id as any)}
                                >
                                    <View style={{ flex: 1 }}>
                                        <Text style={[styles.wizardOptionText, customStrictness === item.id && styles.wizardOptionTextSelected]}>
                                            {item.label}
                                        </Text>
                                        <Text style={styles.wizardOptionDesc}>{item.desc}</Text>
                                    </View>
                                    {customStrictness === item.id && <Text style={styles.checkmark}>✓</Text>}
                                </TouchableOpacity>
                            ))}
                        </View>
                    </View>
                )}

                <View style={{ height: 100 }} />
            </ScrollView>

            {/* Footer Actions */}
            <View style={styles.wizardFooter}>
                <TouchableOpacity
                    style={styles.wizardNextButton}
                    onPress={handleNextWizardStep}
                >
                    <Text style={styles.wizardNextButtonText}>
                        {wizardStep === WIZARD_STEPS ? 'Save Custom Plan' : 'Next'}
                    </Text>
                </TouchableOpacity>
            </View>
        </View>
    );

    const renderStep2 = () => {
        if (showQuestionnaire) {return renderQuestionnaire();}

        return (
            <ScrollView contentContainerStyle={styles.stepContent} showsVerticalScrollIndicator={false}>
                <View style={styles.heroSection}>
                    <Text style={styles.heroEmoji}>🥗</Text>
                    <Text style={styles.stepTitle}>Choose your diet</Text>
                    <Text style={styles.stepSubtitle}>
                        Select a scoring model. We'll use this to grade your meals.
                    </Text>
                </View>

                {SCORING_MODELS.map((model) => (
                    <AppCard
                        key={model.id}
                        variant={activeModelId === model.id ? 'elevated' : 'flat'}
                        style={[styles.modelCard, activeModelId === model.id && styles.modelCardActive]}
                        onPress={() => {
                            setActiveModelId(model.id);
                            if (model.id === 'custom') {
                                setShowQuestionnaire(true);
                                setWizardStep(1);
                            }
                        }}
                        padding={Spacing.md}
                    >
                        <View style={styles.modelHeader}>
                            <View style={[styles.modelIconBg, { backgroundColor: model.iconBgColor }]}>
                                <Text style={{ fontSize: 24 }}>{model.icon}</Text>
                            </View>
                            <View style={{ flex: 1, marginHorizontal: Spacing.md }}>
                                <Text style={styles.modelName}>{model.name}</Text>
                                <Text style={styles.modelSub}>{model.subtitle}</Text>
                            </View>
                            <View style={[styles.radio, activeModelId === model.id && styles.radioActive]}>
                                {activeModelId === model.id && <View style={styles.radioDot} />}
                            </View>
                        </View>

                        {activeModelId === model.id && model.id !== 'custom' && (
                            <View style={styles.impactBox}>
                                {model.scoringImpact.map((impact, i) => (
                                    <Text key={i} style={styles.impactText}>
                                        • {impact.label} <Text style={{ color: impact.color, fontWeight: 'bold' }}>({impact.impact})</Text>
                                    </Text>
                                ))}
                            </View>
                        )}

                        {activeModelId === model.id && model.id === 'custom' && (
                            <TouchableOpacity style={styles.editCustomBtn} onPress={() => {
                                setShowQuestionnaire(true);
                                setWizardStep(1);
                            }}>
                                <Text style={styles.editCustomText}>Edit Goals & Restrictions →</Text>
                            </TouchableOpacity>
                        )}
                    </AppCard>
                ))}
                <View style={{ height: 100 }} />
            </ScrollView>
        );
    };

    const renderStep3 = () => (
        <ScrollView contentContainerStyle={styles.stepContent} showsVerticalScrollIndicator={false}>
            <View style={styles.heroSection}>
                <Text style={styles.heroEmoji}>🏡</Text>
                <Text style={styles.stepTitle}>Join your family</Text>
                <Text style={styles.stepSubtitle}>
                    Food is better together! Connect with family to share stats.
                </Text>
            </View>

            <AppCard style={styles.inviteCard} variant="outlined">
                <Text style={styles.cardLabel}>YOUR INVITE CODE</Text>
                <Text style={styles.inviteCode}>{(userProfile?.inviteCode || '...').split('').join(' ')}</Text>
                <View style={styles.inviteActions}>
                    <AppButton
                        title="Copy"
                        variant="secondary"
                        size="sm"
                        icon="copy-outline"
                        onPress={handleCopyCode}
                        style={{ marginRight: Spacing.sm, flex: 1 }}
                    />
                    <AppButton
                        title="Share"
                        variant="secondary"
                        size="sm"
                        icon="share-outline"
                        onPress={handleShareCode}
                        style={{ marginLeft: Spacing.sm, flex: 1 }}
                    />
                </View>
            </AppCard>

            <View style={styles.joinSection}>
                <Text style={styles.joinLabel}>OR JOIN AN EXISTING FAMILY</Text>
                <View style={styles.joinRow}>
                    <AppInput
                        placeholder="Enter 6-digit code"
                        value={joinCode}
                        onChangeText={setJoinCode}
                        autoCapitalize="characters"
                        maxLength={6}
                        containerStyle={{ flex: 1, marginBottom: 0 }}
                        style={{ textAlign: 'center', letterSpacing: 4, fontWeight: 'bold' }}
                    />
                </View>
                <AppButton
                    title="Join Family"
                    onPress={handleJoinFamily}
                    loading={joining}
                    variant="primary"
                    disabled={joinCode.length < 6}
                    style={{ marginTop: Spacing.md }}
                />
            </View>

            <View style={styles.infoBox}>
                <Icon name="information-circle" size={24} color={Colors.info} />
                <Text style={styles.infoText}>You can always join or create a family later from settings.</Text>
            </View>
            <View style={{ height: 100 }} />
        </ScrollView>
    );

    return (
        <View style={styles.container}>
            <StatusBar barStyle="dark-content" backgroundColor={Colors.background} />
            <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
                {/* Header */}
                <View style={[styles.header, { paddingTop: Math.max(insets.top, Spacing.md) }]}>
                    <View style={{ width: 40 }}>
                        {step > 1 && !showQuestionnaire && (
                            <TouchableOpacity onPress={handleBack} style={styles.backButton}>
                                <Icon name="arrow-back" size={24} color={Colors.textPrimary} />
                            </TouchableOpacity>
                        )}
                    </View>
                    {renderStepIndicator()}
                    <View style={{ width: 40 }} />
                </View>

                {/* Content */}
                <View style={{ flex: 1 }}>
                    {step === 1 && renderStep1()}
                    {step === 2 && renderStep2()}
                    {step === 3 && renderStep3()}
                </View>

                {/* Footer */}
                {!showQuestionnaire && (
                    <Animated.View entering={FadeInRight} style={[styles.footer, { paddingBottom: Math.max(insets.bottom, Spacing.lg) }]}>
                        {step === 3 ? (
                            <View style={styles.footerCol}>
                                <TouchableOpacity style={styles.skipButton} onPress={handleNext}>
                                    <Text style={styles.skipText}>Skip for now</Text>
                                </TouchableOpacity>
                            </View>
                        ) : (
                            <AppButton
                                title="Continue"
                                onPress={handleNext}
                                loading={loading}
                                size="lg"
                                style={{ width: '100%' }}
                            />
                        )}
                    </Animated.View>
                )}
            </KeyboardAvoidingView>
        </View>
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
        paddingHorizontal: Spacing.lg,
        paddingBottom: Spacing.md,
        backgroundColor: Colors.background,
    },
    backButton: {
        padding: 4,
    },
    backButtonInline: {
        marginBottom: Spacing.md,
    },
    backButtonText: {
        fontSize: FontSize.md,
        color: Colors.primary,
        fontWeight: FontWeight.bold,
    },
    stepsContainer: {
        flexDirection: 'row',
        gap: 8,
    },
    stepDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: Colors.border,
    },
    stepDotActive: {
        backgroundColor: Colors.primary,
    },
    stepDotCurrent: {
        width: 24,
    },
    stepContent: {
        padding: Spacing.lg,
    },
    heroSection: {
        alignItems: 'center',
        marginBottom: Spacing.xl,
    },
    heroEmoji: {
        fontSize: 64,
        marginBottom: Spacing.md,
    },
    stepTitle: {
        fontSize: 28,
        fontWeight: '800',
        color: Colors.textPrimary,
        marginBottom: Spacing.sm,
        textAlign: 'center',
        fontFamily: FontFamily.bold,
    },
    stepSubtitle: {
        fontSize: FontSize.md,
        color: Colors.textSecondary,
        textAlign: 'center',
        lineHeight: 22,
        fontFamily: FontFamily.regular,
    },
    label: {
        fontSize: FontSize.sm,
        fontWeight: 'bold',
        color: Colors.textSecondary,
        marginBottom: 6,
        marginLeft: 4,
    },
    helperText: {
        fontSize: FontSize.xs,
        color: Colors.textMuted,
        marginBottom: Spacing.sm,
        marginLeft: 4,
    },
    row: {
        flexDirection: 'row',
    },
    col: {
        flex: 1,
    },
    toggleRow: {
        flexDirection: 'row',
        backgroundColor: Colors.surfaceLight,
        borderRadius: BorderRadius.lg,
        padding: 4,
        height: 50, // Matches AppInput height roughly
        marginBottom: Spacing.lg,
    },
    toggleBtn: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: BorderRadius.md,
    },
    toggleBtnActive: {
        backgroundColor: Colors.surface,
        ...Shadows.sm,
    },
    toggleText: {
        fontSize: FontSize.md,
        fontWeight: 'bold',
        color: Colors.textSecondary,
    },
    toggleTextActive: {
        color: Colors.primary,
    },
    section: {
        marginBottom: Spacing.lg,
    },
    chipsScroll: {
        flexDirection: 'row',
    },
    chip: {
        paddingHorizontal: Spacing.md,
        paddingVertical: Spacing.sm,
        backgroundColor: Colors.surfaceLight,
        borderRadius: BorderRadius.full,
        marginRight: Spacing.sm,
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
        fontWeight: FontWeight.medium,
        textTransform: 'capitalize',
    },
    chipTextSelected: {
        color: Colors.textInverted,
        fontWeight: FontWeight.bold,
    },
    bmiContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingTop: Spacing.md,
        borderTopWidth: 1,
        borderTopColor: Colors.border,
        marginTop: Spacing.md,
    },
    bmiLabel: {
        fontSize: FontSize.md,
        fontWeight: 'bold',
        color: Colors.textPrimary,
    },
    bmiValue: {
        fontSize: 24,
        fontWeight: '800',
        color: Colors.primary,
    },
    // Model Cards
    modelCard: {
        marginBottom: Spacing.md,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    modelCardActive: {
        borderColor: Colors.primary,
        backgroundColor: Colors.surface, // Elevated handles shadow, but border helps visibility
    },
    modelHeader: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    modelIconBg: {
        width: 50,
        height: 50,
        borderRadius: 25,
        justifyContent: 'center',
        alignItems: 'center',
    },
    modelName: {
        fontSize: FontSize.lg,
        fontWeight: FontWeight.bold,
        color: Colors.textPrimary,
    },
    modelSub: {
        fontSize: FontSize.sm,
        color: Colors.textSecondary,
    },
    radio: {
        width: 24,
        height: 24,
        borderRadius: 12,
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
    impactBox: {
        marginTop: Spacing.md,
        backgroundColor: Colors.background,
        padding: Spacing.md,
        borderRadius: BorderRadius.md,
    },
    impactText: {
        fontSize: FontSize.sm,
        color: Colors.textSecondary,
        marginBottom: 4,
    },
    editCustomBtn: {
        marginTop: Spacing.md,
        padding: Spacing.sm,
    },
    editCustomText: {
        color: Colors.primary,
        fontWeight: FontWeight.bold,
        textAlign: 'center',
    },
    // Questionnaire
    questionSection: {
        marginBottom: Spacing.lg,
    },
    qTitle: {
        fontSize: FontSize.lg,
        fontWeight: FontWeight.bold,
        color: Colors.textPrimary,
        marginBottom: Spacing.md,
        marginTop: Spacing.lg,
    },
    optionRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: Spacing.md,
        backgroundColor: Colors.surface,
        borderRadius: BorderRadius.lg,
        marginBottom: Spacing.sm,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    optionSelected: {
        borderColor: Colors.primary,
        backgroundColor: Colors.primaryLight + '40', // 40 = 25% opacity roughly if hex, need reliable alpha
    },
    optionText: {
        fontSize: FontSize.md,
        color: Colors.textPrimary,
        fontWeight: FontWeight.medium,
    },
    optionTextSelected: {
        color: Colors.primaryDark,
        fontWeight: FontWeight.bold,
    },
    optionDesc: {
        fontSize: FontSize.xs,
        color: Colors.textSecondary,
        marginTop: 2,
    },
    // Step 3
    inviteCard: {
        marginBottom: Spacing.xl,
        alignItems: 'center',
    },
    cardLabel: {
        fontSize: FontSize.xs,
        fontWeight: 'bold',
        color: Colors.textMuted,
        letterSpacing: 1,
        marginBottom: Spacing.sm,
    },
    inviteCode: {
        fontSize: 32,
        fontWeight: '800',
        color: Colors.primary,
        letterSpacing: 4,
        marginBottom: Spacing.lg,
        textAlign: 'center',
        fontFamily: Platform.OS === 'ios' ? 'Courier New' : 'monospace',
    },
    inviteActions: {
        flexDirection: 'row',
        width: '100%',
    },
    joinSection: {
        marginBottom: Spacing.xl,
    },
    joinLabel: {
        fontSize: FontSize.xs,
        fontWeight: 'bold',
        color: Colors.textMuted,
        letterSpacing: 1,
        marginBottom: Spacing.sm,
        textAlign: 'center',
    },
    joinRow: {
        marginBottom: Spacing.md,
    },
    infoBox: {
        flexDirection: 'row',
        backgroundColor: Colors.info + '20', // Light blue
        padding: Spacing.md,
        borderRadius: BorderRadius.lg,
        alignItems: 'center',
    },
    infoText: {
        flex: 1,
        fontSize: FontSize.sm,
        color: Colors.textSecondary,
        marginLeft: Spacing.md,
    },
    // Footer
    footer: {
        padding: Spacing.lg,
        backgroundColor: Colors.background,
        borderTopWidth: 1,
        borderTopColor: Colors.border,
    },
    footerCol: {
        alignItems: 'center',
    },
    skipButton: {
        padding: Spacing.md,
    },
    skipText: {
        color: Colors.textMuted,
        fontSize: FontSize.md,
    },
    // --- Wizard Styles ---
    wizardContainer: {
        flex: 1,
        backgroundColor: Colors.background,
    },
    wizardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: Spacing.lg,
        paddingBottom: Spacing.md,
        backgroundColor: Colors.background,
    },
    wizardBackBtn: {
        padding: 4,
    },
    wizardBackText: {
        fontSize: 24,
        color: Colors.primary,
        fontWeight: 'bold',
    },
    wizardStepIndicator: {
        fontSize: FontSize.xs,
        color: Colors.textSecondary,
        fontWeight: 'bold',
        textTransform: 'uppercase',
        letterSpacing: 1,
    },
    wizardTitleSmall: {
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
    wizardContent: {
        padding: Spacing.lg,
    },
    goalSection: {
        marginBottom: Spacing.md,
    },
    sectionHeader: {
        fontSize: FontSize.sm,
        fontWeight: 'bold',
        color: Colors.textSecondary,
        marginBottom: Spacing.sm,
        marginTop: Spacing.md,
        textTransform: 'uppercase',
    },
    wizardOptionCard: {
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
    wizardOptionCardSelected: {
        borderColor: Colors.primary,
        backgroundColor: Colors.primary + '08',
    },
    optionEmoji: {
        fontSize: 32,
        marginRight: Spacing.md,
    },
    wizardOptionTitle: {
        flex: 1,
        fontSize: FontSize.lg,
        fontWeight: '600',
        color: Colors.textPrimary,
    },
    wizardOptionTextSelected: {
        fontWeight: 'bold',
        color: Colors.primaryDark,
    },
    radioSelected: {
        width: 24,
        height: 24,
        borderRadius: 12,
        backgroundColor: Colors.primary,
        borderWidth: 4,
        ...Shadows.sm,
    },
    chipContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: Spacing.sm,
    },
    wizardChip: {
        paddingHorizontal: Spacing.md,
        paddingVertical: Spacing.sm,
        backgroundColor: Colors.surfaceLight, // Match other chips
        borderRadius: BorderRadius.full,
        borderWidth: 1,
        borderColor: Colors.border,
    },

    wizardOptionRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: Spacing.md,
        backgroundColor: Colors.surface,
        borderRadius: BorderRadius.lg,
        marginBottom: Spacing.sm,
        borderWidth: 1,
        borderColor: Colors.border,
    },
    wizardOptionSelected: {
        borderColor: Colors.primary,
        backgroundColor: Colors.primary + '10',
    },
    wizardOptionText: {
        fontSize: FontSize.md,
        color: Colors.textPrimary,
    },
    wizardOptionDesc: {
        fontSize: FontSize.xs,
        color: Colors.textSecondary,
        marginTop: 2,
    },
    checkmark: {
        color: Colors.primary,
        fontWeight: 'bold',
        fontSize: FontSize.lg,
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
    wizardNextButton: {
        backgroundColor: Colors.primary,
        padding: Spacing.lg,
        borderRadius: BorderRadius.full,
        alignItems: 'center',
        ...Shadows.md,
    },
    wizardNextButtonText: {
        color: '#FFF',
        fontSize: FontSize.lg,
        fontWeight: 'bold',
    },
    sectionTitle: {
        fontSize: FontSize.lg,
        fontWeight: '800',
        color: Colors.textPrimary,
        marginBottom: Spacing.md,
    },
    consentRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        marginTop: Spacing.md,
    },
    checkbox: {
        width: 22,
        height: 22,
        borderRadius: 6,
        borderWidth: 2,
        borderColor: Colors.border,
        marginRight: Spacing.md,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 2,
    },
    checkboxActive: {
        backgroundColor: Colors.primary,
        borderColor: Colors.primary,
    },
    consentText: {
        fontSize: FontSize.sm,
        color: Colors.textSecondary,
        flex: 1,
        lineHeight: 20,
    },
    linkText: {
        color: Colors.primary,
        fontWeight: 'bold',
    },
});
