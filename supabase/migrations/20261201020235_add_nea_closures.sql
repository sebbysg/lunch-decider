/*
# Add NEA hawker centre cleaning closures

1. Purpose
   The lunch wheel should automatically skip hawker centres that are closed for
   NEA cleaning. NEA publishes the official quarterly closure schedule on
   data.gov.sg ("Dates of Hawker Centres Closure"). This migration creates a
   small table that stores that schedule locally.

2. New Tables
   - `nea_closures`
     - `id` (uuid, primary key)
     - `serial_no` (text, NEA's stable identifier for the hawker centre)
     - `name` (text, hawker centre name as published by NEA)
     - `start_date` (date, first day of the cleaning closure)
     - `end_date` (date, last day of the cleaning closure)
     - `remarks` (text, NEA remarks such as "Spring cleaning")
     - `synced_at` (timestamptz, when the row was fetched from data.gov.sg)
     - Unique on (serial_no, start_date) so re-syncing updates rather than duplicates.

3. Security
   - RLS enabled. This is a single-tenant, no-sign-in app: the schedule is
     public reference data, so a permissive read policy `TO anon, authenticated`
     is intentional and documented here.
   - Writes happen ONLY from the edge function using the service role key,
     which bypasses RLS; no INSERT/UPDATE/DELETE policies or grants are given
     to anon/authenticated.
   - Grants: SELECT to anon and authenticated (the browser reads the schedule
     through the Data API).

4. Notes
   - No user data is stored. Rows are replaced wholesale on each sync.
*/

CREATE TABLE IF NOT EXISTS public.nea_closures (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  serial_no text NOT NULL,
  name text NOT NULL,
  start_date date NOT NULL,
  end_date date NOT NULL,
  remarks text NOT NULL DEFAULT '',
  synced_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (serial_no, start_date)
);

CREATE INDEX IF NOT EXISTS nea_closures_end_date_idx ON public.nea_closures (end_date);

ALTER TABLE public.nea_closures ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "public read nea closures" ON public.nea_closures;
CREATE POLICY "public read nea closures" ON public.nea_closures
FOR SELECT
TO anon, authenticated
USING (true);

GRANT SELECT ON public.nea_closures TO anon, authenticated;
