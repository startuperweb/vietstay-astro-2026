-- 1. Add missing view count functionality
ALTER TABLE properties ADD COLUMN IF NOT EXISTS views_count INTEGER DEFAULT 0;

-- We must drop the function first because changing parameter names isn't allowed by OR REPLACE
DROP FUNCTION IF EXISTS increment_view_count(uuid);

CREATE OR REPLACE FUNCTION increment_view_count(property_id UUID)
RETURNS VOID AS $$
BEGIN
    UPDATE properties
    SET views_count = COALESCE(views_count, 0) + 1
    WHERE id = property_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
