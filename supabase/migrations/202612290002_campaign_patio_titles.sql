-- The campaign's Pátios are titled "year city - game". Only the title changes, and only where it is still the old one:
-- a title the admin gave stays, and so do the layout and its revision.
update online_private.patio_lobbies l set name = t.title, updated_at = clock_timestamp()
  from (values
    ('5e7a0c11-0012-4e5a-9c0d-ec5a3b1e0012'::uuid, 'Duelo em Paris', '1913 Paris - Duelo de esgrima'),
    ('5e7a0c11-0013-4e5a-9c0d-ec5a3b1e0013'::uuid, 'Noite na Ópera', '1966 Dortmund - Noite na Ópera'),
    ('5e7a0c11-0014-4e5a-9c0d-ec5a3b1e0014'::uuid, 'A linha', '1970 Düsseldorf - A linha'),
    ('5e7a0c11-0015-4e5a-9c0d-ec5a3b1e0015'::uuid, 'Violão na calçada', '1960 Rio de Janeiro - Violão na calçada')
  ) as t(id, old_title, title)
  where l.id = t.id and l.name = t.old_title;
