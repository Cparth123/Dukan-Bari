import { NextResponse } from 'next/server';
import { BACKEND_URL } from '@/lib/serverBackend';

export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json({ success: true, message: 'Signup API endpoint is active via Node.js Backend' });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email, password, role, fullName, phoneNumber, storeDetails } = body;

    if (!email || !email.trim()) {
      return NextResponse.json(
        { success: false, error: 'Email address is required.' },
        { status: 400 }
      );
    }

    if (!password || password.length < 4) {
      return NextResponse.json(
        { success: false, error: 'Password must be at least 4 characters long' },
        { status: 400 }
      );
    }

    const assignedRole = role === 'shop_owner' || role === 'dukandar' ? 'dukandar' : 'customer';

    // Map payload for Backend Register endpoint
    const backendPayload: any = {
      email: email ? email.toLowerCase().trim() : undefined,
      phone: phoneNumber ? phoneNumber.replace(/[^0-9]/g, '') : undefined,
      password: password,
      full_name: fullName || 'Dukan Bari User',
      role: assignedRole,
    };

    if (assignedRole === 'dukandar' && storeDetails) {
      backendPayload.store_name = storeDetails.storeName || `${fullName}'s Store`;
      backendPayload.category = storeDetails.category || 'General Store';
      backendPayload.address = storeDetails.address || storeDetails.city || 'Surat';
    }

    const backendRes = await fetch(`${BACKEND_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(backendPayload),
      cache: 'no-store',
    });

    const data = await backendRes.json().catch(() => ({}));

    if (!backendRes.ok || !data.success) {
      return NextResponse.json(
        { success: false, error: data.error || 'Registration failed' },
        { status: backendRes.status || 400 }
      );
    }

    const user = data.user;
    const store = data.store;
    const normalizedRole = user.role === 'dukandar' ? 'shop_owner' : user.role;

    return NextResponse.json({
      success: true,
      token: data.token,
      user: {
        id: user.id,
        email: user.email,
        phone_number: user.phone || phoneNumber,
        full_name: user.full_name,
        role: normalizedRole,
        store_id: store?.id || undefined,
        avatar_url: user.avatar_url,
      },
      store: store || null,
    });
  } catch (err: any) {
    console.error('[API /api/auth/signup] Error:', err.message);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
