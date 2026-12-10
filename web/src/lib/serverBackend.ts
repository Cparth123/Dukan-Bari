/**
 * Dukan Bari - Server-Side Backend Forwarder
 * Seamlessly connects Next.js internal API routes to the central Node.js Backend API
 */

import { NextResponse } from 'next/server';

export const BACKEND_URL =
  process.env.BACKEND_URL ||
  process.env.NEXT_PUBLIC_BACKEND_URL ||
  'http://localhost:5000/api';

/**
 * Extract auth token from incoming Next.js request headers or cookies
 */
export function extractAuthToken(request?: Request): string | null {
  if (!request) return null;

  const authHeader = request.headers.get('Authorization') || request.headers.get('authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.substring(7).trim();
  }

  // Check cookies
  const cookieHeader = request.headers.get('cookie') || '';
  const match = cookieHeader.match(/dukan_auth_token=([^;]+)/);
  if (match) {
    return decodeURIComponent(match[1]);
  }

  return null;
}

/**
 * Forward an API request to the central Node.js backend
 */
export async function forwardToBackend(
  endpoint: string,
  options: {
    method?: string;
    body?: any;
    headers?: Record<string, string>;
    request?: Request;
  } = {}
) {
  try {
    const url = `${BACKEND_URL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;
    const method = options.method || 'GET';

    const headers: Record<string, string> = {
      Accept: 'application/json',
      ...(options.headers || {}),
    };

    // Propagate auth token
    const token = extractAuthToken(options.request);
    if (token && !headers['Authorization']) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    let bodyPayload: any = undefined;
    if (options.body !== undefined && method !== 'GET' && method !== 'HEAD') {
      if (typeof options.body === 'string') {
        bodyPayload = options.body;
        if (!headers['Content-Type']) headers['Content-Type'] = 'application/json';
      } else if (options.body instanceof FormData) {
        bodyPayload = options.body;
        // Don't set Content-Type header so fetch handles boundary
      } else {
        bodyPayload = JSON.stringify(options.body);
        if (!headers['Content-Type']) headers['Content-Type'] = 'application/json';
      }
    }

    const res = await fetch(url, {
      method,
      headers,
      body: bodyPayload,
      cache: 'no-store',
    });

    const data = await res.json().catch(() => ({}));
    return NextResponse.json(data, { status: res.status });
  } catch (err: any) {
    console.error(`[ServerBackend] Error connecting to ${endpoint}:`, err.message);
    return NextResponse.json(
      {
        success: false,
        error: `Backend API unavailable (${err.message}). Ensure Node.js server is running on port 5000.`,
      },
      { status: 503 }
    );
  }
}

