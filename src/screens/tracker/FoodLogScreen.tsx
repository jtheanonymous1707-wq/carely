import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    TouchableOpacity,
    Alert,
    Image,
    TextInput,
    ActivityIndicator,
    Dimensions,
} from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { FoodEntry, FoodDatabaseItem, SavedFood } from '../../types';
import { Colors, Spacing, BorderRadius, FontSize, FontWeight, Shadows } from '../../constants/theme';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { DigestStackParamList } from '../../types';
import { format } from 'date-fns';
import { useAnalysis } from '../../context/AnalysisContext';
import { FoodDatabaseService } from '../../services/foodDatabaseService';
import { supabase } from '../../services/supabase';
import Icon from 'react-native-vector-icons/Ionicons';
import { database } from '../../database';
import FoodEntryModel from '../../database/models/FoodEntry';
import { Q } from '@nozbe/watermelondb';

type Nav = NativeStackNavigationProp<DigestStackParamList, 'FoodLog'>;

const { width } = Dimensions.get('window');

type TabOption = 'All' | 'Mine' | 'Saved';

// Helper to convert WatermelonDB model to plain object
const modelToPlain = (model: any): FoodEntry => {
    // If it's already a plain object/has no model methods, return as is (mostly)
    // But 'Mine' tab items are Models, so they fail navigation serialization.
    return {
        id: model.id,
        userId: model.userId || model.user_id,
        familyId: model.familyId || model.family_id || null,
        foodName: model.foodName || model.food_name,
        calories: model.calories,
        protein: model.protein,
        carbs: model.carbs,
        fat: model.fat,
        fiber: model.fiber || 0,
        sugar: model.sugar || 0,
        sodium: model.sodium || 0,
        ingredients: model.ingredients || [],
        mealType: model.mealType || model.meal_type,
        source: model.source,
        imageUrl: model.imageUrl || model.image_url || null,
        loggedAt: model.loggedAt instanceof Date ? model.loggedAt.toISOString() : model.loggedAt,
        personalizedScore: model.personalizedScore || model.personalized_score,
        scoreBreakdown: model.scoreBreakdown || model.score_breakdown,
        processingStatus: model.processingStatus || model.processing_status,
        isFood: model.isFood !== undefined ? model.isFood : (model.is_food !== undefined ? model.is_food : true),
        errorMessage: model.errorMessage || model.error_message,
    };
};

export default function FoodLogScreen() {
    const navigation = useNavigation<Nav>();
    const { userProfile, user } = useAuth();
    const { pendingAnalysis, startAnalysis, clearAnalysis, retryAnalysis } = useAnalysis();

    // UI State
    const [selectedTab, setSelectedTab] = useState<TabOption>('All');
    const [searchQuery, setSearchQuery] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [lastVisible, setLastVisible] = useState<string | null>(null); // Use date or ID for cursor
    const [loadingMore, setLoadingMore] = useState(false);
    const [hasMore, setHasMore] = useState(true);
    const LIMIT = 50;

    // Data State
    const [allFoods, setAllFoods] = useState<FoodDatabaseItem[]>([]);
    const [myHistory, setMyHistory] = useState<FoodEntry[]>([]);
    const [savedFoods, setSavedFoods] = useState<SavedFood[]>([]);

    // Helper to map Supabase result to FoodEntry
    const mapToFoodEntry = (data: any): FoodEntry => ({
        id: data.id,
        userId: data.user_id,
        familyId: data.family_id,
        foodName: data.food_name,
        calories: data.calories,
        protein: data.protein,
        carbs: data.carbs,
        fat: data.fat,
        fiber: data.fiber || 0,
        sugar: data.sugar || 0,
        sodium: data.sodium || 0,
        ingredients: data.ingredients || [],
        mealType: data.meal_type,
        source: data.source,
        imageUrl: data.image_url,
        loggedAt: data.logged_at, // ISO string
        personalizedScore: data.personalized_score,
        scoreBreakdown: data.score_breakdown,
        processingStatus: data.processing_status || data.status,
    });

    // Seed DB once on mount (dev only ideally, but fine for now)
    useEffect(() => {
        FoodDatabaseService.seedInitialFoods();
    }, []);

    // Fetch ALL foods
    useEffect(() => {
        const fetchAll = async () => {
            setIsLoading(true);
            const foods = await FoodDatabaseService.getAllFoods();
            setAllFoods(foods);
            setIsLoading(false);
        };
        fetchAll();
    }, []);

    // Derived Data for UI
    const filteredData = useMemo(() => {
        const queryLower = searchQuery.toLowerCase();

        let data: any[] = [];

        if (selectedTab === 'All') {
            data = allFoods.filter(f =>
                f.name.toLowerCase().includes(queryLower) ||
                f.category.toLowerCase().includes(queryLower)
            );
        } else if (selectedTab === 'Mine') {
            data = myHistory.filter(f =>
                f.foodName?.toLowerCase().includes(queryLower)
            );
        } else {
            data = savedFoods.filter(f =>
                f.name.toLowerCase().includes(queryLower)
            );
        }

        return data;
    }, [selectedTab, searchQuery, allFoods, myHistory, savedFoods]);

    // Fetch MINE (User History) - WatermelonDB
    useEffect(() => {
        if (!user) {
            setMyHistory([]);
            return;
        }

        // Reset state
        setMyHistory([]);

        const query = database.get<FoodEntryModel>('food_entries')
            .query(
                Q.where('user_id', user.id),
                Q.sortBy('logged_at', Q.desc)
            );

        const subscription = query.observe().subscribe((data) => {
            // WatermelonDB returns Model objects.
            // We cast them to any or map them if necessary, but the Model structure should align with usage.
            setMyHistory(data as unknown as FoodEntry[]);
        });

        return () => subscription.unsubscribe();
    }, [user]);

    // Load More - Pagination for WatermelonDB?
    // WatermelonDB loads all matching records in `observe()`.
    // For large lists, we might want `Q.take(LIMIT)` and increase limit?
    // But `observe()` with dynamic limit is tricky without re-subscribing.
    // For now, let's load all (offline DB is fast) or cap at 100/200 for performance.
    // If needed, we can implement "Increase Limit" state.

    // Load More (Placeholder for now as WatermelonDB observes all)
    const loadMore = () => {
        // No-op for now
    };

    const deleteEntry = useCallback(async (id: string, isSavedItem = false) => {
        Alert.alert('Delete Item', 'Are you sure?', [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Delete',
                style: 'destructive',
                onPress: async () => {
                    if (!user) {return;}

                    if (isSavedItem) {
                        await FoodDatabaseService.unsaveFood(user.id, id);
                        // Refresh saved list
                        const saved = await FoodDatabaseService.getSavedFoods(user.id);
                        setSavedFoods(saved);
                    } else {
                        try {
                            await database.write(async () => {
                                const entry = await database.get<FoodEntryModel>('food_entries').find(id);
                                await entry.markAsDeleted();
                            });
                        } catch (error) {
                            console.error('Error deleting entry:', error);
                            Alert.alert('Error', 'Failed to delete item');
                        }
                    }
                },
            },
        ]);
    }, [user]);

    const handleSaveToggle = async (item: FoodDatabaseItem | FoodEntry | SavedFood) => {
        if (!user) {return;}
        // Determine if currently saved
        let isSaved = false;
        let foodName = '';

        if (selectedTab === 'All') {
            isSaved = savedFoods.some(sf => sf.name === (item as FoodDatabaseItem).name);
            foodName = (item as FoodDatabaseItem).name;
        } else if (selectedTab === 'Mine') {
            // For Mine items, we match by name
            const fe = item as FoodEntry;
            isSaved = savedFoods.some(sf => sf.name === fe.foodName);
            foodName = fe.foodName;
        } else {
            isSaved = true;
            foodName = (item as SavedFood).name;
        }

        if (isSaved) {
            // Find the saved ID
            const savedItem = savedFoods.find(sf => sf.name === foodName);
            if (savedItem) {
                await FoodDatabaseService.unsaveFood(user.id, savedItem.id);
            }
        } else {
            // Save it
            await FoodDatabaseService.saveFood(user.id, item);
        }

        // Refresh saved foods
        const saved = await FoodDatabaseService.getSavedFoods(user.id);
        setSavedFoods(saved);
    };

    const handleRetry = async (entryId: string) => {
        try {
            await retryAnalysis(entryId);
            Alert.alert('Retrying', 'Analysis restarted.');
        } catch (e: any) {
            Alert.alert('Error', e.message || 'Failed to retry.');
        }
    };


    // Render Items
    const renderFoodItem = ({ item }: { item: any }) => {
        let name, calories, subText, id, imageUrl, isSaved;
        let processingStatus: string | undefined;

        if (selectedTab === 'All') {
            const food = item as FoodDatabaseItem;
            name = food.name;
            calories = food.calories;
            subText = `${food.servingSize} • ${food.category}`;
            id = food.id;
            imageUrl = food.imageUrl;
            isSaved = savedFoods.some(sf => sf.name === food.name);
        } else if (selectedTab === 'Mine') {
            const food = item as FoodEntry;
            name = food.foodName;
            calories = food.calories;
            // Parse ISO string date
            const date = new Date(food.loggedAt);
            subText = format(date, 'MMM d, h:mm a');
            id = food.id;
            imageUrl = food.imageUrl;
            isSaved = savedFoods.some(sf => sf.name === food.foodName);
            processingStatus = food.processingStatus;
        } else {
            const food = item as SavedFood;
            name = food.name;
            calories = food.calories;
            const date = new Date(food.savedAt);
            subText = `Saved on ${format(date, 'MMM d')}`;
            id = food.id;
            imageUrl = food.imageUrl;
            isSaved = true;
        }

        const isFailed = processingStatus === 'failed';
        const isAnalyzing = processingStatus === 'analyzing' || processingStatus === 'pending';

        return (
            <TouchableOpacity
                style={styles.foodCard}
                onPress={() => {
                    if (isFailed) {
                        handleRetry(id);
                        return;
                    }
                    if (isAnalyzing) {return;} // Ignore taps while analyzing

                    // All items from Food Database should be treated as "Add to Log" templates
                    if (selectedTab === 'Mine') {
                        navigation.navigate('AnalysisComplete', {
                            analysisId: id,
                            preloadedData: modelToPlain(item),
                        });
                    } else if (selectedTab === 'Saved') {
                        navigation.navigate('AnalysisComplete', {
                            analysisId: id,
                            preloadedData: item as SavedFood,
                        });
                    } else {
                        // For database items...
                        navigation.navigate('AnalysisComplete', {
                            analysisId: id,
                            preloadedData: item as FoodDatabaseItem,
                        });
                    }
                }}
                onLongPress={() => {
                    if (selectedTab === 'Mine') {
                        deleteEntry(id, false); // false for not a saved item
                    } else if (selectedTab === 'Saved') {
                        deleteEntry(id, true); // true for a saved item
                    }
                }}
                activeOpacity={0.7}
            >
                <View style={styles.foodIcon}>
                    {imageUrl ? (
                        <Image source={{ uri: imageUrl }} style={{ width: '100%', height: '100%' }} />
                    ) : (
                        <Text style={{ fontSize: 20 }}>🍎</Text>
                    )}
                    {isAnalyzing && (
                        <View style={{ ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.3)', justifyContent: 'center', alignItems: 'center' }}>
                            <ActivityIndicator size="small" color="#FFF" />
                        </View>
                    )}
                </View>

                <View style={styles.foodContent}>
                    <Text style={[styles.foodName, isFailed && { color: Colors.error }]} numberOfLines={1}>
                        {isFailed ? 'Analysis Failed' : (isAnalyzing ? 'Analyzing...' : name)}
                    </Text>
                    <Text style={styles.foodSubText}>
                        {isFailed ? 'Tap to retry' : subText}
                    </Text>
                </View>

                {isFailed ? (
                    <TouchableOpacity onPress={() => handleRetry(id)} style={{ padding: 8 }}>
                        <Icon name="refresh-circle" size={32} color={Colors.error} />
                    </TouchableOpacity>
                ) : (
                    <View style={{ alignItems: 'flex-end', marginRight: Spacing.md }}>
                        {isAnalyzing ? (
                            <Text style={styles.calLabel}>Wait...</Text>
                        ) : (
                            <>
                                <Text style={styles.caloriesText}>{calories}</Text>
                                <Text style={styles.calLabel}>kcal</Text>
                            </>
                        )}
                    </View>
                )}

                {!isFailed && !isAnalyzing && (
                    <TouchableOpacity
                        style={[styles.saveButton, isSaved && styles.saveButtonActive]}
                        onPress={() => handleSaveToggle(item)}
                    >
                        <Icon
                            name={isSaved ? 'bookmark' : 'bookmark-outline'}
                            size={20}
                            color={isSaved ? Colors.primary : Colors.textSecondary}
                        />
                    </TouchableOpacity>
                )}
            </TouchableOpacity>
        );
    };

    return (
        <View style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <TouchableOpacity
                        onPress={() => navigation.goBack()}
                        style={{ marginRight: Spacing.md }}
                    >
                        <Icon name="arrow-back" size={24} color={Colors.textPrimary} />
                    </TouchableOpacity>
                    <View>
                        <Text style={styles.headerTitle}>Food Database</Text>
                        <Text style={styles.headerSubtitle}>Explore, track, and save</Text>
                    </View>
                </View>
            </View>

            {/* Search Bar */}
            <View style={styles.searchContainer}>
                <View style={styles.searchBar}>
                    <Icon name="search" size={20} color={Colors.textSecondary} style={{ marginRight: Spacing.sm }} />
                    <TextInput
                        style={styles.searchInput}
                        placeholder={`Search ${selectedTab.toLowerCase()}...`}
                        placeholderTextColor={Colors.textSecondary}
                        value={searchQuery}
                        onChangeText={setSearchQuery}
                    />
                    {searchQuery.length > 0 && (
                        <TouchableOpacity onPress={() => setSearchQuery('')}>
                            <Icon name="close-circle" size={18} color={Colors.textMuted} />
                        </TouchableOpacity>
                    )}
                </View>
            </View>

            {/* Tabs */}
            <View style={styles.tabsContainer}>
                {(['All', 'Mine', 'Saved'] as TabOption[]).map((tab) => (
                    <TouchableOpacity
                        key={tab}
                        style={[styles.tab, selectedTab === tab && styles.tabActive]}
                        onPress={() => setSelectedTab(tab)}
                        activeOpacity={0.8}
                    >
                        <Text style={[styles.tabText, selectedTab === tab && styles.tabTextActive]}>
                            {tab}
                        </Text>
                    </TouchableOpacity>
                ))}
            </View>

            {/* Analysis Status (if any) */}
            {
                pendingAnalysis && pendingAnalysis.status === 'analyzing' && (
                    <View style={styles.analysisBanner}>
                        <ActivityIndicator color={'#FFFFFF'} size="small" />
                        <Text style={styles.analysisBannerText}>Analyzing food entry...</Text>
                    </View>
                )
            }

            {/* List Content */}
            <FlatList
                data={filteredData}
                keyExtractor={(item) => item.id || Math.random().toString()}
                renderItem={renderFoodItem}
                contentContainerStyle={styles.listContent}
                showsVerticalScrollIndicator={false}
                ListEmptyComponent={
                    <View style={styles.emptyContainer}>
                        <Text style={styles.emptyText}>
                            {isLoading ? 'Loading...' : `No items found in ${selectedTab}`}
                        </Text>
                    </View>
                }
                onEndReached={selectedTab === 'Mine' ? loadMore : undefined}
                onEndReachedThreshold={0.5}
                ListFooterComponent={
                    loadingMore && selectedTab === 'Mine' ? (
                        <ActivityIndicator size="small" color={Colors.primary} style={{ marginVertical: 20 }} />
                    ) : null
                }
            />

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
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        paddingHorizontal: Spacing.xl,
        paddingTop: 60,
        marginBottom: Spacing.lg,
    },
    headerTitle: {
        fontSize: 30, // Slightly smaller than previous to fit
        fontWeight: '800',
        color: Colors.textPrimary,
    },
    headerSubtitle: {
        fontSize: FontSize.md,
        color: Colors.textSecondary,
        marginTop: 4,
    },

    searchContainer: {
        paddingHorizontal: Spacing.xl,
        marginBottom: Spacing.md,
    },
    searchBar: {
        height: 50,
        backgroundColor: Colors.surface,
        borderRadius: 25,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: Spacing.lg,
        ...Shadows.sm,
    },
    searchInput: {
        flex: 1,
        fontSize: FontSize.md,
        color: Colors.textPrimary,
    },
    tabsContainer: {
        flexDirection: 'row',
        paddingHorizontal: Spacing.xl,
        marginBottom: Spacing.lg,
        gap: Spacing.md,
    },
    tab: {
        flex: 1,
        height: 36,
        borderRadius: 18,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: Colors.surface,
        ...Shadows.sm,
        borderWidth: 1,
        borderColor: 'transparent',
    },
    tabActive: {
        backgroundColor: Colors.primary,
        borderColor: Colors.primary,
    },
    tabText: {
        fontSize: FontSize.sm,
        fontWeight: '700',
        color: Colors.textSecondary,
    },
    tabTextActive: {
        color: '#FFFFFF',
    },
    listContent: {
        paddingHorizontal: Spacing.xl,
        paddingBottom: 100,
    },
    foodCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.surface,
        borderRadius: BorderRadius.xl,
        padding: Spacing.md,
        marginBottom: Spacing.md,
        ...Shadows.sm,
    },
    foodIcon: {
        width: 50,
        height: 50,
        borderRadius: 16,
        backgroundColor: Colors.surfaceLight,
        justifyContent: 'center',
        alignItems: 'center',
        overflow: 'hidden',
    },
    foodContent: {
        flex: 1,
        marginLeft: Spacing.md,
    },
    foodName: {
        fontSize: FontSize.md,
        fontWeight: '700',
        color: Colors.textPrimary,
    },
    foodSubText: {
        fontSize: 12,
        color: Colors.textSecondary,
        marginTop: 2,
    },
    caloriesText: {
        fontSize: FontSize.md,
        fontWeight: '800',
        color: Colors.textPrimary,
    },
    calLabel: {
        fontSize: 10,
        color: Colors.textSecondary,
        fontWeight: '600',
    },
    saveButton: {
        padding: 8,
        marginLeft: Spacing.xs,
    },
    saveButtonActive: {
        // Optional active style
    },
    emptyContainer: {
        paddingVertical: 40,
        alignItems: 'center',
    },
    emptyText: {
        color: Colors.textMuted,
        fontStyle: 'italic',
    },
    analysisBanner: {
        marginHorizontal: Spacing.xl,
        marginBottom: Spacing.md,
        padding: Spacing.sm,
        backgroundColor: Colors.primary,
        borderRadius: BorderRadius.lg,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
    },
    analysisBannerText: {
        color: '#FFFFFF',
        fontSize: FontSize.sm,
        fontWeight: '600',
    },
});
