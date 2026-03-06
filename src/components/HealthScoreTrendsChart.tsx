import React, { useMemo, useState, useRef } from 'react';
import { View, Text, StyleSheet, Dimensions, TouchableOpacity, PanResponder } from 'react-native';
import Svg, { Path, Line, Text as SvgText, Circle } from 'react-native-svg';
import { Colors, Shadows } from '../constants/theme';
import { User } from '../types';
import { format, parseISO, subDays, startOfDay, endOfDay, isSameDay } from 'date-fns';

interface HealthScoreTrendsChartProps {
    data: {
        userId: string;
        scores: { date: string; score: number }[];
    }[];
    members: User[];
    currentUserId?: string;
}

const SCREEN_WIDTH = Dimensions.get('window').width;

const CHART_COLORS = [
    '#3B82F6', // Blue
    '#10B981', // Emerald
    '#8B5CF6', // Violet
    '#F59E0B', // Amber
    '#EF4444', // Red
];

type TimePeriod = 1 | 7;

const PERIOD_OPTIONS: { label: string; value: TimePeriod }[] = [
    { label: '1D', value: 1 },
    { label: '7D', value: 7 },
];

export default function HealthScoreTrendsChart({ data, members, currentUserId }: HealthScoreTrendsChartProps) {
    const [period, setPeriod] = useState<TimePeriod>(7);
    const [focusedUserId, setFocusedUserId] = useState<string | null>(null);
    const [scrubberX, setScrubberX] = useState<number | null>(null);

    const panResponder = useRef(
        PanResponder.create({
            onStartShouldSetPanResponder: () => true,
            onStartShouldSetPanResponderCapture: () => false,
            onMoveShouldSetPanResponder: () => true,
            onMoveShouldSetPanResponderCapture: () => false,
            onPanResponderGrant: (evt) => {
                setScrubberX(evt.nativeEvent.locationX);
            },
            onPanResponderMove: (evt) => {
                setScrubberX(evt.nativeEvent.locationX);
            },
            onPanResponderRelease: () => {
                setScrubberX(null);
            },
            onPanResponderTerminate: () => {
                setScrubberX(null);
            },
            onPanResponderTerminationRequest: () => true,
        })
    ).current;

    // Chart dimensions - card has marginHorizontal:20 + padding:20 so inner = SW-80
    const CHART_WIDTH = SCREEN_WIDTH - 80;
    const CHART_HEIGHT = 180;
    const PADDING_LEFT = 30; // Space for Y-axis labels
    const PADDING_RIGHT = 10;
    const PADDING_TOP = 10;
    const PADDING_BOTTOM = 25; // Space for X-axis labels
    const PLOT_WIDTH = CHART_WIDTH - PADDING_LEFT - PADDING_RIGHT;
    const PLOT_HEIGHT = CHART_HEIGHT - PADDING_TOP - PADDING_BOTTOM;

    // Filter users with valid scores
    const validData = useMemo(() => {
        return data.filter(d => d.scores.some(s => s.score > 0));
    }, [data]);

    // X-axis and Y-axis helpers
    // normalizedX is 0 to 1
    const toX = (normalizedX: number) => PADDING_LEFT + normalizedX * PLOT_WIDTH;

    // We need minY and maxY to calculate Y
    const { minY, maxY, yTicks } = useMemo(() => {
        // Collect all scores that will be displayed
        // We need to re-calculate based on period-specific data logic to be accurate,
        // but for Y-axis stability, maybe using global min/max is better?
        // Let's use global valid scores for stability when switching views,
        // OR period-specific if we want to zoom in.
        // Let's use global 7-day range to keep context.

        let allValues: number[] = [];
        validData.forEach(d => {
            d.scores.forEach(s => {
                if (s.score > 0) {allValues.push(s.score);}
            });
        });

        if (allValues.length === 0) {
            return { minY: 0, maxY: 100, yTicks: [0, 25, 50, 75, 100] };
        }

        let min = Math.min(...allValues);
        let max = Math.max(...allValues);

        // Add padding
        const range = max - min;
        const padding = Math.max(range * 0.2, 5);
        min = Math.max(0, Math.floor((min - padding) / 5) * 5);
        max = Math.min(100, Math.ceil((max + padding) / 5) * 5);

        // Generate ticks
        const tickCount = 4;
        const step = Math.ceil((max - min) / tickCount / 5) * 5;
        const ticks: number[] = [];
        for (let v = min; v <= max; v += step) {
            ticks.push(v);
        }
        if (ticks[ticks.length - 1] < max) {ticks.push(max);}

        return { minY: min, maxY: max, yTicks: ticks };
    }, [validData]);

    const toY = (value: number) => {
        if (maxY === minY) {return PADDING_TOP + PLOT_HEIGHT / 2;}
        return PADDING_TOP + PLOT_HEIGHT - ((value - minY) / (maxY - minY)) * PLOT_HEIGHT;
    };

    // Process Data for Chart
    const processedDatasets = useMemo(() => {
        if (validData.length === 0) {return [];}

        const today = new Date();

        return validData.map((userItem, index) => {
            const color = CHART_COLORS[index % CHART_COLORS.length];

            let dataPoints: { x: number; y: number }[] = [];

            if (period === 1) {
                // 1 Day View: Intraday
                const start = startOfDay(today).getTime();
                const end = endOfDay(today).getTime();
                const duration = end - start;

                const todayScores = userItem.scores
                    .map(s => ({ date: new Date(s.date), score: s.score }))
                    .filter(s => isSameDay(s.date, today) && s.score > 0)
                    .sort((a, b) => a.date.getTime() - b.date.getTime());

                dataPoints = todayScores.map(s => ({
                    x: (s.date.getTime() - start) / duration,
                    y: s.score,
                }));

            } else {
                // 7 Day View: Daily Aggregation
                const dates = Array.from({ length: 7 }, (_, i) => {
                    const d = subDays(today, 6 - i); // 6 days ago to today
                    return format(d, 'yyyy-MM-dd');
                });

                // Aggregate
                const dailyMap = new Map<string, { total: number; count: number }>();
                userItem.scores.forEach(s => {
                    const dStr = format(new Date(s.date), 'yyyy-MM-dd');
                    if (dates.includes(dStr)) {
                        if (!dailyMap.has(dStr)) {dailyMap.set(dStr, { total: 0, count: 0 });}
                        const entry = dailyMap.get(dStr)!;
                        entry.total += s.score;
                        entry.count += 1;
                    }
                });

                const dailyAvgs = new Map<string, number>();
                dailyMap.forEach((val, key) => {
                    dailyAvgs.set(key, Math.round(val.total / val.count));
                });

                // Forward fill logic for 7D view to maintain continuity
                // 1. Find first real index
                let firstRealIndex = -1;
                for (let i = 0; i < dates.length; i++) {
                    if (dailyAvgs.has(dates[i])) {
                        firstRealIndex = i;
                        break;
                    }
                }

                if (firstRealIndex !== -1) {
                    // 2. Find last real index
                    let lastRealIndex = -1;
                    for (let i = dates.length - 1; i >= 0; i--) {
                        if (dailyAvgs.has(dates[i])) {
                            lastRealIndex = i;
                            break;
                        }
                    }

                    // 3. Generate points with forward fill
                    let lastScore = dailyAvgs.get(dates[firstRealIndex])!;
                    for (let i = firstRealIndex; i <= lastRealIndex; i++) {
                        const dStr = dates[i];
                        if (dailyAvgs.has(dStr)) {
                            lastScore = dailyAvgs.get(dStr)!;
                        }
                        dataPoints.push({
                            x: i / (dates.length - 1),
                            y: lastScore,
                        });
                    }
                }
            }

            return {
                data: dataPoints,
                color,
                userId: userItem.userId,
            };
        }).filter(d => d.data.length > 0);
    }, [validData, period]); // Added validData dependency

    // Calculate overall trend (based on 7 days always, to show general health trend)
    const overallTrend = useMemo(() => {
        if (validData.length === 0) {return '0';}
        let totalChange = 0;
        let count = 0;
        validData.forEach(d => {
            const positiveScores = d.scores.filter(s => s.score > 0);
            if (positiveScores.length > 1) {
                const first = positiveScores[0].score;
                const last = positiveScores[positiveScores.length - 1].score;
                if (first > 0) {
                    const change = ((last - first) / first) * 100;
                    totalChange += change;
                    count++;
                }
            }
        });
        if (count === 0) {return '0';}
        return (totalChange / count).toFixed(1);
    }, [validData]);

    const subtitleText = useMemo(() => {
        if (period === 1) {return 'Today';}
        return `${period}-Day Overview`;
    }, [period]);

    // X-axis labels
    const xLabels = useMemo(() => {
        if (period === 1) {
            return [
                { text: '6 AM', x: 0.25 },
                { text: '12 PM', x: 0.50 },
                { text: '6 PM', x: 0.75 },
            ];
        } else {
            const today = new Date();
            const dates = Array.from({ length: 7 }, (_, i) => {
                const d = subDays(today, 6 - i);
                return format(d, 'MMM d');
            });
            // Show 3 labels: start, middle, end
            // 0/6 = 0, 3/6 = 0.5, 6/6 = 1
            return [
                { text: dates[0], x: 0 },
                { text: dates[3], x: 0.5 },
                { text: dates[6], x: 1.0 }, // Changed labels to be distributed
            ];
        }
    }, [period]);

    // Build SVG path
    const buildPath = (points: { x: number, y: number }[]): string => {
        if (points.length === 0) {return '';}
        // If single point, just return Move to it (dot will be drawn separately)
        if (points.length === 1) {return `M ${toX(points[0].x)} ${toY(points[0].y)}`;}

        let path = `M ${toX(points[0].x)} ${toY(points[0].y)}`;
        for (let i = 1; i < points.length; i++) {
            const prev = points[i - 1];
            const curr = points[i];
            const prevX = toX(prev.x);
            const prevY = toY(prev.y);
            const currX = toX(curr.x);
            const currY = toY(curr.y);

            // Simple Line for 1D to properly connect discrete events?
            // Or Bezier? Bezier looks nicer.
            const cpx = (prevX + currX) / 2;
            path += ` C ${cpx} ${prevY}, ${cpx} ${currY}, ${currX} ${currY}`;
        }
        return path;
    };

    // Empty state
    if (validData.length === 0) {
        return (
            <View style={styles.container}>
                <Text style={styles.title}>Health Score Trends</Text>
                <Text style={styles.subtitleText}>Track your daily scores</Text>
                <View style={styles.emptyContainer}>
                    <Text style={styles.emptyText}>No score data available yet</Text>
                    <Text style={styles.emptySubtext}>Start logging meals to see trends</Text>
                </View>
            </View>
        );
    }

    const getInterpolatedY = (data: { x: number, y: number }[], targetNormX: number) => {
        if (data.length === 0) {return null;}
        if (data.length === 1) {return data[0].y;}

        let minDiff = Infinity;
        let nearestY = data[0].y;

        // Find segment
        for (let i = 0; i < data.length - 1; i++) {
            const p1 = data[i];
            const p2 = data[i + 1];
            if (targetNormX >= p1.x && targetNormX <= p2.x) {
                const rangeX = p2.x - p1.x;
                if (rangeX === 0) {return p1.y;}
                const factor = (targetNormX - p1.x) / rangeX;
                return Math.round(p1.y + factor * (p2.y - p1.y));
            }
            if (Math.abs(targetNormX - p1.x) < minDiff) { minDiff = Math.abs(targetNormX - p1.x); nearestY = Math.round(p1.y); }
            if (Math.abs(targetNormX - p2.x) < minDiff) { minDiff = Math.abs(targetNormX - p2.x); nearestY = Math.round(p2.y); }
        }

        if (targetNormX < data[0].x) {return Math.round(data[0].y);}
        if (targetNormX > data[data.length - 1].x) {return Math.round(data[data.length - 1].y);}

        return nearestY;
    };

    const getScrubberLabel = (normX: number) => {
        const today = new Date();
        const start = period === 1 ? startOfDay(today).getTime() : subDays(today, 6).getTime();
        const end = period === 1 ? endOfDay(today).getTime() : today.getTime();
        const time = start + normX * (end - start);
        return format(new Date(time), period === 1 ? 'h:mm a' : 'MMM d, h:mm a');
    };

    const scrubberNormX = scrubberX !== null ? Math.max(0, Math.min(1, (scrubberX - PADDING_LEFT) / PLOT_WIDTH)) : null;

    const trendNum = Number(overallTrend);

    return (
        <View style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <View>
                    <Text style={styles.title}>Health Score Trends</Text>
                    <Text style={styles.subtitleText}>{subtitleText}</Text>
                </View>
                <View style={[styles.trendBadge, { backgroundColor: trendNum >= 0 ? '#DCFCE7' : '#FEE2E2' }]}>
                    <Text style={[styles.trendText, { color: trendNum >= 0 ? '#166534' : '#991B1B' }]}>
                        {trendNum > 0 ? '+' : ''}{overallTrend}%
                    </Text>
                </View>
            </View>

            {/* Period Selector */}
            <View style={styles.periodSelector}>
                {PERIOD_OPTIONS.map(opt => (
                    <TouchableOpacity
                        key={opt.value}
                        onPress={() => setPeriod(opt.value)}
                        style={[
                            styles.periodPill,
                            period === opt.value && styles.periodPillActive,
                        ]}
                    >
                        <Text style={[
                            styles.periodPillText,
                            period === opt.value && styles.periodPillTextActive,
                        ]}>
                            {opt.label}
                        </Text>
                    </TouchableOpacity>
                ))}
            </View>

            {/* SVG Chart */}
            <View style={styles.chartWrapper}>
                <Svg width={CHART_WIDTH} height={CHART_HEIGHT}>
                    {/* Y-axis grid lines and labels */}
                    {yTicks.map((tick, i) => {
                        const y = toY(tick);
                        return (
                            <React.Fragment key={`ytick-${i}`}>
                                <Line
                                    x1={PADDING_LEFT}
                                    y1={y}
                                    x2={CHART_WIDTH - PADDING_RIGHT}
                                    y2={y}
                                    stroke="#F3F4F6"
                                    strokeWidth={1}
                                />
                                <SvgText
                                    x={PADDING_LEFT - 8}
                                    y={y + 4}
                                    textAnchor="end"
                                    fontSize={10}
                                    fill="#9CA3AF"
                                    fontWeight="600"
                                >
                                    {tick}
                                </SvgText>
                            </React.Fragment>
                        );
                    })}

                    {/* X-axis labels */}
                    {xLabels.map((label, i) => (
                        <SvgText
                            key={`xlabel-${i}`}
                            x={toX(label.x)}
                            y={CHART_HEIGHT - 4}
                            textAnchor="middle"
                            fontSize={10}
                            fill="#9CA3AF"
                            fontWeight="600"
                        >
                            {label.text}
                        </SvgText>
                    ))}

                    {/* Data lines */}
                    {processedDatasets.map((dataset, idx) => {
                        const path = buildPath(dataset.data);
                        return (
                            <Path
                                key={`line-${idx}`}
                                d={path}
                                stroke={dataset.color}
                                strokeWidth={2.5}
                                fill="none"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                opacity={focusedUserId && focusedUserId !== dataset.userId ? 0.1 : 1}
                            />
                        );
                    })}

                    {/* End dots - Show dots for ALL points in 1D view, but only last for 7D view?
                        The user asked to fix 1D view. Seeing intraday points is helpful.
                    */}
                    {processedDatasets.map((dataset, idx) => {
                        // For 1D view, show all dots. For 7D, show last.
                        const dotsToShow = period === 1 ? dataset.data : [dataset.data[dataset.data.length - 1]];

                        return (
                            <React.Fragment key={`dots-group-${idx}`}>
                                {dotsToShow.map((point, pIdx) => (
                                    <Circle
                                        key={`dot-${idx}-${pIdx}`}
                                        cx={toX(point.x)}
                                        cy={toY(point.y)}
                                        r={4}
                                        fill={dataset.color}
                                        stroke="#fff"
                                        strokeWidth={2}
                                        opacity={focusedUserId && focusedUserId !== dataset.userId ? 0.1 : 1}
                                    />
                                ))}
                            </React.Fragment>
                        );
                    })}
                    {/* Scrubber visualization */}
                    {scrubberNormX !== null && (
                        <React.Fragment>
                            <Line
                                x1={toX(scrubberNormX)}
                                y1={PADDING_TOP}
                                x2={toX(scrubberNormX)}
                                y2={CHART_HEIGHT - PADDING_BOTTOM}
                                stroke="#9CA3AF"
                                strokeWidth={1}
                                strokeDasharray="4 4"
                            />
                            {processedDatasets.map((dataset, idx) => {
                                if (focusedUserId && focusedUserId !== dataset.userId) {return null;}
                                const interpY = getInterpolatedY(dataset.data, scrubberNormX);
                                if (interpY === null) {return null;}
                                return (
                                    <Circle
                                        key={`scrub-dot-${idx}`}
                                        cx={toX(scrubberNormX)}
                                        cy={toY(interpY)}
                                        r={5}
                                        fill={dataset.color}
                                        stroke="#fff"
                                        strokeWidth={2}
                                    />
                                );
                            })}
                        </React.Fragment>
                    )}
                </Svg>

                {/* Touch Catcher Overlay */}
                <View
                    style={[StyleSheet.absoluteFill, { zIndex: 1 }]}
                    {...panResponder.panHandlers}
                />

                {/* Tooltip Overlay */}
                {(scrubberNormX !== null && scrubberX !== null) ? (
                    <View style={[
                        styles.tooltipContainer,
                        {
                            left: Math.max(0, Math.min(scrubberX > CHART_WIDTH / 2 ? scrubberX - 130 : scrubberX + 15, CHART_WIDTH - 120)),
                            top: PADDING_TOP,
                        },
                    ]} pointerEvents="none">
                        <Text style={styles.tooltipTime}>{getScrubberLabel(scrubberNormX)}</Text>
                        {processedDatasets
                            .filter(d => !focusedUserId || focusedUserId === d.userId)
                            .map((dataset, idx) => {
                                const member = members.find(m => m.id === dataset.userId);
                                const name = member?.id === currentUserId ? 'You' : member?.displayName?.split(' ')[0] || 'User';
                                const interpY = getInterpolatedY(dataset.data, scrubberNormX);
                                if (interpY === null) {return null;}
                                return (
                                    <View key={`tt-${idx}`} style={styles.tooltipRow}>
                                        <View style={[styles.tooltipColorDot, { backgroundColor: dataset.color }]} />
                                        <Text style={styles.tooltipName}>{name}</Text>
                                        <Text style={styles.tooltipScore}>{interpY}</Text>
                                    </View>
                                );
                            })}
                    </View>
                ) : null}
            </View>

            {/* Legend */}
            <View style={styles.legendContainer}>
                {processedDatasets.map((dataset, idx) => {
                    const member = members.find(m => m.id === dataset.userId);
                    const isCurrentUser = member?.id === currentUserId;
                    const lastValue = dataset.data[dataset.data.length - 1]?.y || 0;

                    if (!member) {return null;}

                    const isFocused = focusedUserId === dataset.userId;
                    const isFaded = focusedUserId && !isFocused;

                    return (
                        <TouchableOpacity
                            key={member.id}
                            style={[styles.legendItem, isFaded && { opacity: 0.3 }]}
                            onPress={() => setFocusedUserId(isFocused ? null : dataset.userId)}
                            activeOpacity={0.7}
                        >
                            <View style={[
                                styles.legendBadge,
                                isCurrentUser && processedDatasets.length > 1 && { backgroundColor: '#DBEAFE' },
                                isFocused && { borderWidth: 1.5, borderColor: dataset.color },
                            ]}>
                                <View style={[styles.colorDot, { backgroundColor: dataset.color }]} />
                                <Text style={styles.legendName}>
                                    {isCurrentUser ? 'You' : member.displayName?.split(' ')[0] || 'User'}
                                </Text>
                            </View>
                            <Text style={styles.legendValue}>{lastValue}</Text>
                        </TouchableOpacity>
                    );
                })}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        backgroundColor: Colors.surface,
        borderRadius: 24,
        padding: 20,
        marginBottom: 24,
        marginHorizontal: 20,
        ...Shadows.md,
    },
    emptyContainer: {
        height: 160,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#F9FAFB',
        borderRadius: 16,
        marginTop: 16,
    },
    emptyText: {
        color: '#6B7280',
        fontSize: 14,
        fontWeight: '700',
        fontFamily: 'Nunito_700Bold',
    },
    emptySubtext: {
        color: '#9CA3AF',
        fontSize: 12,
        fontFamily: 'Nunito_600SemiBold',
        marginTop: 4,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 12,
    },
    title: {
        fontSize: 18,
        fontWeight: '800',
        color: '#1F2937',
        fontFamily: 'Nunito_800ExtraBold',
        marginBottom: 2,
    },
    subtitleText: {
        fontSize: 12,
        fontWeight: '600',
        color: Colors.textSecondary,
        fontFamily: 'Nunito_600SemiBold',
    },
    trendBadge: {
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 12,
    },
    trendText: {
        fontSize: 12,
        fontWeight: '700',
        fontFamily: 'Nunito_700Bold',
    },
    periodSelector: {
        flexDirection: 'row',
        gap: 8,
        marginBottom: 12,
    },
    periodPill: {
        paddingHorizontal: 14,
        paddingVertical: 6,
        borderRadius: 12,
        backgroundColor: '#F3F4F6',
    },
    periodPillActive: {
        backgroundColor: '#3B82F6',
    },
    periodPillText: {
        fontSize: 12,
        fontWeight: '700',
        color: '#6B7280',
        fontFamily: 'Nunito_700Bold',
    },
    periodPillTextActive: {
        color: '#FFFFFF',
    },
    chartWrapper: {
        alignItems: 'center',
        marginLeft: -8,
    },
    legendContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 12,
        marginTop: 12,
        justifyContent: 'center',
    },
    legendItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    legendBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 12,
        backgroundColor: '#F3F4F6',
    },
    colorDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
    },
    legendName: {
        fontSize: 12,
        fontWeight: '700',
        color: '#4B5563',
        fontFamily: 'Nunito_700Bold',
    },
    legendValue: {
        fontSize: 12,
        fontWeight: '600',
        color: '#1F2937',
        fontFamily: 'Nunito_600SemiBold',
    },
    tooltipContainer: {
        position: 'absolute',
        backgroundColor: 'rgba(255, 255, 255, 0.98)',
        borderRadius: 12,
        padding: 10,
        width: 120,
        ...Shadows.md,
        borderWidth: 1,
        borderColor: '#E5E7EB',
        zIndex: 10,
    },
    tooltipTime: {
        fontSize: 11,
        fontWeight: '700',
        color: '#6B7280',
        fontFamily: 'Nunito_700Bold',
        marginBottom: 6,
        paddingBottom: 4,
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
    },
    tooltipRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 4,
    },
    tooltipColorDot: {
        width: 6,
        height: 6,
        borderRadius: 3,
        marginRight: 6,
    },
    tooltipName: {
        fontSize: 11,
        fontWeight: '600',
        color: '#374151',
        fontFamily: 'Nunito_600SemiBold',
        flex: 1,
    },
    tooltipScore: {
        fontSize: 12,
        fontWeight: '800',
        color: '#111827',
        fontFamily: 'Nunito_800ExtraBold',
    },
});
