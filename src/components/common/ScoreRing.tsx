import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Colors, FontFamily, FontSize } from '../../constants/theme';

interface ScoreRingProps {
    score: number;
    size?: number;
    strokeWidth?: number;
    showText?: boolean;
    fontSize?: number;
    textStyle?: object;
}

export const ScoreRing: React.FC<ScoreRingProps> = ({
    score,
    size = 100,
    strokeWidth = 10,
    showText = true,
    fontSize,
    textStyle,
}) => {
    const radius = (size - strokeWidth) / 2;
    const circumference = 2 * Math.PI * radius;
    const progress = Math.min(Math.max(score, 0), 100) / 100;
    const strokeDashoffset = circumference - progress * circumference;

    const getColor = (s: number) => {
        if (s >= 70) {return Colors.success;}
        if (s >= 40) {return Colors.warning;}
        return Colors.error;
    };

    const color = getColor(score);

    return (
        <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
            <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
                <Circle
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    stroke={Colors.surfaceLight}
                    strokeWidth={strokeWidth}
                    fill="transparent"
                />
                <Circle
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    stroke={color}
                    strokeWidth={strokeWidth}
                    fill="transparent"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    strokeLinecap="round"
                    rotation="-90"
                    origin={`${size / 2}, ${size / 2}`}
                />
            </Svg>
            {showText && (
                <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
                    <Text
                        style={[
                            {
                                fontSize: fontSize || size * 0.32,
                                fontFamily: FontFamily.extraBold,
                                color: Colors.textPrimary,
                                includeFontPadding: false,
                            },
                            textStyle,
                        ]}
                    >
                        {score}
                    </Text>
                </View>
            )}
        </View>
    );
};
