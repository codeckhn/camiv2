create extension if not exists pg_cron;
create extension if not exists pg_net;
select cron.schedule('deckfit-avisos','* * * * *',$$
  select net.http_post(url:='https://ynwjbllfdzbkasxondhp.supabase.co/functions/v1/recordar',
    headers:='{"x-cron-secret":"TU_CRON_SECRET"}'::jsonb);
$$);
