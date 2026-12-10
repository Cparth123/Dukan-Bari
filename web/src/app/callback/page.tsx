'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Store, Loader2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export default function AuthCallbackPage() {
  const router = useRouter();
  const { profile, role } = useAuth();
  const [status, setStatus] = useState<string>('Verifying credentials...');

  useEffect(() => {
    const handleAuthCallback = async () => {
      try {
        setStatus('Redirecting to your dashboard...');
        const targetRole = role || profile?.role;
        if (targetRole === 'superadmin') {
          router.push('/admin');
        } else if (targetRole === 'shop_owner' || (targetRole as unknown as string) === 'dukandar') {
          router.push('/merchant');
        } else {
          router.push('/explore');
        }
      } catch (err) {
        console.error('OAuth callback handler exception:', err);
        router.push('/login');
      }
    };

    const timer = setTimeout(handleAuthCallback, 800);
    return () => clearTimeout(timer);
  }, [router, profile, role]);

  return (
    <div className="min-h-screen bg-[#f1f3f6] flex flex-col items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl p-8 max-w-sm w-full text-center border border-slate-200">
        <div className="w-14 h-14 rounded-2xl bg-[#2874f0] text-white flex items-center justify-center mx-auto mb-4 shadow-lg shadow-blue-500/30">
          <Store className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-black text-slate-900 mb-1">Dukan Bari</h2>
        <p className="text-xs text-slate-500 mb-6">Connecting account</p>

        <div className="flex items-center justify-center gap-2 text-sm font-bold text-[#2874f0] mb-2">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span>{status}</span>
        </div>
        <p className="text-[11px] text-slate-400">Please wait while we connect your account...</p>
      </div>
    </div>
  );
}
