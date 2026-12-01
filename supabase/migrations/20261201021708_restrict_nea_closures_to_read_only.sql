/*
# Make the NEA closure table read-only for visitors

1. Context
   The cleaning schedule is public reference data the app only reads. Supabase's
   default privileges had granted the browser roles full write access; only the
   absence of write policies was stopping them, and TRUNCATE is not covered by
   row level security at all.

2. Changes
   - Revoke INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES and TRIGGER on
     `public.nea_closures` from `anon` and `authenticated`.
   - Re-grant SELECT so the app keeps reading the schedule.
   - `service_role` keeps full access, which is what the sync function uses.

3. Security
   - The app's only real table can no longer be written or wiped with the
     public key.
*/

REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER
  ON TABLE public.nea_closures FROM anon, authenticated;

GRANT SELECT ON TABLE public.nea_closures TO anon, authenticated;
