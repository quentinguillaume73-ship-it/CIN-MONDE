-- CINÉMONDE — fondations du suivi de visionnage et favoris
-- Migration additive et rejouable : ne supprime aucune donnée existante.

alter table public.library_items
  add column if not exists runtime_minutes integer not null default 0
    check (runtime_minutes >= 0),
  add column if not exists watched_minutes integer not null default 0
    check (watched_minutes >= 0),
  add column if not exists watch_count integer not null default 0
    check (watch_count >= 0 and watch_count <= 1000000),
  add column if not exists episode_count integer not null default 0
    check (episode_count >= 0 and episode_count <= 100000),
  add column if not exists is_favorite boolean not null default false;

create index if not exists library_items_user_favorites_idx
  on public.library_items(user_id, is_favorite)
  where is_favorite = true;

create table if not exists public.watch_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  library_item_id uuid not null references public.library_items(id) on delete cascade,
  media_type text not null check (media_type in ('movie','tv')),
  title text not null,
  units integer not null check (units > 0 and units <= 100000),
  minutes integer not null check (minutes >= 0),
  event_type text not null default 'watch' check (event_type in ('watch','rewatch')),
  watched_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists watch_events_user_date_idx
  on public.watch_events(user_id, watched_at desc);
create index if not exists watch_events_item_date_idx
  on public.watch_events(library_item_id, watched_at desc);

alter table public.watch_events enable row level security;

drop policy if exists "Users can read their own watch events" on public.watch_events;
create policy "Users can read their own watch events"
  on public.watch_events for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can create their own watch events" on public.watch_events;
create policy "Users can create their own watch events"
  on public.watch_events for insert to authenticated
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.library_items i
      where i.id = library_item_id and i.user_id = auth.uid()
    )
  );

drop policy if exists "Users can delete their own watch events" on public.watch_events;
create policy "Users can delete their own watch events"
  on public.watch_events for delete to authenticated
  using (auth.uid() = user_id);

grant select, insert, delete on public.watch_events to authenticated;
