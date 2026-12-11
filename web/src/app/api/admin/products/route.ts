import { NextResponse } from 'next/server';
import { forwardToBackend } from '@/lib/serverBackend';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  return forwardToBackend('/auth/admin/products', {
    method: 'GET',
    request,
  });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { productId, action = 'warn', reason } = body || {};
    if (!productId) {
      return NextResponse.json({ success: false, error: 'productId is required' }, { status: 400 });
    }
    return forwardToBackend(`/auth/admin/products/${encodeURIComponent(productId)}/moderate`, {
      method: 'POST',
      body: { action, reason },
      request,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message || 'Invalid request' }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  const url = new URL(request.url);
  const productId = url.searchParams.get('id');
  if (!productId) {
    return NextResponse.json({ success: false, error: 'Product id is required' }, { status: 400 });
  }
  return forwardToBackend(`/auth/admin/products/${encodeURIComponent(productId)}`, {
    method: 'DELETE',
    request,
  });
}
