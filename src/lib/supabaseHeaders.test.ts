import { describe, expect, it } from 'vitest';
import { supabaseHeaders } from '@/lib/supabaseHeaders';

describe('supabaseHeaders', () => {
  it('sends a publishable key in the apikey header only', () => {
    expect(supabaseHeaders('sb_publishable_test')).toEqual({ apikey: 'sb_publishable_test' });
  });

  it('sends the old anon key in both headers', () => {
    expect(supabaseHeaders('old-anon')).toEqual({ apikey: 'old-anon', Authorization: 'Bearer old-anon' });
  });
});
