'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import type {
  OptionCategory,
  SavedConfiguration,
  Vehicle,
  VehicleOption,
} from '@/types/configurator';
import { formatCurrency, getDefaultSelectionsForOptions } from '@/lib/pricing';

interface CompareViewProps {
  vehicles: Vehicle[];
  options: VehicleOption[];
}

type CompareMode = 'vehicles' | 'saved';

export function CompareView({ vehicles, options }: CompareViewProps) {
  const [compareMode, setCompareMode] = useState<CompareMode>(
    vehicles.length > 1 ? 'vehicles' : 'saved'
  );
  const [savedConfigs, setSavedConfigs] = useState<SavedConfiguration[]>([]);
  const [savedLoading, setSavedLoading] = useState(true);
  const [savedAuthRequired, setSavedAuthRequired] = useState(false);
  const [savedError, setSavedError] = useState<string | null>(null);
  const [leftId, setLeftId] = useState<string>(vehicles[0]?.id ?? '');
  const [rightId, setRightId] = useState<string>(vehicles[1]?.id ?? vehicles[0]?.id ?? '');

  useEffect(() => {
    let cancelled = false;
    const loadSaved = async () => {
      setSavedLoading(true);
      setSavedError(null);
      setSavedAuthRequired(false);
      try {
        const res = await fetch('/api/configurations', { cache: 'no-store' });
        if (cancelled) return;
        if (res.status === 401) {
          setSavedAuthRequired(true);
          setSavedConfigs([]);
          return;
        }
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          setSavedError(data.error || 'Gagal memuat konfigurasi tersimpan dari Supabase.');
          setSavedConfigs([]);
          return;
        }
        const data = await res.json();
        const list = Array.isArray(data.configurations)
          ? (data.configurations as SavedConfiguration[])
          : [];
        setSavedConfigs(list);
        if (vehicles.length <= 1 && list.length > 0) {
          setLeftId(list[0]?.id ?? '');
          setRightId(list[1]?.id ?? list[0]?.id ?? '');
        }
      } catch {
        if (!cancelled) {
          setSavedError('Tidak dapat menghubungi server Supabase.');
          setSavedConfigs([]);
        }
      } finally {
        if (!cancelled) setSavedLoading(false);
      }
    };
    void loadSaved();
    return () => {
      cancelled = true;
    };
  }, [vehicles.length]);

  const handleModeChange = (next: CompareMode) => {
    setCompareMode(next);
    if (next === 'vehicles') {
      setLeftId(vehicles[0]?.id ?? '');
      setRightId(vehicles[1]?.id ?? vehicles[0]?.id ?? '');
    } else {
      setLeftId(savedConfigs[0]?.id ?? '');
      setRightId(savedConfigs[1]?.id ?? savedConfigs[0]?.id ?? '');
    }
  };

  const optionById = useMemo(
    () => new Map(options.map((o) => [o.id, o])),
    [options]
  );

  const resolveEntry = (id: string) => {
    if (compareMode === 'saved') {
      const cfg = savedConfigs.find((c) => c.id === id);
      if (!cfg) return null;
      const vehicle = cfg.vehicle ?? vehicles.find((v) => v.id === cfg.vehicle_id);
      if (!vehicle) return null;
      return {
        title: cfg.title,
        subtitle: vehicle.name,
        vehicle,
        selected: cfg.selected_options,
        customPaintHex: cfg.selected_options.custom_lab?.paintHex ?? null,
        totalPrice: cfg.total_price,
      };
    }

    const vehicle = vehicles.find((v) => v.id === id);
    if (!vehicle) return null;
    return {
      title: vehicle.name,
      subtitle: `${vehicle.brand} · ${vehicle.year}`,
      vehicle,
      selected: getDefaultSelectionsForOptions(options, vehicle.id),
      customPaintHex: null as string | null,
      totalPrice: vehicle.base_price,
    };
  };

  const left = resolveEntry(leftId);
  const right = resolveEntry(rightId);

  const priceDiff = left && right ? right.totalPrice - left.totalPrice : 0;

  const maxHp = Math.max(
    left?.vehicle.specs.horsepower ?? 1,
    right?.vehicle.specs.horsepower ?? 1,
    400
  );

  const specRows: Array<{ label: string; getValue: (v: Vehicle) => string }> = [
    { label: 'Mesin / Powertrain', getValue: (v) => v.specs.engine ?? '—' },
    { label: 'Tenaga (HP)', getValue: (v) => `${v.specs.horsepower} hp` },
    { label: 'Torsi', getValue: (v) => v.specs.torque ?? '—' },
    { label: '0–60 mph', getValue: (v) => v.specs.acceleration },
    { label: 'Kecepatan Puncak', getValue: (v) => v.specs.topSpeed ?? '—' },
    { label: 'Penggerak', getValue: (v) => v.specs.drivetrain },
    { label: 'Transmisi', getValue: (v) => v.specs.transmission ?? '—' },
    { label: 'Berat', getValue: (v) => v.specs.weight ?? '—' },
    { label: 'Estimasi Jarak', getValue: (v) => v.specs.range ?? '—' },
  ];

  const optionCategories: Array<{ key: OptionCategory; label: string }> = [
    { key: 'paint', label: 'Cat Bodi' },
    { key: 'finish', label: 'Finishing Cat' },
    { key: 'trim', label: 'Trim Eksterior' },
    { key: 'tint', label: 'Kaca Film' },
    { key: 'wheel', label: 'Desain Velg' },
    { key: 'caliper', label: 'Kaliper Rem' },
    { key: 'interior_seat', label: 'Jok Interior' },
    { key: 'interior_trim', label: 'Trim Dasbor' },
    { key: 'studio', label: 'Suasana Studio' },
  ];

  return (
    <div className="min-h-screen bg-[#121417] text-[#F2EFE9]">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        {/* Header */}
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6">
          <div>
            <Link
              href="/"
              className="mb-3 inline-flex text-xs font-semibold text-[#9A9DA0] transition-colors hover:text-[#F2EFE9]"
            >
              Kembali ke Showroom
            </Link>
            <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
              Bandingkan Mobil & Konfigurasi
            </h1>
            <p className="mt-1 text-sm text-[#9A9DA0]">
              Perbandingan spesifikasi, paket opsi, dan selisih harga langsung dari Supabase.
            </p>
          </div>

          <div className="inline-flex rounded-full border border-white/10 bg-white/5 p-1">
            <button
              type="button"
              onClick={() => handleModeChange('vehicles')}
              className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                compareMode === 'vehicles'
                  ? 'bg-[#EDEAE3] text-[#121417]'
                  : 'text-[#9A9DA0] hover:text-[#F2EFE9]'
              }`}
            >
              Model ({vehicles.length})
            </button>
            <button
              type="button"
              onClick={() => handleModeChange('saved')}
              className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                compareMode === 'saved'
                  ? 'bg-[#EDEAE3] text-[#121417]'
                  : 'text-[#9A9DA0] hover:text-[#F2EFE9]'
              }`}
            >
              Tersimpan ({savedConfigs.length})
            </button>
          </div>
        </header>

        {compareMode === 'saved' && savedLoading ? (
          <div className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="h-12 animate-pulse rounded-2xl bg-white/5" />
              <div className="h-12 animate-pulse rounded-2xl bg-white/5" />
            </div>
            <div className="h-80 animate-pulse rounded-3xl bg-white/[0.03]" />
          </div>
        ) : compareMode === 'saved' && savedError ? (
          <div className="rounded-3xl border border-rose-500/25 bg-rose-500/5 p-10 text-center">
            <p className="text-base font-semibold">Gagal Memuat Konfigurasi</p>
            <p className="mt-1 text-sm text-[#9A9DA0]">{savedError}</p>
            <Link
              href="/"
              className="mt-5 inline-flex rounded-xl bg-[#EDEAE3] px-5 py-2.5 text-xs font-semibold text-[#121417] hover:bg-white"
            >
              Kembali ke Showroom
            </Link>
          </div>
        ) : compareMode === 'saved' && (savedAuthRequired || savedConfigs.length === 0) ? (
          <div className="rounded-3xl border border-dashed border-white/15 bg-white/[0.02] p-12 text-center">
            <p className="text-base font-semibold">
              {savedAuthRequired
                ? 'Masuk untuk membandingkan konfigurasi tersimpan'
                : 'Belum ada konfigurasi tersimpan'}
            </p>
            <p className="mt-1 text-sm text-[#9A9DA0]">
              {savedAuthRequired
                ? 'Silakan masuk ke akun Supabase Anda melalui menu Akun di halaman Showroom.'
                : 'Simpan minimal satu konfigurasi di Showroom 3D untuk membandingkannya di sini.'}
            </p>
            <Link
              href="/"
              className="mt-5 inline-flex rounded-xl bg-[#EDEAE3] px-5 py-2.5 text-xs font-semibold text-[#121417] hover:bg-white"
            >
              Buka Showroom
            </Link>
          </div>
        ) : (
          <>
            {/* Selectors & Price Delta Banner */}
            <div className="mb-6 grid gap-4 md:grid-cols-[1fr_auto_1fr] md:items-end">
              <div>
                <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.2em] text-[#9A9DA0]">
                  Pilihan A
                </label>
                <select
                  value={leftId}
                  onChange={(e) => setLeftId(e.target.value)}
                  className="w-full rounded-2xl border border-white/10 bg-[#1B1E23] px-4 py-3 text-sm font-medium text-[#F2EFE9] outline-none focus:border-white/50"
                >
                  {compareMode === 'vehicles'
                    ? vehicles.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.name} — {formatCurrency(v.base_price)}
                        </option>
                      ))
                    : savedConfigs.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.title} — {formatCurrency(c.total_price)}
                        </option>
                      ))}
                </select>
              </div>

              <div className="flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-white/[0.03] px-5 py-2.5 text-center">
                <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#9A9DA0]">
                  Selisih Harga
                </span>
                <span
                  className={`font-display font-mono mt-0.5 text-sm font-bold ${
                    priceDiff === 0
                      ? 'text-[#F2EFE9]'
                      : priceDiff > 0
                      ? 'text-[#C96846]'
                      : 'text-[#3AA09A]'
                  }`}
                >
                  {priceDiff === 0
                    ? 'Sama'
                    : `${priceDiff > 0 ? 'B +' : 'A +'}${formatCurrency(Math.abs(priceDiff))}`}
                </span>
              </div>

              <div>
                <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.2em] text-[#9A9DA0]">
                  Pilihan B
                </label>
                <select
                  value={rightId}
                  onChange={(e) => setRightId(e.target.value)}
                  className="w-full rounded-2xl border border-white/10 bg-[#1B1E23] px-4 py-3 text-sm font-medium text-[#F2EFE9] outline-none focus:border-white/50"
                >
                  {compareMode === 'vehicles'
                    ? vehicles.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.name} — {formatCurrency(v.base_price)}
                        </option>
                      ))
                    : savedConfigs.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.title} — {formatCurrency(c.total_price)}
                        </option>
                      ))}
                </select>
              </div>
            </div>

            {left && right && (
              <div className="overflow-hidden rounded-3xl border border-white/10 bg-[#1B1E23]/90">
                {/* Summary Header Cards */}
                <div className="grid grid-cols-[140px_1fr_1fr] border-b border-white/10 bg-white/[0.02] sm:grid-cols-[220px_1fr_1fr]">
                  <div className="p-5 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#9A9DA0]">
                    Kendaraan
                  </div>
                  {[left, right].map((entry, idx) => {
                    const paint = optionById.get(entry.selected.paint);
                    const swatchColor =
                      entry.customPaintHex ?? paint?.metadata.hex ?? '#b84d32';
                    return (
                      <div key={idx} className="border-l border-white/10 p-5">
                        <div className="flex items-center gap-2.5">
                          <span
                            className="h-4 w-4 rounded-full ring-2 ring-white/20"
                            style={{ backgroundColor: swatchColor }}
                          />
                          <h2 className="font-display text-base font-bold sm:text-lg">
                            {entry.title}
                          </h2>
                        </div>
                        <p className="mt-0.5 text-xs text-[#9A9DA0]">{entry.subtitle}</p>
                        <p className="font-display font-mono mt-3 text-xl font-bold text-[#F2EFE9] sm:text-2xl">
                          {formatCurrency(entry.totalPrice)}
                        </p>
                        {/* HP Bar */}
                        <div className="mt-3">
                          <div className="mb-1 flex justify-between text-[10px] text-[#9A9DA0]">
                            <span>Output</span>
                            <span className="font-mono text-[#F2EFE9]">
                              {entry.vehicle.specs.horsepower} hp
                            </span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                            <div
                              className={`h-full rounded-full ${
                                idx === 0 ? 'bg-[#C96846]' : 'bg-[#3AA09A]'
                              }`}
                              style={{
                                width: `${Math.round(
                                  (entry.vehicle.specs.horsepower / maxHp) * 100
                                )}%`,
                              }}
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Selected Configuration Options */}
                <div className="border-b border-white/10 bg-white/[0.015] px-5 py-2.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#9A9DA0]">
                  Opsi Terpilih
                </div>
                {optionCategories.map(({ key, label }) => {
                  const optA = optionById.get(left.selected[key]);
                  const optB = optionById.get(right.selected[key]);
                  const differs = optA?.id !== optB?.id;
                  const showSwatch =
                    key === 'paint' || key === 'caliper' || key === 'interior_seat';
                  return (
                    <div
                      key={key}
                      className={`grid grid-cols-[140px_1fr_1fr] border-b border-white/5 text-xs sm:grid-cols-[220px_1fr_1fr] ${
                        differs ? 'bg-white/[0.03]' : ''
                      }`}
                    >
                      <div className="px-5 py-3.5 text-[#9A9DA0]">{label}</div>
                      <div className="flex items-center gap-2 border-l border-white/10 px-5 py-3.5 font-medium">
                        {showSwatch && (
                          <span
                            className="h-3 w-3 rounded-full ring-1 ring-white/30"
                            style={{
                              backgroundColor:
                                key === 'paint' && left.customPaintHex
                                  ? left.customPaintHex
                                  : optA?.metadata.hex,
                            }}
                          />
                        )}
                        <span>
                          {key === 'paint' && left.customPaintHex
                            ? `Kustom (${left.customPaintHex})`
                            : optA?.name ?? 'Standar'}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 border-l border-white/10 px-5 py-3.5 font-medium">
                        {showSwatch && (
                          <span
                            className="h-3 w-3 rounded-full ring-1 ring-white/30"
                            style={{
                              backgroundColor:
                                key === 'paint' && right.customPaintHex
                                  ? right.customPaintHex
                                  : optB?.metadata.hex,
                            }}
                          />
                        )}
                        <span>
                          {key === 'paint' && right.customPaintHex
                            ? `Kustom (${right.customPaintHex})`
                            : optB?.name ?? 'Standar'}
                        </span>
                      </div>
                    </div>
                  );
                })}

                {/* Technical Specifications */}
                <div className="border-b border-white/10 bg-white/[0.015] px-5 py-2.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#9A9DA0]">
                  Performa & Spesifikasi
                </div>
                {specRows.map((row) => {
                  const valA = row.getValue(left.vehicle);
                  const valB = row.getValue(right.vehicle);
                  return (
                    <div
                      key={row.label}
                      className="grid grid-cols-[140px_1fr_1fr] border-b border-white/5 text-xs last:border-b-0 sm:grid-cols-[220px_1fr_1fr]"
                    >
                      <div className="px-5 py-3.5 text-[#9A9DA0]">{row.label}</div>
                      <div className="border-l border-white/10 px-5 py-3.5 font-medium">
                        {valA}
                      </div>
                      <div className="border-l border-white/10 px-5 py-3.5 font-medium">
                        {valB}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
