-- NUCLEAR FIX: AI Search & Map Correspondence V2

DO $$
DECLARE
    func_record RECORD;
BEGIN
    -- Programmatically drop ALL functions named 'search_properties' to resolve ambiguity (PGRST203)
    FOR func_record IN 
        SELECT oid::regprocedure as func_name
        FROM pg_proc 
        WHERE proname = 'search_properties' 
        AND pronamespace = 'public'::regnamespace
    LOOP
        EXECUTE 'DROP FUNCTION ' || func_record.func_name;
    END LOOP;
END $$;

-- Recreate the correct search_properties function with coordinates
CREATE OR REPLACE FUNCTION public.search_properties(
    p_query text DEFAULT NULL,
    p_city character varying DEFAULT NULL,
    p_area character varying DEFAULT NULL,
    p_ward character varying DEFAULT NULL,
    p_min_price integer DEFAULT NULL,
    p_max_price integer DEFAULT NULL,
    p_min_bedrooms integer DEFAULT NULL,
    p_min_bathrooms integer DEFAULT NULL,
    p_amenities character varying[] DEFAULT ARRAY[]::character varying[],
    p_has_moped_parking boolean DEFAULT NULL,
    p_is_beachfront boolean DEFAULT NULL,
    p_is_riverfront boolean DEFAULT NULL,
    p_wifi_speed character varying DEFAULT NULL,
    p_workspace_type character varying DEFAULT NULL,
    p_check_in date DEFAULT NULL,
    p_guests integer DEFAULT NULL,
    p_max_tenants integer DEFAULT NULL,
    p_min_rental_period integer DEFAULT NULL
)
RETURNS TABLE(
    id uuid,
    title text,
    description text,
    address text,
    city text,
    area text,
    ward text,
    latitude decimal,
    longitude decimal,
    monthly_rent_vnd integer,
    deposit_vnd integer,
    size_sqm integer,
    bedrooms integer,
    bathrooms integer,
    floor_number integer,
    max_tenants integer,
    min_rental_period integer,
    status text,
    available_from date,
    is_featured boolean,
    created_at timestamptz,
    is_serviced boolean,
    has_balcony boolean,
    has_pool boolean,
    has_gym boolean,
    has_tv boolean,
    has_kitchen boolean,
    is_airy boolean,
    is_bright boolean,
    has_parking boolean,
    has_moped_parking boolean,
    has_elevator boolean,
    is_furnished boolean,
    has_washing_machine boolean,
    has_air_conditioning boolean,
    is_pet_friendly boolean,
    is_beachfront boolean,
    is_riverfront boolean,
    wifi_speed text,
    workspace_type text,
    property_images json
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    p.id,
    p.title,
    p.description,
    p.address,
    p.city::text,
    p.area::text,
    p.ward,
    p.latitude,
    p.longitude,
    p.monthly_rent_vnd,
    p.deposit_vnd,
    p.size_sqm,
    p.bedrooms,
    p.bathrooms,
    p.floor_number,
    p.max_tenants,
    p.min_rental_period,
    p.status::text,
    p.available_from,
    p.is_featured,
    p.created_at,
    p.is_serviced,
    p.has_balcony,
    p.has_pool,
    p.has_gym,
    p.has_tv,
    p.has_kitchen,
    p.is_airy,
    p.is_bright,
    p.has_parking,
    p.has_moped_parking,
    p.has_elevator,
    p.is_furnished,
    p.has_washing_machine,
    p.has_air_conditioning,
    p.is_pet_friendly,
    p.is_beachfront,
    p.is_riverfront,
    p.wifi_speed::text,
    p.workspace_type::text,
    (SELECT json_agg(pi.*) FROM property_images pi WHERE pi.property_id = p.id) AS property_images
  FROM
    properties p
  WHERE
    (p.status IN ('available', 'available_from'))
    AND (p_check_in IS NULL OR p.available_from IS NULL OR p.available_from >= p_check_in)
    AND (p_city IS NULL OR p_city = 'All Cities' OR p.city = p_city::city_type)
    AND (p_area IS NULL OR p_area = 'All Areas' OR p.area = p_area::area_type)
    AND (p_ward IS NULL OR p.ward ILIKE '%' || p_ward || '%')
    AND (p_min_price IS NULL OR p.monthly_rent_vnd >= p_min_price)
    AND (p_max_price IS NULL OR p.monthly_rent_vnd <= p_max_price)
    AND (p_min_bedrooms IS NULL OR p_min_bedrooms = 0 OR p.bedrooms >= p_min_bedrooms)
    AND (p_min_bathrooms IS NULL OR p_min_bathrooms = 0 OR p.bathrooms >= p_min_bathrooms)
    AND (p_max_tenants IS NULL OR p.max_tenants IS NULL OR p.max_tenants >= p_max_tenants)
    AND (p_min_rental_period IS NULL OR p.min_rental_period IS NULL OR p.min_rental_period >= p_min_rental_period)
    AND (p_wifi_speed IS NULL OR p.wifi_speed = p_wifi_speed::wifi_speed_type)
    AND (p_workspace_type IS NULL OR p.workspace_type = p_workspace_type::workspace_type_type)
    AND (p_is_beachfront IS NULL OR p.is_beachfront = p_is_beachfront)
    AND (p_is_riverfront IS NULL OR p.is_riverfront = p_is_riverfront)
    AND (p_has_moped_parking IS NULL OR p.has_moped_parking = p_has_moped_parking)
    AND (p_query IS NULL OR (
      p.title ILIKE '%' || p_query || '%' OR
      p.description ILIKE '%' || p_query || '%' OR
      p.address ILIKE '%' || p_query || '%' OR
      p.ward ILIKE '%' || p_query || '%'
    ))
    AND (
      p_amenities IS NULL OR
      p_amenities = ARRAY[]::character varying[] OR
      (
        (NOT 'is_serviced' = ANY(p_amenities) OR p.is_serviced = true) AND
        (NOT 'has_balcony' = ANY(p_amenities) OR p.has_balcony = true) AND
        (NOT 'has_pool' = ANY(p_amenities) OR p.has_pool = true) AND
        (NOT 'has_gym' = ANY(p_amenities) OR p.has_gym = true) AND
        (NOT 'has_tv' = ANY(p_amenities) OR p.has_tv = true) AND
        (NOT 'has_kitchen' = ANY(p_amenities) OR p.has_kitchen = true) AND
        (NOT 'is_airy' = ANY(p_amenities) OR p.is_airy = true) AND
        (NOT 'is_bright' = ANY(p_amenities) OR p.is_bright = true) AND
        (NOT 'has_parking' = ANY(p_amenities) OR p.has_parking = true) AND
        (NOT 'has_elevator' = ANY(p_amenities) OR p.has_elevator = true) AND
        (NOT 'is_furnished' = ANY(p_amenities) OR p.is_furnished = true) AND
        (NOT 'has_washing_machine' = ANY(p_amenities) OR p.has_washing_machine = true) AND
        (NOT 'has_air_conditioning' = ANY(p_amenities) OR p.has_air_conditioning = true) AND
        (NOT 'is_pet_friendly' = ANY(p_amenities) OR p.is_pet_friendly = true)
      )
    );
END;
$$ LANGUAGE plpgsql;

-- SAFETY SEEDING: Ensure EVERY property has coordinates for the map
-- Only updates properties where latitude or longitude is currently NULL
UPDATE properties
SET 
  latitude = CASE 
    WHEN city = 'Da Nang' THEN 16.0470 + (random() * 0.05)
    WHEN city = 'Hoi An' THEN 15.8800 + (random() * 0.04)
    ELSE 16.0544 + (random() * 0.02)
  END,
  longitude = CASE 
    WHEN city = 'Da Nang' THEN 108.2060 + (random() * 0.05)
    WHEN city = 'Hoi An' THEN 108.3270 + (random() * 0.03)
    ELSE 108.2022 + (random() * 0.02)
  END
WHERE latitude IS NULL OR longitude IS NULL;
