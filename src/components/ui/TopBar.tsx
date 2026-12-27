'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useConfiguratorStore, getActiveOptionByCategory } from '@/store/useConfiguratorStore';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import { formatCurrency } from '@/lib/pricing';

export function TopBar() {
  const vehicles = useConfiguratorStore((s) => s.vehicles);
  const options = useConfiguratorStore((s) => s.options);
  const activeVehicleId = useConfiguratorStore((s) => s.activeVehicleId);
  const selectedOptions = useConfiguratorStore((s) => s.selectedOptions);
  const setActiveVehicle = useConfiguratorStore((s) => s.setActiveVehicle);
  const modelSource = useConfiguratorStore((s) => s.modelSource);
  const setModelSource = useConfiguratorStore((s) => s.setModelSource);
  const savedConfigurations = useConfiguratorStore((s) => s.savedConfigurations);
  const isPanelCollapsed = useConfiguratorStore((s) => s.isPanelCollapsed);
  const togglePanelCollapsed = useConfiguratorStore((s) => s.togglePanelCollapsed);
  const user = useConfiguratorStore((s) => s.user);
  const setUser = useConfiguratorStore((s) => s.setUser);
  const setSavedConfigurations = useConfiguratorStore((s) => s.setSavedConfigurations);
  const setAuthModalOpen = useConfiguratorStore((s) => s.setAuthModalOpen);
  const setGarageOpen = useConfiguratorStore((s) => s.setGarageOpen);
  const setMobileDrawerOpen = useConfiguratorStore((s) => s.setMobileDrawerOpen);
  const isMobileDrawerOpen = useConfiguratorStore((s) => s.isMobileDrawerOpen);
  const showToast = useConfiguratorStore((s) => s.showToast);

  const [vehicleMenuOpen, setVehicleMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);

  const activeVehicle = vehicles.find((v) => v.id === activeVehicleId) ?? vehicles[0];
  const studioOpt = getActiveOptionByCategory(options, selectedOptions, 'studio');
  const isLight = studioOpt?.metadata.theme === 'light';

  const glassClass = isLight
    ? 'bg-[#F2EFE9]/85 border-black/15 text-[#121417]'
    : 'bg-[#1B1E23]/90 border-white/15 text-[#F2EFE9]';

  const menuClass = isLight
    ? 'bg-[#F2EFE9]/95 border-black/15 text-[#121417]'
    : 'bg-[#1B1E23]/95 border-white/15 text-[#F2EFE9]';

  const subtleText = isLight ? 'text-[#121417]/60' : 'text-[#9A9DA0]';
  const subtleBtn = isLight ? 'hover:bg-black/[0.06]' : 'hover:bg-white/10';
  const primaryCtaClass = isLight
    ? 'bg-[#121417] text-[#F2EFE9] hover:bg-[#1e2228]'
    : 'bg-[#EDEAE3] text-[#121417] hover:bg-white';
  const badgeClass = isLight
    ? 'bg-[#121417] text-[#F2EFE9]'
    : 'bg-[#EDEAE3] text-[#121417]';

  const handleSignOut = async () => {
    const supabase = createSupabaseBrowserClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    setUser(null);
    setSavedConfigurations([]);
    setAccountMenuOpen(false);
    showToast('Berhasil keluar', 'info');
  };

  return (
    <header
      className={`pointer-events-none fixed inset-x-0 top-0 z-30 flex flex-col gap-2 px-3 py-3 transition-all duration-300 sm:px-5 sm:py-4 ${
        isPanelCollapsed ? '' : 'lg:pr-[388px]'
      }`}
    >
      <div className="flex w-full items-center justify-between gap-2">
        {/* Left: Minimal Text Brand & Vehicle Info */}
        <div className="pointer-events-auto flex min-w-0 items-center gap-2">
          <Link
            href="/"
            className={`flex min-h-[40px] shrink-0 items-center rounded-full border px-4 py-2 backdrop-blur-xl transition-all active:scale-95 ${glassClass}`}
          >
            <span className="font-display text-xs font-bold uppercase tracking-[0.22em]">
              Atelier
            </span>
          </Link>

          {activeVehicle && vehicles.length <= 1 ? (
            <div
              className={`hidden min-h-[40px] items-center rounded-full border px-4 py-1.5 text-left backdrop-blur-xl transition-colors duration-300 sm:flex ${glassClass}`}
            >
              <div>
                <p className="text-xs font-semibold leading-tight tracking-wide">
                  {activeVehicle.name}
                </p>
                <p className={`text-[10px] leading-tight ${subtleText}`}>
                  {activeVehicle.year} · Mulai {formatCurrency(activeVehicle.base_price)}
                </p>
              </div>
            </div>
          ) : activeVehicle ? (
            <div className="relative hidden sm:block">
              <button
                type="button"
                onClick={() => {
                  setVehicleMenuOpen((prev) => !prev);
                  setAccountMenuOpen(false);
                }}
                className={`flex min-h-[40px] items-center gap-2 rounded-full border px-4 py-1.5 text-left backdrop-blur-xl transition-all active:scale-95 ${glassClass}`}
              >
                <div>
                  <p className="text-xs font-semibold leading-tight">{activeVehicle.name}</p>
                  <p className={`text-[10px] leading-tight ${subtleText}`}>
                    {activeVehicle.year} · {formatCurrency(activeVehicle.base_price)}
                  </p>
                </div>
                <span className={`text-[10px] ${subtleText}`}>
                  {vehicleMenuOpen ? 'Tutup' : 'Pilih'}
                </span>
              </button>

              {vehicleMenuOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setVehicleMenuOpen(false)} />
                  <div
                    className={`absolute left-0 top-12 z-20 w-72 overflow-hidden rounded-2xl border p-1.5 shadow-2xl backdrop-blur-xl ${menuClass}`}
                  >
                    {vehicles.map((vehicle) => {
                      const selected = vehicle.id === activeVehicle.id;
                      return (
                        <button
                          key={vehicle.id}
                          type="button"
                          onClick={() => {
                            setActiveVehicle(vehicle.id);
                            setVehicleMenuOpen(false);
                          }}
                          className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition-colors ${
                            selected
                              ? isLight
                                ? 'bg-[#121417] text-[#F2EFE9]'
                                : 'bg-white/15 text-[#F2EFE9]'
                              : subtleBtn
                          }`}
                        >
                          <div className="min-w-0 pr-2">
                            <p className="truncate text-xs font-semibold">{vehicle.name}</p>
                            <p className={`mt-0.5 text-[10px] ${selected ? 'opacity-80' : subtleText}`}>
                              {vehicle.year} · {vehicle.specs.horsepower} hp
                            </p>
                          </div>
                          <span className="shrink-0 font-mono text-[10px] font-semibold">
                            {formatCurrency(vehicle.base_price)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          ) : null}
        </div>

        {/* Right: Clean Text-Only Navigation */}
        <div className="pointer-events-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
        <Link
          href="/compare"
          className={`flex min-h-[40px] items-center rounded-full border px-3.5 py-2 text-xs font-semibold backdrop-blur-xl transition-all active:scale-95 sm:px-4 ${glassClass} ${subtleBtn}`}
        >
          Compare
        </Link>

        <button
          type="button"
          onClick={() => setGarageOpen(true)}
          className={`flex min-h-[40px] items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold backdrop-blur-xl transition-all active:scale-95 sm:px-4 ${glassClass} ${subtleBtn}`}
        >
          <span>Garage</span>
          {savedConfigurations.length > 0 && (
            <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none ${badgeClass}`}>
              {savedConfigurations.length}
            </span>
          )}
        </button>

        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setAccountMenuOpen((prev) => !prev);
              setVehicleMenuOpen(false);
            }}
            className={`hidden min-h-[40px] items-center rounded-full border px-4 py-2 text-xs font-semibold backdrop-blur-xl transition-all active:scale-95 sm:flex ${glassClass} ${subtleBtn}`}
          >
            {user ? user.email.split('@')[0] : 'Akun'}
          </button>

          {accountMenuOpen && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setAccountMenuOpen(false)} />
              <div
                className={`absolute right-0 top-12 z-20 w-60 overflow-hidden rounded-2xl border p-2 shadow-2xl backdrop-blur-xl ${menuClass}`}
              >
                <div
                  className={`border-b px-2.5 pb-2.5 pt-1.5 ${
                    isLight ? 'border-slate-900/10' : 'border-white/10'
                  }`}
                >
                  <p className="truncate text-xs font-semibold">
                    {user ? user.email : 'Belum Masuk'}
                  </p>
                  <p className={`mt-0.5 text-[10px] ${subtleText}`}>
                    {user
                      ? 'Terhubung ke Supabase Cloud'
                      : 'Masuk untuk menyimpan ke Garage'}
                  </p>
                </div>

                <div
                  className={`border-b py-1.5 ${
                    isLight ? 'border-slate-900/10' : 'border-white/10'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      const next = modelSource === 'procedural' ? 'glb' : 'procedural';
                      setModelSource(next);
                      showToast(
                        next === 'glb'
                          ? 'Sumber model: Blender .GLB'
                          : 'Sumber model: 3D Prosedural',
                        'info'
                      );
                    }}
                    className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-xs font-medium transition-colors ${subtleBtn}`}
                  >
                    <span>Sumber Model 3D</span>
                    <span className={`font-mono text-[10px] uppercase ${subtleText}`}>
                      {modelSource}
                    </span>
                  </button>
                </div>

                <div className="pt-1.5">
                  {user ? (
                    <button
                      type="button"
                      onClick={handleSignOut}
                      className={`flex w-full rounded-xl px-2.5 py-2 text-left text-xs font-medium transition-colors ${subtleBtn}`}
                    >
                      Keluar
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        setAuthModalOpen(true);
                      }}
                      className={`flex w-full rounded-xl px-2.5 py-2 text-left text-xs font-medium transition-colors ${subtleBtn}`}
                    >
                      Masuk / Daftar
                    </button>
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Desktop Buka Panel button lives cleanly in the flex row — ZERO overlap! */}
        {isPanelCollapsed && (
          <button
            type="button"
            onClick={togglePanelCollapsed}
            title="Buka panel konfigurasi"
            className={`hidden min-h-[40px] items-center rounded-full px-5 py-2 text-xs font-semibold shadow-lg transition-all active:scale-95 lg:flex ${primaryCtaClass}`}
          >
            Buka Panel
          </button>
        )}

        {/* Mobile Drawer Button */}
        <button
          type="button"
          onClick={() => setMobileDrawerOpen(!isMobileDrawerOpen)}
          className={`min-h-[40px] rounded-full px-4 py-2 text-xs font-semibold shadow-lg transition-all active:scale-95 lg:hidden ${primaryCtaClass}`}
        >
          {isMobileDrawerOpen ? 'Tutup' : 'Customize'}
        </button>
      </div>
      </div>

      {/* Mobile Vehicle Bar / Switcher (hidden while drawer is open so the 3D car gets full headroom) */}
      {activeVehicle && !isMobileDrawerOpen && (
        <div className="pointer-events-auto relative flex w-full sm:hidden">
          {vehicles.length <= 1 ? (
            <div
              className={`flex w-full items-center justify-between gap-2 rounded-full border px-4 py-2 backdrop-blur-xl transition-colors duration-300 ${glassClass}`}
            >
              <p className="min-w-0 truncate text-xs font-semibold leading-tight">
                {activeVehicle.name}
              </p>
              <span className={`shrink-0 font-mono text-[10px] font-medium ${subtleText}`}>
                {formatCurrency(activeVehicle.base_price)}
              </span>
            </div>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  setVehicleMenuOpen((prev) => !prev);
                  setAccountMenuOpen(false);
                }}
                className={`flex w-full items-center justify-between gap-2 rounded-full border px-4 py-2 text-left backdrop-blur-xl transition-all active:scale-[0.99] ${glassClass}`}
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold leading-tight">
                    {activeVehicle.name}
                  </p>
                  <p className={`text-[10px] leading-tight ${subtleText}`}>
                    {activeVehicle.year} · {formatCurrency(activeVehicle.base_price)}
                  </p>
                </div>
                <span className={`shrink-0 text-[10px] font-semibold uppercase tracking-wider ${subtleText}`}>
                  {vehicleMenuOpen ? 'Tutup' : 'Ganti Mobil'}
                </span>
              </button>

              {vehicleMenuOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setVehicleMenuOpen(false)} />
                  <div
                    className={`absolute inset-x-0 top-14 z-20 overflow-hidden rounded-2xl border p-1.5 shadow-2xl backdrop-blur-xl ${menuClass}`}
                  >
                    {vehicles.map((vehicle) => {
                      const selected = vehicle.id === activeVehicle.id;
                      return (
                        <button
                          key={vehicle.id}
                          type="button"
                          onClick={() => {
                            setActiveVehicle(vehicle.id);
                            setVehicleMenuOpen(false);
                          }}
                          className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition-colors ${
                            selected
                              ? isLight
                                ? 'bg-[#121417] text-[#F2EFE9]'
                                : 'bg-white/15 text-[#F2EFE9]'
                              : subtleBtn
                          }`}
                        >
                          <div className="min-w-0 pr-2">
                            <p className="truncate text-xs font-semibold">{vehicle.name}</p>
                            <p className={`mt-0.5 text-[10px] ${selected ? 'opacity-80' : subtleText}`}>
                              {vehicle.year} · {vehicle.specs.horsepower} hp
                            </p>
                          </div>
                          <span className="shrink-0 font-mono text-[10px] font-semibold">
                            {formatCurrency(vehicle.base_price)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </>
          )}
        </div>
      )}
    </header>
  );
}
