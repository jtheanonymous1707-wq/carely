import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ViewStyle } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Spacing, FontSize, FontWeight } from '../../constants/theme';
import Icon from 'react-native-vector-icons/Ionicons';

interface Props {
    title?: string;
    rightAction?: React.ReactNode;
    showBack?: boolean;
    onBackPress?: () => void;
    style?: ViewStyle;
    transparent?: boolean;
}

export const ScreenHeader: React.FC<Props> = ({
    title,
    rightAction,
    showBack = true,
    onBackPress,
    style,
    transparent = false,
}) => {
    const navigation = useNavigation();
    const insets = useSafeAreaInsets();

    const handleBack = () => {
        if (onBackPress) {
            onBackPress();
        } else {
            navigation.goBack();
        }
    };

    return (
        <View style={[
            styles.container,
            { paddingTop: Math.max(insets.top, Spacing.md) },
            !transparent && styles.borderBottom,
            style,
        ]}>
            <View style={styles.content}>
                <View style={styles.leftContainer}>
                    {showBack && (
                        <TouchableOpacity
                            style={styles.backButton}
                            onPress={handleBack}
                            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                        >
                            <Icon name="arrow-back" size={24} color={Colors.textPrimary} />
                        </TouchableOpacity>
                    )}
                </View>

                <View style={styles.titleContainer}>
                    {title && (
                        <Text style={styles.title} numberOfLines={1}>
                            {title}
                        </Text>
                    )}
                </View>

                <View style={styles.rightContainer}>
                    {rightAction}
                </View>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        backgroundColor: Colors.surface,
        paddingBottom: Spacing.sm,
        zIndex: 10,
    },
    borderBottom: {
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
    },
    content: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: Spacing.lg,
        height: 44, // Standard nav bar height
    },
    leftContainer: {
        width: 48,
        alignItems: 'flex-start',
    },
    rightContainer: {
        width: 48,
        alignItems: 'flex-end',
    },
    titleContainer: {
        flex: 1,
        alignItems: 'center',
    },
    backButton: {
        padding: 4,
    },
    title: {
        fontSize: FontSize.lg,
        fontWeight: FontWeight.bold,
        color: Colors.textPrimary,
    },
});
