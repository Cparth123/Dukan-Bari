import { NextResponse } from 'next/server';
import { BACKEND_URL, extractAuthToken } from '@/lib/serverBackend';

export const dynamic = 'force-dynamic';

function getCategoryFallbackBanner(category?: string, name?: string): string {
  const text = `${category || ''} ${name || ''}`.toLowerCase();
  if (text.includes('hair') || text.includes('saloon') || text.includes('salon') || text.includes('barber')) {
    return '/hero-dukandar.jpg';
  }
  if (text.includes('advocate') || text.includes('legal') || text.includes('law')) {
    return '/advocate-office.jpg';
  }
  if (text.includes('pharma') || text.includes('chemist') || text.includes('medic')) {
    return '/apollo-pharmacy.jpg';
  }
  if (text.includes('restaurant') || text.includes('dhaba') || text.includes('food')) {
    return '/punjab-dhaba.jpg';
  }
  return '/gupta-store.jpg';
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    const ownerId = searchParams.get('owner_id');

    let store: any = null;

    // 1. If ID provided, try fetching by ID
    if (id && id !== 'my-store' && id !== 'store-1') {
      const res = await fetch(`${BACKEND_URL}/stores/${id}`, { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (data.success && data.store) store = data.store;
      }
    }

    // 2. If not found or ownerId, query backend stores
    if (!store) {
      const url = ownerId
        ? `${BACKEND_URL}/stores?owner_id=${encodeURIComponent(ownerId)}`
        : `${BACKEND_URL}/stores`;
      const res = await fetch(url, { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        const stores = data.stores || [];
        if (ownerId) {
          store = stores.find((s: any) => s.owner_id === ownerId) || (stores.length > 0 ? stores[0] : null);
        } else if (id && id !== 'my-store') {
          store = stores.find((s: any) => s.id === id || (s.name || '').toLowerCase().includes(id.toLowerCase()));
        } else if (stores.length > 0) {
          store = stores[0];
        }
      }
    }

    if (!store) {
      return NextResponse.json({ success: true, store: null, products: [] });
    }

    // Enrich aliases
    const enrichedStore = {
      ...store,
      store_name: store.store_name || store.name,
      name: store.name || store.store_name,
      address_line: store.address_line || store.address,
      address: store.address || store.address_line,
      phone_contact: store.phone_contact || store.phone,
      phone: store.phone || store.phone_contact,
      banner_url: store.banner_url || getCategoryFallbackBanner(store.category, store.name),
    };

    // Fetch products for this store
    let products: any[] = [];
    try {
      const prodRes = await fetch(`${BACKEND_URL}/products/store/${enrichedStore.id}`, { cache: 'no-store' });
      if (prodRes.ok) {
        const prodData = await prodRes.json();
        if (prodData.success) {
          products = (prodData.products || []).map((p: any) => ({
            ...p,
            is_in_stock: p.is_in_stock ?? p.in_stock ?? true,
            in_stock: p.in_stock ?? p.is_in_stock ?? true,
            discount_price: p.discount_price ?? p.sale_price,
            sale_price: p.sale_price ?? p.discount_price,
          }));
        }
      }
    } catch (pErr) {
      console.warn('Products fetch warning:', pErr);
    }

    return NextResponse.json({
      success: true,
      store: enrichedStore,
      products,
    });
  } catch (err: any) {
    console.error('[API /api/store] Error:', err.message);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const token = extractAuthToken(request);

    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    // If store ID provided, route to update (PUT)
    if (body.id) {
      const res = await fetch(`${BACKEND_URL}/stores/${body.id}`, {
        method: 'PUT',
        headers,
        body: JSON.stringify(body),
        cache: 'no-store',
      });
      const data = await res.json().catch(() => ({}));
      return NextResponse.json(data, { status: res.status });
    }

    const res = await fetch(`${BACKEND_URL}/stores`, {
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
      return NextResponse.json({ success: false, error: 'Store ID is required for updates' }, { status: 400 });
    }

    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await fetch(`${BACKEND_URL}/stores/${id}`, {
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
      return NextResponse.json({ success: false, error: 'Store ID is required for deletion' }, { status: 400 });
    }

    const headers: Record<string, string> = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await fetch(`${BACKEND_URL}/stores/${id}`, {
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
