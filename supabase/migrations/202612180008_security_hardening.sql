-- CINÉMONDE — durcissement des notifications et de la progression des épisodes
-- Les notifications ne peuvent être créées que si l'action correspondante existe réellement.
drop policy if exists "Actors can create notifications" on public.notifications;
create policy "Actors can create notifications for real actions"
on public.notifications
for insert to authenticated
with check (
  auth.uid() = actor_id
  and recipient_id <> actor_id
  and (
    (
      type = 'follow'
      and activity_type is null
      and activity_id is null
      and comment_id is null
      and exists (
        select 1 from public.profile_follows f
        where f.follower_id = actor_id
          and f.followed_id = recipient_id
      )
    )
    or
    (
      type = 'like'
      and activity_type in ('title','collection')
      and activity_id is not null
      and comment_id is null
      and (
        (activity_type = 'title' and exists (
          select 1 from public.library_items i
          where i.id = activity_id and i.user_id = recipient_id and i.is_public = true
        ))
        or
        (activity_type = 'collection' and exists (
          select 1 from public.custom_collections c
          where c.id = activity_id and c.user_id = recipient_id and c.is_public = true
        ))
      )
      and exists (
        select 1 from public.activity_likes l
        where l.activity_type = notifications.activity_type
          and l.activity_id = notifications.activity_id
          and l.user_id = notifications.actor_id
      )
    )
    or
    (
      type = 'comment'
      and activity_type in ('title','collection')
      and activity_id is not null
      and (
        (activity_type = 'title' and exists (
          select 1 from public.library_items i
          where i.id = activity_id and i.user_id = recipient_id and i.is_public = true
        ))
        or
        (activity_type = 'collection' and exists (
          select 1 from public.custom_collections c
          where c.id = activity_id and c.user_id = recipient_id and c.is_public = true
        ))
      )
      and exists (
        select 1 from public.activity_comments c
        where c.id = notifications.comment_id
          and c.activity_type = notifications.activity_type
          and c.activity_id = notifications.activity_id
          and c.user_id = notifications.actor_id
      )
    )
  )
);

-- Les membres ne peuvent modifier que le marqueur de lecture de leurs notifications.
revoke update on public.notifications from authenticated;
grant update (read_at) on public.notifications to authenticated;

-- Une progression d'épisode ne peut être modifiée que si la série appartient
-- toujours au même utilisateur que la ligne d'épisode.
drop policy if exists "Users can update their own episodes" on public.library_episodes;
create policy "Users can update their own episodes"
on public.library_episodes
for update to authenticated
using (
  auth.uid() = user_id
  and exists (
    select 1 from public.library_items i
    where i.id = library_item_id and i.user_id = auth.uid()
  )
)
with check (
  auth.uid() = user_id
  and exists (
    select 1 from public.library_items i
    where i.id = library_item_id and i.user_id = auth.uid()
  )
);
