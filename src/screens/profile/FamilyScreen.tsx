import React, { useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    TextInput,
    Alert,
    Share,
    ActivityIndicator,
    Image,
    Platform,
} from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { useFamily } from '../../context/FamilyContext';
import { Colors, Spacing, BorderRadius, FontSize, FontWeight, Shadows } from '../../constants/theme';
import { useNavigation } from '@react-navigation/native';
import * as Clipboard from 'expo-clipboard';

export default function FamilyScreen() {
    const navigation = useNavigation();
    const { userProfile } = useAuth();
    const { family, members, joinFamily, leaveFamily, removeMember, loading } = useFamily();
    const [inviteCode, setInviteCode] = useState('');
    const [joining, setJoining] = useState(false);

    const handleJoin = async () => {
        if (!inviteCode.trim()) {
            Alert.alert('Error', 'Please enter an invite code');
            return;
        }
        setJoining(true);
        try {
            await joinFamily(inviteCode.trim());
        } catch (error: any) {
            Alert.alert('Error', error.message);
        } finally {
            setJoining(false);
        }
    };

    const activeInviteCode = family?.inviteCode || userProfile?.inviteCode;

    const handleShareCode = async () => {
        if (!activeInviteCode) { return; }
        try {
            await Share.share({
                message: `Join my family on Carelysis! Use invite code: ${activeInviteCode}`,
            });
        } catch { }
    };

    const handleCopyCode = async () => {
        if (!activeInviteCode) {return;}
        await Clipboard.setStringAsync(activeInviteCode);
        Alert.alert('Copied!', 'Invite code copied to clipboard');
    };

    const handleLeave = () => {
        Alert.alert('Leave Family', 'Are you sure you want to leave?', [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Leave', style: 'destructive', onPress: leaveFamily },
        ]);
    };

    if (!family) {
        return (
            <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => navigation.goBack()}>
                        <Text style={styles.backButton}>← Back</Text>
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Join Family</Text>
                    <View style={{ width: 60 }} />
                </View>

                {/* Your Invite Code (New Section) */}
                <View style={styles.inviteCardContainer}>
                    <Text style={styles.inviteTitle}>Stats are better together!</Text>
                    <Text style={styles.inviteSubtitle}>
                        Share your code. When others join, a family is created automatically.
                    </Text>

                    <View style={styles.codeContainer}>
                        <Text style={styles.codeLabel}>YOUR INVITE CODE</Text>
                        <Text style={styles.codeText}>{(userProfile?.inviteCode || '...').split('').join(' ')}</Text>

                        <TouchableOpacity style={styles.shareBtn} onPress={handleShareCode} activeOpacity={0.8}>
                            <Text style={styles.shareBtnIcon}>🔗</Text>
                            <Text style={styles.shareBtnText}>Share Code</Text>
                        </TouchableOpacity>

                        <TouchableOpacity style={styles.copyBtn} onPress={handleCopyCode}>
                            <Text style={styles.copyIcon}>📋</Text>
                            <Text style={styles.copyText}>Copy code to clipboard</Text>
                        </TouchableOpacity>
                    </View>
                </View>

                {/* Join Family */}
                <View style={styles.card}>
                    <Text style={styles.cardTitle}>Join a Family</Text>
                    <TextInput
                        style={styles.input}
                        value={inviteCode}
                        onChangeText={setInviteCode}
                        placeholder="Enter invite code"
                        placeholderTextColor={Colors.textMuted}
                        autoCapitalize="characters"
                    />
                    <TouchableOpacity
                        style={[styles.secondaryButton, joining && styles.buttonDisabled]}
                        onPress={handleJoin}
                        disabled={joining}
                    >
                        {joining ? (
                            <ActivityIndicator color={Colors.primary} />
                        ) : (
                            <Text style={styles.secondaryButtonText}>Join Family</Text>
                        )}
                    </TouchableOpacity>
                </View>

                <View style={{ padding: 20, alignItems: 'center' }}>
                    <Text style={{ color: Colors.textSecondary, textAlign: 'center' }}>
                        Or enter someone else's code to join their family.
                    </Text>
                </View>
            </ScrollView>
        );
    }

    // Formatted Invite Code with spaces
    const formattedCode = (activeInviteCode || '').split('').join(' ');

    return (
        <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()}>
                    <Text style={styles.backButton}>‹ Back</Text>
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Family Group</Text>
                <View style={{ width: 60 }} />
            </View>

            {/* Invite Card */}
            <View style={styles.inviteCardContainer}>
                <View style={styles.iconCircle}>
                    <Text style={{ fontSize: 32 }}>🎉</Text>
                </View>
                <Text style={styles.inviteTitle}>Share to grow your family!</Text>
                <Text style={styles.inviteSubtitle}>
                    Invite your loved ones to start{'\n'}managing health and tasks together.
                </Text>

                <View style={styles.codeContainer}>
                    <Text style={styles.codeLabel}>INVITE CODE</Text>
                    <Text style={styles.codeText}>{formattedCode}</Text>

                    <TouchableOpacity style={styles.shareBtn} onPress={handleShareCode} activeOpacity={0.8}>
                        <Text style={styles.shareBtnIcon}>🔗</Text>
                        <Text style={styles.shareBtnText}>Send Invitation</Text>
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.copyBtn} onPress={handleCopyCode}>
                        <Text style={styles.copyIcon}>📋</Text>
                        <Text style={styles.copyText}>Copy code to clipboard</Text>
                    </TouchableOpacity>
                </View>
            </View>

            {/* Members Section */}
            <View style={styles.membersHeader}>
                <Text style={styles.membersTitle}>Members ({members.length})</Text>
                <Text style={styles.membersSpace}>Space for {Math.max(0, 6 - members.length)} more</Text>
            </View>

            {/* Existing Members */}
            {members.map((member) => (
                <View key={member.id} style={styles.memberCardNew}>
                    {member.avatarUrl ? (
                        <Image source={{ uri: member.avatarUrl }} style={styles.memberAvatarNew} />
                    ) : (
                        <View style={[styles.memberAvatarNew, { backgroundColor: Colors.primary + '20' }]}>
                            <Text style={{ fontSize: 18, color: Colors.primary, fontWeight: 'bold' }}>
                                {member.displayName?.charAt(0)?.toUpperCase()}
                            </Text>
                        </View>
                    )}
                    <View style={styles.memberInfo}>
                        <Text style={styles.memberNameNew}>{member.displayName}</Text>
                        <Text style={styles.memberRoleNew}>
                            {member.role === 'admin' ? 'Group Creator (Admin)' : 'Member'}
                        </Text>
                    </View>
                    <Text style={styles.memberChevron}>›</Text>
                </View>
            ))}

            {/* Add Member Card */}
            <TouchableOpacity style={styles.addMemberCard} onPress={handleShareCode}>
                <View style={styles.addIconCircle}>
                    <Text style={{ fontSize: 24, color: Colors.textSecondary }}>👤+</Text>
                </View>
                <Text style={styles.addMemberTitle}>Add Family Member</Text>
                <Text style={styles.addMemberSubtitle}>
                    Share tasks, schedules, and health records with{'\n'}partners or kids.
                </Text>
            </TouchableOpacity>

            {/* Pro Tip */}
            <View style={styles.proTipCard}>
                <View style={styles.proTipIcon}>
                    <Text style={{ fontSize: 20 }}>ℹ️</Text>
                </View>
                <Text style={styles.proTipText}>
                    <Text style={{ fontWeight: 'bold', color: '#3B82F6' }}>Pro Tip: </Text>
                    Families with 3+ members stay 40% more active in their health goals!
                </Text>
            </View>

            {/* Leave Family Button */}
            <TouchableOpacity style={styles.leaveButtonNew} onPress={handleLeave}>
                <Text style={styles.leaveTextNew}>Leave Family</Text>
            </TouchableOpacity>

        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#FAFAFA' }, // Light off-white bg
    scrollContent: { paddingBottom: 60 },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: Spacing.xl,
        paddingTop: Platform.OS === 'ios' ? 60 : 40,
        paddingBottom: Spacing.lg,
    },
    backButton: { fontSize: FontSize.md, color: Colors.error + '90', fontWeight: FontWeight.medium }, // Using error color for 'pinkish' tone or revert to primary
    headerTitle: { fontSize: FontSize.xl, fontWeight: 'bold', color: Colors.textPrimary },

    // Invitation Card
    inviteCardContainer: {
        backgroundColor: '#FFF0F3', // Very light pink bg
        borderRadius: 24,
        marginHorizontal: Spacing.xl,
        paddingVertical: 32,
        paddingHorizontal: Spacing.lg,
        alignItems: 'center',
        marginBottom: Spacing.xl,
        borderWidth: 1,
        borderColor: '#FFE4E8',
        ...Shadows.sm,
    },
    iconCircle: {
        width: 64,
        height: 64,
        borderRadius: 32,
        backgroundColor: '#FFFFFF',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: Spacing.lg,
        ...Shadows.sm,
    },
    inviteTitle: {
        fontSize: 18,
        fontWeight: '800',
        color: Colors.textPrimary,
        marginBottom: Spacing.xs,
        textAlign: 'center',
    },
    inviteSubtitle: {
        fontSize: 14,
        color: Colors.textSecondary,
        textAlign: 'center',
        marginBottom: 24,
        lineHeight: 20,
    },
    codeContainer: {
        width: '100%',
        backgroundColor: '#FFFFFF',
        borderRadius: 20,
        padding: Spacing.xl,
        alignItems: 'center',
        borderStyle: 'dashed',
        borderWidth: 2,
        borderColor: '#FFD1DC',
    },
    codeLabel: {
        fontSize: 10,
        fontWeight: 'bold',
        color: Colors.error, // Pinkish red
        letterSpacing: 1.5,
        marginBottom: Spacing.sm,
        textTransform: 'uppercase',
    },
    codeText: {
        fontSize: 28,
        fontWeight: '800',
        color: Colors.error, // Pinkish red
        letterSpacing: 2,
        marginBottom: 20,
    },
    shareBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#FF949F', // Pink button
        paddingVertical: 14,
        paddingHorizontal: 32,
        borderRadius: 30,
        width: '100%',
        marginBottom: 16,
        shadowColor: '#FF949F',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 4,
    },
    shareBtnIcon: { marginRight: 8, fontSize: 16, color: '#FFF' },
    shareBtnText: { color: '#FFF', fontWeight: 'bold', fontSize: 16 },
    copyBtn: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    copyIcon: { fontSize: 14, color: Colors.textMuted, marginRight: 6 },
    copyText: { fontSize: 14, color: Colors.textMuted, fontWeight: '500' },

    // Members Headers
    membersHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: Spacing.xl,
        marginBottom: Spacing.md,
    },
    membersTitle: { fontSize: 18, fontWeight: 'bold', color: Colors.textPrimary },
    membersSpace: { fontSize: 12, color: '#FF949F', fontWeight: '500' },

    // Member Card
    memberCardNew: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFFFFF',
        marginHorizontal: Spacing.xl,
        padding: 16,
        borderRadius: 20,
        marginBottom: Spacing.md,
        borderWidth: 1,
        borderColor: '#F0F0F0',
        ...Shadows.sm,
    },
    memberAvatarNew: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: '#F0F0F0',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 16,
    },
    memberInfo: { flex: 1 },
    memberNameNew: { fontSize: 16, fontWeight: '700', color: Colors.textPrimary },
    memberRoleNew: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
    memberChevron: { fontSize: 20, color: Colors.textMuted },

    // Add Member Card
    addMemberCard: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 32,
        marginHorizontal: Spacing.xl,
        borderRadius: 20,
        borderWidth: 2,
        borderColor: '#EEE',
        borderStyle: 'dashed',
        backgroundColor: '#FFF',
        marginBottom: Spacing.xl,
    },
    addIconCircle: {
        width: 50,
        height: 50,
        borderRadius: 25,
        backgroundColor: '#F5F7FA',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 12,
    },
    addMemberTitle: { fontSize: 16, fontWeight: 'bold', color: Colors.textPrimary, marginBottom: 4 },
    addMemberSubtitle: { fontSize: 12, color: Colors.textSecondary, textAlign: 'center', lineHeight: 18 },

    // Pro Tip
    proTipCard: {
        flexDirection: 'row',
        backgroundColor: '#EBF5FF', // Light blue
        marginHorizontal: Spacing.xl,
        padding: 16,
        borderRadius: 16,
        alignItems: 'flex-start',
        marginBottom: Spacing.xl,
    },
    proTipIcon: { marginRight: 12, marginTop: 2 },
    proTipText: { flex: 1, fontSize: 13, color: '#1E40AF', lineHeight: 18 },

    // Leave Button
    leaveButtonNew: {
        marginHorizontal: Spacing.xl,
        paddingVertical: 16,
        borderRadius: 30,
        borderWidth: 1,
        borderColor: '#FFE4E8',
        backgroundColor: '#FFF',
        alignItems: 'center',
        marginBottom: 40,
    },
    leaveTextNew: { fontSize: 16, color: '#FF949F', fontWeight: '600' },

    // Old Styles (kept for create/join view)
    card: {
        marginHorizontal: Spacing.xl,
        backgroundColor: Colors.surface,
        borderRadius: BorderRadius.xl,
        padding: Spacing.xl,
        ...Shadows.md,
    },
    cardTitle: { fontSize: FontSize.lg, fontWeight: FontWeight.bold, color: Colors.textPrimary, marginBottom: Spacing.lg },
    input: {
        backgroundColor: Colors.surfaceLight,
        borderRadius: BorderRadius.md,
        paddingHorizontal: Spacing.lg,
        paddingVertical: Spacing.md,
        fontSize: FontSize.md,
        color: Colors.textPrimary,
        borderWidth: 1,
        borderColor: Colors.border,
        marginBottom: Spacing.lg,
    },
    primaryButton: {
        backgroundColor: Colors.primary,
        borderRadius: BorderRadius.md,
        paddingVertical: Spacing.lg,
        alignItems: 'center',
        ...Shadows.glow,
    },
    primaryButtonText: { fontSize: FontSize.md, fontWeight: FontWeight.bold, color: Colors.textPrimary },
    secondaryButton: {
        borderWidth: 2,
        borderColor: Colors.primary,
        borderRadius: BorderRadius.md,
        paddingVertical: Spacing.lg,
        alignItems: 'center',
    },
    secondaryButtonText: { fontSize: FontSize.md, fontWeight: FontWeight.bold, color: Colors.primary },
    buttonDisabled: { opacity: 0.6 },
    divider: {
        flexDirection: 'row',
        alignItems: 'center',
        marginHorizontal: Spacing.xl,
        marginVertical: Spacing.xl,
    },
    dividerLine: { flex: 1, height: 1, backgroundColor: Colors.border },
    dividerText: { color: Colors.textMuted, fontSize: FontSize.sm, marginHorizontal: Spacing.lg },
});
