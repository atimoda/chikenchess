import { msg } from '../i18n'
// PigChicKen items: weapons and instruments share one sheet of numbers. An instrument is its weapon family's
// sheet with a music block: the projectile is a note, and notes convert (fill the harmony bar) instead of
// destroying. The Parquinho's item popup edits these sheets; they are saved in this browser for now.
import { isRebateKind, type RebateKind } from './note-force'
import { COMBO_WINDOW, cleanCombo, comboBlow, isDrawnMode, isSwingKind, swingCombo, type BlowKind, type ComboStep, type DrawnMode } from './swing'
import type { PitchSet } from './music'
import { cleanScales, type InstrumentScaleId } from './instrument-scales'
import { INTERVAL_MAX, INTERVAL_MIN, isIntervalKey } from './chord-intervals'
import type { VoiceId } from './synth'
import { cleanStances, defaultStances, withStanceSet, type StanceParam, type StanceTable } from './stance-dynamics'
import { OLD_STANCE_DYNAMICS, STANCES, type Dynamic, type Stance } from './stance-dynamics'
import { SUSTAIN_BEND } from './sustain-note'
import { NOTE_AIR } from './wind-air'
import { FIELD_TARGETS } from './bass-field'
import { GUITAR_TUNINGS } from './guitar'
import { CHORD, CHORD_TYPES } from './guitar-ring'
import { SYNTH_DEFAULT, type SynthNumbers } from './hand-synth'
import DEFAULTS_FILE from '../../data/pigchicken/default-items.json'
import { liveDefault, onGameDefault } from '../game-defaults'
import { deepDiff, effectiveTuning, keepLocalTuning, setLocalTuning, subscribeTuning, tuningLocked } from './patio-tuning'
import { CHAIN_MAX, cleanTransform, newTransform, type Transform, type TransformKind } from './transforms'

export type FireMode = 'semi' | 'auto' | 'burst' | 'charge' | 'release'
// when the projectile's path is drawn: never, while the fire button is held, held or with the aim locked, always
export type PathShow = 'off' | 'hold' | 'holdAim' | 'always'
export const PATH_SHOWS: { value: PathShow; label: string }[] = [
  { value: 'off', label: msg("Escondido") }, { value: 'hold', label: msg("Com o tiro segurado") }, { value: 'holdAim', label: msg("Tiro segurado ou mira travada") }, { value: 'always', label: msg("Sempre") },
]
export type ItemId = 'wing' | 'peck' | 'piu' | 'chainBlow' | 'tailBlow' | 'punchBlow' | 'zombieBite' | 'bat' | 'pistol' | 'smg' | 'rifle' | 'pump' | 'sniper' | 'launcher' | 'grenade' | 'bow'
  | 'flute' | 'sax' | 'trumpet' | 'guitar' | 'ebass' | 'violin' | 'keys' | 'tambourine' | 'harp' | 'hangdrum' | 'tripleflute' | 'marimbula' | 'horn' | 'balalaika' | 'iberian' | 'elgar' | 'cimbasso' | 'trombone' | 'basstrombone' | 'vuvuzela' | 'bassoon' | 'oboe' | 'clarinet' | 'harmonica' | 'didgeridoo' | 'harpejji' | 'handsynth' | 'pedalharp' | 'drumkit' | 'grandpiano' | 'clavemusicum'
  | 'maryjane' | 'cok' | 'passagua' | 'lightstaff' | 'epee' | 'baton' | 'sticks' | 'mjolnir' | 'odinstaff' | 'key' | 'boomerang' | 'cardsRed' | 'cardsBlue'
  | 'cage' | 'cageWire' | 'cageConcorde' | 'cageWood' | 'cageArch' | 'cageFlight'
  | 'goldkey' | 'minebomb' | 'hook' | 'chesskey' | 'piks' | 'goldegg'
// how an instrument walks through the notes shot after shot (off: the aim alone picks the note)
// off: Nota única (one note per press, the fire mode as it is); slide: the note held in a beam that follows the aim
// with no frets; repeat: the aim's note again and again while Atirar is held; the others walk from it
export type Arp = 'off' | 'slide' | 'repeat' | 'up' | 'down' | 'updown' | 'random' | 'phrase'
// what an instrument's tremolo follows: the aim turning, or the aim moving along the string (nearer / farther)
export type TremoloAxis = 'turn' | 'along'
export const TREMOLO_AXES: { value: TremoloAxis; label: string }[] = [{ value: 'turn', label: msg("Giro da mira") }, { value: 'along', label: msg("Movimento ao longo da corda") }]
// two hands on the Cordas soltas pressed together: how long after the back hand's string the front hand's sounds,
// in beats of the song (0: together)
export const HAND_DELAYS: { value: number; label: string }[] = [{ value: 0, label: msg("Juntas") }, { value: 0.125, label: msg("Fusa") }, { value: 0.25, label: msg("Semicolcheia") }, { value: 0.5, label: msg("Colcheia") }, { value: 1, label: msg("Semínima") }]
// each family's reticle shows what matters for it
export type Reticle = 'dot' | 'circle' | 'cross' | 'cone' | 'laser' | 'impact' | 'grenade' | 'bow'
// consumables: how her walk / run picks up speed while the effect lasts. linear: at a steady rate (her own
// acceleration); superIn ("ease-super-in"): it starts slow and ends fast, reaching full speed in `effectRamp` seconds
export type AccelCurve = 'linear' | 'easeIn' | 'superIn'
export const ACCEL_CURVES: { value: AccelCurve; label: string; power: number }[] = [
  { value: 'linear', label: msg("Linear (a aceleração dela)"), power: 1 },
  { value: 'easeIn', label: msg("Ease in (começa devagar)"), power: 2 },
  { value: 'superIn', label: msg("Ease super in (lento, depois rápido)"), power: 3 },
]
// the state an effect puts her in (drawn on her): buddha: a golden halo, a calm glow and half-closed eyes; fizz: bubbles
export type EffectLook = 'none' | 'buddha' | 'fizz'
export const EFFECT_LOOKS: { value: EffectLook; label: string }[] = [
  { value: 'none', label: msg("Nenhum") }, { value: 'buddha', label: msg("Estado búdico (auréola dourada)") }, { value: 'fizz', label: msg("Gás (bolhinhas)") },
]

export type ItemDef = {
  id: ItemId
  name: string
  family: string
  reticle: Reticle
  pathShow: PathShow
  landShow: PathShow // launchers and grenades: where it lands and the blast's circle (same options as the path)
  // firing
  fireMode: FireMode
  rate: number // shots per second
  burst: number // shots per press in burst mode
  burstHold: boolean // burst mode: the burst only goes on while Atirar is held (letting go stops it)
  mag: number // shots per magazine (0 = no ammo, never reloads)
  reloadTime: number // s
  autoReload: boolean
  slideFire: boolean // can fire while sliding
  shellReload: boolean // reloads one shot at a time (reloadTime each); firing stops it
  infiniteAmmo: boolean // never runs out nor reloads (the Granada: each one is a single item); only the fire rate paces it
  // gradual auto reload: every `refillTime` s without using it, `refillAmount` shots come back on their own (0 = off)
  refillTime: number
  refillAmount: number
  meleeOnly: boolean // only for hitting (the taco): Atirar swings it too, and each blow uses one of its `mag`
  chargeTime: number // charge mode: s to full charge (force and precision grow with it)
  chargeMin: number // charge mode: share of the speed with no charge
  // projectile
  speed: number // px/s
  drop: number // projectile drop (gravity, px/s²); 0 = straight line
  damage: number
  pierce: number // targets it goes through
  range: number // px before it fades
  size: number // px
  pellets: number // projectiles per shot, spread across the cone
  hitscan: boolean // the shot arrives at once (it still stops at walls)
  explodeRadius: number // px; 0 = no explosion
  explodePush: number // radial impulse, px/s at the centre; 0 disables knockback
  explodeDamage: number // at the centre, fading to the edge
  fuse: number // s before it explodes; 0 = on impact
  bounce: number // speed kept when bouncing off the floor (with a fuse)
  // spread (degrees)
  spreadBase: number
  spreadShot: number // added per shot
  spreadMax: number
  spreadRecover: number // per second
  spreadMove: number // added while walking
  spreadAir: number // added in the air
  crouchMult: number
  broodMult: number
  // feel
  recoilKick: number // px the weapon jumps back
  // the micropausa: how long (ms) time all but stops, on the screen of who hit, with a headshot and with any direct hit
  headStop: number
  hitStop: number
  recoilPush: number // px/s pushing her away from the shot, only in the air (of the instruments, only the wind ones push)
  weight: number // walking speed multiplier
  turnRate: number // deg/s the aim can turn (0 = instant)
  // the luneta (lib/pigchicken/scope.ts): with it on, holding Atirar aims through it, coming in over `scopeTime` s. The
  // camera leans `scopePan` px toward the aim and shows `scopeView` × more (1 = no change), the stick's / keys' reticle
  // reaches `scopeReach` × farther, and a lupa of `lensSize` px of radius (0 = none) magnifies `lensZoom` × at the reticle
  scope: boolean
  scopeTime: number
  scopeReach: number
  scopePan: number
  scopeView: number
  lensSize: number
  lensZoom: number
  // art (rig units, on the item's drawing: x forward from the grip, y down)
  artScale: number // how big it is drawn in her hands (1 = the drawing as it is); its points go with it
  muzzleX: number // where the shot leaves and the aim line starts
  muzzleY: number
  length: number // how far the item reaches past the wing tip in a melee swing
  // melee (Y / right click)
  meleeDamage: number
  meleeRange: number // px
  meleeArc: number // degrees: the Bicada's cone (the other items' blows take their arc from the combo)
  meleeCooldown: number // s
  meleeInterrupt: boolean // a blow pressed while the last one is still going cuts it off and starts at once
  pointClick: boolean // the mouse's right button is point-and-click: a Golpe on a point out of reach walks there first
  drawnMinArc: number
  drawnFollow: boolean
  drawnMode: DrawnMode // "Arraste do golpe": flick, a blow at each flick while dragged; live, the blade follows the drag; replay, the drawing is played once let go
  drawnFlickMin: number // s: "Duração mínima do golpe no flick" (the drawing's piece is never played quicker)
  drawnFlickMax: number // s: "Duração máxima do golpe no flick" (a slower piece is played faster, to fit)
  drawnWeight: number // ×: "Peso no flick": how much longer the item's own weight makes a flick's blow (FLICK_WEIGHT; nothing to do with `weight`, the walking speed)
  drawnFat: number // %: "Área de acerto extra no flick": how much bigger than the move a flick's hit area is
  drawnSimple: boolean // "Simplificar raio do golpe": the Golpe desenhado's preview is the angles on the reach (off: a miniature of the drawing)
  meleeTime: number // s the swing takes to sweep its arc
  durability: number // melee hits on a target before it breaks (0 = never)
  meleePush: number // knockback px/s
  // the combo: the blows in a row, each with its direction and hit arc (degrees; the spin always 360), and how
  // long after a blow the next still carries it on (s)
  combo: ComboStep[]
  heavyDrawnMode: DrawnMode // the same "Arraste do golpe", for the strong blow drawn while Atirar charges it
  heavyCombo: ComboStep[]
  heavyComboWindow: number
  comboWindow: number
  // the blow's air trail: thickness at the tip (px), colour, seconds it takes to dissolve, little curls, opacity
  trailWidth: number
  trailColor: string
  trailTime: number
  trailWisps: number
  trailOpacity: number
  // a blade of light (the Bastão Jedi): the colour its blow's wedge glows in (none: no glow)
  glow?: string
  peckPull: number // rig units the neck retracts while preparing a peck
  // the bite of the hordes' zombies (only the Mordida do zumbi has them; lib/pigchicken/enemies.ts tuneZombies): what it
  // takes, its push (px/s away and up), how near one starts it and how far it still lands (px), when it lands and how
  // long the whole blow lasts, and how long a zombie staggers when hurt (s)
  biteDamage?: number; bitePush?: number; biteLift?: number; biteStart?: number; biteReach?: number; biteHeight?: number; biteWind?: number; biteTime?: number; biteStagger?: number
  // the rebate (guitar hero mode): the chain of transformations a note it rebates goes through, how far the note
  // is pulled toward the nearest character (snap: degrees, 0 = off; force 0..1), how fast it flies off (×), and
  // the wooden "tok" of a real hit
  rebateChain: Transform[]
  rebateSnap: number
  rebateSnapForce: number
  rebateSpeed: number
  rebateTok: boolean
  rebateAs: RebateKind // what the note becomes: a nota de ataque, or the nota de defesa it was, only turned round
  // Throw: per-item launch strength, charge time and impact damage
  throwDamage: number
  throwMin: number // px/s with no charge (a tap)
  throwSpeed: number // px/s at full charge
  throwCharge: number // s to full charge
  // music (instruments only): damage above is the harmony each note adds
  instrument: boolean
  voice: VoiceId
  pitchSet: PitchSet // notes from the chord playing now, or from the whole scale
  octave: number // register: 0 = around middle C
  span: number // octaves the aim covers, from pointing down to pointing up
  arp: Arp
  arpBeat: number // notes per beat of the zone's music the arpeggiator (and the Tremolo de rasgueado) plays while Atirar is held: 1 crotchet … 4 sixteenth … 8 thirty-second
  noteLen: number // s each note sounds
  wave: number // px the note sways sideways as it flies
  aimAssist: number // %: a shot turns toward the enemy in the scale's cell the aim is on (lib/pigchicken/aim-assist.ts); 0 = off
  quantize: boolean // pull the sound to the next sixteenth (at most quantWindow)
  quantWindow: number // ms
  beatBonus: number // over 1, a shot on the beat is told so (the notes' force is the Pátio's: note-force.ts)
  // a bow (violin; set by the code, not saved): the Slide plays the held note with it (the wing holds the bow, the
  // magazine is seconds of bow) and every other mode of the arpeggiator plucks (pizzicato)
  beam: boolean
  stun: number // s an enemy stays still after a note (the beam keeps it still while it plays)
  strum: number // s between the notes of a chord (pellets): each one sounds and leaves the instrument that much later
  // with more than one note (lib/pigchicken/chord-intervals.ts): degrees between two neighbours as they leave her (0:
  // the item's Espalhamento), and the interval of the 2nd, 3rd and 4th note over the aim's (0: the instrument's chord)
  noteFan: number
  // Campo de força (lib/pigchicken/bass-field.ts): how far past its edge a note pushes the notes around it (px; 0: none)
  // and how hard (px/s in its middle)
  fieldSize: number; fieldPush: number
  fieldOn: number // what it pushes: a number of FIELD_TARGETS there (0: the notes and the enemies)
  int2: number
  int3: number
  int4: number
  // Bordão (balalaika; lib/pigchicken/balalaika.ts): a chord is the aim's note and the other strings open on the
  // zone's fifth, all on the same note
  drone: boolean
  // Tremolo de rasgueado: Atirar held strums again at the arpeggiator's speed (`arpBeat`), down and up by turns
  strumRoll: boolean
  ringNotes: number // notes it lets out in a circle when it bursts (with a fuse or on impact)
  sustain: boolean // Nota sustentada no clique (trumpet; lib/pigchicken/sustain-note.ts): Atirar held keeps the note sounding and flying slowly with a trail; letting go, or the aim going into another cell, lets it fly off. Where it starts sets its loudness, moving the aim along the cell slides it up to slideMax
  // the Nota sustentada's own numbers (lib/pigchicken/sustain-note.ts): legato (Ligadura) ties the note of the next
  // cell to the one held, with no attack; breath (Fôlego, s; 0 = off) makes the magazine seconds of breath; slideMax
  // (Slide máximo) the semitones the aim along the cell slides it each way
  legato: boolean
  // Início suave (the Nota sustentada and the Slide): a note started with the aim near her fades in over softTime s,
  // one started at the far end of its cell comes in at full strength; beamTime: the s the Slide's beam takes to go out
  softStart: boolean
  softTime: number
  beamTime: number
  breath: number
  // Sopro junto com a nota: the volume of the air that sounds with a wind's notes, over the original sound (1)
  // (lib/pigchicken/wind-air.ts; only the voices of AIR_VOICES have it)
  airVol: number
  slideMax: number
  // Respiração circular (with Fôlego; lib/pigchicken/didgeridoo.ts): a breath in does not stop the held note.
  // Recarregar with the note sounding breathes in on the next sixteenth (the note goes on, softer and closed, for a
  // moment): all her breath back on the beat, less off it; out of air she breathes in by herself and gets a third
  circular: boolean
  // Toot: the note blown harder on a scale with a drone (the Didgeridoo's), which Correr held plays instead of the
  // drone: 0 none (Correr does nothing to the note), 1 the 1st toot, 2 the 2nd
  toot: number
  // Transposição (semitones): moves the register's centre (`octave`) up or down, the notes still the zone's (the Tuba
  // Elgar a fourth over the Iberian); pitchOctave gives the two together
  transpose: number
  // Nota única: every note is the zone's tonic in the item's register (the Vuvuzela; lib/pigchicken/vuvuzela.ts), the
  // aim only says where it flies
  tonicOnly: boolean
  // Desafinação de fábrica (cents): each one of this item is born this much out of tune at most, up or down, and keeps
  // it (several Vuvuzelas together beat like a stadium); 0 = in tune
  outTune: number
  // the Vara's own numbers (the Trombone de vara; lib/pigchicken/trombone.ts): slideSnap (Encaixe da vara, %) pulls the
  // slide's pitch to the nearest note in tune while the slide is still (0: free, by ear); tongue (Língua, positions a
  // second; 0 = never) is how fast the slide moves for the note to be tongued (dipped, then the new note clean)
  // instead of glided; valve1 (Gatilho em Fá, semitones; 0 = none) what Correr held lowers the tube by; valve2 (2ª
  // válvula, semitones; 0 = none) what Correr held crouching lowers it by more; slideBb (Si♭ fixo) plays the real B♭
  // trombone instead of tuning to the zone's tonic; plunger (Surdina desentupidor): crouching shuts a plunger over
  // the bell, standing up opens it (the “uá”)
  slideSnap: number
  tongue: number
  valve1: number
  valve2: number
  slideBb: boolean
  plunger: boolean
  // Notas cromáticas (1 on, 0 off; a number so a stance can change it, lib/pigchicken/stance-dynamics.ts): on, the
  // instrument plays every note its scale has; off, a note outside the zone's scale plays the nearest one in it (the
  // Harpejji and the Piano de cauda keep them for brooding)
  chromatic: number
  // Notas da escala ressaltadas (with Notas cromáticas on; the Violão, the Harpejji, the Estrela and the Cordas
  // soltas): the drawing makes the zone's notes stand out among the others; no note changes
  scaleMarks: boolean
  // Afinação (lib/pigchicken/guitar.ts, GUITAR_TUNINGS: 0 the standard one; a number so a stance can change it): the
  // tuning of an instrument on the Violão scale, which says how far each string's notes are from the next one's. A
  // game event may put another over it for a while (setTuningEvent)
  tuning: number
  // Acorde (lib/pigchicken/guitar-ring.ts, CHORD_TYPES): the chord the Violão horizontal plays on the fret aimed at; a
  // stance may change it
  chordType: number
  // Slap e pop (0 or 1, so a stance can change it), on the voice of the Baixo elétrico: lib/pigchicken/bass-field.ts STRIKES
  slapPop: number
  // Abafado com a palma (0 or 1, so a stance can change it), on the same voice; it goes before the Slap e pop: STRIKES too
  palmMute: number
  // Galope (0 or 1, so a stance can change it): with Atirar held, an eighth and two sixteenths a beat (lib/pigchicken/gallop.ts)
  gallop: number
  // Dedilhado (beats of the song; 0 = off): with more than one note at once, they are picked one after the other
  // this far apart instead of strummed (the item's Rasgueado), each one leaving the instrument as it sounds; Correr
  // held picks them twice as fast
  pick: number
  // the Synth's numbers (lib/pigchicken/hand-synth.ts): the sound of an instrument whose voice is the Synth; her
  // stances may change each of them (the Synth de mão's table)
  synthCutoff: number
  synthReso: number
  synthEnv: number
  synthLfoDepth: number
  synthLfoRate: number
  synthDetune: number
  synthSub: number
  synthDrive: number
  synthDelay: number
  gliss: boolean // Carga em glissando (harp): dragging the aim while charging plays each note it goes into, floating round her until the main note flies with them; the aim's reach sets the main note's speed
  tremolo: number // 0..1: shaking the aim inside a lane of the fan bends the note (lib/pigchicken/tremolo.ts); 0 = off
  tremoloRange: number // semitones the tremolo can bend a note each way
  // what the tremolo follows ("Tremolo: reage a"): the aim turning inside a lane, or the aim moving along the
  // string (away from her: up; closer: down). On the Cordas soltas it sets the glissando's amount and limit
  tremoloAxis: TremoloAxis
  // "Atraso entre as mãos" (HAND_DELAYS): with both hands on the Cordas soltas, the front hand's string sounds this
  // many beats after the back hand's
  handDelay: number
  // the natural vibrato of its notes (lib/pigchicken/synth.ts Vibrato): cents the pitch sways each way (0 = a straight
  // note), sways per second, and seconds after the note starts before it comes in
  vibratoDepth: number
  vibratoRate: number
  vibratoDelay: number
  volMin: number // 0..1: loudness of its notes with the aim close to her (lib/pigchicken/aim-volume.ts)
  volMax: number // 0..1: with the aim far; equal to volMin = the distance changes nothing
  // Dinâmica pelo estado do boneco (lib/pigchicken/stance-dynamics.ts): for each thing her body can be doing, how loud
  // this instrument's notes are and the numbers of it that change meanwhile
  stances: StanceTable
  fretless: boolean // no frets (violin): the bend is free and changing lane slides instead of jumping
  // the scales the aim can play (lib/pigchicken/instrument-scales.ts), in order; the quick switch goes through them
  // before the next item
  scales: InstrumentScaleId[]
  spiralDescending: boolean // the Espiral from the highest note (outside) to the lowest (inside)
  // the Hangdrum scale: rows of notes around the ding (1 or 2) and the notes in the first and second rows (5 to 9)
  hangRows: number
  hangNotes: number
  hangNotes2: number
  // the Registros scale (Chave de registro): how many bands the aim's reach has (1 to 3) and how many semitones the
  // second goes over the first and the third over the second (counted in the zone's scale's degrees)
  registerBands: number
  registerJump: number
  registerJump2: number
  // (its Notas giratórias belong to the scale, for every instrument on it: lib/pigchicken/scale-params.ts)
  // consumables (Fire uses one dose; `mag` is the doses per pickup; stacks have a per-item limit). One effect at a time:
  // a new one replaces the one running
  consumable: boolean
  cageSouls: number // a Gaiola (lib/pigchicken/cages.ts): how many souls fit in it; 0: not a cage
  consumeKind: 'food' | 'liquid'
  effectTime: number // s the effect lasts
  effectSpeed: number // × her final speed (walk, run, in the air)
  effectAccel: number // × her acceleration
  effectCurve: AccelCurve
  effectRamp: number // s to full speed with an eased curve
  effectLook: EffectLook
  // how it sits on her (rig units, on the item's drawing like the muzzle): the turning point (`pivot`) is placed on a
  // body part (`pivotAt`: the shoulder, where items always were, or the mouth for the wind instruments) and the item turns
  // around it with the aim; the wing's hand holds it at `hand` and the back wing's at `back` (each only when on),
  // turning and stretching the wing so its tip always touches that point, like the violin's bow
  pivotAt: PivotPart
  pivotX: number
  pivotY: number
  handOn: boolean
  handX: number
  handY: number
  backOn: boolean
  backX: number
  backY: number
  // "Arco e Flecha": while Fire charges, the wing's hand pulls its point (`hand`, where it holds the arrow) straight
  // back along the item, up to `drawLen` rig units at the full charge; the arrow and the string follow it and the item
  // itself stays where it is, held by the back wing (lib/pigchicken/held-pose.ts)
  archery: boolean
  drawLen: number
  // two-armed characters (Pig, Ken): the item is held by the back arm instead of the front one, which becomes the
  // second hand (lib/chicken/arm-rig.ts)
  swapHands: boolean
  // a staff's second hand: the point of its drawing the other hand holds (else that hand rests)
  grip2On: boolean
  grip2X: number
  grip2Y: number
  // Pig's and Ken's own Pontos (how they hold it: pivot, hands, staff pose, which hand); absent, they use these
  classPoints: ClassPoints
  wingFlip: boolean // the wings that hold it are flipped vertically (mirrored along their length), for poses that turn them upside down
  // a staff (an item only for hitting: taco, passaguá): how she carries it. The wing's hand grips the point `grip` of
  // its drawing; that point sits at (staffX, staffY) from her shoulder (rig units, x to her front, y down) with the
  // staff turned to `staffAngle` (degrees, 0 = pointing to her front, -90 = up). `wind*`: the same three at the full
  // charge of the strong blow (lib/pigchicken/staff-pose.ts)
  gripX: number
  gripY: number
  staffX: number
  staffY: number
  staffAngle: number
  windX: number
  windY: number
  windAngle: number
  // the strong blow (Atirar with a staff): held to charge, it comes out when the button is let go. Its own numbers,
  // like the quick blow's (Golpe); the longer the charge (up to `heavyCharge` s), the further it reaches (up to
  // `heavyReachMax` × its reach) and the bigger the staff and its air get (up to `heavySizeMax` ×)
  heavyDamage: number
  heavyRange: number // px
  heavyArc: number // degrees
  heavyCooldown: number // s
  heavyTime: number // s the whole move takes
  heavyPush: number // knockback px/s
  heavyKind: BlowKind
  heavyCharge: number
  heavyReachMax: number
  heavySizeMax: number
  heavyTrailWidth: number
  heavyTrailTime: number
  heavyTrailWisps: number
  heavyTrailOpacity: number
  // the shock of a lightning weapon (lib/pigchicken/shock.ts): whoever a blow hits is shocked, and the shock jumps
  // from one to the nearest next within `shockRange` px (0 = no shock), up to `shockJumps` times. The ones it reaches
  // shake for `shockTime` s (the strong blow has its own range and time), take `shockDamage` and lose `shockDrain`
  // of their harmony bar
  shockRange: number
  shockJumps: number
  shockTime: number
  shockDamage: number
  shockDrain: number
  heavyShockRange: number
  heavyShockTime: number
  // the special: the first blow that hits someone after `specialCooldown` s (0 = no special) shocks with these
  // numbers, with thunder or lightning, and leaves the ones it reaches in the x-ray state for `specialTime` s
  specialCooldown: number
  specialRange: number
  specialJumps: number
  specialTime: number
  specialDamage: number
  specialKind: SpecialKind
  // a staff that is thrown and comes back (Atirar, in place of the strong blow): held to charge, it flies straight
  // from `returnMin` of `returnRange` px (no charge) to all of it (`returnCharge` s), then back to her wing
  returnThrow: boolean
  returnDamage: number
  returnRange: number
  returnMin: number
  returnSpeed: number // px/s
  returnCharge: number // s
  returnPush: number // knockback px/s
  // its curve (lib/pigchicken/return-flight.ts), degrees a leg bends: the least, with nobody steering (0: straight
  // out and back), and the most, with the aim turned far from where it was thrown to
  returnCurveMin: number
  returnCurveMax: number
  // how many of it can be away at once (the Boomerang: two, one in each hand; a deck: its cards). The next one only
  // leaves her wing when there is one in it
  returnCount: number
  // a deck of cards (lib/pigchicken/cards.ts): Atirar throws its next card to where she aims, where it stays floating
  // until it touches someone and bursts (its Explosão numbers; an instrument's deck bursts in the note it was thrown
  // with). `deckLeash`: px from a card at which its owner is too far and it flies back to her; `deckBig`: × the burst's
  // radius for the cards that burst on their own when they arrive (the 7 and the Ás); `deckTouch`: px around a card
  // that touch someone; `deckGap`: s between two cards with Atirar held
  deck: boolean
  deckLeash: number
  deckBig: number
  deckTouch: number
  deckGap: number
  // the Espada de esgrima (lib/pigchicken/fencing.ts): pressing Atirar parries for `parryTime` s, `parryArc` degrees in
  // front of her; one that catches something opens `riposteTime` s in which the next blow does `riposteBonus` × its
  // damage. Held longer than the parry, she stands on guard (walking at `guardSpeed` × her speed), and letting go
  // lunges: the body goes at up to `lungeSpeed` px/s where she aims (× `flecheMult` running). A thrust that touches
  // with the point, from far, does `tipBonus` × its damage
  fencing: boolean
  // the Batuta (lib/pigchicken/baton.ts): held, it points where she aims, and any nota de defesa that touches it goes off
  // that way as a nota de ataque, with the alien's own sound. Its movement is almost silent
  conducts: boolean
  // the Baquetas (lib/pigchicken/sticks.ts): Atirar knocks the two together, a sound and nothing else
  taps: boolean
  tipBonus: number
  parryTime: number
  parryArc: number
  riposteTime: number
  riposteBonus: number
  guardSpeed: number
  lungeSpeed: number
  flecheMult: number
  // the Corrente-gancho (lib/pigchicken/grapple.ts): Atirar held spins a length of chain (charging up to `hookCharge`
  // s) and letting go throws the hook straight where she aims, at `hookSpeed` px/s, up to `hookRange` px. It latches
  // on the first thing it touches: a wall, a floor or an object pulls her to the hook; a character, an enemy or a
  // dummy is pulled to her instead (hurt by `hookDamage`). The pull goes at `hookPull` px/s at full charge
  // (`hookPullMin` of it with no charge) and lets go after `hookTime` s at most
  grapple: boolean
  hookRange: number
  hookSpeed: number
  hookCharge: number
  hookPull: number
  hookPullMin: number
  hookDamage: number
  hookTime: number
}
// what a special sounds and looks like: thunder (a bolt from the sky and its rumble) or lightning (long crackling arcs)
export type SpecialKind = 'thunder' | 'lightning'
export const SPECIAL_KINDS: { value: SpecialKind; label: string }[] = [{ value: 'thunder', label: msg("Trovão (raio do céu)") }, { value: 'lightning', label: msg("Raio (arcos longos)") }]
/** A staff: an item only for hitting, carried in its own pose and with a strong blow on Atirar. */
export const isStaff = (d: ItemDef) => d.meleeOnly
// the body parts a held item can turn around
export type PivotPart = 'shoulder' | 'mouth'
// the rig the chicken's engine draws it with: the pivot on a body part and the wings' touch points (null: as always,
// turning around the shoulder with the wing following the aim)
// `draw`: how far back (rig units) the wing's hand has pulled its point ("Arco e Flecha")
export function itemRig(d: ItemDef, draw = 0): { at: PivotPart; x: number; y: number; hand: { x: number; y: number } | null; back: { x: number; y: number } | null; flip: boolean } | null {
  if (d.pivotAt === 'shoulder' && !d.pivotX && !d.pivotY && !d.handOn && !d.backOn) return null
  return { at: d.pivotAt, x: d.pivotX, y: d.pivotY, hand: d.handOn ? { x: d.handX - draw, y: d.handY } : null, back: d.backOn ? { x: d.backX, y: d.backY } : null, flip: d.wingFlip }
}
export const PIVOT_PARTS: { value: PivotPart; label: string }[] = [{ value: 'shoulder', label: msg("Ombro (padrão)") }, { value: 'mouth', label: msg("Boca (bico)") }]

// the air a blow leaves behind: cream, like the reference
export const TRAIL_CREAM = '#fff4dc'

// defaults that keep weapons out of the music block
const NO_MUSIC = {
  peckPull: 38, instrument: false, voice: 'flute' as VoiceId, pitchSet: 'chord' as PitchSet, octave: 0, span: 2, arp: 'off' as Arp, arpBeat: 4, noteLen: 0.25, wave: 6,
  aimAssist: 0, quantize: true, quantWindow: 60, beatBonus: 1.5, beam: false, stun: 0, chordType: CHORD.key, strum: 0.018, noteFan: 0, fieldSize: 0, fieldPush: 900, fieldOn: 0, slapPop: 0, palmMute: 0, gallop: 0, int2: 0, int3: 0, int4: 0, drone: false, strumRoll: false, ringNotes: 0, gliss: false, sustain: false, legato: false, softStart: true, softTime: 0.6, beamTime: 0.6, breath: 0, airVol: NOTE_AIR, slideMax: SUSTAIN_BEND, circular: false, toot: 0, transpose: 0, tonicOnly: false, outTune: 0, slideSnap: 60, tongue: 12, valve1: 0, valve2: 0, slideBb: false, plunger: false, chromatic: 1, scaleMarks: true, tuning: 0, pick: 0, ...SYNTH_DEFAULT, tremolo: 0, tremoloRange: 0.5, tremoloAxis: 'turn' as TremoloAxis, handDelay: 0.125, vibratoDepth: 0, vibratoRate: 5.5, vibratoDelay: 0.15, volMin: 1, volMax: 1, stances: defaultStances(), fretless: false, scales: ['primary'] as InstrumentScaleId[], spiralDescending: false,
  hangRows: 1, hangNotes: 8, hangNotes2: 7, registerBands: 2, registerJump: 12, registerJump2: 12,
  consumable: false, cageSouls: 0, consumeKind: 'food' as const, effectTime: 0, effectSpeed: 1, effectAccel: 1, effectCurve: 'linear' as AccelCurve, effectRamp: 0.5, effectLook: 'none' as EffectLook,
  pivotAt: 'shoulder' as PivotPart, pivotX: 0, pivotY: 0, handOn: false, handX: 0, handY: 0, backOn: false, backX: 0, backY: 0, swapHands: false, grip2On: false, grip2X: 0, grip2Y: 0, classPoints: {}, wingFlip: false, archery: false, drawLen: 30,
  gripX: 0, gripY: 0, staffX: 38, staffY: 34, staffAngle: -135, windX: -34, windY: -44, windAngle: -205,
  heavyDamage: 30, heavyRange: 80, heavyArc: 170, heavyCooldown: 0.15, heavyTime: 0.4, heavyPush: 500, heavyKind: 'down' as BlowKind,
  heavyCharge: 1, heavyReachMax: 1.5, heavySizeMax: 1.6, heavyTrailWidth: 34, heavyTrailTime: 0.3, heavyTrailWisps: 6, heavyTrailOpacity: 0.8,
  shockRange: 0, shockJumps: 3, shockTime: 0.35, shockDamage: 0, shockDrain: 0, heavyShockRange: 0, heavyShockTime: 0.6,
  specialCooldown: 0, specialRange: 260, specialJumps: 6, specialTime: 3, specialDamage: 20, specialKind: 'thunder' as SpecialKind,
  returnThrow: false, returnDamage: 30, returnRange: 700, returnMin: 0.5, returnSpeed: 1300, returnCharge: 0.8, returnPush: 500, returnCurveMin: 0, returnCurveMax: 0,
  returnCount: 1, deck: false, deckLeash: 700, deckBig: 2, deckTouch: 26, deckGap: 0.2,
  grapple: false, hookRange: 900, hookSpeed: 2400, hookCharge: 0.6, hookPull: 1500, hookPullMin: 0.6, hookDamage: 8, hookTime: 1.5,
  conducts: false, taps: false, rebateAs: 'defense' as RebateKind, fencing: false, tipBonus: 1.5, parryTime: 0.22, parryArc: 110, riposteTime: 0.8, riposteBonus: 1.6, guardSpeed: 0.65, lungeSpeed: 620, flecheMult: 1.5,
}

// a rebate chain from [kind, mode, n?] steps (always happening)
function chain(...steps: [TransformKind, string?, number?][]): Transform[] {
  return steps.map(([kind, mode, n]) => ({ ...newTransform(kind), ...(mode !== undefined ? { mode } : {}), ...(n !== undefined ? { n } : {}) }))
}

const PISTOL: ItemDef = {
  id: 'pistol', name: msg("Pistola"), family: msg("Pistola"), reticle: 'dot', pathShow: 'off', landShow: 'always',
  fireMode: 'semi', rate: 6, burst: 3, burstHold: true, mag: 12, reloadTime: 1.1, autoReload: true, slideFire: true, shellReload: false, infiniteAmmo: false, refillTime: 0, refillAmount: 1, meleeOnly: false, chargeTime: 0.1, chargeMin: 0.45,
  speed: 1500, drop: 0, damage: 12, pierce: 0, range: 1100, size: 3, pellets: 1, hitscan: false, explodeRadius: 0, explodeDamage: 0, explodePush: 0, fuse: 0, bounce: 0,
  spreadBase: 1.5, spreadShot: 2.2, spreadMax: 9, spreadRecover: 14, spreadMove: 1.5, spreadAir: 3, crouchMult: 0.7, broodMult: 0.5,
  recoilKick: 7, recoilPush: 50, weight: 1, turnRate: 0, headStop: 60, hitStop: 0,
  scope: false, scopeTime: 0.3, scopeReach: 2, scopePan: 420, scopeView: 1.3, lensSize: 64, lensZoom: 2.5,
  artScale: 1, muzzleX: 54, muzzleY: -7, length: 56,
  meleeDamage: 18, meleeRange: 95, meleeArc: 110, meleeCooldown: 0, meleeInterrupt: true, pointClick: true, drawnMinArc: 60, drawnFollow: true, drawnMode: 'flick' as DrawnMode, drawnFlickMin: 0.08, drawnFlickMax: 0.5, drawnWeight: 1, drawnFat: 20, drawnSimple: false, meleeTime: 0.2, durability: 0, meleePush: 260,
  combo: swingCombo(110), comboWindow: COMBO_WINDOW, heavyDrawnMode: 'replay' as DrawnMode, heavyCombo: [] as ComboStep[], heavyComboWindow: COMBO_WINDOW,
  trailWidth: 24, trailColor: TRAIL_CREAM, trailTime: 0.2, trailWisps: 4, trailOpacity: 0.7,
  rebateChain: chain(['dynamics', 'staccato']), rebateSnap: 15, rebateSnapForce: 0.4, rebateSpeed: 1, rebateTok: false,
  throwDamage: 25, throwMin: 330, throwSpeed: 1100, throwCharge: 1,
  ...NO_MUSIC,
}

const SMG: ItemDef = {
  ...PISTOL, id: 'smg', name: msg("Submetralhadora"), family: msg("SMG"), reticle: 'circle',
  fireMode: 'auto', rate: 14, mag: 35, reloadTime: 1.4,
  speed: 1600, damage: 6, range: 900, size: 2,
  spreadBase: 3, spreadShot: 0.8, spreadMax: 12, spreadRecover: 18, spreadMove: 2, spreadAir: 3,
  recoilKick: 3, recoilPush: 25, weight: 0.98,
  muzzleX: 62, muzzleY: -6.5, length: 70, meleeDamage: 16, durability: 0, throwDamage: 22,
  rebateChain: chain(['ratchet', undefined, 4]),
}

const RIFLE: ItemDef = {
  ...PISTOL, id: 'rifle', name: msg("Rifle"), family: msg("Rifle"), reticle: 'cross',
  fireMode: 'auto', rate: 9, mag: 30, reloadTime: 1.8,
  speed: 2200, damage: 14, pierce: 1, range: 1600,
  spreadBase: 1, spreadShot: 1.2, spreadMax: 10, spreadRecover: 14, spreadMove: 3, spreadAir: 5,
  recoilKick: 5, recoilPush: 40, weight: 0.92, turnRate: 720,
  muzzleX: 106, muzzleY: -5.5, length: 110, meleeDamage: 22, durability: 0, throwDamage: 28,
  rebateChain: chain(['transpose', 'degree', 4]),
}

const PUMP: ItemDef = {
  ...PISTOL, id: 'pump', name: msg("Escopeta (pump)"), family: msg("Pump"), reticle: 'cone',
  fireMode: 'semi', rate: 1.25, mag: 6, reloadTime: 0.45, shellReload: true,
  speed: 1400, damage: 9, range: 520, pellets: 8,
  spreadBase: 14, spreadShot: 0, spreadMax: 18, spreadRecover: 30, spreadMove: 2, spreadAir: 3,
  recoilKick: 12, recoilPush: 140, weight: 0.9, turnRate: 540,
  muzzleX: 104, muzzleY: -8, length: 105, meleeDamage: 25, durability: 0, throwDamage: 30,
  rebateChain: chain(['voices', 'cluster']), rebateSnap: 60, rebateSnapForce: 0.6,
}

const SNIPER: ItemDef = {
  ...PISTOL, id: 'sniper', name: msg("Sniper"), family: msg("Sniper"), reticle: 'laser',
  fireMode: 'release', pathShow: 'holdAim', rate: 0.83, mag: 5, reloadTime: 2.2,
  speed: 4000, damage: 90, pierce: 10, range: 3000, size: 2, hitscan: true,
  spreadBase: 0.3, spreadShot: 6, spreadMax: 8, spreadRecover: 4, spreadMove: 6, spreadAir: 10, crouchMult: 0.5, broodMult: 0.2,
  recoilKick: 14, recoilPush: 130, weight: 0.85, turnRate: 360,
  scope: true, scopeTime: 0.3, scopeReach: 2.2, scopePan: 420, scopeView: 1.3, lensSize: 64, lensZoom: 2.5,
  muzzleX: 142, muzzleY: -4, length: 140, meleeDamage: 20, durability: 0, throwDamage: 30,
  rebateChain: chain(['octave', 'fixed', 2], ['dynamics', 'staccato']), rebateSnap: 0,
}

const LAUNCHER: ItemDef = {
  ...PISTOL, id: 'launcher', name: msg("Lança-foguetes"), family: msg("Lançadores"), reticle: 'impact',
  fireMode: 'semi', rate: 1, mag: 1, reloadTime: 1.6,
  speed: 900, damage: 0, range: 1600, size: 6, explodeRadius: 130, explodeDamage: 80, explodePush: 1100,
  spreadBase: 1, spreadShot: 0, spreadMax: 2, spreadMove: 1, spreadAir: 2,
  recoilKick: 16, recoilPush: 150, weight: 0.8, turnRate: 300,
  muzzleX: 96, muzzleY: -17, length: 120, meleeDamage: 26, durability: 0, throwDamage: 35,
  rebateChain: chain(['echo', 'dotted', 3]),
}

const GRENADE: ItemDef = {
  ...PISTOL, id: 'grenade', name: msg("Granada"), family: msg("Granadas"), reticle: 'grenade', pathShow: 'hold', landShow: 'hold',
  fireMode: 'charge', rate: 1.5, mag: 3, reloadTime: 2.5, chargeTime: 0.8, chargeMin: 0.5, infiniteAmmo: true,
  speed: 1100, drop: 1500, damage: 0, range: 3000, size: 8, explodeRadius: 140, explodeDamage: 90, explodePush: 1250, fuse: 2.5, bounce: 0.45,
  spreadBase: 0, spreadShot: 0, spreadMax: 1, spreadMove: 0.5, spreadAir: 1,
  recoilKick: 0, recoilPush: 30,
  muzzleX: 8, muzzleY: -4, length: 0, meleeDamage: 10, meleeRange: 80, durability: 0, throwDamage: 15,
  rebateChain: chain(['octave', 'random', 1]),
}

const BOW: ItemDef = {
  ...PISTOL, id: 'bow', name: msg("Arco"), family: msg("Arco"), reticle: 'bow', pathShow: 'hold',
  fireMode: 'charge', rate: 2, mag: 12, reloadTime: 1.5, chargeTime: 0.9, chargeMin: 0.4,
  speed: 1700, drop: 900, damage: 40, range: 2500,
  spreadBase: 0.5, spreadShot: 0, spreadMax: 3, spreadMove: 1, spreadAir: 2,
  recoilKick: 0, recoilPush: 40,
  muzzleX: 28, muzzleY: 0, length: 40, meleeDamage: 12, durability: 0, throwDamage: 15,
  // held like a real bow: the grip out in front of her in the back wing, the front wing on the arrow's nock
  archery: true, drawLen: 30, pivotX: -74, handOn: true, handX: -12, handY: 0, backOn: true, backX: 1, backY: 0,
  rebateChain: chain(['counter', 'thirds', 1]), rebateSnap: 0,
}

// Empty hands: Golpe keeps the wing slap; Fire prepares a separate beak strike.
const WING: ItemDef = {
  ...PISTOL, id: 'wing', name: msg("Asa (sem item)"), family: msg("Sem item"),
  mag: 0, rate: 2.5, damage: 0, recoilKick: 0, recoilPush: 0, muzzleX: 0, muzzleY: 0, length: 0,
  meleeDamage: 8, meleeRange: 80, meleeArc: 120, combo: swingCombo(120), meleeCooldown: 0, durability: 0, meleePush: 180, throwDamage: 0,
  trailWidth: 18, trailWisps: 3,
  rebateChain: chain(['dynamics', 'soft']), rebateSnap: 25, rebateSnapForce: 0.5,
}

// Pig's chain (Correntada) and Ken's tail (Rabada): what an empty hand does for those classes, like a staff with
// nothing in the wing. Golpe is the quick blow in the combo; Atirar arms the strong blow, charged while held and let go
// to hit. The chain reaches further and pushes harder; the tail sweeps wider arcs, behind her too.
const CHAIN_BLOW: ItemDef = {
  ...WING, id: 'chainBlow', name: msg("Correntada"), mag: 0, length: 0,
  meleeDamage: 12, meleeRange: 110, meleeArc: 150, combo: swingCombo(150, 150, 190), meleeTime: 0.2, meleePush: 380,
  trailWidth: 22, trailColor: '#9d9ca8', trailWisps: 4,
  heavyDamage: 34, heavyRange: 130, heavyArc: 200, heavyTime: 0.45, heavyPush: 760, heavyTrailWidth: 34,
}
const TAIL_BLOW: ItemDef = {
  ...WING, id: 'tailBlow', name: msg("Rabada"), mag: 0, length: 0,
  meleeDamage: 10, meleeRange: 92, meleeArc: 220, combo: swingCombo(220, 220, 260), meleeTime: 0.15, meleePush: 240,
  trailWidth: 26, trailColor: '#fae4c8', trailWisps: 5,
  heavyDamage: 28, heavyRange: 104, heavyArc: 300, heavyTime: 0.36, heavyPush: 520, heavyTrailWidth: 38,
}
// A person's fist (Soco): the empty hand of the class Humano (lib/chicken/humanoid.ts), on the same pattern. Short and
// quick, in narrow arcs; the strong one is a wound-up punch
const PUNCH_BLOW: ItemDef = {
  ...WING, id: 'punchBlow', name: msg("Soco"), mag: 0, length: 0,
  meleeDamage: 9, meleeRange: 84, meleeArc: 110, combo: swingCombo(110, 110, 150), meleeTime: 0.14, meleePush: 300,
  trailWidth: 14, trailColor: '#f6efe2', trailWisps: 3,
  heavyDamage: 26, heavyRange: 96, heavyArc: 150, heavyTime: 0.34, heavyPush: 640, heavyTrailWidth: 24,
}

// Mordida do zumbi: the hordes' own blow, no one's to hold; only its numbers (Mordida) count
const ZOMBIE_BITE: ItemDef = {
  ...WING, id: 'zombieBite', name: msg("Mordida do zumbi"), mag: 0, length: 0,
  biteDamage: 15, bitePush: 240, biteLift: 130, biteStart: 62, biteReach: 90, biteHeight: 120, biteWind: 0.45, biteTime: 0.7, biteStagger: 0.35,
}

// Taco: only for hitting (no shots). A baseball bat: a wide arc, a quick blow, a long reach; a rebate goes off
// faster with a wooden "tok", and its chain keeps the note and only accents it (the neutral taco). Its blows never
// run out (mag 0: since 19/12 it no longer reloads after 8)
const BAT: ItemDef = {
  ...WING, id: 'bat', name: msg("Taco"), family: msg("Taco"), reticle: 'dot', meleeOnly: true, mag: 0, reloadTime: 1.2, autoReload: true, refillTime: 0, refillAmount: 1,
  muzzleX: 0, muzzleY: 0, length: 74, meleeDamage: 22, meleeRange: 70, meleeArc: 150, combo: swingCombo(150, 150, 200),
  meleeTime: 0.16, meleePush: 420, durability: 0, throwDamage: 22, trailWidth: 30, trailWisps: 5,
  gripX: 5, heavyDamage: 40, heavyRange: 75, heavyArc: 170, heavyTime: 0.42, heavyPush: 700, heavyTrailWidth: 40,
  rebateChain: chain(['dynamics', 'accent']), rebateSnap: 25, rebateSnapForce: 0.5, rebateSpeed: 1.6, rebateTok: true,
}

// Bastão Jedi: a staff of light. A metal hilt and a long blade of blue light that hums, longer than the Taco: the
// best item to rebate with (the note goes off faster and is pulled harder toward whoever she aims at). Its blow's
// wedge glows; with no wood, no "tok"
const LIGHTSTAFF: ItemDef = {
  ...BAT, id: 'lightstaff', name: msg("Bastão Jedi"), family: msg("Esportivos"), drawnMode: 'replay', heavyDrawnMode: 'live',
  length: 108, meleeDamage: 28, meleeRange: 70, combo: swingCombo(160, 160, 220), meleeTime: 0.14, meleePush: 460, throwDamage: 26,
  trailWidth: 34, trailColor: '#8fc4ff', trailOpacity: 0.85, trailWisps: 3, glow: '#3d8bff',
  gripX: 4, heavyDamage: 44, heavyRange: 75, heavyArc: 180, heavyTime: 0.38, heavyPush: 760, heavyTrailWidth: 44,
  rebateChain: chain(['dynamics', 'accent']), rebateSnap: 30, rebateSnapForce: 0.65, rebateSpeed: 2, rebateTok: false,
}

// Espada de esgrima: an épée (lib/pigchicken/fencing.ts). Golpe is a quick phrase of thrusts straight along the aim
// (a direct one, a disengage that goes round a parry, a beat of the blade and a long one); Atirar parries, and held
// it lunges. Thin and light: little push, no "tok", and the point does more than the rest of the blade
const thrustStep = (kind: 'thrust' | 'disengage', more: Partial<ComboStep> = {}): ComboStep => ({ ...comboBlow(kind, 0), ...more })
const EPEE: ItemDef = {
  ...BAT, id: 'epee', name: msg("Espada de esgrima"), family: msg("Esportivos"), weight: 1,
  length: 126, meleeDamage: 18, meleeRange: 52, meleeTime: 0.2, meleePush: 180, throwDamage: 18, comboWindow: 0.6,
  combo: [thrustStep('thrust'), thrustStep('disengage', { time: 1.25 }), { ...comboBlow('up', 60), time: 0.75 }, thrustStep('thrust', { time: 1.5, reach: 1.25, cooldown: 0.4 })],
  drawnMinArc: 0,
  trailWidth: 9, trailColor: '#eaf4ff', trailWisps: 1, trailTime: 0.16, trailOpacity: 0.85,
  gripX: 0, staffX: 30, staffY: 18, staffAngle: -14, windX: 8, windY: 6, windAngle: -4,
  heavyDamage: 42, heavyRange: 60, heavyArc: 30, heavyKind: 'thrust', heavyTime: 0.44, heavyPush: 420, heavyCooldown: 0.25, heavyCharge: 0.7, heavyReachMax: 1.25, heavySizeMax: 1,
  heavyTrailWidth: 14, heavyTrailWisps: 2, heavyTrailTime: 0.26,
  rebateChain: chain(['dynamics', 'staccato']), rebateSnap: 20, rebateSnapForce: 0.55, rebateSpeed: 1.5, rebateTok: false,
  fencing: true,
}

// Batuta: a conductor's baton (lib/pigchicken/baton.ts), a magic wand for notes: what touches it is sent where she aims.
// Its blows answer at once like the Bastão Jedi's and beat a waltz's three (down, across, up, the last one the widest);
// it weighs nothing and hurts little
const BATON: ItemDef = {
  ...LIGHTSTAFF, id: 'baton', name: msg("Batuta"), family: msg("Esportivos"), glow: undefined, weight: 1,
  length: 58, meleeDamage: 6, meleeRange: 66, combo: [{ ...comboBlow('down', 120), time: 0.9 }, { ...comboBlow('flat', 130), time: 0.9 }, { ...comboBlow('up', 200), time: 1.2, reach: 1.1 }], meleeTime: 0.13, meleePush: 90, throwDamage: 6,
  trailWidth: 7, trailColor: '#fff3cf', trailWisps: 1, trailTime: 0.22, trailOpacity: 0.7,
  gripX: 0, staffX: 34, staffY: 6, staffAngle: 0, windX: 6, windY: -34, windAngle: -70,
  heavyDamage: 10, heavyRange: 74, heavyArc: 200, heavyTime: 0.3, heavyPush: 140, heavyTrailWidth: 12, heavyTrailWisps: 2,
  rebateChain: [], rebateSnap: 20, rebateSnapForce: 0.5, rebateSpeed: 1.6,
  conducts: true,
}

// Baquetas: a pair of drumsticks (lib/pigchicken/sticks.ts). Atirar knocks them together, with no harm and no wait;
// Golpe is a plain, light blow
const STICKS: ItemDef = {
  ...BAT, id: 'sticks', name: msg("Baquetas"), family: msg("Esportivos"), weight: 1,
  length: 66, meleeDamage: 10, meleeRange: 62, combo: swingCombo(130, 130, 180), meleeTime: 0.14, meleePush: 200, throwDamage: 8,
  trailWidth: 12, trailColor: '#f6e3c0', trailWisps: 2, trailTime: 0.2, trailOpacity: 0.75,
  gripX: 0, staffX: 34, staffY: 12, staffAngle: -90, windX: 4, windY: -34, windAngle: -150, grip2On: true, grip2X: 0, grip2Y: 40,
  rebateChain: chain(['dynamics', 'accent']), rebateSnap: 20, rebateSnapForce: 0.4, rebateSpeed: 1.4,
  taps: true,
}

// Passaguá: a light bird net. It sweeps like any staff and catches living and undead birds and souls; with damage
// set, the same blow hurts and pushes whatever it did not catch.
const PASSAGUA: ItemDef = {
  ...WING, id: 'passagua', name: msg("Passaguá"), family: msg("Esportivos"), reticle: 'dot', meleeOnly: true, mag: 0,
  muzzleX: 0, muzzleY: 0, length: 72, meleeDamage: 0, meleeRange: 66, meleeArc: 150, combo: swingCombo(150, 150, 190),
  meleeTime: 0.22, meleePush: 0, durability: 0, throwDamage: 0, throwMin: 0, throwSpeed: 0,
  trailWidth: 16, trailColor: '#cceef0', trailTime: 0.3, trailWisps: 2, trailOpacity: 0.26,
  gripX: 6, heavyDrawnMode: 'flick', heavyDamage: 0, heavyRange: 70, heavyArc: 170, heavyTime: 0.45, heavyPush: 0, heavyTrailWidth: 20, heavyTrailTime: 0.35, heavyTrailWisps: 2, heavyTrailOpacity: 0.3,
  rebateChain: [], rebateSnap: 0, rebateSnapForce: 0, rebateSpeed: 1, rebateTok: false,
}

// Martelo de Thor: a short, heavy war hammer. Golpe hits and shocks whoever it hits and the ones around; Atirar
// throws it straight and it comes back to her wing. No blows to count: it never runs out
const MJOLNIR: ItemDef = {
  ...BAT, id: 'mjolnir', name: msg("Martelo de Thor"), family: msg("Magia"), mag: 0, refillTime: 0, weight: 0.9,
  length: 48, meleeDamage: 30, meleeRange: 66, meleeArc: 150, combo: swingCombo(150, 150, 200), meleeTime: 0.2, meleePush: 520, throwDamage: 30,
  trailWidth: 34, trailColor: '#bfe6ff', gripX: 6, staffX: 36, staffY: 30, staffAngle: -120,
  shockRange: 170, shockJumps: 3, shockTime: 0.35, shockDamage: 8, shockDrain: 10,
  specialCooldown: 12, specialRange: 260, specialJumps: 6, specialTime: 3, specialDamage: 25, specialKind: 'thunder',
  returnThrow: true, returnDamage: 35, returnRange: 720, returnMin: 0.5, returnSpeed: 1300, returnCharge: 0.8, returnPush: 600, returnCurveMin: 16, returnCurveMax: 70,
}
// Cajado de Odin: a long golden staff. Both its blows shock, further than the hammer's: the quick one (Golpe) a short
// shock, the strong one (Atirar, charged) a longer one that reaches more of them
const ODINSTAFF: ItemDef = {
  ...BAT, id: 'odinstaff', name: msg("Cajado de Odin"), family: msg("Magia"), mag: 0, refillTime: 0,
  length: 90, meleeDamage: 16, meleeRange: 70, meleeArc: 150, combo: swingCombo(150, 150, 200), meleeTime: 0.2, meleePush: 300, throwDamage: 16,
  trailWidth: 26, trailColor: '#ffe9a8', gripX: 34, staffX: 34, staffY: 30, staffAngle: -100,
  heavyDamage: 30, heavyRange: 75, heavyArc: 170, heavyTime: 0.45, heavyPush: 500, heavyTrailWidth: 34,
  shockRange: 220, shockJumps: 4, shockTime: 0.3, shockDamage: 8, shockDrain: 12, heavyShockRange: 340, heavyShockTime: 0.7,
  specialCooldown: 12, specialRange: 420, specialJumps: 10, specialTime: 3.5, specialDamage: 25, specialKind: 'lightning',
  rebateTok: false, rebateSpeed: 1.2,
}
// Boomerang: a light curved blade of wood. Golpe hits with it; Atirar throws it like the hammer, further and in a
// wider curve, with no shock. There are two, one in each wing: the second can leave while the first is still away
const BOOMERANG: ItemDef = {
  ...BAT, id: 'boomerang', name: msg("Boomerang"), family: msg("Esportivos"), mag: 0, refillTime: 0, weight: 1,
  length: 40, meleeDamage: 14, meleeRange: 62, meleeArc: 150, combo: swingCombo(150, 150, 200), meleeTime: 0.16, meleePush: 300, throwDamage: 18,
  trailWidth: 22, trailColor: '#f3dcae', gripX: 4, staffX: 34, staffY: 30, staffAngle: -70,
  rebateTok: true, rebateSpeed: 1.3,
  returnThrow: true, returnDamage: 24, returnRange: 1100, returnMin: 0.5, returnSpeed: 1200, returnCharge: 0.8, returnPush: 380, returnCurveMin: 30, returnCurveMax: 85, returnCount: 2,
}
// Baralho vermelho: a deck of 14 cards (lib/pigchicken/cards.ts). Golpe slaps with the deck; Atirar throws the next
// card to where she aims, where it floats until someone touches it and it bursts, hurting and pushing
const CARDS_RED: ItemDef = {
  ...BAT, id: 'cardsRed', name: msg("Baralho vermelho"), family: msg("Magia"), mag: 0, refillTime: 0, weight: 1,
  length: 22, meleeDamage: 10, meleeRange: 60, meleeArc: 150, combo: swingCombo(150, 150, 200), meleeTime: 0.15, meleePush: 220, throwDamage: 10,
  trailWidth: 18, trailColor: '#ffd9d9', gripX: 0, staffX: 36, staffY: 22, staffAngle: -60,
  rebateTok: false, rebateSpeed: 1.1,
  explodeRadius: 110, explodeDamage: 45, explodePush: 700,
  returnThrow: true, returnRange: 800, returnSpeed: 1100, returnCount: 14,
  deck: true, deckLeash: 1000, deckBig: 2, deckTouch: 26, deckGap: 0.2,
}
// Baralho azul: the same deck in music. Each card keeps the note of the scale she aimed at when she threw it, and
// plays it when it bursts: whoever is around takes harmony instead of damage (and the push)
const CARDS_BLUE: ItemDef = {
  ...CARDS_RED, id: 'cardsBlue', name: msg("Baralho azul"), trailColor: '#d6e6ff',
  explodeRadius: 110, explodeDamage: 40, explodePush: 500,
  instrument: true, voice: 'bells', pitchSet: 'scale', octave: 1, span: 2, noteLen: 0.6, stun: 0.3, turnRate: 0, scales: ['primary'],
}
// Corrente-gancho: an iron shackle on her wrist, a length of chain and a big hook (lib/pigchicken/grapple.ts). Golpe
// swings the hook; Atirar held spins the chain over her head and letting go throws the hook where she aims: it
// latches on a wall, a floor or an object and pulls her to it, or on a character, an enemy or a dummy and pulls it to
// her. Made with the Pig in mind; every class can use it
const HOOK: ItemDef = {
  ...BAT, id: 'hook', name: msg("Corrente-gancho"), family: msg("Esportivos"), mag: 0, refillTime: 0, weight: 0.95,
  length: 70, meleeDamage: 16, meleeRange: 72, meleeArc: 150, combo: swingCombo(150, 150, 200), meleeTime: 0.2, meleePush: 320, throwDamage: 16,
  trailWidth: 22, trailColor: '#d9d7e0', gripX: 0, staffX: 30, staffY: 18, staffAngle: 82, windX: 4, windY: -64, windAngle: -90,
  rebateTok: true, rebateSpeed: 1.2,
  grapple: true, hookRange: 900, hookSpeed: 2400, hookCharge: 0.6, hookPull: 1500, hookPullMin: 0.6, hookDamage: 8, hookTime: 1.5,
}
const PECK: ItemDef = {
  ...WING, id: 'peck', name: msg("Bicada"), family: msg("Sem item"),
  meleeDamage: 12, meleeRange: 85, meleeArc: 160, meleeCooldown: 0.1, meleeTime: 0.16, meleePush: 220,
  chargeTime: 0.12, peckPull: 38,
  rebateChain: [],
}
// the Filhote's empty hand (Atirar or Golpe): a peep that lets out a small note, which flies a little way and gives
// a little harmony (Projétil: Bônus musical por nota, speed, reach, size; Disparo: Cadência)
const PIU: ItemDef = {
  ...PECK, id: 'piu', name: msg("Piu piu"), family: msg("Sem item"),
  rate: 4, damage: 5, speed: 520, range: 240, size: 4, drop: 0, pierce: 0, noteLen: 0.16, voice: 'bird', octave: 1, span: 1,
  meleeDamage: 0, meleePush: 0, meleeCooldown: 0,
}

// ---------- instruments: one per family for now, on its weapon family's sheet ----------
// Instruments with no wear on ordinary blows still absorb bullet damage.
export const INSTRUMENT_GUARD_HP = 100
// Common blow and automatic refill of one note per half second at rest.
const MUSIC_MELEE = { meleeDamage: 10, durability: 0, refillTime: 0.5, throwDamage: 10, recoilPush: 0, trailWidth: 20, trailWisps: 5, scales: ['primary', 'fifths', 'tension', 'spiral', 'harmonic'] as InstrumentScaleId[] }

// ---------- what a stance plays, shared by a class of instruments (lib/pigchicken/stance-dynamics.ts) ----------
type StanceSets = Parameters<typeof defaultStances>[0]
// two hands on the notes, crouched: the aim's note and another one at this interval (degrees) standing still, walking
// and running (`own`: whatever else the pair changes)
const crouchPair = (still: number, walking: number, running: number, own: NonNullable<StanceSets>['crouch'] = {}): NonNullable<StanceSets> => ({
  crouch: { pellets: 2, int2: still, ...own }, crouchWalk: { pellets: 2, int2: walking, ...own }, crouchRun: { pellets: 2, int2: running, ...own },
})
// the left hand, brooding: the aim's note, its octave below and the fifth
const LEFT_HAND = { pellets: 3, int2: -7, int3: 4 }
// gliding, the winds and the bow sway wide and slow; a held note takes it on as she starts to come down
const WIDE_SWAY = { vibratoDepth: 28, vibratoRate: 4 }
// the same dynamic in every stance (the winds whose loudness does not follow the aim and that have a stronger recorded
// layer: Mezzo-forte leaves them between the two instead of always blaring)
const evenStances = (dyn: Dynamic, sets: StanceSets = {}) => withDynamics(defaultStances(sets), Object.fromEntries(STANCES.map(st => [st, dyn])))

// Flautas → pistol: sustained notes change with the scale cell
const FLUTE: ItemDef = {
  ...PISTOL, ...MUSIC_MELEE, id: 'flute', name: msg("Flauta"), family: msg("Flautas"), reticle: 'dot',
  rate: 13, mag: 120, reloadTime: 0.9, speed: 900, damage: 14, size: 10, range: 1000, spreadBase: 1, spreadShot: 1,
  recoilKick: 2, recoilPush: 200, muzzleX: 60, muzzleY: 0, length: 60,
  instrument: true, sustain: true, slideMax: 2, voice: 'flute', vibratoDepth: 10, vibratoDelay: 0.12, pitchSet: 'chord', octave: 1, span: 2, noteLen: 0.22, wave: 7, tremolo: 0.35, volMin: 0.45,
  pivotAt: 'mouth', pivotX: -49, pivotY: 0, handOn: true, handX: 13, handY: 0, backOn: true, backX: -22, backY: 0, wingFlip: true,
  stances: defaultStances({ glide: WIDE_SWAY }),
  throwCharge: 0.3, rebateChain: chain(['octave', 'fixed', 1]),
}
// Palhetas → SMG: holding plays a fast arpeggio of the chord
const SAX: ItemDef = {
  ...SMG, ...MUSIC_MELEE, id: 'sax', name: msg("Sax"), family: msg("Palhetas"), reticle: 'circle',
  rate: 8, burst: 6, mag: 64, speed: 850, damage: 5, size: 9, range: 800,
  recoilKick: 2, recoilPush: 160, weight: 0.75, turnRate: 0, muzzleX: 32, muzzleY: 18, length: 50,
  instrument: true, voice: 'sax', vibratoDepth: 14, vibratoDelay: 0.1, pitchSet: 'chord', octave: 0, span: 1.5, arp: 'updown', noteLen: 0.12, wave: 9, tremolo: 0.5, volMin: 0.5,
  pivotAt: 'mouth', pivotX: -27, pivotY: -52, handOn: true, handX: 0, handY: 12, backOn: true, backX: 2, backY: -15, wingFlip: true,
  // (brooding the low register, an octave under)
  stances: defaultStances({ brood: { octave: -1 }, glide: WIDE_SWAY }),
  rebateChain: chain(['transpose', 'degree', 2]),
}
// Metais → rifle: Atirar held sustains the note, which flies slowly with a trail until let go (Nota sustentada no
// clique); with it off, a phrase of 3 notes per press. Goes through one enemy
const TRUMPET: ItemDef = {
  ...RIFLE, ...MUSIC_MELEE, id: 'trumpet', name: msg("Trompete"), family: msg("Metais"), reticle: 'cross',
  fireMode: 'burst', burst: 3, rate: 9, mag: 48, reloadTime: 0.2, refillTime: 0.25, speed: 1300, damage: 10, size: 10, pierce: 1,
  recoilKick: 3, recoilPush: 260, turnRate: 0, muzzleX: 66, muzzleY: -5, length: 66,
  instrument: true, voice: 'trumpet', vibratoDepth: 9, vibratoDelay: 0.2, pitchSet: 'scale', octave: 0, span: 2, arp: 'phrase', noteLen: 0.12, wave: 4, tremolo: 0.4, volMin: 0.55, sustain: true, legato: true, breath: 12,
  pivotAt: 'mouth', pivotX: -53, pivotY: -7, handOn: true, handX: -4, handY: -12, backOn: true, backX: -23, backY: 7, wingFlip: true,
  // (brooding the pedal notes, an octave under)
  stances: defaultStances({ brood: { octave: -1 } }),
  rebateChain: chain(['voices', 'power']),
}
// Cordas → pump: a guitar's neck on its own scale, the Violão (lib/pigchicken/instrument-scales.ts,
// lib/pigchicken/guitar.ts): how high the aim points picks the string and its reach the fret, in the zone's scale;
// the strings are as far from each other as the Afinação says. What her body is doing says how many notes sound, all
// at the same loudness (every stance plays Forte): standing one, crouched two, brooding three, in the air four picked
// one after the other a sixteenth apart (the Dedilhado; a thirty-second with Correr held), sliding four at once
// The intervals: crouched still a tenth (open and sweet, the fingerstyle one), walking a sixth (two voices moving
// together), running a fifth (the power chord); brooding the open triad, root, fifth and tenth
// chordType: the chord each stance plays on the Violão horizontal (lib/pigchicken/guitar-ring.ts), only the triads,
// the sevenths and the diminished; standing and walking, a note alone; crouched the
// plain minor, and the diminished for the slide, the hardest move
const GUITAR_AIR = { pellets: 4, noteFan: 12, pick: 0.25 }
const GUITAR: ItemDef = {
  ...PUMP, ...MUSIC_MELEE, id: 'guitar', name: msg("Violão"), family: msg("Cordas"), reticle: 'cone',
  rate: 17, burst: 5, mag: 120, reloadTime: 0.2, refillTime: 0.55, refillAmount: 4, pellets: 1, speed: 900, damage: 9, size: 10, range: 850,
  spreadBase: 20, spreadMax: 30, recoilKick: 5, turnRate: 0, muzzleX: 87, muzzleY: 0, length: 87,
  // (the aim's reach picks the fret, so it does not change the loudness)
  instrument: true, voice: 'guitar', pitchSet: 'scale', octave: -1, span: 2, arp: 'off', noteLen: 0.5, wave: 3, strum: 0.05, noteFan: 18, tremolo: 0.45, volMin: 1, volMax: 1,
  // (Nota única: a plucked note a press, ringing by itself like the arpeggiator's. With the Nota sustentada no clique on,
  // it rings while Atirar is held: across the string a tremolo of up to a semitone, another fret on the string tied)
  sustain: false, legato: true, slideMax: 1, chordType: CHORD.one,
  stances: defaultStances({
    run: { chordType: CHORD.seven },
    brood: { pellets: 3, int2: 4, int3: 9, chordType: CHORD.majorSeven },
    crouch: { pellets: 2, int2: 9, chordType: CHORD.minor }, crouchWalk: { pellets: 2, int2: 5, chordType: CHORD.minorSeven }, crouchRun: { pellets: 2, int2: 4, chordType: CHORD.minor },
    glide: { ...GUITAR_AIR, chordType: CHORD.majorSeven }, jump: { ...GUITAR_AIR, chordType: CHORD.major }, fly: { ...GUITAR_AIR, chordType: CHORD.minorSeven },
    slide: { pellets: 4, noteFan: 12, strum: 0, chordType: CHORD.dim },
  }),
  handOn: true, handX: 45, handY: 0, backOn: true, backX: -10, backY: 0,
  scales: ['guitar', 'guitarRing'], rebateChain: chain(['voices', 'triad'], ['arpeggio', 'up', 0.15]),
}
// what the Violão's sheet takes from the code when it was saved before its own scale (a save with no Afinação): the
// scale, the notes of each stance and what the scale needs to play them as they are aimed
const GUITAR_NECK_KEYS = ['scales', 'stances', 'pellets', 'arp', 'pitchSet', 'volMin', 'volMax'] as const
// Cordas graves → pump: the electric bass on the Violão's two necks, with four strings an octave down (E1 A1 D2 G2).
// Each note is a big slow one with a Campo de força (lib/pigchicken/bass-field.ts): it pushes the notes it passes near
// the way it flies. Jumping and flying it plays octaves, gliding a wide vibrato, crouched slap and pop (`slapPop`), brooding the
// palm on the strings (`palmMute`), running the gallop (`gallop`);
// on the horizontal neck the stance's chord comes one note a crotchet, a walking bass
const EBASS_OCTAVES = { pellets: 2, int2: 7, noteFan: 14, strum: 0 }
const EBASS: ItemDef = {
  ...GUITAR, id: 'ebass', name: msg("Baixo elétrico"), family: msg("Cordas graves"),
  rate: 8, mag: 60, speed: 720, damage: 14, size: 14, range: 950, spreadBase: 1, spreadMax: 6, weight: 0.85,
  muzzleX: 98, length: 98, voice: 'ebass', octave: -2, noteLen: 0.7, wave: 2, noteFan: 14, strum: 0.05, tremolo: 0,
  fieldSize: 40,
  stances: defaultStances({
    run: { gallop: 1, chordType: CHORD.seven }, brood: { palmMute: 1, chordType: CHORD.majorSeven },
    crouch: { slapPop: 1, chordType: CHORD.minor }, crouchWalk: { slapPop: 1, chordType: CHORD.minorSeven }, crouchRun: { slapPop: 1, chordType: CHORD.minor },
    glide: { ...WIDE_SWAY, chordType: CHORD.majorSeven }, jump: { ...EBASS_OCTAVES, chordType: CHORD.major }, fly: { ...EBASS_OCTAVES, chordType: CHORD.minorSeven },
    slide: { chordType: CHORD.dim },
  }),
  scales: ['bass', 'bassRing'], rebateChain: chain(['octave', 'fixed', -1]),
}
// Cordas friccionadas → sniper: a held note in a beam; it keeps the enemy still while it plays
const VIOLIN: ItemDef = {
  ...SNIPER, ...MUSIC_MELEE, id: 'violin', name: msg("Violino"), family: msg("Cordas friccionadas"), reticle: 'laser', pathShow: 'off',
  fireMode: 'auto', rate: 1, mag: 8, reloadTime: 1.2, damage: 32, hitscan: false, pierce: 0, range: 1400, scope: false,
  spreadBase: 0, spreadShot: 0, spreadMove: 0, spreadAir: 0, recoilKick: 0, speed: 4000, weight: 0.6, turnRate: 0, muzzleX: 78, muzzleY: 0, length: 78,
  instrument: true, voice: 'violin', vibratoDepth: 12, vibratoDelay: 0.25, pitchSet: 'chord', octave: 0, span: 2, noteLen: 0.5, wave: 0, beam: true, arp: 'slide', stun: 0.4, tremolo: 1, tremoloRange: 2, volMin: 0.3, fretless: true,
  handOn: true, handX: 45, handY: 0, backOn: true, backX: -23, backY: 0,
  stances: defaultStances({ glide: WIDE_SWAY }),
  rebateChain: chain(['gliss', 'up', 3], ['dynamics', 'legato']),
}
// Teclas → launcher: a slow low note that bursts into a chord where it lands, pushing and converting around
const KEYS: ItemDef = {
  ...LAUNCHER, ...MUSIC_MELEE, id: 'keys', name: msg("Teclado"), family: msg("Teclas"), reticle: 'impact',
  rate: 1, burst: 4, chargeTime: 0.25, mag: 66, reloadTime: 1.4, speed: 650, size: 12, explodeRadius: 150, explodeDamage: 45, explodePush: 900, damage: 0, hitscan: true,
  recoilKick: 6, turnRate: 0, muzzleX: 82, muzzleY: -9, length: 82,
  instrument: true, voice: 'keys', pitchSet: 'chord', octave: -1, span: 1.5, noteLen: 0.6, wave: 5, ringNotes: 6, volMin: 0.6,
  // (crouched the right hand's two notes, brooding the left hand's bass, gliding the pedal down)
  stances: defaultStances({ ...crouchPair(2, 5, 7, { noteFan: 10 }), brood: { ...LEFT_HAND, noteFan: 10 }, glide: { noteLen: 1.5 } }),
  handOn: true, handX: 40, handY: -15, backOn: true, backX: -30, backY: -15,
  rebateChain: chain(['voices', 'seventh']),
}
// Percussion fires a musical note with a fuse, then lets out notes in a circle.
const TAMBOURINE: ItemDef = {
  ...GRENADE, ...MUSIC_MELEE, id: 'tambourine', name: msg("Pandeiro"), family: msg("Percussão"), reticle: 'grenade', landShow: 'hold',
  mag: 6, infiniteAmmo: false, fuse: 1.6, range: 3000, explodeRadius: 120, explodeDamage: 20, explodePush: 1000, size: 12, muzzleX: 14, muzzleY: 0, length: 20,
  instrument: true, voice: 'bells', pitchSet: 'chord', octave: 1, span: 1, noteLen: 0.3, wave: 4, ringNotes: 10, volMin: 0.7,
  rebateChain: chain(['ratchet', undefined, 3], ['drum', 'jingle', 1]), rebateSnap: 60, rebateSnapForce: 0.6,
}
// Harpa de Lira (Harpas) → bow: dragging the aim while charging plays an arpeggio (lib/pigchicken/gliss-float.ts); the
// note flies far and precise, as fast as the aim is far from her
const HARP: ItemDef = {
  ...BOW, ...MUSIC_MELEE, id: 'harp', name: msg("Harpa de Lira"), family: msg("Harpas"), reticle: 'bow', archery: false, pivotX: 0,
  mag: 24, damage: 40, size: 12, speed: 1500, drop: 700, muzzleX: 21, muzzleY: -10, length: 30,
  instrument: true, voice: 'harp', pitchSet: 'scale', octave: 0, span: 2, noteLen: 0.6, wave: 3, gliss: true, volMin: 0.3,
  // (the notes of a chord share the one note's harmony; jumping, a quick broken chord)
  stances: defaultStances({
    ...crouchPair(7, 5, 2, { noteFan: 8, damage: 20 }), brood: { ...LEFT_HAND, noteFan: 8, damage: 14 }, jump: { pellets: 4, noteFan: 8, strum: 0.04, damage: 10 },
  }),
  handOn: true, handX: 30, handY: -25, backOn: true, backX: -7, backY: -17,
  rebateChain: chain(['voices', 'triad'], ['arpeggio', 'up', 1]),
}
// Idiofones → pistol: a hangdrum, one struck note per press on its own scale (the hang's ding and rows); the aim
// between its notes slaps it (a percussive hit). Its kind of sound is its voice (Hang clássico, Handpan nitretado,
// Handpan inox)
const HANGDRUM: ItemDef = {
  ...PISTOL, ...MUSIC_MELEE, id: 'hangdrum', name: msg("Hangdrum"), family: msg("Idiofones"), reticle: 'dot',
  rate: 8, mag: 80, reloadTime: 0.9, speed: 800, damage: 14, size: 11, range: 950, spreadBase: 1, spreadShot: 0.5,
  recoilKick: 1, muzzleX: 58, muzzleY: -6, length: 60,
  instrument: true, voice: 'hang', pitchSet: 'scale', octave: 0, span: 2, noteLen: 1.5, wave: 3, volMin: 0.8, volMax: 0.8,
  scales: ['hang'], hangRows: 1, hangNotes: 8, hangNotes2: 7,
  // (crouched both hands strike)
  stances: defaultStances({ ...crouchPair(7, 4, 2, { noteFan: 14 }), glide: { noteLen: 2 } }),
  rebateChain: chain(['echo', 'dotted', 2]),
}
// Flautas → pistol: a triple drone flute ("Flauta tripla"), three pipes blown together. Its own scale (the
// Flauta tripla, lib/pigchicken/instrument-scales.ts): how high the aim points picks the melody's hole and its reach
// how many pipes sound; each press sends one note per pipe sounding, side by side
const TRIPLEFLUTE: ItemDef = {
  ...PISTOL, ...MUSIC_MELEE, id: 'tripleflute', name: msg("Flauta tripla"), family: msg("Flautas"), reticle: 'dot',
  rate: 7, mag: 90, reloadTime: 1, speed: 820, damage: 14, size: 10, range: 1000, spreadBase: 1, spreadShot: 0.6,
  recoilKick: 2, recoilPush: 200, muzzleX: 60, muzzleY: 0, length: 60,
  instrument: true, voice: 'nativeFlute', vibratoDepth: 9, vibratoRate: 4.6, vibratoDelay: 0.3, pitchSet: 'scale', octave: 1, span: 2, noteLen: 0.6, wave: 5, strum: 0, volMin: 0.55,
  pivotAt: 'mouth', pivotX: -49, pivotY: 0, handOn: true, handX: 13, handY: 0, backOn: true, backX: -22, backY: 0, wingFlip: true,
  stances: defaultStances({ glide: { ...WIDE_SWAY, vibratoRate: 3.5 } }),
  scales: ['triple'], throwCharge: 0.3, rebateChain: chain(['voices', 'triad']),
}
// Idiofones → pistol: a marimbula, a thumb piano with wooden tongues over a box: one dry, percussive note per press
// on its own scale (the Marimbula, lib/pigchicken/instrument-scales.ts: its tongues around her, the aim's direction
// picks one)
const MARIMBULA: ItemDef = {
  ...PISTOL, ...MUSIC_MELEE, id: 'marimbula', name: msg("Marimbula"), family: msg("Idiofones"), reticle: 'dot',
  rate: 9, mag: 80, reloadTime: 0.9, speed: 800, damage: 13, size: 10, range: 900, spreadBase: 1, spreadShot: 0.5,
  recoilKick: 1, muzzleX: 40, muzzleY: -4, length: 50,
  instrument: true, voice: 'marimbula', pitchSet: 'scale', octave: 0, span: 2, noteLen: 0.8, wave: 3, volMin: 0.8, volMax: 0.8,
  stances: defaultStances({ ...crouchPair(7, 4, 2, { noteFan: 14 }), glide: { noteLen: 1.6 } }),
  scales: ['marimbula'], rebateChain: chain(['echo', 'dotted', 2]),
}
// Metais → rifle: a French horn, the orchestra's round, dark brass. Like the Trompete, Atirar held sustains the note,
// which flies slowly with a trail until let go (Nota sustentada no clique); one long note per press without it. Its
// voice is a recorded horn in three layers (lib/pigchicken/wind-play.ts). Held at the mouth, the wing on the valves' levers and the
// back wing under the coil
const HORN: ItemDef = {
  ...RIFLE, ...MUSIC_MELEE, id: 'horn', name: msg("Trompa"), family: msg("Metais"), reticle: 'cross',
  fireMode: 'semi', rate: 6, mag: 40, reloadTime: 0.3, refillTime: 0.35, speed: 1100, damage: 14, size: 12, pierce: 1, range: 1400,
  recoilKick: 2, recoilPush: 200, turnRate: 0, muzzleX: 60, muzzleY: 2, length: 62,
  instrument: true, voice: 'horn', vibratoDepth: 5, vibratoDelay: 0.35, pitchSet: 'scale', octave: 0, span: 1.5, arp: 'off', noteLen: 0.4, wave: 4, tremolo: 0.25, volMin: 0.5, sustain: true, legato: true, breath: 14,
  pivotAt: 'mouth', pivotX: -52, pivotY: -6, handOn: true, handX: -9, handY: -14, backOn: true, backX: -4, backY: 18, wingFlip: true,
  stances: defaultStances({ brood: { octave: -1 } }),
  rebateChain: chain(['counter', 'sixths', -1]),
}
// Cordas → pump: a balalaika, the Russian triangle of three strings, two of them tuned alike. A press is one
// rasgueado: the aim's note on the top string and the two open strings on the zone's fifth (Bordão); Atirar held
// strums on, down and up by turns (Tremolo de rasgueado) in sextuplets of the zone's beat (twice as fast running),
// thirty-seconds flying and in the slide. A narrow fan
const BALALAIKA: ItemDef = {
  ...PUMP, ...MUSIC_MELEE, id: 'balalaika', name: msg("Balalaika"), family: msg("Cordas"), reticle: 'cone',
  rate: 10, mag: 120, reloadTime: 0.2, refillTime: 0.5, refillAmount: 4, pellets: 3, speed: 950, damage: 6, size: 9, range: 800,
  spreadBase: 8, spreadMax: 12, recoilKick: 3, turnRate: 0, muzzleX: 74, muzzleY: 0, length: 76,
  instrument: true, voice: 'balalaika', pitchSet: 'scale', octave: 1, span: 1.5, noteLen: 0.3, wave: 3, strum: 0.016, noteFan: 10, drone: true, strumRoll: true, arpBeat: 6, tremolo: 0.3, volMin: 0.5,
  // (crouched the melody with a sixth, a third or a fifth over the open string, strummed slowly; brooding the triad over
  // it; dry in the slide; the tremolo
  // faster flying and in the slide; running doubles it as it does every arpeggiator)
  stances: defaultStances({
    brood: { pellets: 4, int2: 2, int3: 4 }, crouch: { int2: 5, strum: 0.06 }, crouchWalk: { int2: 2 }, crouchRun: { int2: 4 },
    fly: { arpBeat: 8 }, slide: { strum: 0.004, arpBeat: 8 },
  }),
  handOn: true, handX: 40, handY: 0, backOn: true, backX: -14, backY: 0,
  rebateChain: chain(['voices', 'triad'], ['arpeggio', 'down', 0.08]),
}
// the woodwinds of the orchestra (Palhetas, rifle's sheet like the Trompa): Atirar held sustains the note (Nota sustentada
// no clique) and the aim's reach changes register (the Registros scale: lib/pigchicken/instrument-scales.ts); their
// voices are recordings in three layers (lib/pigchicken/wind-play.ts). Held at the mouth, the wing on the keys
const WOODWIND = {
  ...RIFLE, ...MUSIC_MELEE, reticle: 'cross' as Reticle, fireMode: 'semi' as FireMode, rate: 6, mag: 40, reloadTime: 0.3, refillTime: 0.35, turnRate: 0,
  instrument: true, pitchSet: 'scale' as PitchSet, octave: 0, span: 1, arp: 'off' as Arp, noteLen: 0.35, wave: 4, tremolo: 0.2,
  sustain: true, legato: true, scales: ['registers'] as InstrumentScaleId[], pivotAt: 'mouth' as PivotPart, handOn: true, backOn: true, wingFlip: true,
}
// Fagote: the bassoon, the bass of the woodwinds, known for its bouncing staccato and its big leaps: a short press is
// staccato, holding a long note; two registers an octave apart, a slide of only half a semitone, an octave under
// the Trompa. Heavy notes, a little slower and bigger
const BASSOON: ItemDef = {
  ...WOODWIND, id: 'bassoon', name: msg("Fagote"), family: msg("Palhetas duplas"),
  speed: 950, damage: 15, size: 13, pierce: 1, range: 1300, recoilKick: 2, recoilPush: 180, muzzleX: 62, muzzleY: -3, length: 66,
  voice: 'bassoon', vibratoDepth: 5, vibratoDelay: 0.3, octave: -1, volMin: 0.5, breath: 12, slideMax: 0.5, registerBands: 2, registerJump: 12,
  pivotX: -52, pivotY: -12, handX: 10, handY: -3, backX: -24, backY: 6,
  stances: defaultStances({ brood: { octave: -2 }, glide: WIDE_SWAY }), rebateChain: chain(['octave', 'fixed', 1]),
}
// Oboé: a double reed with a nasal sound that cuts through the orchestra; it sings slow melodies on very little air
// and cannot whisper. An octave over the centre, two registers, a
// vibrato that comes in late and grows on the long note; the longest breath of all. Its notes fly fast and go through
// two enemies
const OBOE: ItemDef = {
  ...WOODWIND, id: 'oboe', name: msg("Oboé"), family: msg("Palhetas duplas"),
  speed: 1250, damage: 12, size: 10, pierce: 2, range: 1500, recoilKick: 1, recoilPush: 120, muzzleX: 58, muzzleY: 0, length: 60,
  voice: 'oboe', vibratoDepth: 12, vibratoDelay: 0.4, octave: 1, volMin: 0.6, breath: 20, slideMax: 0.5, registerBands: 2, registerJump: 12,
  pivotX: -50, pivotY: 0, handX: 14, handY: 0, backX: -16, backY: 2,
  stances: defaultStances({ brood: { octave: 0 }, glide: WIDE_SWAY }), rebateChain: chain(['transpose', 'degree', 2]),
}
// Clarinete: a single reed, the widest dynamics of the winds (from almost nothing to a shout) and three registers of
// very different colours: it overblows to its odd harmonics, so the second band is an octave and a fifth over the
// first and the third a sixth more. The orchestra's famous glissando: a slide of 3 semitones. A straight tone, no
// vibrato, as it is played in the orchestra
const CLARINET: ItemDef = {
  ...WOODWIND, id: 'clarinet', name: msg("Clarinete"), family: msg("Palhetas"),
  speed: 1100, damage: 13, size: 11, pierce: 1, range: 1400, recoilKick: 2, recoilPush: 140, muzzleX: 60, muzzleY: 0, length: 62,
  voice: 'clarinet', vibratoDepth: 0, octave: 0, volMin: 0.3, breath: 16, slideMax: 3, registerBands: 3, registerJump: 19, registerJump2: 9,
  pivotX: -50, pivotY: 0, handX: 12, handY: 0, backX: -18, backY: 2,
  stances: defaultStances({ brood: { octave: -1 }, glide: WIDE_SWAY }), rebateChain: chain(['gliss', 'up', 3]),
}
// Palhetas livres → pistol: a ten-hole diatonic harmonica (a Special 20 in C, tuned to the zone's tonic) on its own
// scale, the Gaita (lib/pigchicken/instrument-scales.ts): how high the aim points picks the hole, its reach the breath
// (far she blows the zone's tonic chord, near she draws the scale's other notes). Atirar held sustains the note with
// the Ligadura (Nota sustentada no clique); a held draw note bends only down, up to a whole tone. Blowing spends the
// breath (Fôlego) and pushes her back in the air, drawing gives it back and pulls her forward. Brooding three
// neighbouring holes sound at once, crouched two (the train's chords). Its voice is a recorded harmonica in two layers
// (lib/pigchicken/wind-play.ts). Cupped in both wings at her mouth
const HARMONICA: ItemDef = {
  ...PISTOL, ...MUSIC_MELEE, id: 'harmonica', name: msg("Harmônica"), family: msg("Palhetas livres"), reticle: 'dot',
  fireMode: 'semi', rate: 8, mag: 40, reloadTime: 0.4, refillTime: 0.35, speed: 900, damage: 12, size: 10, range: 1000, spreadBase: 1, spreadShot: 0.5,
  recoilKick: 1, recoilPush: 120, muzzleX: 17, muzzleY: 0, length: 20,
  instrument: true, voice: 'harmonica', vibratoDepth: 0, vibratoDelay: 0.4, pitchSet: 'scale', octave: 0, span: 2, arp: 'off', noteLen: 0.3, wave: 4, tremolo: 0.25, volMin: 1, volMax: 1,
  sustain: true, legato: true, breath: 10, slideMax: 2, strum: 0, noteFan: 12,
  stances: defaultStances({ brood: { pellets: 3 }, crouch: { pellets: 2 }, glide: WIDE_SWAY }),
  pivotAt: 'mouth', pivotX: -15, pivotY: 0, handOn: true, handX: 2, handY: 4, backOn: true, backX: -6, backY: 5, wingFlip: true,
  scales: ['harmonica'], throwCharge: 0.3, rebateChain: chain(['voices', 'triad']),
}
// Metais → rifle: the Didgeridoo (the Yolŋu's yidaki), a long eucalyptus tube played with the lips: one note, the
// drone, on the zone's tonic (A1 to G♯2: octave −2, Transposição +3), on its own scale, the Didgeridoo
// (lib/pigchicken/instrument-scales.ts, lib/pigchicken/didgeridoo.ts). Atirar held keeps the drone and nothing starts
// it again: the aim only shapes it (far from her the mouth brings out one of its harmonics, near she sings into the
// tube), and each cell the aim goes into sends a small note of its own. Respiração circular: a breath in (Recarregar,
// or by herself out of air) does not stop it. Correr held blows the toot (Toot: the 1st) instead of the drone, which
// comes back tied when Correr is let go. Its voice is a recorded didgeridoo in three layers (lib/pigchicken/wind-play.ts) with the mouth over
// it; its Golpe barks. Held at the mouth, the wing half way along the tube
const DIDGERIDOO: ItemDef = {
  ...RIFLE, ...MUSIC_MELEE, id: 'didgeridoo', name: msg("Didgeridoo"), family: msg("Metais"), reticle: 'cross',
  fireMode: 'semi', rate: 8, mag: 32, reloadTime: 0.5, refillTime: 0.35, speed: 600, damage: 18, size: 20, pierce: 2, range: 1100,
  recoilKick: 2, recoilPush: 240, turnRate: 0, muzzleX: 84, muzzleY: 0, length: 86,
  instrument: true, voice: 'didgeridoo', vibratoDepth: 0, vibratoDelay: 0.4, pitchSet: 'scale', octave: -2, transpose: 3, span: 1, arp: 'off', noteLen: 0.4, wave: 3, tremolo: 0, volMin: 1, volMax: 1,
  sustain: true, legato: true, breath: 12, slideMax: 0, circular: true, toot: 1,
  pivotAt: 'mouth', pivotX: -84, pivotY: 0, handOn: true, handX: -24, handY: 3, backOn: false, wingFlip: true,
  stances: evenStances('mf'),
  scales: ['didge'], rebateChain: chain(['octave', 'fixed', 1]),
}
// Cordas → pistol: a harpejji, the tapping board (parallel strings a whole tone apart over frets a semitone apart) on
// its own scale, the Harpejji (lib/pigchicken/instrument-scales.ts, lib/pigchicken/harpejji.ts), as the U12 has it:
// the real notes from C2, a fan per string on each side of her like the Violão's; the aim's direction picks the string
// and its reach the fret. Atirar taps the note and holds it (Nota sustentada no clique); held, the aim going along the
// string ties the next fret's note to it (Ligadura: a hammer-on, a pull-off), another string is tapped anew, and the
// aim moving across the string bends the note up or down a semitone (Slide máximo). Brooding three notes sound from
// the cell aimed at, its third and its seventh (a jazz shell), crouched two, a sixth apart (a third walking, a fifth
// running); jumping and in the slide a chord of four, flying and gliding both hands: the note and its octave below. Every cell plays its
// own note in every stance (Notas cromáticas: a chromatic instrument). An electric string's long clean ring. Held flat
// in front of her, both wings tapping on it
const HARPEJJI: ItemDef = {
  ...PISTOL, ...MUSIC_MELEE, id: 'harpejji', name: msg("Harpejji"), family: msg("Cordas"), reticle: 'dot',
  fireMode: 'semi', rate: 10, mag: 80, reloadTime: 0.3, refillTime: 0.25, speed: 900, damage: 12, size: 10, range: 1000, spreadBase: 1, spreadShot: 0.5,
  recoilKick: 1, muzzleX: 76, muzzleY: 0, length: 78,
  instrument: true, voice: 'harpejji', vibratoDepth: 0, vibratoDelay: 0.4, pitchSet: 'scale', octave: 0, span: 2, arp: 'off', noteLen: 1.5, wave: 3, tremolo: 0, volMin: 1, volMax: 1,
  sustain: true, legato: true, slideMax: 1,
  strum: 0.05, noteFan: 18,
  chromatic: 1, stances: defaultStances({
    brood: { pellets: 3, int2: 2, int3: 6 }, ...crouchPair(5, 2, 4), jump: { pellets: 4, noteFan: 12 },
    fly: { pellets: 2, int2: -7 }, glide: { pellets: 2, int2: -7 }, slide: { pellets: 4, noteFan: 12, strum: 0 },
  }),
  handOn: true, handX: 46, handY: 0, backOn: true, backX: 10, backY: 0,
  scales: ['harpejji'], throwCharge: 0.3, rebateChain: chain(['voices', 'triad']),
}
// Sintetizadores → pistol: a pocket synth held in both wings. On it what her body is doing shapes the sound instead of
// its loudness (every stance plays Forte: lib/pigchicken/stance-dynamics.ts): its table changes the Synth's numbers
// (lib/pigchicken/hand-synth.ts). Brooding the filter is nearly shut over the lower square; crouched it is dark and
// resonant, and moving crouched the LFO opens and closes it (the wah, faster running); standing still is the item's
// own sound; walking and running open the filter and bring the LFO in; jumping snaps (the envelope); gliding and
// flying spread the oscillators into the echo; the slide is everything open through the drive. Atirar held sustains
// the note with the Ligadura (Nota sustentada no clique), and a held note follows her from one stance to the next
const SYNTH_STANCES: Partial<Record<Stance, Partial<SynthNumbers>>> = {
  brood: { synthCutoff: 12, synthReso: 10, synthEnv: 0, synthSub: 70, synthDelay: 0 },
  crouch: { synthCutoff: 22, synthReso: 60, synthEnv: 10, synthSub: 50 },
  crouchWalk: { synthCutoff: 25, synthReso: 65, synthEnv: 10, synthLfoDepth: 35, synthLfoRate: 2, synthSub: 50 },
  crouchRun: { synthCutoff: 25, synthReso: 70, synthEnv: 10, synthLfoDepth: 50, synthLfoRate: 4, synthSub: 50 },
  glide: { synthCutoff: 45, synthEnv: 0, synthDetune: 18, synthDelay: 55 },
  walk: { synthCutoff: 60, synthLfoDepth: 12, synthLfoRate: 1 },
  run: { synthCutoff: 70, synthReso: 35, synthLfoDepth: 30, synthLfoRate: 4 },
  jump: { synthCutoff: 80, synthReso: 55, synthEnv: 70 },
  fly: { synthCutoff: 90, synthLfoDepth: 10, synthDetune: 28, synthDelay: 40 },
  slide: { synthCutoff: 100, synthReso: 45, synthLfoDepth: 40, synthLfoRate: 8, synthDetune: 35, synthDrive: 70 },
}
const HANDSYNTH: ItemDef = {
  ...PISTOL, ...MUSIC_MELEE, id: 'handsynth', name: msg("Synth de mão"), family: msg("Sintetizadores"), reticle: 'dot',
  fireMode: 'semi', rate: 8, mag: 48, reloadTime: 0.4, refillTime: 0.3, speed: 950, damage: 12, size: 10, range: 1000, spreadBase: 1, spreadShot: 0.5,
  recoilKick: 1, artScale: 1.6, muzzleX: 30, muzzleY: -2, length: 34,
  instrument: true, voice: 'handSynth', vibratoDepth: 0, vibratoDelay: 0.2, pitchSet: 'scale', octave: 0, span: 2, arp: 'off', noteLen: 0.3, wave: 6, tremolo: 0.3, volMin: 1, volMax: 1,
  sustain: true, legato: true, breath: 0, slideMax: 2,
  stances: defaultStances(SYNTH_STANCES),
  handOn: true, handX: 20, handY: 3, backOn: true, backX: -20, backY: 3,
  throwCharge: 0.3, rebateChain: chain(['echo', 'dotted', 2]),
}
// a stance table with some of its dynamics set (the others the general rule's)
function withDynamics(t: StanceTable, dyn: Partial<Record<Stance, Dynamic>>): StanceTable {
  for (const st of STANCES) if (dyn[st]) t[st].dyn = dyn[st]!
  return t
}
// Metais → rifle, the tubas: the orchestra's and the band's lowest brass, three items on one mould. All of them hold
// the note (Nota sustentada no clique), recorded in three layers (lib/pigchicken/wind-play.ts), with a big note in
// flight and short breath (Fôlego): a tuba asks for a lot of air. Each has its own look, sound and way:
const TUBA: ItemDef = {
  ...RIFLE, ...MUSIC_MELEE, id: 'iberian', name: msg("Tuba Iberian"), family: msg("Metais"), reticle: 'cross',
  fireMode: 'semi', rate: 4, mag: 32, reloadTime: 0.45, refillTime: 0.4, speed: 800, damage: 18, size: 16, pierce: 1, range: 1200,
  recoilKick: 3, recoilPush: 280, turnRate: 0, muzzleX: 35, muzzleY: -50, length: 60,
  instrument: true, voice: 'tubaC', vibratoDepth: 0, vibratoDelay: 0.4, pitchSet: 'scale', octave: -2, span: 1.5, arp: 'off', noteLen: 0.5, wave: 3, tremolo: 0.2, volMin: 0.5,
  sustain: true, legato: false, breath: 8, slideMax: 1,
  pivotAt: 'mouth', pivotX: -40, pivotY: -6, handOn: true, handX: 6, handY: 0, backOn: true, backX: 20, backY: 34, wingFlip: true,
  rebateChain: chain(['octave', 'fixed', -1]),
}
//   the Iberian (a C contrabass tuba with rotary valves): the weight. The game's lowest note, two octaves under the
//   Trompete; in flight the biggest and slowest, going through two enemies. No Ligadura: every note its own attack,
//   like a bass line. A big tuba, bell up
const IBERIAN: ItemDef = {
  ...TUBA, id: 'iberian',
  speed: 650, size: 20, pierce: 2, damage: 20, breath: 8, recoilPush: 320,
}
//   the Elgar (an English compensated E♭ bass tuba with piston valves): the agility. A fourth over the Iberian,
//   tied notes (Ligadura) and a slide of a semitone, a faster note, the brass band's vibrato. A compact tuba, bell up
const ELGAR: ItemDef = {
  ...TUBA, id: 'elgar', name: msg("Tuba Elgar"), voice: 'tubaEb', transpose: 5, span: 2,
  rate: 6, speed: 1050, size: 14, damage: 14, legato: true, slideMax: 1, vibratoDepth: 10, vibratoDelay: 0.3, breath: 10, recoilPush: 220,
  muzzleX: 27, muzzleY: -39, length: 48, pivotX: -32, pivotY: -5, handX: 5, handY: -6, backX: 16, backY: 26,
}
//   the Cimbasso (a B♭ contrabass trombone with valves): the edge. A thin, straight, fast note that harmonizes more;
//   brooding it goes an octave down, and flying and in the slide each note harmonizes more (the stance table). A trombone's look, the bell pointing forward
const CIMBASSO: ItemDef = {
  ...TUBA, id: 'cimbasso', name: msg("Cimbasso"), voice: 'cimbasso', octave: -1, transpose: -2, span: 2,
  rate: 6, speed: 1700, size: 6, damage: 24, pierce: 1, wave: 0, legato: true, slideMax: 1, breath: 6, recoilPush: 280,
  muzzleX: 89, muzzleY: -3, length: 90, pivotX: -46, pivotY: -6, handX: 15, handY: 9, backX: -14, backY: 4,
  stances: defaultStances({ brood: { octave: -2 }, fly: { damage: 30 }, slide: { damage: 34 } }),
  rebateChain: chain(['transpose', 'degree', -2]),
}
// Metais → rifle, the Trombone de vara: the brass with a slide (lib/pigchicken/trombone.ts, the Vara scale). The aim is
// the slide: how high it points picks the partial (the lips), its reach the slide's position (near her the 1st, far
// the 7th, a tritone lower), the pitch following it with no steps. Atirar held holds the note (Nota sustentada no
// clique, tied with the Ligadura): the slide along a band glides it (the glissando, its note in flight curving with
// it), fast it is tongued (the new note clean where the slide stops), another band is the lips going to another
// partial. Correr held is the Gatilho em Fá (a fourth lower, the slide shorter); crouching shuts the plunger mute
// (Surdina desentupidor), standing up opens it. Letting go with the slide going out fast makes the note fall, coming
// in fast rise (the doit). The Golpe throws the slide out (a long blow with a “uá” going down). Recorded tenor
// trombone, the zone's scale only (Notas cromáticas off), as loud wherever she aims (the aim's distance is the slide)
const TROMBONE: ItemDef = {
  ...RIFLE, ...MUSIC_MELEE, id: 'trombone', name: msg("Trombone de vara"), family: msg("Metais"), reticle: 'cross',
  fireMode: 'semi', rate: 6, mag: 32, reloadTime: 0.35, refillTime: 0.35, speed: 1000, damage: 16, size: 12, pierce: 1, range: 1200,
  recoilKick: 2, recoilPush: 200, turnRate: 0, muzzleX: 30, muzzleY: -8, length: 96,
  instrument: true, voice: 'trombone', vibratoDepth: 0, vibratoDelay: 0.4, pitchSet: 'scale', octave: -1, span: 2, arp: 'off', noteLen: 0.45, wave: 3, tremolo: 0, volMin: 1, volMax: 1,
  sustain: true, legato: true, breath: 10, slideMax: 0, chromatic: 0, scales: ['slide'],
  slideSnap: 60, tongue: 12, valve1: 5, valve2: 0, slideBb: false, plunger: true, stances: evenStances('mf'),
  meleeDamage: 14, meleeRange: 150, meleeTime: 0.22,
  pivotAt: 'mouth', pivotX: -46, pivotY: 0, handOn: true, handX: 24, handY: 4, backOn: true, backX: -33, backY: -6,
  rebateChain: chain(['transpose', 'degree', -2]),
}
// the Trombone baixo: the same slide and tuning with the bigger bore and two valves (Correr held the F valve, Correr
// held crouching both, down to D): the lowest notes a slide has. A bigger, slower note, short breath. No plunger (the
// crouch is the second valve). The bass trombone's recordings (the Cimbasso's bank)
const BASSTROMBONE: ItemDef = {
  ...TROMBONE, id: 'basstrombone', name: msg("Trombone baixo"), voice: 'bassTrombone',
  rate: 5, speed: 800, damage: 20, size: 18, recoilPush: 280, breath: 8, tongue: 10, valve1: 5, valve2: 3, plunger: false,
  meleeDamage: 16, meleeRange: 160, muzzleX: 32, muzzleY: -9, length: 100,
}
// Metais → pump: the Vuvuzela, the stadium's plastic horn of one note. Atirar held sustains it (Nota sustentada no
// clique) on one note only, the zone's tonic (Nota única), blown in a short wide cone that freezes whoever it hits;
// each one born a hair out of tune, so several together sound like a stadium. Flying and in the slide it is blown up an
// octave. Synthesized voice
const VUVUZELA: ItemDef = {
  ...PUMP, ...MUSIC_MELEE, id: 'vuvuzela', name: msg("Vuvuzela"), family: msg("Metais"), reticle: 'cone',
  fireMode: 'semi', rate: 4, mag: 32, reloadTime: 0.4, refillTime: 0.4, refillAmount: 1, pellets: 4, speed: 700, damage: 5, size: 8, range: 420,
  spreadBase: 34, spreadMax: 40, recoilKick: 3, recoilPush: 300, turnRate: 0, muzzleX: 70, muzzleY: 0, length: 72,
  instrument: true, voice: 'vuvuzela', pitchSet: 'scale', octave: 0, span: 1, arp: 'off', noteLen: 0.4, wave: 2, stun: 0.6, volMin: 1, volMax: 1,
  sustain: true, legato: true, breath: 6, slideMax: 0.5, tonicOnly: true, outTune: 30,
  stances: defaultStances({ fly: { octave: 1 }, slide: { octave: 1 } }),
  pivotAt: 'mouth', pivotX: -70, pivotY: 0, handOn: true, handX: -20, handY: 2, backOn: false, wingFlip: true,
  scales: ['primary'], rebateChain: chain(['octave', 'fixed', 1]),
}
// Harpa (Harpas, instrumento fixo: lib/pigchicken/fixed-instruments.ts): a pedal harp standing in the Pátio. Nobody
// carries it: a player sits at it and plays its strings (the Cordas soltas, its only scale). The pistol's sheet only
// for the notes that fly off the strings; no magazine, no reload, no blow
const PEDALHARP: ItemDef = {
  ...PISTOL, ...MUSIC_MELEE, id: 'pedalharp', name: msg("Harpa"), family: msg("Harpas"), reticle: 'dot',
  mag: 0, speed: 700, damage: 14, size: 11, range: 950, recoilKick: 0, recoilPush: 0, muzzleX: 0, muzzleY: 0, length: 0,
  instrument: true, voice: 'pedalHarp', pitchSet: 'scale', octave: 0, span: 2, noteLen: 1.5, wave: 3, volMin: 0.5, volMax: 1, quantize: false,
  scales: ['strings'], handOn: false, backOn: false,
}
// Bateria (Baterias, instrumento fixo): an acoustic drum kit standing in the Pátio, played sitting on its throne on
// the scale Bateria (lib/pigchicken/drum-kit.ts). Each hit sends a batida flying; no magazine, no reload, no blow
const DRUMKIT: ItemDef = {
  ...PISTOL, ...MUSIC_MELEE, id: 'drumkit', name: msg("Bateria"), family: msg("Baterias"), reticle: 'dot',
  mag: 0, speed: 700, damage: 10, size: 11, range: 800, recoilKick: 0, recoilPush: 0, muzzleX: 0, muzzleY: 0, length: 0,
  instrument: true, voice: 'kit', pitchSet: 'scale', octave: 0, span: 2, noteLen: 0.3, wave: 2, volMin: 1, volMax: 1, quantize: false,
  scales: ['drums'], handOn: false, backOn: false,
}
// Piano de cauda (Teclas, instrumento fixo): a grand piano standing in the Pátio, played sitting at its bench on the
// Estrela (lib/pigchicken/star-grid.ts, its default scale). Its loudness is the dynamic of the binds held
// (lib/pigchicken/star-play.ts), not the aim's distance. The notes fly off like the Harpa's; no magazine, no reload,
// no blow. The keys outside the zone's scale play their own note only with Chocar held (Notas cromáticas); in the
// other stances they play the scale's nearest note
const GRANDPIANO: ItemDef = {
  ...PISTOL, ...MUSIC_MELEE, id: 'grandpiano', name: msg("Piano de cauda"), family: msg("Teclas"), reticle: 'dot',
  mag: 0, speed: 700, damage: 12, size: 11, range: 900, recoilKick: 0, recoilPush: 0, muzzleX: 0, muzzleY: 0, length: 0,
  instrument: true, voice: 'grandPiano', pitchSet: 'scale', octave: 0, span: 2, noteLen: 1.5, wave: 3, volMin: 1, volMax: 1, quantize: false,
  scales: ['star'], handOn: false, backOn: false,
  chromatic: 0, stances: defaultStances({ brood: { chromatic: 1 } }),
}
// Clavemusicum (Teclas, instrumento fixo): a harpsichord with 31 keys an octave standing in the Pátio (after Vito
// Trasuntino's Clavemusicum Omnitonum, Venice, 1606), played sitting on its own scale (lib/pigchicken/clave.ts).
// The movement binds say her stance and the stance the chord on the key aimed at. To change a chord, change it here
// (CHORD of lib/pigchicken/guitar-ring.ts) or in Itens → Dinâmica pelo estado. A quill plucks the string: every stance
// is as loud. It fires like the Violão (a note a press, the aim dragged into another key plays it), with no magazine
const CLAVEMUSICUM: ItemDef = {
  ...PISTOL, ...MUSIC_MELEE, id: 'clavemusicum', name: 'Clavemusicum', family: msg("Teclas"), reticle: 'dot',
  rate: 17, mag: 1, infiniteAmmo: true, speed: 700, damage: 12, size: 11, range: 900, spreadBase: 0, spreadMax: 0, recoilKick: 0, recoilPush: 0, muzzleX: 0, muzzleY: 0, length: 0,
  instrument: true, voice: 'harpsichord', pitchSet: 'scale', octave: 0, span: 2, noteLen: 1.2, wave: 3, volMin: 1, volMax: 1, quantize: false, tremolo: 0,
  arp: 'off', chordType: CHORD.one,
  stances: defaultStances({
    jump: { chordType: CHORD.major }, run: { chordType: CHORD.sevenH },
    crouch: { chordType: CHORD.minor }, crouchRun: { chordType: CHORD.subminor }, crouchWalk: { chordType: CHORD.subminorSeven },
    fly: { chordType: CHORD.neutralSeven }, glide: { chordType: CHORD.majorSeven }, brood: { chordType: CHORD.nineH }, slide: { chordType: CHORD.dim31 },
  }),
  scales: ['clave'], handOn: false, backOn: false,
}

// ---------- consumables (special abilities): Fire uses a dose and puts an effect on her for a while ----------
const CONSUMABLE = {
  ...WING, reticle: 'dot' as Reticle, fireMode: 'semi' as FireMode, rate: 2, mag: 1, reloadTime: 0.2, autoReload: false,
  meleeDamage: 4, meleeRange: 70, durability: 0, throwDamage: 4, throwMin: 330, throwSpeed: 900, throwCharge: 0.8,
  muzzleX: 10, muzzleY: -6, length: 0, consumable: true,
  rebateChain: [] as Transform[],
}
// Bear Gummy (id maryjane): a red gummy bear. The buddha state: a third faster, and every start is slow at first and fast at the end
const MARYJANE: ItemDef = {
  ...CONSUMABLE, id: 'maryjane', name: msg("Bear Gummy"), family: msg("Habilidades especiais"),
  effectTime: 15, effectSpeed: 1.33, effectAccel: 1, effectCurve: 'superIn', effectRamp: 0.6, effectLook: 'buddha',
}
// Cok: a little glass bottle of soda. The opposite: slower in the end, but quicker off the mark
const COK: ItemDef = {
  ...CONSUMABLE, id: 'cok', name: msg("Cok"), family: msg("Habilidades especiais"),
  consumeKind: 'liquid',
  effectTime: 15, effectSpeed: 0.78, effectAccel: 1.33, effectCurve: 'linear', effectRamp: 0.5, effectLook: 'fizz',
}
// Chave: opens a Baú that asks for one (lib/pigchicken/chests.ts); kept in a stack like the consumables, but Atirar
// does nothing with it
const KEY: ItemDef = {
  ...CONSUMABLE, id: 'key', name: msg("Chave"), family: msg("Chaves"),
}
// The Grade de blocos' own items (lib/pigchicken/mine-round.ts), kept in stacks like the keys; Atirar does nothing
// with the key, and with the bomb it installs it. Chave dourada: disarms the bomb of a closed block, from inside it.
// Bomba: a disarmed bomb taken out of its block, which whoever is on the closed side installs in an open one.
const GOLD_KEY: ItemDef = { ...CONSUMABLE, id: 'goldkey', name: msg('Chave dourada'), family: msg('Grade de blocos') }
const MINE_BOMB: ItemDef = { ...CONSUMABLE, id: 'minebomb', name: msg('Bomba'), family: msg('Grade de blocos') }
// Chave de ouro: the prize of a match won at a Mesa de chickenchess (lib/pigchicken/chess-table.ts); kept in a stack,
// Atirar does nothing with it and it opens no Baú
const CHESS_KEY: ItemDef = { ...CONSUMABLE, id: 'chesskey', name: msg('Chave de ouro'), family: msg('Chaves') }
// Piks: the Pátio's money (lib/pigchicken/piks.ts). Never carried in the inventory: what is picked goes into the
// player's money bag. Lying in the world it is a pile of bills, and its `ammo` is what the pile is worth
const PIKS: ItemDef = { ...CONSUMABLE, consumable: false, id: 'piks', name: msg('Piks'), family: msg('Dinheiro'), mag: 0 }
// Ovo de ouro: like the Piks, never in the inventory: what is picked goes into the player's cesto de ovos (its `ammo`
// is how many eggs lie there). The ones of the chickenchess matches too
const GOLD_EGG: ItemDef = { ...PIKS, id: 'goldegg', name: msg('Ovo de ouro') }

// ---------- Gaiolas (lib/pigchicken/cages.ts): where the souls a Passaguá catches are kept. Not carried in the
// inventory: a player hangs up to three of them. Each model has its own art (lib/pigchicken/cage-art.ts) and limit ----------
const CAGE: ItemDef = { ...CONSUMABLE, consumable: false, id: 'cage', name: msg("Gaiola básica"), family: msg("Gaiolas"), mag: 0, cageSouls: 8 }
const CAGE_WIRE: ItemDef = { ...CAGE, id: 'cageWire', name: msg("Gaiola de arame"), cageSouls: 12 }
const CAGE_CONCORDE: ItemDef = { ...CAGE, id: 'cageConcorde', name: msg("Gaiola Concorde"), cageSouls: 16 }
const CAGE_WOOD: ItemDef = { ...CAGE, id: 'cageWood', name: msg("Gaiola de madeira"), cageSouls: 20 }
const CAGE_ARCH: ItemDef = { ...CAGE, id: 'cageArch', name: msg("Gaiolão arqueado"), cageSouls: 30 }
const CAGE_FLIGHT: ItemDef = { ...CAGE, id: 'cageFlight', name: msg("Voadeira"), cageSouls: 50 }

// the items as written in the code; the game's defaults are these with data/pigchicken/default-items.json over them
const CODE_ITEMS: Record<ItemId, ItemDef> = {
  wing: WING, peck: PECK, piu: PIU, chainBlow: CHAIN_BLOW, tailBlow: TAIL_BLOW, punchBlow: PUNCH_BLOW, zombieBite: ZOMBIE_BITE, bat: BAT, lightstaff: LIGHTSTAFF, epee: EPEE, baton: BATON, sticks: STICKS, passagua: PASSAGUA, pistol: PISTOL, smg: SMG, rifle: RIFLE, pump: PUMP, sniper: SNIPER, launcher: LAUNCHER, grenade: GRENADE, bow: BOW,
  flute: FLUTE, sax: SAX, trumpet: TRUMPET, guitar: GUITAR, ebass: EBASS, violin: VIOLIN, keys: KEYS, tambourine: TAMBOURINE, harp: HARP, hangdrum: HANGDRUM, tripleflute: TRIPLEFLUTE, marimbula: MARIMBULA, horn: HORN, balalaika: BALALAIKA, iberian: IBERIAN, elgar: ELGAR, cimbasso: CIMBASSO, trombone: TROMBONE, basstrombone: BASSTROMBONE, vuvuzela: VUVUZELA, bassoon: BASSOON, oboe: OBOE, clarinet: CLARINET, harmonica: HARMONICA, didgeridoo: DIDGERIDOO, harpejji: HARPEJJI, handsynth: HANDSYNTH, pedalharp: PEDALHARP, drumkit: DRUMKIT, grandpiano: GRANDPIANO, clavemusicum: CLAVEMUSICUM,
  maryjane: MARYJANE, cok: COK, mjolnir: MJOLNIR, odinstaff: ODINSTAFF, key: KEY, boomerang: BOOMERANG, cardsRed: CARDS_RED, cardsBlue: CARDS_BLUE,
  cage: CAGE, cageWire: CAGE_WIRE, cageConcorde: CAGE_CONCORDE, cageWood: CAGE_WOOD, cageArch: CAGE_ARCH, cageFlight: CAGE_FLIGHT,
  goldkey: GOLD_KEY, minebomb: MINE_BOMB, hook: HOOK, chesskey: CHESS_KEY, piks: PIKS, goldegg: GOLD_EGG,
}
// "Peso no flick" of the ones that are not as light as a Taco: how heavy the thing itself is, 1 = the usual duration
const FLICK_WEIGHT: Partial<Record<ItemId, number>> = {
  smg: 1.1, rifle: 1.2, pump: 1.2, sniper: 1.3, launcher: 1.4, mjolnir: 1.35, odinstaff: 1.15, hook: 1.15, minebomb: 1.15,
  sax: 1.15, trumpet: 1.05, guitar: 1.1, ebass: 1.25, balalaika: 1.05, keys: 1.3, harp: 1.1, hangdrum: 1.15, marimbula: 1.2, horn: 1.15, iberian: 1.4, elgar: 1.4, cimbasso: 1.35,
  trombone: 1.1, basstrombone: 1.2, bassoon: 1.15, didgeridoo: 1.15, harpejji: 1.2, pedalharp: 1.45, drumkit: 1.45, grandpiano: 1.5, clavemusicum: 1.5,
  cageConcorde: 1.1, cageWood: 1.15, cageArch: 1.2, cageFlight: 1.3,
}
Object.values(CODE_ITEMS).forEach(d => { d.drawnWeight = FLICK_WEIGHT[d.id] ?? 1 })
// (each item its own table: the ones that take the general rule would share one object otherwise)
// (the instruments and the Batuta make a nota de ataque of what they rebate)
Object.values(CODE_ITEMS).forEach(d => { d.rebateAs = d.instrument || d.conducts ? 'attack' : 'defense' })
Object.values(CODE_ITEMS).forEach(d => { d.stances = structuredClone(d.stances) })
export const WEAPON_IDS: ItemId[] = ['pistol', 'smg', 'rifle', 'pump', 'sniper', 'launcher', 'grenade', 'bow']
export const INSTRUMENT_IDS: ItemId[] = ['flute', 'sax', 'trumpet', 'guitar', 'violin', 'keys', 'tambourine', 'harp', 'hangdrum', 'tripleflute', 'marimbula', 'horn', 'balalaika', 'iberian', 'elgar', 'cimbasso', 'trombone', 'basstrombone', 'vuvuzela', 'bassoon', 'oboe', 'clarinet', 'harmonica', 'didgeridoo', 'harpejji', 'handsynth', 'ebass']
// each instrument is built on a weapon family's sheet: equipping it makes that weapon's draw sound (softer) and
// switching its scale that weapon's reload sound
export const INSTRUMENT_WEAPON: Partial<Record<ItemId, ItemId>> = {
  flute: 'pistol', sax: 'smg', trumpet: 'rifle', guitar: 'pump', violin: 'sniper', keys: 'launcher', tambourine: 'grenade', harp: 'bow', hangdrum: 'pistol', tripleflute: 'pistol', marimbula: 'pistol', horn: 'rifle', balalaika: 'pump', iberian: 'rifle', elgar: 'rifle', cimbasso: 'rifle', trombone: 'rifle', basstrombone: 'rifle', vuvuzela: 'pump', bassoon: 'rifle', oboe: 'rifle', clarinet: 'rifle', harmonica: 'pistol', didgeridoo: 'rifle', harpejji: 'pistol', handsynth: 'pistol', ebass: 'pump',
}
export const CONSUMABLE_LIMITS: Partial<Record<ItemId, number>> = { maryjane: 13, cok: 3, key: 9, goldkey: 9, minebomb: 10, chesskey: 9 }
export const CONSUMABLE_IDS: ItemId[] = ['maryjane', 'cok']
// sports tools are held in the wing and used with Golpe / Atirar; both are melee-only for input routing.
export const SPORTS_IDS: ItemId[] = ['bat', 'lightstaff', 'epee', 'baton', 'sticks', 'passagua', 'boomerang', 'hook']
// magic weapons: staffs like the sports tools (held in the wing, Golpe / Atirar): the ones whose blows shock, and
// the decks of cards that burst
export const MAGIC_IDS: ItemId[] = ['mjolnir', 'odinstaff', 'cardsRed', 'cardsBlue']
// the decks of cards (lib/pigchicken/cards.ts)
export const DECK_IDS: ItemId[] = ['cardsRed', 'cardsBlue']
// the keys: each one opens one Baú that asks for a key (lib/pigchicken/chests.ts)
export const KEY_IDS: ItemId[] = ['key']
export const isKey = (id: ItemId) => KEY_IDS.includes(id)
// the prizes won at the Mesas de chickenchess: the Chave de ouro (not a key for the Baús). Only won: no suporte,
// Baú or Item solto gives one
export const TROPHY_IDS: ItemId[] = ['chesskey']
// the Grade de blocos' items: the Chave dourada and the Bomba
export const MINE_ITEM_IDS: ItemId[] = ['goldkey', 'minebomb']
export const isMineItem = (id: ItemId) => MINE_ITEM_IDS.includes(id)
// the Gaiolas, from the one found most (the basic dome) to the biggest
export const CAGE_IDS: ItemId[] = ['cage', 'cageWire', 'cageConcorde', 'cageWood', 'cageArch', 'cageFlight']
export const isCage = (id: ItemId) => CAGE_IDS.includes(id)
export const CAGE_SOULS_MAX = 99
// the money (lib/pigchicken/piks.ts): a suporte or an Item solto can give it; no Baú line does (a Baú has its own
// amount of Piks)
export const MONEY_IDS: ItemId[] = ['piks', 'goldegg']
export const isPiks = (id: ItemId) => id === 'piks'
export const isGoldEgg = (id: ItemId) => id === 'goldegg'
// what goes to the bag or the cesto instead of the inventory
export const isMoney = (id: ItemId) => MONEY_IDS.includes(id)
export const MELEE_IDS: ItemId[] = [...SPORTS_IDS, ...MAGIC_IDS]
// the instruments that stand in the Pátio and are never carried (lib/pigchicken/fixed-instruments.ts)
export const FIXED_IDS: ItemId[] = ['pedalharp', 'drumkit', 'grandpiano', 'clavemusicum']
// the items a rack can hold
export const RACK_ITEM_IDS: ItemId[] = [...SPORTS_IDS, ...WEAPON_IDS, ...INSTRUMENT_IDS, ...CONSUMABLE_IDS, ...MAGIC_IDS, ...KEY_IDS, ...MINE_ITEM_IDS, ...CAGE_IDS]
// what a suporte or an Item solto of the layout can be: those and the money
export const PLACED_ITEM_IDS: ItemId[] = [...RACK_ITEM_IDS, ...MONEY_IDS]
export const isInventoryItem = (id: ItemId) => (RACK_ITEM_IDS.includes(id) && !isCage(id)) || TROPHY_IDS.includes(id)
export const ITEM_IDS: ItemId[] = [...SPORTS_IDS, ...WEAPON_IDS, ...INSTRUMENT_IDS, ...CONSUMABLE_IDS, ...MAGIC_IDS, ...KEY_IDS, ...TROPHY_IDS, ...MONEY_IDS, ...CAGE_IDS, ...FIXED_IDS, 'wing', 'peck', 'piu', 'chainBlow', 'tailBlow', 'punchBlow', 'zombieBite']
// the multiplier of the effect's speed-up curve (1 = linear)
export const curvePower = (c: AccelCurve) => ACCEL_CURVES.find(o => o.value === c)?.power ?? 1
// the voices an instrument can use (checked when loading)
const VOICE_IDS: Record<string, true> = { flute: true, sax: true, trumpet: true, guitar: true, ebass: true, ebassSlap: true, ebassPop: true, ebassMute: true, violin: true, keys: true, harp: true, bells: true, chip: true, hum: true, bird: true, hang: true, handpan: true, hangSteel: true, nativeFlute: true, marimbula: true, horn: true, balalaika: true, tubaC: true, tubaEb: true, cimbasso: true, trombone: true, bassTrombone: true, vuvuzela: true, bassoon: true, oboe: true, clarinet: true, harmonica: true, didgeridoo: true, didgeToot: true, harpejji: true, handSynth: true, pedalHarp: true, kit: true, grandPiano: true, harpsichord: true }
// the Slide (the arpeggiator's straight line): the note is held in a beam of light that follows the aim with no frets
export const bowed = (d: ItemDef) => d.instrument && d.arp === 'slide'
// the violin's bow in the wing: only while it plays the Slide
export const bowArm = (d: ItemDef) => d.beam && bowed(d)
// the arpeggiator keeps playing while Atirar is held (the patterns, Repetir, the Galope and the Tremolo de rasgueado), on the
// zone's beat; not the Nota única nor the Slide
export const arpHolds = (d: ItemDef) => d.instrument && (d.arp === 'repeat' || d.arp === 'up' || d.arp === 'down' || d.arp === 'updown' || d.arp === 'random' || d.arp === 'phrase' || d.gallop > 0 || (d.strumRoll && d.arp === 'off'))
// the arpeggiator's patterns that walk to another note (one note at a time, also out of a chord)
export const arpWalks = (d: ItemDef) => d.arp === 'up' || d.arp === 'down' || d.arp === 'updown' || d.arp === 'random' || d.arp === 'phrase'
/** Beats between two notes of the arpeggiator (`arpBeat` notes a beat; Correr held: twice as many). */
export const arpGapBeats = (d: Pick<ItemDef, 'arpBeat'>, run = false) => 1 / (Math.max(1, Math.round(d.arpBeat)) * (run ? 2 : 1))
// the speeds of the arpeggiator, notes per beat of the zone's music
export const ARP_BEATS: { value: number; label: string }[] = [
  { value: 1, label: msg("Semínima") }, { value: 2, label: msg("Colcheia") }, { value: 3, label: msg("Tercina") }, { value: 4, label: msg("Semicolcheia") },
  { value: 5, label: msg("Quintina") }, { value: 6, label: msg("Sextina") }, { value: 7, label: msg("Septina") }, { value: 8, label: msg("Fusa") },
]
/** Which note of a chord (low to high, `len` notes) a walking pattern plays on its `k`-th step (Subindo from the
 * bass, Descendo from the top, Sobe e desce back and forth without repeating the ends, Aleatório any, Frase as Subindo). */
export function arpIndex(arp: Arp, k: number, len: number, random: () => number = Math.random): number {
  if (len <= 1) return 0
  if (arp === 'down') return len - 1 - (k % len)
  if (arp === 'updown') { const c = k % (2 * len - 2); return c < len ? c : 2 * len - 2 - c }
  if (arp === 'random') return Math.min(len - 1, Math.floor(random() * len))
  return k % len
}
export const arpBeatName = (n: number, label: (text: string) => string = s => s) => { const o = ARP_BEATS.find(a => a.value === Math.round(n)); return o ? label(o.label) : `${n}` }
/** The register an instrument plays in, in octaves from the middle C: its Registro (oitava) with its Transposição
 * (12 × it is always the whole number of semitones: what the scales add to 60 to find its centre). */
export const pitchOctave = (d: Pick<ItemDef, 'octave' | 'transpose'>) => (12 * d.octave + (d.transpose ?? 0)) / 12
// where the violin's bow crosses its strings (rig units along the item)
export const VIOLIN_BOW_X = -23
// the violin out of the Slide plucks its strings (pizzicato): short notes, the bow's seconds spent note by note
export const pizzicato = (d: ItemDef) => d.instrument && d.beam && d.arp !== 'slide'
// the shape of an item's Hangdrum scale (lib/pigchicken/instrument-scales.ts)
export const hangOf = (d: ItemDef) => ({ rows: d.hangRows, notes: d.hangNotes, notes2: d.hangNotes2 })
// the shape of an item's Registros scale (Chave de registro)
export const registersOf = (d: ItemDef) => ({ bands: d.registerBands, jump: d.registerJump, jump2: d.registerJump2 })
// the arpeggiator's glyph over an instrument's slot in the inventory: one dot per column, its height (0 low … 3 high)
// the note the pattern plays there; null leaves a gap. Nota única: one square; Repetir: a row of them at one height;
// Frase: two short climbing groups (the Slide draws a straight line instead: drawArpGlyph)
export const ARP_GLYPHS: Record<Arp, (number | null)[]> = {
  off: [1], slide: [1, 1, 1, 1], repeat: [1, 1, 1, 1], up: [0, 1, 2, 3], down: [3, 2, 1, 0], updown: [0, 1, 2, 3, 2, 1],
  random: [2, 0, 3, 1, 3, 0], phrase: [0, 1, 2, null, 1, 2, 3],
}
// an instrument whose arpeggiator shows over its slot (and turns with Recarregar): one carried in the inventory, not
// a deck of cards nor a fixed one she sits at
export const arpOnReload = (d: ItemDef) => d.instrument && !d.deck && !FIXED_IDS.includes(d.id)
// the next option of the arpeggiator (the glyph's click), round to the first after the last
export const nextArp = (a: Arp): Arp => ARPS[(ARPS.findIndex(o => o.value === a) + 1) % ARPS.length].value
export const ARPS: { value: Arp; label: string }[] = [
  { value: 'off', label: msg("Nota única") }, { value: 'slide', label: msg("Slide (feixe, sem trastes)") }, { value: 'repeat', label: msg("Repetir a nota") },
  { value: 'up', label: msg("Subindo") }, { value: 'down', label: msg("Descendo") },
  { value: 'updown', label: msg("Sobe e desce") }, { value: 'random', label: msg("Aleatório") }, { value: 'phrase', label: msg("Frase (passos da escala)") },
]

const INTERVAL_HINT = msg("Com mais de uma nota simultânea, o intervalo desta nota até a nota da mira, no tom da zona. Automático = a nota do acorde do instrumento. Pode mudar por estado em Dinâmica pelo estado")
type Meta = { key: keyof ItemDef; label: string; min: number; max: number; step: number; unit?: string; group: string; hint?: string }
export const ITEM_PARAM_META: Meta[] = [
  { key: 'peckPull', label: msg("Recuo do pescoço"), min: 0, max: 50, step: 1, unit: 'u', group: msg("Bicada") },
  { key: 'biteDamage', label: msg("Dano do golpe"), min: 0, max: 100, step: 1, group: msg("Mordida") },
  { key: 'bitePush', label: msg("Empurrão"), min: 0, max: 1200, step: 10, unit: 'px/s', group: msg("Mordida"), hint: msg("Para longe do zumbi") },
  { key: 'biteLift', label: msg("Empurrão para cima"), min: 0, max: 800, step: 10, unit: 'px/s', group: msg("Mordida") },
  { key: 'biteStart', label: msg("Ataca a partir de"), min: 20, max: 300, step: 1, unit: 'px', group: msg("Mordida"), hint: msg("A que distância o zumbi para e começa a morder") },
  { key: 'biteReach', label: msg("Alcance"), min: 20, max: 400, step: 5, unit: 'px', group: msg("Mordida"), hint: msg("Até onde a mordida ainda pega, na hora em que ele fecha a boca") },
  { key: 'biteHeight', label: msg("Alcance em altura"), min: 40, max: 400, step: 5, unit: 'px', group: msg("Mordida"), hint: msg("Mais alto ou mais baixo que isso, o zumbi não alcança e passa a rondar") },
  { key: 'biteWind', label: msg("Tempo até morder"), min: 0.05, max: 2, step: 0.05, unit: 's', group: msg("Mordida"), hint: msg("Quanto tempo há para sair de perto") },
  { key: 'biteTime', label: msg("Duração do golpe"), min: 0.1, max: 3, step: 0.05, unit: 's', group: msg("Mordida"), hint: msg("Do começo do golpe até ele voltar a andar") },
  { key: 'biteStagger', label: msg("Zumbi atordoado ao levar dano"), min: 0, max: 2, step: 0.05, unit: 's', group: msg("Mordida") },
  { key: 'rate', label: msg("Cadência"), min: 0.5, max: 20, step: 0.5, unit: msg("tiros/s"), group: msg("Disparo") },
  { key: 'burst', label: msg("Tiros por rajada"), min: 2, max: 6, step: 1, group: msg("Disparo") },
  { key: 'chargeTime', label: msg("Tempo de carga do tiro"), min: 0.1, max: 3, step: 0.05, unit: 's', group: msg("Disparo"), hint: msg("Modo carga: segure e solte") },
  { key: 'chargeMin', label: msg("Força sem carga"), min: 0, max: 1, step: 0.05, unit: '×', group: msg("Disparo"), hint: msg("Modo carga") },
  { key: 'mag', label: msg("Pente"), min: 0, max: 120, step: 1, unit: msg("tiros"), group: msg("Munição"), hint: msg("0 = sem munição") },
  { key: 'reloadTime', label: msg("Recarga"), min: 0.2, max: 4, step: 0.1, unit: 's', group: msg("Munição") },
  { key: 'refillTime', label: msg("Recarga automática gradual"), min: 0, max: 5, step: 0.05, unit: 's', group: msg("Munição"), hint: msg("A cada intervalo sem usar o item, balas voltam sozinhas; 0 = desligada") },
  { key: 'refillAmount', label: msg("Balas por recarga gradual"), min: 1, max: 20, step: 1, unit: msg("balas"), group: msg("Munição"), hint: msg("Quantas voltam a cada intervalo da recarga gradual") },
  { key: 'speed', label: msg("Velocidade do projétil"), min: 200, max: 4000, step: 50, unit: 'px/s', group: msg("Projétil") },
  { key: 'drop', label: msg("Queda do projétil"), min: 0, max: 3000, step: 50, unit: 'px/s²', group: msg("Projétil"), hint: msg("0 = linha reta") },
  { key: 'damage', label: msg("Dano"), min: 0, max: 100, step: 1, group: msg("Projétil") },
  { key: 'pierce', label: msg("Atravessa"), min: 0, max: 10, step: 1, unit: msg("alvos"), group: msg("Projétil") },
  { key: 'range', label: msg("Alcance"), min: 100, max: 3000, step: 50, unit: 'px', group: msg("Projétil") },
  { key: 'size', label: msg("Tamanho"), min: 1, max: 24, step: 1, unit: 'px', group: msg("Projétil") },
  { key: 'fieldSize', label: msg("Campo de força: tamanho"), min: 0, max: 120, step: 2, unit: 'px', group: msg("Projétil"), hint: msg("Até onde, além da borda da nota, ela empurra as outras notas e os inimigos na direção em que voa; nota grave tem campo maior. 0 = sem campo") },
  { key: 'fieldPush', label: msg("Campo de força: empurrão"), min: 0, max: 2000, step: 50, unit: 'px/s', group: msg("Projétil"), hint: msg("A velocidade que o campo dá a uma nota que passa colada; cai até zero na borda do campo. 0 = sem campo") },
  { key: 'fieldOn', label: msg("O campo empurra"), min: 0, max: FIELD_TARGETS.length - 1, step: 1, group: msg("Projétil"), hint: msg("O que o campo de força desta nota move") },
  { key: 'pellets', label: msg("Projéteis por tiro"), min: 1, max: 16, step: 1, group: msg("Projétil"), hint: msg("Chumbos em leque") },
  { key: 'headStop', label: msg("Micropausa no headshot"), min: 0, max: 400, step: 10, unit: 'ms', group: msg("Impacto"), hint: msg("Acertar a cabeça para a cena por este tempo, só na tela de quem acertou; 0 = sem pausa") },
  { key: 'hitStop', label: msg("Micropausa em qualquer acerto"), min: 0, max: 400, step: 10, unit: 'ms', group: msg("Impacto"), hint: msg("O mesmo em todo acerto direto: tiro, nota, golpe ou arremesso; 0 = sem pausa") },
  { key: 'explodeRadius', label: msg("Raio da explosão"), min: 0, max: 400, step: 10, unit: 'px', group: msg("Explosão"), hint: msg("0 = não explode") },
  { key: 'explodePush', label: msg("Empurrão da explosão"), min: 0, max: 3000, step: 50, unit: 'px/s', group: msg("Explosão"), hint: msg("Impulso para longe do centro; diminui até a borda. Inclui quem disparou. 0 = sem empurrão.") },
  { key: 'explodeDamage', label: msg("Dano da explosão"), min: 0, max: 200, step: 1, group: msg("Explosão"), hint: msg("No centro; cai até a borda") },
  { key: 'fuse', label: msg("Pavio"), min: 0, max: 6, step: 0.1, unit: 's', group: msg("Explosão"), hint: msg("0 = explode ao bater") },
  { key: 'bounce', label: msg("Quique"), min: 0, max: 0.9, step: 0.05, unit: '×', group: msg("Explosão"), hint: msg("Com pavio") },
  { key: 'spreadBase', label: msg("Espalhamento base"), min: 0, max: 20, step: 0.5, unit: '°', group: msg("Espalhamento") },
  { key: 'spreadShot', label: msg("Por tiro"), min: 0, max: 10, step: 0.1, unit: '°', group: msg("Espalhamento") },
  { key: 'spreadMax', label: msg("Máximo"), min: 0, max: 40, step: 0.5, unit: '°', group: msg("Espalhamento") },
  { key: 'spreadRecover', label: msg("Recupera"), min: 1, max: 60, step: 1, unit: '°/s', group: msg("Espalhamento") },
  { key: 'spreadMove', label: msg("Andando"), min: 0, max: 15, step: 0.5, unit: '°', group: msg("Espalhamento") },
  { key: 'spreadAir', label: msg("No ar"), min: 0, max: 15, step: 0.5, unit: '°', group: msg("Espalhamento") },
  { key: 'crouchMult', label: msg("Agachada"), min: 0.1, max: 1.5, step: 0.05, unit: '×', group: msg("Espalhamento") },
  { key: 'broodMult', label: msg("Chocando"), min: 0.1, max: 1.5, step: 0.05, unit: '×', group: msg("Espalhamento") },
  { key: 'recoilKick', label: msg("Coice visual"), min: 0, max: 30, step: 1, unit: 'px', group: msg("Manuseio") },
  { key: 'recoilPush', label: msg("Recuo no ar"), min: 0, max: 800, step: 10, unit: 'px/s', group: msg("Manuseio"), hint: msg("Empurra para trás no ar a cada nota ou tiro") },
  { key: 'weight', label: msg("Peso (velocidade)"), min: 0.3, max: 1.2, step: 0.05, unit: '×', group: msg("Manuseio") },
  { key: 'turnRate', label: msg("Giro da mira"), min: 0, max: 1440, step: 30, unit: '°/s', group: msg("Manuseio"), hint: msg("0 = instantâneo") },
  { key: 'scopeTime', label: msg("Tempo para mirar"), min: 0, max: 1.5, step: 0.05, unit: 's', group: msg("Luneta"), hint: msg("Quanto a mira leva para entrar toda depois de segurar Atirar (e para sair ao soltar); 0 = na hora") },
  { key: 'scopePan', label: msg("Câmera: avança para a mira"), min: 0, max: 1200, step: 10, unit: 'px', group: msg("Luneta"), hint: msg("Quanto a câmera anda na direção da mira, sem tirar o boneco da tela; 0 = não anda") },
  { key: 'scopeView', label: msg("Câmera: afasta"), min: 1, max: 2.5, step: 0.05, unit: '×', group: msg("Luneta"), hint: msg("Quanto a mais de cenário a tela mostra mirando (1,3 = 30% a mais); 1 = sem afastar") },
  { key: 'scopeReach', label: msg("Distância da retícula"), min: 1, max: 4, step: 0.1, unit: '×', group: msg("Luneta"), hint: msg("No analógico e nas setas, quantas vezes mais longe a retícula fica mirando; com o mouse ela fica no cursor") },
  { key: 'lensSize', label: msg("Lupa: tamanho"), min: 0, max: 200, step: 2, unit: 'px', group: msg("Luneta"), hint: msg("Raio da lupa na ponta da mira; 0 = sem lupa") },
  { key: 'lensZoom', label: msg("Lupa: aumento"), min: 1, max: 8, step: 0.1, unit: '×', group: msg("Luneta"), hint: msg("Quantas vezes a lupa aumenta o que está na ponta da mira; 1 = sem aumento") },
  { key: 'artScale', label: msg("Tamanho no boneco"), min: 0.4, max: 3, step: 0.05, unit: '×', group: msg("Desenho"), hint: msg("O desenho na mão do boneco; a Saída do tiro e as mãos acompanham. Não muda o dano nem o alcance") },
  { key: 'muzzleX', label: msg("Saída do tiro X"), min: -20, max: 160, step: 1, unit: 'u', group: msg("Desenho"), hint: msg("Ponto de onde sai o tiro e começa a mira, a partir da empunhadura") },
  { key: 'muzzleY', label: msg("Saída do tiro Y"), min: -60, max: 60, step: 0.5, unit: 'u', group: msg("Desenho"), hint: msg("Negativo sobe") },
  { key: 'length', label: msg("Comprimento no golpe"), min: 0, max: 200, step: 1, unit: 'u', group: msg("Desenho"), hint: msg("Quanto a arma estende o golpe além da ponta da asa") },
  { key: 'pivotX', label: msg("Eixo de giro X"), min: -200, max: 200, step: 0.5, unit: 'u', group: msg("Pontos") },
  { key: 'pivotY', label: msg("Eixo de giro Y"), min: -200, max: 200, step: 0.5, unit: 'u', group: msg("Pontos") },
  { key: 'handX', label: msg("Mão da asa X"), min: -200, max: 200, step: 0.5, unit: 'u', group: msg("Pontos") },
  { key: 'handY', label: msg("Mão da asa Y"), min: -200, max: 200, step: 0.5, unit: 'u', group: msg("Pontos") },
  { key: 'backX', label: msg("Mão da asa de trás X"), min: -200, max: 200, step: 0.5, unit: 'u', group: msg("Pontos") },
  { key: 'backY', label: msg("Mão da asa de trás Y"), min: -200, max: 200, step: 0.5, unit: 'u', group: msg("Pontos") },
  { key: 'drawLen', label: msg("Puxada da flecha"), min: 0, max: 120, step: 0.5, unit: 'u', group: msg("Pontos"), hint: msg("Quanto a asa puxa a flecha para trás com a carga cheia") },
  { key: 'gripX', label: msg("Mão no bastão X"), min: -200, max: 200, step: 0.5, unit: 'u', group: msg("Pontos"), hint: msg("Ponto do desenho que a mão da asa segura") },
  { key: 'gripY', label: msg("Mão no bastão Y"), min: -200, max: 200, step: 0.5, unit: 'u', group: msg("Pontos") },
  { key: 'grip2X', label: msg("Segunda mão no bastão X"), min: -200, max: 200, step: 0.5, unit: 'u', group: msg("Pontos"), hint: msg("Ponto do desenho que a outra mão segura (personagens de dois braços, com “Segunda mão” ligada)") },
  { key: 'grip2Y', label: msg("Segunda mão no bastão Y"), min: -200, max: 200, step: 0.5, unit: 'u', group: msg("Pontos") },
  { key: 'staffX', label: msg("Posição no corpo X"), min: -200, max: 200, step: 0.5, unit: 'u', group: msg("Pontos"), hint: msg("Onde a mão fica, a partir do ombro; positivo é para a frente dela") },
  { key: 'staffY', label: msg("Posição no corpo Y"), min: -200, max: 200, step: 0.5, unit: 'u', group: msg("Pontos"), hint: msg("Negativo sobe") },
  { key: 'staffAngle', label: msg("Inclinação"), min: -360, max: 360, step: 1, unit: '°', group: msg("Pontos"), hint: msg("0 = apontando para a frente dela; −90 = para cima") },
  { key: 'windX', label: msg("Carregando: posição X"), min: -200, max: 200, step: 0.5, unit: 'u', group: msg("Pontos"), hint: msg("Onde a mão chega com o golpe forte todo carregado") },
  { key: 'windY', label: msg("Carregando: posição Y"), min: -200, max: 200, step: 0.5, unit: 'u', group: msg("Pontos") },
  { key: 'windAngle', label: msg("Carregando: inclinação"), min: -360, max: 360, step: 1, unit: '°', group: msg("Pontos"), hint: msg("Para onde a ponta vai com o golpe forte todo carregado; o bastão gira da Inclinação até aqui") },
  { key: 'meleeDamage', label: msg("Dano do golpe"), min: 0, max: 100, step: 1, group: msg("Golpe") },
  { key: 'meleeRange', label: msg("Alcance da asa"), min: 30, max: 250, step: 5, unit: 'px', group: msg("Golpe") },
  { key: 'drawnFlickMin', label: msg("Duração mínima do golpe no flick"), min: 0.02, max: 1, step: 0.01, unit: 's', group: msg("Golpe"), hint: msg("Com Peso no flick 1.") },
  { key: 'drawnFlickMax', label: msg("Duração máxima do golpe no flick"), min: 0.05, max: 2, step: 0.05, unit: 's', group: msg("Golpe"), hint: msg("Com Peso no flick 1.") },
  { key: 'drawnWeight', label: msg("Peso no flick"), min: 0.5, max: 2, step: 0.05, unit: '×', group: msg("Golpe"), hint: msg("Quanto o golpe demora por causa do peso do item: 1 = normal, 1,3 = 30% mais devagar. Não muda a velocidade de andar.") },
  { key: 'drawnFat', label: msg("Área de acerto extra no flick"), min: 0, max: 100, step: 5, unit: '%', group: msg("Golpe"), hint: msg("Quanto a área que acerta e rebate é maior que o movimento da asa e do item.") },
  { key: 'drawnMinArc', label: msg("Arco mínimo do golpe desenhado"), min: 0, max: 150, step: 5, unit: '°', group: msg("Golpe"), hint: msg("Amplia gestos curtos para os dois lados. Zero mantém o desenho original.") },
  { key: 'meleeArc', label: msg("Arco da bicada"), min: 20, max: 360, step: 10, unit: '°', group: msg("Golpe"), hint: msg("Abertura do cone da bicada") },
  { key: 'meleeCooldown', label: msg("Intervalo"), min: 0, max: 2, step: 0.05, unit: 's', group: msg("Golpe"), hint: msg("0 = golpes seguidos sem espera") },
  { key: 'meleeTime', label: msg("Duração do giro"), min: 0.05, max: 1, step: 0.01, unit: 's', group: msg("Golpe"), hint: msg("Menos = giro mais rápido") },
  { key: 'meleePush', label: msg("Empurrão"), min: 0, max: 800, step: 10, unit: 'px/s', group: msg("Golpe") },
  { key: 'comboWindow', label: msg("Janela do combo"), min: 0, max: 2, step: 0.05, unit: 's', group: msg("Combo"), hint: msg("Até quanto tempo depois do fim de um golpe o próximo continua a sequência; depois disso ela recomeça") },
  { key: 'heavyComboWindow', label: msg("Janela do combo"), min: 0, max: 2, step: 0.05, unit: 's', group: msg("Combo golpe forte"), hint: msg("Até quanto tempo depois do fim de um golpe o próximo continua a sequência; depois disso ela recomeça") },
  { key: 'heavyDamage', label: msg("Dano do golpe"), min: 0, max: 200, step: 1, group: msg("Golpe forte") },
  { key: 'heavyRange', label: msg("Alcance da asa"), min: 30, max: 250, step: 5, unit: 'px', group: msg("Golpe forte"), hint: msg("Sem carga; a carga estica até o Alcance máximo") },
  { key: 'heavyArc', label: msg("Arco do golpe"), min: 20, max: 360, step: 10, unit: '°', group: msg("Golpe forte") },
  { key: 'heavyCooldown', label: msg("Intervalo"), min: 0, max: 2, step: 0.05, unit: 's', group: msg("Golpe forte"), hint: msg("Depois de um golpe forte, quanto esperar até o próximo golpe") },
  { key: 'heavyTime', label: msg("Duração do giro"), min: 0.05, max: 1.5, step: 0.01, unit: 's', group: msg("Golpe forte"), hint: msg("Do soltar do botão até a asa voltar; menos = mais rápido") },
  { key: 'heavyPush', label: msg("Empurrão"), min: 0, max: 2000, step: 10, unit: 'px/s', group: msg("Golpe forte") },
  { key: 'heavyCharge', label: msg("Tempo de carga"), min: 0.1, max: 4, step: 0.05, unit: 's', group: msg("Golpe forte"), hint: msg("Quanto segurar Atirar até a carga máxima") },
  { key: 'heavyReachMax', label: msg("Alcance máximo carregado"), min: 1, max: 4, step: 0.05, unit: '×', group: msg("Golpe forte"), hint: msg("Até onde o golpe chega com a carga cheia, em vezes o alcance sem carga; 1 = a carga não muda o alcance") },
  { key: 'heavySizeMax', label: msg("Tamanho máximo carregado"), min: 1, max: 4, step: 0.05, unit: '×', group: msg("Golpe forte"), hint: msg("Tamanho do bastão e do rastro no golpe com a carga cheia; 1 = a carga não muda o tamanho") },
  { key: 'heavyTrailWidth', label: msg("Rastro: espessura"), min: 2, max: 80, step: 1, unit: 'px', group: msg("Golpe forte") },
  { key: 'heavyTrailTime', label: msg("Rastro: duração"), min: 0.05, max: 1, step: 0.01, unit: 's', group: msg("Golpe forte") },
  { key: 'heavyTrailWisps', label: msg("Rastro: fiapos"), min: 0, max: 8, step: 1, group: msg("Golpe forte") },
  { key: 'heavyTrailOpacity', label: msg("Rastro: opacidade"), min: 0, max: 1, step: 0.05, unit: '×', group: msg("Golpe forte"), hint: msg("0 = sem rastro") },
  { key: 'returnDamage', label: msg("Dano"), min: 0, max: 200, step: 1, group: msg("Arremesso que volta"), hint: msg("Com a carga cheia; sem carga, metade") },
  { key: 'returnRange', label: msg("Distância máxima"), min: 100, max: 3000, step: 20, unit: 'px', group: msg("Arremesso que volta"), hint: msg("Até onde ele vai com a carga cheia antes de voltar") },
  { key: 'returnMin', label: msg("Distância sem carga"), min: 0.1, max: 1, step: 0.05, unit: '×', group: msg("Arremesso que volta"), hint: msg("Parte da distância máxima com um toque rápido; a mira já começa aqui") },
  { key: 'returnCharge', label: msg("Tempo de carga"), min: 0.1, max: 4, step: 0.05, unit: 's', group: msg("Arremesso que volta"), hint: msg("Quanto segurar Atirar até a distância máxima") },
  { key: 'returnSpeed', label: msg("Velocidade"), min: 300, max: 3000, step: 50, unit: 'px/s', group: msg("Arremesso que volta") },
  { key: 'returnPush', label: msg("Empurrão"), min: 0, max: 2000, step: 10, unit: 'px/s', group: msg("Arremesso que volta") },
  { key: 'returnCurveMin', label: msg("Curvatura mínima"), min: 0, max: 90, step: 1, unit: '°', group: msg("Arremesso que volta"), hint: msg("Quanto o caminho dobra sem mexer a mira; 0 = vai e volta em linha reta") },
  { key: 'returnCurveMax', label: msg("Curvatura máxima"), min: 0, max: 180, step: 1, unit: '°', group: msg("Arremesso que volta"), hint: msg("Quanto dobra com a mira virada para longe da direção do arremesso; a curva puxa para o lado da mira") },
  { key: 'returnCount', label: msg("Quantos de uma vez"), min: 1, max: 14, step: 1, group: msg("Arremesso que volta"), hint: msg("Quantos podem estar fora ao mesmo tempo; com todos fora, o próximo só sai quando um volta para a mão") },
  { key: 'deckLeash', label: msg("Distância de retorno"), min: 100, max: 4000, step: 20, unit: 'px', group: msg("Baralho"), hint: msg("Quando quem jogou se afasta mais do que isto de uma carta, ela volta para a mão") },
  { key: 'deckBig', label: msg("Explosão do 7 e do Ás"), min: 1, max: 4, step: 0.1, unit: '×', group: msg("Baralho"), hint: msg("Raio da explosão das duas cartas que explodem sozinhas ao chegar, em vezes o Raio da explosão") },
  { key: 'deckTouch', label: msg("Área de contato"), min: 4, max: 120, step: 2, unit: 'px', group: msg("Baralho"), hint: msg("Raio em volta da carta: quem encosta nele faz a carta explodir") },
  { key: 'deckGap', label: msg("Intervalo entre cartas"), min: 0.05, max: 2, step: 0.05, unit: 's', group: msg("Baralho"), hint: msg("Com Atirar segurado, sai uma carta a cada intervalo") },
  { key: 'tipBonus', label: msg("Bônus do toque de ponta"), min: 1, max: 4, step: 0.05, unit: '×', group: msg("Esgrima"), hint: msg("Dano da estocada que acerta de longe, com a ponta; de perto o dano é o normal") },
  { key: 'parryTime', label: msg("Duração da parada"), min: 0, max: 1, step: 0.01, unit: 's', group: msg("Esgrima"), hint: msg("Apertar Atirar desvia por este tempo o que vem de frente. Segurar além disso arma o afundo; 0 = sem parada") },
  { key: 'parryArc', label: msg("Abertura da parada"), min: 20, max: 360, step: 10, unit: '°', group: msg("Esgrima") },
  { key: 'riposteTime', label: msg("Janela da resposta"), min: 0, max: 3, step: 0.05, unit: 's', group: msg("Esgrima"), hint: msg("Depois de uma parada certa, quanto tempo há para contra-atacar com o bônus") },
  { key: 'riposteBonus', label: msg("Bônus da resposta"), min: 1, max: 4, step: 0.05, unit: '×', group: msg("Esgrima"), hint: msg("Dano do primeiro golpe dado na janela da resposta") },
  { key: 'guardSpeed', label: msg("Velocidade em guarda"), min: 0.1, max: 1, step: 0.05, unit: '×', group: msg("Esgrima"), hint: msg("Passos curtos enquanto Atirar está segurado") },
  { key: 'lungeSpeed', label: msg("Impulso do afundo"), min: 0, max: 2000, step: 20, unit: 'px/s', group: msg("Esgrima"), hint: msg("Quanto o corpo avança com a carga cheia; sem carga, metade") },
  { key: 'flecheMult', label: msg("Impulso da flecha"), min: 1, max: 3, step: 0.05, unit: '×', group: msg("Esgrima"), hint: msg("O afundo solto correndo vai mais longe") },
  { key: 'hookRange', label: msg("Alcance"), min: 100, max: 3000, step: 20, unit: 'px', group: msg("Gancho"), hint: msg("Até onde o gancho vai; a bolinha laranja só aparece quando há onde grudar dentro dele") },
  { key: 'hookSpeed', label: msg("Velocidade do gancho"), min: 300, max: 6000, step: 50, unit: 'px/s', group: msg("Gancho") },
  { key: 'hookCharge', label: msg("Tempo de carga"), min: 0.1, max: 3, step: 0.05, unit: 's', group: msg("Gancho"), hint: msg("Quanto girar a corrente até a força máxima do puxão") },
  { key: 'hookPull', label: msg("Força do puxão"), min: 200, max: 4000, step: 50, unit: 'px/s', group: msg("Gancho"), hint: msg("Velocidade de quem é puxado, com a carga cheia") },
  { key: 'hookPullMin', label: msg("Puxão sem carga"), min: 0.1, max: 1, step: 0.05, unit: '×', group: msg("Gancho"), hint: msg("Parte da força com um toque rápido") },
  { key: 'hookDamage', label: msg("Dano ao grudar"), min: 0, max: 100, step: 1, group: msg("Gancho"), hint: msg("Em quem o gancho fisga") },
  { key: 'hookTime', label: msg("Tempo máximo do puxão"), min: 0.2, max: 5, step: 0.1, unit: 's', group: msg("Gancho"), hint: msg("Depois disso o gancho solta e a corrente volta") },
  { key: 'shockRange', label: msg("Alcance do choque"), min: 0, max: 800, step: 10, unit: 'px', group: msg("Choque"), hint: msg("Distância que o raio pula de um para o próximo; 0 = sem choque") },
  { key: 'shockJumps', label: msg("Pulos do raio"), min: 0, max: 20, step: 1, group: msg("Choque"), hint: msg("Quantos o raio alcança além dos que levaram o golpe") },
  { key: 'shockTime', label: msg("Duração do choque"), min: 0.05, max: 3, step: 0.05, unit: 's', group: msg("Choque"), hint: msg("Quanto tempo tremem e ficam parados") },
  { key: 'shockDamage', label: msg("Dano do choque"), min: 0, max: 100, step: 1, group: msg("Choque"), hint: msg("Em cada um que o raio alcança além dos que levaram o golpe") },
  { key: 'shockDrain', label: msg("Tira da barra de harmonia"), min: 0, max: 100, step: 1, group: msg("Choque"), hint: msg("Quanto cada um que toma choque perde da barra que as notas enchem") },
  { key: 'heavyShockRange', label: msg("Golpe forte: alcance do choque"), min: 0, max: 800, step: 10, unit: 'px', group: msg("Choque"), hint: msg("0 = o golpe forte não dá choque") },
  { key: 'heavyShockTime', label: msg("Golpe forte: duração do choque"), min: 0.05, max: 3, step: 0.05, unit: 's', group: msg("Choque") },
  { key: 'specialCooldown', label: msg("Intervalo do especial"), min: 0, max: 120, step: 1, unit: 's', group: msg("Especial"), hint: msg("O primeiro golpe que acerta alguém depois deste tempo sai como especial; 0 = sem especial") },
  { key: 'specialRange', label: msg("Alcance do choque"), min: 0, max: 1200, step: 10, unit: 'px', group: msg("Especial") },
  { key: 'specialJumps', label: msg("Pulos do raio"), min: 0, max: 30, step: 1, group: msg("Especial") },
  { key: 'specialTime', label: msg("Tempo em raio-x"), min: 0.2, max: 15, step: 0.1, unit: 's', group: msg("Especial"), hint: msg("Quanto tempo ficam em estado de choque") },
  { key: 'specialDamage', label: msg("Dano do choque"), min: 0, max: 200, step: 1, group: msg("Especial") },
  { key: 'trailWidth', label: msg("Rastro: espessura"), min: 2, max: 60, step: 1, unit: 'px', group: msg("Golpe"), hint: msg("Na ponta do golpe; afina até a cauda") },
  { key: 'trailTime', label: msg("Rastro: duração"), min: 0.05, max: 1, step: 0.01, unit: 's', group: msg("Golpe"), hint: msg("Quanto o ar leva pra se desfazer") },
  { key: 'trailWisps', label: msg("Rastro: fiapos"), min: 0, max: 8, step: 1, group: msg("Golpe"), hint: msg("Fiapos de ar que se soltam do rastro") },
  { key: 'trailOpacity', label: msg("Rastro: opacidade"), min: 0, max: 1, step: 0.05, unit: '×', group: msg("Golpe"), hint: msg("0 = sem rastro") },
  { key: 'durability', label: msg("Quebra depois de"), min: 0, max: 200, step: 1, unit: msg("golpes"), group: msg("Golpe"), hint: msg("0 = nunca quebra") },
  { key: 'rebateSnap', label: msg("Snap: ângulo"), min: 0, max: 90, step: 5, unit: '°', group: msg("Rebate"), hint: msg("Puxa a nota rebatida para o personagem mais perto da mira dentro deste ângulo; 0 = sai na direção exata da mira") },
  { key: 'rebateSnapForce', label: msg("Snap: força"), min: 0, max: 1, step: 0.05, unit: '×', group: msg("Rebate"), hint: msg("De leve (0) até grudar no alvo (1)") },
  { key: 'rebateSpeed', label: msg("Velocidade da nota rebatida"), min: 0.5, max: 3, step: 0.05, unit: '×', group: msg("Rebate") },
  { key: 'throwDamage', label: msg("Dano do arremesso"), min: 0, max: 100, step: 1, group: msg("Arremesso") },
  { key: 'throwMin', label: msg("Força mínima"), min: 0, max: 2500, step: 5, unit: 'px/s', group: msg("Arremesso"), hint: msg("Só tocar no botão") },
  { key: 'throwSpeed', label: msg("Força máxima"), min: 200, max: 2500, step: 50, unit: 'px/s', group: msg("Arremesso") },
  { key: 'throwCharge', label: msg("Tempo de carga"), min: 0.1, max: 3, step: 0.1, unit: 's', group: msg("Arremesso") },
  { key: 'aimAssist', label: msg("Aim Assist"), min: 0, max: 100, step: 5, unit: '%', group: msg("Música"), hint: msg("O tiro vai para o inimigo que estiver na mesma célula da escala que a mira (100% exatamente nele); sem inimigo na célula, vai onde a mira está. 0 = desligado") },
  { key: 'octave', label: msg("Registro (oitava)"), min: -3, max: 3, step: 1, group: msg("Música"), hint: msg("0 = perto do Dó central") },
  { key: 'transpose', label: msg("Transposição"), min: -11, max: 11, step: 1, unit: msg("semitons"), group: msg("Música"), hint: msg("Sobe ou desce o centro do registro, e as notas continuam na escala da zona; 0 = o registro da oitava") },
  { key: 'span', label: msg("Extensão da mira"), min: 0.5, max: 4, step: 0.5, unit: msg("oitavas"), group: msg("Música"), hint: msg("De apontar pra baixo até pra cima") },
  { key: 'arpBeat', label: msg("Velocidade do arpejo"), min: 1, max: 8, step: 1, unit: msg("notas por tempo"), group: msg("Música"), hint: msg("Com Atirar segurado, quantas notas o arpejador (e o Tremolo de rasgueado) toca em cada tempo da música da zona; segurar Correr dobra. Pode mudar por estado em Dinâmica pelo estado") },
  { key: 'noteLen', label: msg("Duração da nota"), min: 0.05, max: 2, step: 0.05, unit: 's', group: msg("Música") },
  { key: 'wave', label: msg("Onda da nota"), min: 0, max: 30, step: 1, unit: 'px', group: msg("Música"), hint: msg("Quanto a nota balança voando") },
  { key: 'quantWindow', label: msg("Janela da quantização"), min: 0, max: 150, step: 5, unit: 'ms', group: msg("Música"), hint: msg("Até quanto o som espera a próxima semicolcheia") },
  // (kept for the saved sheets; the panel does not show it: the notes' force is the Pátio's)
  { key: 'beatBonus', label: msg("Bônus na batida"), min: 1, max: 3, step: 0.1, unit: '×', group: msg("Música") },
  { key: 'stun', label: msg("Paralisa"), min: 0, max: 3, step: 0.1, unit: 's', group: msg("Música"), hint: msg("O inimigo fica parado depois da nota") },
  { key: 'int2', label: msg("2ª nota"), min: INTERVAL_MIN, max: INTERVAL_MAX, step: 1, group: msg("Música"), hint: INTERVAL_HINT },
  { key: 'int3', label: msg("3ª nota"), min: INTERVAL_MIN, max: INTERVAL_MAX, step: 1, group: msg("Música"), hint: INTERVAL_HINT },
  { key: 'int4', label: msg("4ª nota"), min: INTERVAL_MIN, max: INTERVAL_MAX, step: 1, group: msg("Música"), hint: INTERVAL_HINT },
  { key: 'noteFan', label: msg("Afastamento entre as notas"), min: 0, max: 60, step: 1, unit: '°', group: msg("Música"), hint: msg("Com mais de uma nota simultânea, o ângulo entre uma nota e a seguinte ao sair do boneco, com o leque centrado na mira; 0 = o Espalhamento do item. Pode mudar por estado em Dinâmica pelo estado") },
  { key: 'strum', label: msg("Delay entre as notas"), min: 0, max: 0.5, step: 0.002, unit: 's', group: msg("Música"), hint: msg("Com mais de uma nota simultânea, quanto cada nota soa e sai depois da anterior; 0 = todas juntas. O Dedilhado, quando ligado, vale no lugar dele") },
  { key: 'pick', label: msg("Dedilhado"), min: 0, max: 1, step: 0.125, unit: msg("tempos"), group: msg("Música"), hint: msg("Com mais de uma nota simultânea, elas saem uma depois da outra com este intervalo, no andamento da música da zona, em vez de rasgueadas; segurar Correr deixa o intervalo pela metade. Pode mudar por estado em Dinâmica pelo estado") },
  { key: 'chordType', label: msg("Acorde"), min: 0, max: CHORD_TYPES.length - 1, step: 1, group: msg("Música"), hint: msg("Violão horizontal, Baixo horizontal e Clavemusicum: o acorde que sai com a nota da mira como base, uma nota por semínima ou todas juntas correndo. Pode mudar por estado em Dinâmica pelo estado") },
  { key: 'tuning', label: msg("Afinação"), min: 0, max: GUITAR_TUNINGS.length - 1, step: 1, group: msg("Música"), hint: msg("Escala Violão: a distância entre as notas de uma corda e as da seguinte, contada em graus da escala da zona, como nas cordas de um violão nesta afinação. Pode mudar por estado em Dinâmica pelo estado") },
  { key: 'tremolo', label: msg("Tremolo"), min: 0, max: 1, step: 0.05, unit: '×', group: msg("Música"), hint: msg("Tremer a mira dentro da mesma faixa do leque entorta a nota; 0 = desligado") },
  { key: 'vibratoDepth', label: msg("Vibrato natural: profundidade"), min: 0, max: 100, step: 1, unit: 'cents', group: msg("Música"), hint: msg("Quanto a afinação ondula para cada lado sozinha, mesmo com a mira parada (100 cents = 1 semitom); 0 = nota reta") },
  { key: 'vibratoRate', label: msg("Vibrato natural: velocidade"), min: 1, max: 12, step: 0.1, unit: 'Hz', group: msg("Música"), hint: msg("Ondulações por segundo") },
  { key: 'vibratoDelay', label: msg("Vibrato natural: atraso"), min: 0, max: 1.5, step: 0.05, unit: 's', group: msg("Música"), hint: msg("Tempo de nota reta antes de o vibrato começar a entrar") },
  { key: 'slideMax', label: msg("Slide máximo"), min: 0, max: 3, step: 0.25, unit: msg("semitons"), group: msg("Música"), hint: msg("Nota sustentada no clique: levar a mira para fora ou para dentro da célula sobe ou desce a nota até isto; 0 = sem slide") },
  { key: 'softTime', label: msg("Início suave: duração"), min: 0, max: 2, step: 0.05, unit: 's', group: msg("Música"), hint: msg("Quanto a nota leva para entrar com a mira junto do boneco; diminui conforme a mira começa mais longe, até entrar com força total no fim da célula") },
  { key: 'beamTime', label: msg("Saída do feixe"), min: 0, max: 2, step: 0.05, unit: 's', group: msg("Música"), hint: msg("Quanto o feixe do Slide leva para ir do boneco até o fim com o início mais suave; com o início mais brusco, um quarto disso. 0 = instantâneo") },
  { key: 'slapPop', label: msg("Slap e pop"), min: 0, max: 1, step: 1, group: msg("Música"), hint: msg("Som do Baixo elétrico: as cordas graves são batidas com o polegar (slap), num campo curto, largo e forte; as duas mais agudas são puxadas (pop), uma oitava acima, num campo que joga para cima. Num acorde, a nota mais grave é slap e as outras, pop") },
  { key: 'palmMute', label: msg("Abafado com a palma"), min: 0, max: 1, step: 1, group: msg("Música"), hint: msg("Som do Baixo elétrico: a palma da mão nas cordas deixa a nota curta e surda. Ela quase não sai do lugar, e o campo de força fica em volta do boneco, empurrando para longe dele") },
  { key: 'gallop', label: msg("Galope"), min: 0, max: 1, step: 1, group: msg("Música"), hint: msg("Segurando Atirar, a nota se repete no ritmo de galope da música da zona: uma colcheia e duas semicolcheias por tempo") },
  { key: 'chromatic', label: msg("Notas cromáticas"), min: 0, max: 1, step: 1, group: msg("Música"), hint: msg("Ligado: o instrumento toca todas as notas que a escala dele tem. Desligado: uma nota fora da escala da zona toca a nota da escala mais próxima. Pode mudar por estado em Dinâmica pelo estado") },
  { key: 'outTune', label: msg("Desafinação de fábrica"), min: 0, max: 100, step: 1, unit: 'cents', group: msg("Música"), hint: msg("Cada um deste item nasce desafinado até isto, para cima ou para baixo, e fica assim; vários juntos batem como num estádio. 0 = afinado") },
  { key: 'breath', label: msg("Fôlego"), min: 0, max: 40, step: 0.5, unit: 's', group: msg("Música"), hint: msg("Nota sustentada no clique: o pente vira segundos de sopro, e Fortississimo gasta o dobro de Mezzo-piano. Sem ar a nota morre e ela respira; 0 = desligado") },
  { key: 'airVol', label: msg("Sopro junto com a nota"), min: 0, max: 1.5, step: 0.05, unit: '×', group: msg("Música"), hint: msg("Volume do ar que soa junto com cada nota, sobre o som original do instrumento; 1 = como no original, 0 = quase sem ar. Não muda as respiradas entre as notas") },
  { key: 'toot', label: msg("Toot"), min: 0, max: 2, step: 1, group: msg("Música"), hint: msg("Numa escala com drone (Didgeridoo): a nota soprada mais forte que Correr segurado toca no lugar do drone. 1 = uma décima acima do drone, 2 = duas oitavas acima, 0 = Correr não muda a nota") },
  { key: 'tremoloRange', label: msg("Tremolo: limite"), min: 0.05, max: 3, step: 0.05, unit: msg("semitons"), group: msg("Música"), hint: msg("Até quanto a nota sobe ou desce para cada lado") },
  { key: 'ringNotes', label: msg("Notas ao estourar"), min: 0, max: 16, step: 1, group: msg("Música"), hint: msg("Saem em círculo") },
  { key: 'hangRows', label: msg("Fileiras"), min: 1, max: 2, step: 1, group: msg("Hangdrum"), hint: msg("Fileiras de notas em volta da nota central (ding)") },
  { key: 'hangNotes', label: msg("Notas da 1ª fileira"), min: 5, max: 9, step: 1, group: msg("Hangdrum") },
  { key: 'hangNotes2', label: msg("Notas da 2ª fileira"), min: 5, max: 9, step: 1, group: msg("Hangdrum") },
  { key: 'slideSnap', label: msg("Encaixe da vara"), min: 0, max: 100, step: 5, unit: '%', group: msg("Vara"), hint: msg("Com a vara parada, quanto a nota é puxada para a posição afinada mais perto; 0 = vara livre, afinada de ouvido") },
  { key: 'tongue', label: msg("Língua"), min: 0, max: 40, step: 1, unit: msg("posições/s"), group: msg("Vara"), hint: msg("Mover a vara mais rápido que isto com a nota segurada abafa a nota e toca a nova limpa na chegada; mais devagar, glissando. 0 = sempre glissando") },
  { key: 'valve1', label: msg("Gatilho em Fá"), min: 0, max: 7, step: 1, unit: msg("semitons"), group: msg("Vara"), hint: msg("Quanto Correr segurado desce o tubo (5 = uma quarta, o Fá); a vara fica mais curta. 0 = sem gatilho") },
  { key: 'valve2', label: msg("2ª válvula"), min: 0, max: 5, step: 1, unit: msg("semitons"), group: msg("Vara"), hint: msg("Quanto Correr segurado agachada desce mais (3 = do Fá ao Ré). 0 = sem 2ª válvula") },
  { key: 'registerBands', label: msg("Faixas"), min: 1, max: 3, step: 1, group: msg("Chave de registro"), hint: msg("Quantos registros o alcance da mira tem: perto o grave, longe os de cima") },
  { key: 'registerJump', label: msg("Salto da 2ª faixa"), min: 1, max: 24, step: 1, unit: msg("semitons"), group: msg("Chave de registro"), hint: msg("Quanto a 2ª faixa sobe sobre a 1ª, contado em graus da escala da zona para a nota ficar no tom (12 = uma oitava; 19 = uma oitava e uma quinta)") },
  { key: 'registerJump2', label: msg("Salto da 3ª faixa"), min: 1, max: 24, step: 1, unit: msg("semitons"), group: msg("Chave de registro"), hint: msg("Quanto a 3ª faixa sobe sobre a 2ª (9 = uma sexta)") },
  { key: 'synthCutoff', label: msg("Filtro: corte"), min: 0, max: 100, step: 1, unit: '%', group: msg("Synth"), hint: msg("Quanto do brilho o filtro deixa passar acima da nota: 0 = só o grave da nota, 100 = tudo") },
  { key: 'synthReso', label: msg("Filtro: ressonância"), min: 0, max: 100, step: 1, unit: '%', group: msg("Synth"), hint: msg("Reforça o som na altura do corte; no alto o filtro canta") },
  { key: 'synthEnv', label: msg("Filtro: envelope"), min: 0, max: 100, step: 1, unit: '%', group: msg("Synth"), hint: msg("No começo de cada nota o filtro abre até isto acima do corte e fecha rápido (o estalo da nota); 0 = sem") },
  { key: 'synthLfoDepth', label: msg("LFO: profundidade"), min: 0, max: 100, step: 1, unit: '%', group: msg("Synth"), hint: msg("Quanto o LFO abre e fecha o filtro sozinho (o wah); 0 = filtro parado") },
  { key: 'synthLfoRate', label: msg("LFO: velocidade"), min: 0.25, max: 8, step: 0.25, unit: msg("por tempo"), group: msg("Synth"), hint: msg("Ciclos do LFO por tempo da música da zona (1 = semínimas, 4 = semicolcheias)") },
  { key: 'synthDetune', label: msg("Desafinação dos osciladores"), min: 0, max: 50, step: 1, unit: 'cents', group: msg("Synth"), hint: msg("Os dois osciladores se afastam isto da nota, um para cima e um para baixo: o som bate e alarga; 0 = juntos") },
  { key: 'synthSub', label: msg("Sub-oscilador"), min: 0, max: 100, step: 1, unit: '%', group: msg("Synth"), hint: msg("Uma onda quadrada uma oitava abaixo da nota") },
  { key: 'synthDrive', label: msg("Distorção"), min: 0, max: 100, step: 1, unit: '%', group: msg("Synth") },
  { key: 'synthDelay', label: msg("Eco"), min: 0, max: 100, step: 1, unit: '%', group: msg("Synth"), hint: msg("Quanto da nota vai para o eco, que repete a cada três quartos de tempo da música da zona") },
  { key: 'effectTime', label: msg("Duração do efeito"), min: 1, max: 120, step: 1, unit: 's', group: msg("Efeito"), hint: msg("Doses acumulam: cada uma tem o seu tempo e os multiplicadores se multiplicam") },
  { key: 'effectSpeed', label: msg("Velocidade final"), min: 0.3, max: 2.5, step: 0.01, unit: '×', group: msg("Efeito"), hint: '1,33 = +33%; 0,78 = −22%' },
  { key: 'effectAccel', label: msg("Aceleração"), min: 0.3, max: 3, step: 0.01, unit: '×', group: msg("Efeito"), hint: '1,33 = +33%' },
  { key: 'cageSouls', label: msg("Limite de almas"), min: 1, max: 99, step: 1, unit: msg("almas"), group: msg("Gaiola"), hint: msg("Quantas almas cabem nesta gaiola; uma gaiola já no mundo guarda o limite com que nasceu") },
  { key: 'effectRamp', label: msg("Tempo da arrancada"), min: 0.1, max: 2, step: 0.05, unit: 's', group: msg("Efeito"), hint: msg("Com curva ease: quanto leva até a velocidade final") },
]
export const ITEM_PARAM_GROUPS = [...new Set(ITEM_PARAM_META.map(m => m.group))]

// ---------- Pontos per class (Chi, Pig, Ken, Hum) ----------
// How an item sits in the hands depends on the body: Pig and Ken can each have their own Pontos (the numbers of the
// Pontos group and the choices of the points editors); with none, the other one's, and with neither, Chi's. A person
// (the class Humano) has her own too; with none, Chi's (the engine then finds where her hand can hold the item)
export type PointClass = 'chi' | 'pig' | 'fox' | 'hum'
export const POINT_CLASSES = ['pig', 'fox', 'hum'] as const
const POINT_NUM_META = ITEM_PARAM_META.filter(m => m.group === 'Pontos')
const POINT_BOOL_KEYS = ['handOn', 'backOn', 'swapHands', 'grip2On', 'wingFlip'] as const
export const POINT_KEYS = [...POINT_NUM_META.map(m => m.key), ...POINT_BOOL_KEYS, 'pivotAt'] as (keyof ItemDef)[]
export type PointSet = Partial<ItemDef>
export type ClassPoints = Partial<Record<(typeof POINT_CLASSES)[number], PointSet>>
export const pointsOf = (d: ItemDef): PointSet => Object.fromEntries(POINT_KEYS.map(k => [k, d[k]])) as PointSet
/** The point class of a body's species ('pig', 'fox', 'human'; anything else is Chi's). */
export const pointClassOf = (species: string | null | undefined): PointClass => species === 'pig' ? 'pig' : species === 'fox' ? 'fox' : species === 'human' ? 'hum' : 'chi'
/** The item as a body of this class holds it: its own Pontos for Pig or Ken when it has them; with none, the other
 * one's (both have arms, and hold things almost the same way); with neither, Chi's (the item's own). */
export function classItem(d: ItemDef, cls: PointClass): ItemDef {
  const own = cls === 'chi' ? undefined : cls === 'hum' ? d.classPoints?.hum : d.classPoints?.[cls] ?? d.classPoints?.[cls === 'pig' ? 'fox' : 'pig']
  return own ? { ...d, ...own } : d
}

// a number a stance changes, within the Itens panel's limits for it
export const stanceParamMeta = (key: StanceParam) => ITEM_PARAM_META.find(m => m.key === key)!
const clampStanceParam = (key: StanceParam, n: number) => { const m = stanceParamMeta(key); return Math.min(m.max, Math.max(m.min, n)) }

// the "breaks after" defaults before v6 (weapons and instruments broke); a save with these numbers was never tuned
const V5_DURABILITY: Partial<Record<ItemId, number>> = {
  pistol: 40, smg: 35, rifle: 45, pump: 45, sniper: 30, launcher: 50, grenade: 20, bow: 25,
  flute: 12, sax: 12, trumpet: 12, guitar: 12, violin: 12, keys: 12, tambourine: 12, harp: 12,
}

// the stance tables until 24/12 (v2.39.0), when what her body did set the loudness: the dynamics that were not the
// general rule's (OLD_STANCE_DYNAMICS) and the numbers of the stances that have others now. A sheet saved with one of
// them takes the new table where nobody changed it
const OLD_DYNAMICS: Partial<Record<ItemId, Partial<Record<Stance, Dynamic>>>> = {
  oboe: { brood: 'pp' }, cimbasso: { brood: 'p', crouch: 'p', crouchRun: 'p' },
  vuvuzela: { brood: 'mf', crouch: 'mf', crouchRun: 'mf', crouchWalk: 'f', glide: 'f', idle: 'f', walk: 'f', run: 'ff', jump: 'ff', fly: 'fff', slide: 'fff' },
}
const OLD_SETS: Partial<Record<ItemId, Parameters<typeof defaultStances>[0]>> = {
  balalaika: { brood: { pellets: 1 }, crouch: { pellets: 2, strum: 0.06 }, fly: { arpBeat: 8 }, slide: { strum: 0.004, arpBeat: 8 } },
  harmonica: { brood: { pellets: 3 }, crouch: { pellets: 2 } },
  harpejji: { brood: { pellets: 3, int2: 2, int3: 6 }, crouch: { pellets: 2, int2: 5 } },
  cimbasso: { fly: { damage: 30 }, slide: { damage: 34 } },
}
/** A saved table (already checked) from before every stance played as loud: the stances nobody changed take the code's. */
function freshStances(id: ItemId, table: StanceTable) {
  // (those whose table was all Forte already have nothing old in it)
  if (id === 'guitar' || id === 'handsynth') return
  const was = { ...OLD_STANCE_DYNAMICS, ...OLD_DYNAMICS[id] }, sets = defaultStances(OLD_SETS[id]), now = CODE_ITEMS[id].stances
  // (saved before: most of its dynamics are the old ones)
  if (STANCES.filter(st => table[st].dyn === was[st]).length < 6) return
  const plain = (set: StanceTable[Stance]['set']) => JSON.stringify(set.filter(e => e.key !== 'noteFan' && !isIntervalKey(e.key)))
  for (const st of STANCES) {
    if (table[st].dyn !== was[st]) continue
    table[st].dyn = now[st].dyn
    const own = JSON.stringify(table[st].set), old = sets[st].set
    if (own === JSON.stringify(old) || own === plain(old)) table[st].set = structuredClone(now[st].set)
  }
}

// One item's saved numbers and choices over out[id] (each checked and clamped); v is the version the save was written in,
// which runs the migrations of older saves (the defaults file is always current).
function applySavedItem(out: Record<ItemId, ItemDef>, id: ItemId, s: any, v: number) {
  ITEM_PARAM_META.forEach(m => {
    const n = s[m.key]
    // a value equal to the one already there stays as it is (some code defaults sit outside the panel's range)
    if (typeof n === 'number' && Number.isFinite(n) && n !== out[id][m.key]) (out[id] as Record<string, unknown>)[m.key] = Math.min(m.max, Math.max(m.min, n))
  })
  // Update untouched Bicada defaults saved before v4, preserving custom tuning.
  if (id === 'peck' && !(v >= 4)) {
    const old = { meleeRange: 105, meleeArc: 30, meleeCooldown: 0.4, meleeTime: 0.24 }
    for (const key of Object.keys(old) as (keyof typeof old)[]) {
      if (s[key] === old[key]) out.peck[key] = DEFAULT_ITEMS.peck[key]
    }
  }
  // saved before blows had no interval (v5): every item's golpe goes back to 0 (the Bicada keeps its own)
  if (id !== 'peck' && !(v >= 5)) out[id].meleeCooldown = 0
  // saved before weapons and instruments never broke and the taco had blows (v6): an untouched old default takes
  // the new one (never breaks; 8 blows that come back on their own); custom numbers stay
  if (!(v >= 6)) {
    if (s.durability === V5_DURABILITY[id]) out[id].durability = DEFAULT_ITEMS[id].durability
    if (id === 'bat') {
      if (!s.mag) out.bat.mag = DEFAULT_ITEMS.bat.mag
      if (s.reloadTime === 1.1) out.bat.reloadTime = DEFAULT_ITEMS.bat.reloadTime
    }
  }
  // saved before the sniper fired on release (v2): it takes the new mode
  if (['semi', 'auto', 'burst', 'charge', 'release'].includes(s.fireMode) && !(id === 'sniper' && !(v >= 2))) out[id].fireMode = s.fireMode
  if (PATH_SHOWS.some(o => o.value === s.pathShow)) out[id].pathShow = s.pathShow
  // saved before the grenade showed its blast only with Fire held (v3): it takes the new default
  if (PATH_SHOWS.some(o => o.value === s.landShow) && !(id === 'grenade' && !(v >= 3))) out[id].landShow = s.landShow
  if (PIVOT_PARTS.some(o => o.value === s.pivotAt)) out[id].pivotAt = s.pivotAt
  ;(['autoReload', 'burstHold', 'slideFire', 'shellReload', 'hitscan', 'quantize', 'gliss', 'sustain', 'legato', 'softStart', 'circular', 'tonicOnly', 'slideBb', 'plunger', 'scaleMarks', 'drone', 'strumRoll', 'fretless', 'meleeInterrupt', 'pointClick', 'drawnSimple', 'drawnFollow', 'rebateTok', 'handOn', 'backOn', 'swapHands', 'grip2On', 'wingFlip', 'archery', 'spiralDescending', 'scope'] as const).forEach(k => { if (typeof s[k] === 'boolean') out[id][k] = s[k] })
  // saved before "Arco e Flecha" (v11): a bow whose points were never touched takes the new ones (both wings on it)
  if (id === 'bow' && !(v >= 11) && !s.handOn && !s.backOn && !s.pivotX && !s.pivotY) (['pivotX', 'handOn', 'handX', 'handY', 'backOn', 'backX', 'backY'] as const).forEach(k => { (out.bow as Record<string, unknown>)[k] = DEFAULT_ITEMS.bow[k] })
  if (ARPS.some(a => a.value === s.arp)) out[id].arp = s.arp
  // saved before the Slide (19/12: the beam was its own checkbox, Nota sustentada em feixe): the beam on with the
  // arpeggiator off is the Slide now; off on an instrument whose code plays the Slide, the Nota única
  if (typeof s.beam === 'boolean') {
    const under = out[id].arp, was: Arp = ARPS.some(a => a.value === s.arp) ? s.arp : under === 'slide' ? 'off' : under
    out[id].arp = s.beam && was === 'off' ? 'slide' : was
  }
  if (s.pitchSet === 'chord' || s.pitchSet === 'scale') out[id].pitchSet = s.pitchSet
  if (TREMOLO_AXES.some(a => a.value === s.tremoloAxis)) out[id].tremoloAxis = s.tremoloAxis
  if (HAND_DELAYS.some(a => a.value === s.handDelay)) out[id].handDelay = s.handDelay
  ;(['volMin', 'volMax'] as const).forEach(k => { if (typeof s[k] === 'number' && Number.isFinite(s[k])) out[id][k] = Math.max(0, Math.min(1, s[k])) })
  if (s.stances) {
    const before = out[id].stances
    out[id].stances = cleanStances(s.stances, before, clampStanceParam)
    // saved before the Notas cromáticas (no `chromatic` of its own): the stances that open them in the code keep it
    if (typeof s.chromatic !== 'number') for (const st of STANCES) {
      const own = before[st].set.find(e => e.key === 'chromatic')
      if (own && !out[id].stances[st].set.some(e => e.key === 'chromatic')) out[id].stances[st].set = withStanceSet(out[id].stances[st].set, 'chromatic', own.value)
    }
  }
  if (typeof s.voice === 'string' && s.voice in VOICE_IDS) out[id].voice = s.voice
  // saved before 24/12 (no Afastamento entre as notas of its own): twice the shots and the breath, whatever they were
  if (out[id].instrument && typeof s.noteFan !== 'number') {
    for (const k of ['mag', 'breath'] as const) if (typeof s[k] === 'number' && Number.isFinite(s[k])) out[id][k] = Math.min(ITEM_PARAM_META.find(m => m.key === k)!.max, Math.max(0, s[k] * 2))
    // the instruments that play chords by stance take the new spacing; a stance nobody changed (the code's but for the
    // new numbers), the new intervals
    if (CODE_ITEMS[id].noteFan > 0) {
      out[id].strum = CODE_ITEMS[id].strum
      if (s.stances) for (const st of STANCES) {
        const now = CODE_ITEMS[id].stances[st].set, before = now.filter(e => e.key !== 'noteFan' && !isIntervalKey(e.key))
        if (JSON.stringify(out[id].stances[st].set) === JSON.stringify(before)) out[id].stances[st].set = structuredClone(now)
      }
    }
    // the Violão's Nota única is a plucked note now
    if (id === 'guitar') out.guitar.sustain = CODE_ITEMS.guitar.sustain
  }
  if (s.stances && out[id].instrument) freshStances(id, out[id].stances)
  if (ACCEL_CURVES.some(c => c.value === s.effectCurve)) out[id].effectCurve = s.effectCurve
  if (EFFECT_LOOKS.some(c => c.value === s.effectLook)) out[id].effectLook = s.effectLook
  if (isSwingKind(s.heavyKind)) out[id].heavyKind = s.heavyKind
  if (isRebateKind(s.rebateAs)) out[id].rebateAs = s.rebateAs
  if (isDrawnMode(s.drawnMode)) out[id].drawnMode = s.drawnMode
  if (isDrawnMode(s.heavyDrawnMode)) out[id].heavyDrawnMode = s.heavyDrawnMode
  if (SPECIAL_KINDS.some(k => k.value === s.specialKind)) out[id].specialKind = s.specialKind
  { // saved before each blow had its own arc (v10): the kinds only, with the arcs of down (meleeArc), up and horizontal
    const old: Partial<Record<BlowKind, unknown>> = v >= 10 ? {} : { down: s.meleeArc, up: s.meleeArcUp, flat: s.meleeArcFlat }
    const arcOf = (kind: BlowKind) => { const a = old[kind]; return typeof a === 'number' && Number.isFinite(a) ? a : out[id].combo.find(c => c.kind === kind)?.arc ?? out[id].meleeArc }
    const combo = cleanCombo(s.combo, arcOf) ?? (v >= 10 ? null : cleanCombo(out[id].combo.map(c => c.kind), arcOf))
    if (combo) out[id].combo = combo
    const heavy = cleanCombo(s.heavyCombo, () => out[id].heavyArc)
    if (heavy) out[id].heavyCombo = heavy
  }
  if (Array.isArray(s.rebateChain)) out[id].rebateChain = s.rebateChain.map(cleanTransform).filter((t: Transform | null): t is Transform => !!t).slice(0, CHAIN_MAX)
  { const sc = cleanScales(s.scales); if (sc) out[id].scales = sc }
  // saved before the Espiral (v7): an instrument that had every scale on gets the new one too
  if (!(v >= 7) && out[id].instrument && ['primary', 'fifths', 'tension'].every(k => out[id].scales.includes(k as InstrumentScaleId)) && !out[id].scales.includes('spiral')) out[id].scales = cleanScales([...out[id].scales, 'spiral'])!
  // saved before the Campo harmônico (v9): an instrument that had every other scale on gets it too
  if (!(v >= 9) && out[id].instrument && (['primary', 'fifths', 'tension', 'spiral'] as InstrumentScaleId[]).every(k => out[id].scales.includes(k)) && !out[id].scales.includes('harmonic')) out[id].scales = cleanScales([...out[id].scales, 'harmonic'])!
  if (typeof s.trailColor === 'string' && /^#[0-9a-f]{6}$/i.test(s.trailColor)) out[id].trailColor = s.trailColor
  // Pig's and Ken's Pontos: a whole set each, from the item's own (Chi's) with the saved values over them
  if (s.classPoints && typeof s.classPoints === 'object') {
    const cp: ClassPoints = {}
    for (const c of POINT_CLASSES) {
      const src = s.classPoints[c]
      if (!src || typeof src !== 'object') continue
      const set = pointsOf(out[id]) as Record<string, unknown>
      POINT_NUM_META.forEach(m => { const n = src[m.key]; if (typeof n === 'number' && Number.isFinite(n)) set[m.key] = Math.min(m.max, Math.max(m.min, n)) })
      POINT_BOOL_KEYS.forEach(k => { if (typeof src[k] === 'boolean') set[k] = src[k] })
      if (PIVOT_PARTS.some(o => o.value === src.pivotAt)) set.pivotAt = src.pivotAt
      cp[c] = set as PointSet
    }
    out[id].classPoints = cp
  }
  // saved before instruments aimed instantly (v8): an untouched old Giro da mira takes the new default (0); custom numbers stay
  if (!(v >= 8) && s.turnRate === V7_TURN_RATE[id]) out[id].turnRate = DEFAULT_ITEMS[id].turnRate
  // saved before every weapon and instrument pushed her back in the air (v12): an untouched old Recuo no ar takes the
  // new default; custom numbers stay
  if (!(v >= 12) && id in V11_RECOIL_PUSH && s.recoilPush === V11_RECOIL_PUSH[id]) out[id].recoilPush = DEFAULT_ITEMS[id].recoilPush
  // the Violão saved before it had its own scale (no Afinação in the save): the scale and the notes of each stance are
  // the code's; the rest of its sheet stays
  if (id === 'guitar' && typeof s.tuning !== 'number') for (const k of GUITAR_NECK_KEYS) (out.guitar as Record<string, unknown>)[k] = structuredClone(CODE_ITEMS.guitar[k])
  // saved before the Violão horizontal (27/12, no Acorde of its own): the scale beside the Violão's, and each stance's chord
  if (id === 'guitar' && typeof s.chordType !== 'number') {
    if (out.guitar.scales.includes('guitar')) out.guitar.scales = cleanScales([...out.guitar.scales, 'guitarRing'])!
    for (const st of STANCES) {
      const own = CODE_ITEMS.guitar.stances[st].set.find(e => e.key === 'chordType'), rule = out.guitar.stances[st]
      if (own && !rule.set.some(e => e.key === 'chordType')) rule.set = withStanceSet(rule.set, 'chordType', own.value)
    }
  }
  // saved before one of the bass's techniques: the stances that play it in the code do
  if (id === 'ebass') for (const k of ['slapPop', 'palmMute', 'gallop'] as const) if (typeof s[k] !== 'number') for (const st of STANCES) {
    const own = CODE_ITEMS.ebass.stances[st].set.find(e => e.key === k), rule = out.ebass.stances[st]
    if (own && !rule.set.some(e => e.key === k)) rule.set = withStanceSet(rule.set, k, own.value)
  }
  // saved with the chords the stances first had (27/12), none of them changed: they take today's
  if (id === 'guitar' || id === 'ebass') {
    const chordOf = (d: ItemDef, st: Stance) => d.stances[st].set.find(e => e.key === 'chordType')?.value
    if (out[id].chordType === CHORD.major && STANCES.every(st => chordOf(out[id], st) === FIRST_CHORDS[st])) {
      out[id].chordType = CODE_ITEMS[id].chordType
      for (const st of STANCES) {
        const now = chordOf(CODE_ITEMS[id], st), rule = out[id].stances[st]
        rule.set = now === undefined ? rule.set.filter(e => e.key !== 'chordType') : withStanceSet(rule.set, 'chordType', now)
      }
    }
  }
}

// the Acorde of each stance on the Violão horizontal when it came out (standing, the item's: the major)
const FIRST_CHORDS: Partial<Record<Stance, number>> = {
  walk: CHORD.minor, run: CHORD.seven, brood: CHORD.add9, crouch: CHORD.dim, crouchWalk: CHORD.minorSeven, crouchRun: CHORD.halfDim,
  glide: CHORD.majorSeven, jump: CHORD.sus4, fly: CHORD.sixNine, slide: CHORD.fifth,
}

// Giro da mira the instruments had before v8 (now 0 = instant)
const V7_TURN_RATE: Partial<Record<ItemId, number>> = { sax: 120, violin: 420, keys: 300 }

// Recuo no ar the weapons and instruments had before v12 (the wind instruments are the strongest now)
const V11_RECOIL_PUSH: Partial<Record<ItemId, number>> = {
  pistol: 60, smg: 30, rifle: 50, pump: 420, sniper: 250, launcher: 500, grenade: 0, bow: 0,
  flute: 0, sax: 100, trumpet: 790, guitar: 0, violin: 0, keys: 0, tambourine: 0, harp: 0, hangdrum: 0,
}

const ITEMS_VERSION = 12
// what the defaults file (and "Salvar no game") keeps of each item: every number and choice the Itens panel edits
const ITEM_FILE_KEYS: (keyof ItemDef)[] = [...new Set<keyof ItemDef>([
  ...ITEM_PARAM_META.map(m => m.key), 'fireMode', 'pathShow', 'landShow', 'autoReload', 'burstHold', 'slideFire', 'shellReload', 'hitscan', 'quantize',
  'gliss', 'sustain', 'legato', 'softStart', 'circular', 'tonicOnly', 'slideBb', 'plunger', 'scaleMarks', 'drone', 'strumRoll', 'fretless', 'meleeInterrupt', 'pointClick', 'drawnSimple', 'drawnFollow', 'drawnMode', 'heavyDrawnMode', 'rebateTok', 'rebateAs', 'pivotAt', 'handOn', 'backOn', 'swapHands', 'grip2On', 'wingFlip', 'archery', 'arp', 'pitchSet', 'volMin', 'volMax', 'stances', 'voice', 'effectCurve', 'effectLook', 'combo', 'heavyCombo', 'heavyKind', 'specialKind', 'rebateChain', 'trailColor', 'scales', 'spiralDescending', 'tremoloAxis', 'handDelay', 'classPoints', 'scope',
])]
/** The items a defaults file gives (the code's, with the file over them). */
export function itemsOver(file: unknown): Record<ItemId, ItemDef> {
  const out = structuredClone(CODE_ITEMS)
  if (file && typeof file === 'object') ITEM_IDS.forEach(id => {
    const s = (file as Record<string, unknown>)[id]
    if (s && typeof s === 'object') applySavedItem(out, id, s, ITEMS_VERSION)
  })
  return out
}
/** The game's default items: the code's, with data/pigchicken/default-items.json over them. */
export const DEFAULT_ITEMS: Record<ItemId, ItemDef> = liveDefault('items', DEFAULTS_FILE, itemsOver)

/** The defaults file's content for a set of items (what "Salvar no game" writes). */
export function itemsDefaultsFile(items: Record<ItemId, ItemDef>) {
  // (a number only one item has is not in the others)
  return Object.fromEntries(ITEM_IDS.map(id => [id, Object.fromEntries(ITEM_FILE_KEYS.filter(k => items[id][k] !== undefined || CODE_ITEMS[id][k] !== undefined || !String(k).startsWith('bite')).map(k => [k, structuredClone(items[id][k])]))]))
}

/** Why a defaults file is not valid (an unknown item or field, or a value the game would change), or null. */
export function itemsFileProblem(value: unknown): string | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return 'O arquivo precisa ser um objeto com um campo por item.'
  const applied = itemsOver(value)
  for (const [id, fields] of Object.entries(value)) {
    if (!(ITEM_IDS as string[]).includes(id)) return `${id}: item desconhecido.`
    if (!fields || typeof fields !== 'object' || Array.isArray(fields)) return `${id}: precisa ser um objeto.`
    for (const [key, v] of Object.entries(fields)) {
      if (!(ITEM_FILE_KEYS as string[]).includes(key)) return `${id}.${key}: campo desconhecido.`
      if (JSON.stringify(applied[id as ItemId][key as keyof ItemDef]) !== JSON.stringify(v)) return `${id}.${key}: valor inválido ou fora dos limites.`
    }
  }
  return null
}

// The item the main player (p1) holds in the Pátio, announced when it changes (the Itens panel follows it)
let heldItem: ItemId | null = null
const HELD_EVENT = 'pigchicken-held-item'
export function announceHeldItem(id: ItemId | null) {
  if (id === heldItem) return
  heldItem = id
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(HELD_EVENT, { detail: id }))
}
// The class of the main player's body (Chi, Pig, Ken), announced when it changes: the Itens panel's Pontos follow it
let playerClass: PointClass = 'chi'
const CLASS_EVENT = 'pigchicken-player-class'
export function announcePlayerClass(cls: PointClass) {
  if (cls === playerClass) return
  playerClass = cls
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(CLASS_EVENT, { detail: cls }))
}
export const currentPlayerClass = (): PointClass => playerClass
export function subscribePlayerClass(onChange: (cls: PointClass) => void) {
  const handler = (e: Event) => onChange((e as CustomEvent<PointClass>).detail)
  window.addEventListener(CLASS_EVENT, handler)
  return () => window.removeEventListener(CLASS_EVENT, handler)
}
// what the main player holds right now (null: empty-handed, or the Pátio isn't running)
export function currentHeldItem(): ItemId | null { return heldItem }
export function subscribeHeldItem(onChange: (id: ItemId | null) => void) {
  const handler = (e: Event) => onChange((e as CustomEvent<ItemId | null>).detail)
  window.addEventListener(HELD_EVENT, handler)
  return () => window.removeEventListener(HELD_EVENT, handler)
}

const STORE = 'pigchicken-items-v1'
const EVENT = 'pigchicken-items'

// The items in three levels (lib/pigchicken/patio-tuning.ts), as the defaults file has them: the game's, the open
// Pátio's over them (base) and this browser's over those (value)
export function itemsTuning() {
  const game = itemsDefaultsFile(DEFAULT_ITEMS)
  return { game, ...effectiveTuning('items', game, raw => itemsDefaultsFile(itemsOver(raw))) }
}

// STORE (before 25/11: every item as this browser had it) becomes this browser's changes once, and goes
function migrateStore() {
  try {
    const saved = JSON.parse(window.localStorage.getItem(STORE) || 'null')
    if (!saved) return
    const out = structuredClone(DEFAULT_ITEMS)
    ITEM_IDS.forEach(id => { if (saved[id]) applySavedItem(out, id, saved[id], typeof saved._v === 'number' ? saved._v : 0) })
    setLocalTuning('items', deepDiff(itemsDefaultsFile(DEFAULT_ITEMS), itemsDefaultsFile(out)))
    window.localStorage.removeItem(STORE)
  } catch { /* storage unavailable */ }
}

export function loadItems(): Record<ItemId, ItemDef> {
  if (typeof window !== 'undefined') migrateStore()
  return itemsOver(itemsTuning().value)
}

export function saveItems(items: Record<ItemId, ItemDef>) {
  if (tuningLocked()) return
  keepLocalTuning('items', itemsTuning().base, itemsDefaultsFile(items))
  window.dispatchEvent(new CustomEvent(EVENT))
}

// a new default saved in the game: whoever holds the items reads them again
onGameDefault('items', () => { if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(EVENT)) })
// another Pátio, or its own items saved into it
subscribeTuning(part => { if (part === 'items' && typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(EVENT)) })

export function subscribeItems(onChange: (items: Record<ItemId, ItemDef>) => void) {
  const handler = () => onChange(loadItems())
  window.addEventListener(EVENT, handler)
  return () => window.removeEventListener(EVENT, handler)
}
