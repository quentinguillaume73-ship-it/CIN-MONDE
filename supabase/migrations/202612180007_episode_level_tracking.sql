-- Suivi individuel des épisodes et liaison avec le récap daté.
alter table public.watch_events add column if not exists episode_id integer;
create unique index if not exists watch_events_episode_once_idx
  on public.watch_events(library_item_id, episode_id)
  where episode_id is not null;

create table if not exists public.library_episodes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  library_item_id uuid not null references public.library_items(id) on delete cascade,
  episode_id integer not null,
  season_number integer not null check (season_number >= 0),
  episode_number integer not null check (episode_number >= 0),
  episode_name text not null,
  runtime_minutes integer not null default 0 check (runtime_minutes >= 0),
  status text not null default 'watchlist' check (status in ('watchlist','watching','completed')),
  watched_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, library_item_id, episode_id)
);
create index if not exists library_episodes_user_item_idx
  on public.library_episodes(user_id, library_item_id, season_number, episode_number);
alter table public.library_episodes enable row level security;
drop policy if exists "Users can read their own episodes" on public.library_episodes;
create policy "Users can read their own episodes" on public.library_episodes
  for select to authenticated using (auth.uid() = user_id);
drop policy if exists "Users can create their own episodes" on public.library_episodes;
create policy "Users can create their own episodes" on public.library_episodes
  for insert to authenticated with check (
    auth.uid() = user_id and exists (
      select 1 from public.library_items i where i.id = library_item_id and i.user_id = auth.uid()
    )
  );
drop policy if exists "Users can update their own episodes" on public.library_episodes;
create policy "Users can update their own episodes" on public.library_episodes
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "Users can delete their own episodes" on public.library_episodes;
create policy "Users can delete their own episodes" on public.library_episodes
  for delete to authenticated using (auth.uid() = user_id);
grant select, insert, update, delete on public.library_episodes to authenticated;
