-- Migration: Add workflow automations for inquiry states based on payment requests
-- Date: 2026-03-24

-- 1. Function to handle new payment requests (Admin issues a fee)
CREATE OR REPLACE FUNCTION public.handle_new_payment_request()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    -- When an admin creates a payment request, the inquiry is officially 'contacted'
    UPDATE public.inquiries 
    SET status = 'contacted', updated_at = now()
    WHERE id = NEW.inquiry_id 
      AND status = 'new'; -- Only update if it was 'new', to avoid reverting later statuses
    
    RETURN NEW;
END;
$$;

-- Trigger for new payment requests
DROP TRIGGER IF EXISTS on_payment_request_created ON public.payment_requests;
CREATE TRIGGER on_payment_request_created
    AFTER INSERT ON public.payment_requests
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_new_payment_request();

-- 2. Function to handle verified payments (Admin approves receipt)
CREATE OR REPLACE FUNCTION public.handle_payment_verified()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    -- If status moves to paid (verified by admin)
    IF (OLD.status IS DISTINCT FROM NEW.status AND NEW.status = 'paid') THEN
        
        -- If it was a property holding deposit, mark as rented
        IF (NEW.description ILIKE '%deposit%') THEN
            UPDATE public.inquiries 
            SET status = 'rented', updated_at = now()
            WHERE id = NEW.inquiry_id;
            
            -- Also try to update the property if applicable
            UPDATE public.properties
            SET status = 'rented'
            WHERE id = (SELECT property_id FROM public.inquiries WHERE id = NEW.inquiry_id);
            
        -- Otherwise, just mark the inquiry as interested/highly-qualified
        ELSE
            UPDATE public.inquiries 
            SET status = 'interested', updated_at = now()
            WHERE id = NEW.inquiry_id 
              AND status IN ('new', 'contacted', 'viewed');
        END IF;
        
        -- Notify the user that their payment was successful
        INSERT INTO public.notifications (user_id, title, message, type, link_url)
        VALUES (
            NEW.user_id,
            'Payment Verified',
            'Your payment of ' || NEW.amount_usd || ' USD / ' || NEW.amount_vnd || ' VND has been successfully verified.',
            'payment_verified',
            '/dashboard'
        );
        
    END IF;
    
    RETURN NEW;
END;
$$;

-- Trigger for verified payments
DROP TRIGGER IF EXISTS on_payment_verified ON public.payment_requests;
CREATE TRIGGER on_payment_verified
    AFTER UPDATE ON public.payment_requests
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_payment_verified();
