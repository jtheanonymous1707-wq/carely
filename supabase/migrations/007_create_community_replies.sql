-- Create the community_replies table
CREATE TABLE IF NOT EXISTS public.community_replies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    post_id UUID NOT NULL REFERENCES public.community_posts(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    user_name TEXT NOT NULL,
    user_avatar_url TEXT,
    content TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.community_replies ENABLE ROW LEVEL SECURITY;

-- Create policies for access control
CREATE POLICY "Anyone can view community replies" 
    ON public.community_replies
    FOR SELECT 
    USING (true);

CREATE POLICY "Authenticated users can create community replies" 
    ON public.community_replies
    FOR INSERT 
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own community replies" 
    ON public.community_replies
    FOR UPDATE 
    USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own community replies" 
    ON public.community_replies
    FOR DELETE 
    USING (auth.uid() = user_id);

-- Add the table to the supabase_realtime publication
ALTER PUBLICATION supabase_realtime ADD TABLE public.community_replies;
