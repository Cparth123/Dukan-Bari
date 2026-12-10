import { NextResponse } from 'next/server';
import { BACKEND_URL, extractAuthToken } from '@/lib/serverBackend';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const storeId = searchParams.get('store_id');
    const token = extractAuthToken(request);
    const headers: Record<string, string> = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const url = storeId
      ? `${BACKEND_URL}/conversations?store_id=${encodeURIComponent(storeId)}`
      : `${BACKEND_URL}/conversations`;

    const res = await fetch(url, {
      headers,
      cache: 'no-store',
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return NextResponse.json({ success: false, error: data.error || 'Failed to fetch conversations' }, { status: res.status });
    }

    return NextResponse.json({ success: true, conversations: data.conversations || [] });
  } catch (err: any) {
    console.error('[API /api/conversations] Error:', err.message);
    return NextResponse.json({ success: false, error: err.message, conversations: [] }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const token = extractAuthToken(request);

    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await fetch(`${BACKEND_URL}/conversations`, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      cache: 'no-store',
    });

    const data = await res.json().catch(() => ({}));
    return NextResponse.json(data, { status: res.status });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
