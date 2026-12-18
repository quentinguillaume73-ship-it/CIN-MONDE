-- CINÉMONDE — compteur de temps visionné
-- À exécuter une seule fois dans Supabase > SQL Editor.
alter table public.library_items
  add column if not exists watched_minutes integer not null default 0
    check (watched_minutes >= 0 and watched_minutes <= 1000000),
  add column if not exists runtime_minutes integer not null default 0
    check (runtime_minutes >= 0 and runtime_minutes <= 100000);
