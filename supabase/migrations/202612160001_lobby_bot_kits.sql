-- Keep a bot's choice separate from the concrete kit saved at match start.
alter table public.online_rooms add column bot_kit text not null default 'same'
  check (bot_kit ~ '^[a-z0-9-]{1,80}$');

create or replace function online_private.room_json(p_room uuid,p_viewer uuid default auth.uid()) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id',r.id,'code',r.code,'is_public',r.is_public,'status',r.status,'host_id',r.host_id,'match_id',r.match_id,
    'bot',case when r.bot_color is not null then jsonb_build_object(
      'color',r.bot_color,'kit_choice',r.bot_kit,'city_id',coalesce(
        (select bot_city_id from public.online_matches where id=r.match_id),
        case when r.bot_kit='same' then
          (select city_id from public.online_room_members where room_id=r.id and color is not null limit 1)
        else r.bot_kit end,
        'random')
    ) end,
    'members',coalesce((select jsonb_agg(jsonb_build_object(
      'user_id',m.user_id,'color',m.color,'city_id',m.city_id,'ready',m.ready,'profile',online_private.profile_json(m.user_id,p_viewer)
    ) order by m.color desc nulls last,m.user_id) from public.online_room_members m where m.room_id=r.id),'[]'::jsonb)
  ) from public.online_rooms r where r.id=p_room
$$;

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
          if r.bot_color is not null then
            if r.bot_kit='same' then bot_city:=host_city;
            elsif r.bot_kit='random' then
              select id into bot_city from online_private.kit_catalog order by random() limit 1;
            else bot_city:=r.bot_kit; end if;
          end if;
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

create or replace function public.online_room_manage(p_code text,p_action text,p_member uuid default null,p_role text default null)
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
    update public.online_rooms set bot_color=next_color,bot_kit='same' where id=r.id;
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

create function public.online_room_bot_kit(p_code text,p_city_id text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  u uuid:=online_private.require_user();
  r public.online_rooms;
begin
  select * into r from public.online_rooms where code=upper(btrim(p_code)) for update;
  if not found then raise exception 'ROOM_NOT_FOUND' using errcode='P0002'; end if;
  if r.host_id<>u or not online_private.is_room_member(r.id,u) then
    raise exception 'FORBIDDEN' using errcode='42501';
  end if;
  if r.status<>'open' then raise exception 'ROOM_CLOSED' using errcode='23514'; end if;
  if r.bot_color is null then raise exception 'ROOM_MEMBER_NOT_FOUND' using errcode='P0002'; end if;
  if p_city_id is null or (p_city_id not in ('same','random') and not exists(
    select 1 from online_private.kit_catalog where id=p_city_id
  )) then raise exception 'INVALID_KIT' using errcode='22023'; end if;
  if p_city_id is distinct from r.bot_kit then
    update public.online_rooms set bot_kit=p_city_id,updated_at=clock_timestamp() where id=r.id;
  end if;
  return online_private.room_json(r.id,u);
end $$;
revoke all on function public.online_room_bot_kit(text,text) from public,anon,authenticated;
grant execute on function public.online_room_bot_kit(text,text) to authenticated;

notify pgrst, 'reload schema';
