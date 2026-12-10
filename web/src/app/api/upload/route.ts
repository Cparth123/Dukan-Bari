import { NextRequest, NextResponse } from 'next/server';
import { BACKEND_URL, extractAuthToken } from '@/lib/serverBackend';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = (formData.get('file') || formData.get('image')) as File | null;
    const folder = (formData.get('folder') as string) || 'dukan-bari';
    const token = extractAuthToken(request);

    if (!file) {
      return NextResponse.json({ success: false, error: 'No file provided' }, { status: 400 });
    }

    const isVideo = file.type?.startsWith('video/') || file.name.match(/\.(mp4|mov|avi|mkv|webm)$/i);
    const endpoint = isVideo ? `${BACKEND_URL}/upload/video` : `${BACKEND_URL}/upload/image`;

    const backendFormData = new FormData();
    backendFormData.append('file', file);
    backendFormData.append('folder', folder);

    const headers: Record<string, string> = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: backendFormData,
      cache: 'no-store',
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok || !data.success) {
      return NextResponse.json(
        { success: false, error: data.error || 'Upload failed' },
        { status: res.status || 500 }
      );
    }

    return NextResponse.json({
      success: true,
      url: data.url,
      secure_url: data.url,
      public_id: data.public_id,
      format: data.format,
      resource_type: data.resource_type,
    });
  } catch (err: any) {
    console.error('[API /api/upload] Error:', err.message);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
