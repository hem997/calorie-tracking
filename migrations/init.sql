-- NutriAI Database Initialization
-- PostgreSQL 16+ compatible (designed for PostgreSQL 18.3 features)

-- Enable extensions
CREATE EXTENSION IF NOT EXISTS "pg_trgm";    -- Fuzzy text search for food names
CREATE EXTENSION IF NOT EXISTS "btree_gin";  -- GIN indexes for faster searches

-- ── Food Categories ────────────────────────────────────────────────────────
INSERT INTO food_categories (name, description, icon, color) VALUES
  ('Fruits', 'Fresh and dried fruits', '🍎', '#22c55e'),
  ('Vegetables', 'Fresh and cooked vegetables', '🥦', '#16a34a'),
  ('Grains & Cereals', 'Rice, pasta, bread, oats', '🌾', '#eab308'),
  ('Proteins', 'Meat, fish, eggs, legumes', '🥩', '#ef4444'),
  ('Dairy', 'Milk, cheese, yogurt', '🧀', '#3b82f6'),
  ('Nuts & Seeds', 'Almonds, walnuts, chia, flax', '🥜', '#a855f7'),
  ('Beverages', 'Water, juice, tea, coffee', '☕', '#06b6d4'),
  ('Snacks', 'Bars, crackers, chips', '🍿', '#f97316'),
  ('Condiments', 'Sauces, oils, dressings', '🫙', '#8b5cf6'),
  ('Prepared Meals', 'Restaurant and packaged meals', '🍱', '#ec4899')
ON CONFLICT (name) DO NOTHING;

-- ── Seed Food Database ────────────────────────────────────────────────────
-- Each food has complete macro profile per 100g

INSERT INTO foods (name, brand, category_id, calories_per_100g, protein_per_100g, carbs_per_100g, fat_per_100g, fiber_per_100g, sugar_per_100g, sodium_per_100g, serving_size_g, serving_description, is_verified, satiety_score)
SELECT name, brand, (SELECT id FROM food_categories WHERE food_categories.name = cat), cal, prot, carb, fat, fiber, sugar, sodium, serving, serving_desc, true, satiety
FROM (VALUES
  -- Fruits
  ('Banana', NULL, 'Fruits', 89, 1.1, 23.0, 0.3, 2.6, 12.2, 1.0, 118, '1 medium banana', 6.5),
  ('Apple', NULL, 'Fruits', 52, 0.3, 14.0, 0.2, 2.4, 10.4, 1.0, 182, '1 medium apple', 6.8),
  ('Blueberries', NULL, 'Fruits', 57, 0.7, 14.5, 0.3, 2.4, 10.0, 1.0, 150, '1 cup', 5.5),
  ('Avocado', NULL, 'Fruits', 160, 2.0, 9.0, 15.0, 7.0, 0.7, 7.0, 150, '1 medium avocado', 8.2),
  ('Strawberries', NULL, 'Fruits', 32, 0.7, 7.7, 0.3, 2.0, 4.9, 1.0, 150, '1 cup', 5.8),
  ('Orange', NULL, 'Fruits', 47, 0.9, 11.8, 0.1, 2.4, 9.4, 0.0, 131, '1 medium orange', 6.0),
  ('Mango', NULL, 'Fruits', 60, 0.8, 15.0, 0.4, 1.6, 13.7, 1.0, 165, '1 cup diced', 5.0),

  -- Vegetables
  ('Broccoli', NULL, 'Vegetables', 34, 2.8, 6.6, 0.4, 2.6, 1.7, 33.0, 91, '1 cup chopped', 7.5),
  ('Spinach', NULL, 'Vegetables', 23, 2.9, 3.6, 0.4, 2.2, 0.4, 79.0, 30, '1 cup raw', 5.0),
  ('Sweet Potato', NULL, 'Vegetables', 86, 1.6, 20.1, 0.1, 3.0, 4.2, 55.0, 130, '1 medium', 7.8),
  ('Kale', NULL, 'Vegetables', 49, 4.3, 8.8, 0.9, 3.6, 2.3, 38.0, 67, '1 cup', 7.2),
  ('Carrots', NULL, 'Vegetables', 41, 0.9, 9.6, 0.2, 2.8, 4.7, 69.0, 128, '1 medium', 6.5),
  ('Cherry Tomatoes', NULL, 'Vegetables', 18, 0.9, 3.9, 0.2, 1.2, 2.6, 5.0, 150, '1 cup', 5.2),

  -- Grains
  ('Oats (raw)', NULL, 'Grains & Cereals', 389, 16.9, 66.3, 6.9, 10.6, 0.0, 2.0, 80, '1 cup dry', 8.5),
  ('Brown Rice (cooked)', NULL, 'Grains & Cereals', 216, 4.5, 44.8, 1.8, 3.5, 0.0, 10.0, 195, '1 cup cooked', 7.0),
  ('Quinoa (cooked)', NULL, 'Grains & Cereals', 120, 4.4, 21.3, 1.9, 2.8, 0.0, 7.0, 185, '1 cup cooked', 7.8),
  ('Whole Wheat Bread', NULL, 'Grains & Cereals', 247, 13.0, 41.0, 4.2, 6.0, 5.0, 450.0, 28, '1 slice', 6.5),
  ('White Rice (cooked)', NULL, 'Grains & Cereals', 130, 2.7, 28.2, 0.3, 0.4, 0.0, 1.0, 195, '1 cup cooked', 6.0),
  ('Pasta (cooked)', NULL, 'Grains & Cereals', 131, 5.0, 25.0, 1.1, 1.8, 0.6, 1.0, 140, '1 cup cooked', 6.2),

  -- Proteins
  ('Chicken Breast (cooked)', NULL, 'Proteins', 165, 31.0, 0.0, 3.6, 0.0, 0.0, 74.0, 85, '3 oz', 8.5),
  ('Salmon (cooked)', NULL, 'Proteins', 206, 20.4, 0.0, 13.4, 0.0, 0.0, 59.0, 85, '3 oz fillet', 8.0),
  ('Eggs (whole)', NULL, 'Proteins', 155, 13.0, 1.1, 11.0, 0.0, 1.1, 124.0, 50, '1 large egg', 7.5),
  ('Tuna (canned in water)', NULL, 'Proteins', 116, 25.5, 0.0, 1.0, 0.0, 0.0, 333.0, 85, '3 oz', 8.2),
  ('Turkey Breast', NULL, 'Proteins', 135, 30.1, 0.0, 1.0, 0.0, 0.0, 70.0, 85, '3 oz', 8.3),
  ('Ground Beef (lean)', NULL, 'Proteins', 215, 26.0, 0.0, 12.0, 0.0, 0.0, 75.0, 85, '3 oz cooked', 7.5),
  ('Tofu (firm)', NULL, 'Proteins', 76, 8.1, 1.9, 4.8, 0.3, 0.5, 7.0, 85, '3 oz', 7.0),
  ('Black Beans (cooked)', NULL, 'Proteins', 132, 8.9, 23.7, 0.5, 8.7, 0.3, 1.0, 172, '1 cup', 8.0),
  ('Greek Yogurt (plain)', NULL, 'Dairy', 59, 10.0, 3.6, 0.4, 0.0, 3.6, 36.0, 170, '6 oz container', 8.5),
  ('Cottage Cheese', NULL, 'Dairy', 98, 11.1, 3.4, 4.5, 0.0, 2.7, 364.0, 113, '½ cup', 8.0),
  ('Whole Milk', NULL, 'Dairy', 61, 3.2, 4.8, 3.3, 0.0, 5.1, 44.0, 240, '1 cup', 6.0),
  ('Cheddar Cheese', NULL, 'Dairy', 402, 25.0, 1.3, 33.0, 0.0, 0.5, 621.0, 28, '1 oz', 5.5),

  -- Nuts & Seeds
  ('Almonds', NULL, 'Nuts & Seeds', 579, 21.2, 21.6, 49.9, 12.5, 4.4, 1.0, 28, '1 oz (23 almonds)', 7.5),
  ('Chia Seeds', NULL, 'Nuts & Seeds', 486, 16.5, 42.1, 30.7, 34.4, 0.0, 16.0, 28, '2 tablespoons', 8.5),
  ('Peanut Butter (natural)', NULL, 'Nuts & Seeds', 588, 25.1, 20.0, 50.4, 6.0, 9.0, 152.0, 32, '2 tablespoons', 6.5),
  ('Walnuts', NULL, 'Nuts & Seeds', 654, 15.2, 13.7, 65.2, 6.7, 2.6, 2.0, 28, '1 oz (14 halves)', 6.8),
  ('Flax Seeds', NULL, 'Nuts & Seeds', 534, 18.3, 28.9, 42.2, 27.3, 1.5, 30.0, 10, '1 tablespoon', 7.0),

  -- Beverages
  ('Whole Milk (1 cup)', NULL, 'Beverages', 61, 3.2, 4.8, 3.3, 0.0, 5.1, 44.0, 240, '1 cup', 5.8),
  ('Orange Juice (fresh)', NULL, 'Beverages', 45, 0.7, 10.4, 0.2, 0.2, 8.4, 1.0, 240, '1 cup', 3.5),
  ('Coffee (black)', NULL, 'Beverages', 2, 0.3, 0.0, 0.0, 0.0, 0.0, 5.0, 240, '1 cup', 3.0),
  ('Green Tea', NULL, 'Beverages', 2, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 240, '1 cup', 3.0),
  ('Protein Shake (whey)', NULL, 'Beverages', 120, 25.0, 5.0, 2.0, 0.0, 4.0, 150.0, 240, '1 scoop mixed', 7.5),

  -- Snacks
  ('Dark Chocolate (70%)', NULL, 'Snacks', 598, 7.8, 45.9, 42.6, 10.9, 23.9, 20.0, 28, '1 oz', 5.0),
  ('Rice Cakes (plain)', NULL, 'Snacks', 387, 7.3, 81.5, 2.8, 2.2, 0.0, 3.0, 18, '2 cakes', 4.5),
  ('Protein Bar (generic)', NULL, 'Snacks', 350, 20.0, 40.0, 12.0, 3.0, 20.0, 250.0, 60, '1 bar', 7.0)
) AS t(name, brand, cat, cal, prot, carb, fat, fiber, sugar, sodium, serving, serving_desc, satiety)
ON CONFLICT DO NOTHING;

-- ── Indexes for AI training queries ──────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_meals_user_date ON meals (user_id, logged_at DESC);
CREATE INDEX IF NOT EXISTS idx_mood_user_date ON mood_entries (user_id, recorded_at DESC);
CREATE INDEX IF NOT EXISTS idx_chat_session ON chat_history (user_id, session_id, created_at);
CREATE INDEX IF NOT EXISTS idx_ai_records_type ON ai_training_records (user_id, record_type, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_food_name_trgm ON foods USING GIN (name gin_trgm_ops);

-- Comment on schema purpose
COMMENT ON TABLE ai_training_records IS 'Stores AI recommendation history for model fine-tuning and performance analysis';
COMMENT ON TABLE chat_history IS 'Complete conversation history enabling session continuity and AI training data extraction';
COMMENT ON TABLE mood_entries IS 'User mood data correlated with meal data for mood-nutrition ML analysis';
