-- A working log for achievements that take more than one thing, and one
-- achievement pinned onto Today. The app connects as the database owner.
-- Row security stays on with no policies, so the public API roles see nothing.

create table achievement_log (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references profiles (id) on delete cascade,
  achievement_id  uuid not null references achievements (id) on delete cascade,
  title           text not null check (char_length(title) between 1 and 200),
  author          text check (author is null or char_length(author) between 1 and 200),
  genre           text check (genre is null or char_length(genre) between 1 and 200),
  created_at      timestamptz not null default now()
);

create index achievement_log_user_achievement_idx
  on achievement_log (user_id, achievement_id, created_at);

alter table profiles
  add column pinned_achievement_id uuid references achievements (id) on delete set null;

alter table achievement_log enable row level security;
revoke all on table achievement_log from public;

do $migration$
begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    execute 'revoke all on table achievement_log from anon';
  end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    execute 'revoke all on table achievement_log from authenticated';
  end if;
end
$migration$;
