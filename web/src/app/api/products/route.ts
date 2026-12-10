import { NextResponse } from 'next/server';
import { BACKEND_URL, extractAuthToken } from '@/lib/serverBackend';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const storeId = searchParams.get('store_id');
    const search = searchParams.get('search') || searchParams.get('q');

    let url = `${BACKEND_URL}/products`;
    if (storeId) {
      url = `${BACKEND_URL}/products/store/${storeId}`;
    } else if (search) {
      url = `${BACKEND_URL}/products/search?q=${encodeURIComponent(search)}`;
    }

    const res = await fetch(url, { cache: 'no-store' });
    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      return NextResponse.json({ success: false, error: data.error || 'Failed to fetch products' }, { status: res.status });
    }

    const products = (data.products || []).map((p: any) => ({
      ...p,
      is_in_stock: p.is_in_stock ?? p.in_stock ?? true,
      in_stock: p.in_stock ?? p.is_in_stock ?? true,
      discount_price: p.discount_price ?? p.sale_price,
      sale_price: p.sale_price ?? p.discount_price,
    }));

    return NextResponse.json({ success: true, products });
  } catch (err: any) {
    console.error('[API /api/products] Error:', err.message);
    return NextResponse.json({ success: false, error: err.message, products: [] }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const token = extractAuthToken(request);

    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await fetch(`${BACKEND_URL}/products`, {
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
    const { id, ...updates } = body;
    const token = extractAuthToken(request);

    if (!id) {
      return NextResponse.json({ success: false, error: 'Product ID is required for updates' }, { status: 400 });
    }

    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await fetch(`${BACKEND_URL}/products/${id}`, {
      method: 'PUT',
      headers,
      body: JSON.stringify(updates),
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
      return NextResponse.json({ success: false, error: 'Product ID is required for deletion' }, { status: 400 });
    }

    const headers: Record<string, string> = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await fetch(`${BACKEND_URL}/products/${id}`, {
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
