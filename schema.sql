-- Garage tracker: database schema for Supabase (Postgres)
-- Run in Supabase: SQL Editor > New query > paste > Run

-- CLIENTS
create table clients (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id),
  first_name  text not null,
  last_name   text not null,
  phone       text,
  archived    boolean not null default false,
  created_at  timestamptz not null default now()
);

-- CARS (one client can have many cars)
create table cars (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id),
  client_id   uuid not null references clients(id) on delete restrict,
  year        int check (year between 1900 and 2100),
  make        text not null,
  model       text not null,
  vin         text,
  archived    boolean not null default false,
  created_at  timestamptz not null default now()
);

-- TICKETS (one job done on one car)
create table tickets (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id),
  car_id      uuid not null references cars(id) on delete restrict,
  job_name    text not null,
  status      text not null default 'complete'
              check (status in ('quote', 'scheduled', 'in_progress', 'complete')),
  total_charged numeric(10,2),        -- what the client was charged
  notes       text,
  job_date    date not null default current_date,
  created_at  timestamptz not null default now()
);

-- PARTS (many per ticket)
create table parts (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users(id),
  ticket_id     uuid not null references tickets(id) on delete cascade,
  name          text not null,
  cost          numeric(10,2),        -- what he paid for the part
  supplier_name text,
  created_at    timestamptz not null default now()
);

-- Indexes for fast search and history views
create index on cars (client_id);
create index on tickets (car_id, job_date desc);
create index on parts (ticket_id);
create index on clients (last_name, first_name);

-- API ACCESS: only logged-in users may use these tables through the Data API.
-- (Needed because "Grant API access to new tables automatically" is turned off.
-- Logged-out visitors, the "anon" role, get no access at all.)
grant usage on schema public to authenticated;
grant select, insert, update, delete on clients, cars, tickets, parts to authenticated;

-- SECURITY: Row Level Security.
-- Each row belongs to the logged-in user; logged-out visitors see nothing.
alter table clients enable row level security;
alter table cars    enable row level security;
alter table tickets enable row level security;
alter table parts   enable row level security;

create policy "own rows" on clients for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own rows" on cars for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own rows" on tickets for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own rows" on parts for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
