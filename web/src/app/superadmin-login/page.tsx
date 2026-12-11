'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ShieldCheck, Lock, Mail, ArrowRight, AlertCircle, KeyRound, CheckCircle2, ArrowLeft } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export default function SuperadminLoginPage() {
  const router = useRouter();
  const { signInSuperadmin } = useAuth();

  const [email, setEmail] = useState('parthchauhan417418@gmail.com');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const { error: loginError } = await signInSuperadmin(email.trim(), password);
      if (loginError) {
        setError(loginError.message || 'Invalid Superadmin credentials.');
        setLoading(false);
        return;
      }

      setSuccess(true);
      setTimeout(() => {
        router.push('/admin');
      }, 650);
    } catch (err: any) {
      setError(err?.message || 'Superadmin authentication failed');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#1A1918] flex items-center justify-center p-4 relative">
      {/* Subtle Classical Architectural Texture */}
      <div
        className="absolute inset-0 pointer-events-none opacity-40"
        style={{
          backgroundImage: 'radial-gradient(#D8D3C8 1px, transparent 1px)',
          backgroundSize: '24px 24px',
        }}
      />

      <div className="w-full max-w-md relative z-10">
        {/* Classical Crest Header */}
        <div className="text-center mb-7">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-white border border-[#E4DFD4] shadow-sm text-[#8B1E24] mb-4">
            <ShieldCheck className="w-7 h-7" />
          </div>
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#8B6F3D] mb-1">
            LocalSetu Governance
          </p>
          <h1 className="font-serif text-3xl font-bold text-[#1A1918] tracking-tight">
            Superadmin Gateway
          </h1>
          <p className="text-xs text-[#6E6A63] mt-1.5 flex items-center justify-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-[#8B1E24]" />
            <span>Restricted Executive Administration Access</span>
          </p>
        </div>

        {/* Crisp Pure White Classical Card */}
        <div className="bg-white border border-[#E5E0D5] rounded-2xl p-6 sm:p-8 shadow-[0_14px_40px_-15px_rgba(26,25,24,0.12)]">
          <div className="mb-6 p-3.5 rounded-xl bg-[#FBF9F4] border border-[#EAE4D7] flex items-center gap-2.5 text-xs text-[#59554E]">
            <KeyRound className="w-4 h-4 text-[#8B6F3D] flex-shrink-0" />
            <span>Authorized superadmin credentials required. All governance actions are audited.</span>
          </div>

          {error && (
            <div className="mb-5 p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] flex items-center gap-2.5 text-xs text-[#991B1B] font-medium">
              <AlertCircle className="w-4 h-4 text-[#DC2626] flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="mb-5 p-3.5 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] flex items-center gap-2.5 text-xs text-[#065F46] font-medium">
              <CheckCircle2 className="w-4 h-4 text-[#059669] flex-shrink-0" />
              <span>Authorized! Opening Executive Console...</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-[11px] font-bold text-[#4B4843] mb-1.5 uppercase tracking-wider">
                Superadmin Email
              </label>
              <div className="relative">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="superadmin@domain.com"
                  className="w-full bg-[#FAFAF8] border border-[#DDD7CB] focus:border-[#1A1918] focus:bg-white focus:ring-1 focus:ring-[#1A1918] text-[#1A1918] text-sm rounded-xl px-4 py-2.5 pl-10 placeholder-[#A59F95] transition-all outline-none"
                />
                <Mail className="w-4 h-4 text-[#8D877D] absolute left-3.5 top-3" />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[#4B4843] mb-1.5 uppercase tracking-wider">
                Security Password
              </label>
              <div className="relative">
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full bg-[#FAFAF8] border border-[#DDD7CB] focus:border-[#1A1918] focus:bg-white focus:ring-1 focus:ring-[#1A1918] text-[#1A1918] text-sm rounded-xl px-4 py-2.5 pl-10 placeholder-[#A59F95] transition-all outline-none"
                />
                <Lock className="w-4 h-4 text-[#8D877D] absolute left-3.5 top-3" />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || success}
              className="w-full mt-2 py-3 px-4 rounded-xl bg-[#1A1918] hover:bg-[#8B1E24] text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <span>Verify &amp; Unlock Console</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <div className="mt-5 pt-4 border-t border-[#EFECE4] flex items-center justify-between text-xs text-[#6E6A63]">
            <Link href="/explore" className="inline-flex items-center gap-1 hover:text-[#1A1918] font-medium">
              <ArrowLeft className="w-3.5 h-3.5" /> Marketplace
            </Link>
            <span className="font-mono text-[11px] text-[#8D877D]">LocalSetu Executive Auth</span>
          </div>
        </div>
      </div>
    </div>
  );
}
