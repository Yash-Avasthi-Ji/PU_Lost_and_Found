
-- Create storage bucket for item images
INSERT INTO storage.buckets (id, name, public) VALUES ('item-images', 'item-images', true);

-- Allow authenticated users to upload images
CREATE POLICY "Authenticated users can upload images"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'item-images');

-- Allow public read access
CREATE POLICY "Public read access for item images"
ON storage.objects FOR SELECT TO public
USING (bucket_id = 'item-images');

-- Allow users to delete their own uploads
CREATE POLICY "Users can delete own images"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'item-images' AND (auth.uid())::text = (storage.foldername(name))[1]);
