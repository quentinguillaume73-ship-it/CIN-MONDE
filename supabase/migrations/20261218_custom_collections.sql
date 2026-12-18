-- CINÉMONDE — collections personnalisées
create table if not exists public.custom_collections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  description text not null default '' check (char_length(description) <= 240),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.collection_items (
  id uuid primary key default gen_random_uuid(),
  collection_id uuid not null references public.custom_collections(id) on delete cascade,
  library_item_id uuid not null references public.library_items(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (collection_id, library_item_id)
);
alter table public.custom_collections enable row level security;
alter table public.collection_items enable row level security;
drop policy if exists "Users manage own collections" on public.custom_collections;
create policy "Users manage own collections" on public.custom_collections
for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "Users manage items in own collections" on public.collection_items;
create policy "Users manage items in own collections" on public.collection_items
for all to authenticated using (
 exists (select 1 from public.custom_collections c where c.id = collection_id and c.user_id = auth.uid())
) with check (
 exists (select 1 from public.custom_collections c where c.id = collection_id and c.user_id = auth.uid())
);
grant select, insert, update, delete on public.custom_collections to authenticated;
grant select, insert, update, delete on public.collection_items to authenticated;
create index if not exists collection_items_collection_idx on public.collection_items(collection_id);
