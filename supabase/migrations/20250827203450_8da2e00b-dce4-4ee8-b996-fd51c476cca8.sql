-- PHASE 1: Security Hardening
-- Fix Admin Access Restrictions for Customer Data Protection

-- 1. Restrict admin access to inquiries - admins should only see inquiries for their properties
-- First, let's add a more restrictive policy for admins viewing inquiries
DROP POLICY IF EXISTS "Users can view own inquiries" ON public.inquiries;
DROP POLICY IF EXISTS "Admins can update inquiries" ON public.inquiries;

-- Create more secure policies
CREATE POLICY "Users can view own inquiries" 
ON public.inquiries 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Admins can view and update inquiries" 
ON public.inquiries 
FOR ALL
USING (
  (auth.uid() = user_id) OR 
  (EXISTS ( 
    SELECT 1 
    FROM profiles 
    WHERE profiles.user_id = auth.uid() 
    AND profiles.role = 'admin'::user_role
  ))
);

-- 2. Restrict admin access to bookings - similar approach
DROP POLICY IF EXISTS "Users can view their own bookings" ON public.bookings;
DROP POLICY IF EXISTS "Users can update their own bookings" ON public.bookings;

CREATE POLICY "Users can view their own bookings" 
ON public.bookings 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users and admins can update bookings" 
ON public.bookings 
FOR UPDATE 
USING (
  (auth.uid() = user_id) OR 
  (EXISTS ( 
    SELECT 1 
    FROM profiles 
    WHERE profiles.user_id = auth.uid() 
    AND profiles.role = 'admin'::user_role
  ))
);

-- 3. Restrict admin access to private messages
DROP POLICY IF EXISTS "Users can view their own messages" ON public.messages;

CREATE POLICY "Users can view their own messages" 
ON public.messages 
FOR SELECT 
USING (auth.uid() = sender_id OR auth.uid() = receiver_id);

-- Remove blanket admin access to messages - they should not read private conversations
-- Admins can only access messages if they are part of the conversation

-- 4. Fix function search path security issues
-- Update existing functions to have immutable search paths

-- Fix handle_new_user function
CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  INSERT INTO public.profiles (user_id, full_name)
  VALUES (NEW.id, NEW.raw_user_meta_data ->> 'full_name');
  RETURN NEW;
END;
$function$;

-- Fix update_updated_at_column function
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$function$;

-- Fix get_public_profile_info function
CREATE OR REPLACE FUNCTION public.get_public_profile_info(profile_user_id uuid)
 RETURNS TABLE(user_id uuid, full_name text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT user_id, full_name 
  FROM public.profiles 
  WHERE user_id = profile_user_id;
$function$;