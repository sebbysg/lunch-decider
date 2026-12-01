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
*/

REVOKE EXECUTE ON FUNCTION public.get_group_preview(text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.join_group_by_code(text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.create_group_with_defaults(text, text, double precision, double precision) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.reset_invite_code(uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.set_member_role(uuid, uuid, text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.approve_submission(uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.reject_submission(uuid) FROM PUBLIC, anon, authenticated;
