
-- Fix profiles SELECT policy: restrict to own profile + staff/admin can see all
DROP POLICY IF EXISTS "Users can view all profiles" ON public.profiles;

CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Staff and admin can view all profiles"
  ON public.profiles FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'staff'::app_role) OR public.has_role(auth.uid(), 'admin'::app_role));

-- Fix storage: make item-images bucket private
UPDATE storage.buckets SET public = false WHERE id = 'item-images';

-- Drop public read policy and replace with authenticated-only
DROP POLICY IF EXISTS "Public read access for item images" ON storage.objects;

CREATE POLICY "Authenticated users can read item images"
  ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'item-images');
