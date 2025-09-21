-- This migration updates the search_properties_new function to include all available filters
-- based on the PropertyForm.tsx component's fields.

-- Step 1: Drop the existing function to be safe
DROP FUNCTION IF EXISTS public.search_properties_new(jsonb);

-- Step 2: Recreate the function with all comprehensive filters
CREATE OR REPLACE FUNCTION public.search_properties_new(filters jsonb)
RETURNS TABLE(
    id uuid,
    title text,
    description text,
    address text,
    city city_type,
    area area_type,
    ward text,
    monthly_rent_vnd integer,
    deposit_vnd integer,
    size_sqm integer,
    bedrooms integer,
    bathrooms integer,
    floor_number integer,
    max_tenants integer,
    min_rental_period integer,
    status property_status,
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
    wifi_speed wifi_speed_type,
    workspace_type workspace_type_type,
    notes_private text,
    property_images json
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    p.id,
    p.title,
    p.description,
    p.address,
    p.city,
    p.area,
    p.ward,
    p.monthly_rent_vnd,
    p.deposit_vnd,
    p.size_sqm,
    p.bedrooms,
    p.bathrooms,
    p.floor_number,
    p.max_tenants,
    p.min_rental_period,
    p.status,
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
    p.wifi_speed,
    p.workspace_type,
    p.notes_private,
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
    -- Ward filter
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
    -- Bathroom filter
    (
        (filters->>'bathrooms' IS NULL OR filters->>'bathrooms' = 'Any') OR
        (p.bathrooms >= (filters->>'bathrooms')::integer)
    )
    AND
    -- Max Tenants filter
    (
        (filters->>'max_tenants' IS NULL) OR
        (p.max_tenants IS NULL) OR -- Include properties without a max_tenants specified
        (p.max_tenants >= (filters->>'max_tenants')::integer)
    )
    AND
    -- Min Rental Period filter
    (
        (filters->>'min_rental_period' IS NULL) OR
        (p.min_rental_period IS NULL) OR -- Include properties without a min_rental_period specified
        (p.min_rental_period >= (filters->>'min_rental_period')::integer)
    )
    AND
    -- Wifi Speed filter
    (
        (filters->>'wifi_speed' IS NULL) OR
        (p.wifi_speed = (filters->>'wifi_speed')::wifi_speed_type)
    )
    AND
    -- Workspace Type filter
    (
        (filters->>'workspace_type' IS NULL) OR
        (p.workspace_type = (filters->>'workspace_type')::workspace_type_type)
    )
    AND
    -- Boolean Amenities filters
    (
        (filters->>'is_serviced' IS NULL OR (filters->>'is_serviced')::boolean = false) OR (p.is_serviced = true)
    )
    AND
    (
        (filters->>'has_balcony' IS NULL OR (filters->>'has_balcony')::boolean = false) OR (p.has_balcony = true)
    )
    AND
    (
        (filters->>'has_pool' IS NULL OR (filters->>'has_pool')::boolean = false) OR (p.has_pool = true)
    )
    AND
    (
        (filters->>'has_gym' IS NULL OR (filters->>'has_gym')::boolean = false) OR (p.has_gym = true)
    )
    AND
    (
        (filters->>'has_tv' IS NULL OR (filters->>'has_tv')::boolean = false) OR (p.has_tv = true)
    )
    AND
    (
        (filters->>'has_kitchen' IS NULL OR (filters->>'has_kitchen')::boolean = false) OR (p.has_kitchen = true)
    )
    AND
    (
        (filters->>'is_airy' IS NULL OR (filters->>'is_airy')::boolean = false) OR (p.is_airy = true)
    )
    AND
    (
        (filters->>'is_bright' IS NULL OR (filters->>'is_bright')::boolean = false) OR (p.is_bright = true)
    )
    AND
    (
        (filters->>'has_parking' IS NULL OR (filters->>'has_parking')::boolean = false) OR (p.has_parking = true)
    )
    AND
    (
        (filters->>'has_moped_parking' IS NULL OR (filters->>'has_moped_parking')::boolean = false) OR (p.has_moped_parking = true)
    )
    AND
    (
        (filters->>'has_elevator' IS NULL OR (filters->>'has_elevator')::boolean = false) OR (p.has_elevator = true)
    )
    AND
    (
        (filters->>'is_furnished' IS NULL OR (filters->>'is_furnished')::boolean = false) OR (p.is_furnished = true)
    )
    AND
    (
        (filters->>'has_washing_machine' IS NULL OR (filters->>'has_washing_machine')::boolean = false) OR (p.has_washing_machine = true)
    )
    AND
    (
        (filters->>'has_air_conditioning' IS NULL OR (filters->>'has_air_conditioning')::boolean = false) OR (p.has_air_conditioning = true)
    )
    AND
    (
        (filters->>'is_pet_friendly' IS NULL OR (filters->>'is_pet_friendly')::boolean = false) OR (p.is_pet_friendly = true)
    )
    AND
    (
        (filters->>'is_beachfront' IS NULL OR (filters->>'is_beachfront')::boolean = false) OR (p.is_beachfront = true)
    )
    AND
    (
        (filters->>'is_riverfront' IS NULL OR (filters->>'is_riverfront')::boolean = false) OR (p.is_riverfront = true)
    )
    AND
    (
        (filters->>'is_featured' IS NULL OR (filters->>'is_featured')::boolean = false) OR (p.is_featured = true)
    )
    AND
    -- Keyword search - combine title, description, and ward
    (
      (filters->'location_keywords' IS NULL) OR
      EXISTS (
        SELECT 1
        FROM jsonb_array_elements_text(filters->'location_keywords') AS elem
        WHERE
          p.title ILIKE '%' || elem || '%' OR
          p.description ILIKE '%' || elem || '%' OR
          p.address ILIKE '%' || elem || '%' OR
          p.ward ILIKE '%' || elem || '%'
      )
    )
  ORDER BY
    p.is_featured DESC, p.created_at DESC;
END;
$$ LANGUAGE plpgsql;
