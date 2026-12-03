-- Friend presence (03/12): which of my accepted friends have the game open now.
-- A browser with the page visible calls online_presence() once a minute: the call stamps the caller as seen now and
-- returns the ids of the caller's accepted friends seen in the last 150 seconds (two missed calls). Nobody but an
-- accepted friend learns whether an account is online, and the stamps stay out of the Realtime publication.
create table online_private.presence (
  user_id uuid primary key references auth.users(id) on delete cascade,
  seen_at timestamptz not null default now()
);
alter table online_private.presence enable row level security;
revoke all on online_private.presence from public, anon, authenticated;
grant all on online_private.presence to service_role;

create function public.online_presence() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid:=online_private.require_user();
begin
  insert into online_private.presence(user_id,seen_at) values(u,now()) on conflict(user_id) do update set seen_at=excluded.seen_at;
  return coalesce((
    select jsonb_agg(p.user_id order by p.user_id)
    from public.online_friendships f
    join online_private.presence p on p.user_id=case when f.user_low=u then f.user_high else f.user_low end
    where u in(f.user_low,f.user_high) and f.status='accepted' and p.seen_at > now() - interval '150 seconds'
  ),'[]'::jsonb);
end $$;
revoke all on function public.online_presence() from public, anon;
grant execute on function public.online_presence() to authenticated, service_role;
