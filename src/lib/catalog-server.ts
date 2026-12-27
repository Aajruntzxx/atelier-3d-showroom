import type { CatalogResult, Vehicle, VehicleOption } from '@/types/configurator';
import { createSupabaseServerClient } from './supabase/server';
import { isSupabaseConfigured } from './supabase/config';
import { optionRowSchema, vehicleRowSchema } from './validators';

export async function fetchCatalogServer(): Promise<CatalogResult> {
  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      error: {
        code: 'MISSING_ENV',
        title: 'Supabase Belum Terkonfigurasi',
        message:
          'Variabel NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY belum diisi di .env.local.',
      },
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      ok: false,
      error: {
        code: 'MISSING_ENV',
        title: 'Koneksi Supabase Tidak Tersedia',
        message: 'Tidak dapat membuat klien Supabase. Periksa konfigurasi environment Anda.',
      },
    };
  }

  try {
    const [vehiclesRes, optionsRes] = await Promise.all([
      supabase
        .from('vehicles')
        .select('*')
        .eq('is_active', true)
        .order('base_price', { ascending: true }),
      supabase
        .from('options')
        .select('*')
        .order('category', { ascending: true })
        .order('price', { ascending: true }),
    ]);

    if (vehiclesRes.error || optionsRes.error) {
      return {
        ok: false,
        error: {
          code: 'DB_ERROR',
          title: 'Gagal Memuat Katalog dari Supabase',
          message:
            vehiclesRes.error?.message ||
            optionsRes.error?.message ||
            'Database sedang tidak dapat dijangkau atau project sedang dijeda (paused).',
        },
      };
    }

    if (!vehiclesRes.data?.length) {
      return {
        ok: false,
        error: {
          code: 'EMPTY_CATALOG',
          title: 'Katalog Kendaraan Masih Kosong',
          message:
            'Belum ada kendaraan aktif di tabel vehicles. Jalankan supabase/schema.sql dan supabase/seed.sql di SQL Editor.',
        },
      };
    }

    const parsedVehicles = vehiclesRes.data
      .map((row) => vehicleRowSchema.safeParse(row))
      .filter((r): r is { success: true; data: ReturnType<typeof vehicleRowSchema.parse> } => r.success)
      .map((r) => r.data as Vehicle);

    if (parsedVehicles.length === 0) {
      return {
        ok: false,
        error: {
          code: 'VALIDATION_ERROR',
          title: 'Format Data Kendaraan Tidak Valid',
          message:
            'Pastikan kolom model_url berisi URL publik Supabase Storage yang valid dan struktur JSONB specs sesuai skema.',
        },
      };
    }

    const parsedOptions = (optionsRes.data ?? [])
      .map((row) => optionRowSchema.safeParse(row))
      .filter((r): r is { success: true; data: ReturnType<typeof optionRowSchema.parse> } => r.success)
      .map((r) => r.data as VehicleOption);

    return {
      ok: true,
      vehicles: parsedVehicles,
      options: parsedOptions,
    };
  } catch (err) {
    return {
      ok: false,
      error: {
        code: 'DB_ERROR',
        title: 'Tidak Dapat Terhubung ke Supabase',
        message:
          err instanceof Error
            ? err.message
            : 'Periksa koneksi jaringan atau status project Supabase Anda.',
      },
    };
  }
}
