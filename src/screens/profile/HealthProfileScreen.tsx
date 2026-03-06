import React, { useState, useEffect, useMemo } from 'react';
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
import { supabase } from '../../services/supabase';
import { useAuth } from '../../context/AuthContext';
import { Colors, Spacing, BorderRadius, FontSize, FontWeight, Shadows } from '../../constants/theme';
import { ProfileStackParamList, Gender, UserHealthProfile, DietSettings } from '../../types';

type Nav = NativeStackNavigationProp<ProfileStackParamList, 'HealthProfile'>;

export default function HealthProfileScreen() {
    const navigation = useNavigation<Nav>();
    const { user, userProfile } = useAuth();

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [rawSettings, setRawSettings] = useState<any>(null); // Store raw Supabase data

    // Form State
    const [age, setAge] = useState('');
    const [gender, setGender] = useState<Gender | null>(null);
    const [height, setHeight] = useState(''); // cm
    const [weight, setWeight] = useState(''); // kg
    const [wellnessNotes, setWellnessNotes] = useState('');

    // Derived BMI
    const bmi = useMemo(() => {
        const h = parseFloat(height);
        const w = parseFloat(weight);
        if (!h || !w || h <= 0) {return null;}
        return (w / ((h / 100) * (h / 100))).toFixed(1);
    }, [height, weight]);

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
                    setRawSettings(data);
                    if (data.health_profile) {
                        // Map standard JSON object from Supabase (which is already JS object)
                        // to local state.
                        setAge(data.health_profile.age?.toString() || '');
                        setGender(data.health_profile.gender || null);
                        setHeight(data.health_profile.heightCm?.toString() || '');
                        setWeight(data.health_profile.weightKg?.toString() || '');
                        setWellnessNotes(data.health_profile.wellnessNotes || '');
                    }
                }
            } catch (error) {
                console.error('Failed to load health profile:', error);
                Alert.alert('Error', 'Failed to load health profile');
            } finally {
                setLoading(false);
            }
        };

        fetchSettings();
    }, [user]);

    const handleSave = async () => {
        if (!user || !userProfile) {return;}

        setSaving(true);
        try {
            const healthProfile: UserHealthProfile = {
                age: age ? parseInt(age) : null,
                gender,
                heightCm: height ? parseFloat(height) : null,
                weightKg: weight ? parseFloat(weight) : null,
                bmi: bmi ? parseFloat(bmi) : null,
                wellnessNotes,
            };

            const updates: any = {
                ...rawSettings, // Merge existing settings
                health_profile: healthProfile,
                updated_at: new Date().toISOString(),
                user_id: user.id,
                // Fallbacks if not present
                active_scoring_model_id: rawSettings?.active_scoring_model_id || 'balanced',
                strict_mode: rawSettings?.strict_mode ?? false,
                sugar_target_g: rawSettings?.sugar_target_g || 30,
                sodium_target_mg: rawSettings?.sodium_target_mg || 2300,
                fiber_target_g: rawSettings?.fiber_target_g || 25,
            };

            if (userProfile.familyId) {
                updates.family_id = userProfile.familyId;
            }

            // Upsert handled by Supabase
            const { error } = await supabase
                .from('diet_settings')
                .upsert(updates, { onConflict: 'user_id' });

            if (error) {throw error;}

            Alert.alert('Success', 'Health profile updated');
            navigation.goBack();
        } catch (error) {
            console.error('Error saving health profile:', error);
            Alert.alert('Error', 'Failed to save health profile');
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
                <Text style={styles.headerTitle}>Your Profile</Text>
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
                    <Text style={styles.mainHeading}>Your Stats</Text>
                    <Text style={styles.mainSubtitle}>
                        This information helps us calculate your personalized health score and adjust your daily targets.
                    </Text>
                </View>

                <View style={styles.formCard}>
                    {/* Age & Gender */}
                    <View style={styles.row}>
                        <View style={[styles.inputGroup, { flex: 1, marginRight: Spacing.md }]}>
                            <Text style={styles.label}>Age</Text>
                            <TextInput
                                style={styles.input}
                                value={age}
                                onChangeText={setAge}
                                keyboardType="number-pad"
                                placeholder="Age"
                                maxLength={3}
                            />
                        </View>
                        <View style={[styles.inputGroup, { flex: 1 }]}>
                            <Text style={styles.label}>Gender</Text>
                            <View style={styles.genderRow}>
                                {(['male', 'female'] as Gender[]).map((g) => (
                                    <TouchableOpacity
                                        key={g}
                                        style={[
                                            styles.genderBtn,
                                            gender === g && styles.genderBtnSelected,
                                        ]}
                                        onPress={() => setGender(g)}
                                    >
                                        <Text style={[
                                            styles.genderBtnText,
                                            gender === g && styles.genderBtnTextSelected,
                                        ]}>
                                            {g === 'male' ? 'M' : 'F'}
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        </View>
                    </View>

                    {/* Height & Weight */}
                    <View style={styles.row}>
                        <View style={[styles.inputGroup, { flex: 1, marginRight: Spacing.md }]}>
                            <Text style={styles.label}>Height (cm)</Text>
                            <TextInput
                                style={styles.input}
                                value={height}
                                onChangeText={setHeight}
                                keyboardType="number-pad"
                                placeholder="cm"
                                maxLength={3}
                            />
                        </View>
                        <View style={[styles.inputGroup, { flex: 1 }]}>
                            <Text style={styles.label}>Weight (kg)</Text>
                            <TextInput
                                style={styles.input}
                                value={weight}
                                onChangeText={setWeight}
                                keyboardType="number-pad"
                                placeholder="kg"
                                maxLength={3}
                            />
                        </View>
                    </View>

                    {/* BMI Display */}
                    {bmi && (
                        <View style={styles.bmiContainer}>
                            <View>
                                <Text style={styles.bmiLabel}>Your BMI</Text>
                                <Text style={styles.bmiDesc}>Calculated from height & weight</Text>
                            </View>
                            <Text style={styles.bmiValue}>{bmi}</Text>
                        </View>
                    )}

                    {/* Wellness Notes */}
                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Wellness Notes</Text>
                        <TextInput
                            style={[styles.input, styles.textArea]}
                            value={wellnessNotes}
                            onChangeText={setWellnessNotes}
                            multiline
                            placeholder="e.g. 'Improving my sleep quality' or 'Gaining strength and mobility.'"
                            placeholderTextColor={Colors.textMuted}
                        />
                    </View>
                </View>

                <View style={styles.infoBox}>
                    <Text style={styles.infoIcon}>🔒</Text>
                    <Text style={styles.infoText}>
                        Your health data is private and only used to personalize your experience and leaderboard handicap.
                    </Text>
                </View>

                <View style={[styles.infoBox, { marginTop: Spacing.md }]}>
                    <Text style={styles.infoIcon}>⚠️</Text>
                    <Text style={styles.infoText}>
                        DISCLAIMER: BMI and other health metrics are estimates for informational purposes only. This app does not provide medical advice, diagnosis, or treatment.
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
    row: {
        flexDirection: 'row',
        marginBottom: Spacing.lg,
    },
    inputGroup: {
        marginBottom: Spacing.md,
    },
    label: {
        fontSize: FontSize.sm,
        fontWeight: FontWeight.semiBold,
        color: Colors.textSecondary,
        marginBottom: 8,
    },
    input: {
        backgroundColor: Colors.surfaceLight,
        borderRadius: BorderRadius.md,
        paddingHorizontal: Spacing.md,
        paddingVertical: 12,
        fontSize: FontSize.md,
        color: Colors.textPrimary,
        borderWidth: 1,
        borderColor: 'transparent',
    },
    textArea: {
        height: 100,
        textAlignVertical: 'top',
        paddingTop: 12,
    },
    genderRow: {
        flexDirection: 'row',
        height: 48,
    },
    genderBtn: {
        flex: 1,
        backgroundColor: Colors.surfaceLight,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: BorderRadius.md,
        marginHorizontal: 4,
        borderWidth: 1,
        borderColor: 'transparent',
    },
    genderBtnSelected: {
        backgroundColor: Colors.primary,
        borderColor: Colors.primary,
    },
    genderBtnText: {
        fontSize: FontSize.md,
        color: Colors.textSecondary,
        fontWeight: FontWeight.bold,
    },
    genderBtnTextSelected: {
        color: '#FFF',
    },
    bmiContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: Colors.primary + '15',
        padding: Spacing.md,
        borderRadius: BorderRadius.lg,
        marginBottom: Spacing.lg,
        borderWidth: 1,
        borderColor: Colors.primary + '30',
    },
    bmiLabel: {
        fontSize: FontSize.md,
        fontWeight: FontWeight.bold,
        color: Colors.textPrimary,
    },
    bmiDesc: {
        fontSize: FontSize.xs,
        color: Colors.textSecondary,
        marginTop: 2,
    },
    bmiValue: {
        fontSize: 24,
        fontWeight: '800',
        color: Colors.primary,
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
});
