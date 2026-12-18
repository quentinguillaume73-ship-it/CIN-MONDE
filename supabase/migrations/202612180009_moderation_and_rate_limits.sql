-- CINÉMONDE — limitation des abus et signalements communautaires
create table if not exists public.action_rate_limits (
  user_id uuid not null references auth.users(id) on delete cascade,
  action_key text not null,
  window_started_at timestamptz not null default now(),
  request_count integer not null default 0,
  primary key (user_id, action_key)
);
alter table public.action_rate_limits enable row level security;
revoke all on public.action_rate_limits from anon, authenticated;

create or replace function public.consume_action_limit(p_action_key text, p_max_requests integer, p_window_seconds integer)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_allowed boolean;
begin
  if v_user_id is null or p_action_key is null or length(p_action_key) > 40
     or p_max_requests < 1 or p_window_seconds < 1 then
    return false;
  end if;
  insert into public.action_rate_limits(user_id, action_key, window_started_at, request_count)
  values (v_user_id, p_action_key, now(), 1)
  on conflict (user_id, action_key) do update
    set window_started_at = case
          when public.action_rate_limits.window_started_at <= now() - make_interval(secs => p_window_seconds)
          then now() else public.action_rate_limits.window_started_at end,
        request_count = case
          when public.action_rate_limits.window_started_at <= now() - make_interval(secs => p_window_seconds)
          then 1 else public.action_rate_limits.request_count + 1 end;
  select request_count <= p_max_requests into v_allowed
  from public.action_rate_limits
  where user_id = v_user_id and action_key = p_action_key;
  return coalesce(v_allowed, false);
end;
$$;
revoke all on function public.consume_action_limit(text, integer, integer) from public, anon;
grant execute on function public.consume_action_limit(text, integer, integer) to authenticated;

create table if not exists public.community_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users(id) on delete cascade,
  target_type text not null check (target_type in ('profile','title','collection','comment')),
  target_id uuid not null,
  reason text not null check (reason in ('spam','harassment','inappropriate','impersonation','other')),
  details text not null default '' check (char_length(details) <= 1000),
  status text not null default 'open' check (status in ('open','reviewing','closed')),
  created_at timestamptz not null default now()
);
create index if not exists community_reports_created_idx on public.community_reports(created_at desc);
create index if not exists community_reports_target_idx on public.community_reports(target_type,target_id);
alter table public.community_reports enable row level security;
drop policy if exists "Members can submit community reports" on public.community_reports;
create policy "Members can submit community reports" on public.community_reports
for insert to authenticated with check (auth.uid() = reporter_id);
drop policy if exists "Members can read their own reports" on public.community_reports;
create policy "Members can read their own reports" on public.community_reports
for select to authenticated using (auth.uid() = reporter_id);
grant insert, select on public.community_reports to authenticated;
