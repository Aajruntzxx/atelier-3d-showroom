import { NextResponse } from 'next/server';
import { fetchCatalogServer } from '@/lib/catalog-server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const result = await fetchCatalogServer();
  if (!result.ok) {
    return NextResponse.json(
      { error: result.error },
      { status: result.error.code === 'MISSING_ENV' ? 503 : 500 }
    );
  }

  return NextResponse.json(
    { vehicles: result.vehicles, options: result.options },
    {
      status: 200,
      headers: {
        'Cache-Control': 'no-store',
      },
    }
  );
}
