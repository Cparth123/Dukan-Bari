import { NextResponse } from 'next/server';
import { forwardToBackend } from '@/lib/serverBackend';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  return forwardToBackend('/auth/admin/subscriptions', {
    method: 'GET',
    request,
  });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { userId, action = 'activate', plan, transaction_ref, reason } = body || {};
    if (!userId) {
      return NextResponse.json({ success: false, error: 'userId is required' }, { status: 400 });
    }
    if (action === 'deactivate') {
      return forwardToBackend(`/auth/admin/subscriptions/${encodeURIComponent(userId)}/deactivate`, {
        method: 'POST',
        body: { reason },
        request,
      });
    }
    return forwardToBackend(`/auth/admin/subscriptions/${encodeURIComponent(userId)}/activate`, {
      method: 'POST',
      body: { plan, transaction_ref },
      request,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message || 'Invalid request' }, { status: 400 });
  }
}
