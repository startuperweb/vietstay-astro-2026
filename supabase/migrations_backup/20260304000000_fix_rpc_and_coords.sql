-- Add missing increment_view_count function
CREATE OR REPLACE FUNCTION increment_view_count(property_id UUID)
RETURNS VOID AS $$
BEGIN
    UPDATE properties
    SET views_count = COALESCE(views_count, 0) + 1
    WHERE id = property_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Fix Charming Hoi An Townhouse coordinates (Move it out of the water)
-- Based on real location of 45 Tran Phu, Hoi An
UPDATE properties
SET latitude = 15.877421,
    longitude = 108.328302
WHERE title = 'Charming Hoi An Townhouse with Tropical Garden';
