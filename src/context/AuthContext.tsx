import React, { createContext, useContext, useEffect, useState, useMemo, useCallback } from 'react';
import { User } from '../types';
import { supabase } from '../services/supabase';
import { Session, User as SupabaseUser } from '@supabase/supabase-js';
import { registerForPushNotificationsAsync, removePushToken } from '../services/pushNotificationService';

interface AuthContextValue {
    user: SupabaseUser | null;
    userProfile: User | null;
    loading: boolean;
    signIn: (email: string, password: string) => Promise<any>;
    signUp: (email: string, password: string, displayName: string, inviteCode?: string) => Promise<void>;
    signOut: () => Promise<void>;
    resetPassword: (email: string) => Promise<void>;
    updateProfile: (data: { displayName?: string; avatarUrl?: string; hasCompletedOnboarding?: boolean }) => Promise<void>;
    changePassword: (newPassword: string) => Promise<void>;
    deleteAccount: () => Promise<void>;
    refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const [user, setUser] = useState<SupabaseUser | null>(null);
    const [session, setSession] = useState<Session | null>(null);
    const [userProfile, setUserProfile] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);

    // Listen to auth state changes
    useEffect(() => {
        // Check active session
        supabase.auth.getSession().then(({ data: { session } }) => {
            setSession(session);
            setUser(session?.user ?? null);
            if (!session) {setLoading(false);}
        });

        const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
            setSession(session);
            setUser(session?.user ?? null);
            if (!session) {
                setUserProfile(null);
                setLoading(false);
            }
        });

        return () => subscription.unsubscribe();
    }, []);

    // Listen to user profile in Postgres (Realtime)
    useEffect(() => {
        if (!user) {return;}

        // Fetch initial profile
        const fetchProfile = async () => {
            try {
                const { data, error } = await supabase
                    .from('users')
                    .select('*')
                    .eq('id', user.id)
                    .single();

                if (error) {
                    // PGRST116: The result contains 0 rows (missing profile)
                    if (error.code === 'PGRST116') {
                        console.log('User profile missing, creating fallback profile...');
                        const { data: newProfile, error: insertError } = await supabase
                            .from('users')
                            .insert({
                                id: user.id,
                                email: user.email!,
                                display_name: user.user_metadata?.display_name || '',
                                avatar_url: '',
                                family_id: null,
                                role: 'member',
                                has_completed_onboarding: false,
                                created_at: new Date().toISOString(),
                            })
                            .select()
                            .single();

                        if (insertError) {
                            console.error('Error creating fallback profile:', insertError);
                        } else if (newProfile) {
                            setUserProfile(adaptUser(newProfile));
                        }
                    } else {
                        console.error('Error fetching user profile:', error);
                    }
                } else if (data) {
                    setUserProfile(adaptUser(data));
                }
            } catch (err) {
                console.error('Unexpected error in fetchProfile:', err);
            } finally {
                setLoading(false);
            }
        };

        fetchProfile();

        // Subscribe to real-time changes
        const channel = supabase
            .channel(`public:users:id=eq.${user.id}`)
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'users',
                    filter: `id=eq.${user.id}`,
                },
                (payload) => {
                    if (payload.eventType === 'DELETE') {
                        setUserProfile(null);
                    } else {
                        setUserProfile(adaptUser(payload.new));
                    }
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [user]);

    const adaptUser = (u: any): User => ({
        id: u.id,
        email: u.email,
        displayName: u.display_name,
        avatarUrl: u.avatar_url,
        familyId: u.family_id,
        role: u.role,
        inviteCode: u.invite_code,
        hasCompletedOnboarding: u.has_completed_onboarding,
        createdAt: u.created_at,
    });

    const refreshProfile = useCallback(async () => {
        if (!user) {return;}
        const { data, error } = await supabase
            .from('users')
            .select('*')
            .eq('id', user.id)
            .single();
        if (!error && data) {
            setUserProfile(adaptUser(data));
        }
    }, [user]);

    const signIn = useCallback(async (email: string, password: string) => {
        const { data, error } = await supabase.auth.signInWithPassword({
            email,
            password,
        });
        if (error) {throw error;}
        return data;
    }, []);

    const signUp = useCallback(async (email: string, password: string, displayName: string, inviteCode?: string) => {
        const { data: { user }, error } = await supabase.auth.signUp({
            email,
            password,
            options: {
                data: {
                    display_name: displayName,
                    invited_by_code: inviteCode, // Save for post-verification joining
                },
            },
        });

        if (error) {throw error;}
        if (!user) {throw new Error('Sign up failed');}
    }, []);

    const signOut = useCallback(async () => {
        const { error } = await supabase.auth.signOut();
        if (error) {throw error;}
    }, []);

    const resetPassword = useCallback(async (email: string) => {
        const { error } = await supabase.auth.resetPasswordForEmail(email);
        if (error) {throw error;}
    }, []);

    const updateProfile = useCallback(async (data: { displayName?: string; avatarUrl?: string; hasCompletedOnboarding?: boolean }) => {
        if (!user) {throw new Error('No user authenticated');}

        // Map camelCase to snake_case for DB
        const dbData: any = {};
        if (data.displayName !== undefined) {dbData.display_name = data.displayName;}
        if (data.avatarUrl !== undefined) {dbData.avatar_url = data.avatarUrl;}
        if (data.hasCompletedOnboarding !== undefined) {dbData.has_completed_onboarding = data.hasCompletedOnboarding;}

        const { error } = await supabase
            .from('users')
            .update(dbData)
            .eq('id', user.id);

        if (error) {throw error;}

        // Update local state optimistically (though realtime should catch it)
        setUserProfile(prev => prev ? { ...prev, ...data } : null);

        // Update Supabase Auth metadata if displayName changed
        if (data.displayName) {
            await supabase.auth.updateUser({
                data: { display_name: data.displayName },
            });
        }
    }, [user]);

    const changePassword = useCallback(async (newPassword: string) => {
        const { error } = await supabase.auth.updateUser({ password: newPassword });
        if (error) {throw error;}
    }, []);

    const deleteAccount = useCallback(async () => {
        if (!user) {throw new Error('No user authenticated');}

        // 1. Call Edge Function to delete user data (DB, Storage, etc.) and Auth account
        // Note: You must deploy the 'delete-account' function for this to work.
        const { error } = await supabase.functions.invoke('delete-account');

        if (error) {
            console.error('Failed to delete account via Edge Function:', error);
            throw new Error('Failed to delete account. Please try again or contact support.');
        }

        // 2. Remove push token
        await removePushToken(user.id);

        // 3. Sign out locally
        await signOut();
    }, [user, signOut]);

    const value = useMemo(
        () => ({ user, userProfile, loading, signIn, signUp, signOut, resetPassword, updateProfile, changePassword, deleteAccount, refreshProfile }),
        [user, userProfile, loading, signIn, signUp, signOut, resetPassword, updateProfile, changePassword, deleteAccount, refreshProfile],
    );

    // Register push token when user logs in
    useEffect(() => {
        if (user) {
            registerForPushNotificationsAsync(user.id);
        }
    }, [user]);

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
}

export default AuthContext;
