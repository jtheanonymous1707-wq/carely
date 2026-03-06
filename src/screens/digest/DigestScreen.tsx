import React, { useEffect, useState, useMemo, useCallback, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    Image,
    Dimensions,
    StatusBar,
    ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { supabase } from '../../services/supabase';
import { useAuth } from '../../context/AuthContext';
import { FoodEntry } from '../../types';
import { Colors, Spacing, BorderRadius, FontSize, FontWeight, Shadows } from '../../constants/theme';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { DigestStackParamList } from '../../types';
import {
    format,
    startOfWeek,
    addDays,
    subDays,
    isSameDay,
    startOfDay,
    endOfDay,
    isBefore,
} from 'date-fns';
import Icon from 'react-native-vector-icons/Ionicons';
import { useAnalysis } from '../../context/AnalysisContext';
import { ScoreRing } from '../../components/common/ScoreRing';

type Nav = NativeStackNavigationProp<DigestStackParamList, 'Digest'>;

const { width } = Dimensions.get('window');
const DAY_ITEM_WIDTH = (width - Spacing.xl * 2) / 7;

export default function DigestScreen() {
    const navigation = useNavigation<Nav>();
    const insets = useSafeAreaInsets();
    const { userProfile } = useAuth();
    const { startAnalysis, pendingAnalysis } = useAnalysis();
    const [selectedDate, setSelectedDate] = useState(new Date());
    const [weekEntries, setWeekEntries] = useState<FoodEntry[]>([]);
    // Derived entries for the selected date
    const entries = useMemo(() => {
        return weekEntries.filter(e => isSameDay(new Date(e.loggedAt), selectedDate));
    }, [weekEntries, selectedDate]);

    const [showNutrients, setShowNutrients] = useState(true);

    const [dietSettings, setDietSettings] = useState<any>(null);
    const [unreadCheers, setUnreadCheers] = useState(0);

    const fetchUnreadCheers = useCallback(async () => {
        if (!userProfile?.id) {return;}
        const { count, error } = await supabase
            .from('supportive_messages')
            .select('*', { count: 'exact', head: true })
            .eq('receiver_id', userProfile.id)
            .eq('is_read', false);

        if (!error && count !== null) {
            setUnreadCheers(count);
        }
    }, [userProfile?.id]);

    // Fetch Diet Settings
    useEffect(() => {
        if (!userProfile) {return;}

        const fetchSettings = async () => {
            const { data, error } = await supabase
                .from('diet_settings')
                .select('*')
                .eq('user_id', userProfile.id)
                .single();

            if (data) {setDietSettings(data);}
        };

        fetchSettings();

        const subscription = supabase
            .channel(`diet_settings:${userProfile.id}`)
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'diet_settings',
                    filter: `user_id=eq.${userProfile.id}`,
                },
                (payload) => {
                    if (payload.eventType !== 'DELETE') {
                        setDietSettings(payload.new);
                    }
                }
            )
            .subscribe();

        return () => {
            subscription.unsubscribe();
        };
    }, [userProfile]);

    // Unread Cheers Listener
    useEffect(() => {
        if (!userProfile?.id) {return;}

        fetchUnreadCheers();

        const channel = supabase
            .channel(`public:supportive_messages:receiver_id=eq.${userProfile.id}`)
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'supportive_messages',
                    filter: `receiver_id=eq.${userProfile.id}`,
                },
                () => {
                    fetchUnreadCheers();
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [userProfile?.id, fetchUnreadCheers]);

    const calorieTarget = dietSettings?.daily_calorie_target || 2200;

    // Generate days (14 days back, 14 days forward)
    const weekDays = useMemo(() => {
        const today = new Date();
        const days = [];
        // Previous 14 days
        for (let i = 14; i > 0; i--) {
            days.push(subDays(today, i));
        }
        // Today
        days.push(today);
        // Next 14 days
        for (let i = 1; i <= 14; i++) {
            days.push(addDays(today, i));
        }
        return days;
    }, []);

    const scrollViewRef = useRef<ScrollView>(null);

    useEffect(() => {
        // Scroll to today (index 14)
        // Delay slightly to ensure layout
        setTimeout(() => {
            if (scrollViewRef.current) {
                // Center today: Index 14.
                // X position = 14 * DAY_ITEM_WIDTH.
                // To center it: X - (Screen Width / 2) + (Item Width / 2)
                // But simplified: Just scroll to show previous few days
                const x = 14 * DAY_ITEM_WIDTH - (width / 2) + (DAY_ITEM_WIDTH / 2);
                scrollViewRef.current.scrollTo({ x: Math.max(0, x), animated: false });
            }
        }, 100);
    }, []);

    // Reusable fetch function for entries
    const fetchEntries = useCallback(async () => {
        if (!userProfile) {return;}

        // Fetch a wide range to cover scrolling (e.g., 30 days back, 30 days forward)
        const start = startOfDay(subDays(new Date(), 30));
        const end = endOfDay(addDays(new Date(), 30));

        const { data, error } = await supabase
            .from('food_entries')
            .select('*')
            .eq('user_id', userProfile.id)
            .gte('logged_at', start.toISOString())
            .lte('logged_at', end.toISOString())
            .order('logged_at', { ascending: false });

        if (data) {
            setWeekEntries(data.map(d => ({
                ...d,
                loggedAt: d.logged_at,
                foodName: d.food_name,
                mealType: d.meal_type,
                imageUrl: d.image_url,
                personalizedScore: d.personalized_score,
            })) as unknown as FoodEntry[]);
        }
    }, [userProfile]);

    // Initial fetch + realtime subscription
    useEffect(() => {
        if (!userProfile) {return;}

        fetchEntries();

        const subscription = supabase
            .channel(`food_entries:${userProfile.id}`)
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'food_entries',
                    filter: `user_id=eq.${userProfile.id}`,
                },
                () => {
                    fetchEntries();
                }
            )
            .subscribe();

        return () => {
            subscription.unsubscribe();
        };
    }, [userProfile, fetchEntries]);

    // Refetch when analysis completes so the new entry appears immediately
    // AnalysisContext sets pendingAnalysis to null when the WatermelonDB entry is marked as 'completed'
    // This happens AFTER we have synced to Supabase in OfflineAnalysisService
    const prevPendingIdRef = useRef<string | undefined>(undefined);
    const prevStatusRef = useRef<string | undefined>(undefined);

    useEffect(() => {
        const currentId = pendingAnalysis?.id;
        const currentStatus = pendingAnalysis?.status;
        const previousStatus = prevStatusRef.current;
        const previousId = prevPendingIdRef.current;

        // Check if we just finished an analysis
        // 1. Status changed from 'analyzing' to 'complete'/undefined (pendingAnalysis becomes null)
        // 2. OR pendingAnalysis became null while it was previously 'analyzing'
        const analysisFinished =
            (previousStatus === 'analyzing' && currentStatus !== 'analyzing') ||
            (previousStatus === 'analyzing' && !pendingAnalysis);

        if (analysisFinished) {
            console.log('Analysis finished, refetching entries...');
            // Small delay to ensure Supabase query sees the committed row
            // Even though we wait for upsert in service, a small buffer is safer for list consistency
            setTimeout(() => {
                fetchEntries();
            }, 500);
        }

        prevStatusRef.current = currentStatus;
        prevPendingIdRef.current = currentId;
    }, [pendingAnalysis, fetchEntries]);

    // Also refetch on screen focus (e.g. coming back from CameraScanner)
    useFocusEffect(
        useCallback(() => {
            fetchEntries();
        }, [fetchEntries])
    );



    // Aggregated macros
    // Aggregated macros
    const todayCalories = useMemo(() => entries.reduce((sum, e) => sum + e.calories, 0), [entries]);
    const todayProtein = useMemo(() => entries.reduce((sum, e) => sum + e.protein, 0), [entries]);
    const todayCarbs = useMemo(() => entries.reduce((sum, e) => sum + e.carbs, 0), [entries]);
    const todayFat = useMemo(() => entries.reduce((sum, e) => sum + e.fat, 0), [entries]);
    const todayFiber = useMemo(() => entries.reduce((sum, e) => sum + e.fiber, 0), [entries]);
    const todaySugar = useMemo(() => entries.reduce((sum, e) => sum + (e.sugar || 0), 0), [entries]);
    const todaySodium = useMemo(() => entries.reduce((sum, e) => sum + (e.sodium || 0), 0), [entries]);

    // Dynamic targets from diet settings
    const TARGETS = {
        protein: dietSettings?.protein_target_g || 180,
        carbs: dietSettings?.carb_target_g || 300,
        fat: dietSettings?.fat_target_g || 65,
        fiber: dietSettings?.fiber_target_g || 30,
        sugar: dietSettings?.sugar_target_g || 30, // Limit
        sodium: (dietSettings?.sodium_target_mg || 2300) / 1000, // Limit in g (2300mg -> 2.3g)
    };


    // Calculate daily average scores
    const dailyScores = useMemo(() => {
        const scores: Record<string, number> = {};

        weekDays.forEach(day => {
            const dayEntries = weekEntries.filter(e => isSameDay(new Date(e.loggedAt), day));
            const scored = dayEntries.filter(e => e.personalizedScore != null);

            if (scored.length > 0) {
                const avg = Math.round(scored.reduce((sum, e) => sum + (e.personalizedScore ?? 0), 0) / scored.length);
                scores[day.toISOString()] = avg;
            }
        });

        return scores;
    }, [weekEntries, weekDays]);


    const averageScore = useMemo(() => {
        const scored = entries.filter(e => e.personalizedScore != null);
        if (scored.length === 0) {return null;}
        return Math.round(scored.reduce((sum, e) => sum + (e.personalizedScore ?? 0), 0) / scored.length);
    }, [entries]);

    const getScoreColor = (score: number) => {
        if (score >= 70) {return Colors.success;}
        if (score >= 40) {return Colors.warning;}
        return Colors.error;
    };

    const calorieProgress = Math.min(todayCalories / calorieTarget, 1);
    const isOnTrack = todayCalories <= calorieTarget;

    const handleAIScan = () => {
        navigation.navigate('CameraScanner');
    };

    const handleUpload = () => {
        const { launchImageLibrary } = require('react-native-image-picker');
        launchImageLibrary(
            { mediaType: 'photo', quality: 0.8, maxWidth: 1024, maxHeight: 1024 },
            (response: any) => {
                if (response.didCancel || response.errorCode) {return;}
                const uri = response.assets?.[0]?.uri;
                if (uri) {
                    startAnalysis(uri);
                }
            }
        );
    };

    const handleManual = () => {
        // Navigate to food log for manual entry
        navigation.navigate('FoodLog');
    };

    return (
        <View style={styles.container}>
            <StatusBar barStyle="dark-content" backgroundColor={Colors.background} />
            <ScrollView
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
            >
                {/* ─── Header ─────────────────────────────────── */}
                <View style={[styles.header, { paddingTop: Math.max(insets.top + 10, 20) }]}>
                    <View style={styles.headerTitleContainer}>
                        <Image
                            source={require('../../../assets/icon_transparent.png')}
                            style={styles.headerLogo}
                            resizeMode="contain"
                        />
                        <Text style={styles.headerTitle}>Carelysis</Text>
                    </View>
                    <View style={styles.headerActions}>

                        <TouchableOpacity
                            style={styles.headerIconBtn}
                            onPress={() => navigation.navigate('LeaderboardTab' as any, { screen: 'SupportiveMessages' } as any)}
                        >
                            <Icon name="notifications-outline" size={22} color={Colors.textPrimary} />
                            {unreadCheers > 0 && (
                                <View style={styles.notificationBadge} />
                            )}
                        </TouchableOpacity>
                    </View>
                </View>

                {/* ─── Calendar Strip ─────────────────────────── */}
                <View>
                    <ScrollView
                        ref={scrollViewRef}
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.calendarScrollContent}
                        style={styles.calendarStrip}
                    >
                        {weekDays.map((day) => {
                            const isSelected = isSameDay(day, selectedDate);
                            const isToday = isSameDay(day, new Date());
                            const isPast = isBefore(day, startOfDay(new Date()));
                            const dailyScore = dailyScores[day.toISOString()];
                            const hasScore = dailyScore !== undefined && isPast;

                            return (
                                <TouchableOpacity
                                    key={day.toISOString()}
                                    style={styles.calendarDay}
                                    onPress={() => setSelectedDate(day)}
                                    activeOpacity={0.7}
                                >
                                    <Text
                                        style={[
                                            styles.calendarDayName,
                                            isSelected && styles.calendarDayNameActive,
                                            isToday && { color: Colors.primary, fontWeight: 'bold' },
                                        ]}
                                    >
                                        {isToday ? 'Today' : format(day, 'EEE')}
                                    </Text>

                                    {hasScore ? (
                                        <View style={{ position: 'relative', width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}>
                                            <ScoreRing
                                                score={dailyScore}
                                                size={40}
                                                strokeWidth={4}
                                                showText={false}
                                            />
                                            <View style={[StyleSheet.absoluteFill, { justifyContent: 'center', alignItems: 'center' }]}>
                                                <Text
                                                    style={[
                                                        styles.calendarDateText,
                                                        // isSelected && styles.calendarDateTextActive, // Disable white text on score ring
                                                        { fontSize: FontSize.sm, fontWeight: 'bold' },
                                                    ]}
                                                >
                                                    {format(day, 'd')}
                                                </Text>
                                            </View>

                                            {/* Selection Indicator Overlay/Ring if needed, or rely on text color/bg */}
                                            {isSelected && (
                                                <View style={[
                                                    StyleSheet.absoluteFill,
                                                    {
                                                        borderRadius: 20,
                                                        borderWidth: 2,
                                                        borderColor: Colors.primary, // Or another selection color
                                                    },
                                                ]} />
                                            )}
                                        </View>
                                    ) : (
                                        <View
                                            style={[
                                                styles.calendarDateCircle,
                                                isSelected && styles.calendarDateCircleActive,
                                            ]}
                                        >
                                            <Text
                                                style={[
                                                    styles.calendarDateText,
                                                    isSelected && styles.calendarDateTextActive,
                                                ]}
                                            >
                                                {format(day, 'd')}
                                            </Text>
                                        </View>
                                    )}
                                </TouchableOpacity>
                            );
                        })}
                    </ScrollView>
                </View>

                {/* ─── Calories Card ──────────────────────────── */}
                <View style={styles.caloriesCard}>
                    <View style={styles.caloriesHeader}>
                        <Text style={styles.caloriesLabel}>CALORIES</Text>
                        <View style={[
                            styles.statusBadge,
                            { backgroundColor: entries.length === 0 ? Colors.textMuted : (isOnTrack ? Colors.success : Colors.error) },
                        ]}>
                            <Text style={styles.statusBadgeText}>
                                {entries.length === 0 ? 'NO DATA' : (isOnTrack ? 'ON TRACK' : 'OVER')}
                            </Text>
                        </View>
                    </View>

                    <View style={styles.caloriesValueRow}>
                        <Text style={styles.caloriesValue}>
                            {todayCalories.toLocaleString()}
                        </Text>
                        <Text style={styles.caloriesTarget}>
                            / {calorieTarget.toLocaleString()}
                        </Text>
                    </View>

                    {/* Progress Bar */}
                    <View style={styles.progressBarBg}>
                        <View
                            style={[
                                styles.progressBarFill,
                                {
                                    width: `${calorieProgress * 100}%`,
                                    backgroundColor: isOnTrack ? Colors.success : Colors.error,
                                },
                            ]}
                        />
                    </View>

                    {/* Average Score (if available) */}
                    {averageScore !== null && (
                        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                            <View style={{
                                width: 40,
                                height: 40,
                                borderRadius: 20,
                                backgroundColor: getScoreColor(averageScore),
                                justifyContent: 'center',
                                alignItems: 'center',
                                marginRight: Spacing.sm,
                            }}>
                                <Text style={{ color: '#FFFFFF', fontWeight: 'bold', fontSize: FontSize.md }}>
                                    {averageScore}
                                </Text>
                            </View>
                            <View>
                                <Text style={{ fontSize: FontSize.sm, fontWeight: 'bold', color: Colors.textPrimary }}>
                                    Average Score
                                </Text>
                                <Text style={{ fontSize: FontSize.xs, color: Colors.textSecondary }}>
                                    Based on today's meals
                                </Text>
                            </View>
                        </View>
                    )}
                </View>

                {/* ─── Nutrient Targets ───────────────────────── */}
                <View style={styles.sectionHeaderRow}>
                    <Text style={styles.sectionLabel}>NUTRIENT TARGETS</Text>
                    <TouchableOpacity onPress={() => setShowNutrients(!showNutrients)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                        <Icon name={showNutrients ? 'chevron-up' : 'chevron-down'} size={20} color={Colors.textSecondary} />
                    </TouchableOpacity>
                </View>

                {showNutrients && (
                    <View style={styles.nutrientGrid}>
                        <NutrientTargetCard
                            label="Carbs"
                            current={todayCarbs}
                            max={TARGETS.carbs}
                            unit="g"
                            color="#4285F4" // Blue
                        />
                        <NutrientTargetCard
                            label="Protein"
                            current={todayProtein}
                            max={TARGETS.protein}
                            unit="g"
                            color="#AB47BC" // Purple
                        />
                        <NutrientTargetCard
                            label="Fats"
                            current={todayFat}
                            max={TARGETS.fat}
                            unit="g"
                            color="#FBC02D" // Yellow-Gold
                        />
                        <NutrientTargetCard
                            label="Fiber"
                            current={todayFiber}
                            max={TARGETS.fiber}
                            unit="g"
                            color="#00C853" // Green
                        />
                        <NutrientTargetCard
                            label="Sugar"
                            current={todaySugar}
                            max={TARGETS.sugar}
                            unit="g"
                            color="#EF5350" // Red
                            isLimit
                        />
                        <NutrientTargetCard
                            label="Sodium"
                            current={todaySodium / 1000} // Convert mg to g
                            max={TARGETS.sodium}
                            unit="g"
                            color="#29B6F6" // Light Blue
                            isLimit
                        />
                    </View>
                )}

                {/* ─── Log New Entry ──────────────────────────── */}
                <Text style={styles.sectionLabel}>LOG NEW ENTRY</Text>
                <View style={styles.logEntryRow}>
                    <TouchableOpacity style={styles.logEntryCard} onPress={handleAIScan} activeOpacity={0.7}>
                        <View style={[styles.logEntryIcon, { backgroundColor: '#E0F7FA' }]}>
                            <Icon name="camera-outline" size={26} color="#00ACC1" />
                        </View>
                        <Text style={styles.logEntryText}>AI Scan</Text>
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.logEntryCard} onPress={handleUpload} activeOpacity={0.7}>
                        <View style={[styles.logEntryIcon, { backgroundColor: '#E3F2FD' }]}>
                            <Icon name="image-outline" size={26} color="#1E88E5" />
                        </View>
                        <Text style={styles.logEntryText}>Upload</Text>
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.logEntryCard} onPress={handleManual} activeOpacity={0.7}>
                        <View style={[styles.logEntryIcon, { backgroundColor: '#FFF3E0' }]}>
                            <Icon name="pencil-outline" size={26} color="#FB8C00" />
                        </View>
                        <Text style={styles.logEntryText}>Manual</Text>
                    </TouchableOpacity>
                </View>

                {/* ─── Logged Meals ───────────────────────────── */}
                <View style={styles.loggedMealsHeader}>
                    <Text style={styles.loggedMealsTitle}>Logged Meals</Text>
                    <TouchableOpacity onPress={() => navigation.navigate('FoodLog')}>
                        <Text style={styles.viewAllText}>View All</Text>
                    </TouchableOpacity>
                </View>

                {/* Loading State for AI Analysis */}
                {pendingAnalysis && pendingAnalysis.status === 'analyzing' && !entries.some(e => e.id === pendingAnalysis.savedEntryId) && (
                    <View style={styles.mealCard}>
                        <View style={[styles.mealImage, { justifyContent: 'center', alignItems: 'center', backgroundColor: Colors.surfaceLight }]}>
                            <ActivityIndicator size="small" color={Colors.primary} />
                        </View>
                        <View style={styles.mealContent}>
                            <View style={styles.mealNameRow}>
                                <Text style={styles.mealName}>Analyzing your meal...</Text>
                            </View>
                            <Text style={styles.mealType}>This may take a few seconds</Text>
                        </View>
                    </View>
                )}

                {entries.length === 0 && (!pendingAnalysis || pendingAnalysis.status !== 'analyzing') ? (
                    <View style={styles.emptyMeals}>
                        <Icon name="restaurant-outline" size={40} color={Colors.textMuted} />
                        <Text style={styles.emptyMealsText}>No meals logged yet</Text>
                        <Text style={styles.emptyMealsSubtext}>
                            Tap one of the options above to get started
                        </Text>
                    </View>
                ) : (
                    entries.map((entry) => (
                        <TouchableOpacity
                            key={entry.id}
                            style={styles.mealCard}
                            onPress={() => navigation.navigate('AnalysisComplete', { analysisId: entry.id })}
                            activeOpacity={0.7}
                        >
                            <Image
                                source={
                                    entry.imageUrl
                                        ? { uri: entry.imageUrl }
                                        : { uri: 'https://via.placeholder.com/150' }
                                }
                                style={styles.mealImage}
                            />
                            <View style={styles.mealContent}>
                                <View style={styles.mealNameRow}>
                                    <Text style={styles.mealName} numberOfLines={1}>
                                        {entry.foodName}
                                    </Text>

                                </View>
                                <View style={styles.mealMeta}>
                                    <Icon name="time-outline" size={14} color={Colors.textSecondary} />
                                    <Text style={styles.mealTime}>
                                        {format(new Date(entry.loggedAt), 'h:mm a')}
                                    </Text>
                                    <View style={styles.dot} />
                                    <Text style={styles.mealType}>
                                        {entry.mealType.charAt(0).toUpperCase() + entry.mealType.slice(1)}
                                    </Text>
                                </View>
                            </View>

                            <ScoreRing
                                score={entry.personalizedScore ?? 0}
                                size={68}
                                strokeWidth={6}
                                showText={true}
                                fontSize={18}
                            />

                        </TouchableOpacity>
                    ))
                )}

                <View style={{ height: 100 }} />
            </ScrollView>
        </View>
    );
}

// ─── Styles ──────────────────────────────────────────────────────
const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background,
    },
    scrollContent: {
        paddingBottom: 40,
    },

    // Header
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: Spacing.xl,
        paddingTop: Math.max(60, 20), // Placeholder, will be overridden by inline style or just use fixed for now if style is static
        paddingBottom: Spacing.md,
    },
    headerTitleContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.sm,
    },
    headerLogo: {
        width: 32,
        height: 32,
    },
    headerTitle: {
        fontSize: FontSize.xl + 4,
        fontWeight: FontWeight.extraBold,
        color: Colors.textPrimary,
    },
    headerActions: {
        flexDirection: 'row',
        gap: Spacing.sm,
    },
    headerIconBtn: {
        width: 42,
        height: 42,
        borderRadius: 21,
        backgroundColor: Colors.surface,
        justifyContent: 'center',
        alignItems: 'center',
        ...Shadows.sm,
    },
    notificationBadge: {
        position: 'absolute',
        top: 10,
        right: 10,
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: '#EF4444',
        borderWidth: 2,
        borderColor: Colors.surface,
    },

    // Calendar Strip
    calendarStrip: {
        marginBottom: Spacing.lg,
        marginTop: Spacing.sm,
    },
    calendarScrollContent: {
        paddingHorizontal: Spacing.xl,
    },
    calendarDay: {
        alignItems: 'center',
        width: DAY_ITEM_WIDTH,
    },
    calendarDayName: {
        fontSize: FontSize.xs,
        color: Colors.textSecondary,
        fontWeight: FontWeight.semiBold,
        marginBottom: Spacing.xs,
        textTransform: 'capitalize',
    },
    calendarDayNameActive: {
        color: Colors.primary,
    },
    calendarDateCircle: {
        width: 40,
        height: 40,
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
    },
    calendarDateCircleActive: {
        backgroundColor: Colors.primary,
    },
    calendarDateText: {
        fontSize: FontSize.md,
        fontWeight: FontWeight.bold,
        color: Colors.textPrimary,
    },
    calendarDateTextActive: {
        color: '#FFFFFF',
    },

    // Calories Card
    caloriesCard: {
        marginHorizontal: Spacing.xl,
        backgroundColor: Colors.surface,
        borderRadius: BorderRadius.xl,
        padding: Spacing.xl,
        marginBottom: Spacing.xl,
        ...Shadows.md,
    },
    caloriesHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: Spacing.sm,
    },
    caloriesLabel: {
        fontSize: FontSize.xs,
        fontWeight: FontWeight.bold,
        color: Colors.textSecondary,
        letterSpacing: 1,
    },
    statusBadge: {
        paddingHorizontal: Spacing.md,
        paddingVertical: 5,
        borderRadius: BorderRadius.full,
    },
    statusBadgeText: {
        fontSize: FontSize.xs - 1,
        fontWeight: FontWeight.bold,
        color: '#FFFFFF',
        letterSpacing: 0.5,
    },
    caloriesValueRow: {
        flexDirection: 'row',
        alignItems: 'baseline',
        marginBottom: Spacing.lg,
    },
    caloriesValue: {
        fontSize: FontSize.display,
        fontWeight: FontWeight.extraBold,
        color: Colors.textPrimary,
    },
    caloriesTarget: {
        fontSize: FontSize.lg,
        fontWeight: FontWeight.semiBold,
        color: Colors.textSecondary,
        marginLeft: 4,
    },
    progressBarBg: {
        height: 10,
        backgroundColor: Colors.surfaceLight,
        borderRadius: 5,
        overflow: 'hidden',
        marginBottom: Spacing.xl,
    },
    progressBarFill: {
        height: '100%',
        borderRadius: 5,
    },
    macroRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    macroItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    macroLabel: {
        fontSize: FontSize.xs - 1,
        fontWeight: FontWeight.bold,
        color: Colors.textSecondary,
        letterSpacing: 0.5,
    },
    macroValue: {
        fontSize: FontSize.sm,
        fontWeight: FontWeight.bold,
    },
    macroBar: {
        width: 24,
        height: 4,
        borderRadius: 2,
    },

    // Log Entry
    sectionLabel: {
        fontSize: FontSize.xs,
        fontWeight: FontWeight.bold,
        color: Colors.textSecondary,
        letterSpacing: 1.5,
        paddingHorizontal: Spacing.xl,
        marginBottom: Spacing.md,
    },
    logEntryRow: {
        flexDirection: 'row',
        paddingHorizontal: Spacing.xl,
        gap: Spacing.md,
        marginBottom: Spacing.xl,
    },
    logEntryCard: {
        flex: 1,
        backgroundColor: Colors.surface,
        borderRadius: BorderRadius.xl,
        paddingVertical: Spacing.lg + 4,
        alignItems: 'center',
        ...Shadows.sm,
    },
    logEntryIcon: {
        width: 52,
        height: 52,
        borderRadius: 26,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: Spacing.sm,
    },
    logEntryText: {
        fontSize: FontSize.sm,
        fontWeight: FontWeight.semiBold,
        color: Colors.textPrimary,
    },

    // Logged Meals
    loggedMealsHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: Spacing.xl,
        marginBottom: Spacing.md,
    },
    loggedMealsTitle: {
        fontSize: FontSize.xl,
        fontWeight: FontWeight.extraBold,
        color: Colors.textPrimary,
    },
    viewAllText: {
        fontSize: FontSize.sm,
        fontWeight: FontWeight.bold,
        color: Colors.success,
    },
    emptyMeals: {
        alignItems: 'center',
        paddingVertical: Spacing.xxxl,
        marginHorizontal: Spacing.xl,
        backgroundColor: Colors.surface,
        borderRadius: BorderRadius.xl,
        ...Shadows.sm,
    },
    emptyMealsText: {
        fontSize: FontSize.md,
        fontWeight: FontWeight.bold,
        color: Colors.textSecondary,
        marginTop: Spacing.md,
    },
    emptyMealsSubtext: {
        fontSize: FontSize.sm,
        color: Colors.textMuted,
        marginTop: Spacing.xs,
    },

    // Meal Card
    mealCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.surface,
        borderRadius: BorderRadius.xl,
        padding: Spacing.md,
        marginHorizontal: Spacing.xl,
        marginBottom: Spacing.md,
        ...Shadows.sm,
    },
    mealImage: {
        width: 68,
        height: 68,
        borderRadius: 20,
        backgroundColor: Colors.surfaceLight,
    },
    mealContent: {
        flex: 1,
        marginLeft: Spacing.md,
        marginRight: Spacing.sm,
    },
    mealNameRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 4,
    },
    mealName: {
        fontSize: FontSize.md,
        fontWeight: FontWeight.bold,
        color: Colors.textPrimary,
        flex: 1,
        marginRight: Spacing.sm,
    },
    mealCalories: {
        fontSize: FontSize.xs,
        fontWeight: FontWeight.semiBold,
        color: Colors.textSecondary,
    },
    mealMeta: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 6,
    },
    mealTime: {
        fontSize: FontSize.xs,
        color: Colors.textSecondary,
        marginLeft: 4,
    },
    dot: {
        width: 3,
        height: 3,
        borderRadius: 1.5,
        backgroundColor: Colors.textMuted,
        marginHorizontal: 8,
    },
    mealType: {
        fontSize: FontSize.xs,
        color: Colors.textSecondary,
    },
    socialRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    socialAvatar: {
        width: 18,
        height: 18,
        borderRadius: 9,
        backgroundColor: Colors.primaryLight,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 6,
    },
    socialText: {
        fontSize: 11,
        color: Colors.primary,
        letterSpacing: 0.5,
    },

    // Nutrient Targets
    sectionHeaderRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingRight: Spacing.xl,
        marginBottom: Spacing.sm,
    },
    nutrientGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        paddingHorizontal: Spacing.xl,
        justifyContent: 'space-between',
        gap: Spacing.md,
        marginBottom: Spacing.xl,
    },
    nutrientCard: {
        width: (width - Spacing.xl * 2 - Spacing.md) / 2, // 2 columns
        backgroundColor: Colors.surface,
        borderRadius: BorderRadius.xl, // More rounded like screenshot
        padding: Spacing.md + 2,
        ...Shadows.sm,
        // Make it look "puffy" / soft
        borderWidth: 1,
        borderColor: Colors.surfaceLight,
    },
    nutrientHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: Spacing.sm,
        alignItems: 'baseline',
    },
    nutrientLabel: {
        fontSize: FontSize.sm,
        fontWeight: FontWeight.bold,
        color: Colors.textPrimary,
    },
    nutrientValue: {
        fontSize: FontSize.xs,
        color: Colors.textSecondary,
    },
    nutrientBarBg: {
        height: 8,
        backgroundColor: Colors.surfaceLight, // Very light grey/white
        borderRadius: 4,
        overflow: 'hidden',
    },
    nutrientBarFill: {
        height: '100%',
        borderRadius: 4,
    },
});

// ─── Helper Component ─────────────────────────────────────────────
interface NutrientCardProps {
    label: string;
    current: number;
    max: number;
    unit: string;
    color: string;
    isLimit?: boolean;
}

function NutrientTargetCard({ label, current, max, unit, color, isLimit }: NutrientCardProps) {
    const progress = Math.min(Math.max(current / max, 0), 1);
    const displayCurrent = current % 1 === 0 ? current : current.toFixed(1);
    const isOverLimit = isLimit && current > max;

    return (
        <View style={styles.nutrientCard}>
            <View style={styles.nutrientHeader}>
                <Text style={styles.nutrientLabel}>{label}</Text>
                <Text style={styles.nutrientValue}>
                    <Text style={{
                        color: isOverLimit ? Colors.error : Colors.textSecondary,
                        fontWeight: isOverLimit ? 'bold' : 'normal',
                    }}>
                        {displayCurrent}
                    </Text>
                    /{max}{unit}
                </Text>
            </View>
            <View style={styles.nutrientBarBg}>
                <View
                    style={[
                        styles.nutrientBarFill,
                        {
                            width: `${progress * 100}%`,
                            backgroundColor: isOverLimit ? Colors.error : color,
                        },
                    ]}
                />
            </View>
        </View>
    );
}
