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
*/

REVOKE EXECUTE ON FUNCTION public.is_group_member(uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.is_group_admin(uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.place_group(uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.round_group(uuid) FROM PUBLIC, anon, authenticated;
