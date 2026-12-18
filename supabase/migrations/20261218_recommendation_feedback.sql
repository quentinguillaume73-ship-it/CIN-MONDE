create table if not exists public.recommendation_feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  provider text not null default 'tmdb',
  provider_id bigint not null,
  media_type text not null check (media_type in ('movie','tv')),
  action text not null default 'not_interested' check (action in ('not_interested')),
  created_at timestamptz not null default now(),
  unique (user_id, provider, provider_id, media_type)
);

alter table public.recommendation_feedback enable row level security;

drop policy if exists "Users can read their recommendation feedback" on public.recommendation_feedback;
create policy "Users can read their recommendation feedback"
on public.recommendation_feedback for select
to authenticated using (auth.uid() = user_id);

drop policy if exists "Users can add their recommendation feedback" on public.recommendation_feedback;
create policy "Users can add their recommendation feedback"
on public.recommendation_feedback for insert
to authenticated with check (auth.uid() = user_id);

drop policy if exists "Users can remove their recommendation feedback" on public.recommendation_feedback;
create policy "Users can remove their recommendation feedback"
on public.recommendation_feedback for delete
to authenticated using (auth.uid() = user_id);

grant select, insert, delete on public.recommendation_feedback to authenticated;
