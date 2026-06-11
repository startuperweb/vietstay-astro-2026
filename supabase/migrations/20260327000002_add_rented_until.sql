-- Migration: Add rented_until to properties table
-- Description: Adds a date column to track when a property's lease is estimated to end.

ALTER TABLE public.properties 
ADD COLUMN IF NOT EXISTS rented_until DATE;

-- Add a comment for clarity
COMMENT ON COLUMN public.properties.rented_until IS 'The date when the current rental period is expected to end. Used for Admin alerts and potential availability display.';
