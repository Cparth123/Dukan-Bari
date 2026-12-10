import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json({
    success: true,
    message: 'Supabase has been retired. Dukan Bari is powered by the Node.js + Firebase backend.',
  });
}
