import { describe, expect, it } from 'vitest';
import { adminKey, isAuthorised, readServerKeys } from './keys.ts';

// Made-up values, not real keys.
const NEW = 'new-key-for-tests';
const OTHER = 'other-key-for-tests';
const OLD = 'old-key-for-tests';
const env = (vars: Record<string, string>) => readServerKeys((name) => vars[name]);
const both = env({ SUPABASE_SECRET_KEYS: JSON.stringify({ default: NEW, jobs: OTHER }), SUPABASE_SERVICE_ROLE_KEY: OLD });
const oldOnly = env({ SUPABASE_SERVICE_ROLE_KEY: OLD });
const none = env({});

describe('isAuthorised', () => {
  it('accepts any new secret key in the apikey header', () => {
    expect(isAuthorised(new Headers({ apikey: NEW }), both)).toBe(true);
    expect(isAuthorised(new Headers({ apikey: OTHER }), both)).toBe(true);
  });

  it('still accepts the old service-role key as a bearer token', () => {
    expect(isAuthorised(new Headers({ Authorization: `Bearer ${OLD}` }), both)).toBe(true);
    expect(isAuthorised(new Headers({ Authorization: `Bearer ${OLD}` }), oldOnly)).toBe(true);
  });

  it('refuses wrong, missing or misplaced keys', () => {
    expect(isAuthorised(new Headers(), both)).toBe(false);
    expect(isAuthorised(new Headers({ apikey: 'wrong' }), both)).toBe(false);
    expect(isAuthorised(new Headers({ apikey: OLD }), both)).toBe(false);
    expect(isAuthorised(new Headers({ Authorization: `Bearer ${NEW}` }), both)).toBe(false);
  });

  it('refuses everyone when no keys are set', () => {
    for (const h of [{}, { apikey: '' }, { Authorization: 'Bearer ' }, { apikey: 'undefined' }]) {
      expect(isAuthorised(new Headers(h as Record<string, string>), none)).toBe(false);
    }
  });
});

describe('server keys', () => {
  it('prefers the new default key, then any new key, then the old one', () => {
    expect(adminKey(both)).toBe(NEW);
    expect(adminKey(env({ SUPABASE_SECRET_KEYS: JSON.stringify({ jobs: OTHER }), SUPABASE_SERVICE_ROLE_KEY: OLD }))).toBe(OTHER);
    expect(adminKey(oldOnly)).toBe(OLD);
    expect(adminKey(none)).toBe('');
  });

  it('ignores unreadable or empty key lists', () => {
    for (const bad of ['', 'not json', '[]', 'null', '"text"', '{"default":""}']) {
      expect(env({ SUPABASE_SECRET_KEYS: bad }).secret, bad).toEqual({});
    }
  });
});
