import { format, startOfDay, endOfDay, subDays, startOfWeek, startOfMonth } from 'date-fns';

export function todayId(): string {
    return format(new Date(), 'yyyy-MM-dd');
}

export function getStartOfToday(): Date {
    return startOfDay(new Date());
}

export function getEndOfToday(): Date {
    return endOfDay(new Date());
}

export function getStartOfWeek(): Date {
    return startOfWeek(new Date(), { weekStartsOn: 1 });
}

export function getStartOfMonth(): Date {
    return startOfMonth(new Date());
}

export function getDaysAgo(days: number): Date {
    return subDays(startOfDay(new Date()), days);
}

export function formatDate(date: Date, pattern: string = 'MMM d, yyyy'): string {
    return format(date, pattern);
}

export function formatTime(date: Date): string {
    return format(date, 'h:mm a');
}

export function getMealTypeByTime(): 'breakfast' | 'lunch' | 'dinner' | 'snack' {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 11) {return 'breakfast';}
    if (hour >= 11 && hour < 15) {return 'lunch';}
    if (hour >= 17 && hour < 22) {return 'dinner';}
    return 'snack';
}
