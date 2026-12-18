-- CINÉMONDE — compteur automatique des visionnages
-- À exécuter après la migration watched_minutes/runtime_minutes.
alter table public.library_items
  add column if not exists watch_count integer not null default 0
    check (watch_count >= 0 and watch_count <= 1000000),
  add column if not exists episode_count integer not null default 0
    check (episode_count >= 0 and episode_count <= 100000);
