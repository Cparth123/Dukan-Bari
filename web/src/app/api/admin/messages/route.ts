import { NextResponse } from 'next/server';
import { forwardToBackend } from '@/lib/serverBackend';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const recipientId = url.searchParams.get('recipient_id');
  const query = recipientId ? `?recipient_id=${encodeURIComponent(recipientId)}` : '';
  return forwardToBackend(`/auth/admin/messages${query}`, {
    method: 'GET',
    request,
  });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    return forwardToBackend('/auth/admin/messages', {
      method: 'POST',
      body,
      request,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message || 'Invalid request' }, { status: 400 });
  }
}
