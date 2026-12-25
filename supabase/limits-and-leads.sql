-- Run once in the Supabase dashboard, after schema.sql: SQL Editor, New query, paste, Run.
-- Safe to run again: it changes nothing that already exists.

-- 1. Leads -----------------------------------------------------------------------------------
-- Emails and company names live here and nowhere else. A public report never reads this table.
create table if not exists public.leads (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  kind text not null check (kind in ('report', 'price_drop')),
  email text not null,
  company text,
  role text,
  spend_band text,
  wants_call boolean not null default false,
  report_id text not null references public.reports (id),
  -- Worked out on the server, so sales can sort leads without opening each report.
  monthly_saving numeric not null,
  monthly_bill_after numeric not null
);

-- 2. Rate limits -----------------------------------------------------------------------------
-- One row per visitor, per limit, per time window. `key` holds a scrambled IP, never the IP itself.
create table if not exists public.rate_hits (
  key text not null,
  window_start timestamptz not null,
  hits integer not null,
  primary key (key, window_start)
);

-- Counts one request. Returns 0 if it is allowed, or how many seconds to wait if it is not.
create or replace function public.take_hit(p_key text, p_max integer, p_window_sec integer)
returns integer language plpgsql set search_path = '' as $$
declare
  v_start timestamptz := to_timestamp(floor(extract(epoch from now()) / p_window_sec) * p_window_sec);
  v_hits integer;
begin
  delete from public.rate_hits where window_start < now() - interval '2 days';
  insert into public.rate_hits as r (key, window_start, hits) values (p_key, v_start, 1)
    on conflict (key, window_start) do update set hits = r.hits + 1
    returning hits into v_hits;
  if v_hits <= p_max then return 0; end if;
  return greatest(1, ceil(extract(epoch from v_start) + p_window_sec - extract(epoch from now())))::integer;
end $$;

-- 3. Daily LLM spend cap ---------------------------------------------------------------------
create table if not exists public.llm_spend (
  day date primary key,
  usd numeric not null
);

-- Sets money aside before a call. Returns the day it was counted on, or null if the cap is reached.
-- Postgres locks the row during the update, so two calls at the same moment cannot both take the last cent.
create or replace function public.reserve_spend(p_usd numeric, p_cap numeric)
returns date language plpgsql set search_path = '' as $$
declare
  v_day date := (now() at time zone 'utc')::date;
  v_cap numeric := least(p_cap, 5); -- never above $5 a day, whatever the app asks for
begin
  if p_usd < 0 or p_usd > v_cap then return null; end if;
  insert into public.llm_spend as s (day, usd) values (v_day, p_usd)
    on conflict (day) do update set usd = s.usd + p_usd where s.usd + p_usd <= v_cap;
  if found then return v_day; end if;
  return null;
end $$;

-- Swaps the amount set aside for what the call really cost.
create or replace function public.settle_spend(p_day date, p_reserved numeric, p_actual numeric)
returns void language sql set search_path = '' as $$
  update public.llm_spend set usd = greatest(0, usd - p_reserved + p_actual) where day = p_day;
$$;

-- 4. Access ----------------------------------------------------------------------------------
-- RLS with no policies: browser keys can do nothing. Functions are open to everyone by default
-- in Postgres, so they are closed here and opened only for our server's secret key.
alter table public.leads enable row level security;
alter table public.rate_hits enable row level security;
alter table public.llm_spend enable row level security;

grant select, insert on public.reports, public.leads to service_role;
grant select, insert, update, delete on public.rate_hits, public.llm_spend to service_role;

revoke execute on function public.take_hit(text, integer, integer) from public, anon, authenticated;
revoke execute on function public.reserve_spend(numeric, numeric) from public, anon, authenticated;
revoke execute on function public.settle_spend(date, numeric, numeric) from public, anon, authenticated;
grant execute on function public.take_hit(text, integer, integer) to service_role;
grant execute on function public.reserve_spend(numeric, numeric) to service_role;
grant execute on function public.settle_spend(date, numeric, numeric) to service_role;
