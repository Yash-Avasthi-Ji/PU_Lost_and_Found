import { supabase } from '@/integrations/supabase/client';

const MAX_SIZE = 5 * 1024 * 1024; // 5 MB
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

export async function uploadItemImage(file: File, userId: string): Promise<string | null> {
  if (!ALLOWED_TYPES.includes(file.type)) {
    throw new Error('Only image files (JPEG, PNG, WebP, GIF) are allowed');
  }
  if (file.size > MAX_SIZE) {
    throw new Error('File must be under 5 MB');
  }

  const ext = file.type.split('/')[1];
  const path = `${userId}/${Date.now()}.${ext}`;

  const { error } = await supabase.storage
    .from('item-images')
    .upload(path, file, { cacheControl: '3600', upsert: false, contentType: file.type });

  if (error) throw error;
  return path;
}

export async function getSignedImageUrl(path: string): Promise<string | null> {
  if (!path) return null;
  if (path.startsWith('http')) return path;
  const { data, error } = await supabase.storage
    .from('item-images')
    .createSignedUrl(path, 3600);
  if (error) return null;
  return data.signedUrl;
}
