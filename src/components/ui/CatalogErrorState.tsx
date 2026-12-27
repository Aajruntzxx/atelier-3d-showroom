'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { CatalogErrorInfo } from '@/types/configurator';

interface CatalogErrorStateProps {
  error: CatalogErrorInfo;
}

export function CatalogErrorState({ error }: CatalogErrorStateProps) {
  const router = useRouter();
  const [retrying, setRetrying] = useState(false);

  const handleRetry = () => {
    setRetrying(true);
    router.refresh();
    window.setTimeout(() => setRetrying(false), 1200);
  };

  const showSetupSteps = error.code === 'MISSING_ENV' || error.code === 'EMPTY_CATALOG';

  return (
    <main className="flex min-h-screen w-full items-center justify-center bg-[#121417] px-4 py-12 text-[#F2EFE9]">
      <div className="lurik-surface w-full max-w-lg rounded-3xl border border-white/10 bg-[#1B1E23]/95 p-8 shadow-2xl backdrop-blur-xl">
        <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#9A9DA0]">
          Atelier · Supabase Status
        </p>
        <h1 className="font-display mt-2 text-2xl font-semibold tracking-tight">
          {error.title}
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-[#9A9DA0]">{error.message}</p>

        {showSetupSteps && (
          <div className="mt-5 rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-xs leading-relaxed text-[#F2EFE9]/85">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#9A9DA0]">
              Langkah Konfigurasi Singkat
            </p>
            <ol className="mt-2.5 list-decimal space-y-1.5 pl-4">
              <li>
                Salin <code className="rounded bg-black/35 px-1.5 py-0.5">.env.local.example</code>{' '}
                menjadi <code className="rounded bg-black/35 px-1.5 py-0.5">.env.local</code> lalu
                isi <code className="rounded bg-black/35 px-1.5 py-0.5">NEXT_PUBLIC_SUPABASE_URL</code>{' '}
                dan <code className="rounded bg-black/35 px-1.5 py-0.5">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>.
              </li>
              <li>
                Jalankan <code className="rounded bg-black/35 px-1.5 py-0.5">supabase/schema.sql</code>{' '}
                di SQL Editor Supabase.
              </li>
              <li>
                Buat/pastikan bucket publik{' '}
                <code className="rounded bg-black/35 px-1.5 py-0.5">models</code>, unggah file{' '}
                <code className="rounded bg-black/35 px-1.5 py-0.5">bmw-f31.glb</code>, perbarui{' '}
                <code className="rounded bg-black/35 px-1.5 py-0.5">YOUR_PROJECT_REF</code> pada{' '}
                <code className="rounded bg-black/35 px-1.5 py-0.5">supabase/seed.sql</code>, lalu
                jalankan seed tersebut.
              </li>
            </ol>
          </div>
        )}

        <div className="mt-6 flex items-center justify-between gap-3">
          <span className="font-mono text-[10px] uppercase tracking-wider text-[#9A9DA0]">
            Kode: {error.code}
          </span>
          <button
            type="button"
            onClick={handleRetry}
            disabled={retrying}
            className="rounded-xl bg-[#EDEAE3] px-5 py-2.5 text-xs font-semibold text-[#121417] transition-colors hover:bg-white disabled:opacity-60"
          >
            {retrying ? 'Memuat Ulang...' : 'Coba Lagi'}
          </button>
        </div>
      </div>
    </main>
  );
}
