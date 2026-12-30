/**
 * Headers for reading public data from Supabase. New publishable keys (`sb_publishable_...`) go in
 * the `apikey` header only, because they aren't JWTs. The old anon key is one, and goes in both.
 */
export function supabaseHeaders(key: string): Record<string, string> {
  return key.startsWith('sb_') ? { apikey: key } : { apikey: key, Authorization: `Bearer ${key}` };
}
