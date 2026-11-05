import { supabaseAdmin, supabase } from '@/lib/supabase';
import { NextResponse } from 'next/server';

export interface VerifiedUser {
  id: string;
  email?: string;
  full_name?: string;
  role?: string;
  phone_number?: string;
  store_id?: string;
  is_superadmin?: boolean;
}

export interface JwtVerifyResult {
  valid: boolean;
  user?: VerifiedUser;
  error?: string;
}

/**
 * Extracts JWT token from Request:
 * 1. Checks 'Authorization: Bearer <token>' header
 * 2. Checks Cookie 'dukan_auth_token' or 'sb-access-token'
 */
export function extractTokenFromRequest(req: Request): string | null {
  const authHeader = req.headers.get('authorization') || req.headers.get('Authorization');
  if (authHeader && authHeader.toLowerCase().startsWith('bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token) return token;
  }

  // Fallback to cookie
  const cookieHeader = req.headers.get('cookie') || '';
  const match = cookieHeader.match(/(?:^|;\s*)(?:dukan_auth_token|sb-access-token|dukan_admin_token)=([^;]+)/i);
  if (match && match[1]) {
    return decodeURIComponent(match[1].trim());
  }

  return null;
}

/**
 * Verifies JWT token via Supabase Auth or Superadmin token verification.
 */
export async function verifyJwtToken(token: string | null): Promise<JwtVerifyResult> {
  if (!token) {
    return { valid: false, error: 'No authentication token provided.' };
  }

  // Check Superadmin custom session token
  if (token.startsWith('admin_token_')) {
    try {
      const base64Part = token.replace('admin_token_', '');
      const decoded = Buffer.from(base64Part, 'base64').toString('utf8');
      const [email] = decoded.split(':');
      const expectedEmail = (process.env.SUPERADMIN_EMAIL || 'parthchauhan417418@gmail.com').toLowerCase();

      if (email.toLowerCase() === expectedEmail) {
        return {
          valid: true,
          user: {
            id: 'superadmin_parth_root',
            email: expectedEmail,
            full_name: 'Parth Chauhan (Superadmin)',
            role: 'superadmin',
            is_superadmin: true
          }
        };
      }
    } catch {
      // Invalid format, proceed to supabase check
    }
  }

  // Supabase Auth JWT verification
  try {
    const { data, error } = await supabaseAdmin.auth.getUser(token);
    if (error || !data?.user) {
      return { valid: false, error: error?.message || 'Invalid or expired session token.' };
    }

    const authUser = data.user;

    // Hydrate public profile
    const { data: dbUser } = await supabaseAdmin
      .from('users')
      .select('id, full_name, role, phone_number, email')
      .eq('id', authUser.id)
      .maybeSingle();

    let storeId: string | undefined;
    const role = dbUser?.role || authUser.user_metadata?.role || 'customer';

    if (role === 'shop_owner') {
      const { data: store } = await supabaseAdmin
        .from('stores')
        .select('id')
        .eq('owner_id', authUser.id)
        .maybeSingle();
      if (store) storeId = store.id;
    }

    return {
      valid: true,
      user: {
        id: authUser.id,
        email: authUser.email,
        full_name: dbUser?.full_name || authUser.user_metadata?.full_name || 'Dukan Bari User',
        phone_number: dbUser?.phone_number || '',
        role: role,
        store_id: storeId,
        is_superadmin: role === 'superadmin'
      }
    };
  } catch (err: any) {
    return { valid: false, error: err?.message || 'Token verification error.' };
  }
}

/**
 * Route guard helper for Next.js App Router API routes.
 * Usage:
 *   const auth = await requireAuth(req);
 *   if (!auth.authorized) return auth.response;
 *   // Proceed with auth.user
 */
export async function requireAuth(
  req: Request,
  allowedRoles?: string[]
): Promise<
  | { authorized: true; user: VerifiedUser; token: string }
  | { authorized: false; response: NextResponse }
> {
  const token = extractTokenFromRequest(req);
  if (!token) {
    return {
      authorized: false,
      response: NextResponse.json(
        { success: false, error: 'Unauthorized: Missing Authorization header (Bearer token).' },
        { status: 401 }
      )
    };
  }

  const result = await verifyJwtToken(token);
  if (!result.valid || !result.user) {
    return {
      authorized: false,
      response: NextResponse.json(
        { success: false, error: result.error || 'Unauthorized: Invalid or expired JWT token.' },
        { status: 401 }
      )
    };
  }

  // Check role authorization if restricted
  if (allowedRoles && allowedRoles.length > 0) {
    const userRole = result.user.role || 'customer';
    if (!allowedRoles.includes(userRole) && !result.user.is_superadmin) {
      return {
        authorized: false,
        response: NextResponse.json(
          { success: false, error: `Forbidden: Role '${userRole}' cannot perform this action.` },
          { status: 403 }
        )
      };
    }
  }

  return { authorized: true, user: result.user, token };
}

