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
*/

REVOKE ALL PRIVILEGES ON TABLE
  public.groups,
  public.group_members,
  public.profiles,
  public.places,
  public.place_routes,
  public.place_marks,
  public.place_closures,
  public.place_submissions,
  public.rounds,
  public.round_attendees,
  public.nea_sync_state
FROM anon, authenticated;
