import { NextResponse } from 'next/server';
import { BACKEND_URL, extractAuthToken } from '@/lib/serverBackend';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const token = extractAuthToken(request);
    const lat = searchParams.get('lat');
    const lng = searchParams.get('lng');
    const radius = searchParams.get('radius');
    const category = searchParams.get('category');
    const myOnly = searchParams.get('my');

    let url = `${BACKEND_URL}/enquiries/nearby`;
    if (myOnly && token) {
      url = `${BACKEND_URL}/enquiries/my`;
    } else {
      const q = new URLSearchParams();
      if (lat) q.set('lat', lat);
      if (lng) q.set('lng', lng);
      if (radius) q.set('radius', radius);
      if (category) q.set('category', category);
      url = `${BACKEND_URL}/enquiries/nearby?${q.toString()}`;
    }

    const headers: Record<string, string> = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await fetch(url, { headers, cache: 'no-store' });
    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      return NextResponse.json({ success: false, error: data.error || 'Failed to fetch enquiries' }, { status: res.status });
    }

    return NextResponse.json({ success: true, enquiries: data.enquiries || [] });
  } catch (err: any) {
    console.error('[API /api/enquiries] Error:', err.message);
    return NextResponse.json({ success: false, error: err.message, enquiries: [] }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const token = extractAuthToken(request);

    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    // If this is a bid submission (has enquiry_id or enquiryId)
    if (body.enquiry_id || body.enquiryId) {
      const eId = body.enquiry_id || body.enquiryId;
      const res = await fetch(`${BACKEND_URL}/enquiries/${eId}/bid`, {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
        cache: 'no-store',
      });
      const data = await res.json().catch(() => ({}));
      return NextResponse.json(data, { status: res.status });
    }

    // Otherwise create enquiry
    const res = await fetch(`${BACKEND_URL}/enquiries`, {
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
