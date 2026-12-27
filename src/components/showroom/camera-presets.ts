import type { CameraPresetId } from '@/types/configurator';

export interface CameraPresetConfig {
  id: CameraPresetId;
  label: string;
  shortLabel: string;
  position: [number, number, number];
  target: [number, number, number];
  fov?: number;
}

export const CAMERA_PRESETS: Record<CameraPresetId, CameraPresetConfig> = {
  hero: {
    id: 'hero',
    label: 'Exterior Hero',
    shortLabel: 'Hero',
    position: [4.65, 1.58, 5.05],
    target: [0, 0.56, 0.08],
    fov: 38,
  },
  front34: {
    id: 'front34',
    label: 'Front 3/4',
    shortLabel: 'Front 3/4',
    position: [-3.75, 1.16, 4.18],
    target: [0, 0.5, 0.35],
    fov: 36,
  },
  wheel: {
    id: 'wheel',
    label: 'Wheel Close-up',
    shortLabel: 'Wheel',
    position: [2.42, 0.54, 1.98],
    target: [0.85, 0.36, 1.34],
    fov: 34,
  },
  rear: {
    id: 'rear',
    label: 'Rear View',
    shortLabel: 'Rear',
    position: [-3.55, 1.35, -4.75],
    target: [0, 0.56, -0.35],
    fov: 38,
  },
  interior: {
    id: 'interior',
    label: 'Interior View',
    shortLabel: 'Interior',
    // True inside-cabin 360° pivot: tiny radius keeps OrbitControls inside the BMW F31 cabin!
    position: [0.06, 0.99, -0.26],
    target: [0.04, 0.94, 0.06],
    fov: 72,
  },
};

export const INTERIOR_SUBVIEWS: Array<{
  id: string;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
}> = [
  {
    id: 'dash',
    label: 'Dasbor & Setir',
    position: [0.34, 0.98, -0.22],
    target: [0.22, 0.9, 0.14],
    fov: 68,
  },
  {
    id: 'seats',
    label: 'Jok & Pintu',
    position: [-0.36, 1.0, 0.24],
    target: [0.06, 0.88, -0.02],
    fov: 72,
  },
  {
    id: 'rear-bench',
    label: 'Panorama Belakang',
    position: [0.0, 1.03, -0.78],
    target: [0.0, 0.9, -0.44],
    fov: 76,
  },
];

export const CAMERA_PRESET_LIST: CameraPresetConfig[] = [
  CAMERA_PRESETS.hero,
  CAMERA_PRESETS.front34,
  CAMERA_PRESETS.wheel,
  CAMERA_PRESETS.rear,
  CAMERA_PRESETS.interior,
];
