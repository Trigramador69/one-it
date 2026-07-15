-- Automatic expiration of payment holds (see docs/flows.md, architecture.md).
--
-- When a table is selected it becomes reservations.status = 'pending' with a
-- hold_expires_at. If the payment never arrives, the hold must be released so
-- the table returns to the map for everyone else. pg_cron runs this inside
-- Postgres every minute; the status change is what Supabase Realtime pushes to
-- the clients subscribed to that event_id — no application code involved.
--
-- Idempotent: unschedule a previous run of this job before (re)creating it, so
-- re-applying the file does not stack duplicate jobs.

create extension if not exists pg_cron;

do $$
begin
  if exists (select 1 from cron.job where jobname = 'expire-pending-holds') then
    perform cron.unschedule('expire-pending-holds');
  end if;
end;
$$;

select cron.schedule(
  'expire-pending-holds',
  '* * * * *',
  $$
    update reservations
    set status = 'expired'
    where status = 'pending'
      and hold_expires_at < now()
  $$
);
