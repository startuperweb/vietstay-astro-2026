-- Create property-videos bucket if it doesn't exist
INSERT INTO storage.buckets (id, name, public)
SELECT 'property-videos', 'property-videos', true
WHERE NOT EXISTS (
    SELECT 1 FROM storage.buckets WHERE id = 'property-videos'
);

-- Set up storage policies for property-videos
CREATE POLICY "Public Access to Property Videos"
ON storage.objects FOR SELECT
USING ( bucket_id = 'property-videos' );

CREATE POLICY "Admin Insert to Property Videos"
ON storage.objects FOR INSERT
WITH CHECK (
    bucket_id = 'property-videos' AND 
    auth.uid() IN (SELECT user_id FROM public.profiles WHERE role = 'admin')
);

CREATE POLICY "Admin Update to Property Videos"
ON storage.objects FOR UPDATE
WITH CHECK (
    bucket_id = 'property-videos' AND 
    auth.uid() IN (SELECT user_id FROM public.profiles WHERE role = 'admin')
);

CREATE POLICY "Admin Delete from Property Videos"
ON storage.objects FOR DELETE
USING (
    bucket_id = 'property-videos' AND 
    auth.uid() IN (SELECT user_id FROM public.profiles WHERE role = 'admin')
);
