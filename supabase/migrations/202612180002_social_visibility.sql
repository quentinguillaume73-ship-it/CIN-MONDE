-- CINÉMONDE — visibilité granulaire et communauté

-- Rerunnable policy cleanup (safe if policies do not exist yet)
drop policy if exists "Owners and visible public library items can be read" on public.library_items;
drop policy if exists "Public collections are readable" on public.custom_collections;
drop policy if exists "Public collection items are readable" on public.collection_items;
drop policy if exists "Users can view follows involving them" on public.profile_follows;
drop policy if exists "Users can follow public profiles" on public.profile_follows;
drop policy if exists "Users can unfollow their follows" on public.profile_follows;

-- Le profil, les titres et les collections ont chacun leur propre visibilité.

alter table public.library_items
  add column if not exists is_public boolean not null default false;

alter table public.custom_collections
  add column if not exists is_public boolean not null default false;

alter table public.library_items enable row level security;
alter table public.custom_collections enable row level security;
alter table public.collection_items enable row level security;

-- Visibilité des titres : propriétaire ou titre explicitement public
-- ET profil du propriétaire public.
drop policy if exists "Users can read their own library" on public.library_items;
create policy "Owners and visible public library items can be read"
on public.library_items for select
using (
  auth.uid() = user_id
  or (
    is_public = true
    and exists (
      select 1 from public.profiles p
      where p.id = library_items.user_id and p.is_public = true
    )
  )
);

-- Les collections restent privées par défaut.
drop policy if exists "Public collections are readable" on public.custom_collections;
create policy "Public collections are readable"
on public.custom_collections for select
using (
  is_public = true
  and exists (
    select 1 from public.profiles p
    where p.id = custom_collections.user_id and p.is_public = true
  )
);

-- Les titres d'une collection ne sont visibles que si la collection ET le profil sont publics.
drop policy if exists "Public collection items are readable" on public.collection_items;
create policy "Public collection items are readable"
on public.collection_items for select
using (
  exists (
    select 1
    from public.custom_collections c
    join public.profiles p on p.id = c.user_id
    where c.id = collection_items.collection_id
      and c.is_public = true
      and p.is_public = true
  )
);

create table if not exists public.profile_follows (
  id uuid primary key default gen_random_uuid(),
  follower_id uuid not null references auth.users(id) on delete cascade,
  followed_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint profile_follows_no_self check (follower_id <> followed_id),
  constraint profile_follows_unique unique (follower_id, followed_id)
);

alter table public.profile_follows enable row level security;

drop policy if exists "Users can view follows involving them" on public.profile_follows;
create policy "Users can view follows involving them"
on public.profile_follows for select to authenticated
using (auth.uid() = follower_id or auth.uid() = followed_id);

drop policy if exists "Users can follow public profiles" on public.profile_follows;
create policy "Users can follow public profiles"
on public.profile_follows for insert to authenticated
with check (
  auth.uid() = follower_id
  and exists (
    select 1 from public.profiles p
    where p.id = followed_id and p.is_public = true
  )
);

drop policy if exists "Users can unfollow their follows" on public.profile_follows;
create policy "Users can unfollow their follows"
on public.profile_follows for delete to authenticated
using (auth.uid() = follower_id);

create index if not exists profile_follows_followed_idx
  on public.profile_follows(followed_id);
create index if not exists profile_follows_follower_idx
  on public.profile_follows(follower_id);

grant select on public.profiles to anon, authenticated;
grant select on public.library_items to anon, authenticated;
grant select on public.custom_collections to anon, authenticated;
grant select on public.collection_items to anon, authenticated;
grant select, insert, delete on public.profile_follows to authenticated;
