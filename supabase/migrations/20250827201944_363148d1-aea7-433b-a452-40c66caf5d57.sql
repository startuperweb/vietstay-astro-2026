-- Fix security vulnerability: Restrict profiles table access to own profile only
-- This prevents unauthorized access to personal information like phone numbers

-- Drop the existing overly permissive policy
DROP POLICY IF EXISTS "Users can view all profiles" ON public.profiles;

-- Create a secure policy that only allows users to view their own profile
CREATE POLICY "Users can view own profile only" 
ON public.profiles 
FOR SELECT 
USING (auth.uid() = user_id);

-- Also create a security definer function for safe public profile access (for reviews)
-- This function only returns safe, non-sensitive profile information
CREATE OR REPLACE FUNCTION public.get_public_profile_info(profile_user_id uuid)
RETURNS TABLE(user_id uuid, full_name text) 
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT user_id, full_name 
  FROM public.profiles 
  WHERE user_id = profile_user_id;
$$;