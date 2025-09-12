-- Step 1: Drop the existing function that depends on area_type
DROP FUNCTION IF EXISTS public.search_properties_new(jsonb);

-- Step 2: Drop the existing area_type enum
DROP TYPE IF EXISTS public.area_type;

-- Step 3: Create the new, correct area_type enum with all specified wards
CREATE TYPE public.area_type AS ENUM (
    -- Da Nang Wards
    'An Hai (An Hai Bac)', 'An Hai (An Hai Nam)', 'An Hai (Phuoc My)', 'An Khe (An Khe)', 'An Khe (Hoa An)', 'An Khe (Hoa Phat)',
    'Cam Le (Hoa Tho Tay)', 'Cam Le (Hoa Tho Dong)', 'Cam Le (Khue Trung)', 'Hai Chau (Hai Chau)', 'Hai Chau (Phuoc Ninh)',
    'Hai Chau (Thach Thang)', 'Hai Chau (Thanh Binh)', 'Hai Chau (Thuan Phuoc)', 'Hai Van (Hoa Bac)', 'Hai Van (Hoa Hiep Bac)',
    'Hai Van (Hoa Hiep Nam)', 'Hoa Cuong (Binh Thuan)', 'Hoa Cuong (Hoa Cuong Bac)', 'Hoa Cuong (Hoa Cuong Nam)',
    'Hoa Cuong (Hoa Thuan Tay)', 'Hoa Xuan (Hoa Xuan)', 'Hoa Xuan (Hoa Chau)', 'Hoa Xuan (Hoa Phuoc)', 'Lien Chieu (Hoa Khanh Bac)',
    'Lien Chieu (Hoa Lien)', 'Ngu Hanh Son (Hoa Hai)', 'Ngu Hanh Son (Hoa Quy)', 'Ngu Hanh Son (Khue My)', 'Ngu Hanh Son (My An)',
    'Son Tra (Man Thai)', 'Son Tra (Nai Hien Dong)', 'Son Tra (Tho Quang)', 'Thanh Khe (Chinh Gian)', 'Thanh Khe (Thac Gian)',
    'Thanh Khe (Thanh Khe Dong)', 'Thanh Khe (Thanh Khe Tay)', 'Thanh Khe (Xuan Ha)',

    -- Hoi An Wards
    'Hoi An Dong (Cam Chau)', 'Hoi An Dong (Cua Dai)', 'Hoi An Dong (Cam Thanh)', 'Hoi An Tay (Thanh Ha)',
    'Hoi An Tay (Tan An)', 'Hoi An Tay (Cam An)', 'Hoi An Tay (Cam Ha)', 'Hoi An (Minh An)', 'Hoi An (Cam Pho)',
    'Hoi An (Son Phong)', 'Hoi An (Cam Nam)', 'Hoi An (Cam Kim)', 'Tan Hiep (Cu Lao Cham island)'
);

-- Step 4: Re-add the area column to the properties table with the new type
ALTER TABLE public.properties DROP COLUMN IF EXISTS area;
ALTER TABLE public.properties ADD COLUMN area public.area_type;

-- Step 5: Recreate the search_properties_new function with the updated logic
CREATE OR REPLACE FUNCTION search_properties_new(filters jsonb)
RETURNS TABLE(id uuid, title text, description text, address text, city city_type, area area_type, monthly_rent_vnd integer, bedrooms integer, bathrooms integer, size_sqm integer, status property_status, available_from date, is_featured boolean, created_at timestamptz, property_images json) AS $$
BEGIN
  RETURN QUERY
  SELECT
    p.id, p.title, p.description, p.address, p.city, p.area, p.monthly_rent_vnd, p.bedrooms, p.bathrooms, p.size_sqm, p.status, p.available_from, p.is_featured, p.created_at,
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
      (filters->>'city' IS NULL) OR
      (p.city = (filters->>'city')::city_type)
    )
    AND
    -- Area filter
    (
      (filters->>'area' IS NULL) OR
      (p.area = (filters->>'area')::area_type)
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
      (filters->>'bedrooms' IS NULL) OR
      (p.bedrooms >= (filters->>'bedrooms')::integer)
    )
    AND
    -- Amenities filters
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
        p.description ILIKE ANY (SELECT '%' || elem || '%' FROM jsonb_array_elements_text(filters->'location_keywords') AS elem)
      )
    )
  ORDER BY
    p.is_featured DESC, p.created_at DESC;
END;
$$ LANGUAGE plpgsql;
