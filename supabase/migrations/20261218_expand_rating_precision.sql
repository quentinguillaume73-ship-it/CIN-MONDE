-- Allow ratings from 0.0 through 10.0 (including 10.0).
alter table public.library_items
  alter column rating type numeric(3,1)
  using rating::numeric(3,1);
