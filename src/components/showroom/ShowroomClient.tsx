'use client';

import dynamic from 'next/dynamic';
import { useEffect } from 'react';
import type { SavedConfiguration, Vehicle, VehicleOption } from '@/types/configurator';
import { useConfiguratorStore } from '@/store/useConfiguratorStore';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import { TopBar } from '@/components/ui/TopBar';
import { CameraBar } from '@/components/ui/CameraBar';
import { ControlPanel } from '@/components/ui/ControlPanel';
import { AuthModal } from '@/components/ui/AuthModal';
import { GarageDrawer } from '@/components/ui/GarageDrawer';
import { SummaryModal } from '@/components/ui/SummaryModal';
import { Toast } from '@/components/ui/Toast';

// Prevent SSR hydration mismatches on the WebGL <Canvas>
const Scene = dynamic(() => import('@/components/showroom/Scene'), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center bg-[#121417] text-[#F2EFE9]">
      <div className="w-64 space-y-3 text-center">
        <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#9A9DA0]">
          Menyiapkan Showroom 3D
        </p>
        <div className="h-[2px] w-full overflow-hidden rounded-full bg-white/10">
          <div className="h-full w-2/5 animate-pulse bg-[#C96846]" />
        </div>
      </div>
    </div>
  ),
});

interface ShowroomClientProps {
  vehicles: Vehicle[];
  options: VehicleOption[];
}

export function ShowroomClient({ vehicles, options }: ShowroomClientProps) {
  const hydrateCatalog = useConfiguratorStore((s) => s.hydrateCatalog);
  const setUser = useConfiguratorStore((s) => s.setUser);
  const setSavedConfigurations = useConfiguratorStore((s) => s.setSavedConfigurations);
  const showToast = useConfiguratorStore((s) => s.showToast);
  const isMobileDrawerOpen = useConfiguratorStore((s) => s.isMobileDrawerOpen);

  useEffect(() => {
    hydrateCatalog(vehicles, options);
  }, [vehicles, options, hydrateCatalog]);

  // Surface OAuth callback error (if any) once and clean up URL query param
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    const authError = url.searchParams.get('auth_error');
    if (authError) {
      showToast(`Login gagal: ${authError}`, 'error');
      url.searchParams.delete('auth_error');
      const nextUrl = url.pathname + (url.search ? url.search : '') + url.hash;
      window.history.replaceState({}, '', nextUrl);
    }
  }, [showToast]);

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setUser(null);
      setSavedConfigurations([]);
      return;
    }

    let cancelled = false;

    const fetchCloudConfigs = async () => {
      try {
        const res = await fetch('/api/configurations', { cache: 'no-store' });
        if (cancelled) return;
        if (res.ok) {
          const data = await res.json();
          setSavedConfigurations((data.configurations ?? []) as SavedConfiguration[]);
        } else {
          setSavedConfigurations([]);
        }
      } catch {
        if (!cancelled) setSavedConfigurations([]);
      }
    };

    void supabase.auth.getUser().then(({ data }) => {
      if (cancelled) return;
      if (data.user) {
        setUser({ id: data.user.id, email: data.user.email ?? 'Member' });
        void fetchCloudConfigs();
      } else {
        setUser(null);
        setSavedConfigurations([]);
      }
    });

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        setUser({ id: session.user.id, email: session.user.email ?? 'Member' });
        void fetchCloudConfigs();
      } else {
        setUser(null);
        setSavedConfigurations([]);
      }
    });

    return () => {
      cancelled = true;
      subscription.subscription.unsubscribe();
    };
  }, [setUser, setSavedConfigurations]);

  return (
    <main className="relative h-[100dvh] w-screen overflow-hidden bg-[#121417]">
      {/* 3D Showroom Viewport: full-bleed on desktop, split-screen top live preview on mobile when drawer is open */}
      <div
        className={`w-full transition-all duration-300 ease-out lg:h-full ${
          isMobileDrawerOpen ? 'h-[40dvh]' : 'h-full'
        }`}
      >
        <Scene />
      </div>

      {/* Overlays & Controls */}
      <TopBar />
      <CameraBar />
      <ControlPanel />
      <AuthModal />
      <GarageDrawer />
      <SummaryModal />
      <Toast />
    </main>
  );
}
