import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors, Spacing, BorderRadius, FontSize, FontFamily, Shadows } from '../../constants/theme';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { ScoreBreakdown } from '../../types';

interface ScoreBreakdownCardProps {
    breakdown?: ScoreBreakdown;
    fallbackRationale?: string;
}

export default function ScoreBreakdownCard({ breakdown, fallbackRationale }: ScoreBreakdownCardProps) {
    if (!breakdown) {
        // Fallback for legacy entries without breakdown
        if (!fallbackRationale) {return null;}

        return (
            <View style={styles.card}>
                <View style={styles.header}>
                    <Icon name="lightbulb" size={18} color={Colors.primary} style={{ marginRight: 8 }} />
                    <Text style={styles.title}>AI INSIGHTS</Text>
                </View>
                <Text style={styles.rationaleText}>{fallbackRationale}</Text>
            </View>
        );
    }

    return (
        <View style={styles.card}>
            <View style={styles.header}>
                <Icon name="analytics" size={18} color={Colors.primary} style={{ marginRight: 8 }} />
                <Text style={styles.title}>SCORING BREAKDOWN</Text>
            </View>

            {/* Base Score Row */}
            <View style={styles.row}>
                <Text style={styles.reasonText}>
                    {breakdown.description || 'Starting Score'}
                </Text>
                <Text style={styles.neutralValue}>{breakdown.baseScore}</Text>
            </View>

            {/* Negatives (Deductions) */}
            {breakdown.negative.map((item, index) => (
                <View key={`neg-${index}`} style={styles.row}>
                    <View style={styles.reasonContainer}>
                        <Icon name="remove-circle-outline" size={14} color={Colors.error} style={{ marginTop: 2, marginRight: 6 }} />
                        <Text style={styles.reasonText}>{item.reason}</Text>
                    </View>
                    <Text style={styles.negativeValue}>{item.delta}</Text>
                </View>
            ))}

            {/* Positives (Bonus) */}
            {breakdown.positive.map((item, index) => (
                <View key={`pos-${index}`} style={styles.row}>
                    <View style={styles.reasonContainer}>
                        <Icon name="add-circle-outline" size={14} color={Colors.success} style={{ marginTop: 2, marginRight: 6 }} />
                        <Text style={styles.reasonText}>{item.reason}</Text>
                    </View>
                    <Text style={styles.positiveValue}>+{item.delta}</Text>
                </View>
            ))}

            <View style={styles.divider} />

            {/* Final Score */}
            <View style={styles.row}>
                <Text style={styles.finalLabel}>Final Score</Text>
                <Text style={styles.finalValue}>{breakdown.finalScore}</Text>
            </View>

            {/* Rationale Footer if available */}
            {fallbackRationale && (
                <View style={styles.footer}>
                    <Text style={styles.footerText}>{fallbackRationale}</Text>
                </View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    card: {
        backgroundColor: Colors.surface,
        borderRadius: BorderRadius.xl,
        padding: Spacing.lg,
        width: '100%',
        marginTop: Spacing.sm,
        borderWidth: 1,
        borderColor: Colors.border,
        ...Shadows.sm,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: Spacing.md,
    },
    title: {
        fontSize: FontSize.xs,
        fontFamily: FontFamily.extraBold,
        color: Colors.primary,
        letterSpacing: 1,
    },
    row: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 8,
    },
    reasonContainer: {
        flexDirection: 'row',
        flex: 1,
        paddingRight: Spacing.sm,
    },
    reasonText: {
        fontSize: FontSize.sm,
        fontFamily: FontFamily.medium,
        color: Colors.textSecondary,
        flex: 1,
    },
    neutralValue: {
        fontSize: FontSize.sm,
        fontFamily: FontFamily.bold,
        color: Colors.textSecondary,
    },
    positiveValue: {
        fontSize: FontSize.sm,
        fontFamily: FontFamily.bold,
        color: Colors.success,
    },
    negativeValue: {
        fontSize: FontSize.sm,
        fontFamily: FontFamily.bold,
        color: Colors.error,
    },
    divider: {
        height: 1,
        backgroundColor: Colors.border,
        marginVertical: Spacing.sm,
    },
    finalLabel: {
        fontSize: FontSize.md,
        fontFamily: FontFamily.bold,
        color: Colors.textPrimary,
    },
    finalValue: {
        fontSize: FontSize.md,
        fontFamily: FontFamily.extraBold,
        color: Colors.primary,
    },
    rationaleText: {
        fontSize: FontSize.sm,
        fontFamily: FontFamily.medium,
        color: Colors.textSecondary,
        lineHeight: 20,
    },
    footer: {
        marginTop: Spacing.sm,
        paddingTop: Spacing.sm,
        borderTopWidth: 1,
        borderTopColor: Colors.border,
    },
    footerText: {
        fontSize: FontSize.xs,
        fontFamily: FontFamily.regular,
        color: Colors.textSecondary,
        fontStyle: 'italic',
    },
});
