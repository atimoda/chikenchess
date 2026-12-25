-- Dortmund 1966 joins the map: without this the server refuses its kit (INVALID_KIT) in lobbies and invites.
insert into online_private.kit_catalog(id) values ('dortmund-1966') on conflict (id) do nothing;
