import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Icon from 'react-native-vector-icons/Ionicons';

import { supabase } from '../../services/supabase';
import { useAuth } from '../../context/AuthContext';
import { ProfileStackParamList, User } from '../../types';
import { Colors, Shadows } from '../../constants/theme';
import { getBlockedUserIds, unblockUser } from '../../services/moderationService';

type Nav = NativeStackNavigationProp<ProfileStackParamList>;

export default function BlockedUsersScreen() {
    const navigation = useNavigation<Nav>();
    const { user } = useAuth();
    const [blockedUsers, setBlockedUsers] = useState<User[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (user) {
            fetchBlockedUsers();
        }
    }, [user]);

    const fetchBlockedUsers = async () => {
        try {
            if (!user) {return;}
            setLoading(true);
            const bIds = await getBlockedUserIds(user.id);

            if (bIds.length === 0) {
                setBlockedUsers([]);
                setLoading(false);
                return;
            }

            const { data, error } = await supabase
                .from('users')
                .select('id, display_name, avatar_url')
                .in('id', bIds);

            if (error) {throw error;}

            const mappedUsers = data.map(u => ({
                id: u.id,
                displayName: u.display_name,
                avatarUrl: u.avatar_url,
                email: '',
                familyId: null,
                role: 'member' as const,
                createdAt: '',
            }));

            setBlockedUsers(mappedUsers);
        } catch (error) {
            console.error('Error fetching blocked users:', error);
            Alert.alert('Error', 'Failed to load blocked users');
        } finally {
            setLoading(false);
        }
    };

    const handleUnblock = (blockedId: string, displayName: string) => {
        if (!user) {return;}

        Alert.alert(
            'Unblock User?',
            `You will be able to receive messages from ${displayName} again.`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Unblock',
                    onPress: async () => {
                        try {
                            await unblockUser(user.id, blockedId);
                            setBlockedUsers(prev => prev.filter(u => u.id !== blockedId));
                        } catch (error) {
                            console.error('Error unblocking user:', error);
                            Alert.alert('Error', 'Could not unblock user.');
                        }
                    },
                },
            ]
        );
    };

    const renderItem = ({ item }: { item: User }) => (
        <View style={styles.card}>
            <View style={styles.infoContainer}>
                <View style={styles.avatar}>
                    <Text style={styles.avatarText}>
                        {item.displayName.substring(0, 2).toUpperCase()}
                    </Text>
                </View>
                <Text style={styles.name}>{item.displayName}</Text>
            </View>
            <TouchableOpacity
                style={styles.unblockButton}
                onPress={() => handleUnblock(item.id, item.displayName)}
            >
                <Text style={styles.unblockText}>Unblock</Text>
            </TouchableOpacity>
        </View>
    );

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                    <Icon name="arrow-back" size={24} color={Colors.textPrimary} />
                </TouchableOpacity>
                <Text style={styles.title}>Blocked Users</Text>
                <View style={{ width: 40 }} />
            </View>

            {loading ? (
                <View style={styles.centerContainer}>
                    <ActivityIndicator size="large" color={Colors.primary} />
                </View>
            ) : (
                <FlatList
                    data={blockedUsers}
                    renderItem={renderItem}
                    keyExtractor={item => item.id}
                    contentContainerStyle={styles.listContent}
                    ListEmptyComponent={
                        <View style={styles.emptyState}>
                            <Icon name="shield-checkmark-outline" size={48} color={Colors.textSecondary} />
                            <Text style={styles.emptyTitle}>You haven't blocked anyone</Text>
                            <Text style={styles.emptyText}>
                                Users you block will appear here. You can unblock them at any time.
                            </Text>
                        </View>
                    }
                />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.background },
    header: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        paddingHorizontal: 20, paddingTop: 60, paddingBottom: 20,
    },
    backButton: { padding: 8, backgroundColor: Colors.surface, borderRadius: 20, ...Shadows.sm },
    title: { fontSize: 20, fontWeight: '800', color: Colors.textPrimary, fontFamily: 'Nunito_800ExtraBold' },
    centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    listContent: { padding: 20 },
    card: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        backgroundColor: Colors.surface, borderRadius: 16, padding: 16, marginBottom: 12, ...Shadows.sm,
    },
    infoContainer: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#F3F4F6', alignItems: 'center', justifyContent: 'center' },
    avatarText: { fontSize: 14, fontWeight: '800', color: '#6B7280', fontFamily: 'Nunito_800ExtraBold' },
    name: { fontSize: 16, fontWeight: '700', color: Colors.textPrimary, fontFamily: 'Nunito_700Bold' },
    unblockButton: { paddingVertical: 6, paddingHorizontal: 12, borderRadius: 12, backgroundColor: '#FEE2E2' },
    unblockText: { fontSize: 13, fontWeight: '700', color: '#DC2626', fontFamily: 'Nunito_700Bold' },
    emptyState: { alignItems: 'center', paddingTop: 80, paddingHorizontal: 40 },
    emptyTitle: { fontSize: 18, fontWeight: '800', color: Colors.textPrimary, marginTop: 16, marginBottom: 8, fontFamily: 'Nunito_800ExtraBold', textAlign: 'center' },
    emptyText: { fontSize: 14, color: Colors.textSecondary, textAlign: 'center', fontFamily: 'Nunito_600SemiBold', lineHeight: 22 },
});
