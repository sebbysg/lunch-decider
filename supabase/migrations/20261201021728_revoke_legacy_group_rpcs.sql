/*
# Revoke the legacy group RPCs from browser roles

1. Context
   Seven SECURITY DEFINER functions from the abandoned group design were still
   callable over the REST API by any signed-in account. `get_group_preview`
   in particular let a caller brute-force six-character invite codes and read
   back the group name and member count.

2. Changes
   - Revoke EXECUTE from PUBLIC, `anon` and `authenticated` on:
     get_group_preview, join_group_by_code, create_group_with_defaults,
     reset_invite_code, set_member_role, approve_submission, reject_submission.
   - Functions are kept (not dropped) and remain executable by `service_role`
     and the database owner.

3. Security
   - Removes invite-code enumeration and all remaining privileged RPC surface
     reachable with the public key.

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
    'public.get_group_preview(text)',
    'public.join_group_by_code(text)',
    'public.create_group_with_defaults(text, text, double precision, double precision)',
    'public.reset_invite_code(uuid)',
    'public.set_member_role(uuid, uuid, text)',
    'public.approve_submission(uuid)',
    'public.reject_submission(uuid)'
  ] LOOP
    IF to_regprocedure(f) IS NOT NULL THEN
      EXECUTE format('REVOKE EXECUTE ON FUNCTION %s FROM PUBLIC, anon, authenticated', f);
    END IF;
  END LOOP;
END
$$;
