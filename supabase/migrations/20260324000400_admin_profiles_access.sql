-- Migration: Grant Admins access to view all profiles in the system
-- This fixes the issue where Admins could only see their own profile in the User Directory
-- due to a previous security restriction.

-- 1. Create a SECURITY DEFINER function to check admin status safely
-- This is required to prevent infinite recursion when creating a policy on the profiles table itself.
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE user_id = auth.uid() AND role = 'admin'
  );
$$;

-- 2. Grant execute permission
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

-- 3. Create the policy allowing admins to view ALL profiles
DROP POLICY IF EXISTS "Admins can view all profiles" ON public.profiles;

CREATE POLICY "Admins can view all profiles"
ON public.profiles
FOR SELECT
USING (public.is_admin());
