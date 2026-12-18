alter table public.collection_items
  alter column library_item_id drop not null;

alter table public.collection_items
  add column if not exists provider text not null default 'tmdb',
  add column if not exists provider_id text,
  add column if not exists media_type text,
  add column if not exists title text,
  add column if not exists poster_path text,
  add column if not exists release_date date;

alter table public.collection_items
  add constraint collection_items_media_type_check
  check (media_type is null or media_type in ('movie','tv'));

create unique index if not exists collection_items_catalog_unique
  on public.collection_items(collection_id, provider, provider_id, media_type)
  where provider_id is not null;

create policy "Users can view items in own collections"
on public.collection_items for select to authenticated
using (exists (
  select 1 from public.custom_collections c
  where c.id = collection_id and c.user_id = auth.uid()
));
