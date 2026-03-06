import React, { useEffect, useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    Dimensions,
} from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { Colors, Spacing, BorderRadius, FontSize, FontWeight, Shadows } from '../../constants/theme';
import { useNavigation } from '@react-navigation/native';
import { format, subDays, startOfDay } from 'date-fns';
import { supabase } from '../../services/supabase';

const { width } = Dimensions.get('window');

interface DaySummary {
    date: string;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
}

export default function DashboardScreen() {
    const navigation = useNavigation();
    const { user } = useAuth();
    const [weekData, setWeekData] = useState<DaySummary[]>([]);
    const [todayData, setTodayData] = useState<DaySummary>({ date: '', calories: 0, protein: 0, carbs: 0, fat: 0 });
    const [calorieTarget, setCalorieTarget] = useState(2000); // Dynamic calorie target

    useEffect(() => {
        if (!user) {
            setWeekData([]);
            setTodayData({ date: '', calories: 0, protein: 0, carbs: 0, fat: 0 });
            return;
        }

        const sevenDaysAgo = startOfDay(subDays(new Date(), 6));
        const sevenDaysAgoIso = sevenDaysAgo.toISOString();

        const fetchWeekData = async () => {
            const { data, error } = await supabase
                .from('food_entries')
                .select('*')
                .eq('user_id', user.id)
                .gte('logged_at', sevenDaysAgoIso)
                .order('logged_at', { ascending: true });

            if (error) {
                console.error('Dashboard error:', error);
                return;
            }

            processData(data);
        };

        const processData = (entries: any[]) => {
            const byDay: Record<string, DaySummary> = {};

            // Initialize all 7 days
            for (let i = 6; i >= 0; i--) {
                const d = format(subDays(new Date(), i), 'yyyy-MM-dd');
                byDay[d] = { date: d, calories: 0, protein: 0, carbs: 0, fat: 0 };
            }

            entries.forEach((data: any) => {
                const dateKey = data.logged_at
                    ? format(new Date(data.logged_at), 'yyyy-MM-dd')
                    : format(new Date(), 'yyyy-MM-dd');

                if (byDay[dateKey]) {
                    byDay[dateKey].calories += data.calories || 0;
                    byDay[dateKey].protein += data.protein || 0;
                    byDay[dateKey].carbs += data.carbs || 0;
                    byDay[dateKey].fat += data.fat || 0;
                }
            });

            const week = Object.values(byDay);
            setWeekData(week);
            setTodayData(week[week.length - 1]);
        };

        const fetchCalorieTarget = async () => {
            const { data, error } = await supabase
                .from('diet_settings')
                .select('daily_calorie_target')
                .eq('user_id', user.id)
                .single();

            if (data && data.daily_calorie_target) {
                setCalorieTarget(data.daily_calorie_target);
            }
        };

        fetchWeekData();
        fetchCalorieTarget();

        // Realtime updates
        const channel = supabase
            .channel(`public:food_entries:dashboard:${user.id}`)
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'food_entries',
                    filter: `user_id=eq.${user.id}`,
                },
                () => {
                    fetchWeekData();
                }
            )
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'diet_settings',
                    filter: `user_id=eq.${user.id}`,
                },
                () => {
                    fetchCalorieTarget();
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };

    }, [user]);

    const maxCal = Math.max(calorieTarget, ...weekData.map((d) => d.calories), 1);

    return (
        <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()}>
                    <Text style={styles.backButton}>← Back</Text>
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Dashboard</Text>
                <View style={{ width: 60 }} />
            </View>

            {/* Calorie Ring Card */}
            <View style={styles.ringCard}>
                <View style={styles.ringContainer}>
                    <View style={styles.ringOuter}>
                        <View style={styles.ringInner}>
                            <Text style={styles.ringCalories}>{todayData.calories}</Text>
                            <Text style={styles.ringLabel}>of {calorieTarget}</Text>
                        </View>
                    </View>
                </View>
                <Text style={styles.ringTitle}>Today's Calories</Text>
                <View style={styles.ringProgressBar}>
                    <View
                        style={[
                            styles.ringProgressFill,
                            {
                                width: `${Math.min((todayData.calories / calorieTarget) * 100, 100)}%`,
                                backgroundColor:
                                    todayData.calories > calorieTarget ? Colors.error : Colors.primary,
                            },
                        ]}
                    />
                </View>
            </View>

            {/* Macro Breakdown */}
            <View style={styles.macroCard}>
                <Text style={styles.cardTitle}>Macro Breakdown</Text>
                <View style={styles.macroRow}>
                    <View style={styles.macroBox}>
                        <View style={[styles.macroIndicator, { backgroundColor: Colors.nutrient.protein }]} />
                        <Text style={styles.macroValue}>{todayData.protein}g</Text>
                        <Text style={styles.macroLabel}>Protein</Text>
                    </View>
                    <View style={styles.macroBox}>
                        <View style={[styles.macroIndicator, { backgroundColor: Colors.nutrient.carbs }]} />
                        <Text style={styles.macroValue}>{todayData.carbs}g</Text>
                        <Text style={styles.macroLabel}>Carbs</Text>
                    </View>
                    <View style={styles.macroBox}>
                        <View style={[styles.macroIndicator, { backgroundColor: Colors.nutrient.fat }]} />
                        <Text style={styles.macroValue}>{todayData.fat}g</Text>
                        <Text style={styles.macroLabel}>Fat</Text>
                    </View>
                </View>
            </View>

            {/* Weekly Bar Chart */}
            <View style={styles.chartCard}>
                <Text style={styles.cardTitle}>7-Day Overview</Text>
                <View style={styles.chartContainer}>
                    {weekData.map((day, index) => {
                        const barHeight = (day.calories / maxCal) * 120;
                        const isToday = index === weekData.length - 1;
                        return (
                            <View key={day.date} style={styles.barColumn}>
                                <Text style={styles.barValue}>
                                    {day.calories > 0 ? day.calories : ''}
                                </Text>
                                <View style={styles.barTrack}>
                                    <View
                                        style={[
                                            styles.bar,
                                            {
                                                height: Math.max(barHeight, 4),
                                                backgroundColor: isToday ? Colors.primary : Colors.primaryLight,
                                            },
                                        ]}
                                    />
                                </View>
                                <Text style={[styles.barLabel, isToday && styles.barLabelActive]}>
                                    {format(new Date(day.date + 'T00:00:00'), 'EEE')}
                                </Text>
                            </View>
                        );
                    })}
                </View>
                {/* Target Line */}
                <View style={styles.targetLine}>
                    <View style={styles.targetDash} />
                    <Text style={styles.targetText}>Target: {calorieTarget}</Text>
                </View>
            </View>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background,
    },
    scrollContent: {
        paddingBottom: 40,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: Spacing.xl,
        paddingTop: 60,
        paddingBottom: Spacing.lg,
    },
    backButton: {
        fontSize: FontSize.md,
        color: Colors.primaryLight,
        fontWeight: FontWeight.medium,
    },
    headerTitle: {
        fontSize: FontSize.xl,
        fontWeight: FontWeight.bold,
        color: Colors.textPrimary,
    },
    ringCard: {
        marginHorizontal: Spacing.xl,
        backgroundColor: Colors.surface,
        borderRadius: BorderRadius.xl,
        padding: Spacing.xl,
        alignItems: 'center',
        marginBottom: Spacing.lg,
        ...Shadows.md,
    },
    ringContainer: {
        marginBottom: Spacing.lg,
    },
    ringOuter: {
        width: 140,
        height: 140,
        borderRadius: 70,
        borderWidth: 8,
        borderColor: Colors.primary + '30',
        alignItems: 'center',
        justifyContent: 'center',
    },
    ringInner: {
        alignItems: 'center',
    },
    ringCalories: {
        fontSize: FontSize.xxxl,
        fontWeight: FontWeight.extraBold,
        color: Colors.textPrimary,
    },
    ringLabel: {
        fontSize: FontSize.xs,
        color: Colors.textMuted,
    },
    ringTitle: {
        fontSize: FontSize.md,
        fontWeight: FontWeight.semiBold,
        color: Colors.textSecondary,
        marginBottom: Spacing.md,
    },
    ringProgressBar: {
        width: '100%',
        height: 6,
        backgroundColor: Colors.surfaceLight,
        borderRadius: 3,
        overflow: 'hidden',
    },
    ringProgressFill: {
        height: '100%',
        borderRadius: 3,
    },
    macroCard: {
        marginHorizontal: Spacing.xl,
        backgroundColor: Colors.surface,
        borderRadius: BorderRadius.xl,
        padding: Spacing.xl,
        marginBottom: Spacing.lg,
        ...Shadows.md,
    },
    cardTitle: {
        fontSize: FontSize.lg,
        fontWeight: FontWeight.bold,
        color: Colors.textPrimary,
        marginBottom: Spacing.lg,
    },
    macroRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    macroBox: {
        flex: 1,
        alignItems: 'center',
    },
    macroIndicator: {
        width: 8,
        height: 8,
        borderRadius: 4,
        marginBottom: Spacing.sm,
    },
    macroValue: {
        fontSize: FontSize.xl,
        fontWeight: FontWeight.bold,
        color: Colors.textPrimary,
    },
    macroLabel: {
        fontSize: FontSize.xs,
        color: Colors.textMuted,
        marginTop: 2,
    },
    chartCard: {
        marginHorizontal: Spacing.xl,
        backgroundColor: Colors.surface,
        borderRadius: BorderRadius.xl,
        padding: Spacing.xl,
        ...Shadows.md,
    },
    chartContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-end',
        height: 180,
        marginBottom: Spacing.md,
    },
    barColumn: {
        flex: 1,
        alignItems: 'center',
    },
    barValue: {
        fontSize: FontSize.xs,
        color: Colors.textMuted,
        marginBottom: 4,
        height: 16,
    },
    barTrack: {
        flex: 1,
        justifyContent: 'flex-end',
        width: 24,
    },
    bar: {
        width: 24,
        borderRadius: 4,
        minHeight: 4,
    },
    barLabel: {
        fontSize: FontSize.xs,
        color: Colors.textMuted,
        marginTop: Spacing.sm,
    },
    barLabelActive: {
        color: Colors.primary,
        fontWeight: FontWeight.bold,
    },
    targetLine: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.sm,
    },
    targetDash: {
        flex: 1,
        height: 1,
        borderStyle: 'dashed',
        borderWidth: 1,
        borderColor: Colors.warning,
    },
    targetText: {
        fontSize: FontSize.xs,
        color: Colors.warning,
        fontWeight: FontWeight.medium,
    },
});
