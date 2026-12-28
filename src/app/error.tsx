'use client';

import Link from 'next/link';
import { useEffect } from 'react';

interface GlobalErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function GlobalError({ error, reset }: GlobalErrorProps) {
  useEffect(() => {
    // Log unexpected runtime errors for debugging without leaking stack traces to users
    console.error('Showroom runtime error:', error);
  }, [error]);

  return (
    <main className="flex min-h-screen w-full items-center justify-center bg-[#121417] px-4 py-12 text-[#F2EFE9]">
      <div className="lurik-surface w-full max-w-md rounded-3xl border border-white/10 bg-[#1B1E23]/95 p-8 text-center shadow-2xl backdrop-blur-xl">
        <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#9A9DA0]">
          Atelier · Error Boundary
        </p>
        <h1 className="font-display mt-2 text-2xl font-semibold tracking-tight">
          Terjadi Gangguan Sementara
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-[#9A9DA0]">
          Halaman mengalami kendala tak terduga saat dimuat. Silakan coba muat ulang atau kembali
          ke showroom utama.
        </p>

        {error.digest && (
          <p className="mt-4 font-mono text-[10px] uppercase tracking-wider text-[#9A9DA0]">
            Referensi: {error.digest}
          </p>
        )}

        <div className="mt-6 flex items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={reset}
            className="rounded-xl bg-[#EDEAE3] px-5 py-2.5 text-xs font-semibold text-[#121417] transition-colors hover:bg-white"
          >
            Coba Lagi
          </button>
          <Link
            href="/"
            className="rounded-xl border border-white/15 bg-white/5 px-5 py-2.5 text-xs font-semibold text-[#F2EFE9] transition-colors hover:bg-white/10"
          >
            Beranda
          </Link>
        </div>
      </div>
    </main>
  );
}
