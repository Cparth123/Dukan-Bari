import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

/**
 * GET /api/auth/me
 * Server-side JWT token verification endpoint.
 * Validates 'Authorization: Bearer <jwt_token>' header and returns user profile.
 */
export async function GET(req: NextRequest) {
  try {
    const authHeader = req.headers.get('authorization') || req.headers.get('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { success: false, error: 'Missing or malformed Authorization header' },
        { status: 401 }
      );
    }

    const token = authHeader.replace(/^Bearer\s+/i, '').trim();
    if (!token) {
      return NextResponse.json(
        { success: false, error: 'Empty token provided' },
        { status: 401 }
      );
    }

    // 1. Verify token with Supabase Auth
    const { data: authData, error: authErr } = await supabaseAdmin.auth.getUser(token);

    if (authErr || !authData?.user) {
      return NextResponse.json(
        { success: false, error: 'Invalid or expired JWT token', details: authErr?.message },
        { status: 401 }
      );
    }

    const user = authData.user;

    // 2. Fetch associated public profile from `users` table
    const { data: profile } = await supabaseAdmin
      .from('users')
      .select('id, full_name, role, phone_number, email')
      .eq('id', user.id)
      .maybeSingle();

    // 3. If shop owner, fetch their store id
    let storeId: string | null = null;
    if (profile?.role === 'shop_owner' || user.user_metadata?.role === 'shop_owner') {
      const { data: store } = await supabaseAdmin
        .from('stores')
        .select('id')
        .eq('owner_id', user.id)
        .maybeSingle();
      if (store) {
        storeId = store.id;
      }
    }

    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        full_name: profile?.full_name || user.user_metadata?.full_name || 'Dukan Bari User',
        phone_number: profile?.phone_number || '',
        role: profile?.role || user.user_metadata?.role || 'customer',
        store_id: storeId
      }
    });
  } catch (err: any) {
    console.error('JWT verification error:', err);
    return NextResponse.json(
      { success: false, error: err.message || 'Token verification failed' },
      { status: 500 }
    );
  }
}
