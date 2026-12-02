/*
# Close unused legacy tables to the Data API

1. Context
   The app no longer has accounts, groups, rounds or submissions. The tables from
   that earlier design still exist (all empty) and were still reachable with the
   public anon key by any self-registered account.

2. Changes
   - Revoke every privilege on the 11 unused tables from `anon` and `authenticated`.
   - Tables, columns, rows and RLS policies are left untouched; `service_role`
     keeps full access, so nothing is lost and the schema can be re-opened later.

3. Security
   - Removes self-promotion through the writable `group_members.role` column.
   - Removes the ability to rewrite a locked `rounds` row.
   - Removes all client reach into profiles/places/submissions/marks/routes.

4. Fresh databases
   These objects come from an earlier design whose migrations are not in this
   repository. Each statement below runs only if its object exists, so this
   migration applies cleanly to a new database too. On the live database the
   effect is unchanged.
*/

DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'groups', 'group_members', 'profiles', 'places', 'place_routes', 'place_marks',
    'place_closures', 'place_submissions', 'rounds', 'round_attendees', 'nea_sync_state'
  ] LOOP
    IF to_regclass(format('public.%I', t)) IS NOT NULL THEN
      EXECUTE format('REVOKE ALL PRIVILEGES ON TABLE public.%I FROM anon, authenticated', t);
    END IF;
  END LOOP;
END
$$;
