import { NextRequest, NextResponse } from 'next/server';
import { extractTokenFromRequest, verifyJwtToken } from '@/lib/jwt';

export const dynamic = 'force-dynamic';

/**
 * GET /api/auth/me
 * Server-side JWT token verification endpoint.
 * Validates 'Authorization: Bearer <jwt_token>' header and returns authenticated user profile.
 */
export async function GET(req: NextRequest) {
  try {
    const token = extractTokenFromRequest(req);
    if (!token) {
      return NextResponse.json(
        { success: false, error: 'Missing or malformed Authorization header' },
        { status: 401 }
      );
    }

    const { valid, user, error } = await verifyJwtToken(token);

    if (!valid || !user) {
      return NextResponse.json(
        { success: false, error: error || 'Invalid or expired JWT token' },
        { status: 401 }
      );
    }

    return NextResponse.json({
      success: true,
      user
    });
  } catch (err: any) {
    console.error('JWT verification error:', err);
    return NextResponse.json(
      { success: false, error: err.message || 'Token verification failed' },
      { status: 500 }
    );
  }
}
