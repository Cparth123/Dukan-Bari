import { NextResponse } from 'next/server';
import { BACKEND_URL, extractAuthToken } from '@/lib/serverBackend';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const storeId = searchParams.get('store_id');

    if (!storeId) {
      return NextResponse.json({ success: false, error: 'store_id is required' }, { status: 400 });
    }

    const res = await fetch(`${BACKEND_URL}/reviews/store/${storeId}`, { cache: 'no-store' });
    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      return NextResponse.json({ success: false, error: data.error || 'Failed to fetch reviews' }, { status: res.status });
    }

    return NextResponse.json({
      success: true,
      reviews: data.reviews || [],
      average_rating: data.average_rating || 5.0,
      total_reviews: data.total_reviews || 0,
    });
  } catch (err: any) {
    console.error('[API /api/reviews] Error:', err.message);
    return NextResponse.json({ success: false, error: err.message, reviews: [] }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const token = extractAuthToken(request);

    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await fetch(`${BACKEND_URL}/reviews`, {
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
