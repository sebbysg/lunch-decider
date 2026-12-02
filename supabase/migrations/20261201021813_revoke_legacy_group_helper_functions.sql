/*
# Revoke the legacy group helper functions from browser roles

1. Context
   Four SECURITY DEFINER helper functions (is_group_member, is_group_admin,
   place_group, round_group) remained callable over the REST API. The tables
   whose policies used them are no longer reachable by the browser roles, so
   these helpers have no legitimate client caller.

2. Changes
   - Revoke EXECUTE from PUBLIC, `anon` and `authenticated` on all four.
   - Functions are kept; `service_role` and the owner can still execute them,
     so the policies that reference them continue to work for server-side access.

3. Security
   - Clears the last remaining privileged RPC surface reachable with the
     public key.

4. Fresh databases
   These objects come from an earlier design whose migrations are not in this
   repository. Each statement below runs only if its object exists, so this
   migration applies cleanly to a new database too. On the live database the
   effect is unchanged.
*/

DO $$
DECLARE
  f text;
BEGIN
  FOREACH f IN ARRAY ARRAY[
    'public.is_group_member(uuid)',
    'public.is_group_admin(uuid)',
    'public.place_group(uuid)',
    'public.round_group(uuid)'
  ] LOOP
    IF to_regprocedure(f) IS NOT NULL THEN
      EXECUTE format('REVOKE EXECUTE ON FUNCTION %s FROM PUBLIC, anon, authenticated', f);
    END IF;
  END LOOP;
END
$$;
