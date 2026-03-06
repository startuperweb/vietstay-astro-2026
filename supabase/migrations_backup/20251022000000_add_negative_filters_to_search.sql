-- Run this full script in the SQL Editor after running the DROP command above.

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
    p_wifi_speed character varying DEFAULT NULL,
    p_workspace_type character varying DEFAULT NULL,
    p_check_in date DEFAULT NULL,
    p_max_tenants integer DEFAULT NULL,
    p_min_rental_period integer DEFAULT NULL
)
RETURNS TABLE(
    id uuid, title text, description text, address text, city text, area text, ward text,
    monthly_rent_vnd integer, deposit_vnd integer, size_sqm integer, bedrooms integer,
    bathrooms integer, floor_number integer, max_tenants integer, min_rental_period integer,
    status text, available_from date, is_featured boolean, created_at timestamptz,
    is_serviced boolean, has_balcony boolean, has_pool boolean, has_gym boolean, has_tv boolean,
    has_kitchen boolean, is_airy boolean, is_bright boolean, has_parking boolean,
    has_moped_parking boolean, has_elevator boolean, is_furnished boolean, has_washing_machine boolean,
    has_air_conditioning boolean, is_pet_friendly boolean, is_beachfront boolean, is_riverfront boolean,
    wifi_speed text, workspace_type text, property_images json
)
LANGUAGE plpgsql
AS $$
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
    p.status IN ('available', 'available_from')
    AND (p_check_in IS NULL OR p.available_from IS NULL OR p.available_from >= p_check_in)
    AND (p_city IS NULL OR p_city = 'All Cities' OR p.city::text = p_city)
    AND (p_area IS NULL OR p_area = 'All Areas' OR p.area::text = p_area)
    AND (p_ward IS NULL OR p_ward = 'All Wards' OR p.ward ILIKE '%' || p_ward || '%')
    AND (p_min_price IS NULL OR p.monthly_rent_vnd >= p_min_price)
    AND (p_max_price IS NULL OR p.monthly_rent_vnd <= p_max_price)
    AND (p_min_bedrooms IS NULL OR p_min_bedrooms = 0 OR p.bedrooms >= p_min_bedrooms)
    AND (p_min_bathrooms IS NULL OR p_min_bathrooms = 0 OR p.bathrooms >= p_min_bathrooms)
    AND (p_max_tenants IS NULL OR p.max_tenants IS NULL OR p.max_tenants >= p_max_tenants)
    AND (p_min_rental_period IS NULL OR p.min_rental_period IS NULL OR p.min_rental_period <= p_min_rental_period)
    AND (p_wifi_speed IS NULL OR p.wifi_speed::text = p_wifi_speed)
    AND (p_workspace_type IS NULL OR p.workspace_type::text = p_workspace_type)
    AND (p_query IS NULL OR p_query = '' OR (
      p.title ILIKE '%' || p_query || '%' OR
      p.description ILIKE '%' || p_query || '%' OR
      p.address ILIKE '%' || p_query || '%' OR
      p.ward ILIKE '%' || p_query || '%'
    ))
    AND (
      p_amenities IS NULL OR p_amenities = ARRAY[]::character varying[] OR
      (SELECT bool_and(
        CASE
          WHEN amenity = 'is_serviced' THEN p.is_serviced WHEN amenity = 'has_balcony' THEN p.has_balcony
          WHEN amenity = 'has_pool' THEN p.has_pool WHEN amenity = 'has_gym' THEN p.has_gym
          WHEN amenity = 'has_tv' THEN p.has_tv WHEN amenity = 'has_kitchen' THEN p.has_kitchen
          WHEN amenity = 'is_airy' THEN p.is_airy WHEN amenity = 'is_bright' THEN p.is_bright
          WHEN amenity = 'has_parking' THEN p.has_parking WHEN amenity = 'has_moped_parking' THEN p.has_moped_parking
          WHEN amenity = 'has_elevator' THEN p.has_elevator WHEN amenity = 'is_furnished' THEN p.is_furnished
          WHEN amenity = 'has_washing_machine' THEN p.has_washing_machine WHEN amenity = 'has_air_conditioning' THEN p.has_air_conditioning
          WHEN amenity = 'is_pet_friendly' THEN p.is_pet_friendly WHEN amenity = 'is_beachfront' THEN p.is_beachfront
          WHEN amenity = 'is_riverfront' THEN p.is_riverfront ELSE true
        END
      ) FROM unnest(p_amenities) AS amenity)
    )
    AND (
      p_negative_amenities IS NULL OR p_negative_amenities = ARRAY[]::character varying[] OR
      (SELECT bool_and(
        CASE
          WHEN amenity = 'is_serviced' THEN NOT p.is_serviced WHEN amenity = 'has_balcony' THEN NOT p.has_balcony
          WHEN amenity = 'has_pool' THEN NOT p.has_pool WHEN amenity = 'has_gym' THEN NOT p.has_gym
          WHEN amenity = 'has_tv' THEN NOT p.has_tv WHEN amenity = 'has_kitchen' THEN NOT p.has_kitchen
          WHEN amenity = 'is_airy' THEN NOT p.is_airy WHEN amenity = 'is_bright' THEN NOT p.is_bright
          WHEN amenity = 'has_parking' THEN NOT p.has_parking WHEN amenity = 'has_moped_parking' THEN NOT p.has_moped_parking
          WHEN amenity = 'has_elevator' THEN NOT p.has_elevator WHEN amenity = 'is_furnished' THEN NOT p.is_furnished
          WHEN amenity = 'has_washing_machine' THEN NOT p.has_washing_machine WHEN amenity = 'has_air_conditioning' THEN NOT p.has_air_conditioning
          WHEN amenity = 'is_pet_friendly' THEN NOT p.is_pet_friendly WHEN amenity = 'is_beachfront' THEN NOT p.is_beachfront
          WHEN amenity = 'is_riverfront' THEN NOT p.is_riverfront ELSE true
        END
      ) FROM unnest(p_negative_amenities) AS amenity)
    );
END;
$$;