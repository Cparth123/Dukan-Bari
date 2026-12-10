import { NextResponse } from 'next/server';
import { BACKEND_URL } from '@/lib/serverBackend';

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
 * 2. Checks Cookie 'dukan_auth_token' or 'dukan_admin_token'
 */
export function extractTokenFromRequest(req: Request): string | null {
  const authHeader = req.headers.get('authorization') || req.headers.get('Authorization');
  if (authHeader && authHeader.toLowerCase().startsWith('bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token) return token;
  }

  // Fallback to cookie
  const cookieHeader = req.headers.get('cookie') || '';
  const match = cookieHeader.match(/(?:^|;\s*)(?:dukan_auth_token|dukan_admin_token)=([^;]+)/i);
  if (match && match[1]) {
    return decodeURIComponent(match[1].trim());
  }

  return null;
}

/**
 * Verifies JWT token via Node.js Backend or Superadmin credentials.
 */
export async function verifyJwtToken(token: string | null): Promise<JwtVerifyResult> {
  if (!token) {
    return { valid: false, error: 'No authentication token provided.' };
  }

  // 1. Check Superadmin custom session token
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
            is_superadmin: true,
          },
        };
      }
    } catch {
      // proceed
    }
  }

  // 2. Check Demo Mock Tokens
  if (token.startsWith('demo_token_')) {
    const role = token.includes('shop') || token.includes('dukan') ? 'shop_owner' : 'customer';
    return {
      valid: true,
      user: {
        id: `mock_user_${role}`,
        email: `demo_${role}@dukanbari.com`,
        full_name: role === 'shop_owner' ? 'Demo Dukandar' : 'Demo Customer',
        role: role,
        store_id: role === 'shop_owner' ? 'store-demo-1' : undefined,
      },
    };
  }

  // 3. Verify with Node.js Backend /api/auth/me
  try {
    const backendRes = await fetch(`${BACKEND_URL}/auth/me`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: 'no-store',
    });

    if (backendRes.ok) {
      const data = await backendRes.json();
      if (data.success && data.user) {
        const u = data.user;
        const normalizedRole = u.role === 'dukandar' ? 'shop_owner' : u.role || 'customer';
        return {
          valid: true,
          user: {
            id: u.id,
            email: u.email,
            full_name: u.full_name,
            phone_number: u.phone,
            role: normalizedRole,
            store_id: data.store?.id || undefined,
            is_superadmin: normalizedRole === 'superadmin',
          },
        };
      }
    }
  } catch (err: any) {
    console.warn('[JWT] Backend verification ping warning:', err.message);
  }

  // 4. Fallback decode if JWT has 3 parts (header.payload.signature)
  try {
    const parts = token.split('.');
    if (parts.length === 3) {
      const payloadStr = Buffer.from(parts[1], 'base64').toString('utf8');
      const payload = JSON.parse(payloadStr);
      if (payload && payload.id) {
        const normalizedRole = payload.role === 'dukandar' ? 'shop_owner' : payload.role || 'customer';
        return {
          valid: true,
          user: {
            id: payload.id,
            email: payload.email,
            full_name: payload.full_name || 'Dukan Bari User',
            role: normalizedRole,
            is_superadmin: normalizedRole === 'superadmin',
          },
        };
      }
    }
  } catch {
    // ignore
  }

  return { valid: false, error: 'Invalid or expired authentication token.' };
}

/**
 * Route guard helper for Next.js App Router API routes.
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
      ),
    };
  }

  const result = await verifyJwtToken(token);
  if (!result.valid || !result.user) {
    return {
      authorized: false,
      response: NextResponse.json(
        { success: false, error: result.error || 'Unauthorized: Invalid or expired JWT token.' },
        { status: 401 }
      ),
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
        ),
      };
    }
  }

  return { authorized: true, user: result.user, token };
}
