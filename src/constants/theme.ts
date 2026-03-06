/**
 * Carelysis Design System
 * New "Warm & Healthy" Palette (Cream/Pink/Green)
 */

export const Colors = {
    // Brand - Modern Health Tech (Emerald & Indigo)
    primary: '#10B981',       // Emerald 500 - Growth, Health, Trust
    primaryDark: '#059669',   // Emerald 600
    primaryLight: '#D1FAE5',  // Emerald 100
    secondary: '#6366F1',     // Indigo 500 - Technology, Premium
    secondaryDark: '#4F46E5', // Indigo 600
    secondaryLight: '#E0E7FF',// Indigo 100
    salmon: '#FF8A71',        // Salmon/Orange - Accent

    // UI Structure - Clean Slate
    background: '#F8FAFC',    // Slate 50 - Crisp, modern background
    surface: '#FFFFFF',       // Pure white surface
    surfaceLight: '#F1F5F9',  // Slate 100 - Secondary surface/inputs

    // Typography - High Contrast Slate
    textPrimary: '#1E293B',   // Slate 800 - Softer than pure black
    textSecondary: '#64748B', // Slate 500
    textMuted: '#94A3B8',     // Slate 400
    textInverted: '#FFFFFF',  // White text for dark backgrounds

    // Functional & Feedback
    success: '#10B981',       // Emerald 500
    warning: '#F59E0B',       // Amber 500
    error: '#EF4444',         // Red 500
    info: '#3B82F6',          // Blue 500

    // Elements
    border: '#E2E8F0',        // Slate 200
    divider: '#F1F5F9',       // Slate 100
    overlay: 'rgba(15, 23, 42, 0.6)', // Slate 900 with opacity

    // Controls
    switchThumbOff: '#F1F5F9', // Slate 100

    // Semantic - Category & Data Visualization
    nutrient: {
        carbs: '#3B82F6',     // Blue 500
        protein: '#8B5CF6',   // Violet 500
        fat: '#F59E0B',       // Amber 500
        fiber: '#10B981',     // Emerald 500
        sugar: '#F43F5E',     // Rose 500
        sodium: '#64748B',    // Slate 500
    },

    category: {
        health: '#14B8A6',    // Teal 500
        fitness: '#6366F1',   // Indigo 500
        nutrition: '#F59E0B', // Amber 500
        recipes: '#EC4899',   // Pink 500
        mindfulness: '#8B5CF6', // Violet 500
    },

    // Legacy/Placeholder - Keeping for compatibility during refactor, but pointing to new system
    gray: {
        100: '#F1F5F9',
        200: '#E2E8F0',
        300: '#CBD5E1',
        400: '#94A3B8',
        500: '#64748B',
        600: '#475569',
        700: '#334155',
        800: '#1E293B',
        900: '#0F172A',
    },

    // Dark Mode Placeholders (Deferred)
    dark: {
        background: '#0F172A',
        surface: '#1E293B',
        textPrimary: '#F8FAFC',
        textSecondary: '#94A3B8',
        border: '#374151',
    },
} as const;

export const Spacing = {
    xs: 6,
    sm: 10,
    md: 14,
    lg: 18,
    xl: 28,
    xxl: 36,
    xxxl: 56,
} as const;

export const BorderRadius = {
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
    '2xl': 20,
    '3xl': 24,
    full: 9999,
} as const;

export const FontFamily = {
    regular: 'Nunito_400Regular',
    medium: 'Nunito_400Regular', // Nunito doesn't have a distinct "medium" in basic set sometimes, usually 400 or 600
    semiBold: 'Nunito_600SemiBold',
    bold: 'Nunito_700Bold',
    extraBold: 'Nunito_800ExtraBold',
} as const;

export const FontSize = {
    xs: 13,
    sm: 15,
    md: 17,
    lg: 20,
    xl: 24,
    xxl: 30,
    xxxl: 38,
    display: 48,
} as const;

export const FontWeight = {
    regular: '400' as const,
    medium: '600' as const, // Mapping medium to semi-bold as Nunito often looks better slightly heavier
    semiBold: '600' as const,
    bold: '700' as const,
    extraBold: '800' as const,
};

export const Shadows = {
    sm: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 2,
    },
    md: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.05,
        shadowRadius: 10,
        elevation: 4,
    },
    lg: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.1,
        shadowRadius: 20,
        elevation: 10,
    },
    glow: {
        shadowColor: '#10B981', // Emerald glow
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 12,
        elevation: 8,
    },
    float: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.1,
        shadowRadius: 30,
        elevation: 15,
    },
} as const;

export const Theme = {
    Colors,
    Spacing,
    BorderRadius,
    FontFamily,
    FontSize,
    FontWeight,
    Shadows,
} as const;

export default Theme;
