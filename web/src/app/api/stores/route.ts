import { NextResponse } from 'next/server';
import { BACKEND_URL } from '@/lib/serverBackend';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category');
    const city = searchParams.get('city');
    const search = searchParams.get('search');
    const userLat = searchParams.get('lat');
    const userLng = searchParams.get('lng');
    const radius = searchParams.get('radius') || '15';

    const q = new URLSearchParams();
    if (userLat) q.set('lat', userLat);
    if (userLng) q.set('lng', userLng);
    if (radius) q.set('radius', radius);
    if (category && category !== 'All' && category !== 'all') q.set('category', category);

    // Call Central Backend API
    const backendRes = await fetch(`${BACKEND_URL}/stores?${q.toString()}`, {
      cache: 'no-store',
    });

    const data = await backendRes.json().catch(() => ({}));

    if (!backendRes.ok || !data.success) {
      return NextResponse.json(
        { success: false, error: data.error || 'Failed to fetch stores', stores: [] },
        { status: backendRes.status || 500 }
      );
    }

    let stores = data.stores || [];

    // Filter by city or search term client-side if provided
    if (city && city !== 'All Cities' && city !== 'all') {
      const cityLower = city.toLowerCase();
      stores = stores.filter((s: any) =>
        (s.city || s.address || '').toLowerCase().includes(cityLower)
      );
    }

    if (search && search.trim()) {
      const term = search.toLowerCase().trim();
      stores = stores.filter((s: any) =>
        (s.name || s.store_name || '').toLowerCase().includes(term) ||
        (s.category || '').toLowerCase().includes(term) ||
        (s.address || s.address_line || '').toLowerCase().includes(term)
      );
    }

    // Enrich with helper UI properties (distanceKm, walkMinutes, dual aliases)
    const enrichedStores = stores.map((store: any, idx: number) => {
      const dist = store.distance_km !== undefined ? Number(store.distance_km) : 0.5 + (idx * 0.3);
      const walkMins = Math.max(1, Math.round(dist * 12));
      const lat = Number(store.latitude !== undefined ? store.latitude : store.lat) || 21.1702;
      const lng = Number(store.longitude !== undefined ? store.longitude : store.lng) || 72.8311;
      const isOpen = Boolean(
        store.isLiveOpen !== undefined
          ? store.isLiveOpen
          : store.is_live_open !== undefined
          ? store.is_live_open
          : false
      );

      return {
        ...store,
        store_name: store.store_name || store.name,
        name: store.name || store.store_name,
        address_line: store.address_line || store.address || '',
        address: store.address || store.address_line || '',
        phone_contact: store.phone_contact || store.phone || '',
        phone: store.phone || store.phone_contact || '',
        distanceKm: dist,
        distance_km: dist,
        walkMinutes: walkMins,
        isLiveOpen: isOpen,
        is_live_open: isOpen,
        lat,
        lng,
        latitude: lat,
        longitude: lng,
        banner_url: store.banner_url || '/gupta-store.jpg',
        verification_status:
          store.verification_status ||
          (store.is_verified === false ? 'pending' : 'verified'),
        is_verified:
          store.verification_status !== undefined
            ? store.verification_status === 'verified'
            : store.is_verified !== false,
        products: store.products || [],
      };
    });

    return NextResponse.json({
      success: true,
      count: enrichedStores.length,
      stores: enrichedStores,
    });
  } catch (err: any) {
    console.error('[API /api/stores] Error:', err.message);
    return NextResponse.json(
      { success: false, error: err.message, stores: [] },
      { status: 500 }
    );
  }
}
