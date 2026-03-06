/**
 * Camera Scanner Screen
 *
 * Uses expo-camera to take a picture of food.
 * Returns the image URI to the previous screen via navigation params.
 */

import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { CameraView, useCameraPermissions } from 'expo-camera';
import React, { useRef, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Dimensions,
    Image,
    Linking,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Ionicons';
import { BorderRadius, Colors, FontSize, FontWeight, Spacing } from '../../constants/theme';
import { useAnalysis } from '../../context/AnalysisContext';
import { DigestStackParamList } from '../../types';

type Nav = NativeStackNavigationProp<DigestStackParamList, 'CameraScanner'>;

export default function CameraScannerScreen() {
    const navigation = useNavigation<Nav>();
    const [permission, requestPermission] = useCameraPermissions();
    const cameraRef = useRef<CameraView>(null);
    const [loading, setLoading] = useState(false);
    const [capturedImage, setCapturedImage] = useState<string | null>(null);
    const { startAnalysis } = useAnalysis();
    const insets = useSafeAreaInsets();

    if (!permission) {
        // Camera permissions are still loading.
        return <View style={styles.container} />;
    }

    if (!permission.granted) {
        // Permission permanently denied — show explanation + link to Settings
        if (!permission.canAskAgain) {
            return (
                <View style={styles.permissionContainer}>
                    <Icon name="camera-outline" size={56} color={Colors.primary} style={{ marginBottom: Spacing.lg }} />
                    <Text style={styles.permissionTitle}>Camera Access Required</Text>
                    <Text style={styles.permissionText}>
                        This feature uses the camera to scan and analyze your food.
                        Camera access has been turned off for this app. You can
                        enable it in your device settings.
                    </Text>
                    <TouchableOpacity
                        onPress={() => Linking.openSettings()}
                        style={styles.permissionButton}
                    >
                        <Text style={styles.permissionButtonText}>Open Settings</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.closeButton}>
                        <Text style={styles.closeButtonText}>Go Back</Text>
                    </TouchableOpacity>
                </View>
            );
        }

        // First-time prompt — explain purpose before triggering the system dialog
        return (
            <View style={styles.permissionContainer}>
                <Icon name="camera-outline" size={56} color={Colors.primary} style={{ marginBottom: Spacing.lg }} />
                <Text style={styles.permissionTitle}>Camera Access</Text>
                <Text style={styles.permissionText}>
                    We use the camera to take a photo of your meal so our AI can
                    estimate its nutritional content. No images are stored without
                    your consent.
                </Text>
                <TouchableOpacity onPress={requestPermission} style={styles.permissionButton}>
                    <Text style={styles.permissionButtonText}>Continue</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.closeButton}>
                    <Text style={styles.closeButtonText}>Not Now</Text>
                </TouchableOpacity>
            </View>
        );
    }

    const takePicture = async () => {
        if (!cameraRef.current) {return;}
        setLoading(true);
        try {
            const photo = await cameraRef.current.takePictureAsync({
                quality: 0.8,
                base64: false,
                skipProcessing: false,
            });

            if (photo?.uri) {
                setCapturedImage(photo.uri);
            }
        } catch (error) {
            Alert.alert('Error', 'Failed to take picture');
        } finally {
            setLoading(false);
        }
    };

    const retakePicture = () => {
        setCapturedImage(null);
    };

    const confirmPicture = () => {
        if (!capturedImage) {return;}
        // Fire and forget - start analysis in background
        startAnalysis(capturedImage).catch(error => {
            console.error('Analysis failed:', error);
        });
        // Navigate back immediately without waiting
        navigation.goBack();
    };




    return (
        <View style={styles.container}>
            {capturedImage ? (
                <View style={styles.previewContainer}>
                    <Image source={{ uri: capturedImage }} style={styles.previewImage} resizeMode="contain" />
                    <View style={[styles.previewOverlay, { paddingBottom: Math.max(insets.bottom, Spacing.xl) }]}>
                        <View style={styles.previewButtons}>
                            <TouchableOpacity style={styles.retakeButton} onPress={retakePicture}>
                                <Text style={styles.retakeText}>Retake</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.confirmButton} onPress={confirmPicture}>
                                <Text style={styles.confirmText}>Use Photo</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            ) : (
                <View style={styles.cameraContainer}>
                    <CameraView
                        style={styles.camera}
                        facing="back"
                        ref={cameraRef}
                    />
                    <View style={styles.overlay}>
                        {/* Header */}
                        <View style={[styles.header, { paddingTop: Math.max(insets.top, Spacing.md) }]}>
                            <TouchableOpacity
                                style={styles.backButton}
                                onPress={() => navigation.goBack()}
                                hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}
                            >
                                <Icon name="close" size={28} color="white" />
                            </TouchableOpacity>
                            <Text style={styles.headerTitle}>Scan Food</Text>
                            <View style={{ width: 28 }} />
                        </View>

                        {/* Guidelines */}
                        <View style={styles.guideContainer}>
                            <View style={styles.guideFrame} />
                            <Text style={styles.guideText}>
                                Position food within frame
                            </Text>
                        </View>


                        {/* Footer Controls */}
                        <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, Spacing.xxxl) }]}>
                            <TouchableOpacity
                                style={styles.captureButton}
                                onPress={takePicture}
                                disabled={loading}
                            >
                                {loading ? (
                                    <ActivityIndicator color={Colors.primary} size="large" />
                                ) : (
                                    <View style={styles.captureInner} />
                                )}
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            )}
        </View>
    );
}

const { width } = Dimensions.get('window');
const FRAME_SIZE = width * 0.7;

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: 'black',
    },
    permissionContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: Spacing.xl,
        backgroundColor: Colors.background,
    },
    permissionTitle: {
        fontSize: FontSize.xl,
        fontWeight: FontWeight.bold,
        color: Colors.textPrimary,
        textAlign: 'center',
        marginBottom: Spacing.md,
    },
    permissionText: {
        fontSize: FontSize.md,
        textAlign: 'center',
        marginBottom: Spacing.xl,
        color: Colors.textSecondary,
        lineHeight: 22,
    },
    permissionButton: {
        backgroundColor: Colors.primary,
        paddingHorizontal: Spacing.xl,
        paddingVertical: Spacing.md,
        borderRadius: BorderRadius.lg,
        marginBottom: Spacing.lg,
    },
    permissionButtonText: {
        color: 'white',
        fontWeight: FontWeight.bold,
        fontSize: FontSize.md,
    },
    closeButton: {
        padding: Spacing.md,
    },
    closeButtonText: {
        color: Colors.textSecondary,
        fontSize: FontSize.md,
    },
    cameraContainer: {
        flex: 1,
        backgroundColor: 'black',
    },
    camera: {
        ...StyleSheet.absoluteFillObject,
    },
    overlay: {
        ...StyleSheet.absoluteFillObject,
        justifyContent: 'space-between',
        zIndex: 10,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: Spacing.lg,
        paddingTop: Spacing.md,
    },
    backButton: {
        padding: Spacing.xs,
        backgroundColor: 'rgba(0,0,0,0.3)',
        borderRadius: BorderRadius.full,
    },
    headerTitle: {
        color: 'white',
        fontSize: FontSize.lg,
        fontWeight: FontWeight.bold,
        textShadowColor: 'rgba(0,0,0,0.5)',
        textShadowOffset: { width: 0, height: 1 },
        textShadowRadius: 2,
    },
    guideContainer: {
        alignItems: 'center',
        justifyContent: 'center',
    },
    guideFrame: {
        width: FRAME_SIZE,
        height: FRAME_SIZE,
        borderWidth: 2,
        borderColor: 'white',
        borderRadius: BorderRadius.xl,
        borderStyle: 'dashed',
        backgroundColor: 'rgba(255,255,255,0.1)',
    },
    guideText: {
        color: 'white',
        marginTop: Spacing.lg,
        fontSize: FontSize.md,
        fontWeight: FontWeight.medium,
        backgroundColor: 'rgba(0,0,0,0.5)',
        paddingHorizontal: Spacing.md,
        paddingVertical: Spacing.xs,
        borderRadius: BorderRadius.md,
        overflow: 'hidden',
    },
    footer: {
        paddingBottom: Spacing.xxxl,
        alignItems: 'center',
    },
    captureButton: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: 'white',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 4,
        borderColor: 'rgba(255,255,255,0.3)',
    },
    captureInner: {
        width: 64,
        height: 64,
        borderRadius: 32,
        backgroundColor: 'white',
        borderWidth: 2,
        borderColor: Colors.textPrimary,
    },
    previewContainer: {
        flex: 1,
        backgroundColor: 'black',
    },
    previewImage: {
        flex: 1,
    },
    previewOverlay: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        padding: Spacing.xl,
        paddingBottom: 40,
        backgroundColor: 'rgba(0,0,0,0.5)',
    },
    previewButtons: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        gap: Spacing.lg,
    },
    retakeButton: {
        flex: 1,
        paddingVertical: Spacing.lg,
        alignItems: 'center',
        justifyContent: 'center',
    },
    retakeText: {
        color: 'white',
        fontSize: FontSize.lg,
        fontWeight: FontWeight.bold,
    },
    confirmButton: {
        flex: 1,
        backgroundColor: Colors.primary,
        borderRadius: BorderRadius.xl,
        paddingVertical: Spacing.lg,
        alignItems: 'center',
        justifyContent: 'center',
    },
    confirmText: {
        color: 'white',
        fontSize: FontSize.lg,
        fontWeight: FontWeight.bold,
    },
    modeSwitcher: {
        flexDirection: 'row',
        backgroundColor: 'rgba(0,0,0,0.5)',
        borderRadius: BorderRadius.full,
        padding: 4,
        marginTop: Spacing.xl,
    },
    modeButton: {
        paddingVertical: Spacing.sm,
        paddingHorizontal: Spacing.xl,
        borderRadius: BorderRadius.full,
    },
    activeModeButton: {
        backgroundColor: 'white',
    },
    modeText: {
        color: 'rgba(255,255,255,0.7)',
        fontWeight: FontWeight.bold,
        fontSize: FontSize.md,
    },
    activeModeText: {
        color: 'black',
    },
    barcodeLoading: {
        position: 'absolute',
        top: '50%',
        alignSelf: 'center',
        backgroundColor: 'rgba(0,0,0,0.7)',
        padding: Spacing.lg,
        borderRadius: BorderRadius.lg,
        alignItems: 'center',
    },
    loadingText: {
        color: 'white',
        marginTop: Spacing.sm,
        fontWeight: FontWeight.bold,
    },
});
