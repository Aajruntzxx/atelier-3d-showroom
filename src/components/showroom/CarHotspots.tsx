'use client';

import { Html } from '@react-three/drei';
import { useConfiguratorStore } from '@/store/useConfiguratorStore';
import type { Vehicle } from '@/types/configurator';

interface HotspotDef {
  id: string;
  label: string;
  anchor: [number, number, number];
  cameraPosition: [number, number, number];
  cameraTarget: [number, number, number];
  fov: number;
  getSpec: (v: Vehicle) => { title: string; value: string; detail: string };
}

const HOTSPOTS: HotspotDef[] = [
  {
    id: 'engine',
    label: 'Powertrain',
    anchor: [0, 0.94, 1.48],
    cameraPosition: [2.6, 1.75, 3.2],
    cameraTarget: [0, 0.65, 1.15],
    fov: 38,
    getSpec: (v) => ({
      title: 'Engine & Output',
      value: `${v.specs.horsepower} hp`,
      detail: `${v.specs.engine ?? 'Performance Engine'} · ${v.specs.torque ?? '—'}`,
    }),
  },
  {
    id: 'wheel',
    label: 'Wheel & Brakes',
    anchor: [0.96, 0.44, 1.35],
    cameraPosition: [2.5, 0.62, 2.0],
    cameraTarget: [0.85, 0.36, 1.35],
    fov: 34,
    getSpec: (v) => ({
      title: 'Chassis & Traction',
      value: v.specs.drivetrain,
      detail: `0–60 mph in ${v.specs.acceleration} · ${v.specs.weight ?? '—'}`,
    }),
  },
  {
    id: 'aero',
    label: 'Aero & Cabin',
    anchor: [1.05, 0.96, 0.45],
    cameraPosition: [3.15, 1.42, 0.85],
    cameraTarget: [0.25, 0.78, 0.25],
    fov: 38,
    getSpec: (v) => ({
      title: 'Transmission & Profile',
      value: v.specs.transmission ?? 'Automatic',
      detail: `Top Speed ${v.specs.topSpeed ?? '—'}`,
    }),
  },
  {
    id: 'rear',
    label: 'Rear & Exhaust',
    anchor: [0, 0.86, -2.18],
    cameraPosition: [-2.8, 1.18, -4.1],
    cameraTarget: [0, 0.56, -1.2],
    fov: 38,
    getSpec: (v) => ({
      title: 'Range & Rear Aero',
      value: v.specs.range ?? '—',
      detail: `${v.brand} ${v.year} Performance Rear`,
    }),
  },
];

export function CarHotspots() {
  const showHotspots = useConfiguratorStore((s) => s.showHotspots);
  const activeHotspotId = useConfiguratorStore((s) => s.activeHotspotId);
  const setActiveHotspotId = useConfiguratorStore((s) => s.setActiveHotspotId);
  const focusCameraTarget = useConfiguratorStore((s) => s.focusCameraTarget);
  const vehicles = useConfiguratorStore((s) => s.vehicles);
  const activeVehicleId = useConfiguratorStore((s) => s.activeVehicleId);

  if (!showHotspots) return null;

  const activeVehicle = vehicles.find((v) => v.id === activeVehicleId) ?? vehicles[0];
  if (!activeVehicle) return null;

  return (
    <group name="Interactive_Hotspots">
      {HOTSPOTS.map((spot) => {
        const isOpen = activeHotspotId === spot.id;
        const spec = spot.getSpec(activeVehicle);

        return (
          <Html
            key={spot.id}
            position={spot.anchor}
            center
            distanceFactor={6.5}
            zIndexRange={[15, 0]}
          >
            <div className="relative flex flex-col items-center">
              <button
                type="button"
                aria-label={`Inspect ${spot.label}`}
                onClick={(e) => {
                  e.stopPropagation();
                  if (isOpen) {
                    setActiveHotspotId(null);
                  } else {
                    focusCameraTarget(
                      {
                        position: spot.cameraPosition,
                        target: spot.cameraTarget,
                        fov: spot.fov,
                      },
                      spot.id
                    );
                  }
                }}
                className={`group relative flex h-7 w-7 items-center justify-center rounded-full border transition-all duration-200 ${
                  isOpen
                    ? 'scale-110 border-[#3AA09A] bg-[#3AA09A] text-[#121417] shadow-[0_0_20px_rgba(58,160,154,0.6)]'
                    : 'border-white/60 bg-[#1B1E23]/80 text-[#F2EFE9] backdrop-blur-md hover:scale-110 hover:border-[#3AA09A]'
                }`}
              >
                {!isOpen && (
                  <span className="absolute inset-0 animate-ping rounded-full bg-[#3AA09A]/45" />
                )}
                <span className={`relative h-2 w-2 rounded-full ${isOpen ? 'bg-[#121417]' : 'bg-[#F2EFE9]'}`} />
              </button>

              {isOpen && (
                <div className="mt-2 w-52 rounded-2xl border border-white/15 bg-[#1B1E23]/90 p-3 text-left text-[#F2EFE9] shadow-2xl backdrop-blur-xl">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[9px] font-semibold uppercase tracking-[0.2em] text-[#3AA09A]">
                        {spec.title}
                      </p>
                      <p className="font-display mt-0.5 text-sm font-bold leading-tight">
                        {spec.value}
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label="Close hotspot details"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveHotspotId(null);
                      }}
                      className="rounded-full border border-white/15 px-2 py-0.5 text-[10px] font-semibold text-slate-200 transition-colors hover:bg-white/10"
                    >
                      Tutup
                    </button>
                  </div>
                  <p className="mt-1.5 text-[11px] leading-snug text-zinc-300">{spec.detail}</p>
                </div>
              )}
            </div>
          </Html>
        );
      })}
    </group>
  );
}
