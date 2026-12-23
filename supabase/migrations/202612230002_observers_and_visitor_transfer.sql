-- An observer no longer closes other people's lobby: opening a lobby of their own, or leaving after the match ended,
-- frees only their place (202612150001_lobby_roles.sql had both closing it for everybody).
create or replace function online_private.detach_room_member(p_room uuid,p_user uuid,p_close_lobby boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.online_rooms; occupants integer; active boolean; prior_color text; close_lobby boolean; ended boolean;
begin
  select * into r from public.online_rooms where id=p_room for update;
  active:=r.status='playing' and exists(select 1 from public.online_matches where id=r.match_id and settled_at is null and state->'result'='null'::jsonb);
  delete from public.online_room_members where room_id=p_room and user_id=p_user returning color into prior_color;
  -- Opening another lobby closes this one for everybody only when it was yours to close: the host or a player, never an observer.
  close_lobby:=p_close_lobby and (prior_color is not null or r.host_id=p_user);
  -- Once a match is over, a player leaving closes its lobby; an observer leaving does not.
  ended:=r.status<>'open' and prior_color is not null;
  if active then
    -- The other player's readiness, host and match access remain intact.
    update public.online_rooms set updated_at=clock_timestamp() where id=p_room;
  else
    if prior_color is not null or close_lobby then
      update public.online_room_members set ready=false where room_id=p_room;
    end if;
    select count(*) into occupants from public.online_room_members where room_id=p_room;
    update public.online_rooms set
      status=case when close_lobby or ended or occupants=0 then 'closed' else r.status end,
      host_id=case when close_lobby or r.host_id<>p_user then r.host_id else coalesce(
        (select user_id from public.online_room_members where room_id=p_room order by color nulls last,user_id limit 1),r.host_id) end,
      bot_color=case when close_lobby or occupants=0 then null else r.bot_color end,
      updated_at=clock_timestamp() where id=p_room;
  end if;
  perform online_private.refresh_directory(p_room);
end $$;

-- A visitor's open match against the bot no longer keeps their progress out of the account they sign in to: the match
-- and its lobby follow them. Open matches against people and lobbies still waiting for a match block it as before.
create or replace function public.online_transfer_profile(p_source uuid,p_target uuid,p_choice text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare source_save online_private.profile_saves; target_save online_private.profile_saves; retained jsonb; f public.online_friendships; other_user uuid; low_id uuid; high_id uuid; new_sender uuid; seat record;
begin
  if p_source=p_target or p_choice not in('source','target') then raise exception 'INVALID_REQUEST' using errcode='22023'; end if;
  -- Lock identities in stable UUID order; only the Edge holding both verified sessions may call.
  perform 1 from public.online_profiles where id in(p_source,p_target) order by id for update;
  select * into source_save from online_private.profile_saves where user_id=p_source for update;
  select * into target_save from online_private.profile_saves where user_id=p_target for update;
  if source_save.user_id is null or target_save.user_id is null then raise exception 'NOT_FOUND' using errcode='P0002'; end if;
  if source_save.transferred_to=p_target then return online_private.profile_json(p_target,p_target); end if;
  if source_save.transferred_to is not null or target_save.transferred_to is not null then raise exception 'TRANSFERRED' using errcode='23514'; end if;
  if exists(select 1 from public.online_match_members mm join public.online_matches m on m.id=mm.match_id where mm.user_id in(p_source,p_target) and m.settled_at is null and m.bot_color is null) then raise exception 'ACTIVE_MATCH' using errcode='23514'; end if;
  if exists(select 1 from public.online_match_members a join public.online_match_members b using(match_id) where a.user_id=p_source and b.user_id=p_target) then raise exception 'HISTORY_CONFLICT' using errcode='23514'; end if;
  if exists(select 1 from public.online_room_members mm join public.online_rooms r on r.id=mm.room_id where mm.user_id in(p_source,p_target) and r.status='open') then raise exception 'ACTIVE_ROOM' using errcode='23514'; end if;
  insert into online_private.profile_transfers(source_id,target_id,choice,source_backup,target_backup) values(p_source,p_target,p_choice,source_save.profile,target_save.profile);
  retained:=case p_choice when 'source' then source_save.profile else target_save.profile end;
  update online_private.profile_saves set profile=retained where user_id=p_target;
  update online_private.profile_saves set transferred_to=p_target where user_id=p_source;
  update public.online_profiles set points=(retained->>'points')::bigint,golden_eggs=(retained->>'goldenEggs')::bigint,wins_count=(retained->>'winsCount')::bigint,updated_at=now() where id=p_target;
  for f in select * from public.online_friendships where p_source in(user_low,user_high) for update loop
    other_user:=case when f.user_low=p_source then f.user_high else f.user_low end;
    if other_user<>p_target and f.status<>'removed' then
      low_id:=least(other_user,p_target); high_id:=greatest(other_user,p_target); new_sender:=case when f.sender_id=p_source then p_target else f.sender_id end;
      -- Existing relation wins, including inverse pending. Transfer never autoaccepts.
      insert into public.online_friendships(user_low,user_high,sender_id,status) values(low_id,high_id,new_sender,f.status) on conflict(user_low,user_high) do nothing;
      insert into public.online_social_updates(user_id,revision) values(other_user,1) on conflict(user_id) do update set revision=public.online_social_updates.revision+1;
    end if;
    update public.online_friendships set status='removed',updated_at=now() where id=f.id;
  end loop;
  -- The lobby of a match already started follows the visitor, unless the account holds one of its own.
  for seat in select mm.room_id from public.online_room_members mm join public.online_rooms r on r.id=mm.room_id where mm.user_id=p_source for update of r loop
    if exists(select 1 from public.online_room_members where user_id=p_target) then
      perform online_private.detach_room_member(seat.room_id,p_source,false);
    else
      update public.online_room_members set user_id=p_target where room_id=seat.room_id and user_id=p_source;
      update public.online_rooms set host_id=p_target where id=seat.room_id and host_id=p_source;
    end if;
  end loop;
  insert into online_private.match_observers(match_id,user_id) select match_id,p_target from online_private.match_observers where user_id=p_source on conflict do nothing;
  delete from online_private.match_observers where user_id=p_source;
  update public.online_match_members set user_id=p_target where user_id=p_source;
  update public.online_piece_params set owner_id=p_target where owner_id=p_source;
  insert into public.online_social_updates(user_id,revision) values(p_target,1),(p_source,1) on conflict(user_id) do update set revision=public.online_social_updates.revision+1;
  return online_private.profile_json(p_target,p_target);
end $$;

notify pgrst, 'reload schema';
