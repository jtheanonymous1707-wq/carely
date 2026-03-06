import React, { createContext, useContext, useEffect, useState, useMemo, useCallback } from 'react';
import { supabase } from '../services/supabase';
import { Family, User } from '../types';
import { useAuth } from './AuthContext';

interface FamilyContextValue {
    family: Family | null;
    members: User[];
    loading: boolean;
    joinFamily: (inviteCode: string) => Promise<void>;
    leaveFamily: () => Promise<void>;
    removeMember: (memberId: string) => Promise<void>;
}

const FamilyContext = createContext<FamilyContextValue | undefined>(undefined);

/**
 * Backfill familyId on the user's existing documents so they
 * appear in family-scoped queries (Board, etc.).
 */
async function backfillFamilyId(userId: string, familyId: string) {
    const tables = ['food_entries', 'diet_settings', 'daily_scores', 'knowledge_posts'];

    for (const table of tables) {
        try {
            const { error } = await supabase
                .from(table)
                .update({ family_id: familyId })
                .eq('user_id', userId);

            if (error) {
                console.warn(`Failed to backfill family_id on ${table}:`, error);
            }
        } catch (error) {
            console.warn(`Error backfilling ${table}:`, error);
        }
    }
}

export function FamilyProvider({ children }: { children: React.ReactNode }) {
    const { userProfile, user, refreshProfile } = useAuth();
    const [family, setFamily] = useState<Family | null>(null);
    const [members, setMembers] = useState<User[]>([]);
    const [loading, setLoading] = useState(true);

    // Listen to the user's family document
    useEffect(() => {
        if (!userProfile?.familyId) {
            setFamily(null);
            setMembers([]);
            setLoading(false);
            return;
        }

        // Initial fetch
        const fetchFamily = async () => {
            const { data, error } = await supabase
                .from('families')
                .select('*')
                .eq('id', userProfile.familyId)
                .single();

            if (error) {
                console.error('Error fetching family:', error);
                setFamily(null);
            } else {
                setFamily({
                    id: data.id,
                    name: data.name,
                    inviteCode: data.invite_code,
                    createdBy: data.created_by,
                    memberIds: data.member_ids,
                    createdAt: data.created_at,
                });
            }
            setLoading(false);
        };

        fetchFamily();

        // Real-time subscription
        const subscription = supabase
            .channel(`family:${userProfile.familyId}`)
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'families',
                    filter: `id=eq.${userProfile.familyId}`,
                },
                (payload) => {
                    if (payload.eventType === 'DELETE') {
                        setFamily(null);
                    } else {
                        const newData = payload.new as any;
                        setFamily({
                            id: newData.id,
                            name: newData.name,
                            inviteCode: newData.invite_code,
                            createdBy: newData.created_by,
                            memberIds: newData.member_ids,
                            createdAt: newData.created_at,
                        });
                    }
                }
            )
            .subscribe();

        return () => {
            subscription.unsubscribe();
        };
    }, [userProfile?.familyId]);

    // Fetch family members
    // Note: In a real app, you might want to listen to changes on the 'users' table
    // filtered by family_id, but RLS often restricts seeing other users unless in same family.
    // Assuming 'users' policy allows reading if family_id matches.
    useEffect(() => {
        if (!userProfile?.familyId) {
            setMembers([]);
            return;
        }

        const fetchMembers = async () => {
            const { data, error } = await supabase
                .from('users')
                .select('*')
                .eq('family_id', userProfile.familyId);

            if (error) {
                console.error('Error fetching members:', error);
            } else if (data) {
                setMembers(data.map(u => ({
                    id: u.id,
                    email: u.email,
                    displayName: u.display_name,
                    avatarUrl: u.avatar_url,
                    familyId: u.family_id,
                    role: u.role,
                    createdAt: u.created_at,
                    hasCompletedOnboarding: u.has_completed_onboarding,
                })));
            }
        };

        fetchMembers();

        // Optional: Realtime listener for members could be added here similar to family

    }, [userProfile?.familyId, family?.memberIds]); // Re-fetch when memberIds change on family object




    const joinFamily = useCallback(async (inviteCode: string) => {
        if (!user) { throw new Error('Not authenticated'); }

        const code = inviteCode.trim().toUpperCase();

        const { data, error } = await supabase.rpc('join_family', { invite_code_input: code });

        if (error) {
            console.error('Error joining family:', error);
            throw new Error(error.message);
        }

        // The RPC updates the DB, but we should refresh our local state
        // Explicitly refresh user profile to get the new family_id
        await refreshProfile();

        // Backfill family_id on existing documents
        if (data && data.family_id) {
            await backfillFamilyId(user.id, data.family_id);
        }
    }, [user, refreshProfile]);

    const leaveFamily = useCallback(async () => {
        if (!user || !userProfile?.familyId) { return; }

        const oldFamilyId = userProfile.familyId;

        // Update User
        await supabase
            .from('users')
            .update({ family_id: null, role: 'member' })
            .eq('id', user.id);

        // Update Family array (read-modify-write)
        // Ideally this should be an RPC `array_remove` to be atomic
        const { data: familyData } = await supabase
            .from('families')
            .select('member_ids')
            .eq('id', oldFamilyId)
            .single();

        if (familyData?.member_ids) {
            const newMembers = familyData.member_ids.filter((id: string) => id !== user.id);
            await supabase
                .from('families')
                .update({ member_ids: newMembers })
                .eq('id', oldFamilyId);
        }

        // Refresh profile to clear familyId in local state
        await refreshProfile();

    }, [user, userProfile?.familyId, refreshProfile]);

    const removeMember = useCallback(async (memberId: string) => {
        if (!userProfile?.familyId || userProfile.role !== 'admin') {
            throw new Error('Only admins can remove members');
        }

        // Update target User
        await supabase
            .from('users')
            .update({ family_id: null, role: 'member' })
            .eq('id', memberId);

        // Update Family array
        const { data: familyData } = await supabase
            .from('families')
            .select('member_ids')
            .eq('id', userProfile.familyId)
            .single();

        if (familyData?.member_ids) {
            const newMembers = familyData.member_ids.filter((id: string) => id !== memberId);
            await supabase
                .from('families')
                .update({ member_ids: newMembers })
                .eq('id', userProfile.familyId);
        }

    }, [userProfile?.familyId, userProfile?.role]);

    // Auto-join family if invited_by_code exists in metadata and user has no family
    useEffect(() => {
        const checkInvite = async () => {
            if (user && !userProfile?.familyId && !loading) {
                const invitedBy = user.user_metadata?.invited_by_code;
                if (invitedBy) {
                    console.log('Found invite code in metadata, attempting to join:', invitedBy);
                    try {
                        await joinFamily(invitedBy);
                        await supabase.auth.updateUser({ data: { invited_by_code: null } });
                    } catch (error) {
                        console.error('Auto-join failed:', error);
                        await supabase.auth.updateUser({ data: { invited_by_code: null } });
                    }
                }
            }
        };
        checkInvite();
    }, [user, userProfile?.familyId, loading, joinFamily]);

    const value = useMemo(
        () => ({ family, members, loading, joinFamily, leaveFamily, removeMember }),
        [family, members, loading, joinFamily, leaveFamily, removeMember],
    );

    return <FamilyContext.Provider value={value}>{children}</FamilyContext.Provider>;
}

export function useFamily(): FamilyContextValue {
    const context = useContext(FamilyContext);
    if (!context) {
        throw new Error('useFamily must be used within a FamilyProvider');
    }
    return context;
}

export default FamilyContext;
