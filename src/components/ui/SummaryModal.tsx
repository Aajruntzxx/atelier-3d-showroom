'use client';

import { useEffect, useState } from 'react';
import { useConfiguratorStore } from '@/store/useConfiguratorStore';
import { calculatePriceBreakdown, formatCurrency, formatDelta } from '@/lib/pricing';
import { uploadConfigThumbnail } from '@/lib/supabase/storage';
import type { SavedConfiguration } from '@/types/configurator';

export function SummaryModal() {
  const isOpen = useConfiguratorStore((s) => s.isSummaryModalOpen);
  const setOpen = useConfiguratorStore((s) => s.setSummaryModalOpen);
  const vehicles = useConfiguratorStore((s) => s.vehicles);
  const options = useConfiguratorStore((s) => s.options);
  const activeVehicleId = useConfiguratorStore((s) => s.activeVehicleId);
  const selectedOptions = useConfiguratorStore((s) => s.selectedOptions);
  const customLab = useConfiguratorStore((s) => s.customLab);
  const screenshotFn = useConfiguratorStore((s) => s.screenshotFn);
  const user = useConfiguratorStore((s) => s.user);
  const editingConfigId = useConfiguratorStore((s) => s.editingConfigId);
  const editingConfigTitle = useConfiguratorStore((s) => s.editingConfigTitle);
  const addSavedConfiguration = useConfiguratorStore((s) => s.addSavedConfiguration);
  const updateSavedConfiguration = useConfiguratorStore((s) => s.updateSavedConfiguration);
  const setAuthModalOpen = useConfiguratorStore((s) => s.setAuthModalOpen);
  const showToast = useConfiguratorStore((s) => s.showToast);

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isOpen && screenshotFn) {
      setPreviewUrl(screenshotFn());
    } else if (!isOpen) {
      setPreviewUrl(null);
      setCopied(false);
    }
  }, [isOpen, screenshotFn]);

  if (!isOpen) return null;

  const activeVehicle = vehicles.find((v) => v.id === activeVehicleId) ?? vehicles[0];
  if (!activeVehicle) return null;

  const breakdown = calculatePriceBreakdown(activeVehicle, selectedOptions, options);

  const handleDownload = () => {
    if (!previewUrl) return;
    const link = document.createElement('a');
    link.href = previewUrl;
    link.download = `${activeVehicle.slug}-build-sheet.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    showToast('Foto build sheet berhasil diunduh', 'success');
  };

  const handleCopySpec = async () => {
    const lines = [
      `${activeVehicle.name} (${activeVehicle.year}) — ${formatCurrency(breakdown.totalPrice)}`,
      `Harga Dasar: ${formatCurrency(breakdown.basePrice)}`,
      ...breakdown.items.map((i) => `- ${i.label}: ${i.optionName} (${formatDelta(i.amount)})`),
    ];
    if (typeof window !== 'undefined') {
      lines.push(`Link: ${window.location.origin}/`);
    }
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      showToast('Spesifikasi disalin ke clipboard', 'success');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast('Tidak dapat menyalin spesifikasi', 'error');
    }
  };

  const handleSave = async () => {
    if (!user) {
      setOpen(false);
      setAuthModalOpen(true);
      showToast('Silakan masuk untuk menyimpan konfigurasi ke Supabase', 'info');
      return;
    }

    const isUpdating = Boolean(editingConfigId);
    const title =
      isUpdating && editingConfigTitle ? editingConfigTitle : `${activeVehicle.name} Spec`;

    setSaving(true);
    try {
      const thumbnailUrl = await uploadConfigThumbnail(user.id, previewUrl);

      const endpoint = isUpdating
        ? `/api/configurations/${editingConfigId}`
        : '/api/configurations';
      const res = await fetch(endpoint, {
        method: isUpdating ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          vehicle_id: activeVehicle.id,
          title,
          selected_options: {
            ...selectedOptions,
            custom_lab: customLab,
          },
          thumbnail_url: thumbnailUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan konfigurasi');
      const saved = data.configuration as SavedConfiguration;
      if (isUpdating) {
        updateSavedConfiguration(saved);
        showToast(`"${title}" berhasil diperbarui`, 'success');
      } else {
        addSavedConfiguration(saved);
        showToast(`"${title}" tersimpan di Garage`, 'success');
      }
      setOpen(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/75 backdrop-blur-md"
        onClick={() => setOpen(false)}
      />
      <div className="lurik-surface relative z-10 w-full max-w-2xl overflow-hidden rounded-3xl border border-white/10 bg-[#1B1E23]/95 text-[#F2EFE9] shadow-2xl backdrop-blur-xl">
        <div className="flex items-center justify-between px-6 py-4">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#9A9DA0]">
              Ringkasan Konfigurasi
            </p>
            <h2 className="font-display text-lg font-semibold">{activeVehicle.name}</h2>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Tutup ringkasan"
            className="rounded-full border border-white/15 px-3 py-1.5 text-[11px] font-semibold text-slate-200 hover:bg-white/10"
          >
            Tutup
          </button>
        </div>

        <div className="lurik-divider" />

        <div className="grid gap-6 p-6 md:grid-cols-2">
          <div className="flex flex-col gap-3">
            <div className="aspect-[16/10] w-full overflow-hidden rounded-2xl border border-white/10 bg-[#121417]">
              {previewUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={previewUrl}
                  alt={activeVehicle.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full items-center justify-center text-xs text-[#9A9DA0]">
                  Pratinjau tidak tersedia
                </div>
              )}
            </div>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-2.5">
                <p className="text-[10px] uppercase tracking-wider text-[#9A9DA0]">Tenaga</p>
                <p className="mt-0.5 text-xs font-semibold">
                  {activeVehicle.specs.horsepower} hp
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-2.5">
                <p className="text-[10px] uppercase tracking-wider text-[#9A9DA0]">0–60</p>
                <p className="mt-0.5 text-xs font-semibold">
                  {activeVehicle.specs.acceleration}
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-2.5">
                <p className="text-[10px] uppercase tracking-wider text-[#9A9DA0]">Puncak</p>
                <p className="mt-0.5 text-xs font-semibold">
                  {activeVehicle.specs.topSpeed ?? '—'}
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleDownload}
                disabled={!previewUrl}
                className="flex-1 rounded-xl border border-white/15 bg-white/5 px-3 py-2.5 text-xs font-semibold hover:bg-white/10 disabled:opacity-40"
              >
                Unduh PNG
              </button>
              <button
                type="button"
                onClick={() => void handleCopySpec()}
                className="flex-1 rounded-xl border border-white/15 bg-white/5 px-3 py-2.5 text-xs font-semibold hover:bg-white/10"
              >
                {copied ? 'Tersalin' : 'Salin Spec'}
              </button>
            </div>
          </div>

          <div className="flex flex-col justify-between">
            <div className="max-h-72 space-y-2 overflow-y-auto pr-1 text-xs showroom-scroll">
              <div className="flex justify-between border-b border-white/10 pb-2">
                <span className="text-[#9A9DA0]">Harga Dasar</span>
                <span className="font-mono font-semibold">
                  {formatCurrency(breakdown.basePrice)}
                </span>
              </div>
              {breakdown.items.map((item) => (
                <div key={item.category} className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-[#9A9DA0]">
                      {item.label}
                    </p>
                    <p className="font-medium text-[#F2EFE9]">{item.optionName}</p>
                  </div>
                  <span className="font-mono text-[#9A9DA0]">{formatDelta(item.amount)}</span>
                </div>
              ))}
            </div>

            <div className="mt-5 border-t border-white/10 pt-4">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#9A9DA0]">
                  Total Harga
                </span>
                <span className="font-display whitespace-nowrap font-mono text-lg font-bold text-[#F2EFE9] sm:text-xl">
                  {formatCurrency(breakdown.totalPrice)}
                </span>
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSave()}
                className="mt-4 w-full rounded-xl bg-[#EDEAE3] px-4 py-2.5 text-xs font-semibold tracking-[0.06em] text-[#121417] transition-colors hover:bg-white disabled:opacity-50"
              >
                {saving
                  ? 'Menyimpan...'
                  : editingConfigId
                  ? 'Perbarui Konfigurasi'
                  : user
                  ? 'Simpan Konfigurasi'
                  : 'Masuk untuk Menyimpan'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
