-- Migration to add preferred_language and email to profiles, and update handle_new_user trigger

-- 1. Add columns
ALTER TABLE public.profiles ADD COLUMN preferred_language TEXT DEFAULT 'English';
ALTER TABLE public.profiles ADD COLUMN email TEXT;

-- 2. Backfill existing emails from auth.users (Requires superuser privileges, run carefully in Supabase SQL Editor)
UPDATE public.profiles p
SET email = u.email
FROM auth.users u
WHERE p.user_id = u.id;

-- 3. Update the trigger function to capture preferred_language and email from auth
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, full_name, preferred_language, email)
  VALUES (
    NEW.id, 
    NEW.raw_user_meta_data ->> 'full_name',
    COALESCE(NEW.raw_user_meta_data ->> 'preferred_language', 'English'),
    NEW.email
  );
  RETURN NEW;
END;
$$;
