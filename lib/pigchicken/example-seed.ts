// The example Pátios. They are not buttons of the Playgrounds panel: each one goes to the database once as a normal
// Pátio (lobby) of the admin's account (creator, godparent and who saved it: profile code ADMIN_PROFILE_CODE) and is
// featured (Destaques), so the admin keeps editing it in the Modo editor and every player opens it from Destaques.
// `node scripts/example-patios-migration.cjs <AAAAMMDDNNNN>` writes the migration that adds the ones below that the
// database does not have yet (a fixed id each; an existing row with that id or that name is never overwritten,
// only given to the admin's account and featured). A new example: its layout file, one entry here, a new migration.
import { sunsetPowerLayout } from './example-patios'
import { valleyLayout } from './example-valley'
import { trainingLayout } from './example-training'
import { minefieldLayout } from './example-minefield'
import { MENU_NAME, menuLayout } from './example-menu'
import { arsenalLayout } from './example-arsenal'
import { gridLayout } from './example-grid'
import { deadlockLayout } from './example-deadlock'
import { avenuesLayout } from './example-avenues'
import { BANDSTAND_NAME, bandstandLayout } from './example-trombones'
import { CLIMB_NAME, climbLayout } from './example-climb'
import { DORTMUND_ID, DORTMUND_NAME, dortmundLayout } from './playground-dortmund'
import { DUSSELDORF_ID, DUSSELDORF_NAME, dusseldorfLayout } from './playground-dusseldorf'
import { PARIS_ID, PARIS_NAME, parisLayout } from './playground-paris'
import { LESSON_PHASES_LIST, lessonPhaseLayout } from './playground-lessons'
import { RIO_ID, RIO_NAME, rioLayout } from './playground-rio'
import type { PatioLayout } from './layout'

export const ADMIN_PROFILE_CODE = '000000001'

// default: becomes the default Pátio when the migration first adds it (never again afterwards, so the admin's later
// choice of another default stands)
export type ExamplePatio = { id: string; name: string; layout: () => PatioLayout; default?: boolean }
export const EXAMPLE_PATIOS: ExamplePatio[] = [
  { id: '5e7a0c11-0001-4e5a-9c0d-ec5a3b1e0001', name: 'Pôr do sol com torres', layout: sunsetPowerLayout },
  { id: '5e7a0c11-0002-4e5a-9c0d-ec5a3b1e0002', name: 'Vales e ilhas no céu', layout: valleyLayout },
  { id: '5e7a0c11-0003-4e5a-9c0d-ec5a3b1e0003', name: 'Training room', layout: trainingLayout },
  { id: '5e7a0c11-0004-4e5a-9c0d-ec5a3b1e0004', name: 'Campo minado', layout: minefieldLayout },
  { id: '5e7a0c11-0005-4e5a-9c0d-ec5a3b1e0005', name: MENU_NAME, layout: menuLayout, default: true },
  { id: '5e7a0c11-0006-4e5a-9c0d-ec5a3b1e0006', name: 'Sala de armas e instrumentos', layout: arsenalLayout },
  { id: '5e7a0c11-0007-4e5a-9c0d-ec5a3b1e0007', name: 'Grid com loot', layout: gridLayout },
  { id: '5e7a0c11-0008-4e5a-9c0d-ec5a3b1e0008', name: 'Arquipélago das Almas', layout: deadlockLayout },
  { id: '5e7a0c11-0009-4e5a-9c0d-ec5a3b1e0009', name: 'Avenida das Almas', layout: avenuesLayout },
  { id: '5e7a0c11-0010-4e5a-9c0d-ec5a3b1e0010', name: BANDSTAND_NAME, layout: bandstandLayout },
  { id: '5e7a0c11-0011-4e5a-9c0d-ec5a3b1e0011', name: CLIMB_NAME, layout: climbLayout },
  // the campaign's playgrounds (lib/campaign-playgrounds.ts)
  { id: PARIS_ID, name: PARIS_NAME, layout: parisLayout },
  { id: DORTMUND_ID, name: DORTMUND_NAME, layout: dortmundLayout },
  { id: DUSSELDORF_ID, name: DUSSELDORF_NAME, layout: dusseldorfLayout },
  { id: RIO_ID, name: RIO_NAME, layout: rioLayout },
  // (one for each Jogo musical)
  ...LESSON_PHASES_LIST.map(p => ({ id: p.id, name: p.name, layout: () => lessonPhaseLayout(p) })),
]
