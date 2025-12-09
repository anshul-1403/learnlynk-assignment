-- LearnLynk Tech Test - Task 1: Schema

create extension if not exists "pgcrypto";

-- LEADS TABLE
create table public.leads (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null,
  owner_id uuid not null,
  name text not null,
  stage text not null default 'new',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Indexes for querying leads
create index leads_owner_idx on public.leads(owner_id);
create index leads_stage_idx on public.leads(stage);
create index leads_created_idx on public.leads(created_at);

-- APPLICATIONS TABLE
create table public.applications (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null,
  lead_id uuid not null references public.leads(id) on delete cascade,
  status text not null default 'new',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Index main lookup: applications by lead
create index applications_lead_idx on public.applications(lead_id);

-- TASKS TABLE
create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null,
  application_id uuid not null references public.applications(id) on delete cascade,
  title text,
  type text not null,
  status text not null default 'open',
  due_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  -- Check constraint: due_at must be >= created_at
  constraint tasks_due_check check (due_at >= created_at),

  -- Check valid task type
  constraint task_type_check check (type in ('call', 'email', 'review'))
);

-- Index for tasks due today
create index tasks_due_at_idx on public.tasks(due_at);
