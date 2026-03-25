-- Migration: Update payment_requests status check and add admin notification trigger
-- Date: 2026-03-24

-- 1. Update the status check constraint to include 'pending_verification'
ALTER TABLE public.payment_requests DROP CONSTRAINT IF EXISTS payment_requests_status_check;
ALTER TABLE public.payment_requests ADD CONSTRAINT payment_requests_status_check 
CHECK (status IN ('pending', 'pending_verification', 'paid', 'verified'));

-- 2. Trigger function to notify admins when a payment is submitted for verification
CREATE OR REPLACE FUNCTION public.handle_payment_submission_notify_admin()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    admin_id UUID;
BEGIN
    -- If status moves to pending_verification
    IF (OLD.status IS DISTINCT FROM NEW.status AND NEW.status = 'pending_verification') THEN
        -- Loop through all admins and notify them
        FOR admin_id IN (
            SELECT user_id FROM public.profiles WHERE role = 'admin'
        ) LOOP
            INSERT INTO public.notifications (user_id, title, message, type, link_url)
            VALUES (
                admin_id,
                'New Payment Submitted',
                'A new receipt has been uploaded for verification. Reference: ' || NEW.id,
                'payment_submitted',
                '/admin?tab=users' -- For now we use /admin, but logic in Admin.tsx will handle ?tab=payments
            );
        END LOOP;
    END IF;
    RETURN NEW;
END;
$$;

-- 3. Create the trigger
DROP TRIGGER IF EXISTS on_payment_submitted ON public.payment_requests;
CREATE TRIGGER on_payment_submitted
    AFTER UPDATE ON public.payment_requests
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_payment_submission_notify_admin();

-- 4. Ensure moddatetime is available for updated_at (it should be, but for safety)
-- Extension might already be enabled in older migrations
