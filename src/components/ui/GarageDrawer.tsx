'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useConfiguratorStore } from '@/store/useConfiguratorStore';
import { formatCurrency } from '@/lib/pricing';

export function GarageDrawer() {
  const isOpen = useConfiguratorStore((s) => s.isGarageOpen);
  const setOpen = useConfiguratorStore((s) => s.setGarageOpen);
  const savedConfigurations = useConfiguratorStore((s) => s.savedConfigurations);
  const editingConfigId = useConfiguratorStore((s) => s.editingConfigId);
  const vehicles = useConfiguratorStore((s) => s.vehicles);
  const options = useConfiguratorStore((s) => s.options);
  const loadConfiguration = useConfiguratorStore((s) => s.loadConfiguration);
  const removeSavedConfiguration = useConfiguratorStore((s) => s.removeSavedConfiguration);
  const user = useConfiguratorStore((s) => s.user);
  const setAuthModalOpen = useConfiguratorStore((s) => s.setAuthModalOpen);
  const showToast = useConfiguratorStore((s) => s.showToast);

  const [deletingId, setDeletingId] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleDelete = async (id: string, title: string) => {
    setDeletingId(id);
    try {
      const res = await fetch(`/api/configurations/${id}`, { method: 'DELETE' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Gagal menghapus konfigurasi');
      }
      removeSavedConfiguration(id);
      showToast(`Menghapus "${title}"`, 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menghapus', 'error');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={() => setOpen(false)}
      />
      <aside className="lurik-surface relative z-10 flex h-full w-full max-w-md flex-col border-l border-white/10 bg-[#1B1E23]/95 text-[#F2EFE9] shadow-2xl backdrop-blur-xl">
        <div className="flex items-center justify-between px-5 py-4">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#9A9DA0]">
              Supabase Garage
            </p>
            <h2 className="font-display text-lg font-semibold">Konfigurasi Tersimpan</h2>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Tutup garage"
            className="rounded-full border border-white/15 px-3 py-1.5 text-[11px] font-semibold text-slate-200 hover:bg-white/10"
          >
            Tutup
          </button>
        </div>

        <div className="lurik-divider" />

        <div className="flex-1 space-y-3 overflow-y-auto p-5 showroom-scroll">
          {!user ? (
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 text-center">
              <p className="text-sm font-semibold">Masuk untuk membuka Garage</p>
              <p className="mt-1 text-xs text-[#9A9DA0]">
                Konfigurasi Anda tersimpan aman di PostgreSQL Supabase dengan Row Level Security.
              </p>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  setAuthModalOpen(true);
                }}
                className="mt-4 rounded-xl bg-[#EDEAE3] px-4 py-2 text-xs font-semibold text-[#121417] hover:bg-white"
              >
                Masuk / Daftar
              </button>
            </div>
          ) : savedConfigurations.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/15 p-8 text-center">
              <p className="text-sm font-medium text-[#F2EFE9]">Belum ada konfigurasi</p>
              <p className="mt-1 text-xs text-[#9A9DA0]">
                Atur mobil pilihan Anda lalu klik &ldquo;Simpan Konfigurasi&rdquo;.
              </p>
            </div>
          ) : (
            savedConfigurations.map((config) => {
              const vehicle =
                config.vehicle ?? vehicles.find((v) => v.id === config.vehicle_id);
              const paintOpt = options.find((o) => o.id === config.selected_options.paint);
              const wheelOpt = options.find((o) => o.id === config.selected_options.wheel);
              const finishOpt = options.find((o) => o.id === config.selected_options.finish);
              const customPaintHex = config.selected_options.custom_lab?.paintHex;
              const isEditing = editingConfigId === config.id;

              return (
                <div
                  key={config.id}
                  className={`overflow-hidden rounded-2xl border transition-colors ${
                    isEditing
                      ? 'border-white/45 bg-white/[0.08]'
                      : 'border-white/10 bg-white/[0.03] hover:border-white/20'
                  }`}
                >
                  {config.thumbnail_url && (
                    <div className="aspect-[16/7] w-full overflow-hidden border-b border-white/10 bg-[#121417]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={config.thumbnail_url}
                        alt={config.title}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  )}

                  <div className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span
                          className="h-9 w-9 shrink-0 rounded-full ring-1 ring-white/20"
                          style={{
                            backgroundColor:
                              customPaintHex ?? paintOpt?.metadata.hex ?? '#b84d32',
                          }}
                        />
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-semibold leading-tight">{config.title}</p>
                            {isEditing && (
                              <span className="rounded-full bg-white/15 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-[#F2EFE9]">
                                Sedang Diedit
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 text-[11px] text-[#9A9DA0]">
                            {vehicle?.name ?? 'Kendaraan'}
                          </p>
                        </div>
                      </div>
                      <span className="font-mono text-sm font-semibold">
                        {formatCurrency(config.total_price)}
                      </span>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-1.5 text-[10px] text-[#9A9DA0]">
                      {paintOpt && (
                        <span className="rounded-full border border-white/10 px-2.5 py-0.5">
                          {customPaintHex ? 'Cat Kustom' : paintOpt.name}
                        </span>
                      )}
                      {finishOpt && (
                        <span className="rounded-full border border-white/10 px-2.5 py-0.5">
                          {finishOpt.name}
                        </span>
                      )}
                      {wheelOpt && (
                        <span className="rounded-full border border-white/10 px-2.5 py-0.5">
                          {wheelOpt.name}
                        </span>
                      )}
                    </div>

                    <div className="mt-3.5 flex items-center gap-2 border-t border-white/5 pt-3">
                      <button
                        type="button"
                        onClick={() => loadConfiguration(config)}
                        className="flex-1 rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs font-semibold text-[#F2EFE9] transition-colors hover:bg-white/15"
                      >
                        {isEditing ? 'Lanjutkan Edit' : 'Edit di 3D'}
                      </button>
                      <button
                        type="button"
                        disabled={deletingId === config.id}
                        onClick={() => void handleDelete(config.id, config.title)}
                        title="Hapus konfigurasi"
                        className="rounded-xl border border-white/15 px-3 py-2 text-xs font-semibold text-slate-300 transition-colors hover:bg-white/10 hover:text-white disabled:opacity-50"
                      >
                        {deletingId === config.id ? '...' : 'Hapus'}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="border-t border-white/10 p-4">
          <Link
            href="/compare"
            onClick={() => setOpen(false)}
            className="flex w-full items-center justify-center rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-white/10"
          >
            Bandingkan Konfigurasi
          </Link>
        </div>
      </aside>
    </div>
  );
}
