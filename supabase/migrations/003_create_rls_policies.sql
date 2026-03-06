ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE families ENABLE ROW LEVEL SECURITY;
ALTER TABLE food_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE diet_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE saved_foods ENABLE ROW LEVEL SECURITY;
ALTER TABLE knowledge_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_usage_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE food_database ENABLE ROW LEVEL SECURITY;

-- Users: users can read all, update own
CREATE POLICY "Users can read all users" ON users FOR SELECT USING (true);
CREATE POLICY "Users can update own profile" ON users FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON users FOR INSERT WITH CHECK (auth.uid() = id);

-- Families: users can read their family, insert if authenticated
CREATE POLICY "Users can read families" ON families FOR SELECT USING (true); -- Ideally restrict to members
CREATE POLICY "Users can insert families" ON families FOR INSERT WITH CHECK (auth.uid() = created_by);
CREATE POLICY "Users can update families" ON families FOR UPDATE USING (auth.uid() = ANY(member_ids));

-- Food entries: users can CRUD own, read family members'
CREATE POLICY "Users can read own entries" ON food_entries FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can read family entries" ON food_entries FOR SELECT USING (family_id IN (SELECT family_id FROM users WHERE id = auth.uid()));
CREATE POLICY "Users can insert own entries" ON food_entries FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own entries" ON food_entries FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own entries" ON food_entries FOR DELETE USING (auth.uid() = user_id);

-- Diet settings: users can CRUD own
CREATE POLICY "Users can read own diet settings" ON diet_settings FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own diet settings" ON diet_settings FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own diet settings" ON diet_settings FOR UPDATE USING (auth.uid() = user_id);

-- Daily scores: users can read own and family
CREATE POLICY "Users can read own scores" ON daily_scores FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can read family scores" ON daily_scores FOR SELECT USING (family_id IN (SELECT family_id FROM users WHERE id = auth.uid()));
CREATE POLICY "Users can insert own scores" ON daily_scores FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own scores" ON daily_scores FOR UPDATE USING (auth.uid() = user_id);

-- Saved foods: users can CRUD own
CREATE POLICY "Users can CRUD own saved foods" ON saved_foods FOR ALL USING (auth.uid() = user_id);

-- Knowledge posts: users can read family posts, CRUD own
CREATE POLICY "Users can read family knowledge" ON knowledge_posts FOR SELECT USING (family_id IN (SELECT family_id FROM users WHERE id = auth.uid()));
CREATE POLICY "Users can insert knowledge" ON knowledge_posts FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own knowledge" ON knowledge_posts FOR DELETE USING (auth.uid() = user_id);

-- AI usage logs: insert only
CREATE POLICY "Users can insert logs" ON ai_usage_logs FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Food database: public read
CREATE POLICY "Anyone can read food database" ON food_database FOR SELECT USING (true);
