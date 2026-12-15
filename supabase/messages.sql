-- Learning Hub · mentor messages (15 Dec). Run once in Supabase → SQL Editor → New query → paste → Run.
-- A mentor (manager) leaves messages or comments for a learner; the learner sees them and can reply.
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
