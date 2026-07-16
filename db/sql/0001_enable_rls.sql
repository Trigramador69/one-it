-- Row Level Security — defense in depth (see docs/architecture.md, security.md).
--
-- Supabase auto-exposes every table in the public schema through its API using
-- the anon key. A table WITHOUT RLS is therefore readable/writable by anyone
-- holding that key. Enabling RLS on every table closes that door.
--
-- A table with RLS enabled and NO policy is fully locked for the anon and
-- authenticated roles. Server Actions reach Postgres through Drizzle on the
-- postgres role, which bypasses RLS, so application queries keep working. RLS
-- here is the second line of defense, not the primary authorization layer.
--
-- Fine-grained venue_membership policies are deferred to Phase 9; this migration
-- ships the minimal safe baseline: lock everything, open only what a client must
-- read directly through the Supabase API.

alter table profiles            enable row level security;
alter table venues              enable row level security;
alter table venue_memberships   enable row level security;
alter table teams               enable row level security;
alter table rrpps               enable row level security;
alter table sectors             enable row level security;
alter table tables              enable row level security;
alter table events              enable row level security;
alter table reservations        enable row level security;
alter table payments            enable row level security;
alter table extra_products      enable row level security;
alter table reservation_extras  enable row level security;
alter table vouchers            enable row level security;

-- profiles: a user reads and updates only their own row.
create policy profiles_select_own on profiles
  for select using (auth.uid() = id);

create policy profiles_update_own on profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

-- reservations: a user reads only their own reservations. The Realtime
-- read-for-everyone-on-an-event policy is added in Phase 6, scoped there.
create policy reservations_select_own on reservations
  for select using (auth.uid() = user_id);
