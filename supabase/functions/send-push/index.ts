import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';

const EXPO_PUSH_ENDPOINT = 'https://exp.host/--/api/v2/push/send';

interface NotifyParams {
    userId: string;
    title: string;
    body: string;
    data?: any;
    subtitle?: string;
    badge?: number;
    sound?: string; // 'default' | null
}

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req: Request) => {
    // Handle CORS preflight requests
    if (req.method === 'OPTIONS') {
        return new Response('ok', { headers: corsHeaders });
    }

    try {
        const debugSteps: string[] = [];
        debugSteps.push('start');

        // 1. Verify Env Vars
        const SUPABASE_URL = Deno.env.get('SUPABASE_URL');
        const SUPABASE_ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY');
        const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

        if (!SUPABASE_URL || !SUPABASE_ANON_KEY || !SUPABASE_SERVICE_ROLE_KEY) {
            return new Response(JSON.stringify({
                success: false,
                error: 'Configuration Error',
                details: 'Missing Environment Variables',
                debugSteps,
            }), { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
        }
        debugSteps.push('env_checked');

        // 2. Verify User (since verify_jwt will be false)
        const authHeader = req.headers.get('Authorization');
        if (!authHeader) {
            return new Response(JSON.stringify({
                success: false,
                error: 'Unauthorized',
                details: 'Missing Authorization header',
                debugSteps,
            }), { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
        }
        debugSteps.push('header_present');

        // Debugging Auth Header
        debugSteps.push(`auth_header_len:${authHeader.length}`);
        debugSteps.push(`auth_header_prefix:${authHeader.substring(0, 10)}...`);

        if (SUPABASE_ANON_KEY && authHeader.includes(SUPABASE_ANON_KEY)) {
            debugSteps.push('auth_is_anon_key');
        }
        if (SUPABASE_SERVICE_ROLE_KEY && authHeader.includes(SUPABASE_SERVICE_ROLE_KEY)) {
            debugSteps.push('auth_is_service_role_key');
        }

        // DIRECT FETCH DEBUGGING
        // Bypass supabase-js client to isolate the issue.
        // We will manually call the Auth API.
        const authUrl = `${SUPABASE_URL}/auth/v1/user`;
        debugSteps.push(`auth_url:${authUrl}`);

        const authResponse = await fetch(authUrl, {
            method: 'GET',
            headers: {
                'Authorization': authHeader,
                'apikey': SUPABASE_ANON_KEY,
            },
        });

        const authData = await authResponse.json();

        if (!authResponse.ok) {
            return new Response(JSON.stringify({
                success: false,
                error: 'Unauthorized',
                details: authData,
                status: authResponse.status,
                message: 'Auth token invalid or user not found (Direct Fetch)',
                debugSteps,
            }), { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
        }

        const user = authData;
        debugSteps.push(`user_verified:${user.id}`);


        // 3. Parse request
        const { userId, title, body, data, subtitle, badge, sound } = await req.json() as NotifyParams;

        if (!userId) {
            return new Response(JSON.stringify({
                success: false,
                error: 'Bad Request',
                details: 'Missing userId',
                debugSteps,
            }), { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
        }

        // 4. Initialize Admin Client
        const supabaseAdmin = createClient(
            SUPABASE_URL,
            SUPABASE_SERVICE_ROLE_KEY,
            { auth: { persistSession: false } }
        );

        // 5. Fetch tokens for user
        const { data: tokens, error: tokenError } = await supabaseAdmin
            .from('push_tokens')
            .select('token')
            .eq('user_id', userId);

        if (tokenError) {
            console.error('Error fetching tokens:', tokenError);
            return new Response(JSON.stringify({
                success: false,
                error: 'Database Error',
                details: tokenError,
                debugSteps,
            }), { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
        }

        if (!tokens || tokens.length === 0) {
            debugSteps.push('no_tokens_found');
            return new Response(JSON.stringify({
                success: false,
                message: 'No devices registered',
                debugSteps,
            }), { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
        }

        console.log(`Found ${tokens.length} tokens for user ${userId}`);
        debugSteps.push(`tokens_found:${tokens.length}`);

        // 6. Construct messages
        // Expo handles batching automatically if we send an array, but standard fetch limit is 100.
        // We likely have 1-5 tokens per user, so single array is fine.
        const messages = tokens.map((t: any) => ({
            to: t.token,
            title,
            body,
            data,
            subtitle,
            badge,
            sound: sound ?? 'default',
        }));

        // 7. Send to Expo
        const response = await fetch(EXPO_PUSH_ENDPOINT, {
            method: 'POST',
            headers: {
                'Accept': 'application/json',
                'Accept-encoding': 'gzip, deflate',
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(messages),
        });

        const expoResult = await response.json();
        debugSteps.push('sent_to_expo');

        // 8. Handle Cleanup (Optional but recommended)
        // If Expo returns "DeviceNotRegistered", we should delete that token.
        // For now, we'll just log errors.
        if (expoResult.data) {
            const badTokens: string[] = [];
            expoResult.data.forEach((ticket: any, index: number) => {
                if (ticket.status === 'error' && ticket.details?.error === 'DeviceNotRegistered') {
                    badTokens.push(tokens[index].token);
                }
            });

            if (badTokens.length > 0) {
                await supabaseAdmin
                    .from('push_tokens')
                    .delete()
                    .in('token', badTokens);
                console.log(`Removed ${badTokens.length} stale tokens.`);
                debugSteps.push(`cleaned_tokens:${badTokens.length}`);
            }
        }

        return new Response(
            JSON.stringify({ success: true, data: expoResult, debugSteps }),
            { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );

    } catch (error: any) {
        console.error('Edge function error:', error);
        return new Response(
            JSON.stringify({
                success: false,
                error: 'Internal Server Error',
                details: error.message,
                stack: error.stack,
            }),
            { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
    }
});
