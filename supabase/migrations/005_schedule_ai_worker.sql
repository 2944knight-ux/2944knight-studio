-- Recurring AI worker schedule for 2944KNIGHT LTD.
-- Store the project URL and private service-role key in Supabase Vault first.
-- Secret names required: ai_worker_project_url and ai_worker_service_key.
create extension if not exists pg_cron;
create extension if not exists pg_net;

do $$
begin
  if not exists (select 1 from cron.job where jobname = '2944knight-ai-department-worker') then
    perform cron.schedule(
      '2944knight-ai-department-worker',
      '*/15 * * * *',
      $job$
        select net.http_post(
          url := (select decrypted_secret from vault.decrypted_secrets where name = 'ai_worker_project_url')
                 || '/functions/v1/run-ai-departments',
          headers := jsonb_build_object(
            'Content-Type', 'application/json',
            'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'ai_worker_service_key'),
            'apikey', (select decrypted_secret from vault.decrypted_secrets where name = 'ai_worker_service_key')
          ),
          body := '{}'::jsonb,
          timeout_milliseconds := 300000
        );
      $job$
    );
  end if;
end $$;
