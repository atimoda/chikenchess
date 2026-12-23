-- Every city of the map in the online kit catalog: these were added to the game after 13/10 and the server refused
-- them (INVALID_KIT), so an invite from their matches opened a Random lobby.
insert into online_private.kit_catalog(id) values
  ('goa'),
  ('bristol'),
  ('croydon'),
  ('durban'),
  ('rio-1984'),
  ('santo-amaro-1960'),
  ('campo-grande-1975'),
  ('venice-1725'),
  ('copenhagen-1869'),
  ('paris-1913'),
  ('marseille-1997'),
  ('jerez-1970'),
  ('havana-1950'),
  ('barranquilla-1960'),
  ('guca-1975'),
  ('cairo-1960'),
  ('amritsar-1980'),
  ('ubud-1935'),
  ('lima-1975'),
  ('yirrkala-1960'),
  ('papeete-1960'),
  ('honolulu-1935'),
  ('rotorua-1920'),
  ('port-moresby-1970')
on conflict (id) do nothing;

-- Canterbury 1972 left the map: Random can no longer draw it. Kept only while an old match's bot still points to it.
update public.online_rooms set bot_kit='same' where bot_kit='canterbury-1972' and status='open';
delete from online_private.kit_catalog k
where k.id='canterbury-1972' and not exists(select 1 from public.online_matches m where m.bot_city_id=k.id);

-- Open lobbies: public ones close after 30 idle minutes; private ones (the one an invite leads to) after 7 idle days.
create or replace function online_private.expire_idle_rooms() returns void
language plpgsql security definer set search_path = '' as $$
declare expired uuid;
begin
  for expired in
    select id
    from public.online_rooms
    where status='open'
      and updated_at < clock_timestamp() - case when is_public then interval '30 minutes' else interval '7 days' end
    order by updated_at
    for update skip locked
  loop
    delete from public.online_room_members where room_id=expired;
    update public.online_rooms set status='closed',updated_at=clock_timestamp() where id=expired and status='open';
    perform online_private.refresh_directory(expired);
  end loop;
end $$;
revoke all on function online_private.expire_idle_rooms() from public, anon, authenticated;
