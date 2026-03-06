import { BadgeDefinition } from '../types';

export const BADGES: BadgeDefinition[] = [
    {
        id: 'first-flame',
        name: 'First Flame',
        description: 'Log food for 1 day in a row',
        icon: '🔥',
        condition: 'streak >= 1',
    },
    {
        id: 'week-warrior',
        name: 'Week Warrior',
        description: '7-day logging streak',
        icon: '🔥',
        condition: 'streak >= 7',
    },
    {
        id: 'month-master',
        name: 'Month Master',
        description: '30-day logging streak',
        icon: '🏆',
        condition: 'streak >= 30',
    },
    {
        id: 'perfect-day',
        name: 'Perfect Day',
        description: 'Score 100 in a single day',
        icon: '💯',
        condition: 'totalScore == 100',
    },
    {
        id: 'plan-starter',
        name: 'Plan Starter',
        description: 'Create your first diet plan',
        icon: '🥗',
        condition: 'dietPlansCreated >= 1',
    },
    {
        id: 'family-builder',
        name: 'Family Builder',
        description: 'Have 3 or more family members',
        icon: '👨‍👩‍👧‍👦',
        condition: 'familyMembers >= 3',
    },
    {
        id: 'ai-explorer',
        name: 'AI Explorer',
        description: 'Use AI food analysis 10 times',
        icon: '📸',
        condition: 'aiAnalysisCount >= 10',
    },
    {
        id: 'calorie-counter',
        name: 'Calorie Counter',
        description: 'Log 100 food entries',
        icon: '🧮',
        condition: 'totalEntries >= 100',
    },
    {
        id: 'macro-master',
        name: 'Macro Master',
        description: 'Hit all macro targets 5 days in a row',
        icon: '🎯',
        condition: 'macroStreak >= 5',
    },
];

export default BADGES;
