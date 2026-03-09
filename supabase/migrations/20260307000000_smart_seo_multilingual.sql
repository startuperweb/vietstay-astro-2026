-- Phase 1: Smart, SEO, and Multilingual Database Overhaul

-- 1. Add SEO and Multilingual columns to properties
ALTER TABLE public.properties 
ADD COLUMN IF NOT EXISTS meta_title TEXT,
ADD COLUMN IF NOT EXISTS meta_description TEXT,
ADD COLUMN IF NOT EXISTS url_slug TEXT UNIQUE,
ADD COLUMN IF NOT EXISTS title_i18n JSONB DEFAULT '{}'::jsonb,
ADD COLUMN IF NOT EXISTS description_i18n JSONB DEFAULT '{}'::jsonb,
ADD COLUMN IF NOT EXISTS is_archived BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS lease_end_date DATE;

-- 2. Add SEO columns to property_images
ALTER TABLE public.property_images
ADD COLUMN IF NOT EXISTS meta_title TEXT,
ADD COLUMN IF NOT EXISTS meta_description TEXT,
ADD COLUMN IF NOT EXISTS caption TEXT,
ADD COLUMN IF NOT EXISTS seo_filename TEXT;

-- 3. Create Wards Reference Table for Auto-Detection
CREATE TABLE IF NOT EXISTS public.wards_reference (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    city city_type NOT NULL,
    ward_name TEXT NOT NULL,
    search_keywords TEXT[] NOT NULL, -- Array of strings to match in the address
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS for wards_reference (Public Read)
ALTER TABLE public.wards_reference ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public read access to wards_reference" 
ON public.wards_reference FOR SELECT USING (true);

-- 4. Seed Wards Reference Data (Sample for Da Nang and Hoi An)
INSERT INTO public.wards_reference (city, ward_name, search_keywords)
VALUES 
    ('Da Nang', 'My Khe', ARRAY['my khe', 'phuoc my', 'son tra']),
    ('Da Nang', 'Hai Chau', ARRAY['hai chau', 'city center', 'center']),
    ('Da Nang', 'An Thuong', ARRAY['an thuong', 'bac my phu']),
    ('Da Nang', 'Ngu Hanh Son', ARRAY['ngu hanh son', 'kue my']),
    ('Hoi An', 'Cam Chau', ARRAY['cam chau']),
    ('Hoi An', 'Cam An', ARRAY['cam an', 'an bang']),
    ('Hoi An', 'Tan An', ARRAY['tan an']),
    ('Hoi An', 'Cam Thanh', ARRAY['cam thanh'])
ON CONFLICT DO NOTHING;

-- 5. Update Search Function to support is_archived filtering
-- We drop it first because we added columns to the return type recently
DROP FUNCTION IF EXISTS public.search_properties(text,character varying,character varying,character varying,integer,integer,integer,integer,character varying[],boolean,boolean,boolean,character varying,character varying,date,integer,integer,integer,integer,integer);

CREATE OR REPLACE FUNCTION public.search_properties(
  p_query TEXT DEFAULT NULL,
  p_city city_type DEFAULT NULL,
  p_area VARCHAR DEFAULT NULL,
  p_ward VARCHAR DEFAULT NULL,
  p_min_price INTEGER DEFAULT NULL,
  p_max_price INTEGER DEFAULT NULL,
  p_min_bedrooms INTEGER DEFAULT NULL,
  p_min_bathrooms INTEGER DEFAULT NULL,
  p_amenities VARCHAR[] DEFAULT NULL,
  p_is_pet_friendly BOOLEAN DEFAULT NULL,
  p_has_balcony BOOLEAN DEFAULT NULL,
  p_has_pool BOOLEAN DEFAULT NULL,
  p_property_type VARCHAR DEFAULT NULL,
  p_workspace_type VARCHAR DEFAULT NULL,
  p_available_from DATE DEFAULT NULL,
  p_min_size INTEGER DEFAULT NULL,
  p_max_size INTEGER DEFAULT NULL,
  p_limit INTEGER DEFAULT 50,
  p_offset INTEGER DEFAULT 0,
  p_sort_by TEXT DEFAULT 'created_at'
)
RETURNS TABLE (
  id UUID,
  title TEXT,
  description TEXT,
  address TEXT,
  city city_type,
  area VARCHAR,
  ward VARCHAR,
  monthly_rent_vnd INTEGER,
  deposit_vnd INTEGER,
  size_sqm NUMERIC,
  bedrooms INTEGER,
  bathrooms INTEGER,
  property_type VARCHAR,
  status VARCHAR,
  available_from DATE,
  property_images JSONB,
  latitude NUMERIC,
  longitude NUMERIC,
  video_url TEXT,
  is_archived BOOLEAN,
  title_i18n JSONB,
  description_i18n JSONB,
  url_slug TEXT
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
    p.property_type,
    p.status,
    p.available_from,
    COALESCE(
      (SELECT jsonb_agg(img) FROM (
         SELECT pi.id, pi.image_url, pi.alt_text, pi.sort_order 
         FROM public.property_images pi 
         WHERE pi.property_id = p.id 
         ORDER BY pi.sort_order ASC
       ) img),
      '[]'::jsonb
    ) as property_images,
    p.latitude,
    p.longitude,
    p.video_url,
    p.is_archived,
    p.title_i18n,
    p.description_i18n,
    p.url_slug
  FROM 
    public.properties p
  WHERE 
    (p_query IS NULL OR 
     p.title ILIKE '%' || p_query || '%' OR 
     p.description ILIKE '%' || p_query || '%' OR
     p.address ILIKE '%' || p_query || '%')
    AND (p_city IS NULL OR p.city = p_city)
    AND (p_area IS NULL OR p.area = p_area)
    AND (p_ward IS NULL OR p.ward = p_ward)
    AND (p_min_price IS NULL OR p.monthly_rent_vnd >= p_min_price)
    AND (p_max_price IS NULL OR p.monthly_rent_vnd <= p_max_price)
    AND (p_min_bedrooms IS NULL OR p.bedrooms >= p_min_bedrooms)
    AND (p_min_bathrooms IS NULL OR p.bathrooms >= p_min_bathrooms)
    AND (p_amenities IS NULL OR p.amenities @> p_amenities)
    AND (p_is_pet_friendly IS NULL OR p.is_pet_friendly = p_is_pet_friendly)
    AND (p_has_balcony IS NULL OR p.has_balcony = p_has_balcony)
    AND (p_has_pool IS NULL OR p.has_pool = p_has_pool)
    AND (p_property_type IS NULL OR p.property_type = p_property_type)
    AND (p_workspace_type IS NULL OR p.workspace_type = p_workspace_type)
    AND (p_available_from IS NULL OR p.available_from <= p_available_from)
    AND (p_min_size IS NULL OR p.size_sqm >= p_min_size)
    AND (p_max_size IS NULL OR p.size_sqm <= p_max_size)
    AND (p.is_archived = false) -- By default, only show non-archived
  ORDER BY 
    CASE WHEN p_sort_by = 'price_asc' THEN p.monthly_rent_vnd END ASC,
    CASE WHEN p_sort_by = 'price_desc' THEN p.monthly_rent_vnd END DESC,
    CASE WHEN p_sort_by = 'created_at' THEN p.created_at END DESC
  LIMIT p_limit
  OFFSET p_offset;
END;
$$ LANGUAGE plpgsql;
