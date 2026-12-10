import { NextResponse } from 'next/server';
import { BACKEND_URL, extractAuthToken } from '@/lib/serverBackend';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const storeId = searchParams.get('store_id');

    let url = `${BACKEND_URL}/offers`;
    if (storeId) {
      url = `${BACKEND_URL}/offers/store/${storeId}`;
    }

    const res = await fetch(url, { cache: 'no-store' });
    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      return NextResponse.json({ success: false, error: data.error || 'Failed to fetch offers' }, { status: res.status });
    }

    return NextResponse.json({ success: true, offers: data.offers || [] });
  } catch (err: any) {
    console.error('[API /api/offers] Error:', err.message);
    return NextResponse.json({ success: false, error: err.message, offers: [] }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const token = extractAuthToken(request);

    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await fetch(`${BACKEND_URL}/offers`, {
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

export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const token = extractAuthToken(request);

    const offerId = body.id || body.offer_id;
    if (!offerId) {
      return NextResponse.json({ success: false, error: 'Offer ID is required' }, { status: 400 });
    }

    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await fetch(`${BACKEND_URL}/offers/${offerId}`, {
      method: 'PUT',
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

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    const token = extractAuthToken(request);

    if (!id) {
      return NextResponse.json({ success: false, error: 'Offer ID is required' }, { status: 400 });
    }

    const headers: Record<string, string> = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await fetch(`${BACKEND_URL}/offers/${id}`, {
      method: 'DELETE',
      headers,
      cache: 'no-store',
    });

    const data = await res.json().catch(() => ({}));
    return NextResponse.json(data, { status: res.status });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
