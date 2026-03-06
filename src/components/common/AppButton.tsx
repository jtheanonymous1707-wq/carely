import React from 'react';
import {
    Text,
    StyleSheet,
    ActivityIndicator,
    Pressable,
    PressableProps,
    ViewStyle,
    TextStyle,
} from 'react-native';
import Animated, {
    useAnimatedStyle,
    useSharedValue,
    withSpring,
} from 'react-native-reanimated';
import { Colors, Spacing, BorderRadius, FontSize, FontWeight, Shadows } from '../../constants/theme';
import Icon from 'react-native-vector-icons/Ionicons';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

interface Props extends PressableProps {
    title: string;
    variant?: ButtonVariant;
    size?: ButtonSize;
    loading?: boolean;
    icon?: string;
    iconPosition?: 'left' | 'right';
    style?: ViewStyle;
    textStyle?: TextStyle;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export const AppButton: React.FC<Props> = ({
    title,
    variant = 'primary',
    size = 'md',
    loading = false,
    icon,
    iconPosition = 'left',
    style,
    textStyle,
    disabled,
    ...props
}) => {
    const scale = useSharedValue(1);

    const animatedStyle = useAnimatedStyle(() => {
        return {
            transform: [{ scale: scale.value }],
        };
    });

    const onPressIn = () => {
        scale.value = withSpring(0.97, { damping: 10, stiffness: 300 });
    };

    const onPressOut = () => {
        scale.value = withSpring(1, { damping: 10, stiffness: 300 });
    };

    const getVariantStyle = (): ViewStyle => {
        switch (variant) {
            case 'primary':
                return {
                    backgroundColor: disabled ? Colors.gray[300] : Colors.primary,
                    borderWidth: 0,
                    ...Shadows.md,
                };
            case 'secondary':
                return {
                    backgroundColor: disabled ? Colors.gray[300] : Colors.secondary,
                    borderWidth: 0,
                    ...Shadows.sm,
                };
            case 'outline':
                return {
                    backgroundColor: 'transparent',
                    borderWidth: 1,
                    borderColor: disabled ? Colors.gray[300] : Colors.primary,
                };
            case 'ghost':
                return {
                    backgroundColor: 'transparent',
                    borderWidth: 0,
                };
            case 'danger':
                return {
                    backgroundColor: disabled ? Colors.gray[300] : Colors.error, // Red background
                    borderWidth: 0,
                    ...Shadows.sm,
                };
            default:
                return {};
        }
    };

    const getTextStyle = (): TextStyle => {
        if (disabled) {return { color: Colors.gray[500] };}

        switch (variant) {
            case 'primary':
                return { color: Colors.textInverted }; // White on Emerald
            case 'secondary':
                return { color: Colors.textInverted }; // White on Indigo
            case 'outline':
                return { color: Colors.primary };
            case 'ghost':
                return { color: Colors.primary };
            case 'danger':
                return { color: Colors.textInverted };
            default:
                return { color: Colors.textPrimary };
        }
    };

    const getSizeStyle = (): ViewStyle => {
        switch (size) {
            case 'sm':
                return { paddingVertical: Spacing.xs, paddingHorizontal: Spacing.md };
            case 'md':
                return { paddingVertical: Spacing.md, paddingHorizontal: Spacing.xl };
            case 'lg':
                return { paddingVertical: Spacing.lg, paddingHorizontal: Spacing.xxl };
        }
    };

    const getFontSize = (): number => {
        switch (size) {
            case 'sm': return FontSize.sm;
            case 'md': return FontSize.md;
            case 'lg': return FontSize.lg;
        }
    };

    return (
        <AnimatedPressable
            onPressIn={onPressIn}
            onPressOut={onPressOut}
            disabled={disabled || loading}
            style={[
                styles.container,
                getVariantStyle(),
                getSizeStyle(),
                { opacity: disabled ? 0.7 : 1 },
                animatedStyle,
                style,
            ]}
            {...props}
        >
            {loading ? (
                <ActivityIndicator
                    size="small"
                    color={variant === 'outline' || variant === 'ghost' ? Colors.primary : Colors.textInverted}
                />
            ) : (
                <>
                    {icon && iconPosition === 'left' && (
                        <Icon
                            name={icon}
                            size={getFontSize() + 2}
                            color={getTextStyle().color}
                            style={{ marginRight: Spacing.sm }}
                        />
                    )}
                    <Text style={[styles.text, { fontSize: getFontSize() }, getTextStyle(), textStyle]}>
                        {title}
                    </Text>
                    {icon && iconPosition === 'right' && (
                        <Icon
                            name={icon}
                            size={getFontSize() + 2}
                            color={getTextStyle().color}
                            style={{ marginLeft: Spacing.sm }}
                        />
                    )}
                </>
            )}
        </AnimatedPressable>
    );
};

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: BorderRadius.lg,
    },
    text: {
        fontWeight: FontWeight.bold,
        textAlign: 'center',
    },
});
