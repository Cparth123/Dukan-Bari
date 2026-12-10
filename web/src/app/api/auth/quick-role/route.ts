import { NextResponse } from 'next/server';
import { BACKEND_URL } from '@/lib/serverBackend';

export const dynamic = 'force-dynamic';

const DEMO_ACCOUNTS = {
  shop_owner_products: {
    email: 'merchant.products@dukanbari.com',
    password: 'password123',
    role: 'dukandar',
    full_name: 'Gupta General Store',
    phone: '9876543210',
    store_name: 'Gupta General Store',
    category: 'Grocery & Kirana',
    address: 'Shop 14, Main Market, Sector 5, Surat',
  },
  shop_owner_services: {
    email: 'merchant.services@dukanbari.com',
    password: 'password123',
    role: 'dukandar',
    full_name: 'Sharma Legal & CA Advisors',
    phone: '9811002233',
    store_name: 'Sharma Legal & CA Advisors',
    category: 'Advocate & Legal Services',
    address: 'Chamber 204, Lawyers Complex, Surat',
  },
  customer: {
    email: 'customer.shopper@dukanbari.com',
    password: 'password123',
    role: 'customer',
    full_name: 'Rahul Sharma (Local Shopper)',
    phone: '9898001122',
  },
  superadmin: {
    email: 'parthchauhan417418@gmail.com',
    password: 'password123',
    role: 'superadmin',
    full_name: 'Parth Chauhan (Superadmin)',
    phone: '9876543210',
  },
};

export async function POST(request: Request) {
  try {
    const { roleType } = await request.json();
    const config = (DEMO_ACCOUNTS as any)[roleType] || DEMO_ACCOUNTS.customer;

    // Try logging in via backend
    let backendRes = await fetch(`${BACKEND_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: config.email, password: config.password }),
      cache: 'no-store',
    });

    let data = await backendRes.json().catch(() => ({}));

    // If not found, register via backend
    if (!backendRes.ok || !data.success) {
      backendRes = await fetch(`${BACKEND_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config),
        cache: 'no-store',
      });
      data = await backendRes.json().catch(() => ({}));
    }

    const token = data.token || `demo_token_${config.role}_${Date.now()}`;
    const user = data.user || {
      id: `demo_${config.role}`,
      email: config.email,
      full_name: config.full_name,
      phone: config.phone,
      role: config.role,
    };
    const store = data.store || (config.role === 'dukandar' ? { id: 'store-demo-1', name: config.store_name } : null);

    return NextResponse.json({
      success: true,
      token,
      user: {
        id: user.id,
        email: user.email,
        full_name: user.full_name,
        phone_number: user.phone || config.phone,
        role: config.role === 'dukandar' ? 'shop_owner' : config.role,
        store_id: store?.id || undefined,
      },
      store,
    });
  } catch (err: any) {
    console.error('[API /api/auth/quick-role] Error:', err.message);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
