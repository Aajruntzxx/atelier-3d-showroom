import { create } from 'zustand';
import type {
  CameraPresetId,
  CustomLabState,
  GraphicsQuality,
  ModelSource,
  OptionCategory,
  SavedConfiguration,
  SelectedOptionsMap,
  Vehicle,
  VehicleOption,
} from '@/types/configurator';
import { getDefaultSelectionsForOptions } from '@/lib/pricing';

export interface ShowroomUser {
  id: string;
  email: string;
}

export interface ToastMessage {
  id: number;
  message: string;
  type: 'success' | 'error' | 'info';
}

export interface CameraFocusTarget {
  position: [number, number, number];
  target: [number, number, number];
  fov?: number;
}

export const EMPTY_SELECTIONS: SelectedOptionsMap = {
  paint: '',
  finish: '',
  trim: '',
  tint: '',
  wheel: '',
  caliper: '',
  interior_seat: '',
  interior_trim: '',
  studio: '',
};

export const DEFAULT_CUSTOM_LAB: CustomLabState = {
  paintHex: null,
  twoToneRoof: false,
  rimHex: '#14171c',
  caliperHex: null,
  seatHex: null,
  seatMaterial: 'leather',
  dashTrim: 'piano-black',
  steeringStyle: 'standard',
  seatbeltHex: '#17191e',
  chromeDelete: 'chrome',
  tireTexture: 'street',
  metalness: null,
  roughness: null,
  clearcoat: null,
  windowTint: 0.4,
  frontLip: false,
  sideSkirts: false,
  rearDiffuser: false,
  spoilerStyle: 'none',
  exhaustStyle: 'dual',
  underglowEnabled: false,
  underglowColor: '#3AA09A',
  underglowIntensity: 1.0,
  ambientInteriorEnabled: true,
  ambientInteriorColor: '#3AA09A',
  headlightColor: '#e8f4ff',
  headlightIntensity: 2.8,
  headlightBeam: true,
  fogLightsOn: true,
  smokedLights: false,
  rideHeight: 0,
  wheelScale: 1,
};

interface ConfiguratorState {
  vehicles: Vehicle[];
  options: VehicleOption[];
  activeVehicleId: string;
  selectedOptions: SelectedOptionsMap;
  customLab: CustomLabState;
  graphicsQuality: GraphicsQuality;
  cameraPreset: CameraPresetId;
  cameraTrigger: number;
  customCameraFocus: CameraFocusTarget | null;
  lightsOn: boolean;
  autoRotate: boolean;
  showHotspots: boolean;
  activeHotspotId: string | null;
  modelSource: ModelSource;
  customModelUrl: string | null;
  uploadedModelName: string | null;
  glbError: string | null;
  savedConfigurations: SavedConfiguration[];
  editingConfigId: string | null;
  editingConfigTitle: string | null;
  user: ShowroomUser | null;
  isAuthModalOpen: boolean;
  isGarageOpen: boolean;
  isSummaryModalOpen: boolean;
  isMobileDrawerOpen: boolean;
  isPanelCollapsed: boolean;
  hasInteracted: boolean;
  lastPriceDelta: { id: number; amount: number } | null;
  screenshotFn: (() => string | null) | null;
  toast: ToastMessage | null;

  hydrateCatalog: (vehicles: Vehicle[], options: VehicleOption[]) => void;
  setActiveVehicle: (vehicleId: string) => void;
  setOption: (category: OptionCategory, optionId: string) => void;
  updateCustomLab: (patch: Partial<CustomLabState>) => void;
  resetCustomLab: () => void;
  setGraphicsQuality: (quality: GraphicsQuality) => void;
  setCameraPreset: (preset: CameraPresetId) => void;
  focusCameraTarget: (focus: CameraFocusTarget, hotspotId?: string | null) => void;
  setLightsOn: (on: boolean) => void;
  toggleLights: () => void;
  setAutoRotate: (on: boolean) => void;
  toggleAutoRotate: () => void;
  setShowHotspots: (show: boolean) => void;
  toggleHotspots: () => void;
  setActiveHotspotId: (id: string | null) => void;
  setModelSource: (source: ModelSource) => void;
  setCustomModelUrl: (url: string | null, fileName?: string | null) => void;
  clearUploadedModel: () => void;
  setGlbError: (error: string | null) => void;
  loadConfiguration: (config: SavedConfiguration) => void;
  resetConfiguration: () => void;
  setSavedConfigurations: (configs: SavedConfiguration[]) => void;
  addSavedConfiguration: (config: SavedConfiguration) => void;
  updateSavedConfiguration: (config: SavedConfiguration) => void;
  removeSavedConfiguration: (id: string) => void;
  clearEditingConfig: () => void;
  setUser: (user: ShowroomUser | null) => void;
  setAuthModalOpen: (open: boolean) => void;
  setGarageOpen: (open: boolean) => void;
  setSummaryModalOpen: (open: boolean) => void;
  setMobileDrawerOpen: (open: boolean) => void;
  setPanelCollapsed: (collapsed: boolean) => void;
  togglePanelCollapsed: () => void;
  markInteracted: () => void;
  clearLastPriceDelta: () => void;
  registerScreenshotFn: (fn: (() => string | null) | null) => void;
  showToast: (message: string, type?: ToastMessage['type']) => void;
  clearToast: () => void;
}

export const useConfiguratorStore = create<ConfiguratorState>((set, get) => ({
  vehicles: [],
  options: [],
  activeVehicleId: '',
  selectedOptions: { ...EMPTY_SELECTIONS },
  customLab: { ...DEFAULT_CUSTOM_LAB },
  graphicsQuality: 'balanced',
  cameraPreset: 'hero',
  cameraTrigger: 0,
  customCameraFocus: null,
  lightsOn: true,
  autoRotate: true,
  showHotspots: false,
  activeHotspotId: null,
  modelSource: 'glb',
  customModelUrl: null,
  uploadedModelName: null,
  glbError: null,
  savedConfigurations: [],
  editingConfigId: null,
  editingConfigTitle: null,
  user: null,
  isAuthModalOpen: false,
  isGarageOpen: false,
  isSummaryModalOpen: false,
  isMobileDrawerOpen: false,
  isPanelCollapsed: false,
  hasInteracted: false,
  lastPriceDelta: null,
  screenshotFn: null,
  toast: null,

  hydrateCatalog: (vehicles, options) => {
    const firstVehicle = vehicles[0];
    if (!firstVehicle) {
      set({ vehicles: [], options: [], activeVehicleId: '' });
      return;
    }

    const currentVehicleId = get().activeVehicleId;
    const validVehicle =
      vehicles.find((v) => v.id === currentVehicleId) ?? firstVehicle;

    const current = get().selectedOptions;
    const defaults = getDefaultSelectionsForOptions(options, validVehicle.id);
    const hasOption = (id: string, category: OptionCategory) =>
      Boolean(id) && options.some((opt) => opt.id === id && opt.category === category);

    set({
      vehicles,
      options,
      activeVehicleId: validVehicle.id,
      customModelUrl: get().uploadedModelName ? get().customModelUrl : validVehicle.model_url,
      selectedOptions: {
        paint: hasOption(current.paint, 'paint') ? current.paint : defaults.paint,
        finish: hasOption(current.finish, 'finish') ? current.finish : defaults.finish,
        trim: hasOption(current.trim, 'trim') ? current.trim : defaults.trim,
        tint: hasOption(current.tint, 'tint') ? current.tint : defaults.tint,
        wheel: hasOption(current.wheel, 'wheel') ? current.wheel : defaults.wheel,
        caliper: hasOption(current.caliper, 'caliper') ? current.caliper : defaults.caliper,
        interior_seat: hasOption(current.interior_seat, 'interior_seat')
          ? current.interior_seat
          : defaults.interior_seat,
        interior_trim: hasOption(current.interior_trim, 'interior_trim')
          ? current.interior_trim
          : defaults.interior_trim,
        studio: hasOption(current.studio, 'studio') ? current.studio : defaults.studio,
      },
    });
  },

  setActiveVehicle: (vehicleId) => {
    const { vehicles, options, uploadedModelName, customModelUrl } = get();
    const target = vehicles.find((v) => v.id === vehicleId);
    if (!target) return;

    if (uploadedModelName && customModelUrl?.startsWith('blob:')) {
      URL.revokeObjectURL(customModelUrl);
    }

    set({
      activeVehicleId: vehicleId,
      modelSource: 'glb',
      customModelUrl: target.model_url,
      uploadedModelName: null,
      glbError: null,
      editingConfigId: null,
      editingConfigTitle: null,
      activeHotspotId: null,
      customCameraFocus: null,
      autoRotate: false,
      selectedOptions: getDefaultSelectionsForOptions(options, vehicleId),
      customLab: { ...DEFAULT_CUSTOM_LAB },
      cameraPreset: 'hero',
      cameraTrigger: get().cameraTrigger + 1,
    });
  },

  setOption: (category, optionId) =>
    set((state) => {
      const chosen = state.options.find((o) => o.id === optionId);
      const labPatch: Partial<CustomLabState> = {};

      if (category === 'paint') labPatch.paintHex = null;
      if (category === 'finish') {
        labPatch.metalness =
          typeof chosen?.metadata.metalness === 'number' ? chosen.metadata.metalness : null;
        labPatch.roughness =
          typeof chosen?.metadata.roughness === 'number' ? chosen.metadata.roughness : null;
        labPatch.clearcoat =
          typeof chosen?.metadata.clearcoat === 'number' ? chosen.metadata.clearcoat : null;
      }
      if (category === 'trim' && chosen) {
        if (chosen.code === 'chrome' || chosen.code === 'gloss-black' || chosen.code === 'carbon') {
          labPatch.chromeDelete = chosen.code;
        }
      }
      if (category === 'tint' && typeof chosen?.metadata.tint === 'number') {
        labPatch.windowTint = chosen.metadata.tint;
      }
      if (category === 'wheel') {
        labPatch.rimHex = null;
      }
      if (category === 'caliper') {
        labPatch.caliperHex = null;
      }
      if (category === 'interior_seat') {
        labPatch.seatHex = null;
      }
      if (category === 'interior_trim' && chosen) {
        if (
          chosen.code === 'piano-black' ||
          chosen.code === 'brushed-aluminum' ||
          chosen.code === 'carbon' ||
          chosen.code === 'wood'
        ) {
          labPatch.dashTrim = chosen.code;
        }
      }

      let nextLightsOn = state.lightsOn;
      if (category === 'studio') {
        if (chosen?.metadata.theme === 'dark') {
          nextLightsOn = true;
          labPatch.fogLightsOn = true;
        } else if (chosen?.metadata.theme === 'light') {
          nextLightsOn = false;
          labPatch.fogLightsOn = false;
        }
      }

      const prevOptionId = state.selectedOptions[category];
      const nextDelta =
        prevOptionId !== optionId && chosen
          ? { id: Date.now(), amount: Number(chosen.price) || 0 }
          : state.lastPriceDelta;

      return {
        selectedOptions: {
          ...state.selectedOptions,
          [category]: optionId,
        },
        customLab: {
          ...state.customLab,
          ...labPatch,
        },
        lightsOn: nextLightsOn,
        lastPriceDelta: nextDelta,
      };
    }),

  updateCustomLab: (patch) =>
    set((state) => ({
      customLab: {
        ...state.customLab,
        ...patch,
      },
    })),

  resetCustomLab: () => set({ customLab: { ...DEFAULT_CUSTOM_LAB } }),

  setGraphicsQuality: (graphicsQuality) => set({ graphicsQuality }),

  setCameraPreset: (preset) =>
    set((state) => ({
      cameraPreset: preset,
      customCameraFocus: null,
      activeHotspotId: null,
      autoRotate: false,
      cameraTrigger: state.cameraTrigger + 1,
    })),

  focusCameraTarget: (focus, hotspotId = null) =>
    set((state) => ({
      customCameraFocus: focus,
      activeHotspotId: hotspotId,
      autoRotate: false,
      cameraTrigger: state.cameraTrigger + 1,
    })),

  setLightsOn: (lightsOn) =>
    set((state) => ({
      lightsOn,
      customLab: {
        ...state.customLab,
        fogLightsOn: lightsOn,
      },
    })),
  toggleLights: () =>
    set((state) => {
      const next = !state.lightsOn;
      return {
        lightsOn: next,
        customLab: {
          ...state.customLab,
          fogLightsOn: next,
        },
      };
    }),

  setAutoRotate: (autoRotate) => set({ autoRotate }),
  toggleAutoRotate: () => set((state) => ({ autoRotate: !state.autoRotate })),

  setShowHotspots: (showHotspots) =>
    set((state) => ({
      showHotspots,
      activeHotspotId: showHotspots ? state.activeHotspotId : null,
    })),
  toggleHotspots: () =>
    set((state) => ({
      showHotspots: !state.showHotspots,
      activeHotspotId: !state.showHotspots ? state.activeHotspotId : null,
    })),

  setActiveHotspotId: (activeHotspotId) => set({ activeHotspotId }),
  setModelSource: (source) => set({ modelSource: source, glbError: null }),

  setCustomModelUrl: (url, fileName = null) => {
    const prevUrl = get().customModelUrl;
    if (prevUrl && prevUrl.startsWith('blob:') && prevUrl !== url) {
      URL.revokeObjectURL(prevUrl);
    }
    set({
      customModelUrl: url,
      uploadedModelName: fileName,
      modelSource: url ? 'glb' : 'procedural',
      glbError: null,
      activeHotspotId: null,
    });
  },

  clearUploadedModel: () => {
    const prevUrl = get().customModelUrl;
    if (prevUrl && prevUrl.startsWith('blob:')) {
      URL.revokeObjectURL(prevUrl);
    }
    const active = get().vehicles.find((v) => v.id === get().activeVehicleId);
    set({
      uploadedModelName: null,
      customModelUrl: active?.model_url ?? null,
      modelSource: 'glb',
      glbError: null,
    });
  },

  setGlbError: (error) => set({ glbError: error }),

  loadConfiguration: (config) => {
    const { vehicles, options } = get();
    const targetVehicle = vehicles.find((v) => v.id === config.vehicle_id) ?? vehicles[0];
    if (!targetVehicle) return;

    const defaults = getDefaultSelectionsForOptions(options, targetVehicle.id);
    const saved = config.selected_options;

    const nextOptions: SelectedOptionsMap = {
      paint: saved.paint || defaults.paint,
      finish: saved.finish || defaults.finish,
      trim: saved.trim || defaults.trim,
      tint: saved.tint || defaults.tint,
      wheel: saved.wheel || defaults.wheel,
      caliper: saved.caliper || defaults.caliper,
      interior_seat: saved.interior_seat || defaults.interior_seat,
      interior_trim: saved.interior_trim || defaults.interior_trim,
      studio: saved.studio || defaults.studio,
    };

    const restoredLab: CustomLabState = saved.custom_lab
      ? { ...DEFAULT_CUSTOM_LAB, ...saved.custom_lab }
      : { ...DEFAULT_CUSTOM_LAB };

    const studioOpt = options.find((o) => o.id === nextOptions.studio);
    const shouldLightOn = studioOpt?.metadata.theme === 'light' ? false : true;

    set((state) => ({
      activeVehicleId: targetVehicle.id,
      customModelUrl: targetVehicle.model_url,
      modelSource: 'glb',
      selectedOptions: nextOptions,
      customLab: restoredLab,
      lightsOn: shouldLightOn,
      isGarageOpen: false,
      editingConfigId: config.id,
      editingConfigTitle: config.title,
      activeHotspotId: null,
      customCameraFocus: null,
      autoRotate: false,
      cameraPreset: 'hero',
      cameraTrigger: state.cameraTrigger + 1,
    }));
    get().showToast(`Mengedit "${config.title}"`, 'success');
  },

  resetConfiguration: () => {
    const { options, activeVehicleId, cameraTrigger } = get();
    set({
      selectedOptions: getDefaultSelectionsForOptions(options, activeVehicleId),
      customLab: { ...DEFAULT_CUSTOM_LAB },
      editingConfigId: null,
      editingConfigTitle: null,
      customCameraFocus: null,
      activeHotspotId: null,
      autoRotate: true,
      cameraPreset: 'hero',
      cameraTrigger: cameraTrigger + 1,
    });
    get().showToast('Konfigurasi direset ke standar', 'info');
  },

  setSavedConfigurations: (configs) => set({ savedConfigurations: configs }),
  addSavedConfiguration: (config) =>
    set((state) => ({
      savedConfigurations: [config, ...state.savedConfigurations],
      editingConfigId: config.id,
      editingConfigTitle: config.title,
    })),
  updateSavedConfiguration: (config) =>
    set((state) => ({
      savedConfigurations: state.savedConfigurations.map((c) =>
        c.id === config.id ? config : c
      ),
      editingConfigId: config.id,
      editingConfigTitle: config.title,
    })),
  removeSavedConfiguration: (id) =>
    set((state) => ({
      savedConfigurations: state.savedConfigurations.filter((c) => c.id !== id),
      editingConfigId: state.editingConfigId === id ? null : state.editingConfigId,
      editingConfigTitle: state.editingConfigId === id ? null : state.editingConfigTitle,
    })),
  clearEditingConfig: () => set({ editingConfigId: null, editingConfigTitle: null }),

  setUser: (user) => set({ user }),
  setAuthModalOpen: (open) => set({ isAuthModalOpen: open }),
  setGarageOpen: (open) => set({ isGarageOpen: open }),
  setSummaryModalOpen: (open) => set({ isSummaryModalOpen: open }),
  setMobileDrawerOpen: (open) => set({ isMobileDrawerOpen: open }),
  setPanelCollapsed: (isPanelCollapsed) => set({ isPanelCollapsed }),
  togglePanelCollapsed: () => set((state) => ({ isPanelCollapsed: !state.isPanelCollapsed })),
  markInteracted: () => set((state) => (state.hasInteracted ? state : { hasInteracted: true })),
  clearLastPriceDelta: () => set({ lastPriceDelta: null }),
  registerScreenshotFn: (fn) => set({ screenshotFn: fn }),

  showToast: (message, type = 'info') => set({ toast: { id: Date.now(), message, type } }),
  clearToast: () => set({ toast: null }),
}));

export function getActiveOptionByCategory(
  options: VehicleOption[],
  selectedOptions: SelectedOptionsMap,
  category: OptionCategory
): VehicleOption | undefined {
  return (
    options.find((opt) => opt.id === selectedOptions[category]) ??
    options.find((opt) => opt.category === category)
  );
}
