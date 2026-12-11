import { NextResponse } from 'next/server';
import { forwardToBackend } from '@/lib/serverBackend';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const role = url.searchParams.get('role');
  const query = role ? `?role=${encodeURIComponent(role)}` : '';
  return forwardToBackend(`/auth/admin/users${query}`, {
    method: 'GET',
    request,
  });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { userId, action = 'deactivate', reason } = body || {};
    if (!userId) {
      return NextResponse.json({ success: false, error: 'userId is required' }, { status: 400 });
    }
    const cleanAction = action === 'activate' ? 'activate' : 'deactivate';
    return forwardToBackend(`/auth/admin/users/${encodeURIComponent(userId)}/${cleanAction}`, {
      method: 'POST',
      body: { reason },
      request,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message || 'Invalid request' }, { status: 400 });
  }
}
