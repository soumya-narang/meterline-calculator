-- Run once in the Supabase dashboard: SQL Editor, New query, paste, Run.

-- A shared report. It holds workload numbers only. Emails and company names never go in this table.
create table if not exists public.reports (
  id text primary key check (id ~ '^[A-Za-z0-9_-]{12}$'),
  lines jsonb not null,
  created_at timestamptz not null default now()
);

-- Row Level Security with no policies: browser keys can read and write nothing.
-- Only our server, which holds the secret key, can reach the table.
alter table public.reports enable row level security;
