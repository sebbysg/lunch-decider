/*
# Schedule the NEA closure sync

1. Context
   The `nea-sync` edge function refreshes `public.nea_closures` from data.gov.sg,
   but nothing in the repository ran it on a schedule, so the closure data could
   quietly go stale.

2. Changes
   - Enable `pg_cron` (scheduler) and `pg_net` (HTTP from Postgres).
   - Schedule job `nea-sync-daily` at 18:17 UTC every day (02:17 Singapore time).
     The job POSTs to the edge function with the service-role key.
   - Re-running this migration replaces the job rather than adding a second one.

3. Secrets (one-off manual step, NOT in this file)
   The job reads two values from Supabase Vault. Create them once in the SQL
   editor before the first run:

     select vault.create_secret('https://<project-ref>.supabase.co', 'project_url');
     select vault.create_secret('<service-role-key>', 'nea_sync_service_key');

   Until both exist, the job runs but its request fails; nothing else breaks.

4. Check
   - Jobs:  select jobname, schedule, active from cron.job;
   - Runs:  select status, return_message, start_time
            from cron.job_run_details order by start_time desc limit 5;
   - If a job was already set up for nea-sync in the dashboard, delete it so the
     sync does not run twice.
*/

CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;

SELECT cron.unschedule(jobid) FROM cron.job WHERE jobname = 'nea-sync-daily';

SELECT cron.schedule(
  'nea-sync-daily',
  '17 18 * * *',
  $job$
  SELECT net.http_post(
    url := (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'project_url') || '/functions/v1/nea-sync',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'nea_sync_service_key')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 60000
  );
  $job$
);
