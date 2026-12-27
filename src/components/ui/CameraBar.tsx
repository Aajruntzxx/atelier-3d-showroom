'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useConfiguratorStore, getActiveOptionByCategory } from '@/store/useConfiguratorStore';
import { startExhaustRev, stopExhaustRev } from '@/lib/exhaust-audio';
import type { CameraPresetId } from '@/types/configurator';

const CAMERA_PILL_ITEMS: Array<{ id: CameraPresetId; label: string; key: string }> = [
  { id: 'hero', label: 'Hero', key: '1' },
  { id: 'front34', label: '3/4', key: '2' },
  { id: 'wheel', label: 'Velg', key: '3' },
  { id: 'rear', label: 'Belakang', key: '4' },
  { id: 'interior', label: 'Interior', key: '5' },
];

export function CameraBar() {
  const cameraPreset = useConfiguratorStore((s) => s.cameraPreset);
  const setCameraPreset = useConfiguratorStore((s) => s.setCameraPreset);
  const lightsOn = useConfiguratorStore((s) => s.lightsOn);
  const toggleLights = useConfiguratorStore((s) => s.toggleLights);
  const autoRotate = useConfiguratorStore((s) => s.autoRotate);
  const toggleAutoRotate = useConfiguratorStore((s) => s.toggleAutoRotate);
  const showHotspots = useConfiguratorStore((s) => s.showHotspots);
  const toggleHotspots = useConfiguratorStore((s) => s.toggleHotspots);
  const exhaustStyle = useConfiguratorStore((s) => s.customLab.exhaustStyle);
  const hasInteracted = useConfiguratorStore((s) => s.hasInteracted);
  const isPanelCollapsed = useConfiguratorStore((s) => s.isPanelCollapsed);
  const isMobileDrawerOpen = useConfiguratorStore((s) => s.isMobileDrawerOpen);
  const screenshotFn = useConfiguratorStore((s) => s.screenshotFn);
  const resetConfiguration = useConfiguratorStore((s) => s.resetConfiguration);
  const showToast = useConfiguratorStore((s) => s.showToast);
  const options = useConfiguratorStore((s) => s.options);
  const selectedOptions = useConfiguratorStore((s) => s.selectedOptions);

  const [isRevving, setIsRevving] = useState(false);
  const [rpm, setRpm] = useState(850);
  const rpmTimerRef = useRef<number | null>(null);
  const isRevvingRef = useRef(false);

  const handleRevStart = useCallback(() => {
    if (isRevvingRef.current) return;
    isRevvingRef.current = true;
    setIsRevving(true);
    startExhaustRev(exhaustStyle);
  }, [exhaustStyle]);

  const handleRevEnd = useCallback(() => {
    if (!isRevvingRef.current) return;
    isRevvingRef.current = false;
    setIsRevving(false);
    stopExhaustRev();
  }, []);

  // Smooth live RPM gauge while holding Gas
  useEffect(() => {
    if (rpmTimerRef.current !== null) {
      window.clearInterval(rpmTimerRef.current);
      rpmTimerRef.current = null;
    }

    if (isRevving) {
      rpmTimerRef.current = window.setInterval(() => {
        setRpm((prev) => {
          if (prev >= 7100) return 6750 + Math.round(Math.random() * 450);
          return Math.min(7200, prev + 320);
        });
      }, 45);
    } else {
      rpmTimerRef.current = window.setInterval(() => {
        setRpm((prev) => {
          if (prev <= 900) return 850;
          return Math.max(850, prev - 260);
        });
      }, 45);
    }

    return () => {
      if (rpmTimerRef.current !== null) {
        window.clearInterval(rpmTimerRef.current);
        rpmTimerRef.current = null;
      }
    };
  }, [isRevving]);

  // Interactive keyboard shortcuts (Space hold = Gas, L = Lampu, R = Putar, H = Hotspot, 1-5 = Kamera)
  useEffect(() => {
    const isTypingTarget = (el: EventTarget | null) => {
      if (!(el instanceof HTMLElement)) return false;
      const tag = el.tagName.toLowerCase();
      return tag === 'input' || tag === 'textarea' || tag === 'select' || el.isContentEditable;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target) || e.metaKey || e.ctrlKey || e.altKey) return;
      const key = e.key.toLowerCase();

      if (key === ' ' && !e.repeat) {
        e.preventDefault();
        handleRevStart();
      } else if (key === 'l') {
        toggleLights();
      } else if (key === 'r') {
        toggleAutoRotate();
      } else if (key === 'h') {
        toggleHotspots();
      } else {
        const match = CAMERA_PILL_ITEMS.find((item) => item.key === key);
        if (match) setCameraPreset(match.id);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === ' ') {
        handleRevEnd();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      stopExhaustRev();
    };
  }, [handleRevStart, handleRevEnd, toggleLights, toggleAutoRotate, toggleHotspots, setCameraPreset]);

  const studioOpt = getActiveOptionByCategory(options, selectedOptions, 'studio');
  const isLight = studioOpt?.metadata.theme === 'light';

  const pillClass = isLight
    ? 'bg-[#F2EFE9]/85 border-black/15 text-[#121417]'
    : 'bg-[#1B1E23]/90 border-white/15 text-[#F2EFE9]';

  const inactiveText = isLight
    ? 'text-[#121417]/70 hover:text-[#121417] hover:bg-black/[0.06]'
    : 'text-[#9A9DA0] hover:text-[#F2EFE9] hover:bg-white/10';

  const activePresetClass = isLight
    ? 'bg-[#121417] text-[#F2EFE9] shadow-sm'
    : 'bg-[#EDEAE3] text-[#121417] shadow-sm';

  const activeToggleClass = isLight
    ? 'bg-[#121417]/15 text-[#121417] border border-[#121417]/40 font-semibold'
    : 'bg-white/[0.14] text-[#F2EFE9] border border-white/45 font-semibold';

  const gasButtonClass = isLight
    ? isRevving
      ? 'bg-[#121417] text-[#F2EFE9] ring-2 ring-[#121417]/30'
      : 'bg-[#121417] text-[#F2EFE9] hover:bg-[#23272f]'
    : isRevving
    ? 'bg-white text-[#121417] ring-2 ring-white/40'
    : 'bg-[#EDEAE3] text-[#121417] hover:bg-white';

  const handleScreenshot = () => {
    const dataUrl = screenshotFn?.();
    if (!dataUrl) {
      showToast('Foto showroom belum siap diambil', 'error');
      return;
    }
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `atelier-${cameraPreset}-${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    showToast('Foto showroom berhasil diunduh', 'success');
  };

  const rpmPercent = Math.min(100, Math.round(((rpm - 850) / (7200 - 850)) * 100));

  return (
    <div
      className={`pointer-events-none fixed inset-x-0 bottom-3 z-20 flex-col items-center gap-2 px-2.5 transition-all duration-300 sm:bottom-4 sm:px-3 lg:bottom-5 ${
        isMobileDrawerOpen ? 'hidden lg:flex' : 'flex'
      } ${isPanelCollapsed ? '' : 'lg:right-[372px]'}`}
    >
      {/* Live RPM Bar while revving */}
      {(isRevving || rpm > 920) && (
        <div
          className={`flex w-64 max-w-[90vw] items-center gap-3 rounded-full border px-4 py-1.5 shadow-xl backdrop-blur-xl ${
            isLight
              ? 'border-black/15 bg-[#F2EFE9]/95 text-[#121417]'
              : 'border-white/20 bg-[#1B1E23]/95 text-[#F2EFE9]'
          }`}
        >
          <span className="font-mono text-xs font-bold">
            {rpm} RPM
          </span>
          <div className={`h-1.5 flex-1 overflow-hidden rounded-full ${isLight ? 'bg-black/15' : 'bg-white/15'}`}>
            <div
              className={`h-full rounded-full transition-all duration-75 ${
                isLight ? 'bg-[#121417]' : 'bg-[#EDEAE3]'
              }`}
              style={{ width: `${rpmPercent}%` }}
            />
          </div>
          <span className="text-[10px] font-semibold uppercase tracking-wider opacity-70">
            {exhaustStyle}
          </span>
        </div>
      )}

      {/* Auto-hide interaction & shortcut hint */}
      {!(isRevving || rpm > 920) && (
        <div
          aria-hidden={hasInteracted}
          className={`hidden rounded-full border px-4 py-1 text-[11px] tracking-[0.06em] backdrop-blur-md transition-opacity duration-500 sm:block ${
            hasInteracted ? 'pointer-events-none opacity-0' : 'opacity-100'
          } ${
            isLight
              ? 'border-black/10 bg-[#F2EFE9]/85 text-[#121417]/75'
              : 'border-white/15 bg-[#1B1E23]/85 text-[#F2EFE9]/80'
          }`}
        >
          Seret untuk memutar · Scroll zoom · Tahan Space untuk gas · Tombol 1–5 ubah kamera
        </div>
      )}

      {/* Responsive Clean Text-Only Pills */}
      <div className="pointer-events-auto flex w-full max-w-full flex-col items-center gap-2 sm:w-auto sm:flex-row sm:flex-wrap sm:justify-center">
        {/* Camera Presets */}
        <nav
          aria-label="Preset kamera"
          className={`flex max-w-full items-center gap-1 overflow-x-auto rounded-full border p-1.5 shadow-xl backdrop-blur-xl transition-colors duration-300 showroom-scroll ${pillClass}`}
        >
          {CAMERA_PILL_ITEMS.map((preset) => {
            const active = cameraPreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => setCameraPreset(preset.id)}
                className={`min-h-[38px] whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-semibold transition-all active:scale-95 sm:min-h-[40px] sm:px-4 ${
                  active ? activePresetClass : inactiveText
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </nav>

        {/* Quick Actions & Hold-to-Rev Gas */}
        <div
          role="toolbar"
          aria-label="Kontrol cepat"
          className={`flex max-w-full items-center gap-1 overflow-x-auto rounded-full border p-1.5 shadow-xl backdrop-blur-xl transition-colors duration-300 showroom-scroll ${pillClass}`}
        >
          <button
            type="button"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              handleRevStart();
            }}
            onPointerUp={handleRevEnd}
            onPointerCancel={handleRevEnd}
            onPointerLeave={handleRevEnd}
            className={`min-h-[38px] select-none whitespace-nowrap rounded-full px-5 py-2 text-xs font-bold uppercase tracking-wider transition-all active:scale-95 sm:min-h-[40px] ${gasButtonClass}`}
          >
            {isRevving ? 'GAS!' : 'Gas'}
          </button>

          <button
            type="button"
            onClick={toggleLights}
            aria-pressed={lightsOn}
            className={`flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-semibold transition-all active:scale-95 sm:min-h-[40px] ${
              lightsOn ? activeToggleClass : `border border-transparent ${inactiveText}`
            }`}
          >
            {lightsOn && (
              <span className={`h-1.5 w-1.5 rounded-full ${isLight ? 'bg-[#121417]' : 'bg-[#EDEAE3]'}`} />
            )}
            <span>Lampu</span>
          </button>

          <button
            type="button"
            onClick={toggleAutoRotate}
            aria-pressed={autoRotate}
            className={`flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-semibold transition-all active:scale-95 sm:min-h-[40px] ${
              autoRotate ? activeToggleClass : `border border-transparent ${inactiveText}`
            }`}
          >
            {autoRotate && (
              <span className={`h-1.5 w-1.5 rounded-full ${isLight ? 'bg-[#121417]' : 'bg-[#EDEAE3]'}`} />
            )}
            <span>Putar</span>
          </button>

          <button
            type="button"
            onClick={toggleHotspots}
            aria-pressed={showHotspots}
            className={`flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-semibold transition-all active:scale-95 sm:min-h-[40px] ${
              showHotspots ? activeToggleClass : `border border-transparent ${inactiveText}`
            }`}
          >
            {showHotspots && (
              <span className={`h-1.5 w-1.5 rounded-full ${isLight ? 'bg-[#121417]' : 'bg-[#EDEAE3]'}`} />
            )}
            <span>Hotspot</span>
          </button>

          <button
            type="button"
            onClick={handleScreenshot}
            className={`min-h-[38px] whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-semibold transition-all active:scale-95 sm:min-h-[40px] ${inactiveText}`}
          >
            Foto
          </button>

          <button
            type="button"
            onClick={resetConfiguration}
            className={`min-h-[38px] whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-semibold transition-all active:scale-95 sm:min-h-[40px] ${inactiveText}`}
          >
            Reset
          </button>
        </div>
      </div>
    </div>
  );
}
