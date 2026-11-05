import { NextResponse } from 'next/server';
import { supabaseAdmin, supabase } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

function resolveAuthEmail(identifier?: string, phoneFallback?: string) {
  const raw = (identifier || '').trim();
  if (raw.includes('@')) {
    const [local, domain] = raw.split('@');
    const cleanLocal = local.replace(/[^a-zA-Z0-9._-]/g, '') || 'user';
    const cleanDomain = (domain || '').toLowerCase().trim();
    const blockedDomains = ['test.com', 'example.com', 'temp.com', 'sample.com', 'dukanbari.com', 'localhost'];
    if (!cleanDomain || blockedDomains.includes(cleanDomain) || !cleanDomain.includes('.')) {
      return `dukanbari.${cleanLocal}@gmail.com`;
    }
    return `${cleanLocal}@${cleanDomain}`;
  }
  const cleanPhone = (phoneFallback || raw).replace(/[^0-9]/g, '');
  const phoneToken = cleanPhone.length >= 10 ? cleanPhone.slice(-10) : cleanPhone || Math.floor(1000000000 + Math.random() * 9000000000).toString();
  return `dukanbari.phone.${phoneToken}@gmail.com`;
}

export async function POST(request: Request) {
  try {
    const { emailOrPhone, password, targetRole } = await request.json();

    if (!emailOrPhone || !password) {
      return NextResponse.json(
        { success: false, error: 'Please enter both your email/phone and password.' },
        { status: 400 }
      );
    }

    const trimmedIdentifier = (emailOrPhone || '').trim();
    const resolvedEmail = resolveAuthEmail(trimmedIdentifier, trimmedIdentifier);

    // 1. Authenticate with resolved email
    let { data: signInData, error: signInErr } = await supabase.auth.signInWithPassword({
      email: resolvedEmail,
      password: password,
    });

    // 2. If user passed raw email and it differs, try raw email directly
    if (signInErr && trimmedIdentifier.includes('@') && trimmedIdentifier !== resolvedEmail) {
      const rawTry = await supabase.auth.signInWithPassword({
        email: trimmedIdentifier,
        password: password,
      });
      if (!rawTry.error) {
        signInData = rawTry.data;
        signInErr = null;
      }
    }

    // 3. If authentication failed, return 401 with clear error message (do NOT overwrite passwords)
    if (signInErr || !signInData?.user) {
      return NextResponse.json(
        { success: false, error: 'Invalid email/phone or password. Please verify your credentials and try again.' },
        { status: 401 }
      );
    }

    const authUser = signInData.user;
    const session = signInData.session;

    // 4. Ensure profile exists in public.users
    const cleanPhone = (emailOrPhone || '').replace(/[^0-9]/g, '') || '9876543210';
    let role = authUser.user_metadata?.role || targetRole || 'customer';

    const { data: dbUser } = await supabaseAdmin
      .from('users')
      .select('id, full_name, role, phone_number')
      .eq('id', authUser.id)
      .maybeSingle();

    let fullName = dbUser?.full_name || authUser.user_metadata?.full_name || 'Dukan Bari User';
    if (dbUser?.role) {
      role = dbUser.role;
    } else {
      // Upsert profile in public.users
      await supabaseAdmin.from('users').upsert({
        id: authUser.id,
        email: authUser.email || resolvedEmail,
        phone_number: cleanPhone,
        full_name: fullName,
        role: role
      }, { onConflict: 'id' });
    }

    // 5. If shop owner, fetch store ID
    let storeId: string | undefined;
    if (role === 'shop_owner') {
      const { data: existingStore } = await supabaseAdmin
        .from('stores')
        .select('id')
        .eq('owner_id', authUser.id)
        .maybeSingle();

      if (existingStore) {
        storeId = existingStore.id;
      }
    }

    return NextResponse.json({
      success: true,
      token: session?.access_token || `token_${authUser.id}`,
      session: session,
      user: {
        id: authUser.id,
        email: authUser.email,
        full_name: fullName,
        phone_number: cleanPhone,
        role: role,
        store_id: storeId
      }
    });
  } catch (err: any) {
    console.error('Login error:', err);
    return NextResponse.json(
      { success: false, error: err.message || 'Authentication error' },
      { status: 500 }
    );
  }
}
