-- CINÉMONDE — préférences Où regarder synchronisées au compte
create table if not exists public.profile_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  country text not null default 'auto' check (country = 'auto' or country ~ '^[A-Z]{2}$'),
  streaming_services text[] not null default '{}',
  updated_at timestamptz not null default now()
);
alter table public.profile_preferences enable row level security;
drop policy if exists "Users can read their own preferences" on public.profile_preferences;
drop policy if exists "Users can insert their own preferences" on public.profile_preferences;
drop policy if exists "Users can update their own preferences" on public.profile_preferences;
create policy "Users can read their own preferences"
  on public.profile_preferences for select using (auth.uid() = user_id);
create policy "Users can insert their own preferences"
  on public.profile_preferences for insert with check (auth.uid() = user_id);
create policy "Users can update their own preferences"
  on public.profile_preferences for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
grant select, insert, update on public.profile_preferences to authenticated;
