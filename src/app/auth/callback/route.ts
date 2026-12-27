import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function getSafeNextPath(raw: string | null): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//') || raw.includes('\\')) {
    return '/';
  }
  return raw;
}

function getSafeBaseUrl(request: NextRequest, fallbackOrigin: string): string {
  if (process.env.NODE_ENV === 'development') return fallbackOrigin;
  const forwardedHost = request.headers.get('x-forwarded-host');
  if (forwardedHost && /^[a-zA-Z0-9.-]+(:\d+)?$/.test(forwardedHost)) {
    return `https://${forwardedHost}`;
  }
  return fallbackOrigin;
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const errorDesc = searchParams.get('error_description') ?? searchParams.get('error');
  const nextPath = getSafeNextPath(searchParams.get('next'));
  const baseUrl = getSafeBaseUrl(request, origin);

  if (errorDesc) {
    const url = new URL('/', baseUrl);
    url.searchParams.set('auth_error', errorDesc);
    return NextResponse.redirect(url);
  }

  if (!code) {
    const url = new URL('/', baseUrl);
    url.searchParams.set('auth_error', 'Kode otorisasi Google tidak ditemukan.');
    return NextResponse.redirect(url);
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    const url = new URL('/', baseUrl);
    url.searchParams.set('auth_error', 'Supabase belum terkonfigurasi.');
    return NextResponse.redirect(url);
  }

  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    const url = new URL('/', baseUrl);
    url.searchParams.set('auth_error', error.message || 'Gagal menyelesaikan login Google.');
    return NextResponse.redirect(url);
  }

  return NextResponse.redirect(new URL(nextPath, baseUrl));
}
