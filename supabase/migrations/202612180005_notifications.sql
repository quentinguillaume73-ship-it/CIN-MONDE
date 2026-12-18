-- CINÉMONDE — notifications communautaires
create table if not exists public.notifications (
 id uuid primary key default gen_random_uuid(),
 recipient_id uuid not null references auth.users(id) on delete cascade,
 actor_id uuid not null references auth.users(id) on delete cascade,
 type text not null check (type in ('follow','like','comment')),
 activity_type text check (activity_type in ('title','collection')),
 activity_id uuid,
 comment_id uuid,
 created_at timestamptz not null default now(),
 read_at timestamptz,
 constraint notifications_no_self check (recipient_id <> actor_id)
);
create index if not exists notifications_recipient_created_idx on public.notifications(recipient_id,created_at desc);
create index if not exists notifications_recipient_unread_idx on public.notifications(recipient_id,read_at);
alter table public.notifications enable row level security;
drop policy if exists "Users can read their notifications" on public.notifications;
create policy "Users can read their notifications" on public.notifications for select to authenticated using(auth.uid()=recipient_id);
drop policy if exists "Users can mark their notifications read" on public.notifications;
create policy "Users can mark their notifications read" on public.notifications for update to authenticated using(auth.uid()=recipient_id) with check(auth.uid()=recipient_id);
drop policy if exists "Actors can create notifications" on public.notifications;
create policy "Actors can create notifications" on public.notifications for insert to authenticated with check(
 auth.uid()=actor_id and recipient_id<>actor_id and (
  (type='follow' and activity_type is null and activity_id is null and comment_id is null)
  or
  (type='like' and activity_type in ('title','collection') and activity_id is not null and comment_id is null)
  or
  (type='comment' and activity_type in ('title','collection') and activity_id is not null)
 )
);
grant select,insert,update on public.notifications to authenticated;