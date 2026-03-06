import { supabase } from './supabase';

export interface ReportReason {
    label: string;
    value: string;
}

export const REPORT_REASONS: ReportReason[] = [
    { label: 'Inappropriate Content', value: 'inappropriate' },
    { label: 'Harassment or Bullying', value: 'harassment' },
    { label: 'Spam', value: 'spam' },
    { label: 'Other', value: 'other' },
];

export const submitReport = async (
    reporterId: string,
    reportedUserId: string,
    reason: string,
    messageId?: string,
    details?: string
) => {
    const { data, error } = await supabase
        .from('user_reports')
        .insert({
            reporter_id: reporterId,
            reported_user_id: reportedUserId,
            reason: reason,
        })
        .select()
        .single();

    if (error) { throw error; }
    return data;
};

export const blockUser = async (blockerId: string, blockedId: string) => {
    const { data, error } = await supabase
        .from('blocked_users')
        .insert({
            blocker_id: blockerId,
            blocked_id: blockedId,
        })
        .select()
        .single();

    if (error) { throw error; }
    return data;
};

export const unblockUser = async (blockerId: string, blockedId: string) => {
    const { error } = await supabase
        .from('blocked_users')
        .delete()
        .match({
            blocker_id: blockerId,
            blocked_id: blockedId,
        });

    if (error) { throw error; }
    return true;
};

export const getBlockedUserIds = async (userId: string): Promise<string[]> => {
    // We only fetch users that the CURRENT user has blocked
    const { data, error } = await supabase
        .from('blocked_users')
        .select('blocked_id')
        .eq('blocker_id', userId);

    if (error) { throw error; }
    return data.map(row => row.blocked_id);
};
