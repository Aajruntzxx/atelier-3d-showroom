export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';

export function isSupabaseConfigured(): boolean {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return false;
  if (SUPABASE_URL.includes('YOUR_PROJECT_REF') || SUPABASE_URL.includes('your-project-ref')) {
    return false;
  }
  if (
    SUPABASE_ANON_KEY.includes('YOUR_SUPABASE_ANON_KEY') ||
    SUPABASE_ANON_KEY.includes('your-anon-public-key')
  ) {
    return false;
  }
  try {
    const parsed = new URL(SUPABASE_URL);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}
