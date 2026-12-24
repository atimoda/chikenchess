-- Creative's global States & Events rules get "Salvar no game" (24/12): a new part, 'reactions', of the game's defaults
-- (202611250002_game_defaults.sql): { knownTriggers, minimumPieces, thresholds, rules }. Until now they were a repository
-- file (data/music/reactions.json) written by the local Admin; that file stays as the rules while the part was never saved.
alter table online_private.game_defaults drop constraint if exists game_defaults_part_check;
alter table online_private.game_defaults add constraint game_defaults_part_check
  check (part in ('settings','layers','camera','volume','mineGrid','items','scales','controls','souls','aliens','classDex','bots','reactions'));

create or replace function public.game_defaults_save(p_part text, p_value jsonb, p_revision integer) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid:=online_private.require_admin(); current_revision integer; saved online_private.game_defaults;
begin
  if p_part is null or p_part not in ('settings','layers','camera','volume','mineGrid','items','scales','controls','souls','aliens','classDex','bots','reactions') then
    raise exception 'INVALID_PART' using errcode='22023';
  end if;
  if p_value is null or jsonb_typeof(p_value) not in ('object','array') then raise exception 'INVALID_CONFIG' using errcode='22023'; end if;
  if octet_length(p_value::text) > 400000 then raise exception 'CONFIG_TOO_LARGE' using errcode='22023'; end if;
  perform pg_advisory_xact_lock(hashtext('game_defaults:' || p_part));
  select revision into current_revision from online_private.game_defaults where part=p_part for update;
  if coalesce(current_revision,0) <> coalesce(p_revision,-1) then
    raise exception 'CONFIG_CONFLICT' using errcode='PT409';
  end if;
  insert into online_private.game_defaults(part,value,revision,updated_by,updated_at)
  values(p_part,p_value,1,u,clock_timestamp())
  on conflict(part) do update set value=excluded.value, revision=online_private.game_defaults.revision+1, updated_by=excluded.updated_by, updated_at=excluded.updated_at
  returning * into saved;
  insert into online_private.game_defaults_history(part,value,revision,updated_by,updated_at) values(saved.part,saved.value,saved.revision,u,saved.updated_at);
  delete from online_private.game_defaults_history h where h.part=p_part
    and h.id not in (select id from online_private.game_defaults_history where part=p_part order by id desc limit 50);
  return jsonb_build_object('revision',saved.revision,'updated_at',saved.updated_at,'value',saved.value);
end $$;
