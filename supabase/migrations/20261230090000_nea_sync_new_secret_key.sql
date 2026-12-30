/*
# Let the daily NEA sync use a new Supabase secret key

1. Context
   Supabase is replacing the service-role key with secret keys (`sb_secret_...`), which go in the
   `apikey` header instead of `Authorization: Bearer`.

2. Changes
   - Reschedules `nea-sync-daily` at the same time (18:17 UTC, 02:17 Singapore time).
   - If Vault holds `nea_sync_secret_key`, the job sends it as `apikey`. If not, it keeps sending
     the old `nea_sync_service_key`, so running this migration early changes nothing.

3. Secret (one-off manual step, NOT in this file)
     select vault.create_secret('<secret-key>', 'nea_sync_secret_key');

   Deploy the updated `nea-sync` function before you create it, because the older version only
   accepts the service-role key.
*/

SELECT cron.unschedule(jobid) FROM cron.job WHERE jobname = 'nea-sync-daily';

SELECT cron.schedule(
  'nea-sync-daily',
  '17 18 * * *',
  $job$
  WITH secrets AS (
    SELECT
      max(decrypted_secret) FILTER (WHERE name = 'project_url') AS project_url,
      max(decrypted_secret) FILTER (WHERE name = 'nea_sync_secret_key') AS new_key,
      max(decrypted_secret) FILTER (WHERE name = 'nea_sync_service_key') AS old_key
    FROM vault.decrypted_secrets
  )
  SELECT net.http_post(
    url := project_url || '/functions/v1/nea-sync',
    headers := jsonb_build_object('Content-Type', 'application/json') || CASE
      WHEN new_key IS NOT NULL THEN jsonb_build_object('apikey', new_key)
      ELSE jsonb_build_object('Authorization', 'Bearer ' || old_key)
    END,
    body := '{}'::jsonb,
    timeout_milliseconds := 60000
  )
  FROM secrets;
  $job$
);
