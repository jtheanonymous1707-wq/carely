import React, { useState } from 'react';
import {
    View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView,
    ActivityIndicator, KeyboardAvoidingView, Platform, Alert,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/Ionicons';
import * as Clipboard from 'expo-clipboard';

import { useAuth } from '../../context/AuthContext';
import { fetchUrlMetadata } from '../../services/knowledgeService';
import { Colors, Spacing, BorderRadius, FontSize, FontWeight, Shadows } from '../../constants/theme';

import { supabase } from '../../services/supabase';

export default function AddKnowledgeScreen() {
    const navigation = useNavigation();
    const { user, userProfile } = useAuth();

    const [url, setUrl] = useState('');
    const [notes, setNotes] = useState('');
    const [analyzing, setAnalyzing] = useState(false);
    const [result, setResult] = useState<any>(null);
    const [saving, setSaving] = useState(false);

    const handlePaste = async () => {
        const text = await Clipboard.getStringAsync();
        if (text) {setUrl(text);}
    };

    const handleSummarize = async () => {
        if (!url) {return Alert.alert('Error', 'Please enter a URL');}

        setAnalyzing(true);
        setResult(null);

        try {
            const data = await fetchUrlMetadata(url);
            setResult(data);
        } catch (error: any) {
            Alert.alert('Analysis Failed', error.message);
        } finally {
            setAnalyzing(false);
        }
    };

    const handleSave = async () => {
        if (!result || !user || !userProfile) {return;}

        // Access raw Supabase data (snake_case) with camelCase fallback
        const profileFamilyId = (userProfile as any).family_id || userProfile.familyId;
        const profileDisplayName = (userProfile as any).display_name || userProfile.displayName || 'Unknown';
        const profileAvatarUrl = (userProfile as any).avatar_url || userProfile.avatarUrl;

        setSaving(true);
        try {
            const postData: any = {
                family_id: profileFamilyId || '',
                user_id: user.id,
                user_name: profileDisplayName,
                user_avatar_url: profileAvatarUrl || undefined,
                url,
                title: result.title,
                notes,
                tags: [], // No AI tags
                source_type: result.sourceType,
                created_at: new Date().toISOString(),
            };
            if (result.thumbnailUrl) {
                postData.thumbnail_url = result.thumbnailUrl;
            }

            const { error } = await supabase.from('knowledge_posts').insert(postData);
            if (error) {throw error;}

            navigation.goBack();
        } catch (error) {
            console.error(error);
            Alert.alert('Error', 'Failed to save post');
        } finally {
            setSaving(false);
        }
    };



    return (
        <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={styles.container}
        >
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <Icon name="arrow-back" size={24} color={Colors.textPrimary} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Add Knowledge</Text>
                <View style={{ width: 40 }} />
            </View>

            <ScrollView contentContainerStyle={styles.content}>

                {/* URL Input */}
                <Text style={styles.label}>Link to Content</Text>
                <View style={styles.inputContainer}>
                    <Icon name="link-outline" size={20} color={Colors.textSecondary} style={styles.inputIcon} />
                    <TextInput
                        style={styles.input}
                        placeholder="Paste article or video URL..."
                        value={url}
                        onChangeText={setUrl}
                        autoCapitalize="none"
                        autoCorrect={false}
                    />
                    <TouchableOpacity onPress={handlePaste} style={styles.pasteBtn}>
                        <Text style={styles.pasteText}>PASTE</Text>
                    </TouchableOpacity>
                </View>

                {/* Analyze Button */}
                <TouchableOpacity
                    style={[styles.actionBtn, (!url || analyzing) && styles.disabledBtn]}
                    onPress={handleSummarize}
                    disabled={!url || analyzing}
                >
                    {analyzing ? (
                        <ActivityIndicator color={'#FFFFFF'} />
                    ) : (
                        <Text style={styles.actionBtnText}>Analyze Link</Text>
                    )}
                </TouchableOpacity>

                {/* Result Preview */}
                {result && (
                    <View style={styles.resultCard}>
                        <Text style={styles.resultTitle}>{result.title}</Text>
                        <View style={styles.tagsRow}>
                            <View style={styles.sourceTag}>
                                <Text style={styles.sourceTagText}>{result.sourceType}</Text>
                            </View>
                        </View>
                        <Text style={styles.resultSummary}>{result.title}</Text>

                        <Text style={styles.label}>Add Notes (Optional)</Text>
                        <TextInput
                            style={[styles.input, { height: 100, textAlignVertical: 'top', backgroundColor: Colors.background, padding: 8, borderRadius: 8 }]}
                            placeholder="Add your notes..."
                            value={notes}
                            onChangeText={setNotes}
                            multiline
                        />

                        <TouchableOpacity
                            style={styles.saveBtn}
                            onPress={handleSave}
                            disabled={saving}
                        >
                            {saving ? (
                                <ActivityIndicator color={'#FFFFFF'} />
                            ) : (
                                <Text style={styles.saveBtnText}>
                                    {(userProfile as any)?.family_id || userProfile?.familyId ? 'Share with Family' : 'Save'}
                                </Text>
                            )}
                        </TouchableOpacity>
                    </View>
                )}

            </ScrollView>
        </KeyboardAvoidingView>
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
        paddingTop: 60,
        paddingHorizontal: Spacing.lg,
        paddingBottom: Spacing.md,
    },
    backBtn: {
        padding: 8,
    },
    headerTitle: {
        fontSize: FontSize.lg,
        fontWeight: FontWeight.bold,
        color: Colors.textPrimary,
    },
    content: {
        padding: Spacing.xl,
    },
    label: {
        fontSize: FontSize.sm,
        fontWeight: FontWeight.bold,
        color: Colors.textSecondary,
        marginBottom: Spacing.sm,
        marginTop: Spacing.md,
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.surface,
        borderRadius: BorderRadius.lg,
        paddingHorizontal: Spacing.md,
        height: 50,
        ...Shadows.sm,
    },
    inputIcon: {
        marginRight: Spacing.sm,
    },
    input: {
        flex: 1,
        height: '100%',
        color: Colors.textPrimary,
    },
    pasteBtn: {
        backgroundColor: Colors.surfaceLight,
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: BorderRadius.sm,
    },
    pasteText: {
        fontSize: 10,
        fontWeight: 'bold',
        color: Colors.primaryDark,
    },
    stylesRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: Spacing.xl,
    },
    styleOption: {
        alignItems: 'center',
        padding: Spacing.sm,
        borderRadius: BorderRadius.md,
        backgroundColor: Colors.surface,
        borderWidth: 1,
        borderColor: Colors.border,
        flex: 1,
        marginHorizontal: 4,
        gap: 4,
    },
    styleOptionActive: {
        backgroundColor: Colors.primary,
        borderColor: Colors.primary,
    },
    styleText: {
        fontSize: 11,
        color: Colors.textSecondary,
        fontWeight: 'bold',
    },
    styleTextActive: {
        color: '#FFFFFF',
    },
    actionBtn: {
        backgroundColor: Colors.primary,
        paddingVertical: Spacing.md,
        borderRadius: BorderRadius.xl,
        alignItems: 'center',
        marginVertical: Spacing.lg,
        ...Shadows.md,
    },
    disabledBtn: {
        opacity: 0.6,
    },
    actionBtnText: {
        color: '#FFFFFF',
        fontWeight: FontWeight.bold,
        fontSize: FontSize.md,
    },
    resultCard: {
        backgroundColor: Colors.surface,
        borderRadius: BorderRadius.xl,
        padding: Spacing.lg,
        ...Shadows.md,
        marginTop: Spacing.md,
    },
    resultTitle: {
        fontSize: FontSize.lg,
        fontWeight: FontWeight.bold,
        color: Colors.textPrimary,
        marginBottom: Spacing.xs,
    },
    tagsRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
        marginBottom: Spacing.md,
        alignItems: 'center',
    },
    sourceTag: {
        backgroundColor: Colors.primaryLight,
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
    },
    sourceTagText: {
        fontSize: 10,
        color: Colors.primaryDark,
        fontWeight: 'bold',
        textTransform: 'uppercase',
    },
    previewTag: {
        fontSize: 12,
        color: Colors.textSecondary,
        fontStyle: 'italic',
    },
    resultSummary: {
        fontSize: FontSize.sm,
        color: Colors.textPrimary,
        lineHeight: 22,
        marginBottom: Spacing.xl,
    },
    saveBtn: {
        backgroundColor: Colors.success,
        paddingVertical: Spacing.md,
        borderRadius: BorderRadius.lg,
        alignItems: 'center',
    },
    saveBtnText: {
        color: '#FFFFFF',
        fontWeight: FontWeight.bold,
    },
});
