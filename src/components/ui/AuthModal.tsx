'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { useConfiguratorStore } from '@/store/useConfiguratorStore';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';

function formatAuthError(rawMessage: string): string {
  const msg = rawMessage.toLowerCase();
  if (msg.includes('provider is not enabled') || msg.includes('unsupported provider')) {
    return 'Login Google belum diaktifkan di Supabase Dashboard (Authentication → Sign In / Providers → Google).';
  }
  if (msg.includes('redirect') && msg.includes('not allowed')) {
    return 'Redirect URL belum terdaftar di Supabase Dashboard (Authentication → URL Configuration).';
  }
  if (msg.includes('invalid login credentials')) {
    return 'Email atau password salah. Pastikan akun sudah dibuat lewat tab "Daftar" terlebih dahulu.';
  }
  if (msg.includes('email not confirmed')) {
    return 'Email belum dikonfirmasi. Cek kotak masuk/spam email Anda, atau gunakan "Lanjutkan dengan Google".';
  }
  if (msg.includes('user already registered') || msg.includes('already been registered')) {
    return 'Email ini sudah terdaftar. Silakan masuk melalui tab "Masuk" atau "Lanjutkan dengan Google".';
  }
  if (msg.includes('rate limit') || msg.includes('over_email_send_rate_limit')) {
    return 'Batas kirim email tercapai. Gunakan "Lanjutkan dengan Google" untuk masuk langsung tanpa verifikasi email.';
  }
  if (msg.includes('signups not allowed') || msg.includes('signup is disabled')) {
    return 'Pendaftaran email baru sedang dinonaktifkan di Supabase Dashboard.';
  }
  if (msg.includes('invalid email')) {
    return 'Format email tidak valid.';
  }
  if (msg.includes('password should be at least')) {
    return 'Password minimal 6 karakter.';
  }
  if (msg.includes('failed to fetch') || msg.includes('network')) {
    return 'Tidak dapat terhubung ke server Supabase. Periksa koneksi internet dan pastikan project Supabase aktif.';
  }
  return rawMessage;
}

export function AuthModal() {
  const isOpen = useConfiguratorStore((s) => s.isAuthModalOpen);
  const setOpen = useConfiguratorStore((s) => s.setAuthModalOpen);
  const setUser = useConfiguratorStore((s) => s.setUser);
  const showToast = useConfiguratorStore((s) => s.showToast);

  const [tab, setTab] = useState<'signin' | 'signup'>('signin');
  const [showEmailForm, setShowEmailForm] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  if (!isOpen) return null;

  const handleClose = () => {
    setError(null);
    setInfoMessage(null);
    setOpen(false);
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setInfoMessage(null);

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setError('Konfigurasi Supabase belum tersedia. Periksa .env.local lalu restart npm run dev.');
      return;
    }

    setGoogleLoading(true);
    try {
      const redirectTo = `${window.location.origin}/auth/callback`;
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo,
          queryParams: {
            prompt: 'select_account',
          },
        },
      });
      if (oauthError) throw oauthError;
    } catch (err) {
      const raw = err instanceof Error ? err.message : 'Login Google gagal.';
      setError(formatAuthError(raw));
      setGoogleLoading(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setError('Konfigurasi Supabase belum tersedia. Periksa .env.local lalu restart npm run dev.');
      return;
    }

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setError('Masukkan alamat email yang valid.');
      return;
    }

    setLoading(true);
    try {
      if (tab === 'signin') {
        const { data, error: signInError } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (signInError) throw signInError;
        if (data.user) {
          setUser({ id: data.user.id, email: data.user.email ?? cleanEmail });
          showToast('Berhasil masuk ke Atelier', 'success');
          handleClose();
          setPassword('');
        }
      } else {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
        });
        if (signUpError) throw signUpError;
        if (data.user) {
          if (data.session) {
            setUser({ id: data.user.id, email: data.user.email ?? cleanEmail });
            showToast('Akun dibuat dan berhasil masuk', 'success');
            handleClose();
            setPassword('');
          } else {
            setInfoMessage(
              `Akun berhasil dibuat untuk ${cleanEmail}. Silakan cek email (atau folder spam) untuk klik link konfirmasi sebelum masuk.`
            );
            setPassword('');
          }
        }
      }
    } catch (err) {
      const raw = err instanceof Error ? err.message : 'Autentikasi gagal. Coba lagi.';
      setError(formatAuthError(raw));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-md"
        onClick={handleClose}
      />
      <div className="lurik-surface relative z-10 w-full max-w-md overflow-hidden rounded-3xl border border-white/10 bg-[#1B1E23]/95 p-6 text-[#F2EFE9] shadow-2xl backdrop-blur-xl">
        <button
          type="button"
          onClick={handleClose}
          aria-label="Tutup"
          className="absolute right-4 top-4 rounded-full border border-white/15 px-3 py-1 text-[11px] font-semibold text-slate-200 hover:bg-white/10"
        >
          Tutup
        </button>

        <div className="mb-5 pr-14">
          <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#9A9DA0]">
            Akun Atelier
          </p>
          <h2 className="font-display mt-1 text-xl font-semibold">
            Masuk ke Garage Cloud
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[#9A9DA0]">
            Simpan, edit ulang, dan bandingkan konfigurasi mobil Anda dengan aman di Supabase.
          </p>
        </div>

        <div className="space-y-4">
          {/* Primary 1-click Google OAuth CTA */}
          <button
            type="button"
            onClick={() => void handleGoogleSignIn()}
            disabled={googleLoading || loading}
            className="w-full rounded-xl bg-[#EDEAE3] px-4 py-3 text-xs font-semibold tracking-[0.04em] text-[#121417] transition-all hover:bg-white active:scale-[0.99] disabled:opacity-60"
          >
            {googleLoading ? 'Mengarahkan ke Google...' : 'Lanjutkan dengan Google'}
          </button>

          {/* Subtle Toggle for Email/Password Option */}
          <div className="flex items-center gap-3">
            <span className="h-px flex-1 bg-white/10" />
            <button
              type="button"
              onClick={() => {
                setShowEmailForm((prev) => !prev);
                setError(null);
                setInfoMessage(null);
              }}
              className="text-[10px] font-medium uppercase tracking-[0.18em] text-[#9A9DA0] transition-colors hover:text-[#F2EFE9]"
            >
              {showEmailForm ? 'Sembunyikan Email' : 'Atau Gunakan Email'}
            </button>
            <span className="h-px flex-1 bg-white/10" />
          </div>

          {infoMessage && (
            <p className="rounded-xl border border-[#3AA09A]/35 bg-[#3AA09A]/10 px-3 py-2.5 text-xs leading-relaxed text-[#F2EFE9]">
              {infoMessage}
            </p>
          )}

          {error && (
            <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2.5 text-xs leading-relaxed text-rose-200">
              {error}
            </p>
          )}

          {showEmailForm && (
            <form onSubmit={handleSubmit} className="space-y-4 pt-1">
              <div className="grid grid-cols-2 gap-1 rounded-xl bg-white/5 p-1">
                <button
                  type="button"
                  onClick={() => {
                    setTab('signin');
                    setError(null);
                    setInfoMessage(null);
                  }}
                  className={`rounded-lg py-2 text-xs font-semibold transition-colors ${
                    tab === 'signin'
                      ? 'bg-white/15 text-[#F2EFE9]'
                      : 'text-[#9A9DA0] hover:text-[#F2EFE9]'
                  }`}
                >
                  Masuk
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTab('signup');
                    setError(null);
                    setInfoMessage(null);
                  }}
                  className={`rounded-lg py-2 text-xs font-semibold transition-colors ${
                    tab === 'signup'
                      ? 'bg-white/15 text-[#F2EFE9]'
                      : 'text-[#9A9DA0] hover:text-[#F2EFE9]'
                  }`}
                >
                  Daftar
                </button>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-slate-300">
                    Email
                  </label>
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@email.com"
                    className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-xs text-white outline-none focus:border-white/60"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-slate-300">
                    Password
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    autoComplete={tab === 'signin' ? 'current-password' : 'new-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-xs text-white outline-none focus:border-white/60"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || googleLoading}
                className="w-full rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-semibold tracking-wider text-[#F2EFE9] transition-colors hover:bg-white/15 disabled:opacity-50"
              >
                {loading ? 'Memproses...' : tab === 'signin' ? 'Masuk dengan Email' : 'Daftar Akun'}
              </button>
            </form>
          )}

          <p className="text-center text-[10px] leading-relaxed text-[#9A9DA0]">
            Eksplorasi 3D, kustomisasi, test knalpot, dan perbandingan model tetap bebas tanpa login.{' '}
            <Link
              href="/privacy"
              onClick={handleClose}
              className="underline underline-offset-2 hover:text-[#F2EFE9]"
            >
              Kebijakan Privasi
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
