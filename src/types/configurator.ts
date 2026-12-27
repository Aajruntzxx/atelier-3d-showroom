export type OptionCategory =
  | 'paint'
  | 'finish'
  | 'trim'
  | 'tint'
  | 'wheel'
  | 'caliper'
  | 'interior_seat'
  | 'interior_trim'
  | 'studio';

export type CameraPresetId = 'hero' | 'front34' | 'wheel' | 'rear' | 'interior';

export type BodyStyle = 'coupe' | 'hyper' | 'gt';

export interface MaterialMap {
  paint?: string[];
  rim?: string[];
  caliper?: string[];
  seat?: string[];
  trim?: string[];
  glass?: string[];
  tire?: string[];
  headlight?: string[];
  taillight?: string[];
}

export interface CameraPresetOverride {
  position: [number, number, number];
  target: [number, number, number];
  fov?: number;
}

export interface VehicleSpecs {
  horsepower: number;
  torque?: string;
  acceleration: string;
  topSpeed?: string;
  drivetrain: string;
  engine?: string;
  transmission?: string;
  weight?: string;
  range?: string;
  bodyStyle?: BodyStyle;
  materialMap?: MaterialMap;
}

export type GraphicsQuality = 'performance' | 'balanced' | 'high';

export type ChromeTrimStyle = 'chrome' | 'gloss-black' | 'carbon';
export type TireTextureStyle = 'street' | 'semi-slick' | 'wet-shine';
export type SpoilerStyle = 'none' | 'ducktail' | 'gt-wing';
export type ExhaustStyle = 'single' | 'dual' | 'quad';
export type DashTrimStyle = 'piano-black' | 'brushed-aluminum' | 'carbon' | 'wood';
export type SeatMaterialStyle = 'leather' | 'alcantara' | 'contrast-stitch';
export type SteeringStyle = 'standard' | 'sport-flat';

export interface CustomLabState {
  paintHex: string | null;
  twoToneRoof: boolean;
  rimHex: string | null;
  caliperHex: string | null;
  seatHex: string | null;
  seatMaterial: SeatMaterialStyle;
  dashTrim: DashTrimStyle;
  steeringStyle: SteeringStyle;
  seatbeltHex: string;
  chromeDelete: ChromeTrimStyle;
  tireTexture: TireTextureStyle;
  metalness: number | null;
  roughness: number | null;
  clearcoat: number | null;
  windowTint: number;
  frontLip: boolean;
  sideSkirts: boolean;
  rearDiffuser: boolean;
  spoilerStyle: SpoilerStyle;
  exhaustStyle: ExhaustStyle;
  underglowEnabled: boolean;
  underglowColor: string;
  underglowIntensity: number;
  ambientInteriorEnabled: boolean;
  ambientInteriorColor: string;
  headlightColor: string;
  headlightIntensity: number;
  headlightBeam: boolean;
  fogLightsOn: boolean;
  smokedLights: boolean;
  rideHeight: number;
  wheelScale: number;
}

export interface Vehicle {
  id: string;
  slug: string;
  brand: string;
  name: string;
  year: number;
  base_price: number;
  model_url: string;
  specs: VehicleSpecs;
  camera_presets: Partial<Record<CameraPresetId, CameraPresetOverride>> | null;
  is_active: boolean;
  created_at?: string;
}

export interface OptionMetadata {
  hex?: string;
  swatchLabel?: string;
  tint?: number;
  metalness?: number;
  roughness?: number;
  clearcoat?: number;
  clearcoatRoughness?: number;
  description?: string;
  size?: string;
  rimColor?: string;
  caliperColor?: string;
  seatColor?: string;
  trimColor?: string;
  accentColor?: string;
  material?: string;
  previewImage?: string;
  bgTop?: string;
  bgBottom?: string;
  floorColor?: string;
  envPreset?: 'city' | 'studio' | 'sunset' | 'warehouse' | 'dawn' | 'apartment';
  intensity?: number;
  theme?: 'dark' | 'light';
}

export interface VehicleOption {
  id: string;
  vehicle_id: string | null;
  category: OptionCategory;
  name: string;
  code: string;
  price: number;
  metadata: OptionMetadata;
  created_at?: string;
}

export interface SelectedOptionsMap {
  paint: string;
  finish: string;
  trim: string;
  tint: string;
  wheel: string;
  caliper: string;
  interior_seat: string;
  interior_trim: string;
  studio: string;
}

export interface SavedConfigurationPayload {
  paint: string;
  finish: string;
  trim: string;
  tint: string;
  wheel: string;
  caliper: string;
  interior_seat: string;
  interior_trim: string;
  studio: string;
  custom_lab?: CustomLabState;
}

export interface SavedConfiguration {
  id: string;
  user_id: string;
  vehicle_id: string;
  title: string;
  selected_options: SavedConfigurationPayload;
  total_price: number;
  thumbnail_url: string | null;
  created_at: string;
  updated_at: string;
  vehicle?: Vehicle;
}

export interface CatalogErrorInfo {
  code: 'MISSING_ENV' | 'DB_ERROR' | 'EMPTY_CATALOG' | 'VALIDATION_ERROR';
  title: string;
  message: string;
}

export type CatalogResult =
  | {
      ok: true;
      vehicles: Vehicle[];
      options: VehicleOption[];
    }
  | {
      ok: false;
      error: CatalogErrorInfo;
    };

export type WheelVariant = 'five-spoke' | 'turbine' | 'mesh';
export type ModelSource = 'glb' | 'procedural';
