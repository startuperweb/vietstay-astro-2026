-- Migration to allow general inquiries (not tied to a specific property or user)
-- This supports the general contact form on the contact page.

ALTER TABLE public.inquiries ALTER COLUMN property_id DROP NOT NULL;
ALTER TABLE public.inquiries ALTER COLUMN user_id DROP NOT NULL;

-- Add a comment to explain why these are nullable now
COMMENT ON COLUMN public.inquiries.property_id IS 'Optional: ID of the property if the inquiry is related to a specific listing.';
COMMENT ON COLUMN public.inquiries.user_id IS 'Optional: ID of the user if they are logged in.';
