-- This migration enhances the search_properties function to support negative amenity filters.
-- It adds a new p_negative_amenities parameter to exclude properties with specific features.

-- Step 1: Drop the existing function to be safe
DROP FUNCTION IF EXISTS public.search_properties(
    text, character varying, character varying, character varying, integer, integer,
    integer, integer, character varying[], boolean, boolean, boolean,
    character varying, character varying, date, integer, integer, integer
);

-- Step 2: Recreate the function with the new p_negative_amenities parameter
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
    p_negative_amenities character varying[] DEFAULT ARRAY[]::character varying[],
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
    p.id, p.title, p.description, p.address, p.city::text, p.area::text, p.ward, p.monthly_rent_vnd,
    p.deposit_vnd, p.size_sqm, p.bedrooms, p.bathrooms, p.floor_number, p.max_tenants, p.min_rental_period,
    p.status::text, p.available_from, p.is_featured, p.created_at, p.is_serviced, p.has_balcony, p.has_pool,
    p.has_gym, p.has_tv, p.has_kitchen, p.is_airy, p.is_bright, p.has_parking, p.has_moped_parking,
    p.has_elevator, p.is_furnished, p.has_washing_machine, p.has_air_conditioning, p.is_pet_friendly,
    p.is_beachfront, p.is_riverfront, p.wifi_speed::text, p.workspace_type::text,
    (SELECT json_agg(pi.*) FROM property_images pi WHERE pi.property_id = p.id) AS property_images
  FROM
    properties p
  WHERE
    (p.status IN ('available', 'available_from'))
    AND (p_check_in IS NULL OR p.available_from IS NULL OR p.available_from >= p_check_in)
    AND (p_city IS NULL OR p_city = 'All Cities' OR p.city::text = p_city)
    AND (p_area IS NULL OR p_area = 'All Areas' OR p.area::text = p_area)
    AND (p_ward IS NULL OR p.ward ILIKE '%' || p_ward || '%')
    AND (p_min_price IS NULL OR p.monthly_rent_vnd >= p_min_price)
    AND (p_max_price IS NULL OR p.monthly_rent_vnd <= p_max_price)
    AND (p_min_bedrooms IS NULL OR p_min_bedrooms = 0 OR p.bedrooms >= p_min_bedrooms)
    AND (p_min_bathrooms IS NULL OR p_min_bathrooms = 0 OR p.bathrooms >= p_min_bathrooms)
    AND (p_max_tenants IS NULL OR p.max_tenants IS NULL OR p.max_tenants >= p_max_tenants)
    AND (p_min_rental_period IS NULL OR p.min_rental_period IS NULL OR p.min_rental_period <= p_min_rental_period)
    AND (p_wifi_speed IS NULL OR p.wifi_speed::text = p_wifi_speed)
    AND (p_workspace_type IS NULL OR p.workspace_type::text = p_workspace_type)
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
        ('is_serviced' = ANY(p_amenities) AND p.is_serviced = true) AND
        ('has_balcony' = ANY(p_amenities) AND p.has_balcony = true) AND
        ('has_pool' = ANY(p_amenities) AND p.has_pool = true) AND
        ('has_gym' = ANY(p_amenities) AND p.has_gym = true) AND
        ('has_tv' = ANY(p_amenities) AND p.has_tv = true) AND
        ('has_kitchen' = ANY(p_amenities) AND p.has_kitchen = true) AND
        ('is_airy' = ANY(p_amenities) AND p.is_airy = true) AND
        ('is_bright' = ANY(p_amenities) AND p.is_bright = true) AND
        ('has_parking' = ANY(p_amenities) AND p.has_parking = true) AND
        ('has_elevator' = ANY(p_amenities) AND p.has_elevator = true) AND
        ('is_furnished' = ANY(p_amenities) AND p.is_furnished = true) AND
        ('has_washing_machine' = ANY(p_amenities) AND p.has_washing_machine = true) AND
        ('has_air_conditioning' = ANY(p_amenities) AND p.has_air_conditioning = true) AND
        ('is_pet_friendly' = ANY(p_amenities) AND p.is_pet_friendly = true)
      )
    )
    AND (
      p_negative_amenities IS NULL OR
      p_negative_amenities = ARRAY[]::character varying[] OR
      NOT (
        ('is_serviced' = ANY(p_negative_amenities) AND p.is_serviced = true) OR
        ('has_balcony' = ANY(p_negative_amenities) AND p.has_balcony = true) OR
        ('has_pool' = ANY(p_negative_amenities) AND p.has_pool = true) OR
        ('has_gym' = ANY(p_negative_amenities) AND p.has_gym = true) OR
        ('has_tv' = ANY(p_negative_amenities) AND p.has_tv = true) OR
        ('has_kitchen' = ANY(p_negative_amenities) AND p.has_kitchen = true) OR
        ('is_airy' = ANY(p_negative_amenities) AND p.is_airy = true) OR
        ('is_bright' = ANY(p_negative_amenities) AND p.is_bright = true) OR
        ('has_parking' = ANY(p_negative_amenities) AND p.has_parking = true) OR
        ('has_elevator' = ANY(p_negative_amenities) AND p.has_elevator = true) OR
        ('is_furnished' = ANY(p_negative_amenities) AND p.is_furnished = true) OR
        ('has_washing_machine' = ANY(p_negative_amenities) AND p.has_washing_machine = true) OR
        ('has_air_conditioning' = ANY(p_negative_amenities) AND p.has_air_conditioning = true) OR
        ('is_pet_friendly' = ANY(p_negative_amenities) AND p.is_pet_friendly = true)
      )
    );
END;
$$ LANGUAGE plpgsql;
