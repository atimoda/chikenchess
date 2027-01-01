-- Two campaign Pátios whose game was made anew get a new title. Only the title changes, and only where it is still the
-- old one: a title the admin gave stays, and so do the layout and its revision.
update online_private.patio_lobbies l set name = t.title, updated_at = clock_timestamp()
  from (values
    ('5e7a0c11-0025-4e5a-9c0d-ec5a3b1e0025'::uuid, '1869 Copenhague - Neve que escuta', '1869 Copenhague - Voo do cisne'),
    ('5e7a0c11-0026-4e5a-9c0d-ec5a3b1e0026'::uuid, '1930 Kalamata - Roda que manca', '1930 Kalamata - Passo longo, passo curto')
  ) as t(id, old_title, title)
  where l.id = t.id and l.name = t.old_title;
