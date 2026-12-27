import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { configurationIdParamSchema, createConfigurationSchema } from '@/lib/validators';
import { calculatePriceBreakdown, OPTION_CATEGORIES } from '@/lib/pricing';
import type { SelectedOptionsMap, Vehicle, VehicleOption } from '@/types/configurator';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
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

  const rawParams = await context.params;
  const parsedParam = configurationIdParamSchema.safeParse(rawParams);
  if (!parsedParam.success) {
    return NextResponse.json({ error: 'ID konfigurasi tidak valid' }, { status: 400 });
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: 'Request JSON tidak valid' }, { status: 400 });
  }

  const parsedBody = createConfigurationSchema.safeParse(rawBody);
  if (!parsedBody.success) {
    return NextResponse.json(
      {
        error: 'Validasi gagal',
        details: parsedBody.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const { vehicle_id, title, selected_options, thumbnail_url } = parsedBody.data;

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

  const vehicle: Vehicle = {
    ...vehicleRow,
    base_price: Number(vehicleRow.base_price),
  } as Vehicle;

  const { totalPrice } = calculatePriceBreakdown(vehicle, mapOnly, normalizedOptions);

  const updatePayload: Record<string, unknown> = {
    vehicle_id: vehicle.id,
    title,
    selected_options,
    total_price: totalPrice,
  };
  if (thumbnail_url !== undefined) {
    updatePayload.thumbnail_url = thumbnail_url;
  }

  const { data: updated, error: updateError } = await supabase
    .from('saved_configurations')
    .update(updatePayload)
    .eq('id', parsedParam.data.id)
    .eq('user_id', user.id)
    .select('*, vehicle:vehicles(*)')
    .maybeSingle();

  if (updateError) {
    return NextResponse.json({ error: 'Gagal memperbarui konfigurasi' }, { status: 500 });
  }

  if (!updated) {
    return NextResponse.json({ error: 'Konfigurasi tidak ditemukan' }, { status: 404 });
  }

  return NextResponse.json(
    {
      configuration: {
        ...updated,
        total_price: Number(updated.total_price),
        vehicle: updated.vehicle
          ? {
              ...updated.vehicle,
              base_price: Number(updated.vehicle.base_price),
            }
          : vehicle,
      },
    },
    { status: 200 }
  );
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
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

  const rawParams = await context.params;
  const parsed = configurationIdParamSchema.safeParse(rawParams);
  if (!parsed.success) {
    return NextResponse.json({ error: 'ID konfigurasi tidak valid' }, { status: 400 });
  }

  const { data: deleted, error } = await supabase
    .from('saved_configurations')
    .delete()
    .eq('id', parsed.data.id)
    .eq('user_id', user.id)
    .select('id')
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: 'Gagal menghapus konfigurasi' }, { status: 500 });
  }

  if (!deleted) {
    return NextResponse.json({ error: 'Konfigurasi tidak ditemukan' }, { status: 404 });
  }

  return NextResponse.json({ deletedId: deleted.id }, { status: 200 });
}
