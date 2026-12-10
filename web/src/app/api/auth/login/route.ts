import { NextResponse } from 'next/server';
import { BACKEND_URL } from '@/lib/serverBackend';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { emailOrPhone, email, phone, password, targetRole } = body;

    const identifier = (emailOrPhone || email || phone || '').trim();
    if (!identifier || !password) {
      return NextResponse.json(
        { success: false, error: 'Please enter both your email/phone and password.' },
        { status: 400 }
      );
    }

    // Determine if email or phone
    const isEmail = identifier.includes('@');
    const payload: { email?: string; phone?: string; password?: string } = {
      password,
    };

    if (isEmail) {
      payload.email = identifier.toLowerCase();
    } else {
      payload.phone = identifier.replace(/[^0-9]/g, '');
    }

    // Call Central Node.js Backend API
    const backendRes = await fetch(`${BACKEND_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      cache: 'no-store',
    });

    const data = await backendRes.json().catch(() => ({}));

    if (!backendRes.ok || !data.success) {
      return NextResponse.json(
        {
          success: false,
          error: data.error || 'Invalid credentials. Please verify your email/phone and password.',
        },
        { status: backendRes.status || 401 }
      );
    }

    const user = data.user;
    const store = data.store;

    // Normalizing role for web client compatibility (dukandar <-> shop_owner)
    const normalizedRole = user.role === 'dukandar' ? 'shop_owner' : user.role || targetRole || 'customer';

    return NextResponse.json({
      success: true,
      token: data.token,
      user: {
        id: user.id,
        email: user.email,
        phone_number: user.phone || identifier,
        full_name: user.full_name || 'Dukan Bari User',
        role: normalizedRole,
        store_id: store?.id || undefined,
        avatar_url: user.avatar_url,
      },
      store: store || null,
    });
  } catch (err: any) {
    console.error('[API /api/auth/login] Error:', err.message);
    return NextResponse.json(
      { success: false, error: 'Authentication service temporarily unavailable: ' + err.message },
      { status: 500 }
    );
  }
}
