-- CINÉMONDE — likes et commentaires du fil d’actualité
create table if not exists public.activity_likes (
  id uuid primary key default gen_random_uuid(),
  activity_type text not null check (activity_type in ('title','collection')),
  activity_id uuid not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint activity_likes_unique unique (activity_type, activity_id, user_id)
);
create table if not exists public.activity_comments (
  id uuid primary key default gen_random_uuid(),
  activity_type text not null check (activity_type in ('title','collection')),
  activity_id uuid not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  content text not null check (char_length(content) between 1 and 500),
  created_at timestamptz not null default now()
);
create index if not exists activity_likes_activity_idx on public.activity_likes(activity_type, activity_id);
create index if not exists activity_comments_activity_idx on public.activity_comments(activity_type, activity_id, created_at);
alter table public.activity_likes enable row level security;
alter table public.activity_comments enable row level security;

drop policy if exists "Visible activity likes can be read" on public.activity_likes;
create policy "Visible activity likes can be read" on public.activity_likes for select to authenticated
using (
  (activity_type='title' and exists(select 1 from public.library_items i join public.profiles p on p.id=i.user_id where i.id=activity_id and i.is_public=true and p.is_public=true))
  or
  (activity_type='collection' and exists(select 1 from public.custom_collections c join public.profiles p on p.id=c.user_id where c.id=activity_id and c.is_public=true and p.is_public=true))
);
drop policy if exists "Users can like visible activities" on public.activity_likes;
create policy "Users can like visible activities" on public.activity_likes for insert to authenticated
with check (
  auth.uid()=user_id and (
    (activity_type='title' and exists(select 1 from public.library_items i join public.profiles p on p.id=i.user_id where i.id=activity_id and i.is_public=true and p.is_public=true))
    or
    (activity_type='collection' and exists(select 1 from public.custom_collections c join public.profiles p on p.id=c.user_id where c.id=activity_id and c.is_public=true and p.is_public=true))
  )
);
drop policy if exists "Users can remove their activity likes" on public.activity_likes;
create policy "Users can remove their activity likes" on public.activity_likes for delete to authenticated using(auth.uid()=user_id);

drop policy if exists "Visible activity comments can be read" on public.activity_comments;
create policy "Visible activity comments can be read" on public.activity_comments for select to authenticated
using (
  (activity_type='title' and exists(select 1 from public.library_items i join public.profiles p on p.id=i.user_id where i.id=activity_id and i.is_public=true and p.is_public=true))
  or
  (activity_type='collection' and exists(select 1 from public.custom_collections c join public.profiles p on p.id=c.user_id where c.id=activity_id and c.is_public=true and p.is_public=true))
);
drop policy if exists "Users can comment on visible activities" on public.activity_comments;
create policy "Users can comment on visible activities" on public.activity_comments for insert to authenticated
with check (
  auth.uid()=user_id and char_length(trim(content)) between 1 and 500 and (
    (activity_type='title' and exists(select 1 from public.library_items i join public.profiles p on p.id=i.user_id where i.id=activity_id and i.is_public=true and p.is_public=true))
    or
    (activity_type='collection' and exists(select 1 from public.custom_collections c join public.profiles p on p.id=c.user_id where c.id=activity_id and c.is_public=true and p.is_public=true))
  )
);
drop policy if exists "Authors can delete their activity comments" on public.activity_comments;
create policy "Authors can delete their activity comments" on public.activity_comments for delete to authenticated using(auth.uid()=user_id);

grant select, insert, delete on public.activity_likes to authenticated;
grant select, insert, delete on public.activity_comments to authenticated;