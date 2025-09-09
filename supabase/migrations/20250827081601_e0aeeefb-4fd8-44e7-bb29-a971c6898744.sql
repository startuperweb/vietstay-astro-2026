-- Create enum types for various property attributes
CREATE TYPE property_status AS ENUM ('available', 'pending', 'rented');
CREATE TYPE city_type AS ENUM ('Da Nang', 'Hoi An', 'Ho Chi Minh City');
CREATE TYPE area_type AS ENUM ('An Thuong', 'Son Tra', 'My Khe', 'Han Market', 'Hoan Kiem', 'Ba Dinh', 'Tay Ho', 'District 1', 'District 3', 'District 7');
CREATE TYPE wifi_speed AS ENUM ('normal', 'fast', 'fiber');
CREATE TYPE workspace_type AS ENUM ('none', 'simple_desk', 'ergonomic_setup');
CREATE TYPE user_role AS ENUM ('tenant', 'admin');

-- Create profiles table for additional user information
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

-- Enable RLS on profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Create properties table with comprehensive attributes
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
  monthly_rent_usd INTEGER NOT NULL,
  monthly_rent_vnd INTEGER NOT NULL,
  deposit_usd INTEGER,
  deposit_vnd INTEGER,
  size_sqm INTEGER,
  bedrooms INTEGER NOT NULL DEFAULT 1,
  bathrooms INTEGER NOT NULL DEFAULT 1,
  floor_number INTEGER,
  status property_status DEFAULT 'available',
  
  -- Boolean amenities
  is_serviced BOOLEAN DEFAULT false,
  has_balcony BOOLEAN DEFAULT false,
  has_pool BOOLEAN DEFAULT false,
  has_gym BOOLEAN DEFAULT false,
  has_tv BOOLEAN DEFAULT false,
  has_kitchen BOOLEAN DEFAULT true,
  is_airy BOOLEAN DEFAULT false,
  is_bright BOOLEAN DEFAULT false,
  has_parking BOOLEAN DEFAULT false,
  has_elevator BOOLEAN DEFAULT false,
  is_furnished BOOLEAN DEFAULT true,
  has_washing_machine BOOLEAN DEFAULT false,
  has_air_conditioning BOOLEAN DEFAULT true,
  
  -- Enums for categorized features
  wifi_speed wifi_speed DEFAULT 'normal',
  workspace_type workspace_type DEFAULT 'none',
  
  -- Private notes for admin use only
  notes_private TEXT,
  
  -- Featured property flag
  is_featured BOOLEAN DEFAULT false,
  
  -- View count for analytics
  view_count INTEGER DEFAULT 0
);

-- Enable RLS on properties
ALTER TABLE public.properties ENABLE ROW LEVEL SECURITY;

-- Create property images table
CREATE TABLE public.property_images (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  property_id UUID NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  alt_text TEXT,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on property images
ALTER TABLE public.property_images ENABLE ROW LEVEL SECURITY;

-- Create inquiries table for lead management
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

-- Enable RLS on inquiries
ALTER TABLE public.inquiries ENABLE ROW LEVEL SECURITY;

-- Create storage buckets for property images and documents
INSERT INTO storage.buckets (id, name, public) VALUES ('property-images', 'property-images', true);
INSERT INTO storage.buckets (id, name, public) VALUES ('documents', 'documents', false);

-- RLS Policies for profiles
CREATE POLICY "Users can view all profiles" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = user_id);

-- RLS Policies for properties (public read, admin write)
CREATE POLICY "Anyone can view available properties" ON public.properties FOR SELECT USING (true);
CREATE POLICY "Admins can manage properties" ON public.properties FOR ALL USING (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE user_id = auth.uid() AND role = 'admin'
  )
);

-- RLS Policies for property images (public read, admin write)
CREATE POLICY "Anyone can view property images" ON public.property_images FOR SELECT USING (true);
CREATE POLICY "Admins can manage property images" ON public.property_images FOR ALL USING (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE user_id = auth.uid() AND role = 'admin'
  )
);

-- RLS Policies for inquiries
CREATE POLICY "Users can view own inquiries" ON public.inquiries FOR SELECT USING (
  auth.uid() = user_id OR 
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE user_id = auth.uid() AND role = 'admin'
  )
);
CREATE POLICY "Anyone can create inquiries" ON public.inquiries FOR INSERT WITH CHECK (true);
CREATE POLICY "Admins can update inquiries" ON public.inquiries FOR UPDATE USING (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE user_id = auth.uid() AND role = 'admin'
  )
);

-- Storage policies for property images
CREATE POLICY "Anyone can view property images" ON storage.objects FOR SELECT USING (bucket_id = 'property-images');
CREATE POLICY "Admins can upload property images" ON storage.objects FOR INSERT WITH CHECK (
  bucket_id = 'property-images' AND
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE user_id = auth.uid() AND role = 'admin'
  )
);
CREATE POLICY "Admins can update property images" ON storage.objects FOR UPDATE USING (
  bucket_id = 'property-images' AND
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE user_id = auth.uid() AND role = 'admin'
  )
);
CREATE POLICY "Admins can delete property images" ON storage.objects FOR DELETE USING (
  bucket_id = 'property-images' AND
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE user_id = auth.uid() AND role = 'admin'
  )
);

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers for updated_at
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_properties_updated_at BEFORE UPDATE ON public.properties FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_inquiries_updated_at BEFORE UPDATE ON public.inquiries FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Function to handle new user signup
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

-- Trigger for new user signup
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();