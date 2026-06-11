-- Add expires_at column to payment_requests for deadlines
ALTER TABLE public.payment_requests ADD COLUMN IF NOT EXISTS expires_at TIMESTAMP WITH TIME ZONE;

-- Add a comment for clarity
COMMENT ON COLUMN public.payment_requests.expires_at IS 'Deadline for the payment request. After this time, the request is considered expired.';
