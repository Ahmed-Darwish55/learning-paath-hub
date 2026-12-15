-- Learning Hub · Supabase schema
-- Run once in Supabase → SQL Editor → New query → paste → Run.
-- Tables: profiles, progress, submissions, courses, messages. Row-level security keeps every team separate:
--   learners read/write their own rows and see teammates' progress (cohort view, no leaderboard);
--   managers also read every submission of their team and write the review.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  email text,
  name text not null default '',
  role text not null default 'learner' check (role in ('learner', 'manager')),
  team text not null default 'default',
  created_at timestamptz not null default now()
);

create table if not exists public.progress (
  user_id uuid primary key references auth.users on delete cascade,
  state jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  task_id text not null,
  body jsonb not null default '{}'::jsonb,
  status text not null default 'submitted' check (status in ('submitted', 'changes', 'approved')),
  scores jsonb,
  feedback text default '',
  reviewer uuid references auth.users,
  submitted_at timestamptz not null default now(),
  reviewed_at timestamptz
);
create index if not exists submissions_user on public.submissions (user_id);

create table if not exists public.courses (
  id text primary key,
  owner uuid references auth.users on delete set null,
  team text not null default 'default',
  json jsonb not null,
  updated_at timestamptz not null default now()
);

-- helpers (security definer so policies can read the caller's own profile without recursion)
create or replace function public.my_team() returns text language sql stable security definer set search_path = public as
$$ select team from public.profiles where id = auth.uid() $$;
create or replace function public.is_manager() returns boolean language sql stable security definer set search_path = public as
$$ select coalesce((select role = 'manager' from public.profiles where id = auth.uid()), false) $$;
create or replace function public.team_of(uid uuid) returns text language sql stable security definer set search_path = public as
$$ select team from public.profiles where id = uid $$;

-- a user may not promote themselves: role changes only by a manager of the same team
create or replace function public.guard_role() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return new; end if; -- SQL editor / service role
  if new.role is distinct from old.role and not (public.is_manager() and old.team = public.my_team()) then
    new.role := old.role;
  end if;
  if new.team is distinct from old.team and not public.is_manager() then
    new.team := old.team;
  end if;
  return new;
end $$;
drop trigger if exists profiles_guard on public.profiles;
create trigger profiles_guard before update on public.profiles for each row execute function public.guard_role();

alter table public.profiles enable row level security;
alter table public.progress enable row level security;
alter table public.submissions enable row level security;
alter table public.courses enable row level security;

drop policy if exists "profiles read team" on public.profiles;
create policy "profiles read team" on public.profiles for select using (id = auth.uid() or team = public.my_team());
drop policy if exists "profiles insert self" on public.profiles;
create policy "profiles insert self" on public.profiles for insert with check (id = auth.uid() and role = 'learner');
drop policy if exists "profiles update self or manager" on public.profiles;
create policy "profiles update self or manager" on public.profiles for update using (id = auth.uid() or (public.is_manager() and team = public.my_team()));

drop policy if exists "progress read team" on public.progress;
create policy "progress read team" on public.progress for select using (user_id = auth.uid() or public.team_of(user_id) = public.my_team());
drop policy if exists "progress write self" on public.progress;
create policy "progress write self" on public.progress for insert with check (user_id = auth.uid());
drop policy if exists "progress update self" on public.progress;
create policy "progress update self" on public.progress for update using (user_id = auth.uid());

drop policy if exists "subs read own or manager" on public.submissions;
create policy "subs read own or manager" on public.submissions for select using (user_id = auth.uid() or (public.is_manager() and public.team_of(user_id) = public.my_team()));
drop policy if exists "subs insert self" on public.submissions;
create policy "subs insert self" on public.submissions for insert with check (user_id = auth.uid() and status = 'submitted');
drop policy if exists "subs review manager" on public.submissions;
create policy "subs review manager" on public.submissions for update using (public.is_manager() and public.team_of(user_id) = public.my_team());

drop policy if exists "courses read team" on public.courses;
create policy "courses read team" on public.courses for select using (team = public.my_team());
drop policy if exists "courses write owner or manager" on public.courses;
create policy "courses write owner or manager" on public.courses for all using (owner = auth.uid() or (public.is_manager() and team = public.my_team())) with check (team = public.my_team());

-- one row per teammate with their latest progress (respects the policies above)
create or replace view public.team_progress with (security_invoker = true) as
  select p.id as user_id, p.name, p.email, p.role, p.team, g.state, g.updated_at
  from public.profiles p left join public.progress g on g.user_id = p.id;

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  team text not null default 'default',
  from_id uuid not null references auth.users on delete cascade,
  to_id uuid not null references auth.users on delete cascade,
  from_name text default '',
  body text not null check (char_length(body) between 1 and 2000),
  ref text,                       -- optional: the lesson / task the comment is about (#lesson-…, #task-…)
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index if not exists messages_to on public.messages (to_id, created_at desc);
create index if not exists messages_from on public.messages (from_id, created_at desc);
alter table public.messages enable row level security;

-- read: my own messages (sent or received), and a manager reads every message of the team
drop policy if exists "messages read" on public.messages;
create policy "messages read" on public.messages for select using (from_id = auth.uid() or to_id = auth.uid() or (public.is_manager() and team = public.my_team()));
-- write: only as myself, only to someone in my team
drop policy if exists "messages send" on public.messages;
create policy "messages send" on public.messages for insert with check (from_id = auth.uid() and team = public.my_team() and public.team_of(to_id) = public.my_team());
-- mark as read: only the receiver
drop policy if exists "messages read mark" on public.messages;
create policy "messages read mark" on public.messages for update using (to_id = auth.uid());

-- First manager: after signing up in the hub, run once with your email:
-- update public.profiles set role = 'manager' where email = 'you@company.com';
