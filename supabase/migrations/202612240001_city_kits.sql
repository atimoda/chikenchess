-- The stages' official kits saved from Creative ("Save DB"), one row per city. Until now the button only wrote a file of
-- the repository (data/music/kits/<city>.json) through the local Admin; those files stay as the kit of every city never
-- saved here. Anyone, guests included, reads; only the admin account saves. The last 20 versions of each city are kept.
create table online_private.city_kits (
  city_id text primary key references online_private.kit_catalog(id) on delete cascade,
  kit jsonb not null check (jsonb_typeof(kit)='object' and octet_length(kit::text) <= 3000000),
  -- what the match Functions need, apart so that they never read the whole kit
  root text not null,
  scale text not null,
  section_ids text[] not null check (cardinality(section_ids) > 0),
  revision integer not null default 1,
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);
create table online_private.city_kits_history (
  id bigint generated always as identity primary key,
  city_id text not null,
  kit jsonb not null,
  revision integer not null,
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);
create index city_kits_history_city on online_private.city_kits_history(city_id, id desc);
alter table online_private.city_kits enable row level security;
alter table online_private.city_kits_history enable row level security;
revoke all on online_private.city_kits, online_private.city_kits_history from public, anon, authenticated;
grant all on online_private.city_kits, online_private.city_kits_history to service_role;

-- p_known: {city: revision the browser holds, 0 for none}. Only those cities are answered, and a kit still at that
-- revision comes back without its value (a kit is hundreds of kB). Cities never saved are left out.
create function public.city_kits(p_known jsonb) returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if p_known is null or jsonb_typeof(p_known)<>'object' then raise exception 'INVALID_REQUEST' using errcode='22023'; end if;
  if (select count(*) from jsonb_object_keys(p_known)) > 200 then raise exception 'INVALID_REQUEST' using errcode='22023'; end if;
  return coalesce((select jsonb_object_agg(k.city_id,
      jsonb_build_object('revision',k.revision)
      || case when p_known->>k.city_id = k.revision::text then '{}'::jsonb else jsonb_build_object('kit',k.kit) end)
    from online_private.city_kits k where p_known ? k.city_id), '{}'::jsonb);
end $$;

-- p_revision is the revision the editor started from (0 when the city was never saved): a save over a newer one fails
-- with KIT_CONFLICT instead of discarding the other change.
create function public.city_kit_save(p_city_id text, p_kit jsonb, p_revision integer) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid:=online_private.require_admin(); current_revision integer; sections text[]; saved online_private.city_kits;
begin
  if p_city_id is null or not exists(select 1 from online_private.kit_catalog where id=p_city_id) then raise exception 'INVALID_CITY' using errcode='22023'; end if;
  if p_kit is null or jsonb_typeof(p_kit)<>'object' or p_kit->>'cityId' is distinct from p_city_id
    or p_kit->>'root' is null or p_kit->>'scale' is null or jsonb_typeof(p_kit->'arrangement'->'sections') is distinct from 'array' then
    raise exception 'INVALID_KIT' using errcode='22023';
  end if;
  if octet_length(p_kit::text) > 3000000 then raise exception 'KIT_TOO_LARGE' using errcode='22023'; end if;
  select array_agg(s.value->>'id' order by s.ordinality) into sections
    from jsonb_array_elements(p_kit->'arrangement'->'sections') with ordinality s;
  if sections is null or array_position(sections,null) is not null then raise exception 'INVALID_KIT' using errcode='22023'; end if;
  perform pg_advisory_xact_lock(hashtext('city_kit:' || p_city_id));
  select revision into current_revision from online_private.city_kits where city_id=p_city_id for update;
  if coalesce(current_revision,0) <> coalesce(p_revision,-1) then raise exception 'KIT_CONFLICT' using errcode='PT409'; end if;
  insert into online_private.city_kits(city_id,kit,root,scale,section_ids,revision,updated_by,updated_at)
  values(p_city_id,p_kit,p_kit->>'root',p_kit->>'scale',sections,1,u,clock_timestamp())
  on conflict(city_id) do update set kit=excluded.kit, root=excluded.root, scale=excluded.scale, section_ids=excluded.section_ids,
    revision=online_private.city_kits.revision+1, updated_by=excluded.updated_by, updated_at=excluded.updated_at
  returning * into saved;
  insert into online_private.city_kits_history(city_id,kit,revision,updated_by,updated_at) values(saved.city_id,saved.kit,saved.revision,u,saved.updated_at);
  delete from online_private.city_kits_history h where h.city_id=p_city_id
    and h.id not in (select id from online_private.city_kits_history where city_id=p_city_id order by id desc limit 20);
  return jsonb_build_object('revision',saved.revision,'updated_at',saved.updated_at);
end $$;

-- The starting key, scale and sections of a city's saved kit, for match-command and piece-params (null: never saved).
create function public.city_kit_context(p_city_id text) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('root',k.root,'scale',k.scale,'sections',to_jsonb(k.section_ids)) from online_private.city_kits k where k.city_id=p_city_id
$$;

revoke all on function public.city_kits(jsonb), public.city_kit_save(text,jsonb,integer), public.city_kit_context(text) from public, anon, authenticated;
grant execute on function public.city_kits(jsonb) to anon, authenticated, service_role;
grant execute on function public.city_kit_save(text,jsonb,integer) to authenticated, service_role;
grant execute on function public.city_kit_context(text) to service_role;
