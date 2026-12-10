import { NextResponse } from 'next/server';
import { BACKEND_URL, extractAuthToken } from '@/lib/serverBackend';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const conversationId = searchParams.get('conversation_id');
    const token = extractAuthToken(request);

    if (!conversationId) {
      return NextResponse.json({ success: false, error: 'conversation_id is required' }, { status: 400 });
    }

    const headers: Record<string, string> = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await fetch(`${BACKEND_URL}/conversations/${conversationId}/messages`, {
      headers,
      cache: 'no-store',
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return NextResponse.json({ success: false, error: data.error || 'Failed to fetch messages' }, { status: res.status });
    }

    const messages = (data.messages || []).map((m: any) => ({
      ...m,
      content: m.content || m.text || '',
      text: m.text || m.content || '',
    }));

    return NextResponse.json({ success: true, messages });
  } catch (err: any) {
    console.error('[API /api/messages] Error:', err.message);
    return NextResponse.json({ success: false, error: err.message, messages: [] }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const token = extractAuthToken(request);
    const conversationId = body.conversation_id || body.conversationId;

    if (!conversationId) {
      return NextResponse.json({ success: false, error: 'conversation_id is required' }, { status: 400 });
    }

    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const payload = {
      text: body.text || body.content || '',
      content: body.content || body.text || '',
      media_url: body.media_url,
      media_type: body.media_type,
    };

    const res = await fetch(`${BACKEND_URL}/conversations/${conversationId}/messages`, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
      cache: 'no-store',
    });

    const data = await res.json().catch(() => ({}));
    return NextResponse.json(data, { status: res.status });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
