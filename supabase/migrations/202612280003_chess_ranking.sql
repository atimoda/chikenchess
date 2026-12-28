-- The week's ranking of the matches between two players at the Pátio's chess tables, on the globe's chalkboard
-- (docs/mechanics/patio/chess-ranking.md). The matches run in the browsers, so each player's browser says how the match
-- ended for its account and the points count only when the two say the same: win 10, draw 5, loss 3. The same two
-- accounts score at most 10 matches a day. Guests do not score. Weeks and days are São Paulo's; a week starts on Monday.
create table online_private.chess_reports (
  match_id uuid not null,
  user_id uuid not null references public.online_profiles(id) on delete cascade,
  rival_id uuid not null,
  outcome text not null check (outcome in ('win','draw','loss')),
  created_at timestamptz not null default now(),
  primary key (match_id, user_id)
);
create index chess_reports_user on online_private.chess_reports(user_id, created_at);
create table online_private.chess_points (
  match_id uuid not null,
  user_id uuid not null references public.online_profiles(id) on delete cascade,
  rival_id uuid not null,
  points integer not null check (points > 0),
  played_at timestamptz not null default now(),
  primary key (match_id, user_id)
);
create index chess_points_week on online_private.chess_points(played_at);
create index chess_points_pair on online_private.chess_points(user_id, rival_id, played_at);
alter table online_private.chess_reports enable row level security;
alter table online_private.chess_points enable row level security;
revoke all on online_private.chess_reports, online_private.chess_points from public, anon, authenticated;
grant all on online_private.chess_reports, online_private.chess_points to service_role;

-- how a match ended for whoever calls; true once the match gave its points (now or before)
create function public.online_chess_result(p_match uuid, p_rival uuid, p_outcome text) returns boolean language plpgsql security definer set search_path = '' as $$
declare u uuid := online_private.require_user(); theirs online_private.chess_reports; mine online_private.chess_reports; today timestamptz;
begin
  if online_private.is_guest() then raise exception 'ACCOUNT_REQUIRED' using errcode = '42501'; end if;
  if p_match is null or p_rival is null or p_rival = u or p_outcome is null or p_outcome not in ('win','draw','loss') then
    raise exception 'INVALID_RESULT' using errcode = '22023';
  end if;
  -- the two reports of a pair, and its matches of the day, one at a time
  perform pg_advisory_xact_lock(hashtextextended('chess_pair:' || least(u, p_rival)::text || greatest(u, p_rival)::text, 0));
  -- what never got its other half
  delete from online_private.chess_reports where user_id = u and created_at < now() - interval '1 day';
  insert into online_private.chess_reports(match_id, user_id, rival_id, outcome) values (p_match, u, p_rival, p_outcome) on conflict do nothing;
  if exists (select 1 from online_private.chess_points where match_id = p_match) then return true; end if;
  -- (the first word of each side is the one that counts)
  select * into mine from online_private.chess_reports where match_id = p_match and user_id = u;
  select * into theirs from online_private.chess_reports where match_id = p_match and user_id = mine.rival_id and rival_id = u;
  if theirs.match_id is null or (mine.outcome, theirs.outcome) not in (('win','loss'), ('loss','win'), ('draw','draw')) then return false; end if;
  today := date_trunc('day', now() at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo';
  if (select count(*) from online_private.chess_points where user_id = u and rival_id = mine.rival_id and played_at >= today) >= 10 then return false; end if;
  insert into online_private.chess_points(match_id, user_id, rival_id, points)
    select r.match_id, r.user_id, r.rival_id, case r.outcome when 'win' then 10 when 'draw' then 5 else 3 end
    from online_private.chess_reports r where r.match_id = p_match and r.user_id in (u, mine.rival_id);
  return true;
end $$;

-- the five best of this week; me: the account that asks. Anyone may read it, without an account too: the names are the
-- ones the Pátio lists already show
create function public.online_chess_ranking() returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('name', x.display_name, 'points', x.points, 'me', coalesce(x.user_id = auth.uid(), false)) order by x.points desc, x.last_at, x.user_id), '[]'::jsonb)
  from (
    select c.user_id, p.display_name, sum(c.points)::integer as points, max(c.played_at) as last_at
    from online_private.chess_points c join public.online_profiles p on p.id = c.user_id
    where c.played_at >= date_trunc('week', now() at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo'
    group by c.user_id, p.display_name order by 3 desc, 4, 1 limit 5
  ) x
$$;

revoke all on function public.online_chess_result(uuid, uuid, text), public.online_chess_ranking() from public, anon, authenticated;
grant execute on function public.online_chess_result(uuid, uuid, text) to authenticated, service_role;
grant execute on function public.online_chess_ranking() to anon, authenticated, service_role;
notify pgrst, 'reload schema';
