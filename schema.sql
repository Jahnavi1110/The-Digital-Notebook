-- The Digital Notebook: Supabase/Postgres schema
-- Run this in Supabase Dashboard > SQL Editor before seeding the study content.

create table if not exists public.subjects (
  id text primary key,
  position integer not null,
  code text not null,
  short text not null,
  title text not null,
  color text not null check (color in ('blue', 'mint', 'lilac', 'peach', 'yellow')),
  description text not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.modules (
  id text primary key,
  subject_id text not null references public.subjects(id) on delete cascade,
  position integer not null,
  title text not null,
  summary text not null,
  duration text not null,
  content jsonb not null,
  updated_at timestamptz not null default now()
);

create index if not exists modules_subject_position_idx on public.modules(subject_id, position);

create table if not exists public.study_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  module_id text not null references public.modules(id) on delete cascade,
  completed boolean not null default false,
  bookmarked boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, module_id)
);

create table if not exists public.planner_tasks (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 110),
  subject_id text references public.subjects(id) on delete set null,
  duration integer not null default 25 check (duration between 5 and 240),
  completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists planner_tasks_user_created_idx on public.planner_tasks(user_id, created_at);

-- Study content is public to read. Only the server-side seed key can write it.
alter table public.subjects enable row level security;
alter table public.modules enable row level security;
alter table public.study_progress enable row level security;
alter table public.planner_tasks enable row level security;

drop policy if exists "public read subjects" on public.subjects;
create policy "public read subjects" on public.subjects for select using (true);
drop policy if exists "public read modules" on public.modules;
create policy "public read modules" on public.modules for select using (true);

drop policy if exists "users read own progress" on public.study_progress;
create policy "users read own progress" on public.study_progress for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "users add own progress" on public.study_progress;
create policy "users add own progress" on public.study_progress for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "users update own progress" on public.study_progress;
create policy "users update own progress" on public.study_progress for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "users delete own progress" on public.study_progress;
create policy "users delete own progress" on public.study_progress for delete to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "users read own planner tasks" on public.planner_tasks;
create policy "users read own planner tasks" on public.planner_tasks for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "users add own planner tasks" on public.planner_tasks;
create policy "users add own planner tasks" on public.planner_tasks for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "users update own planner tasks" on public.planner_tasks;
create policy "users update own planner tasks" on public.planner_tasks for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "users delete own planner tasks" on public.planner_tasks;
create policy "users delete own planner tasks" on public.planner_tasks for delete to authenticated using ((select auth.uid()) = user_id);

grant select on public.subjects, public.modules to anon, authenticated;
grant select, insert, update, delete on public.study_progress, public.planner_tasks to authenticated;
