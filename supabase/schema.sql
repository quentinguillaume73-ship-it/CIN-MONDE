-- CINÉMONDE — bibliothèque personnelle
-- À exécuter dans le SQL Editor du projet Supabase.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique,
  display_name text,
  avatar_url text,
  is_public boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.library_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  provider text not null default 'tmdb',
  provider_id bigint not null,
  media_type text not null check (media_type in ('movie','tv')),
  title text not null,
  poster_path text,
  release_date date,
  status text not null check (status in ('watchlist','watching','completed','paused','dropped')),
  rating numeric(2,1) check (rating >= 0 and rating <= 10),
  notes text,
  added_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, provider, provider_id, media_type)
);

create index if not exists library_items_user_status_idx
  on public.library_items(user_id, status);
create index if not exists library_items_provider_idx
  on public.library_items(provider, provider_id, media_type);

alter table public.profiles enable row level security;
alter table public.library_items enable row level security;

create policy "Profiles are readable when public or by owner"
  on public.profiles for select
  using (is_public = true or auth.uid() = id);
create policy "Users can create their own profile"
  on public.profiles for insert
  with check (auth.uid() = id);
create policy "Users can update their own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "Users can read their own library"
  on public.library_items for select
  using (auth.uid() = user_id);
create policy "Users can add to their own library"
  on public.library_items for insert
  with check (auth.uid() = user_id);
create policy "Users can update their own library"
  on public.library_items for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
create policy "Users can remove from their own library"
  on public.library_items for delete
  using (auth.uid() = user_id);
