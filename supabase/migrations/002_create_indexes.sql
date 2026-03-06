CREATE INDEX idx_food_entries_user_logged ON food_entries(user_id, logged_at DESC);
CREATE INDEX idx_food_entries_family_logged ON food_entries(family_id, logged_at DESC);
CREATE INDEX idx_daily_scores_family_date ON daily_scores(family_id, date ASC);
CREATE INDEX idx_knowledge_posts_family ON knowledge_posts(family_id, created_at DESC);
CREATE INDEX idx_knowledge_posts_user ON knowledge_posts(user_id, created_at DESC);
CREATE INDEX idx_diet_settings_user ON diet_settings(user_id);
CREATE INDEX idx_saved_foods_user ON saved_foods(user_id, saved_at DESC);
CREATE INDEX idx_families_invite_code ON families(invite_code);
