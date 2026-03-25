-- Migration: Update notifications_type_check to support new payment automation types
-- Date: 2026-03-24

ALTER TABLE public.notifications DROP CONSTRAINT IF EXISTS notifications_type_check;
ALTER TABLE public.notifications ADD CONSTRAINT notifications_type_check 
CHECK (type IN ('inquiry_update', 'system', 'message', 'payment_request', 'payment_submitted', 'payment_verified'));
