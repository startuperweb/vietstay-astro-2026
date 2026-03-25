-- =========================================================================
-- VIETSTAY DATABASE CLEANUP SCRIPT (V29)
-- =========================================================================
-- This script contains safe, targeted queries to clean up old test data 
-- and fix broken "Verified/Paid" states. 
-- Run these manually in your Supabase SQL Editor.

-- -------------------------------------------------------------------------
-- 1. FIX PHANTOM "PAID" PAYMENTS
-- -------------------------------------------------------------------------
-- Problem: You have payment requests marked as 'paid' or 'verified' 
-- but no receipt was actually uploaded (null receipt_url).
-- Solution: Reset them back to 'pending'.

UPDATE public.payment_requests
SET status = 'pending', updated_at = now()
WHERE (status = 'paid' OR status = 'verified') 
  AND receipt_url IS NULL;

-- -------------------------------------------------------------------------
-- 2. HARD DELETE SPECIFIC TEST DATA (USE WITH CAUTION)
-- -------------------------------------------------------------------------
-- If you want to completely wipe out a test inquiry or payment request,
-- it's usually safer to delete the Inquiry, as the Payment Request will 
-- cascade (automatically delete) with it.

-- Example: Delete a specific buggy Inquiry by ID:
-- DELETE FROM public.inquiries WHERE id = 'YOUR-INQUIRY-UUID-HERE';

-- Example: Delete ALL inquiries that have the status 'new' and were 
-- created over 30 days ago (Just an example, DO NOT run unless needed):
-- DELETE FROM public.inquiries WHERE status = 'new' AND created_at < NOW() - INTERVAL '30 days';

-- Example: Delete just a specific payment request if the inquiry is fine:
-- DELETE FROM public.payment_requests WHERE id = 'YOUR-PAYMENT-UUID-HERE';

-- -------------------------------------------------------------------------
-- 3. RESET ALL INQUIRIES FOR A FRESH START (DANGER ZONE)
-- -------------------------------------------------------------------------
-- If you want to wipe ALL inquiries, payments, and notifications to start 
-- completely fresh for the admin panel. 
-- ONLY RUN THIS IF YOU ARE SURE!
/*
DELETE FROM public.notifications;
DELETE FROM public.payment_requests;
DELETE FROM public.inquiries;
*/
