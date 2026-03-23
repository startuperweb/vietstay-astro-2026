-- Create the seo_knowledge table
CREATE TABLE IF NOT EXISTS public.seo_knowledge (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    keywords TEXT[] DEFAULT '{}',
    target_audience TEXT DEFAULT '',
    brand_voice TEXT DEFAULT '',
    additional_facts TEXT DEFAULT '',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.seo_knowledge ENABLE ROW LEVEL SECURITY;

-- Allow read access for everyone
CREATE POLICY "Allow public read access to seo_knowledge"
    ON public.seo_knowledge FOR SELECT
    USING (true);

-- Allow admins to update and insert
CREATE POLICY "Allow admin to manage seo_knowledge"
    ON public.seo_knowledge FOR ALL
    USING (
        auth.uid() IN (
            SELECT user_id FROM public.profiles WHERE role = 'admin'
        )
    );

-- Insert a default row if it doesn't exist
INSERT INTO public.seo_knowledge (id, keywords, target_audience, brand_voice, additional_facts)
SELECT '00000000-0000-0000-0000-000000000001', ARRAY['luxury rentals', 'vietnam property', 'da nang apartments', 'hoi an villas'], 'Expats, Digital Nomads, Luxury Travelers', 'Professional, Elegant, Trustworthy', 'VietStay is the premier luxury property rental platform in Da Nang and Hoi An.'
WHERE NOT EXISTS (
    SELECT 1 FROM public.seo_knowledge
);
