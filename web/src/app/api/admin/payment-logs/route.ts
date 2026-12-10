import { forwardToBackend } from '@/lib/serverBackend';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  return forwardToBackend('/auth/admin/payment-logs', {
    method: 'GET',
    request,
  });
}
