-- ==========================================
-- Danang Dream Rentals - Full Backend Setup
-- ==========================================
-- This script creates the entire database schema, enums, tables, 
-- RLS policies, and RPC functions required for the project.
-- Run this in your Supabase SQL Editor.

-- 1. CLEANUP (Optional - Use with caution)
-- DROP FUNCTION IF EXISTS public.search_properties(text, character varying, character varying, character varying, integer, integer, integer, integer, character varying[], character varying[], character varying, character varying, date, integer, integer);
-- DROP TABLE IF EXISTS public.user_favorites;
-- DROP TABLE IF EXISTS public.saved_searches;
-- DROP TABLE IF EXISTS public.reviews;
-- DROP TABLE IF EXISTS public.messages;
-- DROP TABLE IF EXISTS public.bookings;
-- DROP TABLE IF EXISTS public.inquiries;
-- DROP TABLE IF EXISTS public.property_images;
-- DROP TABLE IF EXISTS public.properties;
-- DROP TABLE IF EXISTS public.profiles;
-- DROP TYPE IF EXISTS public.user_role;
-- DROP TYPE IF EXISTS public.workspace_type;
-- DROP TYPE IF EXISTS public.wifi_speed;
-- DROP TYPE IF EXISTS public.area_type;
-- DROP TYPE IF EXISTS public.city_type;
-- DROP TYPE IF EXISTS public.property_status;

-- 2. ENUMS
CREATE TYPE public.property_status AS ENUM ('available', 'pending', 'rented', 'available_from');
CREATE TYPE public.city_type AS ENUM ('Da Nang', 'Hoi An', 'Ho Chi Minh City');
CREATE TYPE public.wifi_speed AS ENUM ('normal', 'fast', 'fiber');
CREATE TYPE public.workspace_type AS ENUM ('none', 'simple_desk', 'ergonomic_setup');
CREATE TYPE public.user_role AS ENUM ('tenant', 'admin');

CREATE TYPE public.area_type AS ENUM (
    -- Da Nang Wards
    'An Hai (An Hai Bac)', 'An Hai (An Hai Nam)', 'An Hai (Phuoc My)', 'An Khe (An Khe)', 'An Khe (Hoa An)', 'An Khe (Hoa Phat)',
    'Cam Le (Hoa Tho Tay)', 'Cam Le (Hoa Tho Dong)', 'Cam Le (Khue Trung)',
    'Hai Chau (Hai Chau)', 'Hai Chau (Phuoc Ninh)', 'Hai Chau (Thach Thang)', 'Hai Chau (Thanh Binh)', 'Hai Chau (Thuan Phuoc)',
    'Hai Van (Hoa Bac)', 'Hai Van (Hoa Hiep Bac)', 'Hai Van (Hoa Hiep Nam)',
    'Hoa Cuong (Binh Thuan)', 'Hoa Cuong (Hoa Cuong Bac)', 'Hoa Cuong (Hoa Cuong Nam)', 'Hoa Cuong (Hoa Thuan Tay)',
    'Hoa Xuan (Hoa Xuan)', 'Hoa Xuan (Hoa Chau)', 'Hoa Xuan (Hoa Phuoc)',
    'Lien Chieu (Hoa Khanh Bac)', 'Lien Chieu (Hoa Lien)',
    'Ngu Hanh Son (Hoa Hai)', 'Ngu Hanh Son (Hoa Quy)', 'Ngu Hanh Son (Khue My)', 'Ngu Hanh Son (My An)',
    'Son Tra (Man Thai)', 'Son Tra (Nai Hien Dong)', 'Son Tra (Tho Quang)',
    'Thanh Khe(Chinh Gian)', 'Thanh Khe(Thac Gian)', 'Thanh Khe(Thanh Khe Dong)', 'Thanh Khe(Thanh Khe Tay)', 'Thanh Khe(Xuan Ha)',
    -- Hoi An Wards
    'Hoi An Dong (Cam Chau)', 'Hoi An Dong (Cua Dai)', 'Hoi An Dong (Cam Thanh)',
    'Hoi An Tay (Thanh Ha)', 'Hoi An Tay (Tan An)', 'Hoi An Tay (Cam An)', 'Hoi An Tay (Cam Ha)',
    'Hoi An (Minh An)', 'Hoi An (Cam Pho)', 'Hoi An (Son Phong)', 'Hoi An (Cam Nam)', 'Hoi An (Cam Kim)',
    'Tan Hiep (Cu Lao Cham island)',
    -- Legacy/Broad Areas
    'An Thuong', 'Son Tra', 'My Khe', 'Han Market', 'City Side', 'Beach Side', 'Country Side'
);

-- 3. TABLES

-- Profiles
CREATE TABLE public.profiles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  avatar_url TEXT,
  phone_number TEXT,
  role user_role DEFAULT 'tenant',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Properties
CREATE TABLE public.properties (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  title TEXT NOT NULL,
  description TEXT,
  address TEXT NOT NULL,
  latitude DECIMAL,
  longitude DECIMAL,
  city city_type NOT NULL,
  area area_type,
  ward TEXT,
  monthly_rent_usd INTEGER,
  monthly_rent_vnd INTEGER NOT NULL,
  deposit_usd INTEGER,
  deposit_vnd INTEGER,
  size_sqm INTEGER,
  bedrooms INTEGER NOT NULL DEFAULT 1,
  bathrooms INTEGER NOT NULL DEFAULT 1,
  floor_number INTEGER,
  max_tenants INTEGER,
  min_rental_period INTEGER,
  status property_status DEFAULT 'available',
  available_from DATE,
  
  -- Amenities
  is_serviced BOOLEAN DEFAULT false,
  has_balcony BOOLEAN DEFAULT false,
  has_pool BOOLEAN DEFAULT false,
  has_gym BOOLEAN DEFAULT false,
  has_tv BOOLEAN DEFAULT false,
  has_kitchen BOOLEAN DEFAULT true,
  is_airy BOOLEAN DEFAULT false,
  is_bright BOOLEAN DEFAULT false,
  has_parking BOOLEAN DEFAULT false,
  has_moped_parking BOOLEAN DEFAULT false,
  has_elevator BOOLEAN DEFAULT false,
  is_furnished BOOLEAN DEFAULT true,
  has_washing_machine BOOLEAN DEFAULT false,
  has_air_conditioning BOOLEAN DEFAULT true,
  is_pet_friendly BOOLEAN DEFAULT false,
  is_beachfront BOOLEAN DEFAULT false,
  is_riverfront BOOLEAN DEFAULT false,
  
  -- Enums
  wifi_speed wifi_speed DEFAULT 'normal',
  workspace_type workspace_type DEFAULT 'none',
  
  -- Admin/Meta
  notes_private TEXT,
  is_featured BOOLEAN DEFAULT false,
  view_count INTEGER DEFAULT 0
);

-- Property Images
CREATE TABLE public.property_images (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  property_id UUID NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  alt_text TEXT,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Inquiries
CREATE TABLE public.inquiries (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  property_id UUID NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone_number TEXT,
  message TEXT,
  move_in_date DATE,
  length_of_stay TEXT,
  status TEXT DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'viewed', 'interested', 'declined', 'rented')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Bookings
CREATE TABLE public.bookings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  property_id UUID NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  total_amount_usd INTEGER NOT NULL,
  total_amount_vnd INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  CONSTRAINT valid_booking_dates CHECK (end_date > start_date),
  CONSTRAINT valid_status CHECK (status IN ('pending', 'confirmed', 'cancelled', 'completed'))
);

-- Messages
CREATE TABLE public.messages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  property_id UUID NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  receiver_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Reviews
CREATE TABLE public.reviews (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  property_id UUID NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  booking_id UUID REFERENCES public.bookings(id) ON DELETE SET NULL,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  title TEXT,
  comment TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(property_id, user_id, booking_id)
);

-- Saved Searches
CREATE TABLE public.saved_searches (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  search_criteria JSONB NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- User Favorites
CREATE TABLE public.user_favorites (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    property_id UUID REFERENCES public.properties(id) ON DELETE CASCADE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
    UNIQUE (user_id, property_id)
);

-- 4. SECURITY (RLS)

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.properties ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.property_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_searches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_favorites ENABLE ROW LEVEL SECURITY;

-- Profiles Policies
CREATE POLICY "Users can view all profiles" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Properties Policies
CREATE POLICY "Anyone can view available properties" ON public.properties FOR SELECT USING (true);
CREATE POLICY "Admins can manage properties" ON public.properties FOR ALL USING (
  EXISTS (SELECT 1 FROM public.profiles WHERE user_id = auth.uid() AND role = 'admin')
);

-- Images Policies
CREATE POLICY "Anyone can view property images" ON public.property_images FOR SELECT USING (true);
CREATE POLICY "Admins can manage property images" ON public.property_images FOR ALL USING (
  EXISTS (SELECT 1 FROM public.profiles WHERE user_id = auth.uid() AND role = 'admin')
);

-- Inquiries Policies
CREATE POLICY "Users can view own inquiries" ON public.inquiries FOR SELECT USING (
  auth.uid() = user_id OR EXISTS (SELECT 1 FROM public.profiles WHERE user_id = auth.uid() AND role = 'admin')
);
CREATE POLICY "Anyone can create inquiries" ON public.inquiries FOR INSERT WITH CHECK (true);

-- Favorites Policies
CREATE POLICY "Users can manage their own favorites" ON public.user_favorites FOR ALL USING (auth.uid() = user_id);

-- 5. FUNCTIONS & TRIGGERS

-- Timestamp Helper
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_properties_updated_at BEFORE UPDATE ON public.properties FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_inquiries_updated_at BEFORE UPDATE ON public.inquiries FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_bookings_updated_at BEFORE UPDATE ON public.bookings FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- New User Profile Sync
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, full_name)
  VALUES (NEW.id, NEW.raw_user_meta_data ->> 'full_name');
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Advanced Search RPC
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

-- 6. STORAGE BUCKETS

-- Note: These often need to be created via the dashboard or CLI, but SQL can insert them into the schema if the extension is enabled.
-- INSERT INTO storage.buckets (id, name, public) VALUES ('property-images', 'property-images', true);
-- INSERT INTO storage.buckets (id, name, public) VALUES ('documents', 'documents', false);
