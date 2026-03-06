-- Fix security vulnerability: Restrict inquiry creation to authenticated users only
-- This prevents malicious users from harvesting customer data through fake inquiries

-- Drop the existing insecure policy that allows anyone to create inquiries
DROP POLICY IF EXISTS "Anyone can create inquiries" ON public.inquiries;

-- Create a secure policy that requires authentication and ensures user_id matches
CREATE POLICY "Authenticated users can create their own inquiries" 
ON public.inquiries 
FOR INSERT 
TO authenticated
WITH CHECK (
  auth.uid() = user_id AND 
  user_id IS NOT NULL
);

-- Also make user_id column NOT NULL to enforce data integrity
-- First update existing records with null user_id (if any) - these should be rare
UPDATE public.inquiries 
SET user_id = (
  SELECT id FROM auth.users 
  WHERE email = inquiries.email 
  LIMIT 1
)
WHERE user_id IS NULL;

-- Now make the column NOT NULL
ALTER TABLE public.inquiries 
ALTER COLUMN user_id SET NOT NULL;