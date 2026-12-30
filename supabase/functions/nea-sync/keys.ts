/**
 * Works with Supabase's new secret keys (`sb_secret_...`) and, until they are switched off, the
 * old service-role key. Supabase provides both to the function: SUPABASE_SECRET_KEYS is a JSON
 * object keyed by name, and SUPABASE_SERVICE_ROLE_KEY is a single value.
 */
export interface ServerKeys {
  /** The new secret keys by name; empty if the project has none yet. */
  secret: Record<string, string>;
  /** The old service-role key; empty if it isn't set. */
  legacy: string;
}

export function readServerKeys(getEnv: (name: string) => string | undefined): ServerKeys {
  return { secret: parseSecretKeys(getEnv("SUPABASE_SECRET_KEYS")), legacy: getEnv("SUPABASE_SERVICE_ROLE_KEY") ?? "" };
}

function parseSecretKeys(json: string | undefined): Record<string, string> {
  try {
    const parsed: unknown = JSON.parse(json ?? "");
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) return {};
    return Object.fromEntries(Object.entries(parsed).filter(([, v]) => typeof v === "string" && v !== "")) as Record<string, string>;
  } catch {
    return {};
  }
}

/** The key the function itself uses to write the schedule: a new one if there is one. Empty if none. */
export function adminKey(keys: ServerKeys): string {
  return keys.secret.default ?? Object.values(keys.secret)[0] ?? keys.legacy;
}

/** Constant-time-ish comparison so the check does not leak the key byte by byte. */
function secretsMatch(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/**
 * True when the caller holds a server key. New secret keys count only in the `apikey` header, as
 * Supabase asks; the old service-role key counts only as `Authorization: Bearer`, as before.
 */
export function isAuthorised(headers: Headers, keys: ServerKeys): boolean {
  const apikey = (headers.get("apikey") ?? "").trim();
  if (apikey && Object.values(keys.secret).some((k) => secretsMatch(apikey, k))) return true;
  const bearer = (headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "").trim();
  return bearer !== "" && keys.legacy !== "" && secretsMatch(bearer, keys.legacy);
}
