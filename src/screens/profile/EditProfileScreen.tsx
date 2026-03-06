import React, { useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    Alert,
    ActivityIndicator,
    ScrollView,
    KeyboardAvoidingView,
    Platform,
    ActionSheetIOS,
} from 'react-native';
import { Image } from 'expo-image';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { launchImageLibrary, launchCamera, MediaType } from 'react-native-image-picker';
import Icon from 'react-native-vector-icons/Ionicons';

import { useAuth } from '../../context/AuthContext';
import { uploadAvatar } from '../../services/storageService';
import { Colors, Spacing, BorderRadius, FontSize, FontWeight, Shadows } from '../../constants/theme';
import { ProfileStackParamList } from '../../types';

type EditProfileNav = NativeStackNavigationProp<ProfileStackParamList, 'EditProfile'>;

export default function EditProfileScreen() {
    const navigation = useNavigation<EditProfileNav>();
    const { userProfile, updateProfile } = useAuth();

    const [displayName, setDisplayName] = useState(userProfile?.displayName || '');
    const [avatarUri, setAvatarUri] = useState(userProfile?.avatarUrl || '');
    const [newAvatarLocalUri, setNewAvatarLocalUri] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    const handlePickImage = () => {
        const options = {
            mediaType: 'photo' as MediaType,
            quality: 0.8,
            maxWidth: 512,
            maxHeight: 512,
        };

        const showPicker = () => {
            if (Platform.OS === 'ios') {
                ActionSheetIOS.showActionSheetWithOptions(
                    {
                        options: ['Cancel', 'Take Photo', 'Choose from Library'],
                        cancelButtonIndex: 0,
                    },
                    (buttonIndex) => {
                        if (buttonIndex === 1) {
                            launchCamera(options as any, (response) => {
                                if (response.assets && response.assets.length > 0) {
                                    setNewAvatarLocalUri(response.assets[0].uri || null);
                                }
                            });
                        } else if (buttonIndex === 2) {
                            launchImageLibrary(options as any, (response) => {
                                if (response.assets && response.assets.length > 0) {
                                    setNewAvatarLocalUri(response.assets[0].uri || null);
                                }
                            });
                        }
                    }
                );
            } else {
                // Android simple picker for now
                launchImageLibrary(options as any, (response) => {
                    if (response.assets && response.assets.length > 0) {
                        setNewAvatarLocalUri(response.assets[0].uri || null);
                    }
                });
            }
        };

        showPicker();
    };

    const handleSave = async () => {
        if (!displayName.trim()) {
            Alert.alert('Error', 'Display name cannot be empty');
            return;
        }

        setLoading(true);
        try {
            let uploadedUrl = avatarUri;

            // Upload new avatar if selected
            if (newAvatarLocalUri && userProfile?.id) {
                uploadedUrl = await uploadAvatar(userProfile.id, newAvatarLocalUri);
            }

            // Update profile
            await updateProfile({
                displayName: displayName.trim(),
                avatarUrl: uploadedUrl,
            });

            Alert.alert('Success', 'Profile updated successfully', [
                { text: 'OK', onPress: () => navigation.goBack() },
            ]);
        } catch (error: any) {
            Alert.alert('Error', 'Failed to update profile: ' + error.message);
        } finally {
            setLoading(false);
        }
    };

    const displayAvatar = newAvatarLocalUri || avatarUri;

    return (
        <KeyboardAvoidingView
            style={styles.container}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                    <Text style={styles.backButtonText}>Cancel</Text>
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Edit Profile</Text>
                <TouchableOpacity onPress={handleSave} disabled={loading} style={styles.saveButton}>
                    {loading ? (
                        <ActivityIndicator size="small" color={Colors.primary} />
                    ) : (
                        <Text style={styles.saveButtonText}>Save</Text>
                    )}
                </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.content}>
                <View style={styles.avatarSection}>
                    <TouchableOpacity onPress={handlePickImage} activeOpacity={0.8} style={styles.avatarContainer}>
                        {displayAvatar ? (
                            <Image
                                source={{ uri: displayAvatar }}
                                style={styles.avatar}
                                cachePolicy="memory-disk"
                            />
                        ) : (
                            <View style={[styles.avatar, styles.avatarPlaceholder]}>
                                <Text style={styles.avatarPlaceholderText}>
                                    {displayName.charAt(0).toUpperCase() || '?'}
                                </Text>
                            </View>
                        )}
                        <View style={styles.cameraIconContainer}>
                            <Icon name="camera" size={20} color="#FFF" />
                        </View>
                    </TouchableOpacity>
                    <Text style={styles.changePhotoText}>Change Profile Photo</Text>
                </View>

                <View style={styles.form}>
                    <Text style={styles.label}>Display Name</Text>
                    <TextInput
                        style={styles.input}
                        value={displayName}
                        onChangeText={setDisplayName}
                        placeholder="Your Name"
                        placeholderTextColor={Colors.textMuted}
                        maxLength={30}
                    />
                    <Text style={styles.helperText}>
                        This is how you appear to your family and on the leaderboard.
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
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingTop: 60,
        paddingBottom: Spacing.md,
        paddingHorizontal: Spacing.lg,
        backgroundColor: Colors.surface,
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
    },
    headerTitle: {
        fontSize: FontSize.lg,
        fontWeight: FontWeight.bold,
        color: Colors.textPrimary,
    },
    backButton: {
        padding: Spacing.xs,
    },
    backButtonText: {
        fontSize: FontSize.md,
        color: Colors.textSecondary,
    },
    saveButton: {
        padding: Spacing.xs,
    },
    saveButtonText: {
        fontSize: FontSize.md,
        fontWeight: FontWeight.bold,
        color: Colors.primary,
    },
    content: {
        padding: Spacing.xl,
    },
    avatarSection: {
        alignItems: 'center',
        marginBottom: Spacing.xxl,
    },
    avatarContainer: {
        position: 'relative',
        marginBottom: Spacing.md,
        ...Shadows.md,
    },
    avatar: {
        width: 120,
        height: 120,
        borderRadius: 60,
        backgroundColor: Colors.surface,
    },
    avatarPlaceholder: {
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: Colors.primaryLight,
    },
    avatarPlaceholderText: {
        fontSize: 48,
        fontWeight: FontWeight.bold,
        color: Colors.primary,
    },
    cameraIconContainer: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        backgroundColor: Colors.primary,
        width: 36,
        height: 36,
        borderRadius: 18,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 3,
        borderColor: Colors.background,
    },
    changePhotoText: {
        fontSize: FontSize.md,
        color: Colors.primary,
        fontWeight: FontWeight.semiBold,
    },
    form: {
        marginBottom: Spacing.xl,
    },
    label: {
        fontSize: FontSize.sm,
        fontWeight: FontWeight.bold,
        color: Colors.textSecondary,
        marginBottom: Spacing.xs,
        marginLeft: Spacing.xs,
    },
    input: {
        backgroundColor: Colors.surface,
        borderRadius: BorderRadius.lg,
        paddingHorizontal: Spacing.lg,
        paddingVertical: Spacing.lg,
        fontSize: FontSize.md,
        color: Colors.textPrimary,
        borderWidth: 1,
        borderColor: Colors.border,
        ...Shadows.sm,
    },
    helperText: {
        fontSize: FontSize.xs,
        color: Colors.textMuted,
        marginTop: Spacing.xs,
        marginLeft: Spacing.xs,
    },
});
