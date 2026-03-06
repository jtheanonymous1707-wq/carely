import React from 'react';
import {
    Text,
    StyleSheet,
    Pressable,
    ViewStyle,
    TextStyle,
} from 'react-native';
import { Colors, Spacing, BorderRadius, FontSize, FontWeight } from '../../constants/theme';
import Icon from 'react-native-vector-icons/Ionicons';

interface Props {
    label: string;
    selected?: boolean;
    onPress?: () => void;
    icon?: string;
    style?: ViewStyle;
}

export const AppChip: React.FC<Props> = ({
    label,
    selected = false,
    onPress,
    icon,
    style,
}) => {
    return (
        <Pressable
            onPress={onPress}
            style={({ pressed }) => [
                styles.container,
                selected ? styles.selected : styles.unselected,
                pressed && { opacity: 0.8 },
                style,
            ]}
        >
            {icon && (
                <Icon
                    name={icon}
                    size={16}
                    color={selected ? Colors.textInverted : Colors.textSecondary}
                    style={{ marginRight: Spacing.sm }}
                />
            )}
            <Text
                style={[
                    styles.label,
                    selected ? styles.labelSelected : styles.labelUnselected,
                ]}
            >
                {label}
            </Text>
        </Pressable>
    );
};

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: Spacing.sm,
        paddingHorizontal: Spacing.md,
        borderRadius: BorderRadius.full,
        borderWidth: 1,
        marginRight: Spacing.sm,
        marginBottom: Spacing.sm,
    },
    selected: {
        backgroundColor: Colors.primary,
        borderColor: Colors.primary,
    },
    unselected: {
        backgroundColor: Colors.surface,
        borderColor: Colors.border,
    },
    label: {
        fontSize: FontSize.sm,
        fontWeight: FontWeight.medium,
    },
    labelSelected: {
        color: Colors.textInverted,
    },
    labelUnselected: {
        color: Colors.textSecondary,
    },
});
