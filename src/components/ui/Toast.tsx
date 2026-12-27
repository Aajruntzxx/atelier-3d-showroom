'use client';

import { useEffect } from 'react';
import { useConfiguratorStore } from '@/store/useConfiguratorStore';

export function Toast() {
  const toast = useConfiguratorStore((s) => s.toast);
  const clearToast = useConfiguratorStore((s) => s.clearToast);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => clearToast(), 3000);
    return () => window.clearTimeout(timer);
  }, [toast, clearToast]);

  if (!toast) return null;

  const borderClass =
    toast.type === 'success'
      ? 'border-white/35'
      : toast.type === 'error'
      ? 'border-white/50'
      : 'border-white/20';

  return (
    <div className="pointer-events-none fixed left-1/2 top-20 z-50 -translate-x-1/2 lg:left-[calc(50%-182px)]">
      <div
        className={`rounded-full border bg-[#1B1E23]/95 px-5 py-2 text-xs font-semibold text-[#F2EFE9] shadow-xl backdrop-blur-xl ${borderClass}`}
      >
        {toast.message}
      </div>
    </div>
  );
}
