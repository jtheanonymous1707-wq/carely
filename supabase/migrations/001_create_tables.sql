-- Users table (replaces 'users' collection)
CREATE TABLE users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  display_name TEXT NOT NULL DEFAULT '',
  avatar_url TEXT DEFAULT '',
  family_id TEXT, -- Not a foreign key yet as families table is created below, but ideally should be
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('admin', 'member', 'child')),
  has_completed_onboarding BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Families table
CREATE TABLE families (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  invite_code TEXT NOT NULL UNIQUE,
  created_by UUID NOT NULL REFERENCES auth.users(id),
  member_ids UUID[] DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Circular dependency fix: Now that families exists, we could add FK to users if needed, but keeping simple for now.

-- Food entries table
CREATE TABLE food_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  family_id TEXT DEFAULT '',
  food_name TEXT NOT NULL DEFAULT 'Analyzing...',
  calories NUMERIC DEFAULT 0,
  protein NUMERIC DEFAULT 0,
  carbs NUMERIC DEFAULT 0,
  fat NUMERIC DEFAULT 0,
  fiber NUMERIC DEFAULT 0,
  sugar NUMERIC DEFAULT 0,
  sodium NUMERIC DEFAULT 0,
  ingredients JSONB DEFAULT '[]',
  meal_type TEXT CHECK (meal_type IN ('breakfast', 'lunch', 'dinner', 'snack')),
  source TEXT DEFAULT 'ai' CHECK (source IN ('manual', 'ai')),
  image_url TEXT,
  logged_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  is_food BOOLEAN DEFAULT FALSE,
  status TEXT DEFAULT 'analyzing' CHECK (status IN ('analyzing', 'completed', 'failed')),
  error_message TEXT,
  food_quality_score NUMERIC DEFAULT 0,
  food_quality_tags TEXT[] DEFAULT '{}',
  confidence NUMERIC DEFAULT 1,
  suggestions TEXT[] DEFAULT '{}',
  personalized_score NUMERIC,
  score_rationale TEXT,
  score_breakdown JSONB,
  analyzed_at TIMESTAMPTZ
);

-- Diet settings table
CREATE TABLE diet_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  family_id TEXT DEFAULT '',
  active_scoring_model_id TEXT DEFAULT 'balanced',
  strict_mode BOOLEAN DEFAULT FALSE,
  health_profile JSONB DEFAULT '{}',
  daily_calorie_target NUMERIC,
  protein_target_g NUMERIC,
  carb_target_g NUMERIC,
  fat_target_g NUMERIC,
  sugar_target_g NUMERIC DEFAULT 30,
  sodium_target_mg NUMERIC DEFAULT 2300,
  fiber_target_g NUMERIC DEFAULT 25,
  health_goals TEXT[] DEFAULT '{}',
  dietary_restrictions TEXT[] DEFAULT '{}',
  strictness_level TEXT DEFAULT 'balanced',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id)
);

-- Daily scores table
CREATE TABLE daily_scores (
  id TEXT PRIMARY KEY, -- format: {userId}_{date}
  day_id TEXT NOT NULL,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  family_id TEXT DEFAULT '',
  calorie_score NUMERIC DEFAULT 0,
  macro_score NUMERIC DEFAULT 0,
  nutrient_score NUMERIC DEFAULT 0,
  quality_score NUMERIC DEFAULT 0,
  consistency_score NUMERIC DEFAULT 0,
  total_score NUMERIC DEFAULT 0,
  health_multiplier NUMERIC DEFAULT 1.0,
  streak INTEGER DEFAULT 0,
  date TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Food database (reference data)
CREATE TABLE food_database (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  calories NUMERIC NOT NULL,
  protein NUMERIC NOT NULL,
  carbs NUMERIC NOT NULL,
  fat NUMERIC NOT NULL,
  fiber NUMERIC NOT NULL DEFAULT 0,
  sugar NUMERIC NOT NULL DEFAULT 0,
  sodium NUMERIC NOT NULL DEFAULT 0,
  category TEXT NOT NULL,
  serving_size TEXT NOT NULL,
  image_url TEXT
);

-- Saved foods (was subcollection users/{uid}/saved_foods)
CREATE TABLE saved_foods (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  food_id TEXT,
  name TEXT NOT NULL,
  calories NUMERIC DEFAULT 0,
  protein NUMERIC DEFAULT 0,
  carbs NUMERIC DEFAULT 0,
  fat NUMERIC DEFAULT 0,
  saved_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  original_source TEXT DEFAULT 'database',
  image_url TEXT,
  ingredients JSONB DEFAULT '[]'
);

-- Knowledge posts
CREATE TABLE knowledge_posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id TEXT NOT NULL,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  user_name TEXT NOT NULL,
  user_avatar_url TEXT,
  url TEXT NOT NULL,
  title TEXT NOT NULL,
  summary TEXT,
  summary_style TEXT,
  notes TEXT,
  tags TEXT[] DEFAULT '{}',
  source_type TEXT DEFAULT 'other',
  thumbnail_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- AI usage logs
CREATE TABLE ai_usage_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  feature TEXT NOT NULL,
  model TEXT NOT NULL,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  prompt_tokens INTEGER DEFAULT 0,
  output_tokens INTEGER DEFAULT 0,
  total_tokens INTEGER DEFAULT 0,
  cost_usd NUMERIC DEFAULT 0,
  latency_ms INTEGER DEFAULT 0,
  success BOOLEAN DEFAULT TRUE,
  error_message TEXT
);

-- Achievements
CREATE TABLE achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  badge_id TEXT NOT NULL,
  badge_name TEXT NOT NULL,
  unlocked_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
