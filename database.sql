-- Run this SQL once in Supabase > SQL Editor.
-- The service-role key is used only by Vercel server-side API routes.
create extension if not exists pgcrypto;

create table if not exists public.banoffee_users (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  pin_hash text not null,
  is_admin boolean not null default false,
  can_edit boolean not null default false,
  created_at timestamptz not null default now()
);

create unique index if not exists banoffee_users_name_lower_idx
  on public.banoffee_users (lower(name));

create table if not exists public.banoffee_state (
  id text primary key default 'main',
  payload jsonb not null default
    '{"settings":{"shop":"Banoffee","price":null,"cost":null,"opening":0},"tx":[],"sales":[]}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.banoffee_users enable row level security;
alter table public.banoffee_state enable row level security;

-- No public/anon/authenticated policies are created.
-- Do not expose the Supabase service-role key in the browser.
revoke all on public.banoffee_users from anon, authenticated;
revoke all on public.banoffee_state from anon, authenticated;

insert into public.banoffee_state (id)
values ('main')
on conflict (id) do nothing;
