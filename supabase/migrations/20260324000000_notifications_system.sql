-- Migration: Create notifications table and triggers

CREATE TABLE IF NOT EXISTS public.notifications (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('inquiry_update', 'payment_request', 'system')),
    is_read BOOLEAN DEFAULT false,
    link_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Policies
DROP POLICY IF EXISTS "Users can view their own notifications" ON public.notifications;
CREATE POLICY "Users can view their own notifications" 
    ON public.notifications FOR SELECT 
    USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own notifications" ON public.notifications;
CREATE POLICY "Users can update their own notifications" 
    ON public.notifications FOR UPDATE
    USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admins can manage all notifications" ON public.notifications;
CREATE POLICY "Admins can manage all notifications" 
    ON public.notifications FOR ALL 
    USING (EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'admin'));

-- Trigger Functions

-- 1. Notify on Inquiry Update
CREATE OR REPLACE FUNCTION public.handle_inquiry_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    IF OLD.status IS DISTINCT FROM NEW.status AND NEW.user_id IS NOT NULL THEN
        INSERT INTO public.notifications (user_id, title, message, type, link_url)
        VALUES (
            NEW.user_id,
            'Inquiry Status Updated',
            'Your inquiry status is now: ' || NEW.status,
            'inquiry_update',
            '/dashboard?tab=inquiries&inquiryId=' || NEW.id
        );
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_inquiry_status_change ON public.inquiries;
CREATE TRIGGER on_inquiry_status_change
    AFTER UPDATE ON public.inquiries
    FOR EACH ROW EXECUTE FUNCTION public.handle_inquiry_update();

-- 2. Notify on Payment Request Created
CREATE OR REPLACE FUNCTION public.handle_payment_request_insert()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    IF NEW.user_id IS NOT NULL THEN
        INSERT INTO public.notifications (user_id, title, message, type, link_url)
        VALUES (
            NEW.user_id,
            'New Payment Request',
            'A new fee request for ' || to_char(NEW.amount_vnd, 'FM999,999,999') || ' VND has been issued.',
            'payment_request',
            '/payments?requestId=' || NEW.id
        );
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_payment_request_insert ON public.payment_requests;
CREATE TRIGGER on_payment_request_insert
    AFTER INSERT ON public.payment_requests
    FOR EACH ROW EXECUTE FUNCTION public.handle_payment_request_insert();

-- 3. Notify Admin on New Inquiry
CREATE OR REPLACE FUNCTION public.handle_new_inquiry_admin_notify()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    admin_id UUID;
BEGIN
    -- Notify all admins
    FOR admin_id IN (
        SELECT user_id FROM public.profiles WHERE role = 'admin'
    ) LOOP
        INSERT INTO public.notifications (user_id, title, message, type, link_url)
        VALUES (
            admin_id,
            'New Inquiry Received',
            'A new inquiry from ' || NEW.full_name || ' for property ID: ' || NEW.property_id,
            'system',
            '/admin?tab=inquiries&inquiryId=' || NEW.id
        );
    END LOOP;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_new_inquiry_insert ON public.inquiries;
CREATE TRIGGER on_new_inquiry_insert
    AFTER INSERT ON public.inquiries
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_inquiry_admin_notify();
