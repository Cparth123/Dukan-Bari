/**
 * Dukan Bari - Media & Image Upload Service
 * Uploads images and media via Node.js Backend & Cloudinary
 */

export const SUPABASE_STORE_BUCKET = 'Store';

export function extractStoragePath(urlOrPath?: string, bucket: string = SUPABASE_STORE_BUCKET): string | null {
  if (!urlOrPath) return null;
  const trimmed = urlOrPath.trim();
  if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://')) {
    return trimmed.replace(/^\/+/, '');
  }
  const marker = `/storage/v1/object/public/${bucket}/`;
  const idx = trimmed.indexOf(marker);
  if (idx !== -1) {
    const rawPath = trimmed.substring(idx + marker.length);
    return decodeURIComponent(rawPath.split('?')[0]);
  }
  return null;
}

export async function uploadImageToSupabase(
  file: File,
  folder: string = 'general',
  options?: { existingUrl?: string; customName?: string }
): Promise<{ success: boolean; url: string | null; error: Error | null }> {
  try {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('folder', folder);

    const token = typeof window !== 'undefined'
      ? localStorage.getItem('dukan_auth_token') || localStorage.getItem('token') || ''
      : '';

    const headers: Record<string, string> = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await fetch('/api/upload', {
      method: 'POST',
      headers,
      body: formData,
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) {
      return { success: false, url: null, error: new Error(data.error || 'Upload failed') };
    }

    const uploadedUrl = data.url || data.secure_url || null;
    return { success: !!uploadedUrl, url: uploadedUrl, error: null };
  } catch (err: any) {
    return { success: false, url: null, error: err };
  }
}

// Modern aliases
export const uploadImage = uploadImageToSupabase;
export const uploadMedia = uploadImageToSupabase;
