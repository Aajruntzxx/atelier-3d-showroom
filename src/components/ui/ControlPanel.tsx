'use client';

import { useEffect, useRef, useState, type ChangeEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { useConfiguratorStore, getActiveOptionByCategory } from '@/store/useConfiguratorStore';
import { calculatePriceBreakdown, formatCurrency, formatDelta } from '@/lib/pricing';
import { uploadConfigThumbnail } from '@/lib/supabase/storage';
import { playExhaustRev } from '@/lib/exhaust-audio';
import { INTERIOR_SUBVIEWS } from '@/components/showroom/camera-presets';
import type {
  CameraPresetId,
  ExhaustStyle,
  GraphicsQuality,
  SavedConfiguration,
  SeatMaterialStyle,
  SpoilerStyle,
  SteeringStyle,
  TireTextureStyle,
} from '@/types/configurator';

type StepId = 'eksterior' | 'velg' | 'interior' | 'studio' | 'ringkasan';

const STEPS: Array<{ id: StepId; label: string; camera: CameraPresetId }> = [
  { id: 'eksterior', label: 'Eksterior', camera: 'hero' },
  { id: 'velg', label: 'Velg', camera: 'wheel' },
  { id: 'interior', label: 'Interior', camera: 'interior' },
  { id: 'studio', label: 'Studio', camera: 'front34' },
  { id: 'ringkasan', label: 'Ringkasan', camera: 'hero' },
];

const QUALITY_MODES: Array<{ id: GraphicsQuality; label: string; desc: string }> = [
  { id: 'performance', label: 'Performa', desc: '1x DPR · Tanpa shadow · FPS maksimal' },
  { id: 'balanced', label: 'Seimbang', desc: '1.5x DPR · Soft shadow halus' },
  { id: 'high', label: 'Tinggi', desc: '2x DPR · Shadow 2048px detail' },
];

const SEATBELT_COLORS = [
  { name: 'Hitam', hex: '#17191e' },
  { name: 'Merah', hex: '#dc2626' },
  { name: 'Kuning', hex: '#eab308' },
  { name: 'Biru', hex: '#2563eb' },
  { name: 'Tan', hex: '#a36b41' },
];

const AMBIENT_COLORS = [
  { name: 'Putih', hex: '#edeae3' },
  { name: 'Tosca', hex: '#3aa09a' },
  { name: 'Terakota', hex: '#a9583f' },
  { name: 'Amber', hex: '#d9913b' },
  { name: 'Biru Es', hex: '#6fb3d2' },
  { name: 'Merah', hex: '#b83c48' },
];

const HEADLIGHT_PRESETS = [
  { name: 'Xenon Putih', hex: '#e8f4ff' },
  { name: 'GT Kuning', hex: '#facc15' },
  { name: 'Halogen', hex: '#ffd28a' },
  { name: 'Biru Es', hex: '#67e8f9' },
  { name: 'Tosca', hex: '#3aa09a' },
  { name: 'Merah', hex: '#ff3b5c' },
];

function ColorPickerRow({
  label,
  value,
  onChange,
  isLight,
}: {
  label: string;
  value: string;
  onChange: (hex: string) => void;
  isLight: boolean;
}) {
  return (
    <label
      className={`flex cursor-pointer items-center justify-between rounded-xl border px-3 py-2 transition-colors ${
        isLight
          ? 'border-black/10 bg-black/[0.02] hover:border-black/25'
          : 'border-white/10 bg-white/[0.03] hover:border-white/25'
      }`}
    >
      <span className="text-[11px] font-medium">{label}</span>
      <div className="flex items-center gap-2">
        <span className="font-mono text-[10px] uppercase opacity-70">{value}</span>
        <span
          className="relative h-5 w-5 overflow-hidden rounded-full ring-1 ring-black/25"
          style={{ backgroundColor: value }}
        >
          <input
            type="color"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          />
        </span>
      </div>
    </label>
  );
}

function SliderRow({
  label,
  value,
  min,
  max,
  step,
  display,
  onChange,
  mutedClass,
  isLight,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  display: string;
  onChange: (val: number) => void;
  mutedClass: string;
  isLight: boolean;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-[11px]">
        <span className="font-medium">{label}</span>
        <span className={`font-mono ${mutedClass}`}>{display}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className={`h-1.5 w-full cursor-pointer appearance-none rounded-full ${
          isLight
            ? 'bg-black/15 accent-[#121417]'
            : 'bg-white/15 accent-[#F2EFE9]'
        }`}
      />
    </div>
  );
}

function MinimalSwitch({
  checked,
  onChange,
  label,
  isLight,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
  isLight: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors duration-200 ${
        checked
          ? isLight
            ? 'border-[#121417] bg-[#121417]'
            : 'border-[#EDEAE3] bg-[#EDEAE3]'
          : isLight
          ? 'border-black/20 bg-black/10'
          : 'border-white/20 bg-white/10'
      }`}
    >
      <span
        className={`inline-block h-3.5 w-3.5 transform rounded-full transition-transform duration-200 ${
          checked
            ? isLight
              ? 'translate-x-[18px] bg-[#F2EFE9]'
              : 'translate-x-[18px] bg-[#121417]'
            : isLight
            ? 'translate-x-[2px] bg-[#121417]/50'
            : 'translate-x-[2px] bg-[#F2EFE9]/60'
        }`}
      />
    </button>
  );
}

function OptionPill({
  label,
  sublabel,
  active,
  onClick,
  isLight,
}: {
  label: string;
  sublabel?: string;
  active: boolean;
  onClick: () => void;
  isLight: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex flex-col items-center justify-center rounded-xl border px-2 py-2 text-center transition-all active:scale-[0.98] ${
        active
          ? isLight
            ? 'border-[#121417]/60 bg-[#121417]/10 text-[#121417]'
            : 'border-white/60 bg-white/[0.12] text-[#F2EFE9]'
          : isLight
          ? 'border-black/10 bg-black/[0.025] text-[#121417]/65 hover:border-black/25 hover:text-[#121417]'
          : 'border-white/10 bg-white/[0.03] text-[#9A9DA0] hover:border-white/25 hover:text-[#F2EFE9]'
      }`}
    >
      <span className="text-[11px] font-semibold leading-tight">{label}</span>
      {sublabel && (
        <span
          className={`mt-0.5 font-mono text-[9px] leading-tight ${
            active ? 'opacity-80' : 'opacity-65'
          }`}
        >
          {sublabel}
        </span>
      )}
    </button>
  );
}

export function ControlPanel() {
  const vehicles = useConfiguratorStore((s) => s.vehicles);
  const options = useConfiguratorStore((s) => s.options);
  const activeVehicleId = useConfiguratorStore((s) => s.activeVehicleId);
  const setActiveVehicle = useConfiguratorStore((s) => s.setActiveVehicle);
  const selectedOptions = useConfiguratorStore((s) => s.selectedOptions);
  const customLab = useConfiguratorStore((s) => s.customLab);
  const updateCustomLab = useConfiguratorStore((s) => s.updateCustomLab);
  const resetCustomLab = useConfiguratorStore((s) => s.resetCustomLab);
  const graphicsQuality = useConfiguratorStore((s) => s.graphicsQuality);
  const setGraphicsQuality = useConfiguratorStore((s) => s.setGraphicsQuality);
  const uploadedModelName = useConfiguratorStore((s) => s.uploadedModelName);
  const setCustomModelUrl = useConfiguratorStore((s) => s.setCustomModelUrl);
  const clearUploadedModel = useConfiguratorStore((s) => s.clearUploadedModel);
  const setOption = useConfiguratorStore((s) => s.setOption);
  const lightsOn = useConfiguratorStore((s) => s.lightsOn);
  const toggleLights = useConfiguratorStore((s) => s.toggleLights);
  const setLightsOn = useConfiguratorStore((s) => s.setLightsOn);
  const setCameraPreset = useConfiguratorStore((s) => s.setCameraPreset);
  const focusCameraTarget = useConfiguratorStore((s) => s.focusCameraTarget);
  const setSummaryModalOpen = useConfiguratorStore((s) => s.setSummaryModalOpen);
  const isPanelCollapsed = useConfiguratorStore((s) => s.isPanelCollapsed);
  const setPanelCollapsed = useConfiguratorStore((s) => s.setPanelCollapsed);
  const togglePanelCollapsed = useConfiguratorStore((s) => s.togglePanelCollapsed);
  const isAuthModalOpen = useConfiguratorStore((s) => s.isAuthModalOpen);
  const isGarageOpen = useConfiguratorStore((s) => s.isGarageOpen);
  const isSummaryModalOpen = useConfiguratorStore((s) => s.isSummaryModalOpen);
  const lastPriceDelta = useConfiguratorStore((s) => s.lastPriceDelta);
  const clearLastPriceDelta = useConfiguratorStore((s) => s.clearLastPriceDelta);
  const screenshotFn = useConfiguratorStore((s) => s.screenshotFn);
  const user = useConfiguratorStore((s) => s.user);
  const setAuthModalOpen = useConfiguratorStore((s) => s.setAuthModalOpen);
  const addSavedConfiguration = useConfiguratorStore((s) => s.addSavedConfiguration);
  const updateSavedConfiguration = useConfiguratorStore((s) => s.updateSavedConfiguration);
  const editingConfigId = useConfiguratorStore((s) => s.editingConfigId);
  const editingConfigTitle = useConfiguratorStore((s) => s.editingConfigTitle);
  const clearEditingConfig = useConfiguratorStore((s) => s.clearEditingConfig);
  const isMobileDrawerOpen = useConfiguratorStore((s) => s.isMobileDrawerOpen);
  const setMobileDrawerOpen = useConfiguratorStore((s) => s.setMobileDrawerOpen);
  const showToast = useConfiguratorStore((s) => s.showToast);

  const [stepIndex, setStepIndex] = useState(0);
  const [isSaving, setIsSaving] = useState(false);
  const [showSaveInput, setShowSaveInput] = useState(false);
  const [saveAsNew, setSaveAsNew] = useState(false);
  const [configTitle, setConfigTitle] = useState('');
  const [isMobileExpanded, setIsMobileExpanded] = useState(false);
  const [dragOffsetY, setDragOffsetY] = useState(0);
  const [isDraggingSheet, setIsDraggingSheet] = useState(false);
  const dragStartYRef = useRef<number | null>(null);
  const desktopPanelRef = useRef<HTMLElement | null>(null);
  const mobilePanelRef = useRef<HTMLElement | null>(null);
  const outsideTapStartRef = useRef<{ x: number; y: number } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isMobileDrawerOpen) {
      setIsMobileExpanded(false);
      setDragOffsetY(0);
      setIsDraggingSheet(false);
      dragStartYRef.current = null;
    }
  }, [isMobileDrawerOpen]);

  // Click / tap outside Control Panel closes it on BOTH desktop & mobile
  // (distinguishes quick tap < 6px from drag/orbit so rotating the 3D car never closes the panel!)
  useEffect(() => {
    const isInsideProtectedElement = (target: EventTarget | null) => {
      if (!(target instanceof Element)) return false;
      if (desktopPanelRef.current?.contains(target)) return true;
      if (mobilePanelRef.current?.contains(target)) return true;
      if (target.closest('header')) return true;
      if (target.closest('[aria-label="Preset kamera"]')) return true;
      if (target.closest('[aria-label="Kontrol cepat"]')) return true;
      if (target.closest('[data-keep-panel-open]')) return true;
      if (target.closest('button, a, input, select, textarea, [role="dialog"]')) return true;
      return false;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (isAuthModalOpen || isGarageOpen || isSummaryModalOpen) {
        outsideTapStartRef.current = null;
        return;
      }
      if (!isMobileDrawerOpen && isPanelCollapsed) {
        outsideTapStartRef.current = null;
        return;
      }
      if (isInsideProtectedElement(e.target)) {
        outsideTapStartRef.current = null;
        return;
      }
      outsideTapStartRef.current = { x: e.clientX, y: e.clientY };
    };

    const onPointerUp = (e: PointerEvent) => {
      const start = outsideTapStartRef.current;
      outsideTapStartRef.current = null;
      if (!start) return;

      const dx = e.clientX - start.x;
      const dy = e.clientY - start.y;
      if (Math.hypot(dx, dy) >= 6) return; // User dragged to rotate 3D car — keep panel open!

      const isMobile = window.innerWidth < 1024;
      if (isMobile && isMobileDrawerOpen) {
        setMobileDrawerOpen(false);
      } else if (!isMobile && !isPanelCollapsed) {
        setPanelCollapsed(true);
      }
    };

    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('pointerup', onPointerUp, true);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('pointerup', onPointerUp, true);
    };
  }, [
    isAuthModalOpen,
    isGarageOpen,
    isSummaryModalOpen,
    isMobileDrawerOpen,
    isPanelCollapsed,
    setMobileDrawerOpen,
    setPanelCollapsed,
  ]);

  // Responsive keyboard shortcuts: Esc closes panel, P toggles desktop panel
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target;
      const isTyping =
        target instanceof HTMLElement &&
        (['input', 'textarea', 'select'].includes(target.tagName.toLowerCase()) ||
          target.isContentEditable);
      if (isTyping || e.metaKey || e.ctrlKey || e.altKey) return;
      if (isAuthModalOpen || isGarageOpen || isSummaryModalOpen || showSaveInput) return;

      if (e.key === 'Escape') {
        if (isMobileDrawerOpen) {
          setMobileDrawerOpen(false);
        } else if (!isPanelCollapsed) {
          setPanelCollapsed(true);
        }
      } else if (e.key.toLowerCase() === 'p') {
        togglePanelCollapsed();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    isAuthModalOpen,
    isGarageOpen,
    isSummaryModalOpen,
    showSaveInput,
    isMobileDrawerOpen,
    isPanelCollapsed,
    setMobileDrawerOpen,
    setPanelCollapsed,
    togglePanelCollapsed,
  ]);

  const handleSheetPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStartYRef.current = e.clientY;
    setIsDraggingSheet(true);
    setDragOffsetY(0);
  };

  const handleSheetPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (dragStartYRef.current === null) return;
    const deltaY = e.clientY - dragStartYRef.current;
    // Allow dragging down freely and slight elastic pull up
    setDragOffsetY(Math.max(-90, deltaY));
  };

  const handleSheetPointerEnd = () => {
    if (dragStartYRef.current === null) return;
    const deltaY = dragOffsetY;
    dragStartYRef.current = null;
    setIsDraggingSheet(false);
    setDragOffsetY(0);

    if (Math.abs(deltaY) < 10) {
      // Quick tap toggles Luas / Ringkas
      setIsMobileExpanded((prev) => !prev);
      return;
    }

    if (deltaY > 65) {
      // Swipe down: Luas -> Ringkas, or Ringkas -> Close drawer
      if (isMobileExpanded) {
        setIsMobileExpanded(false);
      } else {
        setMobileDrawerOpen(false);
      }
    } else if (deltaY < -45) {
      // Swipe up: Expand to Luas
      setIsMobileExpanded(true);
    }
  };

  useEffect(() => {
    if (!lastPriceDelta) return;
    const t = window.setTimeout(() => clearLastPriceDelta(), 2200);
    return () => window.clearTimeout(t);
  }, [lastPriceDelta, clearLastPriceDelta]);

  const activeStep = STEPS[stepIndex] ?? STEPS[0]!;
  const isLastStep = stepIndex === STEPS.length - 1;
  const activeVehicle = vehicles.find((v) => v.id === activeVehicleId) ?? vehicles[0];
  const applicableOptions = options.filter(
    (opt) => opt.vehicle_id === null || opt.vehicle_id === activeVehicle?.id
  );

  const paintOptions = applicableOptions.filter((o) => o.category === 'paint');
  const finishOptions = applicableOptions.filter((o) => o.category === 'finish');
  const trimOptions = applicableOptions.filter((o) => o.category === 'trim');
  const tintOptions = applicableOptions.filter((o) => o.category === 'tint');
  const wheelOptions = applicableOptions.filter((o) => o.category === 'wheel');
  const caliperOptions = applicableOptions.filter((o) => o.category === 'caliper');
  const seatOptions = applicableOptions.filter((o) => o.category === 'interior_seat');
  const dashTrimOptions = applicableOptions.filter((o) => o.category === 'interior_trim');
  const studioOptions = applicableOptions.filter((o) => o.category === 'studio');

  const studioOpt = getActiveOptionByCategory(options, selectedOptions, 'studio');
  const paintOpt = getActiveOptionByCategory(options, selectedOptions, 'paint');
  const finishOpt = getActiveOptionByCategory(options, selectedOptions, 'finish');
  const wheelOpt = getActiveOptionByCategory(options, selectedOptions, 'wheel');
  const caliperOpt = getActiveOptionByCategory(options, selectedOptions, 'caliper');
  const seatOpt = getActiveOptionByCategory(options, selectedOptions, 'interior_seat');
  const isLight = studioOpt?.metadata.theme === 'light';

  const currentPaintHex = customLab.paintHex ?? paintOpt?.metadata.hex ?? '#b84d32';
  const currentRimHex = customLab.rimHex ?? wheelOpt?.metadata.rimColor ?? '#c8cfd8';
  const currentCaliperHex =
    customLab.caliperHex ?? caliperOpt?.metadata.hex ?? wheelOpt?.metadata.caliperColor ?? '#dc2626';
  const currentSeatHex =
    customLab.seatHex ?? seatOpt?.metadata.seatColor ?? seatOpt?.metadata.hex ?? '#1c1f26';

  const breakdown = activeVehicle
    ? calculatePriceBreakdown(activeVehicle, selectedOptions, options)
    : { basePrice: 0, optionsTotal: 0, totalPrice: 0, items: [] };

  const goToStep = (idx: number) => {
    const clamped = Math.max(0, Math.min(STEPS.length - 1, idx));
    setStepIndex(clamped);
    setShowSaveInput(false);
    const target = STEPS[clamped];
    if (target) {
      setCameraPreset(target.camera);
    }
  };

  const handleGlbUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!/\.(glb|gltf)$/i.test(file.name)) {
      showToast('Pilih file model 3D berformat .glb atau .gltf', 'error');
      e.target.value = '';
      return;
    }
    const blobUrl = URL.createObjectURL(file);
    setCustomModelUrl(blobUrl, file.name);
    setCameraPreset('hero');
    showToast(`Model "${file.name}" berhasil dimuat`, 'success');
    e.target.value = '';
  };

  const openSaveDialog = (asNew: boolean) => {
    setSaveAsNew(asNew);
    setConfigTitle(
      !asNew && editingConfigTitle
        ? editingConfigTitle
        : editingConfigTitle
        ? `${editingConfigTitle} Copy`
        : ''
    );
    setShowSaveInput(true);
  };

  const handleSaveSubmit = async () => {
    if (!activeVehicle) return;
    if (!user) {
      setAuthModalOpen(true);
      showToast('Silakan masuk untuk menyimpan konfigurasi ke Supabase', 'info');
      return;
    }

    const isUpdating = Boolean(editingConfigId && !saveAsNew);
    const trimmed =
      configTitle.trim() ||
      (isUpdating && editingConfigTitle ? editingConfigTitle : `${activeVehicle.name} Spec`);

    setIsSaving(true);
    try {
      const snapshot = screenshotFn ? screenshotFn() : null;
      const thumbnailUrl = await uploadConfigThumbnail(user.id, snapshot);

      const endpoint = isUpdating
        ? `/api/configurations/${editingConfigId}`
        : '/api/configurations';
      const res = await fetch(endpoint, {
        method: isUpdating ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          vehicle_id: activeVehicle.id,
          title: trimmed,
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
        showToast(`"${trimmed}" berhasil diperbarui`, 'success');
      } else {
        addSavedConfiguration(saved);
        showToast(`"${trimmed}" tersimpan di Garage`, 'success');
      }
      setConfigTitle('');
      setShowSaveInput(false);
      setSaveAsNew(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  // Unified calm editorial palette (Putih Lontar #EDEAE3 primary CTA, zero cyan/amber clash)
  const surfaceClass = isLight
    ? 'bg-[#F2EFE9]/95 border-black/15 text-[#121417]'
    : 'bg-[#1B1E23]/95 border-white/15 text-[#F2EFE9]';

  const footerClass = isLight
    ? 'bg-[#F2EFE9] border-black/10'
    : 'bg-[#1B1E23] border-white/10';

  const mutedText = isLight ? 'text-[#121417]/65' : 'text-[#9A9DA0]';
  const cardBorder = isLight ? 'border-black/10 bg-black/[0.025]' : 'border-white/10 bg-white/[0.03]';
  const cardHover = isLight ? 'hover:border-black/25 hover:bg-black/[0.05]' : 'hover:border-white/25 hover:bg-white/[0.07]';
  const activeCard = isLight
    ? 'border-[#121417]/60 bg-[#121417]/10 text-[#121417]'
    : 'border-white/60 bg-white/[0.12] text-[#F2EFE9]';
  const dividerClass = isLight ? 'border-black/10' : 'border-white/10';
  const primaryBtn = isLight
    ? 'bg-[#121417] text-[#F2EFE9] hover:bg-[#1e2228]'
    : 'bg-[#EDEAE3] text-[#121417] hover:bg-white';
  const secondaryBtn = isLight
    ? 'border-black/15 text-[#121417]/75 hover:border-black/35 hover:text-[#121417]'
    : 'border-white/15 text-[#9A9DA0] hover:border-white/30 hover:text-[#F2EFE9]';

  const scrollFadeClass = isLight
    ? 'from-[#F2EFE9] via-[#F2EFE9]/70 to-transparent'
    : 'from-[#1B1E23] via-[#1B1E23]/70 to-transparent';

  const panelBody = (
    <div className="flex h-full flex-col">
      <input
        ref={fileInputRef}
        type="file"
        accept=".glb,.gltf"
        className="hidden"
        onChange={handleGlbUpload}
      />

      {/* Panel Header (Desktop: brand/model + Tutup; Mobile: compact 1-row Mobil switcher + Akun to maximize custom area) */}
      <div className="hidden shrink-0 items-start justify-between gap-2 px-5 pb-3 pt-4 lg:flex">
        <div className="min-w-0">
          <p className={`text-[10px] font-semibold uppercase tracking-[0.22em] ${mutedText}`}>
            {uploadedModelName ? 'Model Kustom .GLB' : activeVehicle?.brand ?? 'BMW'}
          </p>
          <h1 className="font-display mt-0.5 truncate text-base font-semibold leading-tight">
            {uploadedModelName
              ? uploadedModelName.replace(/\.(glb|gltf)$/i, '')
              : activeVehicle?.name ?? 'BMW 3 Series Touring (F31)'}
          </h1>
        </div>
        <button
          type="button"
          onClick={togglePanelCollapsed}
          title="Sembunyikan panel (Full Showroom)"
          aria-label="Sembunyikan panel"
          className={`flex shrink-0 rounded-full border px-3 py-1.5 text-[11px] font-medium transition-colors ${secondaryBtn}`}
        >
          Tutup
        </button>
      </div>

      {/* Desktop Vehicle Switcher (only when > 1 vehicle exists) */}
      {activeVehicle && vehicles.length > 1 && (
        <div className="hidden shrink-0 px-4 pb-2.5 lg:block">
          <label className="sr-only" htmlFor="desktop-vehicle-select">
            Pilih Mobil
          </label>
          <div className="flex items-center gap-2">
            <span className={`shrink-0 text-[10px] font-semibold uppercase tracking-[0.14em] ${mutedText}`}>
              Mobil
            </span>
            <select
              id="desktop-vehicle-select"
              value={activeVehicle.id}
              onChange={(e) => setActiveVehicle(e.target.value)}
              className={`min-w-0 flex-1 rounded-xl border px-3 py-2 text-xs font-semibold outline-none transition-colors ${
                isLight
                  ? 'border-black/15 bg-black/[0.04] text-[#121417] focus:border-[#121417]/50'
                  : 'border-white/15 bg-white/[0.06] text-[#F2EFE9] focus:border-white/50'
              }`}
            >
              {vehicles.map((v) => (
                <option
                  key={v.id}
                  value={v.id}
                  className={isLight ? 'bg-[#F2EFE9] text-[#121417]' : 'bg-[#1B1E23] text-[#F2EFE9]'}
                >
                  {v.name} ({v.year}) — {formatCurrency(v.base_price)}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {/* Mobile Compact 1-Row Header: Vehicle Switcher + Akun (zero duplicate title/Tutup!) */}
      <div className="flex shrink-0 items-center gap-2 px-3.5 pb-2 pt-0.5 lg:hidden">
        {activeVehicle && (
          <select
            aria-label="Pilih Mobil"
            value={activeVehicle.id}
            onChange={(e) => setActiveVehicle(e.target.value)}
            className={`min-w-0 flex-1 rounded-xl border px-3 py-1.5 text-xs font-semibold outline-none transition-colors ${
              isLight
                ? 'border-black/15 bg-black/[0.04] text-[#121417] focus:border-[#121417]/50'
                : 'border-white/15 bg-white/[0.06] text-[#F2EFE9] focus:border-white/50'
            }`}
          >
            {vehicles.map((v) => (
              <option
                key={v.id}
                value={v.id}
                className={isLight ? 'bg-[#F2EFE9] text-[#121417]' : 'bg-[#1B1E23] text-[#F2EFE9]'}
              >
                {v.name} · {formatCurrency(v.base_price)}
              </option>
            ))}
          </select>
        )}
        <button
          type="button"
          onClick={() => {
            setMobileDrawerOpen(false);
            setAuthModalOpen(true);
          }}
          className={`shrink-0 rounded-xl border px-3 py-1.5 text-[11px] font-medium ${secondaryBtn}`}
        >
          {user ? user.email.split('@')[0] : 'Akun'}
        </button>
      </div>

      {/* Active Editing Banner */}
      {editingConfigId && editingConfigTitle && (
        <div
          className={`mx-4 mb-2.5 flex items-center justify-between gap-2 rounded-xl border px-3 py-1.5 text-[11px] ${cardBorder}`}
        >
          <span className="truncate">
            <span className={mutedText}>Mengedit: </span>
            <span className="font-semibold">{editingConfigTitle}</span>
          </span>
          <button
            type="button"
            onClick={() => {
              clearEditingConfig();
              showToast('Mode edit selesai', 'info');
            }}
            className={`shrink-0 text-[10px] font-medium underline ${mutedText} hover:opacity-100`}
          >
            Selesai
          </button>
        </div>
      )}

      {/* Larger, Touch-Friendly Unified Neutral 5-Step Guided Stepper */}
      <div className="shrink-0 px-3.5 pb-2 lg:px-4 lg:pb-3.5">
        <div className="grid grid-cols-5 gap-1.5">
          {STEPS.map((step, idx) => {
            const active = idx === stepIndex;
            const passed = idx < stepIndex;
            return (
              <button
                key={step.id}
                type="button"
                onClick={() => goToStep(idx)}
                className={`flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-xl border px-1 py-1.5 text-center transition-all active:scale-[0.97] lg:min-h-[60px] lg:gap-1.5 lg:py-2.5 ${
                  active
                    ? isLight
                      ? 'border-[#121417]/70 bg-[#121417]/10 text-[#121417] shadow-sm'
                      : 'border-white/60 bg-white/15 text-[#F2EFE9] shadow-sm'
                    : passed
                    ? isLight
                      ? 'border-black/15 bg-black/[0.04] text-[#121417]/85 hover:border-black/30'
                      : 'border-white/15 bg-white/5 text-[#F2EFE9]/85 hover:border-white/30'
                    : isLight
                    ? 'border-black/5 bg-transparent text-[#121417]/65 hover:border-black/15 hover:bg-black/[0.04] hover:text-[#121417]'
                    : 'border-white/5 bg-transparent text-[#9A9DA0] hover:border-white/15 hover:bg-white/5 hover:text-[#F2EFE9]'
                }`}
              >
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold lg:h-7 lg:w-7 lg:text-xs ${
                    active
                      ? isLight
                        ? 'bg-[#121417] text-[#F2EFE9]'
                        : 'bg-[#EDEAE3] text-[#121417]'
                      : passed
                      ? isLight
                        ? 'bg-[#121417]/20 text-[#121417]'
                        : 'bg-white/20 text-[#F2EFE9]'
                      : isLight
                      ? 'bg-black/10 text-[#121417]/70'
                      : 'bg-white/10 text-[#9A9DA0]'
                  }`}
                >
                  {idx + 1}
                </span>
                <span className="max-w-full truncate text-[9.5px] font-semibold leading-tight tracking-tight lg:text-[10.5px]">
                  {step.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className={`shrink-0 border-t ${dividerClass}`} />

      {/* Scrollable Options Area (overflow-hidden + z-10 footer guarantees ZERO overlap!) */}
      <div className="relative min-h-0 flex-1 overflow-hidden">
        <div
          className={`h-full space-y-4 overflow-y-auto px-4 pb-8 pt-3 showroom-scroll lg:space-y-5 lg:px-5 lg:pb-10 lg:pt-4 ${
            isLight ? 'showroom-scroll-light' : ''
          }`}
        >
          {/* ================= STEP 1: EKSTERIOR ================= */}
          {activeStep.id === 'eksterior' && (
            <>
              {/* Frameless Paint Swatches */}
              <section className="space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em]">
                    Cat Bodi & Finishing
                  </h2>
                  <span className={`font-mono text-[10px] ${mutedText}`}>
                    {customLab.paintHex
                      ? `Kustom (${customLab.paintHex})`
                      : `${paintOpt?.name ?? ''} · ${formatDelta(paintOpt?.price ?? 0)}`}
                  </span>
                </div>

                <div className="grid grid-cols-4 gap-x-2 gap-y-3.5 py-1">
                  {paintOptions.map((opt) => {
                    const selected = !customLab.paintHex && selectedOptions.paint === opt.id;
                    const hex = opt.metadata.hex ?? '#14171d';
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setOption('paint', opt.id)}
                        title={`${opt.name} (${formatDelta(opt.price)})`}
                        className="group flex flex-col items-center gap-1.5 rounded-xl py-0.5 text-center transition-opacity focus:outline-none"
                      >
                        <span
                          className={`h-9 w-9 rounded-full transition-all duration-200 ${
                            selected
                              ? isLight
                                ? 'ring-2 ring-[#121417] ring-offset-2 ring-offset-[#F2EFE9]'
                                : 'ring-2 ring-[#F2EFE9] ring-offset-2 ring-offset-[#1B1E23]'
                              : 'ring-1 ring-black/25 group-hover:scale-105'
                          }`}
                          style={{ backgroundColor: hex }}
                        />
                        <span
                          className={`max-w-full truncate text-[10px] leading-none transition-colors ${
                            selected
                              ? 'font-semibold opacity-100'
                              : `${mutedText} group-hover:opacity-100`
                          }`}
                        >
                          {opt.name.split(' ')[1] ?? opt.name}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <ColorPickerRow
                  label="Warna Cat Bebas"
                  value={currentPaintHex}
                  onChange={(hex) => updateCustomLab({ paintHex: hex })}
                  isLight={isLight}
                />

                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                  {finishOptions.map((opt) => (
                    <OptionPill
                      key={opt.id}
                      label={opt.name}
                      sublabel={formatDelta(opt.price)}
                      active={selectedOptions.finish === opt.id}
                      isLight={isLight}
                      onClick={() => setOption('finish', opt.id)}
                    />
                  ))}
                </div>

                <div className="flex items-center justify-between pt-0.5 text-[11px]">
                  <div>
                    <span className="font-medium">Two-Tone (Atap Hitam Kontras)</span>
                    <span className={`ml-2 font-mono text-[9px] ${mutedText}`}>Termasuk</span>
                  </div>
                  <MinimalSwitch
                    checked={customLab.twoToneRoof}
                    onChange={() => updateCustomLab({ twoToneRoof: !customLab.twoToneRoof })}
                    label="Two-Tone Atap Hitam Kontras"
                    isLight={isLight}
                  />
                </div>
              </section>

              <div className={`border-t ${dividerClass}`} />

              {/* Chrome Delete & Kaca Film */}
              <section className="space-y-3">
                <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em]">
                  Trim Eksterior (Chrome Delete)
                </h2>
                <div className="grid grid-cols-3 gap-1.5">
                  {trimOptions.map((opt) => (
                    <OptionPill
                      key={opt.id}
                      label={opt.name}
                      sublabel={formatDelta(opt.price)}
                      active={selectedOptions.trim === opt.id}
                      isLight={isLight}
                      onClick={() => setOption('trim', opt.id)}
                    />
                  ))}
                </div>

                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold uppercase tracking-[0.14em]">Kaca Film</span>
                    <span className={`font-mono ${mutedText}`}>
                      {Math.round(customLab.windowTint * 100)}%
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {tintOptions.map((opt) => (
                      <OptionPill
                        key={opt.id}
                        label={opt.name}
                        sublabel={formatDelta(opt.price)}
                        active={selectedOptions.tint === opt.id}
                        isLight={isLight}
                        onClick={() => setOption('tint', opt.id)}
                      />
                    ))}
                  </div>
                </div>
              </section>

              <div className={`border-t ${dividerClass}`} />

              {/* Body Kit & Aero */}
              <section className="space-y-2.5">
                <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em]">
                  Body Kit & Aero
                </h2>
                <div className="grid grid-cols-3 gap-1.5">
                  <OptionPill
                    label="Front Lip"
                    sublabel="Termasuk"
                    active={customLab.frontLip}
                    isLight={isLight}
                    onClick={() => updateCustomLab({ frontLip: !customLab.frontLip })}
                  />
                  <OptionPill
                    label="Side Skirt"
                    sublabel="Termasuk"
                    active={customLab.sideSkirts}
                    isLight={isLight}
                    onClick={() => updateCustomLab({ sideSkirts: !customLab.sideSkirts })}
                  />
                  <OptionPill
                    label="Diffuser"
                    sublabel="Termasuk"
                    active={customLab.rearDiffuser}
                    isLight={isLight}
                    onClick={() => updateCustomLab({ rearDiffuser: !customLab.rearDiffuser })}
                  />
                </div>

                <div className="space-y-1.5 pt-1">
                  <span className={`text-[10px] uppercase tracking-wider ${mutedText}`}>
                    Spoiler / Wing Belakang
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'none', label: 'Standar' },
                        { id: 'ducktail', label: 'Ducktail' },
                        { id: 'gt-wing', label: 'GT Wing' },
                      ] as Array<{ id: SpoilerStyle; label: string }>
                    ).map((s) => (
                      <OptionPill
                        key={s.id}
                        label={s.label}
                        active={customLab.spoilerStyle === s.id}
                        isLight={isLight}
                        onClick={() => {
                          updateCustomLab({ spoilerStyle: s.id });
                          if (s.id !== 'none') setCameraPreset('rear');
                        }}
                      />
                    ))}
                  </div>
                </div>
              </section>

              <div className={`border-t ${dividerClass}`} />

              {/* Knalpot & Suara */}
              <section className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em]">
                    Knalpot (Exhaust)
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      playExhaustRev(customLab.exhaustStyle);
                      setCameraPreset('rear');
                      showToast(`Revving ${customLab.exhaustStyle.toUpperCase()} exhaust`, 'info');
                    }}
                    className={`rounded-full border px-3 py-1 text-[10px] font-semibold uppercase tracking-wider transition-all active:scale-95 ${secondaryBtn}`}
                  >
                    Test Rev
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'single', label: 'Single' },
                      { id: 'dual', label: 'Dual' },
                      { id: 'quad', label: 'Quad' },
                    ] as Array<{ id: ExhaustStyle; label: string }>
                  ).map((ex) => (
                    <OptionPill
                      key={ex.id}
                      label={ex.label}
                      active={customLab.exhaustStyle === ex.id}
                      isLight={isLight}
                      onClick={() => {
                        updateCustomLab({ exhaustStyle: ex.id });
                        setCameraPreset('rear');
                      }}
                    />
                  ))}
                </div>
              </section>

              <div className={`border-t ${dividerClass}`} />

              {/* Lampu Depan / DRL & Smoked */}
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em]">
                    Lampu & DRL
                  </h2>
                  <MinimalSwitch
                    checked={lightsOn}
                    onChange={toggleLights}
                    label="Saklar lampu utama"
                    isLight={isLight}
                  />
                </div>

                <div className="flex items-center justify-between gap-2 py-0.5">
                  {HEADLIGHT_PRESETS.map((preset) => {
                    const active =
                      customLab.headlightColor.toLowerCase() === preset.hex.toLowerCase();
                    return (
                      <button
                        key={preset.hex}
                        type="button"
                        title={preset.name}
                        onClick={() => {
                          updateCustomLab({ headlightColor: preset.hex });
                          if (!lightsOn) setLightsOn(true);
                        }}
                        className={`h-7 w-7 rounded-full transition-all ${
                          active
                            ? isLight
                              ? 'ring-2 ring-[#121417] ring-offset-2 ring-offset-[#F2EFE9]'
                              : 'ring-2 ring-[#F2EFE9] ring-offset-2 ring-offset-[#1B1E23]'
                            : 'ring-1 ring-black/25 hover:scale-110'
                        }`}
                        style={{ backgroundColor: preset.hex }}
                      />
                    );
                  })}
                </div>

                <SliderRow
                  label="Intensitas Lampu"
                  value={customLab.headlightIntensity}
                  min={0.8}
                  max={4.5}
                  step={0.1}
                  display={`${Math.round((customLab.headlightIntensity / 2.8) * 100)}%`}
                  onChange={(v) => {
                    updateCustomLab({ headlightIntensity: v });
                    if (!lightsOn) setLightsOn(true);
                  }}
                  mutedClass={mutedText}
                  isLight={isLight}
                />

                <div className="grid grid-cols-3 gap-1.5">
                  <OptionPill
                    label="Lampu Kabut"
                    active={customLab.fogLightsOn}
                    isLight={isLight}
                    onClick={() => updateCustomLab({ fogLightsOn: !customLab.fogLightsOn })}
                  />
                  <OptionPill
                    label="Beam Lantai"
                    active={customLab.headlightBeam}
                    isLight={isLight}
                    onClick={() => updateCustomLab({ headlightBeam: !customLab.headlightBeam })}
                  />
                  <OptionPill
                    label="Smoked Lens"
                    active={customLab.smokedLights}
                    isLight={isLight}
                    onClick={() => updateCustomLab({ smokedLights: !customLab.smokedLights })}
                  />
                </div>
              </section>
            </>
          )}

          {/* ================= STEP 2: VELG, BAN, KALIPER & STANCE ================= */}
          {activeStep.id === 'velg' && (
            <div className="space-y-5">
              <section className="space-y-2.5">
                <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em]">
                  Warna Velg (Alloy)
                </h2>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { name: 'Silver', hex: '#c8cfd8' },
                    { name: 'Gunmetal', hex: '#4b525c' },
                    { name: 'Bronze', hex: '#a68256' },
                    { name: 'Gloss Black', hex: '#14171c' },
                  ].map((wc) => {
                    const active = currentRimHex.toLowerCase() === wc.hex.toLowerCase();
                    return (
                      <button
                        key={wc.name}
                        type="button"
                        onClick={() => updateCustomLab({ rimHex: wc.hex })}
                        className={`flex items-center gap-2.5 rounded-xl border px-3 py-2 text-left text-xs font-medium transition-all ${
                          active ? activeCard : `${cardBorder} ${cardHover}`
                        }`}
                      >
                        <span
                          className="h-5 w-5 shrink-0 rounded-full ring-1 ring-black/25"
                          style={{ backgroundColor: wc.hex }}
                        />
                        <span>{wc.name}</span>
                      </button>
                    );
                  })}
                </div>
                <ColorPickerRow
                  label="Warna Velg Kustom"
                  value={currentRimHex}
                  onChange={(hex) => updateCustomLab({ rimHex: hex })}
                  isLight={isLight}
                />
              </section>

              <section className="space-y-2">
                <span className={`text-[10px] uppercase tracking-wider ${mutedText}`}>
                  Paket Desain Velg
                </span>
                <div className="space-y-1.5">
                  {wheelOptions.map((opt) => {
                    const selected = selectedOptions.wheel === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setOption('wheel', opt.id)}
                        className={`flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-left text-xs transition-all ${
                          selected ? activeCard : `${cardBorder} ${cardHover}`
                        }`}
                      >
                        <div>
                          <p className="font-semibold">{opt.name}</p>
                          <p className={`text-[10px] ${mutedText}`}>
                            {opt.metadata.size} · {opt.metadata.description}
                          </p>
                        </div>
                        <span className="font-mono text-[10px]">{formatDelta(opt.price)}</span>
                      </button>
                    );
                  })}
                </div>
              </section>

              <div className={`border-t ${dividerClass}`} />

              <section className="space-y-2">
                <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em]">
                  Tekstur Ban
                </h2>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'street', label: 'Street' },
                      { id: 'semi-slick', label: 'Semi-Slick' },
                      { id: 'wet-shine', label: 'Tire Shine' },
                    ] as Array<{ id: TireTextureStyle; label: string }>
                  ).map((t) => (
                    <OptionPill
                      key={t.id}
                      label={t.label}
                      active={customLab.tireTexture === t.id}
                      isLight={isLight}
                      onClick={() => updateCustomLab({ tireTexture: t.id })}
                    />
                  ))}
                </div>
              </section>

              <div className={`border-t ${dividerClass}`} />

              <section className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em]">
                    Kaliper Rem
                  </h2>
                  <span className={`font-mono text-[10px] ${mutedText}`}>
                    {customLab.caliperHex
                      ? `Kustom (${customLab.caliperHex})`
                      : `${caliperOpt?.name ?? ''} · ${formatDelta(caliperOpt?.price ?? 0)}`}
                  </span>
                </div>
                <div className="grid grid-cols-5 gap-2 py-1">
                  {caliperOptions.map((opt) => {
                    const hex = opt.metadata.hex ?? '#dc2626';
                    const active = !customLab.caliperHex && selectedOptions.caliper === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        title={`${opt.name} (${formatDelta(opt.price)})`}
                        onClick={() => setOption('caliper', opt.id)}
                        className="group flex flex-col items-center gap-1.5"
                      >
                        <span
                          className={`h-7 w-7 rounded-full transition-all ${
                            active
                              ? isLight
                                ? 'ring-2 ring-[#121417] ring-offset-2 ring-offset-[#F2EFE9]'
                                : 'ring-2 ring-[#F2EFE9] ring-offset-2 ring-offset-[#1B1E23]'
                              : 'ring-1 ring-black/25 group-hover:scale-105'
                          }`}
                          style={{ backgroundColor: hex }}
                        />
                        <span
                          className={`text-[9px] ${
                            active ? 'font-semibold opacity-100' : mutedText
                          }`}
                        >
                          {opt.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <ColorPickerRow
                  label="Warna Kaliper Kustom"
                  value={currentCaliperHex}
                  onChange={(hex) => updateCustomLab({ caliperHex: hex })}
                  isLight={isLight}
                />
              </section>

              <div className={`border-t ${dividerClass}`} />

              <section className="space-y-2.5">
                <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em]">
                  Stance / Suspensi
                </h2>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { label: 'Stock', val: 0 },
                    { label: 'Sport', val: -0.028 },
                    { label: 'Slammed', val: -0.052 },
                  ].map((s) => (
                    <OptionPill
                      key={s.label}
                      label={s.label}
                      active={Math.abs(customLab.rideHeight - s.val) < 0.008}
                      isLight={isLight}
                      onClick={() => updateCustomLab({ rideHeight: s.val })}
                    />
                  ))}
                </div>
                <SliderRow
                  label="Tinggi Bodi"
                  value={customLab.rideHeight}
                  min={-0.055}
                  max={0.025}
                  step={0.002}
                  display={`${customLab.rideHeight > 0 ? '+' : ''}${Math.round(customLab.rideHeight * 1000)} mm`}
                  onChange={(v) => updateCustomLab({ rideHeight: v })}
                  mutedClass={mutedText}
                  isLight={isLight}
                />
              </section>
            </div>
          )}

          {/* ================= STEP 3: INTERIOR ================= */}
          {activeStep.id === 'interior' && (
            <div className="space-y-5">
              <section className={`space-y-2 rounded-xl border p-3 ${cardBorder}`}>
                <div className="flex items-center justify-between">
                  <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em]">
                    Sudut Kabin 360°
                  </h2>
                  <span className={`text-[9px] ${mutedText}`}>Geser bebas</span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {INTERIOR_SUBVIEWS.map((view) => (
                    <button
                      key={view.id}
                      type="button"
                      onClick={() =>
                        focusCameraTarget({
                          position: view.position,
                          target: view.target,
                          fov: view.fov,
                        })
                      }
                      className={`rounded-xl border px-2 py-1.5 text-[10px] font-medium transition-colors ${secondaryBtn}`}
                    >
                      {view.label.split(' ')[0]}
                    </button>
                  ))}
                </div>
                <p className={`text-[10px] ${mutedText}`}>
                  Seret di dalam kabin untuk melihat setir, dasbor, jok & pintu.
                </p>
              </section>

              <section className="space-y-2.5">
                <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em]">
                  Jok & Upholstery
                </h2>
                <div className="grid grid-cols-2 gap-2">
                  {seatOptions.map((opt) => {
                    const hex = opt.metadata.seatColor ?? opt.metadata.hex ?? '#1c1f26';
                    const active = !customLab.seatHex && selectedOptions.interior_seat === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setOption('interior_seat', opt.id)}
                        className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs font-medium transition-all ${
                          active ? activeCard : `${cardBorder} ${cardHover}`
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <span
                            className="h-5 w-5 shrink-0 rounded-full ring-1 ring-black/25"
                            style={{ backgroundColor: hex }}
                          />
                          <div className="min-w-0">
                            <p className="truncate leading-tight">{opt.name}</p>
                            <p className={`font-mono text-[9px] ${mutedText}`}>
                              {formatDelta(opt.price)}
                            </p>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'leather', label: 'Kulit' },
                      { id: 'alcantara', label: 'Alcantara' },
                      { id: 'contrast-stitch', label: 'Sport Stitch' },
                    ] as Array<{ id: SeatMaterialStyle; label: string }>
                  ).map((m) => (
                    <OptionPill
                      key={m.id}
                      label={m.label}
                      active={customLab.seatMaterial === m.id}
                      isLight={isLight}
                      onClick={() => updateCustomLab({ seatMaterial: m.id })}
                    />
                  ))}
                </div>
                <ColorPickerRow
                  label="Warna Jok Kustom"
                  value={currentSeatHex}
                  onChange={(hex) => updateCustomLab({ seatHex: hex })}
                  isLight={isLight}
                />
              </section>

              <div className={`border-t ${dividerClass}`} />

              <section className="space-y-2.5">
                <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em]">
                  Trim Dasbor & Konsol
                </h2>
                <div className="grid grid-cols-2 gap-1.5">
                  {dashTrimOptions.map((opt) => (
                    <OptionPill
                      key={opt.id}
                      label={opt.name}
                      sublabel={formatDelta(opt.price)}
                      active={selectedOptions.interior_trim === opt.id}
                      isLight={isLight}
                      onClick={() => setOption('interior_trim', opt.id)}
                    />
                  ))}
                </div>
              </section>

              <div className={`border-t ${dividerClass}`} />

              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em]">
                    Ambient LED Kabin
                  </h2>
                  <MinimalSwitch
                    checked={customLab.ambientInteriorEnabled}
                    onChange={() =>
                      updateCustomLab({
                        ambientInteriorEnabled: !customLab.ambientInteriorEnabled,
                      })
                    }
                    label="Ambient LED Kabin"
                    isLight={isLight}
                  />
                </div>
                <div className="flex items-center justify-between gap-2 py-0.5">
                  {AMBIENT_COLORS.map((ac) => {
                    const active =
                      customLab.ambientInteriorColor.toLowerCase() === ac.hex.toLowerCase();
                    return (
                      <button
                        key={ac.name}
                        type="button"
                        title={ac.name}
                        onClick={() =>
                          updateCustomLab({
                            ambientInteriorColor: ac.hex,
                            ambientInteriorEnabled: true,
                          })
                        }
                        className={`h-7 w-7 rounded-full transition-all ${
                          active
                            ? isLight
                              ? 'ring-2 ring-[#121417] ring-offset-2 ring-offset-[#F2EFE9]'
                              : 'ring-2 ring-[#F2EFE9] ring-offset-2 ring-offset-[#1B1E23]'
                            : 'ring-1 ring-black/25 hover:scale-110'
                        }`}
                        style={{ backgroundColor: ac.hex }}
                      />
                    );
                  })}
                </div>
              </section>

              <div className={`border-t ${dividerClass}`} />

              <section className="space-y-3">
                <div className="space-y-1.5">
                  <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em]">
                    Model Setir
                  </h2>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        { id: 'standard', label: 'Standar' },
                        { id: 'sport-flat', label: 'Sport Flat-Bottom' },
                      ] as Array<{ id: SteeringStyle; label: string }>
                    ).map((st) => (
                      <OptionPill
                        key={st.id}
                        label={st.label}
                        active={customLab.steeringStyle === st.id}
                        isLight={isLight}
                        onClick={() => updateCustomLab({ steeringStyle: st.id })}
                      />
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em]">
                    Warna Sabuk Pengaman
                  </h2>
                  <div className="grid grid-cols-5 gap-2 py-1">
                    {SEATBELT_COLORS.map((sb) => {
                      const active =
                        customLab.seatbeltHex.toLowerCase() === sb.hex.toLowerCase();
                      return (
                        <button
                          key={sb.name}
                          type="button"
                          onClick={() => updateCustomLab({ seatbeltHex: sb.hex })}
                          className="group flex flex-col items-center gap-1.5"
                        >
                          <span
                            className={`h-6 w-6 rounded-full transition-all ${
                              active
                                ? isLight
                                  ? 'ring-2 ring-[#121417] ring-offset-2 ring-offset-[#F2EFE9]'
                                  : 'ring-2 ring-[#F2EFE9] ring-offset-2 ring-offset-[#1B1E23]'
                                : 'ring-1 ring-black/25 group-hover:scale-105'
                            }`}
                            style={{ backgroundColor: sb.hex }}
                          />
                          <span
                            className={`text-[9px] ${
                              active ? 'font-semibold opacity-100' : mutedText
                            }`}
                          >
                            {sb.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </section>
            </div>
          )}

          {/* ================= STEP 4: STUDIO ================= */}
          {activeStep.id === 'studio' && (
            <div className="space-y-5">
              <section>
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em]">
                    Suasana Studio
                  </h2>
                  <span className={`text-[10px] uppercase tracking-wider ${mutedText}`}>
                    Klaten Edition
                  </span>
                </div>
                <div className="space-y-2.5">
                  {studioOptions.map((opt) => {
                    const selected = selectedOptions.studio === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setOption('studio', opt.id)}
                        className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-all ${
                          selected ? activeCard : `${cardBorder} ${cardHover}`
                        }`}
                      >
                        <span
                          className="h-11 w-14 shrink-0 rounded-lg border border-white/15"
                          style={{
                            background:
                              opt.code === 'dark-studio'
                                ? 'radial-gradient(circle at 50% 25%, #2f3540 0%, #121417 75%)'
                                : opt.code === 'daylight-gallery'
                                ? 'linear-gradient(180deg, #f2efe9 0%, #d4d8dc 100%)'
                                : 'linear-gradient(180deg, #251a1d 0%, #6b3b2e 100%)',
                          }}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-semibold">{opt.name}</p>
                            {selected && (
                              <span
                                className={`text-[9px] font-semibold uppercase tracking-wider ${mutedText}`}
                              >
                                Aktif
                              </span>
                            )}
                          </div>
                          <p className={`mt-0.5 text-[10px] leading-snug ${mutedText}`}>
                            {opt.metadata.description}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              <div className={`border-t ${dividerClass}`} />

              <section className={`space-y-2.5 rounded-xl border p-3 ${cardBorder}`}>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold">Lampu Kolong (Underglow)</p>
                    <p className={`text-[10px] ${mutedText}`}>Efek neon lantai halus</p>
                  </div>
                  <MinimalSwitch
                    checked={customLab.underglowEnabled}
                    onChange={() =>
                      updateCustomLab({ underglowEnabled: !customLab.underglowEnabled })
                    }
                    label="Lampu Kolong Underglow"
                    isLight={isLight}
                  />
                </div>
                {customLab.underglowEnabled && (
                  <>
                    <ColorPickerRow
                      label="Warna Cahaya"
                      value={customLab.underglowColor}
                      onChange={(hex) => updateCustomLab({ underglowColor: hex })}
                      isLight={isLight}
                    />
                    <SliderRow
                      label="Intensitas"
                      value={customLab.underglowIntensity}
                      min={0.3}
                      max={2.0}
                      step={0.05}
                      display={`${Math.round(customLab.underglowIntensity * 100)}%`}
                      onChange={(v) => updateCustomLab({ underglowIntensity: v })}
                      mutedClass={mutedText}
                      isLight={isLight}
                    />
                  </>
                )}
              </section>

              <section>
                <div className="mb-2.5">
                  <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em]">
                    Kualitas Grafis
                  </h2>
                </div>
                <div className="space-y-1.5">
                  {QUALITY_MODES.map((q) => {
                    const active = graphicsQuality === q.id;
                    return (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => {
                          setGraphicsQuality(q.id);
                          showToast(`Kualitas grafis: ${q.label}`, 'info');
                        }}
                        className={`flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-left transition-all ${
                          active ? activeCard : `${cardBorder} ${cardHover}`
                        }`}
                      >
                        <div>
                          <p className="text-xs font-semibold">{q.label}</p>
                          <p className={`text-[10px] ${mutedText}`}>{q.desc}</p>
                        </div>
                        {active && (
                          <span
                            className={`text-[9px] font-semibold uppercase tracking-wider ${mutedText}`}
                          >
                            Aktif
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className={`rounded-xl border p-3 ${cardBorder}`}>
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold">Muat File .GLB Lokal</p>
                    <p className={`text-[10px] ${mutedText}`}>
                      Pratinjau model 3D langsung dari komputer.
                    </p>
                  </div>
                  {uploadedModelName && (
                    <button
                      type="button"
                      onClick={clearUploadedModel}
                      className={`text-[10px] font-medium underline ${mutedText}`}
                    >
                      Hapus
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className={`mt-2.5 flex w-full items-center justify-center rounded-xl border border-dashed px-3 py-2 text-[11px] font-medium transition-colors ${secondaryBtn}`}
                >
                  {uploadedModelName ? 'Ganti .GLB' : 'Pilih File .GLB'}
                </button>
              </section>
            </div>
          )}

          {/* ================= STEP 5: RINGKASAN ================= */}
          {activeStep.id === 'ringkasan' && (
            <div className="space-y-4">
              <section className="space-y-2">
                <div className="flex items-center justify-between">
                  <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em]">
                    Modifikasi Aktif
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      resetCustomLab();
                      showToast('Modifikasi kustom direset ke standar', 'info');
                    }}
                    className={`text-[10px] font-medium underline ${mutedText} hover:opacity-100`}
                  >
                    Reset
                  </button>
                </div>
                <div className={`space-y-2 rounded-xl border p-3.5 text-[11px] ${cardBorder}`}>
                  <div className="flex justify-between">
                    <span className={mutedText}>Cat Bodi</span>
                    <span className="font-medium">
                      {customLab.paintHex ? customLab.paintHex : paintOpt?.name}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className={mutedText}>Two-Tone Roof</span>
                    <span className="font-medium">
                      {customLab.twoToneRoof ? 'Gloss Black' : 'Searah Bodi'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className={mutedText}>Chrome Delete</span>
                    <span className="font-medium capitalize">{customLab.chromeDelete}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className={mutedText}>Kaca Film</span>
                    <span className="font-medium">{Math.round(customLab.windowTint * 100)}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className={mutedText}>Body Kit</span>
                    <span className="font-medium">
                      {[
                        customLab.frontLip && 'Lip',
                        customLab.sideSkirts && 'Skirt',
                        customLab.rearDiffuser && 'Diffuser',
                        customLab.spoilerStyle !== 'none' && customLab.spoilerStyle,
                      ]
                        .filter(Boolean)
                        .join(', ') || 'Standar'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className={mutedText}>Knalpot</span>
                    <span className="font-medium capitalize">{customLab.exhaustStyle}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className={mutedText}>Trim Dasbor</span>
                    <span className="font-medium capitalize">
                      {customLab.dashTrim.replace('-', ' ')}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className={mutedText}>Ban & Stance</span>
                    <span className="font-medium capitalize">
                      {customLab.tireTexture} · {Math.round(customLab.rideHeight * 1000)} mm
                    </span>
                  </div>
                </div>
              </section>

              <button
                type="button"
                onClick={() => setSummaryModalOpen(true)}
                className={`flex w-full items-center justify-center rounded-xl border px-4 py-2.5 text-xs font-medium transition-colors ${secondaryBtn}`}
              >
                Lihat Lembar Ringkasan & Foto
              </button>
            </div>
          )}
        </div>

        {/* Soft gradient fade mask above sticky footer so options never look sliced abruptly */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t ${scrollFadeClass}`}
        />
      </div>

      {/* Sticky Footer: Compact on mobile so options have generous room; solid z-10 prevents bleed-through */}
      <div className={`relative z-10 shrink-0 space-y-1.5 border-t px-4 pb-[max(0.625rem,env(safe-area-inset-bottom))] pt-2 transition-colors duration-300 lg:space-y-3 lg:px-5 lg:py-4 ${footerClass}`}>
        <div className="space-y-1 text-xs">
          <div className={`hidden justify-between lg:flex ${mutedText}`}>
            <span>Harga Dasar</span>
            <span className="font-mono">{formatCurrency(breakdown.basePrice)}</span>
          </div>
          <div className={`hidden justify-between lg:flex ${mutedText}`}>
            <span>Opsi Tambahan</span>
            <span className="font-mono">{formatCurrency(breakdown.optionsTotal, true)}</span>
          </div>
          <div className="flex flex-wrap items-baseline justify-between gap-2 lg:pt-1.5">
            <span className="text-[10px] font-semibold uppercase tracking-[0.14em] lg:text-[11px]">
              Total Harga
            </span>
            <div className="flex items-center gap-2">
              {lastPriceDelta && (
                <span
                  key={lastPriceDelta.id}
                  className={`animate-price-delta whitespace-nowrap rounded-full px-2 py-0.5 font-mono text-[9px] font-medium ${
                    isLight
                      ? 'bg-black/10 text-[#121417]'
                      : 'bg-white/15 text-[#F2EFE9]'
                  }`}
                >
                  {lastPriceDelta.amount === 0
                    ? 'Termasuk'
                    : formatCurrency(lastPriceDelta.amount, true)}
                </span>
              )}
              <span className="font-display whitespace-nowrap font-mono text-sm font-bold tracking-tight lg:text-lg">
                {formatCurrency(breakdown.totalPrice)}
              </span>
            </div>
          </div>
        </div>

        {showSaveInput ? (
          <div className="space-y-2">
            <input
              type="text"
              value={configTitle}
              onChange={(e) => setConfigTitle(e.target.value)}
              placeholder={`cth. ${activeVehicle?.name ?? 'BMW'} Custom`}
              maxLength={80}
              onKeyDown={(e) => {
                if (e.key === 'Enter') void handleSaveSubmit();
                if (e.key === 'Escape') setShowSaveInput(false);
              }}
              className={`w-full rounded-xl border px-3 py-2 text-xs outline-none transition-colors ${
                isLight
                  ? 'border-black/20 bg-white text-[#121417] placeholder:text-black/40 focus:border-[#121417]'
                  : 'border-white/20 bg-white/5 text-[#F2EFE9] placeholder:text-[#9A9DA0] focus:border-white/60'
              }`}
              autoFocus
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowSaveInput(false)}
                className={`flex-1 rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${secondaryBtn}`}
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isSaving}
                onClick={() => void handleSaveSubmit()}
                className={`flex-1 rounded-xl px-3 py-2 text-xs font-semibold transition-colors disabled:opacity-50 ${primaryBtn}`}
              >
                {isSaving
                  ? 'Menyimpan...'
                  : editingConfigId && !saveAsNew
                  ? 'Perbarui'
                  : 'Simpan'}
              </button>
            </div>
          </div>
        ) : isLastStep ? (
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => goToStep(stepIndex - 1)}
                className={`rounded-xl border px-4 py-2.5 text-xs font-medium transition-colors ${secondaryBtn}`}
              >
                Kembali
              </button>
              <button
                type="button"
                onClick={() => openSaveDialog(false)}
                className={`flex-1 rounded-xl px-4 py-2.5 text-xs font-semibold tracking-[0.06em] transition-all active:scale-[0.98] ${primaryBtn}`}
              >
                {editingConfigId ? 'Perbarui Konfigurasi' : 'Simpan Konfigurasi'}
              </button>
            </div>
            {editingConfigId && (
              <button
                type="button"
                onClick={() => openSaveDialog(true)}
                className={`w-full py-1 text-center text-[11px] font-medium transition-colors ${mutedText} hover:opacity-100`}
              >
                Simpan sebagai Salinan Baru
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-1 lg:space-y-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={stepIndex === 0}
                onClick={() => goToStep(stepIndex - 1)}
                className={`rounded-xl border px-3.5 py-2 text-xs font-medium transition-colors disabled:opacity-30 lg:px-4 lg:py-2.5 ${secondaryBtn}`}
              >
                Kembali
              </button>
              <button
                type="button"
                onClick={() => goToStep(stepIndex + 1)}
                className={`flex-1 rounded-xl px-4 py-2 text-xs font-semibold tracking-[0.04em] transition-all active:scale-[0.98] lg:py-2.5 ${primaryBtn}`}
              >
                Lanjut
              </button>
            </div>
            <div className="flex items-center justify-center gap-4">
              <button
                type="button"
                onClick={() => openSaveDialog(false)}
                className={`py-0.5 text-[11px] font-medium transition-colors lg:py-1 ${mutedText} hover:opacity-100`}
              >
                {editingConfigId ? 'Perbarui Konfigurasi' : 'Simpan Konfigurasi'}
              </button>
              {editingConfigId && (
                <button
                  type="button"
                  onClick={() => openSaveDialog(true)}
                  className={`py-1 text-[11px] font-medium transition-colors ${mutedText} hover:opacity-100`}
                >
                  Simpan Baru
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {!isPanelCollapsed && (
        <aside
          ref={desktopPanelRef}
          className={`fixed bottom-4 right-4 top-4 z-30 hidden w-[356px] overflow-hidden rounded-2xl border shadow-panel backdrop-blur-xl transition-colors duration-300 lg:block ${surfaceClass}`}
        >
          {panelBody}
        </aside>
      )}

      {isMobileDrawerOpen && (
        <aside
          ref={mobilePanelRef}
          style={{
            transform: dragOffsetY !== 0 ? `translateY(${Math.max(0, dragOffsetY)}px)` : undefined,
          }}
          className={`fixed inset-x-0 bottom-0 z-40 flex flex-col overflow-hidden rounded-t-3xl border-t shadow-2xl backdrop-blur-xl lg:hidden ${
            isDraggingSheet ? 'transition-none' : 'transition-all duration-300 ease-out'
          } ${isMobileExpanded ? 'h-[78dvh]' : 'h-[44dvh]'} ${surfaceClass}`}
        >
          {/* Swipeable Handle Bar: drag down to close/shrink, drag up or tap to expand */}
          <div
            role="button"
            tabIndex={0}
            aria-label={isMobileExpanded ? 'Geser turun untuk ringkas atau tutup panel' : 'Geser naik untuk perluas atau turun untuk tutup'}
            onPointerDown={handleSheetPointerDown}
            onPointerMove={handleSheetPointerMove}
            onPointerUp={handleSheetPointerEnd}
            onPointerCancel={handleSheetPointerEnd}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setIsMobileExpanded((prev) => !prev);
              }
            }}
            className="flex shrink-0 cursor-grab touch-none select-none items-center justify-center gap-2.5 py-2.5 active:cursor-grabbing"
          >
            <span
              className={`h-1.5 w-11 rounded-full ${isLight ? 'bg-black/25' : 'bg-white/30'}`}
            />
            <span className={`text-[9px] font-semibold uppercase tracking-[0.16em] ${mutedText}`}>
              {isMobileExpanded ? 'Ringkas · ↓' : 'Luas · ↓ Tutup'}
            </span>
          </div>
          <div className="min-h-0 flex-1 overflow-hidden">{panelBody}</div>
        </aside>
      )}
    </>
  );
}
