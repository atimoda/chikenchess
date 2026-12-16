-- Human lobby membership and the two playing seats have separate lifetimes.
-- NULL color is an observer. The existing unique(room_id, color) still protects both seats.
alter table public.online_room_members alter column color drop not null;
alter table public.online_room_members add constraint online_room_observer_not_ready check (color is not null or not ready);
alter table public.online_rooms add column bot_color text check (bot_color in ('w','b'));
alter table public.online_matches
  add column bot_color text check (bot_color in ('w','b')),
  add column bot_city_id text references online_private.kit_catalog(id),
  add constraint online_match_bot_kit check ((bot_color is null) = (bot_city_id is null));

create table online_private.match_observers (
  match_id uuid not null references public.online_matches(id),
  user_id uuid not null references public.online_profiles(id),
  primary key (match_id,user_id)
);
alter table online_private.match_observers enable row level security;
revoke all on online_private.match_observers from public,anon,authenticated;

-- The removed account can receive this event after losing the room's RLS access.
create table public.online_room_removals (
  user_id uuid primary key references public.online_profiles(id),
  room_id uuid not null references public.online_rooms(id),
  updated_at timestamptz not null default clock_timestamp()
);
alter table public.online_room_removals enable row level security;
create policy room_removals_read on public.online_room_removals for select to authenticated using (user_id=auth.uid());
revoke all on public.online_room_removals from public,anon,authenticated;
grant select on public.online_room_removals to authenticated;
alter publication supabase_realtime add table public.online_room_removals;

create function online_private.can_watch_match(p_match uuid,p_user uuid default auth.uid()) returns boolean
language sql stable security definer set search_path = '' as $$
  select online_private.is_match_member(p_match,p_user)
    or exists(select 1 from online_private.match_observers where match_id=p_match and user_id=p_user)
$$;
revoke all on function online_private.can_watch_match(uuid,uuid) from public,anon;
grant execute on function online_private.can_watch_match(uuid,uuid) to authenticated,service_role;

alter policy matches_read on public.online_matches using (online_private.can_watch_match(id));
alter policy match_members_read on public.online_match_members using (online_private.can_watch_match(match_id));
alter policy updates_read on public.online_match_updates using (online_private.can_watch_match(match_id));
alter policy params_read on public.online_piece_params using (online_private.can_watch_match(match_id));

create function online_private.can_watch_match_topic(p_topic text) returns boolean
language sql stable security definer set search_path = '' as $$
  select online_private.can_join_match_topic(p_topic)
    or exists(select 1 from online_private.match_observers where user_id=auth.uid() and 'match:'||match_id::text=p_topic)
$$;
revoke all on function online_private.can_watch_match_topic(text) from public,anon;
grant execute on function online_private.can_watch_match_topic(text) to authenticated;
alter policy chicken_match_presence_read on realtime.messages
  using (extension='presence' and online_private.can_watch_match_topic((select realtime.topic())));
alter policy chicken_match_broadcast_read on realtime.messages
  using (extension='broadcast' and online_private.can_watch_match_topic((select realtime.topic())));

create or replace function online_private.room_json(p_room uuid,p_viewer uuid default auth.uid()) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id',r.id,'code',r.code,'is_public',r.is_public,'status',r.status,'host_id',r.host_id,'match_id',r.match_id,
    'bot',case when r.bot_color is not null then jsonb_build_object(
      'color',r.bot_color,'city_id',coalesce(
        (select bot_city_id from public.online_matches where id=r.match_id),
        (select city_id from public.online_room_members where room_id=r.id and color is not null limit 1),
        'random')
    ) end,
    'members',coalesce((select jsonb_agg(jsonb_build_object(
      'user_id',m.user_id,'color',m.color,'city_id',m.city_id,'ready',m.ready,'profile',online_private.profile_json(m.user_id,p_viewer)
    ) order by m.color desc nulls last,m.user_id) from public.online_room_members m where m.room_id=r.id),'[]'::jsonb)
  ) from public.online_rooms r where r.id=p_room
$$;

create or replace function online_private.refresh_directory(p_room uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.online_rooms; playing_seats integer;
begin
  select * into r from public.online_rooms where id=p_room;
  if r.is_public and r.status='open' then
    select count(color)+(r.bot_color is not null)::integer into playing_seats from public.online_room_members where room_id=p_room;
    insert into public.online_public_rooms(room_id,code,creator_name,players)
      select r.id,r.code,p.display_name,playing_seats from public.online_profiles p where p.id=r.host_id
      on conflict(room_id) do update set creator_name=excluded.creator_name,players=excluded.players;
  else
    delete from public.online_public_rooms where room_id=p_room;
  end if;
end $$;

alter table public.online_public_rooms drop constraint online_public_rooms_players_check;
alter table public.online_public_rooms add constraint online_public_rooms_players_check check (players between 0 and 2);


create or replace function online_private.detach_room_member(p_room uuid,p_user uuid,p_close_lobby boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.online_rooms; occupants integer; active boolean; prior_color text;
begin
  select * into r from public.online_rooms where id=p_room for update;
  active:=r.status='playing' and exists(select 1 from public.online_matches where id=r.match_id and settled_at is null and state->'result'='null'::jsonb);
  delete from public.online_room_members where room_id=p_room and user_id=p_user returning color into prior_color;
  if active then
    -- The other player's readiness, host and match access remain intact.
    update public.online_rooms set updated_at=clock_timestamp() where id=p_room;
  else
    if prior_color is not null or p_close_lobby then
      update public.online_room_members set ready=false where room_id=p_room;
    end if;
    select count(*) into occupants from public.online_room_members where room_id=p_room;
    update public.online_rooms set
      status=case when p_close_lobby or r.status<>'open' or occupants=0 then 'closed' else 'open' end,
      host_id=case when p_close_lobby or r.host_id<>p_user then r.host_id else coalesce(
        (select user_id from public.online_room_members where room_id=p_room order by color nulls last,user_id limit 1),r.host_id) end,
      bot_color=case when p_close_lobby or occupants=0 then null else r.bot_color end,
      updated_at=clock_timestamp() where id=p_room;
  end if;
  perform online_private.refresh_directory(p_room);
end $$;

create or replace function public.online_room(p_action text,p_code text default null,p_public boolean default true,p_city_id text default 'random') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  u uuid:=online_private.require_user();
  r public.online_rooms;
  previous_room public.online_rooms;
  assigned_color text;
  new_match uuid;
  host_city text;
  context_user uuid;
  bot_city text;
  member public.online_room_members;
  member_city text;
  was_ready boolean;
begin
  if not exists(select 1 from public.online_profiles where id=u) then perform public.online_profile(); end if;
  if p_city_id is null or (p_city_id<>'random' and not exists(select 1 from online_private.kit_catalog where id=p_city_id)) then raise exception 'INVALID_KIT' using errcode='22023'; end if;
  perform 1 from public.online_profiles where id=u for no key update;
  if p_action in ('create','join') then
    perform locked.id from public.online_rooms locked
      where (p_action='join' and locked.code=upper(btrim(p_code)))
        or locked.id in (select room_id from public.online_room_members where user_id=u)
      order by locked.id for update;
  end if;
  if p_action='create' then
    select old.* into previous_room from public.online_rooms old
      join public.online_room_members membership on membership.room_id=old.id where membership.user_id=u;
    if found then
      perform online_private.detach_room_member(previous_room.id,u,true);
    end if;
    insert into public.online_rooms(host_id,is_public) values(u,p_public) returning * into r;
    assigned_color:=case when random()<0.5 then 'w' else 'b' end;
    insert into public.online_room_members(room_id,user_id,color,city_id) values(r.id,u,assigned_color,p_city_id);
  else
    if p_action='get' and p_code is null then
      select x.* into r from public.online_rooms x join public.online_room_members mm on mm.room_id=x.id where mm.user_id=u for update of x;
      if not found then return null; end if;
    else select * into r from public.online_rooms where code=upper(btrim(p_code)) for update; end if;
    if not found then raise exception 'ROOM_NOT_FOUND' using errcode='P0002'; end if;
    if p_action='get' then return online_private.room_json(r.id,u); end if;
    if p_action='join' then
      if r.status<>'open' then raise exception 'ROOM_CLOSED' using errcode='23514'; end if;
      if not online_private.is_room_member(r.id,u) then
        select old.* into previous_room from public.online_rooms old
          join public.online_room_members membership on membership.room_id=old.id where membership.user_id=u;
        if found then
          perform online_private.detach_room_member(previous_room.id,u,false);
        end if;
        if r.bot_color is not null and (select count(*)=1 and bool_and(user_id=r.host_id) from public.online_room_members where room_id=r.id) then
          assigned_color:=r.bot_color;
          update public.online_rooms set bot_color=null where id=r.id;
        else
          select color into assigned_color from (values('w'),('b')) seats(color)
            where color is distinct from r.bot_color and not exists(
              select 1 from public.online_room_members m where m.room_id=r.id and m.color=seats.color
            ) order by color desc limit 1;
        end if;
        insert into public.online_room_members(room_id,user_id,color,city_id) values(r.id,u,assigned_color,p_city_id);
        if assigned_color is not null then
          update public.online_room_members set ready=false where room_id=r.id;
        end if;
      end if;
    else
      if not online_private.is_room_member(r.id,u) then raise exception 'FORBIDDEN' using errcode='42501'; end if;
      if p_action='leave' then
        perform online_private.detach_room_member(r.id,u,false);
        return null;
      elsif p_action='visibility' then
        if r.host_id<>u then raise exception 'FORBIDDEN' using errcode='42501'; end if;
        if r.status<>'open' then raise exception 'ROOM_CLOSED' using errcode='23514'; end if;
        if p_public is null then raise exception 'INVALID_VISIBILITY' using errcode='22023'; end if;
        update public.online_rooms set is_public=p_public where id=r.id;
      elsif p_action='kit' then
        if r.status<>'open' then raise exception 'ROOM_CLOSED' using errcode='23514'; end if;
        update public.online_room_members set city_id=p_city_id where room_id=r.id and user_id=u;
      elsif p_action='ready' then
        if r.status='playing' then return online_private.room_json(r.id,u); end if;
        if r.status<>'open' then raise exception 'ROOM_CLOSED' using errcode='23514'; end if;
        select * into member from public.online_room_members where room_id=r.id and user_id=u;
        if member.color is null then raise exception 'FORBIDDEN' using errcode='42501'; end if;
        was_ready:=member.ready;
        update public.online_room_members set ready=not was_ready where room_id=r.id and user_id=u;
        if not was_ready and (
          select count(*)+(r.bot_color is not null)::integer=2 and bool_and(ready)
          from public.online_room_members where room_id=r.id and color is not null
        ) then
          select city_id,user_id into host_city,context_user from public.online_room_members where room_id=r.id and color is not null
            order by (user_id=r.host_id) desc,color desc limit 1;
          if host_city='random' then
            select id into host_city from online_private.kit_catalog order by random() limit 1;
          end if;
          if r.bot_color is not null then bot_city:=host_city; end if;
          insert into public.online_matches(room_id,context_city_id,state,bot_color,bot_city_id)
            values(r.id,host_city,online_private.initial_state(),r.bot_color,bot_city) returning id into new_match;
          for member in select * from public.online_room_members where room_id=r.id and color is not null loop
            if member.user_id=context_user then member_city:=host_city;
            elsif member.city_id='random' then
              select id into member_city from online_private.kit_catalog order by random() limit 1;
            else member_city:=member.city_id; end if;
            insert into public.online_match_members(match_id,user_id,color,city_id) values(new_match,member.user_id,member.color,member_city);
          end loop;
          insert into online_private.match_observers(match_id,user_id)
            select new_match,user_id from public.online_room_members where room_id=r.id and color is null;
          update public.online_rooms set status='playing',match_id=new_match where id=r.id;
        end if;
      else raise exception 'INVALID_ACTION' using errcode='22023'; end if;
    end if;
  end if;
  update public.online_rooms set updated_at=clock_timestamp() where id=r.id;
  perform online_private.refresh_directory(r.id);
  return online_private.room_json(r.id,u);
end $$;

create function public.online_room_manage(p_code text,p_action text,p_member uuid default null,p_role text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  u uuid:=online_private.require_user();
  r public.online_rooms;
  old_color text;
  next_color text;
  displaced uuid;
begin
  select * into r from public.online_rooms where code=upper(btrim(p_code)) for update;
  if not found then raise exception 'ROOM_NOT_FOUND' using errcode='P0002'; end if;
  if r.host_id<>u or not online_private.is_room_member(r.id,u) then
    raise exception 'FORBIDDEN' using errcode='42501';
  end if;
  if r.status<>'open' then raise exception 'ROOM_CLOSED' using errcode='23514'; end if;
  if p_action='insert-bot' then
    if r.bot_color is not null then return online_private.room_json(r.id,u); end if;
    select color into next_color from (values('w'),('b')) seats(color)
      where not exists(select 1 from public.online_room_members m where m.room_id=r.id and m.color=seats.color)
      order by color limit 1;
    if next_color is null then raise exception 'ROOM_NO_FREE_SEAT' using errcode='23514'; end if;
    update public.online_rooms set bot_color=next_color where id=r.id;
  elsif p_action='remove-bot' then
    if r.bot_color is null then return online_private.room_json(r.id,u); end if;
    update public.online_rooms set bot_color=null where id=r.id;
  elsif p_action='bot-role' then
    if r.bot_color is null or p_role is null or p_role not in ('w','b') then
      raise exception 'INVALID_ROLE' using errcode='22023';
    end if;
    if p_role=r.bot_color then return online_private.room_json(r.id,u); end if;
    update public.online_room_members set color=r.bot_color,ready=false where room_id=r.id and color=p_role;
    update public.online_rooms set bot_color=p_role where id=r.id;
  elsif p_action='remove' then
    if p_member=u then raise exception 'FORBIDDEN' using errcode='42501'; end if;
    if not online_private.is_room_member(r.id,p_member) then return online_private.room_json(r.id,u); end if;
    perform online_private.detach_room_member(r.id,p_member,false);
    insert into public.online_room_removals(user_id,room_id) values(p_member,r.id)
      on conflict(user_id) do update set room_id=excluded.room_id,updated_at=clock_timestamp();
    return online_private.room_json(r.id,u);
  elsif p_action='role' then
    if p_role is null or p_role not in ('w','b','observer') then
      raise exception 'INVALID_ROLE' using errcode='22023';
    end if;
    select color into old_color from public.online_room_members where room_id=r.id and user_id=p_member;
    if not found then raise exception 'ROOM_MEMBER_NOT_FOUND' using errcode='P0002'; end if;
    next_color:=nullif(p_role,'observer');
    if old_color is not distinct from next_color then return online_private.room_json(r.id,u); end if;
    update public.online_room_members set color=null,ready=false where room_id=r.id and user_id=p_member;
    if next_color is not null then
      if next_color=r.bot_color then
        -- Swap if the person already held a seat. Promoting an observer removes the bot.
        update public.online_rooms set bot_color=old_color where id=r.id;
      else
        select user_id into displaced from public.online_room_members where room_id=r.id and color=next_color;
        update public.online_room_members set color=old_color,ready=false where room_id=r.id and user_id=displaced;
      end if;
      update public.online_room_members set color=next_color where room_id=r.id and user_id=p_member;
    end if;
  else raise exception 'INVALID_ACTION' using errcode='22023';
  end if;

  update public.online_room_members set ready=false where room_id=r.id and ready;
  update public.online_rooms set updated_at=clock_timestamp() where id=r.id;
  perform online_private.refresh_directory(r.id);
  return online_private.room_json(r.id,u);
end $$;
revoke all on function public.online_room_manage(text,text,uuid,text) from public,anon,authenticated;
grant execute on function public.online_room_manage(text,text,uuid,text) to authenticated;


create or replace function online_private.match_json(p_match uuid,p_viewer uuid default auth.uid()) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id',x.id,'room_id',x.room_id,'context_city_id',x.context_city_id,'version',x.version,'state',x.state,'rematch_id',
      case when online_private.can_watch_match(x.rematch_id,p_viewer) then x.rematch_id end,
    'bot_color',x.bot_color,
    'observing',exists(select 1 from online_private.match_observers where match_id=x.id and user_id=p_viewer),
    'members',coalesce((select jsonb_agg(jsonb_build_object(
      'user_id',m.user_id,'color',m.color,'city_id',m.city_id,'ready',true,'profile',online_private.profile_json(m.user_id,p_viewer)
    ) order by m.color desc) from public.online_match_members m where m.match_id=x.id),'[]'::jsonb)
      || case when x.bot_color is null then '[]'::jsonb else jsonb_build_array(jsonb_build_object(
        'user_id','bot','color',x.bot_color,'city_id',x.bot_city_id,'ready',true,
        'profile',jsonb_build_object('id','bot','code','BOT','display_name','Bot','baptismal_name','Bot','profile','{}'::jsonb)
      )) end
  ) from public.online_matches x where x.id=p_match
$$;


create or replace function public.get_online_match(p_match_id uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare u uuid:=online_private.require_user();
begin
  if not online_private.can_watch_match(p_match_id,u) then raise exception 'FORBIDDEN' using errcode='42501'; end if;
  return online_private.match_json(p_match_id,u);
end $$;

create or replace function public.online_piece_params(p_match_id uuid, p_known jsonb default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare u uuid:=online_private.require_user(); known jsonb:=case when jsonb_typeof(p_known)='object' then p_known else '{}'::jsonb end;
begin
  if not online_private.can_watch_match(p_match_id,u) then raise exception 'FORBIDDEN' using errcode='42501'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('piece_id',piece_id,'instrument',instrument,'effects',effects,'revision',revision) order by piece_id)
    from public.online_piece_params where match_id=p_match_id and (known->>piece_id) is distinct from revision::text),'[]'::jsonb);
end $$;

create or replace function public.online_commit_match(p_match_id uuid,p_actor uuid,p_command_id uuid,p_expected_version integer,p_state jsonb,p_command jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare m public.online_matches; previous public.online_match_commands; recipient record; winner_color text; pool bigint; amount bigint; bonus bigint; save jsonb; new_match uuid; response jsonb;
begin
  select * into m from public.online_matches where id=p_match_id for update;
  if not found then raise exception 'MATCH_NOT_FOUND' using errcode='P0002'; end if;
  if not online_private.is_match_member(p_match_id,p_actor) then raise exception 'FORBIDDEN' using errcode='42501'; end if;
  select * into previous from public.online_match_commands where match_id=p_match_id and command_id=p_command_id;
  if found then
    if previous.actor_id<>p_actor or previous.command<>p_command or previous.expected_version<>p_expected_version then raise exception 'COMMAND_ID_REUSED' using errcode='23505'; end if;
    return online_private.match_json(p_match_id,p_actor);
  end if;
  if m.version<>p_expected_version then raise exception 'VERSION_CONFLICT' using errcode='PT409'; end if;
  if p_command_id is null or p_expected_version is null or p_expected_version<0 or p_command is null or jsonb_typeof(p_command)<>'object' or p_state is null or p_state->>'schema' is distinct from '1' or jsonb_typeof(p_state)<>'object' or octet_length(p_state::text)>2000000 then raise exception 'INVALID_STATE' using errcode='22023'; end if;
  if m.settled_at is not null and p_command->>'kind' not in('offer-rematch','accept-rematch') then raise exception 'MATCH_FINISHED' using errcode='23514'; end if;
  if m.settled_at is not null and p_state->'result' is distinct from m.state->'result' then raise exception 'IMMUTABLE_RESULT' using errcode='23514'; end if;
  update public.online_matches set state=p_state,version=version+1,updated_at=clock_timestamp() where id=p_match_id;
  if p_state->'result' is not null and p_state->'result'<>'null'::jsonb and m.settled_at is null then
    winner_color:=p_state->'result'->>'winner';
    if (winner_color is not null and winner_color not in('w','b')) or coalesce(p_state->'eggs'->>'w','') !~ '^[0-9]{1,9}$' or coalesce(p_state->'eggs'->>'b','') !~ '^[0-9]{1,9}$' then raise exception 'INVALID_RESULT' using errcode='22023'; end if;
    pool:=(p_state->'eggs'->>'w')::bigint+(p_state->'eggs'->>'b')::bigint;
    -- A win receives both remaining balances. A draw preserves the entire pool:
    -- black receives the extra egg when the total is odd, white the lower half.
    -- Lock recipients in a stable identity order before changing either save.
    perform 1 from public.online_profiles where id in(select user_id from public.online_match_members where match_id=p_match_id and (winner_color is null or color=winner_color)) order by id for update;
    for recipient in select user_id,color from public.online_match_members where match_id=p_match_id and (winner_color is null or color=winner_color) order by user_id loop
      if coalesce(p_state->'collected'->>recipient.color,'') !~ '^[0-9]{1,9}$' then raise exception 'INVALID_RESULT' using errcode='22023'; end if;
      amount:=case when winner_color is not null then pool when recipient.color='b' then (pool+1)/2 else pool/2 end;
      bonus:=(p_state->'collected'->>recipient.color)::bigint;
      select profile into save from online_private.profile_saves where user_id=recipient.user_id for update;
      save:=save || jsonb_build_object('goldenEggs',(save->>'goldenEggs')::bigint+amount,'points',(save->>'points')::bigint+amount+bonus,'winsCount',(save->>'winsCount')::bigint+case when winner_color is null then 0 else 1 end,'rank',online_private.rank((save->>'points')::bigint+amount+bonus),'updatedAt',greatest(floor(extract(epoch from clock_timestamp())*1000)::bigint,(save->>'updatedAt')::bigint+1));
      -- Casual results credit eggs/points, and wins only for a winner; neither
      -- result grants a campaign city conquest.
      update online_private.profile_saves set profile=save where user_id=recipient.user_id;
      update public.online_profiles set golden_eggs=(save->>'goldenEggs')::bigint,points=(save->>'points')::bigint,wins_count=(save->>'winsCount')::bigint,updated_at=now() where id=recipient.user_id;
    end loop;
    update public.online_matches set settled_at=now() where id=p_match_id;
  end if;
  if p_command->>'kind'='accept-rematch' or (m.bot_color is not null and p_command->>'kind'='offer-rematch') then
    if m.settled_at is null or (m.bot_color is null and (
      m.state->>'rematchOffer' is null or m.state->>'rematchOffer'=(select color from public.online_match_members where match_id=p_match_id and user_id=p_actor)
    )) then raise exception 'NO_REMATCH_OFFER' using errcode='23514'; end if;
    if m.rematch_id is not null then raise exception 'REMATCH_EXISTS' using errcode='23514'; end if;
    -- Match identities are durable even after either player switches lobbies.
    -- Serialize against lobby admission using its same profile-before-room order.
    perform 1 from public.online_profiles where id in(select user_id from public.online_match_members where match_id=p_match_id) order by id for update;
    perform 1 from public.online_rooms where id=m.room_id and match_id=p_match_id for update;
    if not found then raise exception 'ROOM_CLOSED' using errcode='23514'; end if;
    insert into public.online_matches(room_id,context_city_id,state,bot_color,bot_city_id)
      values(m.room_id,m.context_city_id,online_private.initial_state(),
        case m.bot_color when 'w' then 'b' when 'b' then 'w' end,m.bot_city_id) returning id into new_match;
    insert into online_private.match_observers(match_id,user_id)
      select new_match,user_id from online_private.match_observers watching where match_id=p_match_id
        and exists(select 1 from public.online_room_members where room_id=m.room_id and user_id=watching.user_id and color is null);
    insert into public.online_match_members(match_id,user_id,color,city_id) select new_match,user_id,case color when 'w' then 'b' else 'w' end,city_id from public.online_match_members where match_id=p_match_id;
    update public.online_matches set rematch_id=new_match where id=p_match_id;
    -- Delete/reinsert within this transaction avoids the unique(room,color) swap collision.
    delete from public.online_room_members where room_id=m.room_id and color is not null;
    insert into public.online_room_members(room_id,user_id,color,city_id,ready) select m.room_id,user_id,color,city_id,true from public.online_match_members fresh where match_id=new_match and not exists(select 1 from public.online_room_members occupied where occupied.user_id=fresh.user_id) on conflict(user_id) do nothing;
    update public.online_rooms set status='playing',match_id=new_match,
      bot_color=case m.bot_color when 'w' then 'b' when 'b' then 'w' end,updated_at=clock_timestamp()
      where id=m.room_id;
  end if;
  response:=online_private.match_json(p_match_id,p_actor);
  insert into public.online_match_commands(match_id,command_id,actor_id,expected_version,command,response) values(p_match_id,p_command_id,p_actor,p_expected_version,p_command,jsonb_build_object('id',p_match_id,'version',p_expected_version+1,'rematch_id',new_match));
  return response;
end $$;

create or replace function public.online_running_games(p_known jsonb default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare u uuid:=online_private.require_user(); known jsonb:=case when jsonb_typeof(p_known)='object' then p_known else '{}'::jsonb end;
begin
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id',m.id,'context_city_id',m.context_city_id,'updated_at',m.updated_at,
      'color',own.color,'opponent',jsonb_build_object('id',coalesce(opponent.id::text,'bot'),'display_name',coalesce(opponent.display_name,'Bot')),
      'turn',case when (select count(*) from jsonb_array_elements(m.state->'actions') action where action->>'kind'='move')%2=0 then 'w' else 'b' end
    ) || case when known->>(m.id::text) is not distinct from (to_jsonb(m.updated_at)#>>'{}') then '{}'::jsonb
      else jsonb_build_object('actions',coalesce(m.state->'actions','[]'::jsonb)) end
    order by m.updated_at desc,m.id)
    from public.online_matches m
    join public.online_match_members own on own.match_id=m.id and own.user_id=u
    left join public.online_match_members other on other.match_id=m.id and other.user_id<>u
    left join public.online_profiles opponent on opponent.id=other.user_id
    where (opponent.id is not null or m.bot_color is not null) and m.settled_at is null and m.state->'result'='null'::jsonb
  ),'[]'::jsonb);
end $$;

-- Full open lobbies are now visible because they can still admit observers.
do $$ declare room_id uuid;
begin
  for room_id in select id from public.online_rooms where status='open' loop
    perform online_private.refresh_directory(room_id);
  end loop;
end $$;
notify pgrst, 'reload schema';
