import { createSupabaseBrowserClient } from './client';

const MAX_THUMBNAIL_BYTES = 5 * 1024 * 1024; // 5 MB safety limit

/**
 * Best-effort upload of a canvas PNG data URL to the public `thumbnails` bucket.
 * Returns the public URL on success, or null if upload fails or bucket is unavailable.
 */
export async function uploadConfigThumbnail(
  userId: string,
  dataUrl: string | null | undefined
): Promise<string | null> {
  if (!dataUrl || !dataUrl.startsWith('data:image/png;base64,')) return null;

  const supabase = createSupabaseBrowserClient();
  if (!supabase) return null;

  try {
    const response = await fetch(dataUrl);
    const blob = await response.blob();
    if (blob.size === 0 || blob.size > MAX_THUMBNAIL_BYTES) return null;
    if (blob.type !== 'image/png') return null;

    const path = `${userId}/${Date.now()}.png`;

    const { error } = await supabase.storage.from('thumbnails').upload(path, blob, {
      contentType: 'image/png',
      upsert: true,
    });
    if (error) return null;

    const { data } = supabase.storage.from('thumbnails').getPublicUrl(path);
    return data.publicUrl || null;
  } catch {
    return null;
  }
}
