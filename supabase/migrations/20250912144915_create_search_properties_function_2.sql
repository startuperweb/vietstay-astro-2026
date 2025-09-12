-- Step 1: Drop the existing function to be safe
DROP FUNCTION IF EXISTS public.search_properties_new(jsonb);

-- Step 2: Recreate the function with ward filtering
CREATE OR REPLACE FUNCTION search_properties_new(filters jsonb)
RETURNS TABLE(id uuid, title text, description text, address text, city city_type, area area_type, ward text, monthly_rent_vnd integer, bedrooms integer, bathrooms integer, size_sqm integer, status property_status, available_from date, is_featured boolean, created_at timestamptz, property_images json) AS $$
BEGIN
  RETURN QUERY
  SELECT
    p.id, p.title, p.description, p.address, p.city, p.area, p.ward, p.monthly_rent_vnd, p.bedrooms, p.bathrooms, p.size_sqm, p.status, p.available_from, p.is_featured, p.created_at,
    (SELECT json_agg(pi.*) FROM property_images pi WHERE pi.property_id = p.id) AS property_images
  FROM
    properties p
  WHERE
    -- Base availability filter
    (p.status IN ('available', 'available_from'))
    AND
    -- Date availability filter
    (
      (filters->>'available_after' IS NULL) OR
      (p.available_from IS NULL OR p.available_from >= (filters->>'available_after')::date)
    )
    AND
    -- City filter
    (
      (filters->>'city' IS NULL OR filters->>'city' = 'All Cities') OR
      (p.city = (filters->>'city')::city_type)
    )
    AND
    -- Area filter
    (
      (filters->>'area' IS NULL) OR
      (filters->>'area' = 'All Areas') OR
      (p.area = (filters->>'area')::area_type)
    )
    AND
    -- Ward filter (NEW)
    (
        (filters->>'ward' IS NULL) OR
        (p.ward ILIKE '%' || (filters->>'ward') || '%')
    )
    AND
    -- Price filters
    (
      (filters->>'min_price_vnd' IS NULL) OR
      (p.monthly_rent_vnd >= (filters->>'min_price_vnd')::integer)
    )
    AND
    (
      (filters->>'max_price_vnd' IS NULL) OR
      (p.monthly_rent_vnd <= (filters->>'max_price_vnd')::integer)
    )
    AND
    -- Bedroom filter
    (
      (filters->>'bedrooms' IS NULL OR filters->>'bedrooms' = 'Any') OR
      (p.bedrooms >= (filters->>'bedrooms')::integer)
    )
    AND
    -- Amenities filters (Example for pet-friendly)
    (
      (filters->'amenities' IS NULL) OR
      (
        (NOT (filters->'amenities' @> '["is_pet_friendly"]')) OR (p.is_pet_friendly = true)
        -- Add other boolean amenities here as needed
      )
    )
    AND
    -- Keyword search
    (
      (filters->'location_keywords' IS NULL) OR
      (
        p.title ILIKE ANY (SELECT '%' || elem || '%' FROM jsonb_array_elements_text(filters->'location_keywords') AS elem) OR
        p.description ILIKE ANY (SELECT '%' || elem || '%' FROM jsonb_array_elements_text(filters->'location_keywords') AS elem) OR
        p.ward ILIKE ANY (SELECT '%' || elem || '%' FROM jsonb_array_elements_text(filters->'location_keywords') AS elem)
      )
    )
  ORDER BY
    p.is_featured DESC, p.created_at DESC;
END;
$$ LANGUAGE plpgsql;
