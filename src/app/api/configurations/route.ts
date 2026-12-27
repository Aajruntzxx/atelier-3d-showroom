import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { createConfigurationSchema } from '@/lib/validators';
import { calculatePriceBreakdown, OPTION_CATEGORIES } from '@/lib/pricing';
import type { SelectedOptionsMap, Vehicle, VehicleOption } from '@/types/configurator';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: 'Supabase belum terkonfigurasi' }, { status: 503 });
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: 'Silakan masuk terlebih dahulu' }, { status: 401 });
  }

  const { data, error } = await supabase
    .from('saved_configurations')
    .select('*, vehicle:vehicles(*)')
    .eq('user_id', user.id)
    .order('updated_at', { ascending: false });

  if (error) {
    return NextResponse.json(
      { error: 'Gagal memuat konfigurasi tersimpan' },
      { status: 500 }
    );
  }

  const configurations = (data ?? []).map((row) => ({
    ...row,
    total_price: Number(row.total_price),
    vehicle: row.vehicle
      ? {
          ...row.vehicle,
          base_price: Number(row.vehicle.base_price),
        }
      : undefined,
  }));

  return NextResponse.json({ configurations }, { status: 200 });
}

export async function POST(request: NextRequest) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: 'Supabase belum terkonfigurasi' }, { status: 503 });
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: 'Silakan masuk terlebih dahulu' }, { status: 401 });
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: 'Request JSON tidak valid' }, { status: 400 });
  }

  const parsed = createConfigurationSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: 'Validasi gagal',
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const { vehicle_id, title, selected_options, thumbnail_url } = parsed.data;

  // 1. Fetch authoritative active vehicle from PostgreSQL
  const { data: vehicleRow, error: vehicleError } = await supabase
    .from('vehicles')
    .select('*')
    .eq('id', vehicle_id)
    .eq('is_active', true)
    .maybeSingle();

  if (vehicleError) {
    return NextResponse.json({ error: 'Gagal memverifikasi kendaraan' }, { status: 500 });
  }
  if (!vehicleRow) {
    return NextResponse.json({ error: 'Kendaraan tidak ditemukan' }, { status: 404 });
  }

  // 2. Fetch authoritative option rows from PostgreSQL
  const optionIds = OPTION_CATEGORIES.map((cat) => selected_options[cat]);
  const { data: optionRows, error: optionsError } = await supabase
    .from('options')
    .select('*')
    .in('id', optionIds);

  if (optionsError) {
    return NextResponse.json({ error: 'Gagal memverifikasi opsi' }, { status: 500 });
  }

  const normalizedOptions: VehicleOption[] = (optionRows ?? []).map((row) => ({
    ...row,
    price: Number(row.price),
  })) as VehicleOption[];

  // 3. Verify every category matches a valid applicable option
  const mapOnly: SelectedOptionsMap = {
    paint: selected_options.paint,
    finish: selected_options.finish,
    trim: selected_options.trim,
    tint: selected_options.tint,
    wheel: selected_options.wheel,
    caliper: selected_options.caliper,
    interior_seat: selected_options.interior_seat,
    interior_trim: selected_options.interior_trim,
    studio: selected_options.studio,
  };

  for (const category of OPTION_CATEGORIES) {
    const chosenId = mapOnly[category];
    const match = normalizedOptions.find((opt) => opt.id === chosenId);
    if (!match || match.category !== category) {
      return NextResponse.json(
        { error: `Opsi tidak valid untuk kategori ${category}` },
        { status: 400 }
      );
    }
    if (match.vehicle_id !== null && match.vehicle_id !== vehicle_id) {
      return NextResponse.json(
        { error: `Opsi "${match.name}" tidak tersedia untuk kendaraan ini` },
        { status: 400 }
      );
    }
  }

  // 4. Recalculate total_price strictly on the server
  const vehicle: Vehicle = {
    ...vehicleRow,
    base_price: Number(vehicleRow.base_price),
  } as Vehicle;

  const { totalPrice } = calculatePriceBreakdown(vehicle, mapOnly, normalizedOptions);

  // 5. Persist configuration scoped to auth.uid()
  const { data: inserted, error: insertError } = await supabase
    .from('saved_configurations')
    .insert({
      user_id: user.id,
      vehicle_id: vehicle.id,
      title,
      selected_options,
      total_price: totalPrice,
      thumbnail_url: thumbnail_url ?? null,
    })
    .select('*, vehicle:vehicles(*)')
    .single();

  if (insertError || !inserted) {
    return NextResponse.json({ error: 'Gagal menyimpan konfigurasi' }, { status: 500 });
  }

  return NextResponse.json(
    {
      configuration: {
        ...inserted,
        total_price: Number(inserted.total_price),
        vehicle: inserted.vehicle
          ? {
              ...inserted.vehicle,
              base_price: Number(inserted.vehicle.base_price),
            }
          : vehicle,
      },
    },
    { status: 201 }
  );
}
