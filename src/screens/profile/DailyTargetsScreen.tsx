import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    TextInput,
    Alert,
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
// Supabase import added
import { supabase } from '../../services/supabase';
import { useAuth } from '../../context/AuthContext';
import { Colors, Spacing, BorderRadius, FontSize, FontWeight, Shadows } from '../../constants/theme';
import { ProfileStackParamList, DietSettings, ActivityLevel, UserHealthProfile } from '../../types';

type Nav = NativeStackNavigationProp<ProfileStackParamList, 'DailyTargets'>;

export default function DailyTargetsScreen() {
    const navigation = useNavigation<Nav>();
    const { user, userProfile } = useAuth();

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    // Daily Targets State
    const [calorieTarget, setCalorieTarget] = useState('');
    const [proteinTarget, setProteinTarget] = useState('');
    const [carbTarget, setCarbTarget] = useState('');
    const [fatTarget, setFatTarget] = useState('');
    const [sugarTarget, setSugarTarget] = useState('30');
    const [sodiumTarget, setSodiumTarget] = useState('2300');
    const [fiberTarget, setFiberTarget] = useState('25');

    // Auto Calculate State
    const [activityLevel, setActivityLevel] = useState<ActivityLevel>('moderate');
    const [healthProfile, setHealthProfile] = useState<UserHealthProfile | null>(null);

    // Initial load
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
                    // Map snake_case to camelCase and complex objects
                    // Note: Supabase types might be inferred differently, ensure correct mapping

                    if (data.health_profile) {
                        setHealthProfile(data.health_profile);
                        if (data.health_profile.activityLevel) {
                            setActivityLevel(data.health_profile.activityLevel);
                        }
                    }

                    // Load existing targets if available
                    setCalorieTarget(data.daily_calorie_target?.toString() || '');
                    setProteinTarget(data.protein_target_g?.toString() || '');
                    setCarbTarget(data.carb_target_g?.toString() || '');
                    setFatTarget(data.fat_target_g?.toString() || '');
                    setSugarTarget(data.sugar_target_g?.toString() || '30');
                    setSodiumTarget(data.sodium_target_mg?.toString() || '2300');
                    setFiberTarget(data.fiber_target_g?.toString() || '25');
                }
            } catch (error) {
                console.error('Failed to load diet settings:', error);
                Alert.alert('Error', 'Failed to load diet settings');
            } finally {
                setLoading(false);
            }
        };

        fetchSettings();
    }, [user]);

    const calculateTargets = () => {
        if (!healthProfile || !healthProfile.weightKg || !healthProfile.heightCm || !healthProfile.age || !healthProfile.gender) {
            Alert.alert(
                'Missing Profile Data',
                'Please complete your health profile (Age, Gender, Height, Weight) to use auto-calculate.',
                [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Go to Profile', onPress: () => navigation.navigate('HealthProfile') },
                ]
            );
            return;
        }

        const { weightKg, heightCm, age, gender } = healthProfile;

        // Mifflin-St Jeor Equation
        let bmr = (10 * weightKg) + (6.25 * heightCm) - (5 * age);

        if (gender === 'male') {
            bmr += 5;
        } else {
            bmr -= 161;
        }

        // Activity Multipliers
        const multipliers: Record<ActivityLevel, number> = {
            sedentary: 1.2,
            light: 1.375,
            moderate: 1.55,
            active: 1.725,
            very_active: 1.9,
        };

        const tdee = Math.round(bmr * multipliers[activityLevel]);

        // Macro Split (Balanced / Athletic)
        // Protein: 1.6g per kg of bodyweight
        const proteinG = Math.round(weightKg * 1.6);
        const proteinCals = proteinG * 4;

        // Fat: 30% of TDEE
        const fatCals = tdee * 0.3;
        const fatG = Math.round(fatCals / 9);

        // Carbs: Remainder
        const remainingCals = tdee - proteinCals - fatCals;
        const carbG = Math.max(0, Math.round(remainingCals / 4));

        setCalorieTarget(tdee.toString());
        setProteinTarget(proteinG.toString());
        setFatTarget(fatG.toString());
        setCarbTarget(carbG.toString());

        Alert.alert('Targets Calculated', `Based on your stats and ${activityLevel.replace('_', ' ')} activity level.\n\nTDEE: ${tdee} kcal`);
    };

    const handleSave = async () => {
        if (!user || !userProfile) {return;}

        setSaving(true);
        try {
            const updates: any = {
                daily_calorie_target: calorieTarget ? parseInt(calorieTarget) : undefined,
                protein_target_g: proteinTarget ? parseInt(proteinTarget) : undefined,
                carb_target_g: carbTarget ? parseInt(carbTarget) : undefined,
                fat_target_g: fatTarget ? parseInt(fatTarget) : undefined,
                sugar_target_g: parseInt(sugarTarget) || 30,
                sodium_target_mg: parseInt(sodiumTarget) || 2300,
                fiber_target_g: parseInt(fiberTarget) || 25,
                updated_at: new Date().toISOString(),
                user_id: user.id, // Ensure user_id is present for upsert/insert
                active_scoring_model_id: 'balanced', // Default for new rows, though upsert should handle existing
                strict_mode: false, // Default
            };

            // We also want to update the activity level in the health profile
            // We need to fetch the existing health profile first to merge or just update the activity level
            // Ideally we should have the full object but here we only have partial updates or local state
            // Let's assume we update the local healthProfile state and push it
            if (healthProfile) {
                const updatedHealthProfile = {
                    ...healthProfile,
                    activityLevel,
                };
                updates.health_profile = updatedHealthProfile;
            } else {
                // Fallback if healthProfile is null (shouldn't happen if we fetched it, but for new rows)
                updates.health_profile = {
                    age: null,
                    gender: null,
                    heightCm: null,
                    weightKg: null,
                    bmi: null,
                    wellnessNotes: '',
                    activityLevel,
                };
            }

            // If familyId is needed for RLS or logic
            if (userProfile.familyId) {
                updates.family_id = userProfile.familyId;
            }


            // Use Upsert to handle both create and update
            const { error: upsertError } = await supabase
                .from('diet_settings')
                .upsert(updates, { onConflict: 'user_id' });

            if (upsertError) {throw upsertError;}

            Alert.alert('Success', 'Daily targets updated');
            navigation.goBack();
        } catch (error) {
            console.error('Error saving daily targets:', error);
            Alert.alert('Error', 'Failed to save daily targets');
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <View style={[styles.container, styles.center]}>
                <ActivityIndicator size="large" color={Colors.primary} />
            </View>
        );
    }

    return (
        <KeyboardAvoidingView
            style={styles.container}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            keyboardVerticalOffset={Platform.OS === 'ios' ? 60 : 0}
        >
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerBtn}>
                    <Text style={styles.backIcon}>←</Text>
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Daily Targets</Text>
                <TouchableOpacity onPress={handleSave} disabled={saving} style={styles.headerBtn}>
                    {saving ? (
                        <ActivityIndicator color={Colors.primary} size="small" />
                    ) : (
                        <Text style={styles.saveText}>Save</Text>
                    )}
                </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                <View style={styles.headerSection}>
                    <Text style={styles.mainHeading}>Set Your Goals</Text>
                    <Text style={styles.mainSubtitle}>
                        Customize your daily nutritional targets. These are used to track your progress and calculate your daily scores.
                    </Text>
                </View>

                {/* Activity Level & Auto Calc */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Activity Level</Text>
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

                    <TouchableOpacity style={styles.autoBtn} onPress={calculateTargets}>
                        <Text style={styles.autoBtnIcon}>✨</Text>
                        <Text style={styles.autoBtnText}>Auto Calculate Targets</Text>
                    </TouchableOpacity>
                    <Text style={styles.autoBtnHint}>
                        Uses Mifflin-St Jeor equation based on your profile
                    </Text>
                </View>

                <View style={styles.formCard}>
                    {/* Calories */}
                    <View style={styles.targetRow}>
                        <View style={styles.targetInfo}>
                            <Text style={styles.targetLabel}>🔥 Calories</Text>
                            <Text style={styles.targetDesc}>Daily energy goal</Text>
                        </View>
                        <View style={styles.targetInputWrapper}>
                            <TextInput
                                style={styles.targetInput}
                                value={calorieTarget}
                                onChangeText={setCalorieTarget}
                                keyboardType="number-pad"
                                placeholder="-"
                            />
                            <Text style={styles.unitText}>kcal</Text>
                        </View>
                    </View>
                    <View style={styles.divider} />

                    {/* Macros: Protein, Carbs, Fats */}
                    <View style={styles.targetRow}>
                        <View style={styles.targetInfo}>
                            <Text style={styles.targetLabel}>🥩 Protein</Text>
                        </View>
                        <View style={styles.targetInputWrapper}>
                            <TextInput
                                style={styles.targetInput}
                                value={proteinTarget}
                                onChangeText={setProteinTarget}
                                keyboardType="number-pad"
                                placeholder="-"
                            />
                            <Text style={styles.unitText}>g</Text>
                        </View>
                    </View>
                    <View style={styles.divider} />

                    <View style={styles.targetRow}>
                        <View style={styles.targetInfo}>
                            <Text style={styles.targetLabel}>🍞 Carbs</Text>
                        </View>
                        <View style={styles.targetInputWrapper}>
                            <TextInput
                                style={styles.targetInput}
                                value={carbTarget}
                                onChangeText={setCarbTarget}
                                keyboardType="number-pad"
                                placeholder="-"
                            />
                            <Text style={styles.unitText}>g</Text>
                        </View>
                    </View>
                    <View style={styles.divider} />

                    <View style={styles.targetRow}>
                        <View style={styles.targetInfo}>
                            <Text style={styles.targetLabel}>🥑 Fats</Text>
                        </View>
                        <View style={styles.targetInputWrapper}>
                            <TextInput
                                style={styles.targetInput}
                                value={fatTarget}
                                onChangeText={setFatTarget}
                                keyboardType="number-pad"
                                placeholder="-"
                            />
                            <Text style={styles.unitText}>g</Text>
                        </View>
                    </View>
                    <View style={styles.divider} />

                    {/* Sugar */}
                    <View style={styles.targetRow}>
                        <View style={styles.targetInfo}>
                            <Text style={styles.targetLabel}>🍬 Sugar Limit</Text>
                            <Text style={styles.targetDesc}>Recommended: {'<'}30g / day</Text>
                        </View>
                        <View style={styles.targetInputWrapper}>
                            <TextInput
                                style={styles.targetInput}
                                value={sugarTarget}
                                onChangeText={setSugarTarget}
                                keyboardType="number-pad"
                            />
                            <Text style={styles.unitText}>g</Text>
                        </View>
                    </View>
                    <View style={styles.divider} />

                    {/* Sodium */}
                    <View style={styles.targetRow}>
                        <View style={styles.targetInfo}>
                            <Text style={styles.targetLabel}>🧂 Sodium Limit</Text>
                            <Text style={styles.targetDesc}>Recommended: {'<'}2300mg / day</Text>
                        </View>
                        <View style={styles.targetInputWrapper}>
                            <TextInput
                                style={styles.targetInput}
                                value={sodiumTarget}
                                onChangeText={setSodiumTarget}
                                keyboardType="number-pad"
                            />
                            <Text style={styles.unitText}>mg</Text>
                        </View>
                    </View>
                    <View style={styles.divider} />

                    {/* Fiber */}
                    <View style={styles.targetRow}>
                        <View style={styles.targetInfo}>
                            <Text style={styles.targetLabel}>🥦 Fiber Goal</Text>
                            <Text style={styles.targetDesc}>Recommended: {'>'}25g / day</Text>
                        </View>
                        <View style={styles.targetInputWrapper}>
                            <TextInput
                                style={styles.targetInput}
                                value={fiberTarget}
                                onChangeText={setFiberTarget}
                                keyboardType="number-pad"
                            />
                            <Text style={styles.unitText}>g</Text>
                        </View>
                    </View>
                </View>

                <View style={styles.infoBox}>
                    <Text style={styles.infoIcon}>🔒</Text>
                    <Text style={styles.infoText}>
                        Your targets are private and only used to help you reach your goals.
                    </Text>
                </View>

            </ScrollView>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background,
    },
    center: {
        justifyContent: 'center',
        alignItems: 'center',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: Spacing.lg,
        paddingTop: 60,
        paddingBottom: Spacing.md,
        backgroundColor: Colors.background,
        borderBottomWidth: 1,
        borderBottomColor: Colors.surface,
    },
    headerBtn: {
        padding: Spacing.xs,
        minWidth: 40,
    },
    backIcon: {
        fontSize: 24,
        color: Colors.textPrimary,
    },
    headerTitle: {
        fontSize: FontSize.lg,
        fontWeight: FontWeight.bold,
        color: Colors.textPrimary,
    },
    saveText: {
        fontSize: FontSize.md,
        color: Colors.primary,
        fontWeight: FontWeight.bold,
    },
    scrollContent: {
        padding: Spacing.lg,
    },
    headerSection: {
        marginBottom: Spacing.xl,
    },
    mainHeading: {
        fontSize: 24,
        fontWeight: '800',
        color: Colors.textPrimary,
        marginBottom: Spacing.xs,
    },
    mainSubtitle: {
        fontSize: FontSize.md,
        color: Colors.textSecondary,
        lineHeight: 22,
    },
    formCard: {
        backgroundColor: Colors.surface,
        borderRadius: 20,
        padding: Spacing.xl,
        marginBottom: Spacing.lg,
        ...Shadows.sm,
    },
    targetRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: Spacing.sm,
    },
    targetInfo: {
        flex: 1,
    },
    targetLabel: {
        fontSize: FontSize.md,
        fontWeight: FontWeight.bold,
        color: Colors.textPrimary,
    },
    targetDesc: {
        fontSize: FontSize.xs,
        color: Colors.textSecondary,
        marginTop: 2,
    },
    targetInputWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.surfaceLight,
        borderRadius: BorderRadius.md,
        paddingHorizontal: Spacing.sm,
        paddingVertical: 2,
        minWidth: 80,
        justifyContent: 'flex-end',
    },
    targetInput: {
        width: 50,
        paddingVertical: 8,
        textAlign: 'right',
        fontSize: FontSize.md,
        fontWeight: 'bold',
        color: Colors.textPrimary,
    },
    unitText: {
        fontSize: FontSize.sm,
        color: Colors.textSecondary,
        fontWeight: FontWeight.bold,
        marginLeft: 4,
        marginRight: 4,
    },
    divider: {
        height: 1,
        backgroundColor: Colors.border,
        marginVertical: Spacing.sm,
    },
    infoBox: {
        flexDirection: 'row',
        backgroundColor: Colors.surfaceLight,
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
    section: {
        marginBottom: Spacing.xl,
    },
    sectionTitle: {
        fontSize: FontSize.md,
        fontWeight: FontWeight.bold,
        color: Colors.textPrimary,
        marginBottom: Spacing.sm,
    },
    chipsScroll: {
        marginBottom: Spacing.md,
    },
    chip: {
        paddingHorizontal: Spacing.md,
        paddingVertical: 8,
        borderRadius: 20,
        backgroundColor: Colors.surface,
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
        fontWeight: FontWeight.bold,
        color: Colors.textSecondary,
        textTransform: 'capitalize',
    },
    chipTextSelected: {
        color: '#FFF',
    },
    autoBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: Colors.primary,
        paddingVertical: Spacing.md,
        borderRadius: BorderRadius.lg,
        marginTop: Spacing.xs,
        ...Shadows.sm,
    },
    autoBtnIcon: {
        fontSize: 18,
        marginRight: 8,
    },
    autoBtnText: {
        fontSize: FontSize.md,
        fontWeight: FontWeight.bold,
        color: '#FFF',
    },
    autoBtnHint: {
        fontSize: FontSize.xs,
        color: Colors.textSecondary,
        textAlign: 'center',
        marginTop: 8,
    },
});
