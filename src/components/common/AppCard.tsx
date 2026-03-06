import React from 'react';
import { View, StyleSheet, ViewStyle, TouchableOpacity, StyleProp } from 'react-native';
import { Colors, Spacing, BorderRadius, Shadows } from '../../constants/theme';

export type CardVariant = 'elevated' | 'outlined' | 'flat';

interface Props {
    children: React.ReactNode;
    variant?: CardVariant;
    style?: StyleProp<ViewStyle>;
    onPress?: () => void;
    padding?: number;
}

export const AppCard: React.FC<Props> = ({
    children,
    variant = 'elevated',
    style,
    onPress,
    padding = Spacing.lg,
}) => {
    const getVariantStyle = (): ViewStyle => {
        switch (variant) {
            case 'elevated':
                return {
                    backgroundColor: Colors.surface,
                    ...Shadows.sm,
                    borderWidth: 0,
                };
            case 'outlined':
                return {
                    backgroundColor: Colors.surface,
                    borderWidth: 1,
                    borderColor: Colors.border,
                };
            case 'flat':
                return {
                    backgroundColor: Colors.surfaceLight,
                    borderWidth: 0,
                };
            default:
                return {};
        }
    };

    const cardStyle = [
        styles.container,
        getVariantStyle(),
        { padding },
        style,
    ];

    if (onPress) {
        return (
            <TouchableOpacity
                style={cardStyle}
                onPress={onPress}
                activeOpacity={0.7}
            >
                {children}
            </TouchableOpacity>
        );
    }

    return (
        <View style={cardStyle}>
            {children}
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        borderRadius: BorderRadius.xl,
        overflow: 'hidden', // Ensures content respects border radius
    },
});
