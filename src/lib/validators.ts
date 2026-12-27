import { z } from 'zod';

const uuidSchema = z.string().uuid('Invalid UUID format');

const safeHttpsUrlSchema = z
  .string()
  .url('Invalid URL format')
  .refine((val) => {
    try {
      const parsed = new URL(val);
      return parsed.protocol === 'https:';
    } catch {
      return false;
    }
  }, 'URL must use https://');

const safeModelUrlSchema = z
  .string()
  .url('model_url must be a valid URL')
  .refine((val) => {
    try {
      const parsed = new URL(val);
      if (parsed.protocol === 'https:') return true;
      return (
        parsed.protocol === 'http:' &&
        (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
      );
    } catch {
      return false;
    }
  }, 'model_url must use https://');

export const optionCategorySchema = z.enum([
  'paint',
  'finish',
  'trim',
  'tint',
  'wheel',
  'caliper',
  'interior_seat',
  'interior_trim',
  'studio',
]);

export const vehicleRowSchema = z.object({
  id: uuidSchema,
  slug: z.string().min(1),
  brand: z.string().min(1),
  name: z.string().min(1),
  year: z.number().int().min(1900).max(2100),
  base_price: z.coerce.number().nonnegative(),
  model_url: safeModelUrlSchema,
  specs: z
    .object({
      horsepower: z.coerce.number().nonnegative(),
      torque: z.string().optional(),
      acceleration: z.string(),
      topSpeed: z.string().optional(),
      drivetrain: z.string(),
      engine: z.string().optional(),
      transmission: z.string().optional(),
      weight: z.string().optional(),
      range: z.string().optional(),
      bodyStyle: z.enum(['coupe', 'hyper', 'gt']).optional(),
      materialMap: z
        .object({
          paint: z.array(z.string()).optional(),
          rim: z.array(z.string()).optional(),
          caliper: z.array(z.string()).optional(),
          seat: z.array(z.string()).optional(),
          trim: z.array(z.string()).optional(),
          glass: z.array(z.string()).optional(),
          tire: z.array(z.string()).optional(),
          headlight: z.array(z.string()).optional(),
          taillight: z.array(z.string()).optional(),
        })
        .optional(),
    })
    .passthrough(),
  camera_presets: z.record(z.unknown()).nullable().optional(),
  is_active: z.boolean().default(true),
  created_at: z.string().optional(),
});

export const optionRowSchema = z.object({
  id: uuidSchema,
  vehicle_id: uuidSchema.nullable(),
  category: optionCategorySchema,
  name: z.string().min(1),
  code: z.string().min(1),
  price: z.coerce.number().nonnegative(),
  metadata: z.record(z.unknown()).default({}),
  created_at: z.string().optional(),
});

export const customLabSchema = z
  .object({
    paintHex: z.string().regex(/^#[0-9a-fA-F]{6}$/).nullable(),
    twoToneRoof: z.boolean(),
    rimHex: z.string().regex(/^#[0-9a-fA-F]{6}$/).nullable(),
    caliperHex: z.string().regex(/^#[0-9a-fA-F]{6}$/).nullable(),
    seatHex: z.string().regex(/^#[0-9a-fA-F]{6}$/).nullable(),
    seatMaterial: z.enum(['leather', 'alcantara', 'contrast-stitch']),
    dashTrim: z.enum(['piano-black', 'brushed-aluminum', 'carbon', 'wood']),
    steeringStyle: z.enum(['standard', 'sport-flat']),
    seatbeltHex: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    chromeDelete: z.enum(['chrome', 'gloss-black', 'carbon']),
    tireTexture: z.enum(['street', 'semi-slick', 'wet-shine']),
    metalness: z.number().min(0).max(1).nullable(),
    roughness: z.number().min(0).max(1).nullable(),
    clearcoat: z.number().min(0).max(1).nullable(),
    windowTint: z.number().min(0).max(1),
    frontLip: z.boolean(),
    sideSkirts: z.boolean(),
    rearDiffuser: z.boolean(),
    spoilerStyle: z.enum(['none', 'ducktail', 'gt-wing']),
    exhaustStyle: z.enum(['single', 'dual', 'quad']),
    underglowEnabled: z.boolean(),
    underglowColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    underglowIntensity: z.number().min(0).max(3),
    ambientInteriorEnabled: z.boolean(),
    ambientInteriorColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    headlightColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    headlightIntensity: z.number().min(0).max(6),
    headlightBeam: z.boolean(),
    fogLightsOn: z.boolean(),
    smokedLights: z.boolean(),
    rideHeight: z.number().min(-0.1).max(0.1),
    wheelScale: z.number().min(0.8).max(1.25),
  })
  .optional();

export const selectedOptionsSchema = z.object({
  paint: uuidSchema,
  finish: uuidSchema,
  trim: uuidSchema,
  tint: uuidSchema,
  wheel: uuidSchema,
  caliper: uuidSchema,
  interior_seat: uuidSchema,
  interior_trim: uuidSchema,
  studio: uuidSchema,
  custom_lab: customLabSchema,
});

export const createConfigurationSchema = z.object({
  vehicle_id: uuidSchema,
  title: z
    .string()
    .trim()
    .min(1, 'Nama konfigurasi wajib diisi')
    .max(80, 'Maksimal 80 karakter'),
  selected_options: selectedOptionsSchema,
  thumbnail_url: safeHttpsUrlSchema.nullable().optional(),
});

export const configurationIdParamSchema = z.object({
  id: uuidSchema,
});

export type CreateConfigurationInput = z.infer<typeof createConfigurationSchema>;
