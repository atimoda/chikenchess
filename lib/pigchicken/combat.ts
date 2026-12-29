// PigChicKen combat in the Parquinho: the items she carries, firing, hitting, throwing, projectiles,
// target dummies and items lying on the ground. World coordinates (x grows into the world, y is the screen's).
import { msg, t as tr } from '../i18n'
import { PECK_CONTACT, peckPose, type Peck, type PeckPose } from './peck'
import { SCALE_BASE } from '../chicken/params'
import { ACT_HOLD_MS, hurtAct, swingAct, type NetAct } from './net-acts'
import { importItems, ITEM_TAKE_WAIT, ownedIn, type NetItemIn, type cleanDrops } from './net-items'
import { DRAWN_RECOVER, LIVE_HIT_GROW, LIVE_HIT_PAD, LIVE_MOVING, LIVE_NET, LIVE_REST, LIVE_KEEP, LIVE_WEDGE, SWING_PHASES, announceComboBlow, blowKind, followBlade, holdSwing, joinPath, liveLevel, nextCombo, comboBlow, pathPoint, pathPoints, pathAngle, pathEnd, pathSpan, swingCombo as comboOf, swingHitAt, swingLife, trimPath, type Swing, type SwingKind, type SwingPath } from './swing'
import { DEFAULT_RULE, rebateSound, type NoteEnv, type NoteOut, type RebateRule, type Transform } from './transforms'
import { SURFACE_BOUNCES, type PlaceEnv, type SurfaceRebate } from './sound-zones'
import { BIRDS, birdOut, birdPhrase, birdsFor, pickBird, type BirdId, type BirdSky, type BirdType, type UndeadMode } from './birds'
import { birdPerchParams, perchEnd, perchSeekIn, perchSit, perchStart, perchStep, type PerchState, type PerchWorld } from './bird-perch'
import { MISS_LOCK, skillDetune, skillLevel, skillMisses, skilledDef } from './instrument-skill'
import { ABDUCT_GAP, CHICK_SOUL_COLOR, farSpot, isLoneSpecies, newSoul, isWind, noteClass, originOf, shotClass, soulSpecies, stepAbductions, stepScares, weaponClass, type Abduction, type Scare, type Soul, type SoulMark, type SoulOrigin, type SoulWeapon } from './souls'
import { SOUL_FLIGHT, createSoulBrain, soulErrandStep, soulFollowStep, spreadSouls, type SoulAir, type SoulBrain, type SoulFollowParams } from './soul-follow'
import { newSoulRoam, roamLift, soulFleeStep, soulRoamStep, type SoulRoam } from './soul-roam'
import { POOP, newPoop, poopFall, poopHits, poopKnock, poopUnder, poopWait, type Poop } from './poop'
import { FRIEND_ORDER, SOUL_ACT, actClockStep, actDone, actLerp, hinderOf, huntOrder, newActClock, songDue, type SoulActClock, type SoulActParams, type SoulHelp, type SoulHinder } from './soul-acts'
import { birdClips, guideBird } from './bird-guide'
import { entryActParams, entryFollowParams, entryOf } from './soul-library'
import { boxContains, crossedTop, landing } from './box-tops'
import { WORLD_TOP } from './world'
import { UNDEAD_DEFAULTS, UNDEAD_MAX, deathNotes, deathSoundsFor, floorUnder, newUndead, stepUndead, type UndeadParams, type UndeadState } from './undead'
import { MUSIC_BAR, NOTE_FORCES, type NoteForces } from './note-force'
import { NOTE_LATE, REBATE_LIFE, REBATE_SPEED, inSector, judgeNote, shotPace, type NoteShot, type NoteShotEvent } from './note-shots'
import { FUSE_LIFE, NOTE_LOAD, POP_SPEED, fuseInto, fuseKeeps, fusedParts, isDefense, noteParts, popAngles, popGap, stickable, sticks, touches } from './note-fuse'
import { HEADSHOT, HEAD_SNAP, hitsHead, targetHead, type Head } from './headshot'
import { Headgear } from './headgear'
import { marksOf, type GearMarks, type GearWear } from '../chicken/gear-wear'
import { explosionImpulse, stepBlastMotion, type BlastBox, type BlastMotion } from './explosion'
import { CHEST_BOX, CHEST_GLOW, chestBlock, rollLoot, type ChestBlock, type ChestParams } from './chests'
import { emitFireworkEvent, queueFireworkBurst } from './firework-bus'
import { CAGES_MAX, CAGE_DENY, bringFront, cageCap, cageRoom, cageSouls, cageWorth, cageWithRoom, cycleCages, flashCage, newCage, stepCage, type CageState } from './cages'
import { BILL_FLY, EGGS_MAX, PIKS_PILE_MAX, PIKS_REWARD, addEggs, addPiks, burstBills, cleanEnemyPiks, cleanPiks, enemyDrop, launchBill, newPurse, rewardPiles, stepBillFly, stepPikFlights, stepPurse, tearBag, type BillFly, type EnemyPiks, type PikFlight, type Purse } from './piks'
import { CONSUMABLE_LIMITS, DEFAULT_ITEMS, INSTRUMENT_GUARD_HP, INSTRUMENT_WEAPON, bowed, hangOf, registersOf, isCage, isInventoryItem, isKey, isMineItem, isGoldEgg, isMoney, isPiks, isStaff, pizzicato, type AccelCurve, type EffectLook, type ItemDef, type ItemId } from './items'
import { arpGapBeats, arpHolds, arpIndex, arpOnReload, arpWalks, pitchOctave } from './items'
import { intervalsOf, type Intervals } from './chord-intervals'
import { factoryTune, tonicNote, tuneSemis } from './vuvuzela'
import { FIRST_IN_GROUP, INVENTORY_MAX, arrivalScale, clampInventoryLimit, groupStep, scaleStep, insertSorted, itemGroup, moveToSlot, wrapSlot, type ItemGroup } from './inventory'
import type { WeaponSound } from './sfx'
import { RACK_ITEM_START, rackRefillLimit, rackRespawnDelay } from './racks'
import { EnemyEffects } from './enemy-effects'
import { BLOOD, UNDEAD_PLUMES, type Wound } from './hurt-spray'
import { type FoeChange, glideMirror, isSharedTarget, netIdFor, type NetHit, type NetShot } from './net-world'
import { TAKE_WAIT, glideSoulMirror, importSouls, soulFromWho, soulWho, type NetGive, type NetSoulWho, type NetTake, type SoulMirror } from './net-souls'
import { hordeBody, hordeHat, HORDE_SCALE, hordeZombie, type HordeBody } from '../chicken/humanoid-horde'
import { HUMAN_SKEL } from '../chicken/humanoid'
import { ALIEN_DEATH, ZOMBIE_BITE, ZOMBIE_PUSH, ZOMBIE_TIMES, tuneZombies, spawnAlienRow, spawnZombieAt, spawnZombieBody, spawnZombies, stepEnemy, stepFormations, type AlienPatternDef, type EnemyEnv } from './enemies'
import { createFoeDoors, wallBetween } from './enemy-doors'
import type { RoomRect } from './house-rooms'
import { ALIEN_HORDE_NOTE_RANGE, resolveAlienHorde, type AlienHordeConfig } from './horde-aliens'
import { chorusField, createGroove, type ChorusField, type GrooveGain, type GrooveRules } from './groove'
import { createButtonChain, type ButtonNeed, type Progress } from './button-chain'
import { newTremolo, stepTremolo, type TremoloState } from './tremolo'
import { aimVolume } from './aim-volume'
import { arcAngle, assistPick, blendAngle, magnetSteer, type Magnet } from './aim-assist'
import { BOLT_HOP, BOLT_LIFE, BOLT_LIFE_SPECIAL, SHOCK_POWER, addShock, shockChain, type Shock } from './shock'
import { curveSide, launchDir, outPath, steerCurve } from './return-flight'
import { TAP_MARK_TIME, TAP_TIME, sticksMeet, type StickTap } from './sticks'
import { BATON_AIR, FLICK_AIR, batonLine, batonTouches, isFlick } from './baton'
import { LUNGE_AIR, isThrust, isTipTouch, lungePush, newFence, parryProgress, parryStops, startParry, stepFence, thrustContact, thrustEnd, thrustNow, type Fence } from './fencing'
import { HOOK_ARRIVE, HOOK_ARRIVE_TARGET, HOOK_KEEP, HOOK_REEL, HOOK_STEP, hookCast, hookPullSpeed, pullDelta, pullStep, spinRate, type HookHit } from './grapple'
import { CHAIN_DELAY, DECK_SIZE, burstReaches, burstsAlone, cardSpot, cardTouches, nextCard, type CardPhase } from './cards'
import { GuitarScale, HangScale, STAR_SCALE, STRINGS_SCALE, SlideScale, scaleAt, stringShift, type InstrumentScale, type SlideWay } from './instrument-scales'
import { FALL_TIME, LIP_FLIP, PEDAL_PUSH, PEDAL_SIZE, TONGUE_DIP, fallOf, sadWah, slideOfReach, stepMute, stepSlide, tongued, valveSemis, type SlideShape } from './trombone'
import { ORBIT_MAX, ballAt, newOrbit, spinSeconds, spreadPhases, stepOrbit, type Orbit } from './note-orbit'
import { FLOAT_DAMAGE, FLOAT_MAX, FLOAT_SIZE, launchVelocity, newFloat, reachSpeed, rungStep, stepFloat, type GlissFloat } from './gliss-float'
import { BREATH_DIP, BREATH_TIME, CELL_NOTE, DRONE_NOTE, MOUTH_SHUT, TOOT_DYNAMIC, TOOT_NOTE, breathIn, breathKind, droneDamage, type BreathKind, type Mouth, type NotePart } from './didgeridoo'
import { SYNTH_VOICE, synthOpen, synthPatch } from './hand-synth'
import { beamRise, cellReach, softFade, startForce, LEGATO_FADE, SUSTAIN_RELEASE, SUSTAIN_SPEED, SUSTAIN_STALE, TRAIL_FADE, bendVelocity, breathFill, breathOn, breathStep, pushTrail, releaseVelocity, slideBend, slideTo, sustainOn } from './sustain-note'
import { scaleParams } from './scale-params'
import { FIXED_INSTRUMENTS, markNetSeats, nearestSeat, seatKeepsJump, type FixedKind, type Seat } from './fixed-instruments'
import { starPath, starPoint, starCellAt } from './star-grid'
import { newStarHand, newStarRun, recordRun, stepStarHand, stepStarRun, type StarHand, type StarRun } from './star-play'
import { DYNAMICS, DYNAMIC_VEL, NO_MOVES, bindStance, dynamicGain, stanceItem, stanceOf, type Dynamic, type MoveBinds, type Stance } from './stance-dynamics'
import { drumKit, drumPiece, hatRing, newDrumState, padOf, stepDrums, type DrumHit, type DrumInput, type DrumKnock, type DrumPiece, type DrumState } from './drum-kit'
import { droneNote, droneStrum } from './balalaika'
import { BODY_PUSH, ballPush, carry, fieldMeets, fieldMeetsBox, fieldTargets, STRIKES, fieldPush, forceFieldOf, knockedAway, roundForce, roundMeets, roundMiddle, roundPush, shove, type ForceField } from './bass-field'
import { gallopAfter, gallopLength, nextGallop } from './gallop'
import { acrossBend, pickGap, tuningNow } from './guitar'
import { CHORD, RING_BRUSH, RING_FLASH, RING_STRUMS, ringItem, type RingFlash } from './guitar-ring'
import { SWEEP_GAP, newStringHand, stepStringHand, stringAlong, stringSlide, type StringHand } from './strings-play'
import { NO_EFFECTS, type ZoneEffects } from './zone-physics'
import { WIND_GRIP, blow as blowAlong, type SpinPull, type Wind } from './weather'
import { REGISTER_NAMES, REGISTER_SAID, nextRegister } from './clave'
import { aimUp, chordOn, createConductor, DEGREE_COLORS, NOTE_SYMBOLS, SCALES, type PitchSet } from './music'
import type { Drum, Held, Vibrato, VoiceId } from './synth'
import { AIR_VOICES } from './wind-air'
import { cleanDummyParams, dummyAnswerMidi, dummyStage, DUMMY_STAGE_MAX, type DummyParams } from './dummies'
import { canPress, press as pressButton, stepPress, type ButtonPress } from './button-limit'
import { stepSwitch, toggleSwitch, type HordeSwitch } from './horde-switch'
import { isSequencerLabel, meleeOnlyLabel } from './gong'

export type AimKind = 'point' | 'stick' | 'none'
// a string sounding on the Cordas soltas: its sound and its note in flight, the string's own note with the octave
// of a harmonic in it (`base`), what the place of the pluck added (`from`: -1, 0, 1) and where it was (`r0`)
type StringNote = { held: Held | null; bullet: Bullet | null; base: number; from: number; r0: number; bend: number }
// `late`: the plucks that wait their time (the front hand's, after the back hand's: "Atraso entre as mãos")
// `star`: the Estrela's own (lib/pigchicken/star-play.ts): her hands over it, the run of Correr, when each cell was last
// played (s of its `t`), the dynamic now and whether Atirar (or a trigger's least push) was held last frame
type StarPlay = { hands: StarHand[]; run: StarRun; struck: Map<number, number>; dyn: Dynamic; fireWas: boolean; t: number }
const newStarPlay = (): StarPlay => ({ hands: [newStarHand(), newStarHand()], run: newStarRun(), struck: new Map(), dyn: 'mp', fireWas: false, t: 0 })
// who sits where: the instrument she plays there and, at the Clavemusicum, the register Olhar pra cima left it in (`up`:
// held last frame; lib/pigchicken/clave.ts)
type Seated = { seat: Seat; owned: Owned; register: number; saidT: number; up: boolean }
// a note's symbol in the air (the Clavemusicum's notes are between the numbers)
const noteSym = (n: number) => { const i = Math.round(n) % NOTE_SYMBOLS.length; return NOTE_SYMBOLS[i < 0 ? i + NOTE_SYMBOLS.length : i] }
type HarpState = { hands: StringHand[]; notes: Map<number, StringNote>; plucked: Map<number, number>; late: { index: number; r: number; due: number; bonus: number }[]; t: number; star: StarPlay }
const newHarp = (): HarpState => ({ hands: [newStringHand(), newStringHand()], notes: new Map(), plucked: new Map(), late: [], t: 0, star: newStarPlay() })
/**
 * One hand over the Cordas soltas this frame (null: that hand is off the strings). `angle`: where it points from her
 * shoulder; `reach` and `kind`: like the aim's (setAimReach); `sharp`: Correr held, a stick or the keys pluck past
 * the strings' end (the sustenido); `fire` / `pressed`: this hand's own Atirar (a finger on the screen), when it is
 * not the player's.
 */
export type StringAim = { angle: number; reach: number; kind: AimKind; sharp?: boolean; fire?: boolean; pressed?: boolean; depth?: number }
// the Bateria (lib/pigchicken/drum-kit.ts): the kit's own state, the open Chimbal ringing now (to damp and stop it),
// when and how hard each piece was last hit (s of `t`, for the drawing) and what the page said this frame
// knocks: the last knocks on the hardware (a click between the pieces): where on the chart and when
type KitState = { st: DrumState; hat: Held | null; struck: Map<DrumPiece, { at: number; vel: number }>; knocks: { x: number; y: number; at: number }[]; t: number; input: DrumInput | null }
const newKit = (): KitState => ({ st: newDrumState(), hat: null, struck: new Map(), knocks: [], t: 0, input: null })

// where the instruments' sound goes (the Parquinho plugs the synth in)
export type MusicOut = {
  // vib: the item's "Vibrato natural" (the note's whole vibrato; missing = the voice's own)
  // (it may give back the note, so it can be cut short: the Hangdrum's "Cada nota interrompe a anterior")
  note: (voice: VoiceId, midi: number, at: number, dur: number, vel: number, fade?: number, vib?: Vibrato) => Held | null | void
  // (vel: its loudness, 0.8 when missing; the Nota sustentada no clique's comes from where the aim started it;
  // legato: tied to the note before it, the Ligadura: no attack; fade: the Início suave's fade-in, s, 0 at full
  // strength at once; missing: the voice's own attack)
  hold: (voice: VoiceId, midi: number, vib?: Vibrato, vel?: number, legato?: boolean, fade?: number) => Held | null
  // a note that can still be slid or cut short after it starts (the Cordas soltas' strings); without it, `note`
  pluck?: (voice: VoiceId, midi: number, at: number, dur: number, vel: number, vib?: Vibrato) => Held | null
  drum: (kind: Drum, at: number, vel?: number) => void
  // a hit of the Bateria (open: the Chimbal's pedal; light: a stroke of a roll); without it, `note` on the voice `kit`
  kit?: (piece: DrumPiece, at: number, vel: number, open?: number, light?: boolean) => Held | null
  // a knock on the Bateria's hardware (a click between its pieces); without it, the ambience's woodblock
  knock?: (kind: DrumKnock, vel: number) => void
}
// the ambience where a note is rebated (the song tells it): what it forces, the scale it fits, whose rule counts
export type NoteEnvFn = (shot: NoteShot, angle: number) => (Partial<NoteEnv> & { rule?: RebateRule; combo?: number }) | null
// what a point of the map plays (the layout's Zonas sonoras and Faixas fixas)
// the weather on what flies and stands (lib/pigchicken/weather.ts): the wind at a point, what a hurricane does to a
// thing there, and how hard each kind is pushed (1: the usual)
export type AirHooks = {
  wind: (x: number, y: number) => Wind
  pull: (key: object, x: number, y: number, dt: number) => SpinPull | null
  push: { notes: number; aliens: number; shots: number; bodies: number }
}
export type PlaceEnvFn = (x: number, y: number) => PlaceEnv | null
// a note going from (px, py) to (x, y) through the wall of a zone with life: which way it bounces, the zone's colour
// and whether that hit made it change (count: false only replays what another browser already counted)
export type ZoneWallsFn = (px: number, py: number, x: number, y: number, count: boolean) => { flipX: boolean; color: string; died: boolean } | null
// the Grade de blocos (lib/pigchicken/mine-round.ts), for what flies here. by: the local player it counts for (null:
// a preview or another browser's, which only meets the wall). note, shot: something going from (px, py) to (x, y)
// meets the wall of a closed block (null: no wall there); a note bounces off it or goes on (bounce), a shot stops
// and leaves its damage. blast: an explosion's damage on the blocks around. shock: a lightning weapon's blow along
// that line. blow: a Golpe from (x, y) over `arc` around `angle`, as far as `reach` (music: with an instrument).
type MineBounce = { flipX: boolean; normal?: [number, number] }
export type MineHooks = {
  note: (px: number, py: number, x: number, y: number, by: string | null) => (MineBounce & { bounce: boolean; color: string }) | null
  shot: (px: number, py: number, x: number, y: number, damage: number, by: string | null) => MineBounce | null
  blast: (x: number, y: number, r: number, damage: number, by: string) => void
  shock: (x1: number, y1: number, x2: number, y2: number) => void
  blow: (x: number, y: number, angle: number, arc: number, reach: number, damage: number, music: boolean, by: string) => void
}
function reflectVelocity(b: { vx: number; vy: number }, [nx, ny]: [number, number], scale = 1) {
  const dot = 2 * (b.vx * nx + b.vy * ny)
  b.vx = (b.vx - dot * nx) * scale
  b.vy = (b.vy - dot * ny) * scale
}
const SILENT: MusicOut = { note: () => {}, hold: () => null, drum: () => {} }
// a note in flight: its pitch, colour and how it sways
export type NoteInfo = { midi: number; color: string; sym: string; wave: number; phase: number; voice: VoiceId }
// a bird the Passaguá can catch apart from the enemies (a chick): its middle and radius in world px. Online, id:
// the number this browser's chick goes by in the lobby; net: another browser's chick (pid: whose, id: its id in
// the lobby), which is asked of that browser (catch: it hides here meanwhile)
// push: shoves it (a Passaguá whose player carries no Gaiola); style: the chick's look, kept by its soul
// soul: what it is as a soul (missing: a chick's; a Beija-flor-dourado gives its own, lib/pigchicken/gold-bird.ts)
export type Catchable = { x: number; y: number; r: number; catch: () => void; id?: number; net?: { pid: number; id: number }; push?: (vx: number, vy: number) => void; style?: number; soul?: (id: number) => Soul }

// a converted enemy leaving the scene: aliens become birds, zombies become happy people
// birds: their type, where they circle or perch, their next whistle and when they leave
export type Critter = {
  kind: 'bird' | 'person'; x: number; y: number; vx: number; vy: number; t: number; color: string; face: number; groundY: number
  look?: HordeBody // a person: the zombie it was (lib/chicken/humanoid-horde.ts)
  bird?: BirdId; homeX?: number; homeY?: number; whistleIn?: number
  soul?: SoulOrigin // a bird: the alien it was and how it became one (lib/pigchicken/souls.ts)
  perch?: PerchState | null // resting on a wire (lib/pigchicken/bird-perch.ts); null: it already tried
  poopIn?: number // a bird whose type has the power: s until its next dropping (lib/pigchicken/poop.ts)
}
// a soul let out of its owner's Gaiola: it flies with them as a friend (lib/pigchicken/soul-follow.ts) until it is
// called back (recallIn: s until it leaves for their Gaiola) or a Passaguá catches it. away: s since its owner left
// the game (it flies off); null while it has one. act, clock: what it does for and against its owner, and when
// (lib/pigchicken/soul-acts.ts); job: what it is off doing right now; acts: how many helps it has done; warned: the
// enemy it last warned of. roam: its outings to the wires, trees, platforms and objects around its owner
// (lib/pigchicken/soul-roam.ts)
export type FreeSoul = {
  soul: Soul; owner: string; x: number; y: number; face: number; t: number; brain: SoulBrain; params: SoulFollowParams; recallIn: number | null; away: number | null
  roam: SoulRoam
  poopIn: number // s until it may let a dropping fall (its entry's poopEvery; lib/pigchicken/poop.ts)
  act: SoulActParams; clock: SoulActClock; job: SoulJob | null; acts: number; warned: { id: number; at: number } | null
  // the real bird its entry takes after (lib/pigchicken/bird-guide.ts): the voice of its notes and the song it sings
  // now and then; sang: when it last did (s of the souls' clock)
  bird: string; sang: number
  // a 'friend' (a hummingbird): when it last broke her fall (s of the souls' clock) and the last item it brought her
  stepped: number; brought: Pickup | null
  // in a portal with its owner: where it was when she went in (it flies from there to the portal's centre) and how big
  // it is drawn meanwhile (1 .. 0 inside; missing: its own size)
  portal?: { x: number; y: number } | null; k?: number
}
// where a player is in a portal now (world px: its centre): going in or coming out, and how far (0..1)
export type SoulPortal = { mode: 'enter' | 'arrive'; x: number; y: number; k: number }
// what goes with the players from one Pátio to the next (each local player's): the inventory and the item in hand, the
// Gaiolas (the first one in front) with the souls in each, and the souls that were flying free with them (they come
// out of the portal with them)
export type WorldCarry = Record<string, { inv: Owned[]; cur: number; cages: { item: ItemId; cap: number; souls: Soul[] }[]; loose: Soul[]; piks?: number; eggs?: number }>
// an errand of a soul: fetching an item (fetch: on its way to it; carry: bringing it), a step under its owner's feet,
// a hunt (hunt: on its way to its prey), or something against her. t: s on it; item: the one it goes for or carries;
// side: the side of her it comes from; prey: what it hunts
export type SoulJob = { kind: 'fetch' | 'carry' | 'step' | 'hunt' | Exclude<SoulHinder, 'own' | 'none' | 'detune'>; t: number; item?: Pickup; side?: 1 | -1; prey?: HuntPrey }
// what a hunter goes for ("Caçar almas", lib/pigchicken/soul-acts.ts). Loose in the Pátio: a bird (critter) or an
// undead bird (target). Somebody else's: a soul flying free with them (soul; online, another browser's: mirror) or
// the souls in their Gaiolas (cage: a player of this browser; net: another browser's chicken)
export type HuntPrey = { critter: Critter } | { target: Target } | { soul: FreeSoul } | { mirror: SoulMirror } | { cage: string } | { net: { pid: number; slot: number } }
// whoever a blast, a shot or a blow reaches here: the players of this browser and the chicks that follow them.
type Actor = { id?: string; box: BlastBox; v?: { x: number; y: number }; push: (vx: number, vy: number, damage?: number) => void; wound?: () => Wound | null; head?: () => Head | null; face?: number; hp?: () => number; gear?: () => { hat: WornPiece; glasses: WornPiece }; setWear?: (w: GearWear) => void; snap?: (dir: number) => void }
// another browser's chicken, online: slot: which of its browser's; souls: how many its Gaiolas keep
// room: the house it is in
export type NetBody = { x: number; y: number; pid?: number; slot?: number; souls?: number; room?: string | null }
export const FIRE_DENY = 0.3 // s the reticle shakes when Atirar is pressed while the weapon reloads
export const CALLBACK_GAP = 0.2 // s between two souls called back
export const CALLBACK_GUARD = 0.5 // s after letting one out before a press on the Gaiola can call them back

// a platform's box. solid: she and the items lying around stand on it (default yes); shots: bullets, grenades and the
// beam stop at it (default yes); notes: the instruments' notes stop at it (default no, they go through); rebate: the
// notes (rebated ones and the instruments') bounce off it and play
// topsAt: a shaped one's tops at x (the lines of its outline that face up), where the falling things land (box-tops.ts)
// hard: an Objeto duro, which the characters cannot pass through from any side (a bot goes round it)
export type Box = { l: number; t: number; r: number; b: number; solid?: boolean; hard?: boolean; shots?: boolean; notes?: boolean; rebate?: SurfaceRebate; occludedAt?: (x: number, y: number) => boolean; topsAt?: (x: number) => number[] }
export { boxContains } from './box-tops'
// refill: seconds the gradual auto reload has counted toward the next shots coming back (reset whenever it is used).
// group: the inventory group it sits in (its own when taken; dragging it on the bar may change it)
// scale: the index in its item's `scales` it plays now (instruments with more than one scale)
// out: how many of it are away now (a staff that comes back, thrown; a deck's cards); flying: all of them are, and
// her wing is empty until one is back; specialAt: when its special is ready again, on the world's clock (missing: ready)
// next: a deck's card of the order that its next throw starts looking from (lib/pigchicken/cards.ts)
// back: of two (the Boomerangs), the one in hand is in the back wing (the front one went first)
// cage: a Gaiola's limit and the souls in it (lib/pigchicken/cages.ts); it goes with the item wherever it is
// tune: how far this one was born out of tune, a fraction (-1..1) of its item's Desafinação de fábrica (lib/pigchicken/vuvuzela.ts)
export type Owned = { item: ItemId; ammo: number; durability: number; refill?: number; group?: ItemGroup; scale?: number; out?: number; flying?: boolean; back?: boolean; next?: number; specialAt?: number; cage?: CageState; tune?: number }
export type Bullet = {
  x: number; y: number; vx: number; vy: number; dist: number; damage: number; pierce: number; hits: Set<number>; size: number; drop: number; range: number
  item: ItemId; t: number; explode: number; explodeDamage: number; fuse: number; bounce: number
  note?: NoteInfo; ring?: number // instruments: the note it carries; notes it lets out when it bursts
  explodePush?: number // snapshot of the item's blast force when fired
  ghost?: boolean // goes through walls and floating platforms (instruments' notes)
  bounces?: number // times it bounced off a "Rebate notas" surface
  remote?: boolean // another browser's shot (online): it flies and shows, never damages
  pid?: number // that browser
  by?: string // the local player who fired it (the Grade de blocos counts whose note or shot it was)
  // the Campo de força of a bass's note (lib/pigchicken/bass-field.ts; null: it has none), given on its first step
  field?: ForceField | null
  room?: ShotRoom // fired inside a house: it stops at that room's walls and touches nothing outside
  orbit?: Spin // a note spinning on one of the Hangdrum's balls (lib/pigchicken/note-orbit.ts)
  // a note of the glissando floating round her until Atirar is let go (lib/pigchicken/gliss-float.ts): whose, her
  // shoulder's offset from her body when it was born and her size
  float?: { f: GlissFloat; owner: string; ax: number; ay: number; scale: number }
  // a note of the Nota sustentada no clique (lib/pigchicken/sustain-note.ts): on while Atirar holds it (slow, its
  // trail growing); let go, the trail (flat x, y pairs) fades in `fade` s
  hold?: { on: boolean; trail: number[]; fade: number; vx0: number; vy0: number }
}
// a spinning note: its orbit, whose it is (the local player) and its number (online, to tell the others it ended).
// net: another browser's (pid), its ball's middle from that browser's chicken (dx, dy), its orbit's radius and where
// that chicken was last step (bx, by)
export type Spin = Orbit & { owner: string; id: number; net?: { pid: number; dx: number; dy: number; r: number; bx: number; by: number } }
// the room of a house for what is fired inside it (lib/pigchicken/house-rooms.ts): its walls and its floor
// (and where what lies in it rests: its ground floor and the floors of its storeys)
// rect, doors: where it is and its doors, for the enemies that come in (lib/pigchicken/enemy-doors.ts)
export type ShotRoom = { id: string; boxes: Box[]; groundY: number; floors?: readonly number[]; rect?: RoomRect; doors?: readonly RoomRect[] }
// the floor of a room an item falling from py to y this frame lands on: the highest storey's floor it crossed, else the
// ground floor once it got there; null while it is still falling
export function roomLanding(room: ShotRoom, py: number, y: number): number | null {
  let floor: number | null = null
  for (const f of room.floors ?? []) if (py <= f && y >= f && (floor === null || f < floor)) floor = f
  return floor ?? (y >= room.groundY ? room.groundY : null)
}
export type Boom = { x: number; y: number; r: number; life: number; color?: string }
export type Tracer = { x1: number; y1: number; x2: number; y2: number; life: number }
// a bolt of a shock, from one point to another: t counts up from before 0 (it shows a moment after the bolt it comes
// from) to life; special: a special's (thicker, longer); sky: the thunder's bolt from the sky
export type Bolt = { x1: number; y1: number; x2: number; y2: number; t: number; life: number; seed: number; special: boolean; sky?: boolean }
// a staff thrown that comes back (the Martelo de Thor): straight out for `left` px, then back to its owner's wing;
// hits: who it already hit on this leg. remote: another browser's (it only shows, back to where it left from: home)
export type Flight = {
  x: number; y: number; vx: number; vy: number; angle: number; spin: number; owned: Owned; owner: string; back: boolean; left: number; speed: number
  damage: number; push: number; hits: Set<number>; remote?: boolean; pid?: number; home?: { x: number; y: number }
  // its curve (lib/pigchicken/return-flight.ts). dir: where it heads; launch: where it was thrown to; reach: how long
  // the way out is; aim: where its owner aims now; side: the side it bends to; bend: how much it bends now (radians
  // over a leg, with the side's sign; it follows the aim softly); far: how far it was when it turned back
  dir: number; launch: number; reach: number; aim?: number; side: number; bend: number; far?: number
}
// a card of a deck (lib/pigchicken/cards.ts): thrown to (tx, ty), it floats there until someone touches it and it
// bursts, or its owner goes too far and it flies back. rank: which card of the deck; t: s in this phase; seed: its
// own sway and tilt; fuse: s until it bursts because another burst reached it; note: what a music deck's card keeps
// to play when it bursts; remote: another browser's (it only shows; net: its id there; home: where it left from)
export type Card = {
  id: number; rank: number; x: number; y: number; tx: number; ty: number; phase: CardPhase; t: number; seed: number; speed: number; angle: number
  item: ItemId; owned: Owned; owner: string; fuse?: number; note?: NoteInfo; remote?: boolean; net: number; home?: { x: number; y: number }
}
// the Corrente-gancho's hook (lib/pigchicken/grapple.ts): out along the aim from its owner's hand (hx, hy: where the
// chain starts this frame), latched and pulling (`hit`: on the world, her to the anchor (ax, ay); on someone, them to
// her, the hook riding on them at (ox, oy) from their middle), or reeling back to her hand. pull: the pull's speed;
// t: s in this phase; best / stall: how close the pull got and for how long it has not got closer.
// remote: another browser's (it only shows: out to where it latched over there, held a moment, back home)
export type Hook = {
  x: number; y: number; hx: number; hy: number; angle: number; speed: number; left: number; phase: 'out' | 'pull' | 'back'
  owned: Owned; owner: string; hit: HookHit | null; ax: number; ay: number; ox: number; oy: number
  pull: number; damage: number; t: number; best: number; stall: number; scale: number; flew?: boolean; room?: ShotRoom; remote?: boolean; latched?: boolean; home?: { x: number; y: number }
}
// by: the local player who threw it (Dano entre jogadores leaves her out)
export type Thrown = { x: number; y: number; vx: number; vy: number; spin: number; angle: number; owned: Owned; damage: number; hit: boolean; remote?: boolean; pid?: number; room?: ShotRoom; by?: string }
// x: centre, y: bottom. dummy targets break in stages and stay wrecked until notes mend them; aliens and zombies are removed; buttons never fall
// undead: what an alien leaves when its life runs out (lib/pigchicken/undead.ts); data is its UndeadState
// a horde button or a Baú with a mission (lib/pigchicken/button-chain.ts): what it waits for, whether it was locked in
// the last step and how the mission goes. on: it has begun; shown: the parts lit, easing up to `done`; pop: 1 → 0 after one more part
export type Mission = Progress & { on: boolean; shown: number; pop: number }
export type Gated = { need?: ButtonNeed; held?: boolean; mission?: Mission }
const MISSION_POP = 0.45
export type TargetKind = 'dummy' | 'alien' | 'zombie' | 'button' | 'undead'
/** What a Casa de ópera (lib/pigchicken/opera.ts) decides about its own zombies; null or false: the usual. */
export type ZombieRules = {
  prey: (t: Target) => { x: number; y: number } | 'stay' | null
  bite: (t: Target, at: { x: number; y: number }) => boolean // true: it was not a player
  cured: (t: Target) => boolean // true: the person stays with it
  beside: (t: Target) => number | null // whom a note on the beat also reaches
}
export type NoteCatcher = (ax: number, ay: number, bx: number, by: number, player?: string) => { x: number; y: number; ok: boolean } | null
export type Target = Gated & {
  id: number; kind: TargetKind; home: number; x: number; y: number; w: number; h: number; hp: number; maxHp: number; flash: number; wobble: number; vx: number; deadT: number
  face: number; state: string; animT: number; label?: string; data?: unknown
  // the room it is in (none: outside): what stands in a dome, and an enemy that came in by a house's door
  // (lib/pigchicken/enemy-doors.ts). Nothing fired or struck in another room reaches it
  room?: string
  // instruments: the harmony bar (full at maxHp converts), how long it stays still, its answer's cooldown, the tint of the last note
  // flat: under something heavy, as flat as a sheet for as long as it is held still
  harmony?: number; stun?: number; flat?: boolean; answerCool?: number; tint?: string
  // a headshot threw its head back: s since then, and the way it went
  snap?: { t: number; dir: number }
  // a horde button with a limit (lib/pigchicken/button-limit.ts): its presses and the gap between them
  press?: ButtonPress
  // a horde button in Modo switch (lib/pigchicken/horde-switch.ts): on or off, and when it calls the next ones
  hordeSwitch?: HordeSwitch
  // an Aliens button's own horde settings (lib/pigchicken/horde-aliens.ts)
  hordeAliens?: AlienHordeConfig
  // a horde button: its layout element's id and s left of the shake of a hit on it while locked. A creature: the
  // button that called it
  key?: string; deny?: number; wave?: string
  // the share of each hit it blocks (1 = immune right now): the temple's drums between beats, the dragon's head
  shield?: number
  // training dummies: their own params, the stage they are in, how long the tip bubble shows, the crack's jolt
  blast?: BlastMotion
  dummy?: DummyState
  // a dummy turned in the editor: its angle in degrees and the size of its own box (w, h are then the box around it)
  tilt?: { rot: number; w: number; h: number }
  // online (lib/pigchicken/net-world.ts): its id in the lobby; mirror: the owner's enemy drawn here (not moved here),
  // gliding to where the owner has it (netX, netY)
  net?: number; mirror?: boolean; netX?: number; netY?: number
  // what the soul it leaves will remember: the weapon that killed it, the instrument and the note that finished it
  soul?: SoulMark
  // shocked by a lightning weapon (lib/pigchicken/shock.ts): it shakes, stands still and blinks in x-ray
  shock?: Shock
  // a thing that answers a blow in its own way (a Bola de futebol, a Quadra's scoreboard: lib/pigchicken/football.ts)
  struck?: (hit: Struck) => void
}
// push: how hard the blow shoves; angle: the way it went (radians, y down)
export type Struck = { damage: number; push: number; angle: number; x: number; y: number }
// online (lib/pigchicken/net-share.ts): key, the layout element's id, the same in every browser; hold: s the owner's
// life for it is not taken (a hit here has not reached it yet)
export type DummyState = { params: DummyParams; stage: number; tipT: number; crackT: number; key?: string; hold?: number }
// how long a locked button shakes after a hit (s)
export const BUTTON_DENY = 0.35
// a horde alien's note: how far from a player it is still fired, and its Velocidade (before SHOT_PACE)
const HORDE_NOTE_SPEED = 520
// how long the tip stays up after it is destroyed (and after each hit while wrecked)
export const TIP_TIME = 8
export const TIP_AGAIN = 5
// a consumable's effect on her; the numbers are taken when it is used. Doses add up (several at once, of the same
// item or not): each one keeps its own timer and their multipliers multiply
export type Effect = { item: ItemId; left: number; total: number; speed: number; accel: number; curve: AccelCurve; ramp: number; look: EffectLook }
// how many doses of each look are running: the visual states stack up and coexist (buddha glow + fizz together)
export function lookDoses(list: readonly Effect[]): { buddha: number; fizz: number } {
  return { buddha: list.filter(e => e.look === 'buddha').length, fizz: list.filter(e => e.look === 'fizz').length }
}
export function combineEffects(list: readonly Effect[]): Effect | null {
  if (!list.length) return null
  const last = list[list.length - 1]
  return { ...last, left: Math.max(...list.map(e => e.left)), total: Math.max(...list.map(e => e.total)), speed: list.reduce((k, e) => k * e.speed, 1), accel: list.reduce((k, e) => k * e.accel, 1) }
}
// mirror: online, on a browser that does not own the lobby, the owner's id for it (lib/pigchicken/net-items.ts)
// room: the house it lies in (lib/pigchicken/house-rooms.ts): it rests on that room's floors and only whoever is in
// there sees it and takes it
// fly: a bill of Piks in the air (lib/pigchicken/piks.ts): it floats down instead of falling
export type Pickup = { id: number; owned: Owned; x: number; y: number; vy: number; resting: boolean; noPick: number; mirror?: number; room?: string; fly?: BillFly; vx?: number }
// a Baú of the layout (lib/pigchicken/chests.ts): x is its middle, y the floor it stands on. lid: 0 shut … 1 open
// (eased by the world's step); t: s since it opened; shake: s left of the shiver of a press that could not open it
// room: the house it stands in (only whoever is in there opens it)
export type Chest = Gated & { id: string; x: number; y: number; params: ChestParams; open: boolean; lid: number; t: number; shake: number; room?: string }
// what a player sees of the nearest closed Baú in reach: whether Pegar opens it, and what keeps it shut
export type ChestNear = { chest: Chest; block: ChestBlock | 'mission' | null }
export type Spark = { x: number; y: number; vx: number; vy: number; life: number; max: number; color: string; size: number }
// a peck's defence: while the beak is out, damaging notes and projectiles in its cone vanish in a little cloud
export type ParryZone = { x: number; y: number; angle: number; reach: number; arc: number }
// size: × the usual cloud (1); t below 0: it has not come out yet
export type Puff = { x: number; y: number; t: number; life: number; seed: number; color: string; size?: number }
export const PARRY_WINDOW = [0.12, 1] as const // fractions of the peck's time when the beak defends
export const PUFF_LIFE = 0.4
// the little clouds a shot leaves when it goes with a nota de defesa, each one smaller and further on
const SHOT_PUFFS = 4
export type FloatText = { x: number; y: number; text: string; life: number; color: string; size?: number }
export type { Swing } from './swing'

// species: her class's species ('pig', 'fox'): an empty hand of theirs hits with the chain or the tail
// invLimits: the most items of each category she carries (instruments, weapons, utilities; Personagem → Inventário)
// angle: the surface she clings to turned (radians, a wall or a ceiling she hangs from upside down); 0 standing
// vy: her vertical speed (px/s, down positive; none: 0): flying up or gliding down (lib/pigchicken/stance-dynamics.ts)
export type Body = { x: number; y: number; face: number; scale: number; grounded: boolean; state: string; vx: number; vy?: number; angle?: number; species?: string; invLimits?: readonly number[] }
export type FrameInput = {
  fire: boolean; firePressed: boolean; melee: boolean; throwHeld: boolean; throwReleased: boolean
  // with melee: the Golpe desenhado let go in this frame (the move the wing makes); none: a plain blow of the combo
  // (with Atirar still held: a flick's piece of the strong blow's drawing, a blow with the charge it has now)
  heavyPath?: SwingPath | null
  // the strong blow's "Arraste do golpe" while Atirar is held: where the pointer puts the blade (live), whether the
  // wing stays where the last flick's blow ended, and whether this hold already gave blows (letting go is none then)
  heavyLive?: { a: number; r: number } | null
  heavyOut?: boolean
  heavyDrawn?: boolean
  meleePath?: SwingPath | null
  // the live Golpe desenhado held: where the pointer puts the blade now (angle around the shoulder, share of the reach)
  meleeLive?: { a: number; r: number } | null
  // Golpe a cada flick: the drag goes on (or a piece of it waits), so the wing stays where the last blow ended
  meleeOut?: boolean
  // Golpe still down: 'press' (a key, a gamepad button: one blow a press) or 'draw' (the right button or a finger
  // drawing blows). Atirar pressed meanwhile on an item that shoots goes first (fireFirst)
  meleeHeld?: 'press' | 'draw' | null
  reload: boolean; pick: number; slot: number // pick: +1 / -1 cycles; slot: 1-based exact slot (keys, bar, wheel), 0 none
  groupPick?: ItemGroup | null // Próximo instrumento / arma / utilitário: the next item of that group
  // Próxima variação pressed: the held item's next variation (an instrument's next scale, round to the first; a
  // weapon shows its tambor)
  variation?: boolean
  // Controles → "Incluir variações / escalas…": the quick switch (pick) and the group switch go through the held
  // instrument's scales before the next item (off: straight to the next item)
  pickVariations?: boolean
  groupVariations?: boolean
  move?: { from: number; to: number; after: boolean } | null // a slot dragged on the bar, dropped before / after another
  toss?: { item: Owned; x: number; y: number } | null // an item dragged out of the bar, let go at this world point: thrown there as softly as it goes
  deselect?: boolean // empty hands without dropping anything; cancels prepared actions
  cancelFire?: boolean // UI, focus loss or a grabbed/portal chicken cancels preparation
  grab?: boolean // standing on an item: takes it (free slot) or swaps it with the held one (full inventory)
  grabHeld?: boolean // Pegar held down: every item she passes over is taken as if grab were pressed on it
  grabReleased?: boolean // Pegar let go in this frame (a Gaiola with no room for it is swapped in only by a whole press on it)
  grabRun?: boolean // that press came only from Correr's keys/buttons: on an item it does Correr's store, not Pegar
  // Correr pressed in this frame (from a source that stores: lib/chicken/engine.ts runStores): the item offered goes
  // into a free place of the inventory, never equipped, never swapped with another (nothing else: no Baú, no seat)
  runPressed?: boolean
  grabKeep?: boolean // seated: that press came only from the instrument's own binds (lib/pigchicken/instrument-binds.ts): it does not get her up
  // how deep the gamepad's Atirar (an analog trigger, RT) is pressed, 0..1 (0: not at all or no gamepad; a button that
  // only says on and off gives 1). The Estrela plays with its least push and is as loud as it is deep
  fireDepth?: number
  // the movement binds held (Correr, Agachar, Chocar, Pular, Esquerda / Direita): the Estrela's accumulator, Correr
  // held for the stance of her body, and the stance itself while she sits at a fixed instrument
  // (lib/pigchicken/stance-dynamics.ts)
  moves?: MoveBinds
}

export const SLOTS = INVENTORY_MAX
// Dano entre jogadores: a hit's push to the side at least this (px/s), and its knock up as a share of it
const PVP_MIN_PUSH = 90, PVP_LIFT = 0.35
// the micropausa: how fast time goes in it, and the least time between the end of one and the next (s), so that quick
// shots do not turn into slow motion
const STOP_TIME = 0.02, STOP_GAP = 0.12
const HEAD_COLOR = '#ff4d8d'
// s between two reminders to the other browsers of what was knocked off a player's head
const WEAR_SAY = 3
type WornPiece = { id: string; k: number } | null
// what a zombie's data says of its hat: the shots it took, how it looks (gear-wear.ts) and which way the last one went
type ZombieHat = { n: number; m: GearMarks; d: number }
// the inputs that switch items, cleared when something blocks switching
const NO_SWITCH = { pick: 0, slot: 0, groupPick: null }
// s from a beat a breath in or a drone's note still counts as on it
const BEAT_WINDOW = 0.07
const THROW_GRAVITY = 1500
const ITEM_GRAVITY = 1800
// a card of a deck: half its size (px), for the bursts that reach it; s another browser's card floats here at most
// (its burst or its way back may never arrive: the shots' queue drops the oldest when it is full)
const CARD_HALF = 14
const REMOTE_CARD_LIFE = 90
// an item on the floor, as a circle for the blows' hit areas (Golpe and Bicada): radius (px), centred this far above
// where it rests
export const PICKUP_HIT_R = 14 * 1.33
const SWING_PICKUP_R = PICKUP_HIT_R
// how much wider than an item's the reach of a Baú is (px each side): it is wider than an item
const CHEST_REACH_X = 30
// how near her feet (horizontally, vertically) an item on the floor counts as touching her body (offered to Pegar)
export const pickupReach = (scale: number) => ({ x: (46 * scale + 10) * 1.15, y: 60 * scale + 20 })
// that reach as a box around her feet (x, y): standing it is centred on them. Clinging to a wall or hanging upside
// down from a ceiling (`angle`, as lib/chicken/body-frame.ts's bodyBox) it turns with her and lies all on her body's
// side of the surface, the same size: hanging under a box it does not reach the items lying on top of it
export function pickupBox(x: number, y: number, scale: number, angle = 0) {
  const r = pickupReach(scale)
  if (Math.abs(angle) <= 0.05) return { l: x - r.x, r: x + r.x, t: y - r.y, b: y + r.y }
  // along the surface (t) and away from it (n, "up" for her)
  const tx = Math.cos(angle), ty = Math.sin(angle), nx = Math.sin(angle), ny = -Math.cos(angle)
  const xs: number[] = [], ys: number[] = []
  for (const a of [-r.x, r.x]) for (const u of [0, r.y * 2]) { xs.push(x + tx * a + nx * u); ys.push(y + ty * a + ny * u) }
  return { l: Math.min(...xs), r: Math.max(...xs), t: Math.min(...ys), b: Math.max(...ys) }
}
const inReach = (b: { l: number; r: number; t: number; b: number }, x: number, y: number) => x > b.l && x < b.r && y > b.t && y < b.b

const rand = (a: number, b: number) => a + Math.random() * (b - a)
// the Filhote's limits that the combat applies (Personagem → Filhote; lib/chicken/params.ts has the defaults)
export type BabyRules = { noStaffs: boolean; oneCage: boolean; noMelee: boolean; piu: boolean }
export const BABY_RULES: BabyRules = { noStaffs: true, oneCage: true, noMelee: false, piu: true }
// a Pegar refused by the category's limit (Personagem → Inventário)
const CATEGORY_FULL: Record<ItemGroup, string> = { 0: msg('Limite de instrumentos'), 1: msg('Limite de armas'), 2: msg('Limite de utilitários') }
const DEG = Math.PI / 180
// the Golpe desenhado: how much wider than the stretch the wing crossed in a frame its hit area is (so nothing slips
// between two frames)
const SWEEP_PAD = 6 * DEG
// a combo for an item that has none (never in the game: every item has one)
const DEFAULT_COMBO = comboOf(110)

export function createCombat() {
  let items: Record<ItemId, ItemDef> = structuredClone(DEFAULT_ITEMS)
  // the items she carries, grouped and in order (instruments, weapons, others); cur may be inv.length:
  // the empty slot (empty hands), which exists while there is room
  const inv: Owned[] = []
  let cur = 0
  // the Pátio's inventory limit (the same for every local player)
  let limit = INVENTORY_MAX
  let cooldown = 0, burstLeft = 0, reloadT = 0, bloom = 0, meleeCool = 0, kick = 0, throwT = 0, chargeT = 0, prevFire = false
  // the strong blow of a staff (Atirar held): the item being charged (null: not armed) and how long it has charged (s)
  let heavyItem: Owned | null = null, heavyT = 0
  // The item that received the last held-fire frame. A newly equipped weapon sees a fresh trigger press.
  let fireHeldItem: Owned | null = null
  // the item whose firing a Golpe interrupted while Atirar was held: it shoots again when the blow ends
  let fireResume: Owned | null = null
  // Atirar was pressed with Golpe held: the blow was cut and none comes out until the shot is over (redo: the pressed
  // blow it cut before the hit, which comes again if Golpe is still down)
  let fireFirst: { redo: boolean } | null = null
  let peck: Peck | null = null, peckPrep = 0, peckCool = 0
  let aimAngle = 0
  // the throw goes where the aim points, all the way round (not slowed by a heavy item's turn rate)
  let throwAngle = 0
  // the item in her wing when the throw started charging; another one in the wing (switched, grabbed) calls the
  // throw off until the button is let go, so the new item is never thrown by mistake
  let throwItem: Owned | null = null, throwVoid = false
  let consumption: { item: ItemId; left: number; total: number } | null = null
  let effects: Effect[] = []
  let noteRemoteBoxes: BlastBox[] = []
  // id: the local player it is (the souls act on their owner through it); the chicks have none
  // push(vx, vy, damage): damage is what the blow does, for a bird grabbed on a wall (lib/chicken/grab-damage.ts);
  // without it the push always takes it off. v: its velocity now (the Corrente-gancho's pull keeps it at its speed);
  // wound: what damage did to it since the last frame, for the feathers and the blood
  let blastActors: Actor[] = []
  // other catchable birds in the world (the chicks that follow her): where they are (world px, their middle and
  // size) and what to do when the Passaguá catches one (the Parquinho removes it)
  let catchables: Catchable[] = []
  // the wires of the Postes and Torres the birds rest on (the Parquinho keeps it up to date)
  let perchWorld: PerchWorld | null = null
  let nextId = 1
  const booms: Boom[] = [], tracers: Tracer[] = []
  // sounds to play this frame (the Parquinho drains it)
  const sounds: { kind: WeaponSound; item: ItemId | null }[] = []
  // the instruments whose arpeggiator Recarregar turned this frame (the Parquinho drains it and saves the next option)
  const arpTurns: ItemId[] = []
  // the real songs started this frame: the souls flying free and the birds' whistles (the Parquinho drains it:
  // lib/pigchicken/bird-song.ts)
  const songs: { bird: string; x: number; y: number }[] = []
  const sound = (kind: WeaponSound, item: ItemId | null = held()?.item ?? null) => {
    const d = item ? items[item] : null
    // instruments make musical sounds instead of the mechanical ones
    if (d?.instrument) {
      const root = music.noteFor(-Math.PI / 2, 'chord', pitchOctave(d), 0.5)
      // equipping: its weapon family being readied, softer than the gun's own (the 'draw' sound)
      const weapon = kind === 'equip' ? INSTRUMENT_WEAPON[item!] : undefined
      if (weapon) { sounds.push({ kind: 'draw', item: weapon }); return }
      // sitting at a fixed instrument (no weapon family): a very soft two-note sigh (low velocity, slow fade-in)
      if (d.voice === 'kit') { if (kind === 'equip') out.note('kit', 42, 0, 0.1, 0.2); return }
      if (kind === 'equip') { out.note(d.voice, root, 0, 0.14, 0.12, 0.06); out.note(d.voice, music.walk(root, 2, 'chord'), 0.1, 0.2, 0.1, 0.08) }
      // (the Violão reloads with one slap on muted strings, as the reload starts: lib/pigchicken/guitar-mute.ts)
      else if (kind === 'reload' && (d.voice === 'guitar' || d.voice === 'ebass')) sounds.push({ kind: 'muteSlap', item })
      else if ((kind === 'reloadDone' || kind === 'shell') && d.voice !== 'guitar' && d.voice !== 'ebass') out.note(d.voice, music.walk(root, 1, 'chord'), 0, 0.1, 0.35)
      else if (kind === 'dry') out.note('chip', root - 24, 0, 0.05, 0.25)
      else if (kind === 'bounce') out.drum('jingle', 0)
      // (a wind instrument's Fôlego: breathing in is its own sound)
      else if (kind === 'throw' || kind === 'swing' || kind === 'button' || kind === 'bite' || kind === 'alienDie' || kind === 'zombieDie' || kind === 'explode' || kind === 'breath') sounds.push({ kind, item })
      return
    }
    sounds.push({ kind, item })
  }
  let pumpT = 0
  // buttons hit this frame, bites she took, enemies down
  const pressed: string[] = []
  // parallel to 'aliens' entries in pressed: each button's own horde settings and world Y
  // (b: the button's id, for what waits for it)
  const pressedAliens: { cfg?: AlienHordeConfig; y: number; b?: string }[] = []
  // the same for the 'zombies' entries
  const pressedZombies: { b?: string }[] = []
  const chain = createButtonChain()
  const locked = (o: Gated) => !!o.need && !chain.done(o.need)
  // a note rebated or cancelled at (x, y) by a player here: one more for whatever waits for it, told right there
  function countNote(by: 'rebate' | 'cancel', x: number, y: number, player: string) {
    grooveGain(player, by)
    for (const o of [...targets, ...chests]) {
      if (!o.need || !chain.note(o.need, by)) continue
      const p = chain.progress(o.need)
      texts.push({ x, y: y - 24, text: `${p.done}/${p.total}`, life: 1, color: '#ffd166', size: 22 })
    }
  }
  // once a step, a locked button or Baú: each part of its mission done lights a segment, with a note higher than the
  // last one; the last part opens it, with the chord
  function stepGate(o: Gated, x: number, y: number, dt: number) {
    if (!o.need) { o.held = undefined; o.mission = undefined; return }
    const held = locked(o), now = chain.progress(o.need), was = o.mission
    const m: Mission = o.mission = { ...now, on: chain.begun(o.need), shown: was?.shown ?? now.done, pop: Math.max(0, (was?.pop ?? 0) - dt / MISSION_POP) }
    if (was && now.total === was.total && now.done > was.done && held) {
      m.pop = 1
      const chord = music.chord(true), k = Math.round((now.done / now.total) * (chord.length * 2 - 1))
      playNotes([{ midi: chord[k % chord.length] + 12 * (1 + Math.floor(k / chord.length)), at: 0, dur: 0.35, vel: 0.5 }], 'bells')
      burst(x, y - 34, 8, '#ffd166', 150, 2)
    }
    // (a horde called again starts from nothing at once)
    m.shown = m.shown > now.done ? now.done : m.shown + (now.done - m.shown) * Math.min(1, dt * 10)
    if (o.held && !held) { burst(x, y, 18, '#ffd166', 220, 3); playNotes(music.chord(true).slice(0, 3).map((midi, i) => ({ midi: midi + 12, at: i * 0.08, dur: 0.5, vel: 0.5 })), 'bells') }
    o.held = held
  }
  // what the horde buttons in Modo switch call in this step (the Pátio calls them where the player is, like a press)
  const autoSpawns: { what: 'aliens' | 'zombies'; n: number; cfg?: AlienHordeConfig; y?: number; b?: string }[] = []
  const enemyEffects = new EnemyEffects()
  const headgear = new Headgear()
  const kills = { aliens: 0, zombies: 0, bites: 0, undead: 0 }
  let view = { l: 0, r: 1280 }
  // the Pátio (its sides and its ceiling): the birds flying away are gone only once out of it (the Parquinho says it)
  let birdSky: BirdSky = { l: -Infinity, r: Infinity, t: WORLD_TOP }
  const bullets: Bullet[] = [], thrown: Thrown[] = [], targets: Target[] = [], pickups: Pickup[] = [], sparks: Spark[] = [], texts: FloatText[] = []
  // the lightning weapons: the bolts showing, the staffs thrown that are coming back, the world's clock (the
  // specials' cooldowns count on it) and how bright the sky still is from a special (1 right at the thunder)
  const bolts: Bolt[] = [], flights: Flight[] = []
  // the cards of the decks out in the world: flying, floating where they were thrown to, or on their way back
  const cards: Card[] = []
  // the Corrente-gancho's hooks out in the world, each local player's hand (where the chain starts) and the angle of
  // the chain spinning in it while Atirar charges
  const hooks: Hook[] = []
  const hands = new Map<string, { x: number; y: number }>(), spins = new Map<string, number>()
  // the targets a hook is pulling this frame: their blast motion is the pull's, not the fall's
  const hooked = new Set<Target>()
  let clock = 0, skyFlash = 0
  // y: the floor the rack stands on (a platform's top), or the ground when unset; room: the house it stands in (its
  // items lie in there)
  let gunShots = 0
  const racks: { x: number; item: ItemId; t: number; label: string; y?: number; respawnDelay: number; pickupId?: number; spawnX?: number; spawnY?: number; cageSouls?: number; refillLimit?: number; showTable?: boolean; hideName?: boolean; given: number; room?: string }[] = []
  // the Baús of the layout (the layout sync adds, moves and removes them) and the one each local player is next to
  const chests: Chest[] = []
  const chestNear = new Map<string, ChestNear>()
  // the fixed instruments of the layout (lib/pigchicken/fixed-instruments.ts) and the free one each player is next to
  const seats: Seat[] = []
  const seatNear = new Map<string, Seat>()
  // online: the Baús opened here this frame, for the sync to tell the other browsers (lib/pigchicken/net-chests.ts)
  const chestOpens: string[] = []
  let swing: Swing | null = null
  // the pecks defending right now (one per local player) and the little clouds of what they cancelled
  const parryZones = new Map<string, ParryZone>()
  // Each local player supplies the sectors covered this frame (one per segment for a drawn blow).
  // (parry: the Espada de esgrima's, which is no blow of its own and does not wear the blade)
  type Guard = { blow: Swing; origin: { x: number; y: number }; angle: number; arc: number; reach: number; parry?: boolean }
  const guards = new Map<string, Guard[]>()
  // who holds a Batuta: where it pointed last, its air's rest and the touch going on
  const batons = new Map<string, { angle: number; air: number; blow: Swing | null }>()
  // the fencers (Espada de esgrima, lib/pigchicken/fencing.ts), by player: the parry up now and the answer it opened
  const fences = new Map<string, Fence>()
  // the Baquetas (sticks.ts): s since each player's last knock, the strokes that show the knocks, and who plays a
  // game with them (true: the game makes the sound)
  const knocks = new Map<string, number>(), stickTaps: StickTap[] = []
  let tapTaken: ((who: string) => boolean) | null = null
  const addTap = (x: number, y: number, k: number) => { if (stickTaps.length > 40) stickTaps.shift(); stickTaps.push({ x, y, t: 0, k, seed: Math.random() * 99 }) }
  function tapSticks(d: ItemDef, origin: { x: number; y: number }, body: Body) {
    const { x, y } = sticksMeet(d, origin, body.face, body.scale), k = body.scale / SCALE_BASE, taken = !!tapTaken?.(active)
    knocks.set(active, 0); addTap(x, y, k)
    if (!taken) sounds.push({ kind: 'sticks', item: null })
    if (netOn) netActs.push({ who: active, act: { k: 'tk', s: -1, x: Math.round(x), y: Math.round(y), z: Math.round(k * 100) / 100, ...(taken ? { q: 1 } : {}) } })
  }
  const fenceOf = (id: string) => { let f = fences.get(id); if (!f) fences.set(id, f = newFence()); return f }
  const puffs: Puff[] = []
  // note shots (tiros-nota) in flight, what happened to them this frame (the song reads it), and the rule that
  // says which note a rebate plays (the song's fan; by default the note sequenced)
  const noteShots: NoteShot[] = []
  let noteLoad: number = NOTE_LOAD.default
  let forces: NoteForces = NOTE_FORCES
  const forceOf = (n: NoteShot) => (n.attack ? forces.attack : forces.defense)
  // (the Vuvuzela's blare is one note that leaves in several pieces)
  const bulletForce = (item: ItemId) => forces.attack / (items[item].tonicOnly ? Math.max(1, items[item].pellets) : 1)
  // the players inside a house, by player: what they fire and throw stays in that room
  const shotRooms = new Map<string, ShotRoom>()
  // the houses' rooms by house: what lies in one rests on its floors
  let houseRooms: ReadonlyMap<string, ShotRoom> = new Map()
  // a wall between a target and a player: they are in different rooms (lib/pigchicken/enemy-doors.ts)
  const apart = (t: Target, who: string = active) => wallBetween(t, shotRooms.get(who)?.id)
  const doors = createFoeDoors()
  // what lies in that room (none: outside) is the active player's: she is in there too
  const inHerRoom = (room: string | undefined) => (room ?? null) === (shotRooms.get(active)?.id ?? null)
  const noteEvents: NoteShotEvent[] = []
  let noteEnv: NoteEnvFn | null = null
  let placeEnv: PlaceEnvFn | null = null
  // what the Zona at a point does to the bodies there (zone-physics.ts): the factor on gravity and the x-ray look
  let zoneFx: ((x: number, y: number) => ZoneEffects) | null = null
  const gravityAt = (x: number, y: number) => zoneFx?.(x, y).gravity ?? 1
  // the share of a frame a point lives (a Zona's slow motion): what is there moves and counts down by it
  // the micropausa of a hit (`hitStop`, `headStop` of the item): this browser's players and shots all but stop for a
  // moment; so do the enemies, unless other browsers are watching them move. The music never stops.
  let stopLeft = 0, stopRest = 0
  const zoneTimeAt = (x: number, y: number) => zoneFx?.(x, y).time ?? 1
  const timeAt = (x: number, y: number) => zoneTimeAt(x, y) * (stopLeft > 0 ? STOP_TIME : 1)
  const foeTimeAt = (x: number, y: number) => netOn ? zoneTimeAt(x, y) : timeAt(x, y)
  // `item`: what one of this browser's players hit with
  function hitStop(item: ItemId | null | undefined, head: boolean) {
    const d = item ? items[item] : null, ms = d ? Math.max(d.hitStop, head ? d.headStop : 0) : 0
    if (ms <= 0 || stopRest > 0) return
    stopLeft = ms / 1000; stopRest = stopLeft + STOP_GAP
  }
  let air: AirHooks | null = null
  // one thing in the air: blown by the wind by its weight (grip), or taken round by a hurricane, the light ones at once
  function inAir(o: { x: number; y: number; vx: number; vy: number }, grip: number, push: number, dt: number, dry = false) {
    if (!air || push <= 0) return
    const pull = dry ? null : air.pull(o, o.x, o.y, dt)
    if (pull) {
      const k = pull.flung ? 1 : 1 - Math.exp(-(2 + grip * 6) * push * dt)
      o.vx += (pull.vx - o.vx) * k; o.vy += (pull.vy - o.vy) * k
      return
    }
    blowAlong(o, air.wind(o.x, o.y), grip * push, dt)
  }
  // the walls of the Zonas sonoras with life: a note crossing one bounces (count: it takes a point of the zone's life)
  let zoneWalls: ZoneWallsFn | null = null
  // mineQuiet: the blast being made is a block's own bomb, which does not hurt the blocks around
  let mine: MineHooks | null = null, mineQuiet = false
  // a peck defending at (x, y) cancels what is there, in a little cloud (parriedBy: the player who did it)
  let parriedBy = ''
  function parryAt(x: number, y: number, r: number, color: string) {
    for (const [id, z] of parryZones) {
      const dx = x - z.x, dy = y - z.y, dist = Math.hypot(dx, dy)
      if (dist > z.reach + r) continue
      let diff = Math.atan2(dy, dx) - z.angle
      diff = Math.atan2(Math.sin(diff), Math.cos(diff))
      if (Math.abs(diff) > z.arc / 2 && dist > 14 + r) continue
      puffs.push({ x, y, t: 0, life: PUFF_LIFE, seed: Math.random(), color })
      sound('puff', null)
      parriedBy = id
      return true
    }
    return false
  }
  // the combo: which blow of the sequence came last and how long ago the last swing ended (s)
  let lastStrong = false, swingCombo = 0, swingGap = Infinity
  // music: the beat and the harmony, the instruments' sound, the arpeggio's place, the violin's beam, the harp's glissando
  const music = createConductor()
  // a note's expression: the item's "Vibrato natural" and, on an instrument whose voice is the Synth, its patch
  // (lib/pigchicken/hand-synth.ts: the item's Synth numbers, the stance's over them, at the zone's tempo), on a wind the
  // volume of its air (Sopro junto com a nota)
  const vibOf = (d: ItemDef): Vibrato => {
    const vib: Vibrato = { depth: d.vibratoDepth, rate: d.vibratoRate, delay: d.vibratoDelay }
    if (d.voice === SYNTH_VOICE) vib.synth = synthPatch(d, music.secondsPerBeat())
    if (AIR_VOICES.has(d.voice)) vib.air = d.airVol
    return vib
  }
  let out: MusicOut = SILENT
  // (arpNext: the beat of the zone's music the arpeggiator's next note waits for while Atirar is held; NaN: none)
  let arpStep = 0, arpIdle = 0, arpNext = NaN, phraseBase = 0, glissLast = 0, glissSteps = 0, bonusTextT = 0
  let beam: { x1: number; y1: number; x2: number; y2: number; midi: number; color: string; target: number | null; bend?: number; vib?: number; item?: ItemId; rise?: { t: number; time: number } } | null = null
  // (beamCell: the cell the Slide's beam started on; on the Violão another string starts it anew)
  let beamHeld: Held | null = null, beamMidi = 0, beamCell = ''
  // the aim's tremolo (lib/pigchicken/tremolo.ts): semitones the held instrument's notes bend right now
  let trem: TremoloState = newTremolo(), tremBend = 0
  // "Tremolo: reage a" the movement along the string: the aim's reach when the note started (null: nothing playing)
  let tremReach: number | null = null
  // how far the aim reaches (0 at her … 1 far; lib/pigchicken/aim-volume.ts): the instrument's notes get louder with it
  let aimReach = 1
  // what that reach is: the pointer's own place ('point'), how far a stick is pushed ('stick') or nothing ('none': keys)
  let aimKind: AimKind = 'none'
  // the Cordas soltas (lib/pigchicken/strings-play.ts): her hands on the strings, the note each string sounds now
  // (to slide it, and to cut it when the string is plucked again) and when each one was last plucked (s of `t`)
  let harp: HarpState = newHarp()
  // her hands over the strings as the page gave them ([front, back]); null: one hand, the aim itself
  let stringAims: (StringAim | null)[] | null = null
  // the Bateria she sits at
  let kit: KitState = newKit()
  // where the reticle is, in world px (null: unknown, only the aim's angle): a deck's card flies there
  let aimPoint: { x: number; y: number } | null = null
  // Dinâmica pelo estado do boneco (lib/pigchicken/stance-dynamics.ts): what her body is doing right now (null:
  // sitting at a fixed instrument whose binds are its own, so the plain instrument plays), and for how long Pular has
  // been held sitting
  let stance: Stance | null = 'idle', seatJump = 0
  // Correr held in this frame (the Dedilhado picks faster with it); Agachar held (the Vara's 2nd valve and plunger)
  let runHeld = false, crouchHeld = false
  const stanceDefs = new WeakMap<ItemDef, Partial<Record<Stance, ItemDef>>>()
  // an instrument as it plays in her stance: its numbers with the stance's over them (the item itself when none change)
  const staged = (d: ItemDef): ItemDef => {
    if (!d.instrument) return d
    let out = d
    if (stance) {
      let by = stanceDefs.get(d)
      if (!by) stanceDefs.set(d, by = {})
      out = by[stance] ??= stanceItem(d, stance)
    }
    if (d.arp === 'repeat' || out.gallop > 0) out = repeated(out)
    if (seated?.register) out = registered(out, seated.register)
    return scaleOf(held(), d).stanceChords ? ringed(out) : out
  }
  // the Clavemusicum in the register Olhar pra cima left it in, octaves over its own
  const registerDefs = new WeakMap<ItemDef, Record<number, ItemDef>>()
  function registered(d: ItemDef, register: number) {
    let by = registerDefs.get(d)
    if (!by) registerDefs.set(d, by = {})
    return by[register] ??= { ...d, octave: d.octave + register }
  }
  // Repetir and the Galope play one note, the aim's, again and again: her stance's chord is for the patterns
  const repeatDefs = new WeakMap<ItemDef, ItemDef>()
  function repeated(d: ItemDef): ItemDef {
    let one = repeatDefs.get(d)
    if (!one) repeatDefs.set(d, one = d.pellets > 1 || d.chordType !== CHORD.one ? { ...d, pellets: 1, chordType: CHORD.one } : d)
    return one
  }
  // on the Violão horizontal (lib/pigchicken/guitar-ring.ts) the Acorde says how many notes sound, a crotchet apart;
  // all at once running; the arpeggiator's patterns walk them
  const ringDefs = new WeakMap<ItemDef, [ItemDef?, ItemDef?]>()
  function ringed(d: ItemDef) {
    const together = runHeld || (!!stance && RING_STRUMS.includes(stance)) || arpHolds(d) ? 1 : 0
    let by = ringDefs.get(d)
    if (!by) ringDefs.set(d, by = [])
    return by[together] ??= ringItem(d, !!together)
  }
  // a held note of the Synth follows her stance: when it changes, the note glides to the new stance's patch (`d`: the
  // instrument as it plays now)
  const patchedIn = new WeakMap<Held, Stance | null>()
  function followPatch(h: Held | null | undefined, d: ItemDef) {
    if (h) followVib(h, d)
    if (!h?.setPatch || d.voice !== SYNTH_VOICE || patchedIn.get(h) === stance) return
    patchedIn.set(h, stance)
    h.setPatch(synthPatch(d, music.secondsPerBeat()))
  }
  // a held note's vibrato follows her stance too (gliding, wider and slower): heldNote keeps the one it started with
  const vibNow = new WeakMap<Held, string>()
  const vibKey = (d: ItemDef) => `${d.vibratoDepth}/${d.vibratoRate}`
  function heldNote(d: ItemDef, ...args: Parameters<MusicOut['hold']>) {
    const h = out.hold(...args)
    if (h) vibNow.set(h, vibKey(d))
    return h
  }
  function followVib(h: Held, d: ItemDef) {
    const key = vibKey(d), was = vibNow.get(h)
    if (was === undefined || was === key) return
    vibNow.set(h, key)
    h.setVibrato?.(vibOf(d))
  }
  // what the stance's dynamic does to the loudness of an instrument's notes (1: Forte, or no stance)
  const dynGain = (d: ItemDef) => (stance && d.instrument ? dynamicGain(d.stances[stance].dyn) : 1)
  // an instrument's loudness right now: the aim's distance (Volume pela distância) times the stance's dynamic
  const noteVol = (d: ItemDef) => aimVolume(d.volMin, d.volMax, aimReach) * dynGain(d)
  // the dynamic a held note plays at (and spends breath at): her stance's; a drone's toot never softer than
  // TOOT_DYNAMIC (lib/pigchicken/didgeridoo.ts)
  const heldDyn = (d: ItemDef, toot = false): Dynamic | null => {
    const dyn = stance && d.instrument ? d.stances[stance].dyn : null
    return toot && (!dyn || DYNAMICS.indexOf(dyn) < DYNAMICS.indexOf(TOOT_DYNAMIC)) ? TOOT_DYNAMIC : dyn
  }
  const heldGain = (d: ItemDef, toot = false) => { const dyn = heldDyn(d, toot); return dyn ? dynamicGain(dyn) : 1 }
  // the held instrument's scale (lib/pigchicken/instrument-scales.ts) and its notes for the aim right now
  const scaleOf = (h: Owned | null | undefined, d: ItemDef): InstrumentScale => scaleAt(d.instrument ? d.scales : undefined, h?.scale)
  // where along the Cordas soltas the aim is, in the aim's reach: the pointer's own place; a stick's push, from her
  // to the strings' end (all the way is still the plain note); the keys have no distance: a plain note
  // (with Correr held, a stick or the keys are past the strings' end: the sustenido)
  function stringReachOf(kind: AimKind, reach: number, sharp = false) {
    const sh = STRINGS_SCALE.shape
    if (kind === 'point') return reach
    if (sharp) return 1
    if (kind === 'stick') return reach * (sh.stringEnd - 0.005)
    return sh.stringStart + (sh.stringEnd - sh.stringStart) * 0.8
  }
  const stringReach = () => stringReachOf(aimKind, aimReach)
  // her hands over the strings now ([front, back]; null: that hand is off them)
  const handAims = (): (StringAim | null)[] => stringAims ?? [{ angle: noteAngle(), reach: aimReach, kind: aimKind }, null]
  // the angle the scale's drawing is aimed at (from her shoulder, its middle): the item's own angle (which may go
  // through its muzzle instead, like the Trompete's) plus what the page says it is off by (setScaleAimOffset)
  const scaleOffsets = new Map<string, number>()
  const noteAngle = () => aimAngle + (scaleOffsets.get(active) ?? 0)
  // an instrument whose Notas cromáticas are off (in her stance): it only plays the zone's scale
  const chromaticOff = (d: ItemDef) => !!d.instrument && !(d.chromatic > 0)
  // ---------- Vara (the Trombone de vara: lib/pigchicken/trombone.ts) ----------
  // each player's slide: where it is (0 the 1st position … 1 the 7th), how fast it moves (its whole way a second, out
  // positive) and the plunger mute over the bell (0 open … 1 shut)
  const slides = new Map<string, { x: number; v: number; mute: number }>()
  const slideNow = () => { let st = slides.get(active); if (!st) slides.set(active, st = { x: 0, v: 0, mute: 0 }); return st }
  // what the Vara asks of the slide now: where it is, the valves held (Correr; Correr crouching both), the item's
  // Encaixe and Si♭ fixo
  const slideShapeOf = (d: ItemDef): SlideShape => {
    const st = slideNow()
    return { x: st.x, v: st.v, valve: valveSemis(runHeld, crouchHeld, d.valve1, d.valve2), snap: Math.max(0, Math.min(1, (d.slideSnap ?? 60) / 100)), fixed: !!d.slideBb, pedal: true }
  }
  // the slide one frame on toward the aim's reach (with the keys, to where the note under the aim is played), a little
  // late; and the plunger, shut while she crouches (Surdina desentupidor)
  function stepSlideOf(d: ItemDef, dt: number) {
    const sc = scaleOf(held(), d)
    if (!(sc instanceof SlideScale)) return
    const st = slideNow()
    const target = aimKind === 'none'
      ? sc.freeTarget(music, { angle: noteAngle(), reach: aimReach, set: d.pitchSet, octave: pitchOctave(d), span: d.span, free: true, snap: chromaticOff(d), slide: slideShapeOf(d) }).at
      : slideOfReach(aimReach)
    const next = stepSlide(st, target, dt)
    st.x = next.x; st.v = next.v
    st.mute = stepMute(st.mute, !!d.plunger && crouchHeld, dt)
  }
  function tones(d: ItemDef, angle = noteAngle()) {
    const sc = scaleOf(held(), d), reach = sc.id === 'strings' ? stringReach() : aimReach
    const q = { angle, reach, set: d.pitchSet, octave: pitchOctave(d), span: d.span, descending: d.spiralDescending, hang: hangOf(d), registers: registersOf(d), tuning: tuningNow(d.id, d.tuning), chordType: d.chordType, free: aimKind === 'none', snap: chromaticOff(d), ...(sc instanceof SlideScale ? { slide: slideShapeOf(d) } : {}) }
    // without its Notas cromáticas, a note outside the zone's scale plays the nearest one in it
    const fit = q.snap ? (m: number) => music.snap(m) : (m: number) => m
    // Arpejo ao arrastar a mira on the leque: the rung under the aim walks the lane's note up its arpeggio
    const rung = d.gliss && d.instrument && sc.id === 'primary' ? rungStep(reach) : 0
    // Nota única (the Vuvuzela): the zone's tonic in its register, wherever the aim is; one cell (a new one when the
    // register changes: her stance blowing it an octave up starts the note again, tied with the Ligadura)
    const tonic = d.instrument && d.tonicOnly ? tonicNote(music.zone.root, 60 + 12 * q.octave) : null
    if (tonic !== null) return {
      scale: sc, note: () => tonic, slap: () => false, voices: (_m: number) => [] as number[], hang: () => null, pool: () => [tonic],
      cell: () => `tonic${tonic}`, span: (): [number, number] => [0, 1], within: (): [number, number] => [0, 1], walk: (_from: number, _n: number, _set: PitchSet) => tonic,
      way: (): SlideWay => 'both', inhale: () => false, cluster: (_n: number): number[] | null => null, voiced: (_n: number, _ints: Intervals, _root: number, _auto: number[]): number[] | null => null,
      ties: (_from: string) => true, across: (): number | null => null, glide: (): number | null => null,
      color: (_m: number) => DEGREE_COLORS[0],
      drone: (): number | null => null, mouth: (): Mouth | null => null, toot: (_n: number): number | null => null,
      high: () => false, pedal: () => false, frets: (_notes: readonly number[]): number[] | null => null,
    }
    return {
      scale: sc,
      note: () => { const m = fit(sc.noteFor(music, q)); return rung ? sc.walk(music, m, rung, d.pitchSet, angle, reach, q) : m },
      // the aim between the Hangdrum's notes: a percussive slap instead of the clean note
      slap: () => sc.isSlap(music, q),
      // the other pipes sounding with a melody note (the Flauta tripla's drone and harmony pipe; none on the others)
      voices: (m: number) => sc.voices(music, q, m),
      // the Hangdrum's layout and the ball (or the gap) under the aim; null on another scale
      hang: () => { if (!(sc instanceof HangScale)) return null; const lay = sc.layout(music, q); return { lay, ...sc.touch(lay, angle, reach) } },
      pool: () => sc.pool(music, q),
      // the cell of the scale under the aim (a Nota sustentada no clique starts a new note when it changes)
      cell: () => sc.cellAt(music, q),
      // the stretch of reach that cell covers (a held note slides from end to end of it)
      span: () => sc.reachSpan(music, q),
      // the stretch of reach the cell under the aim covers in the aim's direction, on any scale (the Início suave)
      within: () => cellReach(r => sc.cellAt(music, { ...q, reach: r }), reach),
      // which way a held note there may slide, and whether it is played breathing in (the Gaita's draw notes)
      way: () => sc.slideWay(music, q),
      inhale: () => sc.inhale(music, q),
      // `n` notes on neighbouring cells (the Gaita's holes on one breath); null: the chord's notes around the aim's
      cluster: (n: number) => sc.cluster(music, q, n),
      // `n` notes by the item's intervals, `root` first (null: none asked for)
      voiced: (n: number, ints: Intervals, root: number, auto: number[]) => sc.voiced(music, q, n, ints, root, auto),
      // whether a held note in the cell `from` is tied to this one (the Harpejji and the Violão: only along its string)
      ties: (from: string) => sc.ties(music, q, from),
      // where the aim is across the strings (the Violão's tremolo across a held note's string; null: not this way) and
      // the note the Slide plays along the string without frets (null: the cell's own)
      across: () => sc.across(q),
      glide: () => sc.glideNote(music, q),
      walk: (from: number, n: number, set: PitchSet) => sc.walk(music, from, n, set, angle, reach, q),
      color: (m: number) => DEGREE_COLORS[sc.degreeOf(music, m, angle, reach) % DEGREE_COLORS.length],
      // the Didgeridoo's scale: its drone (null: a scale with none), the mouth's shape for the aim and the note blown
      // harder (the toot `n`; null: none)
      drone: () => sc.droneOf(music, q),
      mouth: () => sc.mouthAt(music, q),
      toot: (n: number) => sc.tootAt(music, q, n),
      // the Vara's pedal under the aim (its big, slow note, twice the breath)
      // the two highest strings of a neck, the ones a bass pops (Slap e pop; the others are slapped with the thumb)
      high: () => sc instanceof GuitarScale && sc.touch(q).string >= sc.strings - 2,
      pedal: () => sc instanceof SlideScale && sc.pedalAt(music, q),
      // the cells that play some notes, on a scale where her stance says the chord (null: another scale)
      frets: (notes: readonly number[]) => sc.cellsOf(music, q, notes),
    }
  }
  // ---------- Aim Assist (lib/pigchicken/aim-assist.ts) ----------
  // each player's scale drawing in the world: its middle (her shoulder) and radius (setScaleFan)
  const scaleFans = new Map<string, { x: number; y: number; r: number }>()
  // ---------- Notas giratórias (lib/pigchicken/note-orbit.ts) ----------
  // each player's Hangdrum balls that still ring: the sound of the last note played on each ball and its notes
  // (spinning or not), so the next one on the same ball can cut them
  const hangBalls = new Map<string, Map<number, { held: Held[]; bullets: Bullet[] }>>()
  const ballsOf = (id: string) => { let m = hangBalls.get(id); if (!m) hangBalls.set(id, m = new Map()); return m }
  // a new note on that ball: the last one stops ringing (fast, like a hand on the steel) and stops spinning
  function cutBall(id: string, ball: number) {
    const last = hangBalls.get(id)?.get(ball)
    if (!last) return
    for (const h of last.held) h.stop(0.04)
    for (const b of last.bullets) if (b.orbit) b.orbit.left = 0
    hangBalls.get(id)!.delete(ball)
  }
  // ---------- Dedilhado (lib/pigchicken/guitar.ts) ----------
  // each player's picked notes still to leave the instrument: the note as it will fly, the seconds until it does (its
  // sound was already scheduled for then) and how far from the aim it goes (its place in the fan)
  // (chord: the Nota sustentada it belongs to, by its notes in flight, and what starts its sound: held with the rest,
  // or, when the chord was let go before its turn, plucked and flying off at once)
  const picks = new Map<string, { b: Bullet; left: number; off: number; chord?: { bullets: Bullet[]; speed: number; play: (held: boolean) => void } }[]>()
  // one frame of them: a note whose time came leaves from where the instrument is now, toward where she aims now
  function stepPicks(dt: number, muzzle: { x: number; y: number }) {
    const list = picks.get(active)
    if (!list?.length) return
    for (const p of list) {
      p.left -= dt
      if (p.left > 0) continue
      const b = p.b, on = !!p.chord && sustains.get(active)?.bullets === p.chord.bullets, speed = p.chord && !on ? p.chord.speed : Math.hypot(b.vx, b.vy), a = aimAngle + p.off
      b.x = muzzle.x; b.y = muzzle.y; b.vx = Math.cos(a) * speed; b.vy = Math.sin(a) * speed; b.room = shotRooms.get(active)
      if (p.chord && b.hold) {
        b.hold = { on, trail: [b.x, b.y], fade: 0, vx0: b.vx, vy0: b.vy }
        if (on) p.chord.bullets.push(b)
        p.chord.play(on)
      }
      bullets.push(b)
      if (netOn && !on) netShots.push(shotOf(b))
      if (b.note) burst(muzzle.x, muzzle.y, 2, b.note.color, 110, 3)
    }
    const left = list.filter(p => p.left > 0)
    if (left.length) picks.set(active, left); else picks.delete(active)
  }
  // ---------- Violão horizontal (lib/pigchicken/guitar-ring.ts) ----------
  // each player's chord going on: what it is played on, the notes sounding or still to (the cells that flash) and the
  // sounds already scheduled, with the seconds until each
  const ringChords = new Map<string, { h: Owned; scale: number; flashes: RingFlash[]; next: { held: Held; left: number }[] }>()
  // the notes still to come are called off (another chord, another item or scale); the ones ringing ring on
  function cutRing(id: string) {
    const r = ringChords.get(id)
    if (!r) return
    for (const n of r.next) if (n.left > 0) n.held.stop(0.03)
    r.next = []; r.flashes = r.flashes.filter(f => f.age >= 0)
    picks.delete(id)
  }
  function stepRing(dt: number) {
    const r = ringChords.get(active)
    if (!r) return
    if (held() !== r.h || (r.h.scale ?? 0) !== r.scale) { cutRing(active); ringChords.delete(active); return }
    for (const n of r.next) n.left -= dt
    for (const f of r.flashes) f.age += dt
    r.next = r.next.filter(n => n.left > 0); r.flashes = r.flashes.filter(f => f.age < RING_FLASH)
    if (!r.next.length && !r.flashes.length) ringChords.delete(active)
  }
  // ---------- Nota única dragged on the Violão's necks ----------
  // each player's last cell played with Atirar held, the one before it and for how long: the aim dragged into another
  // cell plays it (not straight back into the last one: a hand trembling on the line between two would repeat them)
  const dragCells = new Map<string, { cell: string; from: string; t: number }>()
  const DRAG_BACK = 0.12
  // ---------- Tremolo de rasgueado (lib/pigchicken/balalaika.ts) ----------
  // each player's next strum (up: true) and the notes of its last one still ringing, which the next strum of the
  // tremolo damps (the same strings struck again)
  const strumUps = new Map<string, boolean>()
  const strumRings = new Map<string, Held[]>()
  // ---------- Notas do glissando (lib/pigchicken/gliss-float.ts) ----------
  // each player's notes floating round her while the charge goes on
  const glissFloats = new Map<string, Bullet[]>()
  // a note of the glissando leaves the instrument and floats round her
  function addFloat(d: ItemDef, item: ItemId, k: number, midi: number, voice: VoiceId, origin: { x: number; y: number }, muzzle: { x: number; y: number }) {
    const body = lastBody
    if (!body) return
    const b: Bullet = {
      x: muzzle.x, y: muzzle.y, vx: 0, vy: 0, dist: 0, damage: 0, pierce: d.pierce, hits: new Set(), size: d.size * FLOAT_SIZE, drop: 0, range: d.range,
      item, t: 0, explode: 0, explodeDamage: 0, fuse: 0, bounce: d.bounce, ghost: true, by: active, room: shotRooms.get(active),
      note: { midi: midi + detuneNow(), color: tones(d).color(midi), sym: noteSym(midi + k), wave: d.wave, phase: rand(0, Math.PI * 2), voice },
      float: { f: newFloat(k, muzzle.x - origin.x, muzzle.y - origin.y, Math.random()), owner: active, ax: origin.x - body.x, ay: origin.y - body.y, scale: body.scale || 1 },
    }
    bullets.push(b)
    const list = glissFloats.get(active)
    if (list) list.push(b); else glissFloats.set(active, [b])
  }
  // the charge called off: her floating notes vanish in a puff
  function dropFloats(id: string) {
    for (const b of glissFloats.get(id) ?? []) {
      const i = bullets.indexOf(b)
      if (i < 0) continue
      bullets.splice(i, 1)
      burst(b.x, b.y, 3, b.note?.color ?? '#ffffff', 60, 2)
    }
    glissFloats.delete(id)
  }
  // Atirar let go: her floating notes fly where the main note went, side by side with it
  function launchFloats(id: string, shot: { angle: number; speed: number } | null, d: ItemDef, charge: number) {
    const list = glissFloats.get(id) ?? []
    glissFloats.delete(id)
    for (const b of list) {
      if (!b.float || !bullets.includes(b)) continue
      if (!shot) { const i = bullets.indexOf(b); bullets.splice(i, 1); continue }
      const v = launchVelocity(shot.angle, shot.speed, b.float.f.seed)
      b.vx = v.vx; b.vy = v.vy; b.drop = d.drop; b.dist = 0
      b.damage = d.damage * FLOAT_DAMAGE * (0.3 + 0.7 * charge)
      delete b.float
      if (netOn) netShots.push(shotOf(b))
    }
  }
  // ---------- Início suave (lib/pigchicken/sustain-note.ts) ----------
  // how hard a note starts now: 0 with the aim at the near end of its cell … 1 at the far one, or with no distance (keys)
  const forceNow = (d: ItemDef) => (aimKind === 'none' ? 1 : startForce(aimReach, ...tones(d).within()))
  // its fade-in, s (undefined: Início suave off, or a note tied to the last one: the voice comes in its own way)
  const fadeNow = (d: ItemDef, tied = false) => (d.softStart && !tied ? softFade(forceNow(d), d.softTime) : undefined)
  // ---------- Nota sustentada no clique (lib/pigchicken/sustain-note.ts) ----------
  // each player's note held now: the cell it began in, its sound (and the note under each sound, to slide it), its
  // notes in flight, the aim's reach when it began, the item's speed to let them go at and when it was last held
  // gain0, gain: what her stance's dynamic did to its loudness when it started and its loudness now, of that (the
  // sound follows her stance's dynamic, and the breath in of the Respiração circular)
  // span: the stretch of the aim's reach its cell covers (the slide's ends)
  // way: which way it may slide; inhale: played breathing in (the Gaita's draw: it gives breath back)
  // drone: a drone's note (the Didgeridoo's scale): whether it is the toot, when its note in flight began, the cell
  // the mouth is shaped for and whether it is closed (breathing in)
  // a0: the aim's direction when it began (side-bend); half: subdivided cell (Harpejji, Violão) slide state at start
  // rush: the Vara's slide moving fast (the tongue: the note dips, and the new one comes in where it stops); pedal: the
  // Vara's pedal (twice the breath); mute: the plunger as the note has it now; bendNow: the bend curving its note in flight now
  type Sustain = { a0: number; x0: number | null; cell: string; voices: { base: number; held: Held | null; bend: number }[]; bullets: Bullet[]; r0: number; span: [number, number]; way: SlideWay; inhale: boolean; speed: number; seen: number; gain0: number; gain: number; drone?: { toot: boolean; t0: number; mouth: string; shut: boolean }; rush?: boolean; pedal?: boolean; mute?: number; bendNow?: number }
  const sustains = new Map<string, Sustain>()
  let sustainSeen = false
  // Respiração circular (lib/pigchicken/didgeridoo.ts): each player's breath in while the note goes on: the one asked
  // for (kind, at: the clock it happens at) and how long the one going on still lasts (t)
  const breaths = new Map<string, { kind: BreathKind | null; at: number; t: number }>()
  // a held note in flight let go: its trail stops and it flies off at `speed`
  function freeNote(b: Bullet, speed: number) {
    if (!b.hold?.on || !bullets.includes(b)) return
    const v = releaseVelocity(b.vx, b.vy, speed)
    b.vx = v.vx; b.vy = v.vy; b.dist = 0
    b.hold.on = false; b.hold.fade = TRAIL_FADE
    if (netOn) netShots.push(shotOf(b))
  }
  // the held note let go: its sound fades, its trail stops and it flies off at the item's speed (cancel: it is gone
  // in a puff instead, silent; tied: the next note comes in legato over its fade, the Ligadura)
  // fade: how long its sound takes to go (SUSTAIN_RELEASE when missing; the Vara's fall rings longer)
  function endSustain(id: string, cancel = false, tied = false, fade = SUSTAIN_RELEASE) {
    const s = sustains.get(id)
    if (!s) return
    sustains.delete(id)
    // (called off: the chord's notes still to leave go with it)
    if (cancel) { const left = (picks.get(id) ?? []).filter(p => p.chord?.bullets !== s.bullets); if (left.length) picks.set(id, left); else picks.delete(id) }
    // (a breath in asked for goes with the note, unless the next one is tied to it)
    if (!tied) breaths.delete(id)
    for (const v of s.voices) v.held?.stop(cancel ? 0.05 : tied ? LEGATO_FADE : fade)
    for (const b of s.bullets) {
      const i = bullets.indexOf(b)
      if (i < 0 || !b.hold?.on) continue
      if (cancel) { bullets.splice(i, 1); burst(b.x, b.y, 3, b.note?.color ?? '#ffffff', 60, 2); continue }
      freeNote(b, s.speed)
    }
  }
  // Atirar on an instrument that sustains its notes: a press starts a note, holding keeps it (the aim along the cell
  // slides it), the aim going into another cell lets it go and starts the next one (tied to it with the Ligadura),
  // letting go lets it go. With Fôlego, the note held spends the magazine as breath
  function stepSustain(h: Owned, d: ItemDef, input: FrameInput, muzzle: { x: number; y: number }, spreadDeg: number, ctx: StepCtx, dt: number) {
    sustainSeen = true
    const s = sustains.get(active)
    // the Vara's slide (null: another scale)
    const slide = scaleOf(h, d) instanceof SlideScale ? slideNow() : null
    if (!input.fire || input.cancelFire) {
      // (the Vara let go with the slide going out fast: the note falls; coming in fast, it rises, the doit)
      const fall = slide && s && !input.cancelFire ? fallOf(slide.v) : 0
      if (fall && s) {
        for (const v of s.voices) v.held?.setPitch(v.base + v.bend + fall, FALL_TIME)
        for (const b of s.bullets) if (b.hold?.on && bullets.includes(b)) { const v = bendVelocity(b.hold.vx0, b.hold.vy0, (s.bendNow ?? 0) + fall); b.vx = v.vx; b.vy = v.vy }
        endSustain(active, false, false, FALL_TIME + 0.06)
      } else endSustain(active, !!input.cancelFire)
      return
    }
    const t = tones(d), drone = t.drone()
    // a scale with a drone (the Didgeridoo's): one note that the aim only shapes
    if (drone !== null) { stepDrone(h, d, t, drone, input, muzzle, spreadDeg, dt); return }
    const cell = t.cell()
    // the Vara's tongue: the slide moving fast dips the note; where it stops, a note other than the held one comes
    // in clean (tied with the Ligadura), the same one comes back up
    let tongue = false
    if (slide && s && s.cell === cell && s.voices.length) {
      if (tongued(slide.v, d.tongue)) s.rush = true
      else if (s.rush) { s.rush = false; tongue = t.note() !== s.voices[0].base }
    }
    if (s && s.cell === cell && !tongue) {
      s.seen = clock
      const across = s.x0 === null ? null : t.across()
      // (the Vara: the note is where the slide is, with no steps, the glissando; the Violão and the Harpejji: across
      // its string the note bends, up toward the higher string and down toward the lower; elsewhere it slides along
      // the aim's reach)
      const glide = slide ? t.glide() : null
      const pitchBend = (glide !== null
        ? glide - (s.voices[0]?.base ?? glide)
        : s.x0 !== null && across !== null
          ? d.slideMax * acrossBend(s.x0, across)
          : slideTo(s.way, slideBend(s.r0, aimReach, d.slideMax, s.span[0], s.span[1]))) + tremBend
      // what curves the note in flight: the bend, but not the Vara's glide (the aim already is the slide: its note
      // flies where she aims, however far the slide is from the note in tune)
      const flyBend = glide !== null ? tremBend : pitchBend
      s.bendNow = flyBend
      // (the plunger as she crouches or stands)
      if (slide && Math.abs((s.mute ?? -1) - slide.mute) > 0.01) { s.mute = slide.mute; for (const v of s.voices) v.held?.setMute?.(slide.mute) }
      const bend = pitchBend + detuneNow() + tuneOf(h, d)
      for (const v of s.voices) if (v.held && Math.abs(bend - v.bend) > 0.005) { v.bend = bend; v.held.setPitch(v.base + bend) }
      // the bend curves the held note's own projectile(s) while in the same cell; once the aim moves to another cell,
      // endSustain frees them along their current bent heading and the bend steers the newly fired note instead
      for (const b of s.bullets) {
        if (!b.hold?.on || !bullets.includes(b)) continue
        const v = bendVelocity(b.hold.vx0, b.hold.vy0, flyBend)
        b.vx = v.vx; b.vy = v.vy
      }
      if (s.voices.length && breathOn(d)) blow(h, d, s, s.pedal ? dt * 2 : dt)
      // her stance changed while it rings: it swells or fades to the new dynamic (and dips while she breathes in)
      // and on the Synth its sound goes to the new stance's
      for (const v of s.voices) followPatch(v.held, d)
      if (sustains.get(active) === s) swell(d, s)
      return
    }
    if (!s && !input.firePressed) return
    // Ligadura: a note sounding, Atirar still held, ties the next cell's note to it (no attack)
    // (on the Harpejji only along the string: a hammer-on or a pull-off; another string is tapped anew)
    const tied = d.legato && !!s?.voices.length && !input.firePressed && t.ties(s.cell)
    // (the Vara's lips going to another partial on a tied note: it flips in from a little past the new note)
    const flip = slide && tied && !tongue && s?.voices.length ? Math.sign(t.note() - s.voices[0].base) * LIP_FLIP : 0
    endSustain(active, false, tied)
    const next: Sustain = { a0: noteAngle(), x0: t.across(), cell, voices: [], bullets: [], r0: aimReach, span: t.span(), way: t.way(), inhale: t.inhale(), speed: d.speed, seen: clock, gain0: dynGain(d), gain: 1, pedal: t.pedal() }
    sustains.set(active, next)
    if (reloadT > 0) { if (input.firePressed) reloadingDry(); return }
    // (out of breath she can still draw on the Gaita: that is breathing in; with the Respiração circular she plays
    // on and breathes in by herself)
    if (h.ammo <= 0 && !(breathOn(d) && (next.inhale || d.circular))) { if (input.firePressed) { sound('dry'); if (emptyReloads(d) || breathOn(d)) startReload() } return }
    const shot = shoot(muzzle, spreadDeg, 1, ctx, SUSTAIN_SPEED, true, false, tied)
    next.voices = shot.voices; next.bullets = shot.bullets
    if (slide) for (const v of next.voices) {
      v.held?.setMute?.(slide.mute)
      // (flipped in: the next frame takes it to the slide's pitch)
      if (flip) { v.bend += flip; v.held?.setPitch(v.base + v.bend, 0.01) }
    }
    if (slide) next.mute = slide.mute
  }
  // the held note's loudness follows her stance's dynamic, and dips while she breathes in (Respiração circular)
  function swell(d: ItemDef, s: Sustain) {
    const gain = heldGain(d, s.drone?.toot) / s.gain0 * ((breaths.get(active)?.t ?? 0) > 0 ? BREATH_DIP : 1) * (s.rush ? TONGUE_DIP : 1)
    if (Math.abs(gain - s.gain) > 1e-3) { s.gain = gain; for (const v of s.voices) v.held?.setVolume?.(gain) }
  }
  // Fôlego: the note held spends breath (louder dynamics faster); with none left it is let go and she breathes in
  // (the reload), and Atirar has to be pressed again. A note played breathing in (the Gaita's draw) gives it back
  function spendBreath(h: Owned, d: ItemDef, dt: number, inhale = false, toot = false) {
    h.ammo = breathStep(h.ammo, d.mag, d.breath, heldDyn(d, toot), dt, inhale)
    if (h.refill) h.refill = 0
    if (inhale || h.ammo > 0) return
    endSustain(active)
    startReload()
  }
  // the held note's breath for this frame. Respiração circular (ItemDef.circular): out of air the note goes on and
  // she breathes in by herself on the next sixteenth; a breath in asked for (Recarregar: askBreath) happens when its
  // time comes. The kind of the breath in that began in this frame (null: none)
  function blow(h: Owned, d: ItemDef, s: Sustain, dt: number): BreathKind | null {
    if (!d.circular || s.inhale) { spendBreath(h, d, dt, s.inhale, s.drone?.toot); return null }
    let br = breaths.get(active)
    if (!br) breaths.set(active, br = { kind: null, at: 0, t: 0 })
    // (breathing in: nothing is spent)
    if (br.t > 0) { br.t = Math.max(0, br.t - dt); return null }
    h.ammo = breathStep(h.ammo, d.mag, d.breath, heldDyn(d, s.drone?.toot), dt)
    if (h.refill) h.refill = 0
    if (!br.kind && h.ammo <= 0) { br.kind = 'auto'; br.at = clock + music.toGrid() }
    if (!br.kind || clock < br.at) return null
    const kind = br.kind
    br.kind = null; br.t = BREATH_TIME
    h.ammo = breathIn(h.ammo, d.mag, kind)
    sound('breath')
    if (kind === 'beat' && lastBody && bonusTextT <= 0) { addText(lastBody.x, lastBody.y - 120 * lastBody.scale, tr('no tempo!'), '#ffd166'); bonusTextT = 0.6 }
    return kind
  }
  // Recarregar with a note of the Respiração circular sounding: a breath in that does not stop it, now when the
  // press is on the beat (all her breath back), on the next sixteenth otherwise (less of it). False: no such note
  function askBreath(d: ItemDef): boolean {
    const s = sustains.get(active)
    if (!d.circular || !breathOn(d) || !s || s.inhale) return false
    let br = breaths.get(active)
    if (!br) breaths.set(active, br = { kind: null, at: 0, t: 0 })
    if (br.t > 0 || (br.kind && br.kind !== 'auto')) return true
    br.kind = breathKind(music.offBeat(), BEAT_WINDOW)
    br.at = br.kind === 'beat' ? clock : clock + music.toGrid()
    return true
  }
  // a note of a drone leaves the instrument: `part` of the item's size, speed and harmony; held: it goes out slowly,
  // drawing its trail, until it is let go (freeNote, endSustain)
  function droneShot(h: Owned, d: ItemDef, t: ReturnType<typeof tones>, muzzle: { x: number; y: number }, midi: number, voice: VoiceId, part: NotePart, hold: boolean, spreadDeg = 0, bonus = 1): Bullet {
    const speed = d.speed * part.speed, aim = assistAim(d, muzzle, speed)
    const a = aim.angle + rand(-0.5, 0.5) * spreadDeg * (1 - aim.p) * DEG, v = speed * (hold ? SUSTAIN_SPEED : 1)
    const color = t.color(midi)
    const b: Bullet = {
      x: muzzle.x, y: muzzle.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, dist: 0, damage: d.damage * part.damage * bonus, pierce: part.pierce ?? d.pierce, hits: new Set(), size: d.size * part.size, drop: d.drop, range: d.range,
      item: h.item, t: 0, explode: 0, explodeDamage: 0, explodePush: 0, fuse: 0, bounce: d.bounce, room: shotRooms.get(active), ghost: true, by: active,
      note: { midi: midi + detuneNow(), color, sym: noteSym(midi), wave: part.wave ?? d.wave, phase: rand(0, Math.PI * 2), voice },
    }
    b.ring = d.ringNotes
    if (hold) b.hold = { on: true, trail: [muzzle.x, muzzle.y], fade: 0, vx0: b.vx, vy0: b.vy }
    bullets.push(b)
    if (netOn && !hold) netShots.push(shotOf(b))
    burst(muzzle.x, muzzle.y, 3, color, 110, 3)
    return b
  }
  // a note on the beat, like a shot's: it is told so (every note does the same, on the beat or off it: note-force.ts)
  function onBeat(d: ItemDef, muzzle: { x: number; y: number }): number {
    if (!(music.offBeat() < BEAT_WINDOW)) return 1
    if (bonusTextT <= 0 && d.beatBonus > 1) { texts.push({ x: muzzle.x, y: muzzle.y - 40, text: tr('no tempo!'), life: 0.7, color: '#ffd166', size: 12 }); bonusTextT = 0.6 }
    return d.beatBonus
  }
  // The Didgeridoo's scale (lib/pigchicken/didgeridoo.ts): Atirar held keeps the drone, and nothing the aim does
  // starts it again: each cell the aim goes into shapes the mouth (the sound) and sends a small note of its own, at
  // most at the item's Cadência. Correr held plays the toot (the item's Toot) instead of the drone, which comes back
  // tied when it is let go. With the Respiração circular each breath in lets the drone's note in flight go (the
  // longer it sounded, the more it harmonizes) and starts the next one
  function stepDrone(h: Owned, d: ItemDef, t: ReturnType<typeof tones>, drone: number, input: FrameInput, muzzle: { x: number; y: number }, spreadDeg: number, dt: number) {
    const s = sustains.get(active)
    const tootMidi = input.moves?.run ? t.toot(d.toot) : null, toot = tootMidi !== null
    const midi = tootMidi ?? drone, key = `${toot ? 't' : 'd'}${midi}`, mouthAt = t.cell()
    // (between the drone and the toot at most at the Cadência: Correr hammered does not send a note per frame)
    if (s && (s.cell === key || (s.voices.length > 0 && cooldown > 0))) {
      s.seen = clock
      const run = s.drone
      if (!s.voices.length || !run) return
      const bend = tremBend + detuneNow() + tuneOf(h, d)
      for (const v of s.voices) if (v.held && Math.abs(bend - v.bend) > 0.005) { v.bend = bend; v.held.setPitch(v.base + bend) }
      const breath = breathOn(d) ? blow(h, d, s, dt) : null
      // (Fôlego without the Respiração circular: out of air the note was let go)
      if (sustains.get(active) !== s) return
      swell(d, s)
      const shut = (breaths.get(active)?.t ?? 0) > 0, moved = mouthAt !== run.mouth
      if (!run.toot && (moved || shut !== run.shut)) for (const v of s.voices) v.held?.setMouth?.({ ...(t.mouth() ?? MOUTH_SHUT), closed: shut })
      run.shut = shut; run.mouth = mouthAt
      if (run.toot) return
      const lead = s.bullets[0]
      if (lead?.hold?.on) lead.damage = d.damage * DRONE_NOTE.damage * droneDamage(clock - run.t0, d.breath)
      // the breath in: the drone's note in flight is let go (on the beat it harmonizes more) and the next one begins
      if (breath) {
        if (lead?.hold?.on) { if (breath === 'beat') lead.damage *= d.beatBonus; freeNote(lead, s.speed) }
        s.bullets = [droneShot(h, d, t, muzzle, s.voices[0].base, d.voice, DRONE_NOTE, true)]
        run.t0 = clock
      }
      // the aim in another cell: the mouth's new shape is heard (a voice with no mouth plays the cell's note), and
      // a small note leaves
      if (moved && cooldown <= 0) {
        const m = t.note(), sung = s.voices.some(v => v.held?.setMouth)
        if (!sung) out.note(d.voice, m + bend, 0, Math.min(0.3, d.noteLen), 0.5 * noteVol(d), undefined, vibOf(d))
        droneShot(h, d, t, muzzle, m, d.voice === 'didgeridoo' ? 'didgeToot' : d.voice, CELL_NOTE, false, spreadDeg, onBeat(d, muzzle))
        cooldown = 1 / Math.max(1, d.rate)
      }
      return
    }
    if (!s && !input.firePressed) return
    // Ligadura: the drone and the toot are tied to each other while Atirar stays held
    const tied = d.legato && !!s?.voices.length && !input.firePressed
    endSustain(active, false, tied)
    const part = toot ? TOOT_NOTE : DRONE_NOTE
    const next: Sustain = { a0: noteAngle(), x0: null, cell: key, voices: [], bullets: [], r0: aimReach, span: [0, 1], way: 'off', inhale: false, speed: d.speed * part.speed, seen: clock, gain0: heldGain(d, toot), gain: 1, drone: { toot, t0: clock, mouth: mouthAt, shut: false } }
    sustains.set(active, next)
    if (reloadT > 0) { if (input.firePressed) reloadingDry(); return }
    // (out of air with the Respiração circular she plays on and breathes in by herself)
    if (h.ammo <= 0 && !(d.circular && breathOn(d))) { if (input.firePressed) { sound('dry'); if (emptyReloads(d) || breathOn(d)) startReload() } return }
    const voice: VoiceId = toot && d.voice === 'didgeridoo' ? 'didgeToot' : d.voice
    const bend = tremBend + detuneNow() + tuneOf(h, d)
    const held = out.hold(voice, midi + bend, vibOf(d), 0.75 * aimVolume(d.volMin, d.volMax, aimReach) * heldGain(d, toot), tied, fadeNow(d, tied))
    if (!toot) held?.setMouth?.(t.mouth() ?? MOUTH_SHUT)
    next.voices = [{ base: midi, bend, held }]
    next.bullets = [droneShot(h, d, t, muzzle, midi, voice, part, true, 0, toot ? onBeat(d, muzzle) : 1)]
    if (h.refill) h.refill = 0
    cooldown = 1 / Math.max(1, d.rate); kick = d.recoilKick
    // (the attack and the toot push her back; the drone coming back tied does not)
    if (toot || !tied) pushBack(d, aimAngle, 1)
  }
  // at most ORBIT_MAX notes spinning per player: the oldest one goes
  function spinCap(id: string) {
    const mine = bullets.filter(b => b.orbit && !b.orbit.net && b.orbit.owner === id && b.orbit.left > 0)
    for (let k = 0; k < mine.length - ORBIT_MAX; k++) mine[k].orbit!.left = 0
  }
  // where a spinning note's ball is now: one's own on her layer; another browser's on that browser's chicken nearest
  // to where it was (null: she is not here any more)
  function orbitCenter(o: Spin): { x: number; y: number; r: number } | null {
    if (!o.net) { const fan = scaleFans.get(o.owner); return fan ? ballAt(fan, o) : null }
    const n = o.net
    let best: { x: number; y: number } | null = null, bestD = Infinity
    for (const c of netBodies) {
      if (c.pid !== n.pid) continue
      const d = Math.hypot(c.x - n.bx, c.y - n.by)
      if (d < bestD) { bestD = d; best = c }
    }
    if (!best) return null
    n.bx = best.x; n.by = best.y
    return { x: best.x + n.dx, y: best.y + n.dy, r: n.r }
  }
  // the notes spinning on the same ball (of the same player) spread out round it
  function spreadOrbits(dt: number) {
    const groups = new Map<string, Spin[]>()
    for (const b of bullets) {
      const o = b.orbit
      if (!o?.arrived) continue
      const key = `${o.net ? `n${o.net.pid}` : o.owner}:${o.ball}`
      const g = groups.get(key)
      if (g) g.push(o); else groups.set(key, [o])
    }
    groups.forEach(g => { if (g.length > 1) spreadPhases(g.map(o => o.phase), dt).forEach((p, i) => { g[i].phase = p }) })
  }
  // where an instrument's shot leaving `from` at `speed` goes: toward the enemy standing in the cell of its scale the
  // aim (angle, reach) is on, by the item's Aim Assist (an enemy's reach is its distance from her over the drawing's
  // radius, so a cell goes on past the drawing like the aim does); with nobody there, where the aim is.
  // p: how far it turned (the spread shrinks as much: 100% goes right at it)
  function assistAim(d: ItemDef, from: { x: number; y: number }, speed: number, angle = aimAngle, reach?: number, cellAngle = angle === aimAngle ? noteAngle() : angle): { angle: number; p: number } {
    const p = d.instrument ? Math.max(0, Math.min(1, (d.aimAssist ?? 0) / 100)) : 0
    if (!(p > 0)) return { angle, p: 0 }
    const sc = scaleOf(held(), d)
    const q = (a: number, r: number, free = false) => ({ angle: a, reach: r, set: d.pitchSet, octave: pitchOctave(d), span: d.span, descending: d.spiralDescending, hang: hangOf(d), registers: registersOf(d), tuning: tuningNow(d.id, d.tuning), chordType: d.chordType, free, snap: chromaticOff(d), ...(sc instanceof SlideScale ? { slide: slideShapeOf(d) } : {}) })
    const cell = sc.cellAt(music, q(cellAngle, reach ?? (sc.id === 'strings' ? stringReach() : aimReach), reach === undefined && aimKind === 'none'))
    if (!cell) return { angle, p: 0 }
    const fan = scaleFans.get(active) ?? { x: from.x, y: from.y, r: 0 }
    const list: { x: number; y: number }[] = []
    for (const t of targets) {
      if (!alive(t) || apart(t) || t.kind === 'button' || (t.kind === 'undead' && (t.data as UndeadState).bird)) continue
      const x = t.x, y = t.y - t.h / 2
      if (Math.hypot(x - from.x, y - from.y) <= d.range) list.push({ x, y })
    }
    const cellOf = (o: { x: number; y: number }) => sc.cellAt(music, q(Math.atan2(o.y - fan.y, o.x - fan.x), fan.r > 0 ? Math.min(1, Math.hypot(o.x - fan.x, o.y - fan.y) / fan.r) : aimReach))
    const pick = assistPick(list, cell, cellOf, aimPoint ?? from)
    if (!pick) return { angle, p: 0 }
    const to = arcAngle(pick.x - from.x, pick.y - from.y, speed, d.drop * gravityAt(from.x, from.y))
    return { angle: blendAngle(angle, to, p), p }
  }
  // ---------- Bullet Magnetism: the aliens whose variation pulls (lib/pigchicken/alien-catalog.ts), once per step ----------
  let magnetCache: (Magnet & { id: number })[] | null = null
  function magnetList() {
    if (magnetCache) return magnetCache
    magnetCache = []
    for (const t of targets) {
      const m = Number((t.data as { magnet?: unknown } | undefined)?.magnet) || 0
      if (m > 0 && t.kind === 'alien' && !t.room && alive(t)) magnetCache.push({ id: t.id, x: t.x, y: t.y - t.h / 2, m })
    }
    return magnetCache
  }
  // bends something flying toward the alien that pulls it (skip: the ones it already went through)
  function magnetize(o: { x: number; y: number; vx: number; vy: number }, dt: number, skip?: Set<number>) {
    let ms = magnetList()
    if (!ms.length) return
    if (skip?.size) ms = ms.filter(m => !skip.has(m.id))
    const v = magnetSteer(o.vx, o.vy, o.x, o.y, ms, dt)
    if (v) { o.vx = v.vx; o.vy = v.vy }
  }
  // the violin's beam on the wall of a closed block: time since the last note it counted there, per player
  const beamWall = new Map<string, number>()
  const critters: Critter[] = []
  let quantizeAll = true
  const conv = { birds: 0, people: 0, harmonized: 0, undeadBirds: 0 }
  // undead waiting to join the world (an alien that just died: it joins on the next world step, so the shot that
  // killed it does not hit it too); whether a song is playing (they leave once it ends); the place's birds
  const pendingUndead: Target[] = []
  let playing = false, undeadBorn = 0
  let zoneBirds: BirdId[] | null = null
  // online: on a browser that is not the lobby's owner, hits on the owner's enemies (mirrors) are reported here
  // instead of applied; the shots fired here wait in netShots for the sync to send them (only while online)
  let reportHit: ((h: NetHit) => void) | null = null
  let netOn = false
  const netShots: NetShot[] = []
  // and what each local player does with her body that the others draw (lib/pigchicken/net-acts.ts): the Bicada and
  // the Golpe as they start (who: the local player; the sync puts her slot in)
  const netActs: { who: string; act: NetAct }[] = []
  // the items on the floor, online (lib/pigchicken/net-items.ts): the owner keeps them all for everyone; a follower
  // shows the owner's (each with its id there), asks it for the one a player here takes (itemAsks; the item waits
  // out of sight, itemWaits) and hands it what falls here (itemDrops)
  let shareRole: 'off' | 'owner' | 'follower' = 'off'
  // and the training dummies of the layout: a follower tells the owner how much life its hits took or gave each one
  // (by its key); the owner's life for each comes back to everyone
  const dummyDeltas = new Map<string, number>()
  const DUMMY_HOLD = 0.6
  let dummyQuiet = false // (the life another browser said: not told back)
  function dummyChanged(t: Target, was: number) {
    const d = t.dummy!
    if (shareRole !== 'follower' || dummyQuiet || !d.key || t.hp === was) return
    dummyDeltas.set(d.key, (dummyDeltas.get(d.key) ?? 0) + t.hp - was)
    d.hold = DUMMY_HOLD
  }
  const itemAsks: number[] = [], itemDrops: Pickup[] = []
  const itemWaits = new Map<number, { who: string; x: number; y: number; equip: boolean; replace: boolean; swap: boolean; t: number }>()
  const ITEM_ANSWER_WAIT = 10 // s an asked item's answer is still taken
  // room: the house it falls in (null: outside), by default the one of the active player
  function dropItem(p: Pickup, room: string | null = shotRooms.get(active)?.id ?? null) {
    if (room) p.room = room; else delete p.room
    if (shareRole !== 'follower') pickups.push(p)
    // (a torn bag hands over up to PIKS_BURST_MAX bills at once, after what she carried)
    else if (itemDrops.length < 160) itemDrops.push(p)
  }
  // the other browsers' violins playing (by pid and slot): the beam drawn and its note held here, softer, while they
  // keep saying it (left: s until it stops without a word)
  const remoteBeams = new Map<string, { beam: { x1: number; y1: number; x2: number; y2: number; midi: number; color: string; target: null; bend?: number; vib?: number }; held: Held | null; midi: number; item: ItemId; left: number }>()
  // the other browsers' blows and pecks that reach this browser's players (Dano entre jogadores): each lands once, when
  // its time comes (t: s since it arrived), on the players here in its sector (a peck: along its cone, stopped by the
  // ground and the walls)
  type RemoteBlow = { path?: SwingPath; struck?: Set<string>; pid?: number; peck: boolean; fat: number; t: number; at: number; x: number; y: number; angle: number; arc: number; reach: number; damage: number; push: number; kind?: SwingKind; heavy?: boolean; tip?: number }
  const remoteBlows: RemoteBlow[] = []
  // where the current player's step leaves from (her shoulder): a blow that starts in it tells the others
  let stepOrigin = { x: 0, y: 0 }
  const stopRemoteBeam = (key: string) => { remoteBeams.get(key)?.held?.stop(); remoteBeams.delete(key) }
  // the other browsers' chickens (world units): the zombies go for the nearest chicken, local or not
  let netBodies: NetBody[] = []
  // the head of another browser's chicken, as this screen draws her
  let netHead: (pid: number, slot: number) => Head | null = () => null

  // sitting at a fixed instrument: it is what she holds (never in the inventory), until she gets up
  let seated: Seated | null = null
  const held = (): Owned | null => seated?.owned ?? inv[cur] ?? null
  const ownGroup = (item: ItemId) => itemGroup(item, !!items[item]?.instrument)
  const groupOf = (o: Owned) => o.group ?? ownGroup(o.item)
  // an item taken goes to the end of its own group (even one dragged to another group before it was dropped); the
  // Passaguá goes to the first slot of the utilities instead, and stays there unless the player drags it away
  const takeIn = (o: Owned) => { o.group = ownGroup(o.item); return insertSorted(inv, o, groupOf, FIRST_IN_GROUP.has(o.item)) }
  const room = () => inv.length < limit
  // the most of a category a player carries (her class's, from her body each step; none known: only the Pátio's
  // limit), and how many of it a list has (by the item's own category: dragging it to another group does not count)
  const capOf = (b: Body | null | undefined, g: ItemGroup) => { const n = b?.invLimits?.[g]; return typeof n === 'number' && Number.isFinite(n) ? Math.max(0, Math.round(n)) : INVENTORY_MAX }
  const countIn = (list: readonly Owned[], g: ItemGroup) => list.reduce((n, o) => n + (ownGroup(o.item) === g ? 1 : 0), 0)
  // a free slot for a new item: the Pátio's limit and its category's (items already carried past them stay)
  const roomFor = (item: ItemId) => { const g = ownGroup(item); return room() && countIn(inv, g) < capOf(lastBody, g) }
  // grab with no room for it: it takes the place of the held one, unless that would put its category past its limit
  const swapFits = (item: ItemId) => { const h = held(), g = ownGroup(item); return !!h && !h.out && (ownGroup(h.item) === g || countIn(inv, g) < capOf(lastBody, g)) }
  // the slots shown on the bar and the wheel: her items, plus the empty one while there is room
  const shown = (): (Owned | null)[] => room() ? [...inv, null] : inv.slice()
  // the held item leaves (broke, thrown): her hands are empty (the empty slot, at the end)
  const removeHeld = () => { inv.splice(cur, 1); cur = inv.length }
  // the keys (Chave) in her inventory, and using one up (the stack goes when it is the last)
  const keyCount = () => inv.reduce((n, o) => n + (isKey(o.item) ? o.ammo : 0), 0)
  // what she has to open a Baú with: her keys, her Chaves de ouro and the souls in her Gaiolas
  // ---------- Piks (lib/pigchicken/piks.ts): each player's money and bag, by player (not part of the loadouts: the
  // inventory never carries it) ----------
  const purses = new Map<string, Purse>()
  const purseOf = (id: string) => { let q = purses.get(id); if (!q) { q = newPurse(); purses.set(id, q) } return q }
  // what was picked flies to the bag: only what is seen, it already counts
  const pikFlights: PikFlight[] = []
  const pikPile = (value: number): Owned => ({ item: 'piks', ammo: Math.max(1, Math.min(PIKS_PILE_MAX, Math.round(value))), durability: 1 })
  // ovos de ouro lying together (one, from the Modo editor; all of a player who left)
  const eggPile = (n: number): Owned => ({ item: 'goldegg', ammo: Math.max(1, Math.min(EGGS_MAX, Math.round(n))), durability: 1 })
  const chestHas = () => ({ keys: keyCount(), chessKeys: inv.reduce((n, o) => n + (o.item === 'chesskey' ? o.ammo : 0), 0), souls: cageWorth(cages) })
  // one less of a stack (a key, a Chave dourada, a Bomba); the last one takes the item away
  const spend = (fits: (item: ItemId) => boolean) => {
    const i = inv.findIndex(o => fits(o.item) && o.ammo > 0)
    if (i < 0) return false
    if (--inv[i].ammo > 0) return true
    if (i === cur) removeHeld(); else { inv.splice(i, 1); if (i < cur) cur-- }
    return true
  }
  const useKey = () => { spend(isKey) }
  // an empty hand: the wing, or Pig's chain (Correntada) and Ken's tail (Rabada)
  const bareDef = (): ItemDef => lastBody?.species === 'pig' ? items.chainBlow : lastBody?.species === 'fox' ? items.tailBlow : lastBody?.species === 'human' ? items.punchBlow : items.wing
  // the strong blow charged with an empty hand (Pig, Ken) has no item: this stands in for it
  const BARE: Owned = { item: 'wing', ammo: 0, durability: 0 }
  // Destreza nos instrumentos (lib/pigchicken/instrument-skill.ts): each player's shares of the instruments diagram,
  // and the instrument in hand with the numbers of its level (cached per instrument and level)
  const instrumentDex = new Map<string, number[]>()
  const skilledDefs = new WeakMap<ItemDef, Map<number, ItemDef>>()
  const levelFor = (d: ItemDef) => (d.instrument ? skillLevel(instrumentDex.get(active), shotClass(d.id)) : null)
  const skilled = (d: ItemDef): ItemDef => {
    const level = levelFor(d)
    if (level === null) return d
    let by = skilledDefs.get(d)
    if (!by) skilledDefs.set(d, by = new Map())
    let out = by.get(level)
    if (!out) by.set(level, out = skilledDef(d, level))
    return out
  }
  const def = (): ItemDef => { const h = held(); return h ? skilled(staged(items[h.item])) : bareDef() }
  // a Gaiola is born empty with its model's limit (cap: this one's own, a rack's or a loose item's)
  // cap: a Gaiola's limit of souls, or what a pile of Piks is worth
  const fresh = (item: ItemId, cap?: number): Owned => isPiks(item) ? pikPile(cleanPiks(cap, PIKS_REWARD.loose) || 1) : isGoldEgg(item) ? eggPile(1) : ({ item, ammo: items[item].consumable ? Math.max(1, Math.min(CONSUMABLE_LIMITS[item] ?? 1, items[item].mag)) : items[item].mag, durability: items[item].durability, ...(items[item].cageSouls > 0 ? { cage: newCage(cageCap(cap, items[item].cageSouls)) } : {}) })

  function addText(x: number, y: number, text: string, color = '#ffffff') { texts.push({ x, y, text, life: 0.9, color }) }
  function burst(x: number, y: number, n: number, color: string, speed = 220, size = 3) {
    for (let i = 0; i < n; i++) { const a = rand(0, Math.PI * 2), v = rand(speed * 0.3, speed); sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rand(0.25, 0.5), max: 0.5, color, size }) }
  }

  // a button can be pressed: its limit allows it (lib/pigchicken/button-limit.ts), or, without one, 0.3 s after the last press
  const buttonFree = (t: Target) => t.flash <= 0 && (!t.press || canPress(t.press))
  // ---------- Dano entre jogadores (Configurações do Pátio; docs/mechanics/patio/combat.md) ----------
  // on: the shots, blows, throws and the hook of one player hurt the other players of this browser, and another
  // browser's shots and throws hurt the players here (its item's damage stands for it, as for its explosions). The
  // health and what zero does (the Filhote) are the engine's
  let pvp = false
  // the players that do not hurt each other, nor hunt each other's souls: team mates of the Pátio's match
  // (components/pigchicken/soul-match-play.ts). `alliedNet`: a player here and another browser's chickens
  let allied: (a: string, b: string) => boolean = () => false
  let alliedNet: (local: string, pid: number) => boolean = () => false
  // who each shot, blow or staff in the air already hurt (one hit on each player)
  const pvpHits = new WeakMap<object, Set<string>>()
  const firstPvpHit = (o: object, id: string) => {
    let s = pvpHits.get(o)
    if (!s) pvpHits.set(o, s = new Set())
    if (s.has(id)) return false
    s.add(id); return true
  }
  // the local player (not `skip`) whose body is at (x, y), `pad` px around it included
  // (`pid`: the browser whose shot or blow it is: its team mates here are skipped too)
  const playerAt = (x: number, y: number, pad = 0, skip?: string, pid?: number) =>
    blastActors.find(a => a.id && a.id !== skip && !(skip !== undefined && allied(skip, a.id)) && !(pid !== undefined && alliedNet(a.id, pid)) && x >= a.box.l - pad && x <= a.box.r + pad && y >= a.box.t - pad && y <= a.box.b + pad)
  // another browser's chicken at (x, y): a shot from here stops there (that browser decides what it does)
  const netBodyHit = (x: number, y: number, pad = 0) => netBodies.find(c => x >= c.x - 45 - pad && x <= c.x + 45 + pad && y >= c.y - 200 - pad && y <= c.y + pad)
  // ---------- Headshot (lib/pigchicken/headshot.ts): a hit at (x, y) that came along (dx, dy) ----------
  const headOfTarget = (t: Target, x: number, y: number, dx: number, dy: number) => (t.kind === 'zombie' || t.kind === 'dummy') && hitsHead(targetHead(t), targetBox(t), x, y, dx, dy, t.kind === 'dummy')
  const headOfPlayer = (a: (typeof blastActors)[number], x: number, y: number, dx: number, dy: number) => !!a.head && hitsHead(a.head(), a.box, x, y, dx, dy)
  // the end a headshot gives: a flash on the head and what is left of it flying everywhere
  function headBurst(h: { x: number; y: number; r: number } | null) {
    if (!h) return
    booms.push({ x: h.x, y: h.y, r: h.r * 2.6, life: 0.3, color: HEAD_COLOR })
    burst(h.x, h.y, 22, '#ffffff', 380, 3); burst(h.x, h.y, 16, HEAD_COLOR, 300, 4)
    sound('headKill', null)
  }
  // the number of a headshot: bigger and in its own colour
  function headText(x: number, y: number, damage: number) { texts.push({ x, y: y - 22, text: `${Math.round(damage)}!`, life: 1.15, color: HEAD_COLOR, size: 27 }) }
  // ---------- what is worn on the head (lib/pigchicken/headgear.ts) ----------
  // the shots each player's hat and glasses have taken, and how long until what was knocked off is back
  type Piece = { id: string; hits: number; back: number }
  const heard = new Map<string, string>() // what the others were last told, by player
  const wears = new Map<string, { hat: Piece; glasses: Piece; said: number }>()
  const wearOf = (w: { hat: Piece; glasses: Piece }): GearWear => {
    const of = (p: Piece): GearMarks => p.back > 0 ? -1 : marksOf(p.hits, headgear.hits(p.id))
    return { hat: of(w.hat), glasses: of(w.glasses) }
  }
  function wearsOf(a: (typeof blastActors)[number]) {
    const worn = a.gear?.()
    if (!a.id || !worn) return null
    let w = wears.get(a.id)
    if (!w) wears.set(a.id, w = { hat: { id: '', hits: 0, back: 0 }, glasses: { id: '', hits: 0, back: 0 }, said: 0 })
    // another hat (or none) from the Vestiário: a whole one
    for (const key of ['hat', 'glasses'] as const) if (w[key].id !== (worn[key]?.id ?? '')) w[key] = { id: worn[key]?.id ?? '', hits: 0, back: 0 }
    return { w, worn }
  }
  const sayWear = (id: string, w: GearWear, dir: number, off?: { o: string; x: number; y: number; z: number; f: number }) => {
    heard.set(id, `${w.hat},${w.glasses}`)
    if (netOn) netActs.push({ who: id, act: { k: 'hh', s: -1, d: dir, h: w.hat, g: w.glasses, ...off } })
  }
  // what is on her head takes the shot first: the hat, and only without one the glasses. How much of the damage is left
  function gearHit(a: (typeof blastActors)[number], dir: number): number {
    const at = wearsOf(a), h = a.head?.()
    a.snap?.(dir)
    if (!at || !h) return 1
    const { w, worn } = at
    const key = (['hat', 'glasses'] as const).find(k => w[k].id && w[k].back <= 0 && headgear.hits(w[k].id) > 0)
    if (!key) { sayWear(a.id!, wearOf(w), dir); return 1 }
    const p = w[key], left = 1 - headgear.shield(p.id)
    p.hits++
    const off = p.hits >= headgear.hits(p.id)
    if (off) { p.back = headgear.settings.backSeconds || Infinity; p.hits = 0 }
    a.setWear?.(wearOf(w))
    const face = a.face ?? 1, z = worn[key]!.k, from = { id: p.id, k: z, face, x: key === 'hat' ? h.x : h.x + face * h.r * 0.5, y: key === 'hat' ? h.y - h.r * 0.95 : h.y }
    if (off) headgear.fly({ ...from, dir })
    sayWear(a.id!, wearOf(w), dir, off ? { o: p.id, x: Math.round(from.x), y: Math.round(from.y), z, f: face } : undefined)
    gearSound(p.id, off)
    return left
  }
  const gearSound = (id: string, off: boolean) => sound(headgear.kind(id) === 'helmet' ? 'helmetHit' : off ? 'hatOff' : 'hatHit', null)
  function stepWears(dt: number) {
    for (const a of blastActors) {
      const at = wearsOf(a)
      if (!at) continue
      const { w } = at
      for (const key of ['hat', 'glasses'] as const) if (w[key].back > 0) w[key].back -= dt
      const now = wearOf(w)
      a.setWear?.(now)
      // said again now and then while there is something to say (who has just come in, a message that was lost)
      const news = `${now.hat},${now.glasses}` !== (heard.get(a.id!) ?? '0,0')
      w.said += dt
      if (news || (w.said > WEAR_SAY && (now.hat || now.glasses))) { w.said = 0; sayWear(a.id!, now, 0) }
    }
  }
  // a zombie's own hat: the owner of the lobby decides, and what is left of it goes in the zombie's data
  const zombieHat = (t: Target) => {
    const hat = t.kind === 'zombie' ? hordeHat(hordeBody(t.data, t.id)) : null, was = (t.data as { hat?: ZombieHat } | undefined)?.hat
    return hat && was?.m !== -1 && headgear.hits(hat) > 0 ? { id: hat, n: was?.n ?? 0 } : null
  }
  function zombieGearOff(t: Target, id: string, dir: number) {
    const h = targetHead(t), v = hordeZombie(hordeBody(t.data, t.id))
    if (h && v) headgear.fly({ id, x: h.x, y: h.y - h.r * 0.95, k: HUMAN_SKEL[v.skel].headR * HORDE_SCALE, face: t.face, dir })
  }
  // where the last blow got each player here: what comes off them leaves from there (without it, from their middle),
  // `more` times the usual
  const struck = new Map<string, { x: number; y: number; more: number }>()
  // (a zombie bites again and again: each bite takes off fewer feathers than any other blow as strong)
  const BITE_PLUMES = 0.35
  function hurtPlayer(a: (typeof blastActors)[number], damage: number, pushX: number, x: number, y: number, head = false, item?: ItemId | null) {
    if (!(damage > 0)) return
    hitStop(item, head)
    if (head) damage *= HEADSHOT.player * gearHit(a, Math.sign(pushX || 1))
    // (she flinches even from a weapon that does not push)
    const px = Math.sign(pushX || 1) * Math.max(PVP_MIN_PUSH, Math.abs(pushX))
    const before = a.hp?.(), at = head ? a.head?.() : null
    a.push(px, -Math.abs(px) * PVP_LIFT, damage)
    // (all of it stopped by what she wears on her head)
    if (damage <= 0) return
    if (head) { headText(x, y, damage); sound('headshot', null) } else addText(x, y - 10, String(Math.round(damage)), '#ff8a7a')
    burst(x, y, 4, '#fff1cf', 160, 2)
    // (her life ran out: it starts over at once)
    const down = !!at && before !== undefined && a.hp!() > before
    if (down) headBurst(at)
    if (a.id) struck.set(a.id, { x, y, more: Math.max(struck.get(a.id)?.more ?? 1, down ? HEADSHOT.kill : head ? HEADSHOT.more : 1) })
  }
  // whoever anything hurt here since the last frame: feathers fly, or blood, as much as the share of the life it took
  // (lib/pigchicken/hurt-spray.ts); online, the others see it too
  function spillPlayers() {
    for (const a of blastActors) {
      const w = a.wound?.()
      if (!w) continue
      const at = a.id ? struck.get(a.id) : undefined, { l, r, t, b } = a.box, more = at?.more ?? 1
      const x = at ? Math.max(l, Math.min(r, at.x)) : (l + r) / 2, y = at ? Math.max(t, Math.min(b, at.y)) : t + (b - t) * 0.45
      enemyEffects.spill(w.skin, w, x, y, { size: w.scale / SCALE_BASE, more })
      if (netOn && a.id) netActs.push({ who: a.id, act: hurtAct(w, x, y, more) })
    }
    struck.clear()
  }
  // the barra de música of the players here (lib/pigchicken/groove.ts; a Filhote has its own)
  const groove = createGroove()
  const isBaby = (id: string) => babies.some(b => b.by === id)
  function grooveGain(id: string | undefined, by: GrooveGain) {
    const a = id ? blastActors.find(o => o.id === id) : undefined
    if (!a || isBaby(id!) || !groove.gain(id!, by)) return
    const x = (a.box.l + a.box.r) / 2
    texts.push({ x, y: a.box.t - 50, text: tr('REFRÃO!'), life: 1.4, color: '#ffd166', size: 30 })
    burst(x, (a.box.t + a.box.b) / 2, 34, '#ffd166', 320, 4)
    playNotes(music.chord(true).map((midi, i) => ({ midi: midi + 12, at: i * 0.07, dur: 0.6, vel: 0.6 })), 'bells')
  }
  // in the Refrão, a note near her goes back by itself, to the nearest enemy (or the way it came), right on time
  const fieldOf = (o: Actor): ChorusField | null =>
    o.id && !shotRooms.has(o.id) && !isBaby(o.id) && groove.of(o.id).chorus ? chorusField(groove.of(o.id).bar, o.box) : null
  // where the fields sent a note back a moment ago, for the drawing (t: s since)
  const fieldHits: { id: string; dir: number; t: number }[] = []
  function chorusRebate(n: NoteShot) {
    const a = blastActors.find(o => { const f = fieldOf(o); return !!f && Math.hypot(f.x - n.x, f.y - n.y) < f.r })
    if (!a) return
    fieldHits.push({ id: a.id!, dir: Math.atan2(n.y - (a.box.t + a.box.b) / 2, n.x - (a.box.l + a.box.r) / 2), t: 0 })
    let to: Target | null = null, best = Infinity
    for (const t of targets) {
      if ((t.kind !== 'alien' && t.kind !== 'zombie') || t.deadT > 0 || t.state === 'converted' || apart(t, a.id!)) continue
      const d = Math.hypot(t.x - n.x, t.y - t.h / 2 - n.y)
      if (d < best) { best = d; to = t }
    }
    const dir = to ? Math.atan2(to.y - to.h / 2 - n.y, to.x - n.x) : Math.atan2(-n.vy, -n.vx), speed = Math.max(REBATE_SPEED, Math.hypot(n.vx, n.vy) * 1.6)
    const voice = n.timbre ?? 'bells', notes: NoteOut[] = [n.drum ? { midi: n.midi, at: 0, dur: 0.2, vel: 0.7, drum: n.drum } : { midi: n.midi, at: 0, dur: 0.4, vel: 0.7, voice }]
    playNotes(notes, voice)
    n.vx = Math.cos(dir) * speed; n.vy = Math.sin(dir) * speed
    n.state = 'rebated'; n.t = 0; n.grade = 'perfect'; n.voice = voice; n.bounces = 0; n.by = a.id; n.solo = true
    burst(n.x, n.y, 12, n.color, 260, 3)
    noteEvents.push({ kind: 'rebate', shot: n, grade: 'perfect', off: 0, player: a.id!, midi: n.midi, notes })
    countNote('rebate', n.x, n.y, a.id!)
  }
  let chorusBeat = 0
  // the Refrão runs out, with a ♪ over her on each half beat
  function stepGroove(dt: number) {
    groove.step(dt)
    for (let i = fieldHits.length - 1; i >= 0; i--) if ((fieldHits[i].t += dt) > 0.4) fieldHits.splice(i, 1)
    const beat = Math.floor(music.beat * 2)
    if (beat === chorusBeat) return
    chorusBeat = beat
    for (const a of blastActors) if (a.id && groove.of(a.id).chorus && !isBaby(a.id)) {
      const chord = music.chord(true), midi = chord[((beat % chord.length) + chord.length) % chord.length]
      texts.push({ x: rand(a.box.l, a.box.r), y: a.box.t - 10, text: NOTE_SYMBOLS[((beat % NOTE_SYMBOLS.length) + NOTE_SYMBOLS.length) % NOTE_SYMBOLS.length], life: 0.9, color: DEGREE_COLORS[music.degreeOf(midi) % DEGREE_COLORS.length], size: 20 })
    }
  }
  // an enemy's note reaches a player here: it takes from her barra de música and never from her life, not even with none
  // left. A horde's note fills the bar of a Filhote instead
  function noteHit(n: NoteShot, a: Actor | undefined) {
    if (!a) return
    const baby = babies.find(b => b.by === a.id)
    if (baby) { if (n.source === 'horde') { baby.fill(); burst(n.x, n.y, 8, n.color, 160, 3) } return }
    if (forces.defense > 0 && groove.hit(a.id!, forces.defense) === 'bar') addText(n.x, n.y - 10, '-♪', '#c79bff')
  }
  // an alien's own note goes through a zombie (once each): it never saves it, it takes back the harmony the players gave
  function zombify(n: NoteShot, t: Target) {
    if (n.soured?.includes(t.id)) return
    ;(n.soured ??= []).push(t.id)
    untune(t, forces.defense)
  }
  function untune(t: Target, amount: number) {
    if (t.kind !== 'zombie' || t.deadT > 0 || t.state === 'converted') return
    burst(t.x, t.y - t.h / 2, 6, '#7fa35a', 140, 3)
    if (!((t.harmony ?? 0) > 0)) return
    addText(t.x, t.y - t.h - 10, '-♪', '#a8d06a')
    // (the owner's zombie: the owner takes it away)
    if (t.mirror && reportHit && t.net !== undefined) { reportHit({ id: t.net, d: 0, px: 0, x: t.x, y: t.y - t.h / 2, un: amount }); return }
    t.harmony = Math.max(0, t.harmony! - amount)
  }
  // a parry of the player `id` caught something at (x, y): the clash, and the window to answer it
  function parried(id: string, x: number, y: number) {
    const f = fences.get(id), h = id === active ? held() : loadouts.get(id)?.inv[loadouts.get(id)!.cur]
    if (!f) return
    if (!f.caught) { f.caught = true; f.cool = 0; addText(f.x + Math.cos(f.angle) * 60, f.y + Math.sin(f.angle) * 60 - 40, tr('Parada!'), '#bfe6ff'); sound('clash', null) }
    f.riposte = h ? items[h.item].riposteTime : 0
    burst(x, y, 8, '#fff4c2', 260, 2)
  }
  // whether the player `id` parries what comes at her from (x, y)
  function parriesFrom(id: string, x: number, y: number, kind?: SwingKind) {
    const f = fences.get(id)
    if (!parryStops(f, x, y, kind)) return false
    parried(id, f!.x + Math.cos(f!.angle) * f!.reach * 0.6, f!.y + Math.sin(f!.angle) * f!.reach * 0.6)
    return true
  }
  // another browser's blow or peck whose time came: the players here it reaches take its damage and push, once each
  function landRemoteBlow(b: RemoteBlow, ctx: StepCtx) {
    if (!pvp || !(b.damage > 0)) return
    if (b.peck) {
      const hit = new Set<string>()
      for (let ray = 0; ray <= 8; ray++) {
        const a = b.angle + (ray / 8 - 0.5) * b.arc
        for (let r = 0; r <= b.reach; r += 3) {
          const x = b.x + Math.cos(a) * r, y = b.y + Math.sin(a) * r
          if (y > ctx.groundY || boxAt(ctx.boxes, x, y)) break
          const pal = playerAt(x, y, 0, undefined, b.pid)
          if (pal?.id && !hit.has(pal.id)) { hit.add(pal.id); if (!parriesFrom(pal.id, b.x, b.y)) hurtPlayer(pal, b.damage, Math.cos(b.angle) * b.push, x, y, headOfPlayer(pal, b.x, b.y, Math.cos(b.angle), Math.sin(b.angle))) }
        }
      }
      return
    }
    // a thrust goes straight along its line: a quick one stops on the first it touches, a lunge goes through
    const line = !!b.kind && !b.path && isThrust(b.kind)
    const touch = (a: Actor) => thrustContact(b.x, b.y, b.angle, b.reach, a.box)
    let order = blastActors
    if (line) {
      order = blastActors.filter(a => a.id && touch(a) !== null && !(b.pid !== undefined && alliedNet(a.id, b.pid))).sort((p, q) => touch(p)! - touch(q)!)
      if (!b.heavy) order = order.slice(0, 1)
    }
    for (const a of order) {
      if (!a.id || b.struck?.has(a.id) || (b.pid !== undefined && alliedNet(a.id, b.pid))) continue
      const cx = (a.box.l + a.box.r) / 2, cy = (a.box.t + a.box.b) / 2, half = (a.box.r - a.box.l) / 2
      const dx = cx - b.x, dy = cy - b.y, dist = Math.hypot(dx, dy) - half
      let diff = Math.atan2(dy, dx) - b.angle
      diff = Math.atan2(Math.sin(diff), Math.cos(diff))
      if (!line && (dist > b.reach || (Math.abs(diff) > b.arc / 2 && dist > 10))) continue
      b.struck?.add(a.id)
      if (parriesFrom(a.id, b.x, b.y, b.path ? undefined : b.kind)) continue
      hurtPlayer(a, b.damage * (b.tip && isTipTouch(line ? touch(a)! : dist, b.reach) ? b.tip : 1), Math.sign(dx || 1) * b.push, cx - Math.sign(dx) * half, cy, line && headOfPlayer(a, b.x, b.y, Math.cos(b.angle), Math.sin(b.angle)))
    }
  }
  function stepRemoteBlows(dt: number, ctx: StepCtx) {
    for (let i = remoteBlows.length - 1; i >= 0; i--) {
      const b = remoteBlows[i]
      b.t += dt
      if (b.path) {
        sweepSketch(b.path, b.t - dt, Math.min(b.t, b.at), b.reach * (1 + b.fat), (angle, arc, reach) =>
          landRemoteBlow({ ...b, angle, arc: arc + SWEEP_PAD + b.fat, reach }, ctx))
      }
      if (b.t >= b.at) { remoteBlows.splice(i, 1); if (!b.path) landRemoteBlow({ ...b, arc: b.arc + b.fat, reach: b.reach * (1 + b.fat) }, ctx) }
    }
  }
  // melee: a blow (Golpe, the staffs' blows) or a Bicada, the only hits a Gongo answers to
  function hitTarget(t: Target, damage: number, pushX: number, x: number, y: number, by: SoulWeapon | null = null, melee = false, head = false, item?: ItemId | null, angle?: number) {
    if (t.deadT > 0 || damage <= 0) return
    if (t.struck) {
      // (with no way of its own, the blow goes from where it landed to the thing's middle)
      const way = angle ?? (pushX ? (pushX < 0 ? Math.PI : 0) : Math.atan2(t.y - t.h / 2 - y, t.x - x))
      t.struck({ damage, push: Math.abs(pushX), angle: way, x, y })
      return
    }
    // Sequencers open with Usar. Gongos still accept melee hits.
    if (t.kind === 'button') {
      if (isSequencerLabel(t.label) || !buttonFree(t) || (!melee && (meleeOnlyLabel(t.label) || t.hordeSwitch))) return
      if (locked(t)) { if (!t.deny) { t.deny = BUTTON_DENY; sound('locked', null) } return }
      if (t.key) chain.press(t.key)
      // in Modo switch: a melee hit turns it on or off (it calls the horde by itself while on)
      if (t.hordeSwitch) { toggleSwitch(t.hordeSwitch); t.flash = 0.3; burst(x, y, 6, '#7bdff2', 140, 2); sound('button', null); return }
      // with a limit: pressed down for a moment, then greyed out for the rest of its gap
      if (t.press) { pressButton(t.press); t.flash = Math.min(0.12, t.press.gap) } else t.flash = 0.3
      pressed.push(t.label ?? '')
      if (t.label === 'aliens') pressedAliens.push({ ...(t.hordeAliens ? { cfg: t.hordeAliens } : {}), y: t.y, ...(t.key ? { b: t.key } : {}) })
      if (t.label === 'zombies') pressedZombies.push(t.key ? { b: t.key } : {})
      burst(x, y, 6, '#7bdff2', 140, 2); sound('button', null)
      return
    }
    const plain = damage
    hitStop(item, head)
    const hat = head ? zombieHat(t) : null, dir = Math.sign(pushX || 1)
    if (head) { damage *= HEADSHOT.foe * (hat ? 1 - headgear.shield(hat.id) : 1); t.snap = { t: 0, dir } }
    // the owner's enemy: it shows the hit here and the owner decides what it does (a headshot's extra included)
    if (t.mirror && reportHit && t.net !== undefined) {
      t.flash = 0.12
      if (hat) gearSound(hat.id, false)
      if (head && damage > 0) { headText(x, y, damage); sound('headshot', null) }
      else if (damage > 0) addText(x, y - 10, String(Math.round(damage)), t.kind === 'undead' ? '#c9ced6' : '#ffd166')
      if (t.kind !== 'zombie') burst(x, y, 5, t.kind === 'undead' ? '#9aa0a8' : '#ffd166', 160, 2)
      reportHit({ id: t.net, d: plain, px: pushX, x, y, ...(head ? { hs: 1 as const } : {}) })
      return
    }
    if (blocked(t, x, y)) return
    if (t.dummy) { hurtDummy(t, damage, pushX, x, y, head); return }
    if (t.kind === 'undead') { hurtUndead(t, damage, x, y); return }
    if (hat) {
      const n = hat.n + 1, m = marksOf(n, headgear.hits(hat.id))
      if (m < 0) zombieGearOff(t, hat.id, dir)
      t.data = { ...(t.data as object | undefined), hat: { n, m, d: dir } satisfies ZombieHat }
      gearSound(hat.id, m < 0)
      // the hat took it all: it only flinches
      if (damage <= 0) { t.vx += pushX; if (t.state !== 'attack') { t.state = 'hurt'; t.animT = 0 } return }
    }
    damage *= 1 - (t.shield ?? 0)
    t.hp -= damage; t.flash = 0.12; t.wobble = Math.sign(pushX || 1) * 0.35; t.vx += pushX
    if (head) { headText(x, y, damage); sound('headshot', null) } else addText(x, y - 10, String(Math.round(damage)), '#ffd166')
    if (t.kind === 'zombie') enemyEffects.bleed(t, { share: damage / t.maxHp, dir: Math.sign(pushX), down: t.hp <= 0 }, x, y, !head ? 1 : t.hp <= 0 ? HEADSHOT.kill : HEADSHOT.more)
    else burst(x, y, 5, '#ffd166', 160, 2)
    if (t.kind === 'zombie' && t.hp > 0 && t.state !== 'attack') { t.state = 'hurt'; t.animT = 0 }
    if (t.hp > 0) return
    leavePiks(t, 'killed')
    if (t.kind === 'alien') {
      const color = (t.data as { color?: string } | undefined)?.color ?? '#ffffff'
      t.deadT = ALIEN_DEATH; burst(t.x, t.y - t.h / 2, 24, color, 260, 5); kills.aliens++; sound('alienDie', null)
      // its physical death on the grid, and the undead it leaves
      playNotes(deathNotes(deathSoundsFor(t.data).physical, music.chord(true), music.secondsPerBeat()), 'chip')
      spawnUndead(t, pushX, by)
    } else if (t.kind === 'zombie') {
      t.state = 'dead'; t.animT = 0; t.deadT = ZOMBIE_TIMES.dead; kills.zombies++; sound('zombieDie', null)
      if (head) { t.data = { ...(t.data as object | undefined), hs: 1 }; headBurst(targetHead(t)) }
    }
  }

  // ---------- shock (lib/pigchicken/shock.ts) ----------
  const shockable = (t: Target) => t.deadT <= 0 && t.kind !== 'button' && t.state !== 'converted' && t.state !== 'dead' && (t.shield ?? 0) < 1
  // the state itself: it shakes and blinks, stands still, and loses some of its harmony bar
  function applyShock(t: Target, time: number, power: number, drain: number) {
    t.shock = addShock(t.shock, time, power)
    if (t.kind !== 'dummy') t.stun = Math.max(t.stun ?? 0, time)
    if (drain > 0 && t.harmony) t.harmony = Math.max(0, t.harmony - drain)
    if (t.kind === 'zombie' && (t.state === 'walk' || t.state === 'idle')) { t.state = 'hurt'; t.animT = 0 }
    burst(t.x, t.y - t.h / 2, 5, '#cfe9ff', 180, 2)
  }
  function shockTarget(t: Target, time: number, power: number, drain: number, damage: number) {
    const x = t.x, y = t.y - t.h / 2
    // the owner's enemy: it shakes here at once, and the owner decides the rest
    if (t.mirror && reportHit && t.net !== undefined) {
      t.shock = addShock(t.shock, time, power)
      reportHit({ id: t.net, d: damage, px: 0, x, y, sh: [time, power, drain] })
      return
    }
    if (damage > 0) hitTarget(t, damage, 0, x, y, 'impact')
    if (shockable(t)) applyShock(t, time, power, drain)
  }
  // a blow of a lightning weapon landed on `direct`: they are shocked, and the shock jumps on to the ones around,
  // one after the other. from: where the bolt leaves the weapon; o: the item (the blow may be its special, which
  // then starts counting again)
  function zap(from: { x: number; y: number }, direct: Target[], d: ItemDef, heavy: boolean, o: Owned | null) {
    if (!direct.length) return
    const special = !!o && d.specialCooldown > 0 && d.specialRange > 0 && clock >= (o.specialAt ?? 0)
    const range = special ? d.specialRange : heavy ? d.heavyShockRange : d.shockRange
    if (range <= 0) return
    if (special) o!.specialAt = clock + d.specialCooldown
    const time = special ? d.specialTime : heavy ? d.heavyShockTime : d.shockTime
    const power = special ? SHOCK_POWER.special : heavy ? SHOCK_POWER.heavy : SHOCK_POWER.quick
    const life = special ? BOLT_LIFE_SPECIAL : BOLT_LIFE
    const point = (t: Target) => ({ id: t.id, x: t.x, y: t.y - t.h / 2 })
    const links = shockChain(direct.map(point), targets.filter(t => shockable(t) && !direct.includes(t) && !wallBetween(t, direct[0].room)).map(point), range, special ? d.specialJumps : d.shockJumps)
    // what the other browsers draw: x1, y1, x2, y2 and the hop of each bolt (-1: the one from the sky)
    const sent: number[] = []
    const bolt = (x1: number, y1: number, x2: number, y2: number, hop: number, sky = false) => {
      bolts.push({ x1, y1, x2, y2, t: -hop * BOLT_HOP, life, seed: Math.random() * 1000, special, sky })
      sent.push(Math.round(x1), Math.round(y1), Math.round(x2), Math.round(y2), sky ? -1 : hop)
    }
    const first = point(direct[0])
    direct.forEach(t => { const p = point(t); bolt(from.x, from.y, p.x, p.y, 0); if (shockable(t)) shockTarget(t, time, power, d.shockDrain, special ? d.specialDamage : 0) })
    links.forEach(l => {
      bolt(l.from.x, l.from.y, l.to.x, l.to.y, l.hop)
      const t = targets.find(g => g.id === l.to.id)
      if (t) shockTarget(t, time, power, d.shockDrain, special ? d.specialDamage : d.shockDamage)
    })
    // the special: thunder falls from the sky on the first one hit and lights everything up; lightning glows less
    if (special && d.specialKind === 'thunder') { bolt(first.x + rand(-80, 80), first.y - 1100, first.x, first.y, 0, true); skyFlash = 1 }
    else if (special) skyFlash = 0.45
    sound(special ? d.specialKind : 'zap', null)
    if (netOn) netShots.push({ k: 'z', i: d.id, p: sent, s: special ? 1 : 0 })
  }
  // how many of an item that comes back can be away at once, and one more of them leaving / arriving: her wing is
  // empty only while all of them are away
  const awayMax = (d: ItemDef) => Math.max(1, Math.min(d.deck ? DECK_SIZE : 14, Math.round(d.returnCount)))
  // two of it (the Boomerangs): the first goes from the front wing and the one left is in the back wing, which throws
  // it next; one coming back goes to the front wing
  const leaves = (h: Owned, d: ItemDef) => { h.out = (h.out ?? 0) + 1; h.flying = h.out >= awayMax(d); h.back = h.out === 1 && awayMax(d) === 2 }
  const arrives = (h: Owned) => { h.out = Math.max(0, (h.out ?? 1) - 1); h.flying = false; h.back = false }
  // a staff that comes back (the Martelo de Thor, the Boomerang) leaves her wing: where she aims, further with the charge
  function launch(h: Owned, d: ItemDef, from: { x: number; y: number }, charge: number) {
    const reach = d.returnRange * (d.returnMin + (1 - d.returnMin) * charge)
    const face = Math.cos(aimAngle) >= 0 ? 1 : -1
    flights.push({
      x: from.x, y: from.y, vx: Math.cos(aimAngle) * d.returnSpeed, vy: Math.sin(aimAngle) * d.returnSpeed, angle: aimAngle, spin: face * 24, owned: h, owner: active,
      back: false, left: reach, speed: d.returnSpeed, damage: d.returnDamage * (0.5 + 0.5 * charge), push: d.returnPush, hits: new Set(),
      dir: launchDir(aimAngle, d.returnCurveMin), launch: aimAngle, reach, aim: aimAngle, side: curveSide(aimAngle), bend: curveSide(aimAngle) * Math.max(0, d.returnCurveMin) * DEG,
    })
    leaves(h, d)
    sound('throw', null)
    if (netOn) netShots.push({ k: 'hm', i: h.item, x: Math.round(from.x), y: Math.round(from.y), a: aimAngle, sp: d.returnSpeed, rg: Math.round(reach) })
  }
  // where a staff that comes back would fly if let go now and not steered: as long as the charge reaches, with the
  // least bend of its curve, cut short by walls and the floor (null: the item in her wing is not being charged for that)
  function predictReturn(from: { x: number; y: number }, ctx: StepCtx) {
    const d = def()
    if (!d.returnThrow || d.deck || !heavyItem || heavyItem !== held()) return null
    const charge = Math.min(1, heavyT / Math.max(0.05, d.returnCharge))
    const reach = d.returnRange * (d.returnMin + (1 - d.returnMin) * charge)
    const path = outPath(from.x, from.y, aimAngle, reach, d.returnCurveMin)
    const stop = path.findIndex((p, i) => i > 0 && (p.y >= ctx.groundY || solidAt(ctx.boxes, p.x, p.y)))
    return stop < 0 ? path : path.slice(0, stop + 1)
  }
  // the charge of a staff's Atirar fills in its strong blow's time, or in its throw's when it is one that comes back
  const staffCharge = (d: ItemDef) => Math.max(0.05, d.grapple ? d.hookCharge : d.returnThrow ? d.returnCharge : d.heavyCharge)

  // how full it is (0..1). Fencing, it starts to fill once the parry of the same press is over
  const staffShare = (d: ItemDef) => Math.min(1, Math.max(0, heavyT - (d.fencing ? d.parryTime : 0)) / staffCharge(d))

  // ---------- Corrente-gancho (lib/pigchicken/grapple.ts) ----------
  // what the hook latches on at (x, y), thrown by `owner`: a live enemy, undead or dummy (a mirror of another
  // browser's, a button or one with a full shield only hold it like a wall), another local player, or the world
  // (the floor, a wall, a platform, an object)
  function hookHitAt(x: number, y: number, owner: string, ctx: StepCtx): HookHit | null {
    for (const t of targets) {
      if (!alive(t) || t.struck || apart(t, owner) || Math.abs(x - t.x) > t.w / 2 + 6 || y < t.y - t.h - 6 || y > t.y + 6) continue
      if (t.kind === 'button' || t.mirror || (t.shield ?? 0) >= 1) return { kind: 'world' }
      return { kind: 'target', id: t.id }
    }
    for (const a of blastActors) if (a.id && a.id !== owner && x >= a.box.l && x <= a.box.r && y >= a.box.t && y <= a.box.b) return { kind: 'player', id: a.id }
    // online, another browser's chicken: it holds there (her browser pulls her)
    const nb = netBodyHit(x, y)
    if (nb?.pid !== undefined) return { kind: 'net', pid: nb.pid }
    if (y >= ctx.groundY || solidAt(ctx.boxes, x, y)) return { kind: 'world' }
    return null
  }
  // where the hook would latch if thrown now from `from` (the orange dot): null when the item in her wing is not a
  // Corrente-gancho ready in her hand, or nothing is in its reach
  function predictHook(from: { x: number; y: number }, ctx: StepCtx) {
    const h = held(), d = def()
    if (!h || !d.grapple || h.out || (swing && swing.t < swing.time)) return null
    const c = hookCast(from, aimAngle, d.hookRange, (x, y) => hookHitAt(x, y, active, shotRooms.get(active) ?? ctx))
    return c.hit ? c : null
  }
  // Atirar let go: the hook leaves her hand where she aims, its pull as strong as the chain was spun
  function throwHook(h: Owned, d: ItemDef, from: { x: number; y: number }, charge: number, ctx: StepCtx) {
    const room = shotRooms.get(active)
    hooks.push({
      x: from.x, y: from.y, hx: from.x, hy: from.y, angle: aimAngle, speed: d.hookSpeed, left: d.hookRange, phase: 'out', owned: h, owner: active,
      hit: null, ax: 0, ay: 0, ox: 0, oy: 0, pull: hookPullSpeed(d, charge), damage: d.hookDamage, t: 0, best: Infinity, stall: 0, scale: lastBody?.scale ?? 1, room,
    })
    leaves(h, d)
    sound('throw', null)
    if (netOn) {
      const c = hookCast(from, aimAngle, d.hookRange, (x, y) => hookHitAt(x, y, active, room ?? ctx))
      netShots.push({ k: 'gk', i: h.item, x: Math.round(from.x), y: Math.round(from.y), tx: Math.round(c.x), ty: Math.round(c.y), sp: d.hookSpeed, l: c.hit ? 1 : 0, pl: Math.round(hookPullSpeed(d, charge)), dm: d.hookDamage })
    }
  }
  // the hook latches on what it touched
  function latchHook(k: Hook, hit: HookHit) {
    k.phase = 'pull'; k.t = 0; k.best = Infinity; k.stall = 0; k.hit = hit
    burst(k.x, k.y, 6, '#9d9ca8', 150, 2)
    sound('block', null)
    if (hit.kind === 'world') { k.ax = k.x; k.ay = k.y; return }
    // another browser's chicken: the hook rides on her while her browser pulls her (ax, ay: where she was seen last)
    if (hit.kind === 'net') {
      const b = netBodyHit(k.x, k.y, 6)
      if (!b) { k.phase = 'back'; return }
      k.ax = b.x; k.ay = b.y; k.ox = k.x - b.x; k.oy = k.y - b.y
      return
    }
    if (hit.kind === 'target') {
      const t = targets.find(o => o.id === hit.id)
      if (!t) { k.phase = 'back'; return }
      k.ox = k.x - t.x; k.oy = k.y - (t.y - t.h / 2)
      hitTarget(t, k.damage, 0, k.x, k.y, 'impact')
      if (!alive(t)) k.phase = 'back'
      return
    }
    const a = actorOf(hit.id)
    if (!a) { k.phase = 'back'; return }
    k.ox = k.x - (a.box.l + a.box.r) / 2; k.oy = k.y - (a.box.t + a.box.b) / 2
    if (pvp && !allied(k.owner, hit.id)) hurtPlayer(a, k.damage, 0, k.x, k.y)
  }
  // the pull is over: a pulled player keeps a part of her speed, a pulled target falls from where it is (a zombie or
  // an undead stays there; an alien goes back to its row and a dummy to its post, as after a blast)
  function unhook(k: Hook) {
    if (k.phase !== 'pull' || !k.hit) { k.phase = 'back'; return }
    const hit = k.hit
    if (hit.kind === 'net') { k.phase = 'back'; k.t = 0; return }
    if (hit.kind === 'world' || hit.kind === 'player') {
      const a = actorOf(hit.kind === 'world' ? k.owner : hit.id)
      if (a?.v) a.push(-a.v.x * (1 - HOOK_KEEP), -a.v.y * (1 - HOOK_KEEP))
    } else {
      const t = targets.find(o => o.id === hit.id)
      if (t?.blast) { t.blast.vx = 0; t.blast.vy = 0; if (t.kind === 'zombie' || t.kind === 'undead') t.blast.x = 0 }
    }
    k.phase = 'back'; k.t = 0
  }
  // she lets go of her hooks (Atirar pressed again while one is out)
  function releaseHooks(owner: string) { for (const k of hooks) if (!k.remote && k.owner === owner && k.phase !== 'back') unhook(k) }
  // each hook: out until it latches or its reach ends, pulling while latched, then reeling back to her hand
  function stepHooks(frameDt: number, ctx: StepCtx) {
    hooked.clear()
    for (let i = hooks.length - 1; i >= 0; i--) {
      const k = hooks[i], d = items[k.owned.item], dt = frameDt * timeAt(k.x, k.y)
      const hand = k.remote ? k.home! : bodyOf(k.owner) ? hands.get(k.owner) ?? null : null
      // its owner is gone: it falls where it is
      if (!hand) { hooks.splice(i, 1); arrives(k.owned); if (!k.remote && !k.owned.out) dropItem({ id: nextId++, owned: k.owned, x: k.x, y: k.y, vy: 0, resting: false, noPick: 0.3 }, k.room?.id ?? null); continue }
      k.hx = hand.x; k.hy = hand.y; k.t += dt
      if (k.phase === 'out') {
        for (let left = k.speed * dt; left > 0 && k.phase === 'out'; left -= HOOK_STEP) {
          const s = Math.min(HOOK_STEP, left, Math.max(0, k.left))
          k.x += Math.cos(k.angle) * s; k.y += Math.sin(k.angle) * s; k.left -= s
          if (k.remote) {
            // another browser's hook that reaches a player here: she is hooked and pulled to its hand, as by one of
            // this browser's (its damage with Dano entre jogadores)
            const a = k.pull > 0 && !k.room ? playerAt(k.x, k.y, 6) : undefined
            if (a?.id) {
              k.phase = 'pull'; k.t = 0; k.best = Infinity; k.stall = 0; k.hit = { kind: 'player', id: a.id }
              k.ox = k.x - (a.box.l + a.box.r) / 2; k.oy = k.y - (a.box.t + a.box.b) / 2
              burst(k.x, k.y, 6, '#9d9ca8', 150, 2); sound('block', null)
              if (pvp && !allied(k.owner, a.id)) hurtPlayer(a, k.damage, 0, k.x, k.y)
              continue
            }
            if (k.left <= 0) { k.phase = k.latched ? 'pull' : 'back'; k.t = 0 }
            continue
          }
          const hit = hookHitAt(k.x, k.y, k.owner, k.room ?? ctx)
          if (hit) latchHook(k, hit)
          else if (k.left <= 0) { k.phase = 'back'; k.t = 0 }
        }
        continue
      }
      if (k.phase === 'pull') {
        // another browser's: it only holds a moment where it latched
        if (k.remote && k.hit?.kind !== 'player') { if (k.t >= 0.35) { k.phase = 'back'; k.t = 0 } continue }
        const hit = k.hit!
        if (hit.kind === 'net') {
          // another browser's chicken: the hook goes with her (the one of that browser nearest where she was seen last)
          // until she reaches the hand, or the pull's time is up
          let b: { x: number; y: number } | null = null, best = Infinity
          for (const c of netBodies) { if (c.pid !== hit.pid) continue; const dd = Math.hypot(c.x - k.ax, c.y - k.ay); if (dd < best) { best = dd; b = c } }
          if (!b || best > 400) { k.phase = 'back'; k.t = 0; continue }
          k.ax = b.x; k.ay = b.y; k.x = b.x + k.ox; k.y = b.y + k.oy
          if (k.t >= Math.max(0.2, d.hookTime) || Math.hypot(hand.x - k.x, hand.y - k.y) <= HOOK_ARRIVE_TARGET + 20) unhook(k)
          continue
        }
        if (hit.kind === 'world') {
          const me = actorOf(k.owner), her = bodyOf(k.owner)
          if (!me || !her) { k.phase = 'back'; continue }
          // her feet go to the hook: on top of a platform or an object she lands on it; on a wall or a ceiling her body
          // stops against it first and the pull lets go
          const feet = { x: her.x, y: her.y }, to = { x: k.ax, y: k.ay - 4 }
          const r = pullStep(Math.hypot(to.x - feet.x, to.y - feet.y), k.best, k.stall, k.t, dt, HOOK_ARRIVE * her.scale * 0.4, d.hookTime)
          k.best = r.best; k.stall = r.stall
          // (she also is there once she flew and landed at the hook's height or above it)
          if (!her.grounded) k.flew = true
          if (r.done || (her.grounded && k.flew && her.y <= k.ay + 12)) { unhook(k); continue }
          const dv = pullDelta(feet, to, k.pull, me.v ?? { x: her.vx, y: 0 })
          me.push(dv.x, dv.y)
          continue
        }
        if (hit.kind === 'player') {
          const a = actorOf(hit.id)
          if (!a) { k.phase = 'back'; continue }
          const mid = { x: (a.box.l + a.box.r) / 2, y: (a.box.t + a.box.b) / 2 }
          k.x = mid.x + k.ox; k.y = mid.y + k.oy
          const r = pullStep(Math.hypot(hand.x - mid.x, hand.y - mid.y), k.best, k.stall, k.t, dt, HOOK_ARRIVE_TARGET, d.hookTime)
          k.best = r.best; k.stall = r.stall
          if (r.done) { unhook(k); continue }
          const dv = pullDelta(mid, hand, k.pull, a.v ?? { x: 0, y: 0 })
          a.push(dv.x, dv.y)
          continue
        }
        const t = targets.find(o => o.id === hit.id)
        if (!t || !alive(t)) { k.phase = 'back'; k.t = 0; continue }
        const mid = { x: t.x, y: t.y - t.h / 2 }, dist = Math.hypot(hand.x - mid.x, hand.y - mid.y)
        const r = pullStep(dist, k.best, k.stall, k.t, dt, HOOK_ARRIVE_TARGET, d.hookTime)
        k.best = r.best; k.stall = r.stall
        if (r.done) { k.x = mid.x + k.ox; k.y = mid.y + k.oy; unhook(k); continue }
        // it moves on its blast motion, which the pull drives this frame (no fall, no drag)
        const m = t.blast ??= { x: 0, y: 0, vx: 0, vy: 0 }
        const s = Math.min(k.pull * dt, Math.max(0, dist - HOOK_ARRIVE_TARGET * 0.5)), ux = (hand.x - mid.x) / (dist || 1), uy = (hand.y - mid.y) / (dist || 1)
        t.x += ux * s; t.y += uy * s; m.x += ux * s; m.y += uy * s; m.vx = 0; m.vy = 0
        hooked.add(t)
        k.x = t.x + k.ox; k.y = t.y - t.h / 2 + k.oy
        continue
      }
      // back: the chain reels in to her hand
      const dx = hand.x - k.x, dy = hand.y - k.y, dist = Math.hypot(dx, dy), s = d.hookSpeed * HOOK_REEL * dt
      if (dist <= s + 4) { hooks.splice(i, 1); arrives(k.owned); if (!k.remote) sound('catch', null); continue }
      k.x += (dx / dist) * s; k.y += (dy / dist) * s
    }
  }

  // a training dummy takes a hit: it loses life and breaks a stage at a time; wrecked, it only rattles and shows its tip again
  function hurtDummy(t: Target, damage: number, pushX: number, x: number, y: number, head = false) {
    const d = t.dummy!
    t.flash = 0.12; t.wobble = Math.sign(pushX || 1) * (d.stage === 0 ? 0.15 : 0.35); t.vx += pushX * (d.stage === 0 ? 0.3 : 1)
    if (t.hp <= 0) {
      burst(x, y, 4, '#8a7a5c', 120, 2)
      if (d.params.message) d.tipT = Math.max(d.tipT, TIP_AGAIN)
      answerDummy(t)
      return
    }
    const was = t.hp
    t.hp = Math.max(0, t.hp - damage)
    dummyChanged(t, was)
    if (head) { headText(x, y, damage); sound('headshot', null) } else addText(x, y - 10, String(Math.round(damage)), '#ffd166')
    burst(x, y, 5, '#ffd166', 160, 2)
    setStage(t)
    answerDummy(t)
  }

  // notes mend a dummy: life comes back, and with it the stages (and its tune)
  function mendDummy(t: Target, amount: number, color: string) {
    if (amount <= 0) return
    const was = t.hp
    t.hp = Math.min(t.maxHp, t.hp + amount); t.tint = color
    dummyChanged(t, was)
    if (t.hp > was && Math.random() < 0.5) sparks.push({ x: t.x + rand(-t.w / 2, t.w / 2), y: t.y - rand(t.h * 0.4, t.h), vx: rand(-30, 30), vy: rand(-90, -40), life: 0.5, max: 0.5, color: '#7bd88f', size: 3 })
    setStage(t)
    if (was < t.maxHp && t.hp >= t.maxHp) {
      conv.harmonized++
      const top = t.y - t.h / 2
      music.chord(true).forEach((m, i) => { out.note('bells', m + 12, i * 0.07, 0.3, 0.5); texts.push({ x: t.x + (i - 1.5) * 16, y: top - 30 - i * 6, text: NOTE_SYMBOLS[i % 4], life: 1.1, color: DEGREE_COLORS[music.degreeOf(m)], size: 20 }) })
      addText(t.x, t.y - t.h - 24, tr('novinho!'), '#7bd88f')
    }
  }

  // the stage follows the life: breaking down cracks it (splinters, a jolt); mending it up chimes
  function setStage(t: Target) {
    const d = t.dummy!
    const next = dummyStage(t.hp, t.maxHp)
    if (next === d.stage) return
    const top = t.y - t.h * 0.7
    if (next < d.stage) {
      d.crackT = 0.35
      burst(t.x, top, next === 0 ? 26 : 12, '#c9a46a', next === 0 ? 320 : 220, next === 0 ? 5 : 4)
      if (next === 0) {
        burst(t.x, top, 12, '#d6453d', 240, 3)
        addText(t.x, t.y - t.h - 16, tr('destruído!'), '#ff8c69')
        if (d.params.message) d.tipT = TIP_TIME
        sound('block', null)
      }
    } else {
      burst(t.x, top, 8, '#7bd88f', 140, 3)
      if (d.stage === 0) d.tipT = Math.min(d.tipT, 0.4)
      if (next < DUMMY_STAGE_MAX) addText(t.x, t.y - t.h - 16, tr('melhorou!'), '#7bd88f')
    }
    d.stage = next
  }

  // online: the dummy's life as another browser says it is: it breaks or mends to it, with its sound
  function setDummyLife(t: Target, hp: number) {
    const next = Math.max(0, Math.min(t.maxHp, hp))
    if (Math.abs(next - t.hp) < 0.05) return
    if (next > t.hp) { dummyQuiet = true; try { mendDummy(t, next - t.hp, t.tint ?? '#7bd88f') } finally { dummyQuiet = false } return }
    t.hp = next; t.flash = 0.12
    setStage(t)
    answerDummy(t)
  }

  // its answer: low and sour when wrecked, climbing the zone's scale and getting in tune as it gets better
  function answerDummy(t: Target) {
    if ((t.answerCool ?? 0) > 0) return
    t.answerCool = 0.14
    const d = t.dummy!
    const m = dummyAnswerMidi(d.stage, (from, n) => music.walk(from, n, 'scale'))
    const vel = 0.35 + 0.1 * d.stage
    out.note('keys', m, 0, 0.3, vel)
    // wrecked: a second, sourer note rubs against it
    if (d.stage === 0) out.note('keys', m + 0.8 + rand(-0.15, 0.15), 0.03, 0.4, 0.3)
  }

  // a shielded target: the hit glances off with a spark and a metallic tink
  function blocked(t: Target, x: number, y: number) {
    if ((t.shield ?? 0) < 1) return false
    if (t.flash <= 0) { t.flash = 0.06; burst(x, y, 4, '#e9e4d0', 160, 2); sound('block', null) }
    return true
  }

  // a zone with "Dano só no tom" (music.fits): a note outside it glances off grey, with no harmony
  function offKey(t: Target, m: number, x: number, y: number) {
    if (t.dummy || t.kind === 'button' || music.fits(m)) return false
    if (t.flash <= 0) { t.flash = 0.06; burst(x, y, 3, '#8d949c', 110, 2); sound('block', null) }
    return true
  }

  // what the bird it becomes will remember: the instrument and the note that landed last (the ones that fill its bar)
  // (a note sung by a soul flying free leaves no mark: the player's last note still says what the bird is)
  function markSoul(t: Target, note: NoteInfo, by: ItemId | 'rebate' | 'soul' | null) {
    if (by === 'soul' || (t.kind !== 'alien' && t.kind !== 'undead')) return
    const z = music.zone
    t.soul = { ...t.soul, shot: shotClass(by, note.voice), note: noteClass(note.midi, z.root, SCALES[z.scale].steps) }
  }

  // a note lands: it fills the harmony bar instead of hurting; the enemy answers with a note of its own
  // by: the instrument that played it ('rebate': a note sent back by a blow; 'soul': sung by a soul flying free)
  function harmonize(t: Target, amount: number, pushX: number, x: number, y: number, note: NoteInfo, stun: number, by: ItemId | 'rebate' | 'soul' | null = null, angle?: number) {
    if (t.deadT > 0 || t.state === 'converted' || amount <= 0) return
    if (t.kind === 'button') { hitTarget(t, t.struck ? amount : 1, t.struck ? pushX : 0, x, y, null, false, false, null, angle); return }
    if (t.kind === 'undead' && (t.data as UndeadState).bird) return
    if (offKey(t, note.midi, x, y)) return
    if (t.mirror && reportHit && t.net !== undefined) {
      t.flash = 0.12; t.tint = note.color
      texts.push({ x, y: y - 10, text: note.sym, life: 0.8, color: note.color, size: 18 })
      burst(x, y, 4, note.color, 120, 3)
      // the bird this browser will see takes after the last note played to it here
      markSoul(t, note, by)
      reportHit({ id: t.net, d: amount, px: pushX, x, y, n: { m: note.midi, c: note.color, s: note.sym, v: note.voice, w: note.wave }, st: stun })
      return
    }
    if (blocked(t, x, y)) return
    if (t.dummy) {
      t.flash = 0.12; t.vx += pushX * 0.3
      texts.push({ x, y: y - 10, text: note.sym, life: 0.8, color: note.color, size: 18 })
      burst(x, y, 4, note.color, 120, 3)
      mendDummy(t, amount, note.color); answerDummy(t)
      return
    }
    markSoul(t, note, by)
    t.harmony = (t.harmony ?? 0) + amount; t.flash = 0.12; t.tint = note.color; t.vx += pushX * 0.3
    t.stun = Math.max(t.stun ?? 0, stun)
    if (t.kind === 'zombie' && (t.state === 'walk' || t.state === 'idle') && stun > 0) { t.state = 'hurt'; t.animT = 0 }
    texts.push({ x, y: y - 10, text: note.sym, life: 0.8, color: note.color, size: 18 })
    burst(x, y, 4, note.color, 120, 3)
    // question and answer: an eighth later the enemy sings a chord note above (aliens chirp, zombies hum)
    if ((t.answerCool ?? 0) <= 0 && t.kind !== 'dummy') {
      t.answerCool = 0.35
      const ans = music.walk(note.midi, 2, 'chord')
      const at = music.toGrid() + music.secondsPerBeat() / 2
      if (t.kind === 'alien') out.note('chip', ans + 12, at, 0.12, 0.5)
      else out.note('hum', ans - 12, at, 0.35, 0.6)
    }
    if (t.harmony >= MUSIC_BAR) fullHarmony(t, note)
  }
  const fullHarmony = (t: Target, note: Pick<NoteInfo, 'color'>) => { if (t.kind === 'undead') resurrect(t, note.color); else convert(t) }

  // full harmony: aliens become birds and fly away, zombies become happy people and run off
  function convert(t: Target) {
    const chord = music.chord(true)
    const top = t.y - t.h / 2
    t.state = 'converted'; t.deadT = 0.001
    leavePiks(t, 'converted')
    const away = Math.sign(t.x - (lastBody?.x ?? t.x)) || 1
    if (t.kind === 'alien') {
      const color = (t.data as { color?: string } | undefined)?.color ?? '#ffffff'
      // a bird of the place: its own look, flight and whistle
      const type = BIRDS[pickBird(birdsFor(music.zone.id, zoneBirds))]
      critters.push({ kind: 'bird', x: t.x, y: top, vx: away * rand(90, 160) + (t.blast?.vx ?? 0), vy: -rand(140, 220) + (t.blast?.vy ?? 0), t: 0, color, face: away, groundY: 0,
        bird: type.id, homeX: t.x, homeY: top - 60, whistleIn: whistleTime(type), soul: originOf(soulSpecies(t.data), 'alive', t.soul) })
      conv.birds++
      // its musical death on the grid
      // (the synth's "piu" of the default sounds gives way to the voice of the bird it became)
      playNotes(deathNotes(deathSoundsFor(t.data).musical, chord, music.secondsPerBeat()).map(o => (o.voice === 'bird' ? { ...o, voice: type.voice } : o)), type.voice)
      burst(t.x, top, 16, color, 200, 4)
    } else {
      if (!zombieRules?.cured(t)) critters.push({ kind: 'person', x: t.x, y: t.y, vx: away * rand(230, 290) + (t.blast?.vx ?? 0), vy: t.blast?.vy ?? 0, t: 0, color: '#ff6b9a', face: away, groundY: t.y, look: hordeBody(t.data, t.id) })
      conv.people++
      chord.concat(chord[0] + 12).forEach((m, i) => out.note('keys', m, i * 0.08, 0.25, 0.6))
      texts.push({ x: t.x, y: top - 40, text: '♥', life: 1.2, color: '#ff6b9a', size: 26 })
    }
    addText(t.x, top - 60, t.kind === 'alien' ? tr('virou passarinho!') : tr('curado!'), '#7bdff2')
  }
  let lastBody: Body | null = null
  // damage to this browser's own player (setHurt): a zombie's bite takes what the Mordida do zumbi says of its health
  let hurtSelf: ((amount: number, fromX: number, push: { x: number; y: number }) => void) | null = null
  // the Filhotes here (lib/chicken/baby.ts): the notes that reach one fill its music bar (not its own notes)
  let babies: { by?: string; box: BlastBox; fill: () => void }[] = []
  const babyAt = (x: number, y: number, r: number, by?: string) => babies.find(b => b.by !== by && x + r > b.box.l && x - r < b.box.r && y + r > b.box.t && y - r < b.box.b)

  // ---------- the undead ----------
  const harmonyNow = () => { const z = music.zone; return { root: z.root, steps: SCALES[z.scale].steps, chord: music.chord(true), spb: music.secondsPerBeat() } }
  const whistleTime = (type: BirdType) => (type.whistle.max > 0 ? rand(type.whistle.min, type.whistle.max) : Infinity)
  function spawnUndead(t: Target, pushX: number, weapon: SoulWeapon | null = null) {
    const look = t.data as { kind?: string; species?: string } | undefined
    // the dragon breaks apart: no undead
    if (look?.kind === 'temple' && (look.species === 'dragon' || look.species === 'dragonHead')) return
    // too many: the oldest leaves to make room
    const all = [...targets, ...pendingUndead].filter(g => g.kind === 'undead' && g.deadT <= 0 && (g.data as UndeadState).phase !== 'leave')
    if (all.length >= UNDEAD_MAX) {
      const oldest = all.reduce((a, b) => ((a.data as UndeadState).born <= (b.data as UndeadState).born ? a : b))
      const u = oldest.data as UndeadState
      u.phase = 'leave'; u.t = 0
    }
    pendingUndead.push({
      id: nextId++, kind: 'undead', home: 0, x: t.x, y: t.y, w: t.w, h: t.h, hp: t.maxHp, maxHp: t.maxHp, flash: 0, wobble: 0, vx: 0, deadT: 0,
      face: t.face, state: 'undead', animT: 0, harmony: 0, soul: { weapon },
      data: newUndead(t.data, Math.sign(pushX) * Math.min(260, Math.abs(pushX) * 0.5) + (t.blast?.vx ?? 0), -260, { ...UNDEAD_DEFAULTS, ...((t.data as { undead?: Partial<UndeadParams> } | undefined)?.undead ?? {}) }, undeadBorn++, Math.random),
    })
  }
  // an undead bird loses the feathers it is drawn in
  const plume = (t: Target, share: number, down: boolean, x = t.x, y = t.y - t.h / 2) => enemyEffects.spill(UNDEAD_PLUMES, { share, dir: 0, down }, x, y, { size: 0.6, more: 0.6 })
  // weapons wear it down; at zero it is gone for good
  function breakUndead(t: Target) {
    if ((t.data as UndeadState).bird) { burst(t.x, t.y - t.h / 2, 8, '#8d9096', 200, 3); plume(t, 1, true) } else enemyEffects.shatter(t)
    sound('alienDie', null)
  }
  function hurtUndead(t: Target, damage: number, x: number, y: number) {
    t.hp -= damage; t.flash = 0.12
    addText(x, y - 10, String(Math.round(damage)), '#c9ced6')
    burst(x, y, 5, '#9aa0a8', 150, 2)
    if (t.hp > 0) { if ((t.data as UndeadState).bird) plume(t, damage / t.maxHp, false, x, y); return }
    t.deadT = 0.3; kills.undead++
    breakUndead(t)
  }
  // notes fill an undead's bar: full, it comes back as an undead bird with eyes in the note's colour, singing its
  // phrase in minor (or diminished)
  function resurrect(t: Target, color: string) {
    const u = t.data as UndeadState
    const type = BIRDS[u.params.bird ?? pickBird(birdsFor(music.zone.id, zoneBirds))]
    u.bird = type.id; u.phase = 'bird'; u.t = 0; u.eye = color; u.angle = 0; u.vx = 0; u.vy = 0
    t.harmony = 0; t.hp = t.maxHp; t.state = 'bird'; t.flash = 0.2
    t.w = 11 * type.pixel; t.h = 8 * type.pixel
    u.homeX = t.x; u.homeY = t.y - 70; u.whistleIn = whistleTime(type)
    conv.undeadBirds++
    const h = harmonyNow()
    playNotes(birdPhrase(type, h.chord[0] + 12, h, u.params.mode), type.voice)
    burst(t.x, t.y - t.h / 2, 16, color, 200, 4)
    addText(t.x, t.y - t.h - 50, tr('pássaro morto-vivo!'), '#c9ced6')
  }
  // a bird whistles: a recording of its real bird (its phrase in the synth when that bird has none), and the phrase's
  // last note flies to the nearest player, arriving on a beat (she can rebate it)
  function whistle(x: number, y: number, type: BirdType, undead: UndeadMode | null) {
    const her = lastBody
    if (!her || x < view.l - 40 || x > view.r + 40) return
    const tx = her.x, ty = her.y - 90 * her.scale
    const dist = Math.hypot(tx - x, ty - y)
    if (dist > 1100) return
    const spb = music.secondsPerBeat()
    const flight = Math.max(0.6, dist / Math.max(40, shotPace(type.shot.speed)))
    const beats = Math.ceil(music.beat + flight / spb)
    const T = (beats - music.beat) * spb
    const h = harmonyNow()
    const phrase = birdPhrase(type, h.chord[0] + 12, h, undead, 0.4)
    if (birdClips(type.guide).length) songs.push({ bird: type.guide, x, y })
    else playNotes(phrase, type.voice)
    const midi = phrase[phrase.length - 1]?.midi ?? h.chord[0] + 12
    noteShots.push({
      id: nextId++, x, y, vx: (tx - x) / T, vy: (ty - y) / T, midi, color: DEGREE_COLORS[music.degreeOf(midi) % DEGREE_COLORS.length],
      size: type.shot.size, glow: 0.6, arriveAt: music.time + T, state: 'incoming', t: 0, source: 'bird', ...(type.rule ? { rule: type.rule } : {}),
    })
  }

  // the creatures just added (from `at` on) were called by the button `from`
  function markWave(at: number, from: string | undefined) {
    if (!from || targets.length <= at) return
    for (let i = at; i < targets.length; i++) targets[i].wave = from
    chain.wave(from, targets.length - at)
  }
  // a horde with Notas por compasso (lib/pigchicken/horde-aliens.ts): on each of its beats one of its aliens near a
  // player of this browser fires a note of the chord at her, arriving on the eighth (she can rebate it or cancel it).
  // Each browser fires at its own players, the owner's aliens drawn here included
  const lastHordeNote = new WeakMap<object, number>()
  function hordeNotes() {
    const hordes = new Map<object, { notes: number; reach: number; list: Target[] }>()
    for (const t of targets) {
      const f = t.kind === 'alien' && t.deadT <= 0 && t.state !== 'converted' && !((t.stun ?? 0) > 0) ? (t.data as { f?: { notes?: number; reach?: number } } | undefined)?.f : undefined
      if (!f?.notes) continue
      const h = hordes.get(f)
      if (h) h.list.push(t); else hordes.set(f, { notes: f.notes, reach: f.reach ?? ALIEN_HORDE_NOTE_RANGE, list: [t] })
    }
    if (!hordes.size) return
    const spb = music.secondsPerBeat()
    hordes.forEach(({ notes, reach, list }, f) => {
      const slot = Math.floor(music.beat * notes / 4), last = lastHordeNote.get(f)
      if (slot === last) return
      lastHordeNote.set(f, slot)
      if (last === undefined) return
      const shooters = list.flatMap(t => {
        const y = t.y - t.h / 2
        let best: { t: Target; y: number; tx: number; ty: number; dist: number } | null = null
        for (const a of blastActors) {
          if (!a.id || shotRooms.has(a.id)) continue
          const tx = (a.box.l + a.box.r) / 2, ty = (a.box.t + a.box.b) / 2, dist = Math.hypot(tx - t.x, ty - y)
          if (dist <= reach && (!best || dist < best.dist)) best = { t, y, tx, ty, dist }
        }
        return best ? [best] : []
      })
      if (!shooters.length) return
      const s = shooters[Math.floor(Math.random() * shooters.length)]
      const flight = Math.max(0.6, s.dist / shotPace(HORDE_NOTE_SPEED))
      const T = (Math.ceil((music.beat + flight / spb) * 2) / 2 - music.beat) * spb
      const chord = music.chord(true), midi = chord[((slot % chord.length) + chord.length) % chord.length] + 12
      playNotes([{ midi, at: 0, dur: 0.12, vel: 0.3 }], 'chip')
      noteShots.push({
        id: nextId++, x: s.t.x, y: s.y, vx: (s.tx - s.t.x) / T, vy: (s.ty - s.y) / T, midi, color: DEGREE_COLORS[music.degreeOf(midi) % DEGREE_COLORS.length],
        size: 11, glow: 0.6, arriveAt: music.time + T, state: 'incoming', t: 0, source: 'horde',
      })
    })
  }

  // ---------- loadouts: one per local player ----------
  type Consumption = { item: ItemId; left: number; total: number } | null
  type Loadout = {
    peck: Peck | null; peckPrep: number; peckCool: number
    inv: Owned[]; cur: number; cooldown: number; burstLeft: number; reloadT: number; bloom: number; meleeCool: number; kick: number
    throwT: number; throwAngle: number; throwItem: Owned | null; throwVoid: boolean; chargeT: number; prevFire: boolean; fireHeldItem: Owned | null; fireResume: Owned | null; fireFirst: { redo: boolean } | null; aimAngle: number; pumpT: number; swing: Swing | null; lastStrong: boolean; swingCombo: number; swingGap: number; heavyItem: Owned | null; heavyT: number
    beam: { x1: number; y1: number; x2: number; y2: number; midi: number; color: string; target: number | null; bend?: number; vib?: number; item?: ItemId; rise?: { t: number; time: number } } | null; beamHeld: Held | null; beamMidi: number; beamCell: string; arpStep: number; arpIdle: number; arpNext: number; phraseBase: number
    glissLast: number; glissSteps: number; hover: Pickup | null; hoverOwned: Pickup | null; lastBody: Body | null; consumption: Consumption; effects: Effect[]; cages: Owned[]; cageDeny: number; cageArm: number | null; fireDeny: number
    trem: TremoloState; tremBend: number; tremReach: number | null; aimReach: number; aimKind: AimKind; stance: Stance | null; seatJump: number; harp: HarpState; stringAims: (StringAim | null)[] | null; kit: KitState; seated: Seated | null; aimPoint: { x: number; y: number } | null
  }
  const loadouts = new Map<string, Loadout>()
  let active = 'p1'
  // her Gaiolas (lib/pigchicken/cages.ts), at most CAGES_MAX: the first one is in front, where the souls caught go
  // and come out of; each one is a stack (the last soul in is the first one out). cageDeny: s left of the shake of a
  // catch that did not fit anywhere. cageArm: the Gaiola on the floor (its pickup's id) Pegar was pressed on while
  // she had no room for it: letting Pegar go still on it swaps it in
  let cages: Owned[] = []
  let cageDeny = 0
  // fireDeny: s left of the reticle's shake after Atirar was pressed while the held weapon reloads
  let fireDeny = 0
  let cageArm: number | null = null
  // the ground's y, as the last step had it
  let floorY = 0
  // the push of the player being stepped now (step's onRecoil): the notes that leave outside shoot() use it too
  let recoilOut: ((vx: number, vy: number) => void) | null = null
  // Recuo no ar: a shot pushes her back, opposite the way it leaves (only in the air: the engine ignores it on the
  // floor or a wall); `k` scales it. Of the instruments, only the wind ones push
  function pushBack(d: ItemDef, way: number, k = 1) {
    if (d.recoilPush > 0 && (!d.instrument || isWind(d.id))) recoilOut?.(-Math.cos(way) * d.recoilPush * k, -Math.sin(way) * d.recoilPush * k)
  }
  // souls on their way to a Gaiola (the world's: each one knows whose it is and which cage keeps its place)
  const abductions: Abduction[] = []
  // the birds a Passaguá without a Gaiola scared off, on their quick flight to somewhere else in sight
  const scares: Scare[] = []
  // the chicks let out of a Gaiola since the screen last asked: each one is a chick again (the Parquinho puts it in
  // the flock); (x, y): where its cage is, in world px
  const chickReleases: { soul: Soul; owner: string; x: number; y: number }[] = []
  const NO_SOULS: Soul[] = []
  // the souls caught from the wild since the screen last asked (not the ones that only changed bags or came back):
  // whoever draws takes them from here to the library (lib/pigchicken/soul-library.ts)
  const soulNews: { soul: Soul; owner: string; x: number; y: number }[] = []
  // the souls out of the bags (the world's: each one knows whose it is), the world's clock for them and when each
  // player last let one out
  const freed: FreeSoul[] = []
  // online (lib/pigchicken/net-souls.ts): the souls the other browsers fly, drawn here; what this browser asks of the
  // others, for the sync to send (pid: the browser that flies the soul; none: the lobby's owner); who asked and
  // where, until the answer comes; the owner's undead birds asked for, hidden meanwhile (s left)
  const soulMirrors: SoulMirror[] = []
  const netTakes: (NetTake & { pid?: number })[] = []
  const asked = new Map<string, { owner: string; x: number; y: number; t: number }>()
  const takenFoes = new Map<number, number>()
  // whether the others can be asked at all (the game server relays it): without it, the owner's undead bird is caught
  // here as it always was
  let netAsks = false
  const lastRelease = new Map<string, number>()
  let soulClock = 0
  // the players in a portal now (the Parquinho says it each frame): their souls flying free go in and out with them
  const soulPortals = new Map<string, SoulPortal>()
  // the walls of the world and the top of the sky the camera shows (the Parquinho keeps it up to date)
  let soulAir: SoulAir | null = null
  const save = (): Loadout => ({
    peck, peckPrep, peckCool, inv: inv.slice(), cur, cooldown, burstLeft, reloadT, bloom, meleeCool, kick, throwT, throwAngle, throwItem, throwVoid, chargeT, prevFire, fireHeldItem, fireResume, fireFirst, aimAngle, pumpT, swing, lastStrong, swingCombo, swingGap, heavyItem, heavyT,
    beam, beamHeld, beamMidi, beamCell, arpStep, arpIdle, arpNext, phraseBase, glissLast, glissSteps, hover, hoverOwned, lastBody, consumption, effects, cages, cageDeny, cageArm, fireDeny, trem, tremBend, tremReach, aimReach, aimKind, stance, seatJump, harp, stringAims, kit, seated, aimPoint,
  })
  const blank = (): Loadout => ({
    peck: null, peckPrep: 0, peckCool: 0, inv: [], cur: 0, cooldown: 0, burstLeft: 0, reloadT: 0, bloom: 0, meleeCool: 0, kick: 0, throwT: 0, throwAngle: 0, throwItem: null, throwVoid: false, chargeT: 0, prevFire: false, fireHeldItem: null, fireResume: null, fireFirst: null, aimAngle: 0, pumpT: 0, swing: null, lastStrong: false, swingCombo: 0, swingGap: Infinity, heavyItem: null, heavyT: 0,
    beam: null, beamHeld: null, beamMidi: 0, beamCell: '', arpStep: 0, arpIdle: 0, arpNext: NaN, phraseBase: 0, glissLast: 0, glissSteps: 0, hover: null, hoverOwned: null, lastBody: null, consumption: null, effects: [], cages: [], cageDeny: 0, cageArm: null, fireDeny: 0, trem: newTremolo(), tremBend: 0, tremReach: null, aimReach: 1, aimKind: 'none', stance: 'idle', seatJump: 0, harp: newHarp(), stringAims: null, kit: newKit(), seated: null, aimPoint: null,
  })
  function useLoadout(id: string) {
    if (id === active) return
    loadouts.set(active, save())
    const l = loadouts.get(id) ?? blank()
    inv.splice(0, inv.length, ...l.inv)
    ;({ peck, peckPrep, peckCool, cur, cooldown, burstLeft, reloadT, bloom, meleeCool, kick, throwT, throwAngle, throwItem, throwVoid, chargeT, prevFire, fireHeldItem, fireResume, fireFirst, aimAngle, pumpT, swing, lastStrong, swingCombo, swingGap, heavyItem, heavyT, beam, beamHeld, beamMidi, beamCell, arpStep, arpIdle, arpNext, phraseBase, glissLast, glissSteps, hover, hoverOwned, lastBody, consumption, effects, cages, cageDeny, cageArm, fireDeny, trem, tremBend, tremReach, aimReach, aimKind, stance, seatJump, harp, stringAims, kit, seated, aimPoint } = l)
    active = id
  }

  // One slot per type; consumables can top up their existing stack.
  // A Gaiola is always offered: it hangs with the others, or takes the place of the one in front.
  // the Filhotes among the local players (lib/chicken/baby.ts): one firearm, one instrument, one utility and one Gaiola
  // at most (a new one of a group takes the place of the one it had, which falls); no staff (Taco, Passaguá, Martelo,
  // Cajado, Boomerang, baralhos): it never hits
  const babyHere = new Set<string>()
  const isBabyNow = () => babyHere.has(active)
  // which of the Filhote's limits are on (Personagem → Filhote; how many of each category: its column's Inventário)
  let babyRules: BabyRules = { ...BABY_RULES }
  const babyRefuses = (item: ItemId) => isBabyNow() && babyRules.noStaffs && !isCage(item) && (isStaff(items[item]) || (ownGroup(item) === 1 && items[item].mag <= 0))
  // a Filhote with its category full: the new one takes the place of the one it had of it, which falls
  const babySwaps = (item: ItemId) => { const g = ownGroup(item); return isBabyNow() && inv.some(o => ownGroup(o.item) === g) && countIn(inv, g) >= capOf(lastBody, g) }
  // Piks are always taken (they go to the bag); a bill still in the air, not by whoever just lost her own
  const canTake = (p: Pickup) => p.noPick <= 0 && inHerRoom(p.room) && (isPiks(p.owned.item) ? !(p.fly && purseOf(active).guard > 0) : isGoldEgg(p.owned.item) || !babyRefuses(p.owned.item)) && (isMoney(p.owned.item) || !!p.owned.cage || !inv.some(o => o.item === p.owned.item) || inv.some(o => o.item === p.owned.item && o.ammo < (CONSUMABLE_LIMITS[o.item] ?? 0)))
  // when the Filhote's piu can sound again
  let piuCool = 0

  // ---------- Gaiolas (lib/pigchicken/cages.ts) ----------
  // the souls on their way to a cage (caught, called back, asked of another browser) keep their place in it
  const reserved = (c: CageState) => { let n = 0; for (const a of abductions) if (a.cage === c) n++; return n }
  // the cage of the active player's a soul caught now goes into: the one in front, or the first one behind it with
  // room, which comes to the front (null: nothing fits)
  function cageForCatch(): CageState | null {
    const i = cageWithRoom(cages, reserved)
    if (i < 0) return null
    if (i > 0) { bringFront(cages, i); sound('equip', cages[0].item) }
    return cages[0].cage!
  }
  // how many more souls this player's cages take, with the ones already on their way
  // (the ones asked of other browsers and not answered yet count too)
  const cageRoomLeft = () => { let n = cages.reduce((m, o) => m + (o.cage ? cageRoom(o.cage, reserved(o.cage)) : 0), 0); asked.forEach(a => { if (a.owner === active) n-- }); return Math.max(0, n) }
  const cagesOf = (id: string): Owned[] => (id === active ? cages : loadouts.get(id)?.cages ?? [])
  // the cage of `owner`'s a soul on its way back takes (the one in front first; no cage comes to the front for it)
  const cageFor = (owner: string): CageState | null => { const list = cagesOf(owner), i = cageWithRoom(list, reserved); return i < 0 ? null : list[i].cage! }
  const denyCatch = () => { if (cageDeny <= 0) sound('locked', null); cageDeny = CAGE_DENY }
  // a Gaiola taken hangs with her others, behind them (the first one is in front). With CAGES_MAX already, a whole
  // press of Pegar on it (swap: pressed and let go while it is the one offered, see the step) puts it in front and
  // the one that was there falls to the floor with its souls; Golpe and Pegar held while passing never swap
  function takeCage(p: Pickup, swap: boolean) {
    const cage = p.owned.cage!
    if (cages.length >= (isBabyNow() && babyRules.oneCage ? 1 : CAGES_MAX)) {
      if (!swap) return false
      const old = cages[0]
      old.cage!.enterT = Infinity
      dropItem({ id: nextId++, owned: old, x: p.x + (Math.random() < 0.5 ? -30 : 30), y: p.y - 20, vy: -260, resting: false, noPick: 1.2 })
      cages[0] = p.owned
      addText(p.x, p.y - 30, `↔ ${tr(items[p.owned.item].name)}`, '#4cc9f0')
    } else {
      cages.push(p.owned)
      addText(p.x, p.y - 30, `+ ${tr(items[p.owned.item].name)}`, '#7bdff2')
    }
    cage.enterT = 0
    sound('equip', p.owned.item)
    return true
  }

  // Piks picked (a pile on the floor, a bill in the air): they go into her bag, which she gets with her first ones.
  // What does not fit in a full bag stays where it was
  function takePiks(p: Pickup) {
    const q = purseOf(active), got = addPiks(q, p.owned.ammo)
    if (!got) return false
    if (got < p.owned.ammo) dropItem({ ...p, id: nextId++, owned: pikPile(p.owned.ammo - got) })
    pikFlights.push({ owner: active, x: p.x, y: p.y - 14, t: 0, value: got, seed: Math.random() * 6.283 })
    sound('piks', null)
    addText(p.x, p.y - 30, `+${got} Piks`, '#8fe07a')
    return true
  }
  // ovos de ouro picked: they go into her cesto de ovos, which she gets with her first one (what does not fit stays)
  function takeEggs(p: Pickup) {
    const got = addEggs(purseOf(active), p.owned.ammo)
    if (!got) return false
    if (got < p.owned.ammo) dropItem({ ...p, id: nextId++, owned: eggPile(p.owned.ammo - got) })
    pikFlights.push({ owner: active, x: p.x, y: p.y - 14, t: 0, value: got, seed: Math.random() * 6.283, egg: true })
    sound('egg', null)
    addText(p.x, p.y - 30, `+${got} ${got === 1 ? tr('ovo de ouro') : tr('ovos de ouro')}`, '#ffd34a')
    return true
  }
  // what a zombie or an alien leaves when it is beaten: the Pátio's own rule (a chance, an amount drawn from min to
  // max, and whether the ones converted by full harmony leave it too: lib/pigchicken/piks.ts → enemyDrop)
  let enemyPiks: EnemyPiks = { ...PIKS_REWARD.enemy }
  function leavePiks(t: Target, how: 'killed' | 'converted') {
    if (t.mirror || (t.kind !== 'zombie' && t.kind !== 'alien')) return
    const value = enemyDrop(enemyPiks, how)
    if (value > 0) dropItem({ id: nextId++, owned: pikPile(value), x: t.x + rand(-8, 8), y: t.y - t.h / 2, vy: -rand(240, 380), resting: false, noPick: 0.35 }, null)
  }
  // Piks jump out of (x, top) as piles side by side and fall to the floor around it (a Baú's, a prize's)
  function popPiks(x: number, top: number, amount: number, room: string | null, spread = 26) {
    const piles = rewardPiles(amount)
    piles.forEach((value, i) => {
      const off = (i - (piles.length - 1) / 2) * spread + rand(-6, 6)
      dropItem({ id: nextId++, owned: pikPile(value), x: x + off, y: top + 10, vy: -rand(380, 600), resting: false, noPick: 0.45 }, room)
    })
  }
  // she died with Piks: the bag tears and they all leave it as bills, from behind her upwards, to float down all
  // around; the others catch them in the air (Golpe, Usar) and anyone picks the ones that reach the floor
  function burstPiks(at: { x: number; y: number }) {
    const lost = tearBag(purseOf(active))
    if (!lost) return
    sound('tear', null)
    for (const value of burstBills(lost)) {
      const b = launchBill()
      dropItem({ id: nextId++, owned: pikPile(value), x: at.x + rand(-18, 18), y: at.y - rand(50, 110), vy: b.vy, resting: false, noPick: BILL_FLY.noPick, fly: b.fly })
    }
  }
  // a bill that reached the floor beside a pile lying there joins it (the pile gets thicker)
  function joinPile(p: Pickup) {
    for (const o of pickups) {
      if (o === p || !o.resting || o.fly || o.mirror !== undefined || !isPiks(o.owned.item) || o.room !== p.room || Math.abs(o.x - p.x) > 16 || Math.abs(o.y - p.y) > 3 || o.owned.ammo + p.owned.ammo > PIKS_PILE_MAX) continue
      if (racks.some(r => r.pickupId === o.id)) continue
      o.owned.ammo += p.owned.ammo
      return true
    }
    return false
  }

  // Usar/Pegar equips a new item; Golpe can store it without changing the item she already holds.
  // replace: a Filhote with its category full drops the one it had for it (Correr's store never replaces)
  function pickUp(p: Pickup, equip = true, replace = true) {
    if (!canTake(p)) return false
    if (isPiks(p.owned.item)) return takePiks(p)
    if (isGoldEgg(p.owned.item)) return takeEggs(p)
    if (p.owned.cage) return takeCage(p, equip && replace)
    const stack = inv.find(o => o.item === p.owned.item)
    if (stack) {
      const amount = Math.min(p.owned.ammo, (CONSUMABLE_LIMITS[stack.item] ?? 0) - stack.ammo)
      stack.ammo += amount; p.owned.ammo -= amount
      if (p.owned.ammo > 0) dropItem(p)
      sound('equip', stack.item)
      addText(p.x, p.y - 30, `+${amount} ${tr(items[stack.item].name)}`, '#7bdff2')
      return true
    }
    // a Filhote with its category full: the new one takes the place of the first of it, which falls
    const same = replace && babySwaps(p.owned.item) ? inv.findIndex(o => ownGroup(o.item) === ownGroup(p.owned.item)) : -1
    if (same >= 0) {
      const old = inv[same]
      if (same === cur) stopBeam()
      inv.splice(same, 1)
      if (cur > same || cur >= inv.length + 1) cur = Math.max(0, cur - 1)
      dropItem({ id: nextId++, owned: old, x: p.x + (Math.random() < 0.5 ? -24 : 24), y: p.y - 20, vy: -260, resting: false, noPick: 1.2 })
    }
    if (!roomFor(p.owned.item)) return false
    const wasHeld = held()
    if (equip) { stopBeam(); peck = null; peckPrep = 0 }
    const limit = CONSUMABLE_LIMITS[p.owned.item]
    if (limit && p.owned.ammo > limit) {
      dropItem({ ...p, id: nextId++, owned: { ...p.owned, ammo: p.owned.ammo - limit } })
      p.owned.ammo = limit
    }
    const added = takeIn(p.owned)
    if (equip) { cur = added; reloadT = 0; chargeT = 0; burstLeft = 0; pumpT = 0 }
    else cur = wasHeld ? inv.indexOf(wasHeld) : inv.length
    sound('equip', p.owned.item)
    addText(p.x, p.y - 30, `+ ${tr(items[p.owned.item].name)}`, '#7bdff2')
    return true
  }

  // grab with no free slot: the item takes the place of the held one, which falls to the floor
  function swapIn(p: Pickup) {
    // (Piks never go to the hand: with a full bag they stay on the floor)
    if (isMoney(p.owned.item)) { dropItem(p); return }
    const old = held()
    stopBeam()
    if (old) { dropItem({ id: nextId++, owned: old, x: p.x + (Math.random() < 0.5 ? -24 : 24), y: p.y - 20, vy: -260, resting: false, noPick: 1.2 }); inv.splice(cur, 1) }
    cur = takeIn(p.owned); reloadT = 0; chargeT = 0; burstLeft = 0
    sound('equip', p.owned.item)
    addText(p.x, p.y - 30, `↔ ${tr(items[p.owned.item].name)}`, '#4cc9f0')
  }
  // a Baú opens: the lid goes up (the world's step eases it), its sound and sparks in its rarity's colour
  function openChestFx(c: Chest) {
    c.open = true; c.t = 0
    const legend = c.params.rarity === 'legendary'
    sound(legend ? 'chestLegend' : 'chest', null)
    burst(c.x, c.y - 50, legend ? 34 : 18, legend ? '#7cc4ff' : '#ffd76a', legend ? 320 : 220, 3)
    const accent = CHEST_GLOW[c.params.rarity].color
    if (c.params.fireworks.style !== 'off') queueFireworkBurst({ x: c.x, y: c.y - CHEST_BOX.h, config: c.params.fireworks, accent })
    emitFireworkEvent('chestOpen', accent)
  }
  // Pegar at a Baú: shut for her (no key, no Chave de ouro, not enough souls in her Gaiolas), it shivers and says
  // why; otherwise it opens (a key or a Chave de ouro is used up) and its items jump out, each line of the loot drawn by its chance
  function openChest(c: Chest) {
    const top = c.y - 70
    if (locked(c)) { c.shake = 0.35; sound('locked', null); return }
    const block = chestBlock(c.params, chestHas())
    if (block) {
      c.shake = 0.35
      sound('locked', null)
      addText(c.x, top - 16, block === 'key' ? tr('Precisa de uma chave') : block === 'chesskey' ? tr('Precisa de uma Chave de ouro') : tr('Almas nas gaiolas: {n}/{max}', { n: cageWorth(cages), max: c.params.souls }), '#ffb4a8')
      return
    }
    if (c.params.lock === 'key') useKey()
    else if (c.params.lock === 'chesskey') spend(id => id === 'chesskey')
    openChestFx(c)
    if (netOn && chestOpens.length < 16) chestOpens.push(c.id)
    const loot = rollLoot(c.params.loot)
    if (!loot.length && !c.params.piks) { addText(c.x, top - 16, tr('Vazio'), '#c9ced6'); return }
    // they jump out of the lid side by side and fall to the floor around it (in its house, when it stands in one)
    popItems(c.x, top, loot, c.room ?? null)
    popPiks(c.x, top, c.params.piks, c.room ?? null)
  }
  // items jump out of (x, top) side by side and fall to the floor around it (a Baú's loot, a won song's prize)
  // side: thrown up and to that side (1: right) instead, the second one to the other, so that they are seen flying
  function popItems(x: number, top: number, loot: ItemId[], room: string | null, side?: 1 | -1) {
    loot.forEach((item, i) => {
      if (side) { dropItem({ id: nextId++, owned: fresh(item), x, y: top + 10, vx: (i % 2 ? -side : side) * (rand(345, 385) + (i >> 1) * 70), vy: -rand(780, 840), resting: false, noPick: 0.9 }, room); return }
      const off = (i - (loot.length - 1) / 2) * 30
      dropItem({ id: nextId++, owned: fresh(item), x: x + off, y: top + 10, vy: -rand(420, 560), resting: false, noPick: 0.45 }, room)
    })
  }
  let hover: Pickup | null = null
  // online, a follower: a player here takes the owner's item (equip/replace as pickUp; swap: with no room it takes the
  // place of the held one): it leaves this screen and the owner is asked; its answer gives it to her
  function askItem(p: Pickup, equip: boolean, replace: boolean, swap: boolean) {
    if (p.mirror === undefined || itemWaits.size >= 32) return
    const i = pickups.indexOf(p)
    if (i >= 0) pickups.splice(i, 1)
    if (hover === p) hover = null
    itemWaits.set(p.mirror, { who: active, x: p.x, y: p.y, equip, replace, swap, t: 0 })
    itemAsks.push(p.mirror)
  }
  // items taken (or dropped by a swap) during the current hold of Pegar: each is taken once per hold
  const heldTaken = new Set<number>()
  // an item on the floor she already carries: grab equips hers
  let hoverOwned: Pickup | null = null

  function equip(i: number) {
    i = wrapSlot(i, shown().length)
    if (i === cur) return
    stopBeam(); peck = null; peckPrep = 0
    cur = i; reloadT = 0; burstLeft = 0; chargeT = 0; pumpT = 0; cooldown = Math.max(cooldown, 0.15)
    if (held()) sound('equip')
  }

  // a slot dragged on the bar onto another one (or the empty slot): the held item stays held, wherever it goes
  function moveSlot(from: number, to: number, after: boolean) {
    const h = held()
    moveToSlot(inv, from, Math.min(to, inv.length), after)
    cur = h ? inv.indexOf(h) : inv.length
  }

  // a consumable: one dose adds its effect to the ones running on her; the last dose ends the item
  function consume(h: Owned, d: ItemDef, at: { x: number; y: number }) {
    consumption = { item: h.item, left: 0.7, total: 0.7 }
    effects.push({ item: h.item, left: d.effectTime, total: d.effectTime, speed: d.effectSpeed, accel: d.effectAccel, curve: d.effectCurve, ramp: d.effectRamp, look: d.effectLook })
    cooldown = Math.max(0.7, 1 / Math.max(0.1, d.rate))
    sound(d.consumeKind === 'liquid' ? 'drink' : 'eat', h.item)
    const color = d.effectLook === 'buddha' ? '#ffd166' : d.effectLook === 'fizz' ? '#f3e1c7' : '#7bdff2'
    burst(at.x, at.y, 16, color, 170, 3)
    addText(at.x, at.y - 40, d.effectLook === 'buddha' ? tr('{name}: estado búdico', { name: tr(d.name) }) : tr(d.name), color)
    h.ammo--; if (h.ammo <= 0) removeHeld()
  }

  // another scale on the held instrument: the reload of its weapon family (a real gun racking a round) and the
  // scale's name over her
  function switchScale(h: Owned, i: number) {
    h.scale = i
    stopBeam()
    const weapon = INSTRUMENT_WEAPON[h.item] ?? null
    sounds.push({ kind: 'scale', item: weapon })
    if (lastBody) addText(lastBody.x, lastBody.y - 120 * lastBody.scale, tr(scaleOf(h, items[h.item]).label), '#ffd166')
  }

  // Recarregar pressed: an instrument in her wing turns its arpeggiator to the next option instead (the same as a
  // click on its glyph over the slot: arpTurns, saved by the Parquinho), unless it is the Respiração circular's breath
  // in with the note sounding; the rest reload
  // empty, it reloads on its own: set so ("Recarrega sozinho"), or an instrument (Recarregar turns its arpeggiator)
  const emptyReloads = (d: ItemDef) => d.autoReload || arpOnReload(d)
  function reloadKey() {
    const h = held(), d = h ? items[h.item] : null
    if (!h || !d || !arpOnReload(d)) { startReload(); return }
    if (!askBreath(d)) arpTurns.push(h.item)
  }
  function startReload() {
    const h = held(); if (!h) return
    const d = items[h.item]
    if (d.consumable || d.infiniteAmmo) return
    // Respiração circular: with the note sounding, the breath in does not stop it
    if (askBreath(d)) return
    // (with Fôlego the reload is a breath in)
    if (d.mag > 0 && h.ammo < d.mag && reloadT <= 0) { reloadT = d.reloadTime; sound(breathOn(d) ? 'breath' : 'reload') }
  }

  // one shot: `power` (0..1) scales speed in charge mode; pellets spread evenly across the cone
  // the notes of one shot: the aim picks the note inside the chord (or scale); the arpeggiator, the phrase,
  // the strum and the glissando walk from there
  // (Tremolo de rasgueado: an up strum plays the chord's notes the other way round)
  function shotNotes(d: ItemDef, n: number, up = false) {
    const t = tones(d), base = t.note()
    // Nota única: one note, however many fly (they all carry it)
    if (d.tonicOnly) return [base]
    // a pattern of the arpeggiator: one note at a time, out of the chord when there is more than one note
    const walks = arpWalks(d) && !d.gliss
    if (n > 1) {
      const chord = chordNotes(d, t, base, n, up)
      if (!walks) return chord
      // (the chord low to high, walked by the pattern: Subindo from the bass, Descendo from the top)
      const low = chord.slice().sort((a, b) => a - b)
      return [low[arpIndex(d.arp, arpStep++, low.length)]]
    }
    if (t.scale.stanceChords) return [base] // the stance's Uma nota: there is nothing to walk
    if (d.gliss) return [base] // the glissando's notes already played while the aim was dragged
    if (sustainOn(d)) return [base] // a sustained note: the one under the aim, held
    if (!walks) return [t.walk(base, 0, d.pitchSet)] // Nota única, Repetir: the aim's note
    let off = 0
    const k = arpStep++
    if (d.arp === 'up') off = k % 4
    else if (d.arp === 'down') off = -(k % 4)
    else if (d.arp === 'updown') { const c = k % 6; off = c <= 3 ? c : 6 - c }
    else if (d.arp === 'random') off = Math.floor(rand(-2, 4))
    // Frase: steps of the scale from the note the phrase started on, 0 … (Tiros por rajada − 1), round again
    else if (d.arp === 'phrase') { const len = Math.max(2, d.burst); if (k % len === 0) phraseBase = base; return [t.walk(phraseBase, k % len, d.pitchSet)] }
    return [t.walk(base, off, 'chord')]
  }
  // the notes of a chord of n (Notas simultâneas): the Bordão, the scale's own shape (the Gaita's holes, the Violão's
  // and the Harpejji's chords) or stacked on the aim's note (up: the other way round, the Tremolo de rasgueado)
  function chordNotes(d: ItemDef, t: ReturnType<typeof tones>, base: number, n: number, up: boolean) {
    const own = d.drone ? droneStrum(base, droneNote(music.zone.root, pitchOctave(d)), n) : t.cluster(n) ?? Array.from({ length: n }, (_, i) => t.walk(base, i, 'chord'))
    // the item's intervals (or her stance's): the aim's note first
    const voiced = t.voiced(n, intervalsOf(d), base, own)
    if (voiced) return up ? voiced.reverse() : voiced
    // Bordão: the aim's note and the open strings on the zone's fifth (down: the open strings first)
    if (d.drone) return droneStrum(base, droneNote(music.zone.root, pitchOctave(d)), n, up)
    // the Gaita: neighbouring holes on the same breath
    const near = t.cluster(n)
    if (near) return up ? near.reverse() : near
    const chord = Array.from({ length: n }, (_, i) => t.walk(base, Math.floor(n / 2) - i, 'chord'))
    return up ? chord.reverse() : chord
  }

  // ---------- fixed instruments (lib/pigchicken/fixed-instruments.ts) ----------
  // she sits at it: whatever she was doing with her item stops, and the instrument is what she holds
  function sit(seat: Seat) {
    if (seated || seat.by !== null || seat.net) return
    stopBeam(); peck = null; peckPrep = 0; swing = null; heavyItem = null; heavyT = 0
    reloadT = 0; burstLeft = 0; chargeT = 0; pumpT = 0; throwT = 0; throwItem = null
    const item = FIXED_INSTRUMENTS[seat.kind].item
    seated = { seat, owned: { item, ammo: items[item].mag, durability: items[item].durability }, register: 0, saidT: 0, up: false }
    seat.by = active
    harp = newHarp()
    kit = newKit()
    sound('equip', item)
  }
  // she gets up (Pegar, Pular, a blast, being dragged, a portal, the editor, the instrument gone): her own item again
  function standUp() {
    if (!seated) return
    if (seated.seat.by === active) seated.seat.by = null
    seated = null
    harp.hands.forEach(h => { h.on = -1 })
    harp.late = []
    harp.star = newStarPlay()
    stringAims = null
    kit.hat?.stop(0.05)
    kit = newKit()
  }

  // ---------- Bateria: the kit (lib/pigchicken/drum-kit.ts) ----------
  // one hit: its sound, the piece's pulse on the chart and (a roll's strokes aside) its batida flying off toward
  // where the piece sits around her
  function drumHit(h: Owned, d: ItemDef, hit: DrumHit, muzzle: { x: number; y: number }, bonus: number) {
    // between the pieces: only a little noise of the hardware, and its mark where it landed (no piece, no batida)
    if (hit.knock) {
      if (out.knock) out.knock(hit.knock, hit.vel); else out.drum('wood', 0, hit.vel)
      kit.knocks.push({ x: hit.x, y: hit.y, at: kit.t })
      if (kit.knocks.length > 8) kit.knocks.shift()
      return
    }
    const open = hit.piece === 'hat' && hit.open !== undefined, piece: DrumPiece = open ? 'hatOpen' : hit.piece
    const info = drumPiece(piece), vel = Math.max(0.05, Math.min(1, hit.vel * dynGain(d)))
    // (a Chimbal hit, open or closed, stops the open one still ringing)
    if (hit.piece === 'hat') { kit.hat?.stop(0.02); kit.hat = null }
    const sound = out.kit ? out.kit(piece, 0, vel, open ? hit.open : undefined, hit.roll) : (out.note('kit', info.gm, 0, d.noteLen, vel), null)
    if (open && sound) { kit.hat = sound; sound.setVolume?.(hatRing(hit.open!)) }
    kit.struck.set(hit.piece, { at: kit.t, vel })
    if (hit.roll) return
    const at = padOf(drumKit(), hit.piece), angle = at ? Math.atan2(at.y, at.x) : aimAngle
    const b: Bullet = {
      x: muzzle.x, y: muzzle.y, vx: Math.cos(angle) * d.speed, vy: Math.sin(angle) * d.speed, dist: 0, damage: d.damage * bonus * (0.4 + 0.6 * vel), pierce: d.pierce, hits: new Set(), size: d.size, drop: d.drop, range: d.range,
      item: h.item, t: 0, explode: d.explodeRadius, explodeDamage: d.explodeDamage * bonus, explodePush: d.explodePush, fuse: d.fuse, bounce: d.bounce,
      note: { midi: info.gm, color: info.color, sym: info.cymbal ? '✶' : '●', wave: d.wave, phase: rand(0, Math.PI * 2), voice: 'kit' }, ring: d.ringNotes, ghost: true,
    }
    b.by = active
    bullets.push(b)
    if (netOn) netShots.push(shotOf(b))
    burst(muzzle.x, muzzle.y, 2, info.color, 110, 3)
    pushBack(d, angle)
  }
  // one frame of the kit: what the page read (the sticks, the clicks, each piece's shortcuts) becomes hits; the
  // Chimbal's pedal damps the open one as it closes and stops it when it shuts
  function stepKit(h: Owned, d: ItemDef, muzzle: { x: number; y: number }, dt: number) {
    kit.t += dt
    const r = stepDrums(kit.st, drumKit(), kit.input ?? { sticks: [], taps: [], binds: {} }, dt)
    // (a tap and a drag's landing count once)
    if (kit.input) kit.input = { ...kit.input, taps: [], drags: kit.input.drags?.map(d => ({ id: d.id, x: d.x, y: d.y })) }
    if (r.hits.length) {
      let bonus = 1
      if (music.offBeat() < 0.07) {
        bonus = d.beatBonus
        if (bonusTextT <= 0 && bonus > 1) { texts.push({ x: muzzle.x, y: muzzle.y - 40, text: tr('no tempo!'), life: 0.7, color: '#ffd166', size: 12 }); bonusTextT = 0.6 }
      }
      r.hits.forEach(hit => drumHit(h, d, hit, muzzle, bonus))
    }
    if (kit.hat) {
      if (r.choke) { kit.hat.stop(0.03); kit.hat = null }
      else kit.hat.setVolume?.(hatRing(r.open))
    }
  }

  // ---------- the Filhote's piu ----------
  // a peep of the bird voice on a note of the chord (higher aiming up), and that note flying off a little way: it
  // gives a little harmony to what it reaches and fills the music bar of another Filhote
  function piu(at: { x: number; y: number }, angle: number) {
    const d = items.piu
    const midi = music.noteFor(angle, 'chord', d.octave, d.span)
    out.note(d.voice, midi, 0, d.noteLen, 0.55)
    const color = DEGREE_COLORS[music.degreeOf(midi) % DEGREE_COLORS.length]
    const b: Bullet = {
      x: at.x, y: at.y, vx: Math.cos(angle) * d.speed, vy: Math.sin(angle) * d.speed, dist: 0, damage: d.damage, pierce: d.pierce, hits: new Set(), size: d.size, drop: d.drop, range: d.range,
      item: 'piu', t: 0, explode: 0, explodeDamage: 0, explodePush: 0, fuse: 0, bounce: 0,
      note: { midi, color, sym: NOTE_SYMBOLS[0], wave: d.wave, phase: rand(0, Math.PI * 2), voice: d.voice }, ring: 0, ghost: true,
    }
    b.by = active
    bullets.push(b)
    if (netOn) netShots.push(shotOf(b))
    burst(at.x, at.y, 3, color, 90, 2)
  }

  // ---------- Cordas soltas: the strings (lib/pigchicken/strings-play.ts) ----------
  // plucks string `index` at `r` along the radius, `at` s from now: its note sounds from nothing (whatever that
  // string was sounding stops and its note in flight goes away) and flies off along the string
  function pluckString(h: Owned, d: ItemDef, index: number, r: number, at: number, muzzle: { x: number; y: number }, bonus: number) {
    const sc = STRINGS_SCALE, sh = sc.shape
    const str = sc.layout(music, { octave: pitchOctave(d) })[index]
    if (!str) return
    const zone = sc.touch(str.angle, r).zone
    const from = zone === 'flat' ? -1 : zone === 'sharp' ? 1 : 0, base = str.midi + (zone === 'harmonic' ? stringShift(zone) : 0)
    const old = harp.notes.get(index)
    if (old) {
      old.held?.stop(0.04)
      if (old.bullet) { const i = bullets.indexOf(old.bullet); if (i >= 0) bullets.splice(i, 1) }
    }
    const midi = (chromaticOff(d) ? music.snap(base + from) : base + from) + detuneNow(), voice: VoiceId = zone === 'harmonic' ? 'harpHarmonic' : d.voice
    const vel = 0.75 * aimVolume(d.volMin, d.volMax, stringAlong(r, sh.stringStart, sh.stringEnd)) * dynGain(d)
    let sound: Held | null = null
    if (out.pluck) sound = out.pluck(voice, midi, at, d.noteLen, vel, vibOf(d))
    else out.note(voice, midi, at, d.noteLen, vel, undefined, vibOf(d))
    const color = DEGREE_COLORS[music.degreeOf(midi) % DEGREE_COLORS.length]
    const way = assistAim(d, muzzle, d.speed, str.angle, r).angle
    const b: Bullet = {
      x: muzzle.x, y: muzzle.y, vx: Math.cos(way) * d.speed, vy: Math.sin(way) * d.speed, dist: 0, damage: d.damage * bonus, pierce: d.pierce, hits: new Set(), size: d.size, drop: d.drop, range: d.range,
      item: h.item, t: 0, explode: d.explodeRadius, explodeDamage: d.explodeDamage * bonus, explodePush: d.explodePush, fuse: d.fuse, bounce: d.bounce,
      note: { midi, color, sym: NOTE_SYMBOLS[index % NOTE_SYMBOLS.length], wave: d.wave, phase: rand(0, Math.PI * 2), voice }, ring: d.ringNotes, ghost: true,
    }
    b.by = active
    bullets.push(b)
    if (netOn) netShots.push(shotOf(b))
    burst(muzzle.x, muzzle.y, 3, color, 110, 3)
    pushBack(d, way)
    harp.notes.set(index, { held: sound, bullet: b, base, from, r0: r, bend: 0 })
    harp.plucked.set(index, harp.t + at)
  }
  // one frame of the strings, for each hand: the press plucks the string under it, the hand dragged with Atirar held
  // plucks every string it goes into, and moving along the string just plucked slides its note (the glissando).
  // The back hand goes first: pressed together, the front hand's string sounds "Atraso entre as mãos" later; the
  // two on the same string pluck it once
  function stepStrings(h: Owned, d: ItemDef, input: FrameInput, muzzle: { x: number; y: number }) {
    const sc = STRINGS_SCALE, sh = sc.shape, aims = handAims()
    // the plucks whose time has come
    if (harp.late.length) {
      const due = harp.late.filter(l => l.due <= harp.t + 1 / 60)
      if (due.length) {
        harp.late = harp.late.filter(l => !due.includes(l))
        due.forEach(l => pluckString(h, d, l.index, l.r, Math.max(0, l.due - harp.t), muzzle, l.bonus))
      }
    }
    const done = new Set<number>()
    let backPressed = false
    for (const k of [1, 0]) {
      const hand = harp.hands[k], aim = aims[k] ?? null
      if (!aim) { hand.on = -1; continue }
      const fire = aim.fire ?? input.fire, pressed = aim.pressed ?? input.firePressed
      const r = stringReachOf(aim.kind, aim.reach, aim.sharp), was = hand.on
      const plucks = stepStringHand(hand, sc.stringAt(aim.angle), fire, pressed, sc.count).filter(i => !done.has(i))
      if (plucks.length) {
        let bonus = 1
        if (music.offBeat() < 0.07) {
          bonus = d.beatBonus
          if (bonusTextT <= 0 && bonus > 1) { texts.push({ x: muzzle.x, y: muzzle.y - 40, text: tr('no tempo!'), life: 0.7, color: '#ffd166', size: 12 }); bonusTextT = 0.6 }
        }
        // only the press waits for the grid (a sweep keeps the hand's own time)
        const g = music.toGrid(), grid = pressed && d.quantize && quantizeAll && g * 1000 <= d.quantWindow ? g : 0
        const wait = pressed && k === 0 && backPressed ? d.handDelay * music.secondsPerBeat() : 0
        plucks.forEach((index, n) => {
          done.add(index)
          const at = grid + wait + n * SWEEP_GAP
          // (a pluck far ahead waits here, so the note it cuts and the one that flies keep its time)
          if (at > 0.05) harp.late.push({ index, r, due: harp.t + at, bonus })
          else pluckString(h, d, index, r, at, muzzle, bonus)
        })
        if (pressed && k === 1) backPressed = true
      } else if (fire && hand.on >= 0 && hand.on === was && !(k === 0 && harp.hands[1].on === hand.on) && !harp.late.some(l => l.index === hand.on)) {
        // the glissando ("Tremolo: reage a" the movement along the string gives its amount and limit; otherwise whole)
        const n = harp.notes.get(hand.on)
        if (n?.held) {
          const along = d.tremoloAxis === 'along'
          const slide = stringSlide(n.from, n.r0, r, sh.stringStart, sh.stringEnd) - n.from
          const bend = along ? Math.max(-d.tremoloRange, Math.min(d.tremoloRange, slide * d.tremolo)) : slide
          if (Math.abs(bend - n.bend) > 0.003) { n.bend = bend; n.held.setPitch(n.base + n.from + bend + detuneNow()) }
        }
      }
    }
  }

  // ---------- Estrela (lib/pigchicken/star-grid.ts, star-play.ts) ----------
  // the cell a hand points at: the pointer exactly where it is (-1 off the star); a stick (or the keys, a bit out
  // from her) walks the cells, landing on the nearest one when pushed past the star
  const starCellOf = (aim: StringAim) => STAR_SCALE.touch(aim.angle, aim.kind === 'none' ? 0.6 : aim.reach, aim.kind !== 'point')
  // plays cell `index` of the star `at` s from now: its note, and that note flying off toward where the cell is
  function playStar(h: Owned, d: ItemDef, index: number, vel: number, at: number, muzzle: { x: number; y: number }, bonus: number) {
    const sc = STAR_SCALE, cell = sc.grid.cells[index]
    if (!cell) return
    // (without the Notas cromáticas a key outside the zone's scale plays the nearest one in it)
    const key = sc.axisOf(pitchOctave(d)) + cell.semis, midi = (chromaticOff(d) ? music.snap(key) : key) + detuneNow()
    out.note(d.voice, midi, at, d.noteLen, Math.max(0.05, Math.min(1, vel)), undefined, vibOf(d))
    const color = DEGREE_COLORS[music.degreeOf(midi) % DEGREE_COLORS.length]
    const way = assistAim(d, muzzle, d.speed, Math.atan2(cell.y, cell.x), Math.hypot(cell.x, cell.y)).angle
    const b: Bullet = {
      x: muzzle.x, y: muzzle.y, vx: Math.cos(way) * d.speed, vy: Math.sin(way) * d.speed, dist: 0, damage: d.damage * bonus * (0.4 + 0.6 * vel), pierce: d.pierce, hits: new Set(), size: d.size, drop: d.drop, range: d.range,
      item: h.item, t: 0, explode: d.explodeRadius, explodeDamage: d.explodeDamage * bonus, explodePush: d.explodePush, fuse: d.fuse, bounce: d.bounce,
      note: { midi, color, sym: NOTE_SYMBOLS[index % NOTE_SYMBOLS.length], wave: d.wave, phase: rand(0, Math.PI * 2), voice: d.voice }, ring: d.ringNotes, ghost: true,
    }
    b.by = active
    bullets.push(b)
    if (netOn) netShots.push(shotOf(b))
    burst(muzzle.x, muzzle.y, 2, color, 100, 3)
    pushBack(d, way)
    harp.star.struck.set(index, harp.star.t + at)
  }
  // one frame of the Estrela: each hand plays the cell it presses and, held, every cell it is dragged into (a stick
  // walks the cells with its push and plays them only with Atirar, a trigger at any depth, as loud as it is deep);
  // the loudness is the dynamic of her stance in the instrument's table (sitting: the binds' as if she moved); Correr's run keeps what is played and
  // lets it out when Correr is let go (a burst, a cascade or triplets)
  function stepStar(h: Owned, d: ItemDef, input: FrameInput, muzzle: { x: number; y: number }, body: Body, dt: number) {
    const st = harp.star, sc = STAR_SCALE, g = sc.grid, moves = input.moves ?? NO_MOVES
    st.t += dt
    st.dyn = stance ? d.stances[stance].dyn : 'f'
    const beat = music.secondsPerBeat()
    // (a release left waiting while she held something else is let go, not played all at once)
    st.run.queue = st.run.queue.filter(q => q.due >= st.t - 0.25)
    if (input.cancelFire) { st.hands.forEach(hand => { hand.on = -1; hand.down = false }); st.fireWas = false }
    const depth = Math.max(0, Math.min(1, input.fireDepth ?? 0))
    const fire = !input.cancelFire && (input.fire || depth > 0.02), pressed = fire && !st.fireWas
    st.fireWas = fire
    let bonus = 1
    const played: { index: number; vel: number; at: number }[] = []
    handAims().slice(0, 2).forEach((aim, k) => {
      const hand = st.hands[k]
      if (!aim || input.cancelFire) { hand.on = -1; hand.down = false; return }
      const hf = aim.fire ?? fire, hp = aim.pressed ?? pressed
      // (a stick or the keys move cell to cell: the hand is at the middle of the cell they point at)
      let p: { x: number; y: number } | null = starPoint(aim.angle, aim.reach)
      if (aim.kind !== 'point') { const c = g.cells[starCellOf(aim)]; p = c ? { x: c.x, y: c.y } : null }
      const cells = stepStarHand(hand, p, hf, hp, (x, y) => starCellAt(g, x, y), (x0, y0, x1, y1) => starPath(g, x0, y0, x1, y1))
      if (!cells.length) return
      const dz = aim.depth ?? depth, loud = dz > 0.02 ? Math.max(0.12, dz) : 1
      cells.forEach((index, n) => played.push({ index, vel: DYNAMIC_VEL[st.dyn] * loud, at: n * SWEEP_GAP }))
    })
    if (played.length && music.offBeat() < 0.07) {
      bonus = d.beatBonus
      if (bonusTextT <= 0 && bonus > 1) { texts.push({ x: muzzle.x, y: muzzle.y - 40, text: tr('no tempo!'), life: 0.7, color: '#ffd166', size: 12 }); bonusTextT = 0.6 }
    }
    const axis = sc.axisOf(pitchOctave(d))
    played.forEach(n => {
      playStar(h, d, n.index, n.vel, n.at, muzzle, bonus)
      recordRun(st.run, { index: n.index, midi: axis + g.cells[n.index].semis, vel: n.vel })
    })
    // Correr's run: what it kept comes out when Correr is let go (with Chocar held, the triplets stop when it is)
    const brooding = seated ? moves.brood : moves.brood || body.state === 'brood' || body.state === 'shockingPrepare'
    stepStarRun(st.run, { ...moves, brooding }, st.t, beat).forEach(n => { if (g.cells[n.index]) playStar(h, d, n.index, n.vel, n.at, muzzle, 1) })
  }

  // speedPower: the speed's own factor (Carga em glissando: the aim's reach), otherwise `power`. Returns the direction
  // and speed of its first shot
  // sustained: a Nota sustentada no clique (its notes ring until let go and fly slowly with a trail; sent online then)
  // roll: a strum of the Tremolo de rasgueado after the press's (not pulled to the grid: the tremolo keeps its own
  // pace; it damps the last strum's notes)
  // tied: the sustained note comes in legato (Ligadura), with no attack
  // brush: the way a drag brushes a chord of the Violão horizontal that sounds all at once (1 low to high, -1 high to low)
  function shoot(muzzle: { x: number; y: number }, spreadDeg: number, power = 1, ctx?: StepCtx, speedPower?: number, sustained = false, roll = false, tied = false, brush: -1 | 0 | 1 = 0): { angle: number; speed: number; bullets: Bullet[]; voices: Sustain['voices'] } {
    const h = held()!, d = staged(items[h.item])
    if (!d.instrument) gunShots++
    const mx = muzzle.x, my = muzzle.y
    // (a walking pattern of the arpeggiator plays one note of the chord at a time: one flies)
    const pellets = Math.max(1, Math.round(d.pellets)), n = d.instrument && arpWalks(d) && !sustained ? 1 : pellets
    // instruments: the sound waits for the next sixteenth (within the window), and a shot on the beat converts more
    let notes: number[] = [], aimed: number[] = [], at = 0, bonus = 1
    // the violin's pizzicato: plucked notes at the arpeggio's speed (notes per second in the zone's tempo), each one a
    // slice of the bow's seconds and of its harmony per second
    const pz = pizzicato(d), pzRate = 1 / Math.max(0.02, arpGapBeats(d, runHeld) * music.secondsPerBeat())
    // Dedilhado: the chord's notes one after the other, this many seconds apart (0: strummed, all leaving at once)
    // (on the Violão horizontal a held chord too: its notes come in one by one)
    const ring = d.instrument && scaleOf(h, d).stanceChords
    if (ring) cutRing(active)
    const gap = d.instrument && d.pick > 0 && n > 1 && (!sustained || ring) && !pz && !d.hitscan ? pickGap(d.pick, music.secondsPerBeat(), runHeld) : 0
    const brushed = ring && !sustained && !d.pick ? brush : 0
    const delay = gap || (brushed ? RING_BRUSH : d.strum)
    // (several notes: each one flies when it sounds, `wait` after the one before; late: what starts a held one's sound)
    let wait = 0
    const late: ((held: boolean) => void)[] = []
    // the Hangdrum's aim between its notes: the hit is a percussive slap (its voice), ringing the nearest note
    const voice: VoiceId = pz ? 'pizz' : d.instrument && tones(d).slap() ? 'hangSlap' : d.voice
    // Slap e pop: the thumb on the low strings, a high one pulled; of a chord, its lowest note slapped and the others popped
    // (Abafado com a palma goes before it: every note muted)
    const muted = d.palmMute > 0 && voice === 'ebass', struck = !muted && d.slapPop > 0 && voice === 'ebass', popped = struck && tones(d).high()
    const voiceOf = (m: number): VoiceId => muted ? 'ebassMute' : !struck ? voice : popped || m > Math.min(...notes) ? 'ebassPop' : 'ebassSlap'
    // the Hangdrum scale's ball under the aim (none: another scale, or the gap between them), on any instrument: its
    // note may spin there (Giro na bola) and cut the one still ringing on it (Cada nota interrompe a anterior), as the
    // scale's numbers say (Escalas → Hangdrum)
    const onHang = d.instrument && !pz && !sustained ? tones(d).hang() : null, ball = onHang && !onHang.slap ? onHang.index : -1
    const fan = scaleFans.get(active), hp = scaleParams().hang
    const spin = ball >= 0 && fan && !d.hitscan ? spinSeconds(hp.hangSpin, d.noteLen) : 0
    const rung: Held[] = [], voices: Sustain['voices'] = [], made: Bullet[] = []
    if (ball >= 0 && hp.hangChoke) cutBall(active, ball)
    // the Flauta tripla's other pipes (the drone, the harmony pipe) sounding with the melody: all blown together
    let pipes: number[] = []
    // Tremolo de rasgueado: this strum's direction (a press is always down, then by turns)
    const strummed = d.instrument && d.strumRoll && !pz && !sustained
    const up = strummed && roll && !!strumUps.get(active)
    if (strummed) {
      strumUps.set(active, !up)
      if (roll) for (const h of strumRings.get(active) ?? []) h.stop(0.03)
    }
    if (d.instrument) {
      notes = shotNotes(d, pellets, up)
      aimed = notes
      // (a note popped alone sounds an octave up)
      if (popped && notes.length === 1 && !sustained) notes = [notes[0] + 12]
      if (brushed) notes.sort((a, b) => (a - b) * brushed)
      if (notes.length > 1 && !d.hitscan) wait = delay
      pipes = n === 1 && !pz && !sustained ? tones(d).voices(notes[0]) : []
      const g = music.toGrid()
      at = !sustained && !roll && d.quantize && quantizeAll && g * 1000 <= d.quantWindow ? g : 0
      if (music.offBeat() < 0.07) {
        bonus = d.beatBonus
        if (bonusTextT <= 0 && bonus > 1) { texts.push({ x: mx, y: my - 40, text: tr('no tempo!'), life: 0.7, color: '#ffd166', size: 12 }); bonusTextT = 0.6 }
      }
      const tune = tuneOf(h, d)
      // (the Galope's notes end before the next one)
      const noteLen = d.gallop > 0 ? Math.min(d.noteLen, gallopLength(music.beat + at / music.secondsPerBeat()) * music.secondsPerBeat()) : d.noteLen
      const fade = sustained ? fadeNow(d, tied) : undefined
      if (sustained) notes.forEach((m, i) => {
        const v: Sustain['voices'][number] = { base: m, bend: tremBend + detuneNow() + tune, held: null }, vol = 0.75 * noteVol(d)
        const hold = () => { v.held = heldNote(d, voiceOf(m), v.base + v.bend, vibOf(d), vol, tied, fade) }
        voices.push(v)
        if (i > 0 && wait > 0) late[i] = held => { if (held) hold(); else out.note(voiceOf(m), v.base + v.bend, 0, d.noteLen, vol, undefined, vibOf(d)) }
        else hold()
      })
      else {
        notes.forEach((m, i) => { const h = out.note(voiceOf(m), m + tremBend + detuneNow() + tune, at + i * delay, pz ? Math.min(d.noteLen, 0.15) : noteLen, 0.75 * noteVol(d), undefined, vibOf(d)); if (h) rung.push(h) })
        pipes.forEach(m => out.note(voice, m + tremBend + detuneNow(), at, d.noteLen, 0.6 * noteVol(d), undefined, vibOf(d)))
      }
    }
    if (strummed) strumRings.set(active, rung.slice())
    const frets = ring ? tones(d).frets(aimed) : null
    if (frets) {
      // (the cells still lit from the chord before go on fading)
      const lit = ringChords.get(active)?.flashes ?? []
      ringChords.set(active, {
        h, scale: h.scale ?? 0, flashes: [...lit, ...frets.flatMap((cell, i) => (cell < 0 ? [] : [{ cell, age: -(at + i * wait) }]))],
        next: sustained ? [] : rung.map((held, i) => ({ held, left: at + i * wait })).filter(n => n.left > 0),
      })
    }
    const lead: Bullet[] = [] // the melody's note in the air (the other pipes' fly beside it)
    const rang = ball >= 0 ? { held: rung, bullets: [] as Bullet[] } : null
    if (rang) ballsOf(active).set(ball, rang)
    const speed = d.speed * (speedPower ?? power)
    const aim = assistAim(d, muzzle, speed)
    let first = aim.angle
    const damage = pz ? d.damage / pzRate : d.explodeRadius > 0 ? d.damage : d.damage * (d.fireMode === 'charge' ? 0.3 + 0.7 * power : 1)
    // (the Vara's pedal: a bigger note, a bigger push)
    const pedal = !!d.instrument && tones(d).pedal()
    // (a picked chord with fewer notes than strings lets out no more than it has, its fan still centred on the aim)
    const fly = wait > 0 ? Math.min(n, notes.length) : n
    const even = d.instrument && d.noteFan > 0 && n > 1
    // (an instrument whose notes burst, the Teclado: the notes of a chord share one burst's harmony and its ring)
    const share = d.instrument ? n : 1, low = Math.min(...notes), high = Math.max(...notes)
    for (let i = 0; i < fly; i++) {
      // the note's turn in the chord
      const turn = fly - 1 - i
      // (on the Violão horizontal as far apart as the notes' frets, the higher ones clockwise, like the cells)
      const u = ring && fly > 1 && high > low ? (notes[Math.min(notes.length - 1, turn)] - low) / (high - low) - 0.5 : fly === 1 ? rand(-0.5, 0.5) : (i / (fly - 1) - 0.5) * (even ? (fly - 1) / (n - 1) : 1) + (even ? 0 : rand(-0.3, 0.3) / fly)
      const a = aim.angle + u * spreadDeg * (1 - aim.p) * DEG
      if (i === 0) first = a
      const b: Bullet = {
        x: mx, y: my, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, dist: 0, damage: damage * bonus, pierce: d.pierce, hits: new Set(), size: d.size * (pedal ? PEDAL_SIZE : 1), drop: d.drop, range: d.range,
        item: h.item, t: 0, explode: d.explodeRadius, explodeDamage: d.explodeDamage * bonus / share, explodePush: d.explodePush / share, fuse: d.fuse, bounce: d.bounce,
        room: shotRooms.get(active),
      }
      if (d.instrument) {
        const m = notes[Math.min(notes.length - 1, turn)]
        // (a soul singing out of tune near her: the note itself goes off, not only its sound)
        b.note = { midi: m + detuneNow(), color: tones(d).color(m), sym: noteSym(m + i), wave: d.wave, phase: rand(0, Math.PI * 2), voice: voiceOf(m) }
        b.range *= STRIKES[b.note.voice]?.range ?? 1
        b.ring = Math.ceil(d.ringNotes / share); b.ghost = true
        // Giro na bola: to the ball (or born on it), then round inside it
        if (spin > 0 && onHang && fan) {
          const f = onHang.lay.fields[ball], o = newOrbit(f, ball, { seconds: spin, bpm: music.zone.bpm, travel: !!hp.hangTravel, speed, aim: a })
          if (!o.arrived) { /* it leaves from the muzzle */ } else { const c = ballAt(fan, o); b.x = c.x + Math.cos(a) * c.r; b.y = c.y + Math.sin(a) * c.r }
          b.orbit = { ...o, owner: active, id: nextId++ }
          spinCap(active)
          rang?.bullets.push(b)
        }
      }
      b.by = active
      // instant shots travel their whole way now and leave a tracer
      if (d.hitscan && ctx) {
        // (a line per stretch: a note that bounces off a wall draws its way, not a line straight to where it ended)
        let guard = 0, sx = mx, sy = my, dirX = Math.sign(b.vx), dirY = Math.sign(b.vy)
        const line = (x2: number, y2: number) => {
          tracers.push({ x1: sx, y1: sy, x2, y2, life: 0.12 })
          if (netOn) netShots.push({ k: 't', i: b.item, x1: sx, y1: sy, x2, y2 })
          sx = x2; sy = y2
        }
        while (!stepBullet(b, 1 / 240, ctx) && guard++ < 2000) {
          if (Math.sign(b.vx) !== dirX || Math.sign(b.vy) !== dirY) { line(b.x, b.y); dirX = Math.sign(b.vx); dirY = Math.sign(b.vy) }
        }
        line(b.x, b.y)
      } else {
        if (sustained) b.hold = { on: true, trail: [mx, my], fade: 0, vx0: b.vx, vy0: b.vy }
        // (a picked note after the first leaves when it sounds: stepPicks)
        if (wait > 0 && turn > 0) { const list = picks.get(active) ?? []; list.push({ b, left: turn * wait, off: a - aimAngle, ...(sustained ? { chord: { bullets: made, speed: d.speed, play: late[turn] } } : {}) }); picks.set(active, list); continue }
        bullets.push(b); made.push(b)
        if (netOn && !sustained) netShots.push(shotOf(b))
        if (i === 0) lead.push(b)
      }
    }
    // the other pipes' notes fly beside the melody's, one on each side, with half its harmony each
    const mel = lead[0]
    if (mel?.note) pipes.forEach((m, k) => {
      const a = Math.atan2(mel.vy, mel.vx), off = (k % 2 ? -1 : 1) * Math.max(8, mel.size * 1.8) * (1 + Math.floor(k / 2))
      const b: Bullet = {
        ...mel, x: mel.x - Math.sin(a) * off, y: mel.y + Math.cos(a) * off, hits: new Set(), damage: mel.damage * 0.5,
        note: { ...mel.note!, midi: m + detuneNow(), color: tones(d).color(m), sym: noteSym(m + k + 1), phase: rand(0, Math.PI * 2) },
      }
      bullets.push(b)
      if (netOn) netShots.push(shotOf(b))
    })
    if (d.instrument) burst(mx, my, 2 + n + pipes.length, tones(d).color(notes[0]), 110, 3)
    else { burst(mx, my, 3 + n, '#fff3b0', 140, 2); sound('shot', h.item) }
    if (d.shellReload && h.ammo > 1) pumpT = Math.min(0.3, 0.6 / d.rate)
    if (d.infiniteAmmo) { /* the Granada: never runs out */ } else if (pz) h.ammo = Math.max(0, h.ammo - d.rate / pzRate); else if (sustained && breathOn(d)) { /* Fôlego: spent while it is held */ } else h.ammo--
    if (h.refill) h.refill = 0; bloom = Math.min(d.spreadMax, bloom + d.spreadShot); cooldown = 1 / (pz ? pzRate : d.rate); kick = d.recoilKick
    // (a charged shot pushes as much as it was charged; a note played breathing in, the Gaita's draw, pulls her
    // forward as much)
    pushBack(d, aimAngle, (d.instrument && !pz && tones(d).inhale() ? -power : power) * (pedal ? PEDAL_PUSH : 1))
    if (h.ammo <= 0 && emptyReloads(d)) startReload()
    return { angle: first, speed, bullets: made, voices }
  }

  // a bullet as it goes to the other browsers
  const shotOf = (b: Bullet): NetShot => ({
    k: 'b', i: b.item, x: b.x, y: b.y, vx: b.vx, vy: b.vy, sz: b.size, dr: b.drop, rg: b.range, fu: b.fuse, bo: b.bounce, ex: b.explode, ep: b.explodePush, pi: b.pierce,
    ...(b.note ? { n: { m: b.note.midi, c: b.note.color, s: b.note.sym, w: b.note.wave, v: b.note.voice } } : {}), ...(b.ring ? { rn: b.ring } : {}), ...(b.ghost ? { gh: true } : {}),
    ...(b.orbit ? orbitOut(b.orbit) : {}),
    // (a sustained note let go: it already sounded here while held, so over there it flies silent)
    ...(b.hold ? { sl: 1 as const } : {}),
  })
  // a spinning note as the others see it: its ball's middle from her body (they put it on her chicken there), the
  // orbit's radius and speed, its seconds (-1: ∞), its number, whether it is still on its way, its angle and ball
  function orbitOut(o: Spin): { ob?: number[] } {
    const c = orbitCenter(o)
    if (!c || !lastBody || o.net) return {}
    const r = (v: number) => Math.round(v * 100) / 100
    return { ob: [r(c.x - lastBody.x), r(c.y - lastBody.y), r(c.r), r(o.speed), Number.isFinite(o.left) ? r(o.left) : -1, o.id, o.arrived ? 0 : 1, r(o.phase), o.ball] }
  }
  // another browser's shots: they fly here too, only to be seen (and heard when they are in this scene)
  // roomAt: the room a shot of that browser begins in ('hidden': a house closed on this screen, nothing shows)
  // pid: the browser they come from (its spinning notes go round its chicken)
  function addRemoteShots(list: readonly NetShot[], roomAt?: (x: number, y: number) => ShotRoom | 'hidden' | null, pid?: number) {
    let heard = 0
    for (const s of list) {
      const d = items[s.i]
      if (!d) continue
      // a spinning note of that browser ended there
      if (s.k === 'ox') { for (const b of bullets) if (b.orbit?.net && b.orbit.net.pid === pid && b.orbit.id === s.c) b.orbit.left = 0; continue }
      const x = s.k === 't' ? s.x1 : s.k === 'z' ? s.p[0] ?? 0 : s.k === 'cb' ? 0 : s.x
      const where = s.k === 'cb' ? null : roomAt?.(x, s.k === 't' ? s.y1 : s.k === 'z' ? s.p[1] ?? 0 : s.y) ?? null
      if (where === 'hidden') continue
      const room = where ?? undefined
      const near = x > view.l - 200 && x < view.r + 200
      if (s.k === 'z') {
        // another browser's shock: its bolts (and the light of its special), only to be seen
        const special = !!s.s
        for (let n = 0; n + 4 < s.p.length; n += 5) bolts.push({ x1: s.p[n], y1: s.p[n + 1], x2: s.p[n + 2], y2: s.p[n + 3], t: -Math.max(0, s.p[n + 4]) * BOLT_HOP, life: special ? BOLT_LIFE_SPECIAL : BOLT_LIFE, seed: Math.random() * 1000, special, sky: s.p[n + 4] < 0 })
        if (special && near) skyFlash = Math.max(skyFlash, d.specialKind === 'thunder' ? 1 : 0.45)
        if (near && heard++ < 4) sounds.push({ kind: special ? d.specialKind : 'zap', item: null })
        continue
      }
      if (s.k === 'cd') {
        // another browser's card: it flies to its place and floats there, only to be seen
        cards.push({ id: nextId++, rank: s.r, x: s.x, y: s.y, tx: s.tx, ty: s.ty, phase: 'out', t: 0, seed: Math.random(), speed: s.sp, angle: Math.atan2(s.ty - s.y, s.tx - s.x), item: s.i, owned: fresh(s.i), owner: '', remote: true, net: s.c, home: { x: s.x, y: s.y }, ...(s.col ? { note: { midi: 60, color: s.col, sym: NOTE_SYMBOLS[s.r % NOTE_SYMBOLS.length], wave: 0, phase: 0, voice: d.voice } } : {}) })
        if (near && heard++ < 4) sounds.push({ kind: 'throw', item: null })
        continue
      }
      if (s.k === 'cb') { const c = cards.find(o => o.remote && o.net === s.c); if (c) { c.phase = 'back'; c.t = 0 } continue }
      if (s.k === 'cx') {
        // it burst over there: it is gone here, with its burst (which pushes the players here and sets off the
        // cards of this browser it reaches); the damage is the other browser's
        const at = cards.findIndex(o => o.remote && o.net === s.c)
        if (at >= 0) cards.splice(at, 1)
        blastPush(s.x, s.y, s.rd, d.explodePush, d.explodeDamage)
        booms.push({ x: s.x, y: s.y, r: s.rd, life: s.n ? 0.5 : 0.35, ...(s.n ? { color: s.n.c } : {}) })
        burst(s.x, s.y, 16, s.n ? s.n.c : '#ff6b5b', 300, 3)
        if (near && heard++ < 4) { if (s.n) out.note(s.n.v as VoiceId, s.n.m, 0, d.noteLen, 0.4); else sounds.push({ kind: 'explode', item: null }) }
        chainCards(s.x, s.y, s.rd)
        continue
      }
      if (s.k === 'gk') {
        const dx = s.tx - s.x, dy = s.ty - s.y
        hooks.push({
          x: s.x, y: s.y, hx: s.x, hy: s.y, angle: Math.atan2(dy, dx), speed: s.sp, left: Math.hypot(dx, dy), phase: 'out', owned: fresh(s.i), owner: '',
          hit: null, ax: s.tx, ay: s.ty, ox: 0, oy: 0, pull: s.pl ?? 0, damage: s.dm ?? 0, t: 0, best: Infinity, stall: 0, scale: 1, remote: true, latched: s.l === 1, home: { x: s.x, y: s.y }, room,
        })
        if (near && heard++ < 4) sounds.push({ kind: 'throw', item: null })
        continue
      }
      if (s.k === 'hm') {
        flights.push({ x: s.x, y: s.y, vx: Math.cos(s.a) * s.sp, vy: Math.sin(s.a) * s.sp, angle: s.a, spin: (Math.cos(s.a) >= 0 ? 1 : -1) * 24, owned: fresh(s.i), owner: '', back: false, left: s.rg, speed: s.sp, damage: 0, push: 0, hits: new Set(), remote: true, pid, home: { x: s.x, y: s.y }, dir: launchDir(s.a, items[s.i].returnCurveMin), launch: s.a, reach: s.rg, side: curveSide(s.a), bend: curveSide(s.a) * Math.max(0, items[s.i].returnCurveMin) * DEG })
        if (near && heard++ < 4) sounds.push({ kind: 'throw', item: null })
        continue
      }
      if (s.k === 't') {
        let x2 = s.x2, y2 = s.y2
        // Dano entre jogadores: an instant shot of that browser hurts the first player here along its line
        if (pvp && !d.instrument && !room) {
          const n = Math.max(1, Math.ceil(Math.hypot(s.x2 - s.x1, s.y2 - s.y1) / 8))
          // The incoming trace ends at the guard. The return travels as a bullet at the weapon's speed.
          const incoming: Bullet | null = guards.size && weaponClass(s.i) === 'bullet' && !d.explodeRadius && !d.fuse ? {
            item: s.i, x: s.x1, y: s.y1, vx: d.speed, vy: 0, size: d.size, drop: d.drop, range: d.range, pierce: d.pierce,
            t: 0, dist: 0, damage: 0, hits: new Set(), bounce: d.bounce, fuse: 0, explode: 0, explodeDamage: 0, remote: true, pid,
          } : null
          for (let k = 0; k <= n; k++) {
            const x = s.x1 + (s.x2 - s.x1) * k / n, y = s.y1 + (s.y2 - s.y1) * k / n
            if (incoming && guardBullet(incoming, x, y)) {
              x2 = x; y2 = y
              bullets.push(incoming)
              break
            }
            const a = playerAt(x, y, d.size, undefined, pid)
            if (a) { hurtPlayer(a, d.damage, Math.sign(s.x2 - s.x1) * 120, x, y, headOfPlayer(a, x, y, s.x2 - s.x1, s.y2 - s.y1)); break }
          }
        }
        tracers.push({ x1: s.x1, y1: s.y1, x2, y2, life: 0.12 }); burst(x2, y2, 4, '#fff3b0', 120, 2)
      }
      else if (s.k === 'th') {
        thrown.push({ x: s.x, y: s.y, vx: s.vx, vy: s.vy, spin: s.sp, angle: s.a, owned: fresh(s.i), damage: 0, hit: false, remote: true, pid, room })
      } else {
        const note = s.n ? { midi: s.n.m, color: s.n.c, sym: s.n.s, wave: s.n.w, phase: rand(0, Math.PI * 2), voice: s.n.v as VoiceId } : undefined
        bullets.push({
          x: s.x, y: s.y, vx: s.vx, vy: s.vy, dist: 0, damage: 0, pierce: s.pi, hits: new Set(), size: s.sz, drop: s.dr, range: s.rg, item: s.i, t: 0,
          explode: s.ex, explodeDamage: 0, explodePush: s.ep, fuse: s.fu, bounce: s.bo, note, ring: s.rn, ghost: s.gh, remote: true, pid, room,
          ...(s.ob && pid !== undefined ? { orbit: remoteOrbit(s.ob, pid, s) } : {}),
        })
        // its note, softer than one's own (a sustained note let go flies silent: its sound ended when it was let go)
        if (note && near && heard < 4 && !s.sl) out.note(note.voice, note.midi, 0, d.noteLen, 0.4)
      }
      if (near && heard++ < 4 && !d.instrument && s.i !== 'piu') sounds.push({ kind: s.k === 'th' ? 'throw' : 'shot', item: s.k === 'th' ? null : s.i })
    }
  }

  // another browser's spinning note: round the ball on its chicken nearest to where the note left from
  function remoteOrbit(ob: readonly number[], pid: number, s: { x: number; y: number; vx: number; vy: number }): Spin {
    const [dx, dy, r, w, life, id, travel, phase, ball] = ob
    let bx = s.x, by = s.y, bestD = Infinity
    for (const c of netBodies) if (c.pid === pid) { const d = Math.hypot(c.x - s.x, c.y - s.y); if (d < bestD) { bestD = d; bx = c.x; by = c.y } }
    const o: Orbit = { ball, fx: 0, fy: 0, fr: 0, phase, speed: w, left: life < 0 ? Infinity : life, arrived: !travel, travel: Math.max(60, Math.hypot(s.vx, s.vy)) }
    return { ...o, owner: '', id, net: { pid, dx, dy, r, bx, by } }
  }
  // a burst pushes away whoever is in its radius: the players (the one who made it too) and the enemies.
  // damage: the burst's at its centre; a player takes it fading to the edge like the push (it only counts for
  // falling off a grab)
  function blastPush(x: number, y: number, r: number, strength: number, damage: number, room: string | null = null) {
    blastActors.forEach(actor => {
      const push = explosionImpulse(x, y, r, strength, actor.box)
      if (push) actor.push(push.x, push.y, damage * Math.hypot(push.x, push.y) / strength)
    })
    // the blast stays in its room, or outside
    targets.forEach(t => {
      if ((t.room ?? null) !== room || t.kind === 'button' || t.deadT > 0 || (t.mirror && reportHit)) return
      const push = explosionImpulse(x, y, r, strength, { l: t.x - t.w / 2, r: t.x + t.w / 2, t: t.y - t.h, b: t.y })
      if (!push) return
      const m = t.blast ??= { x: 0, y: 0, vx: 0, vy: 0 }
      m.vx += push.x; m.vy += push.y
    })
  }
  function explode(x: number, y: number, r: number, damage: number, b?: Bullet) {
    // (another browser's shot carries no damage here: its item's stands for it)
    blastPush(x, y, r, b ? b.explodePush ?? items[b.item].explodePush : 0, b?.remote ? items[b.item].explodeDamage : damage, b?.room?.id ?? null)
    if (b?.note) { musicBurst(x, y, r, damage, b); return }
    booms.push({ x, y, r, life: 0.35 })
    sound('explode', null)
    burst(x, y, 26, '#ffb347', 380, 4); burst(x, y, 14, '#fff3b0', 220, 3)
    if (b?.remote) return
    if (!mineQuiet && !b?.room) mine?.blast(x, y, r, damage, b?.by ?? active)
    // the note shots in the blast pop, their notes thrown away from its centre
    if (!b?.room) for (const n of [...noteShots]) if (poppable(n) && Math.hypot(n.x - x, n.y - y) <= r + n.size) popNoteShot(n, Math.atan2(n.y - y, n.x - x), b?.by ?? active)
    targets.forEach(t => {
      if (t.deadT > 0 || t.room !== b?.room?.id) return
      const cx = Math.max(t.x - t.w / 2, Math.min(x, t.x + t.w / 2)), cy = Math.max(t.y - t.h, Math.min(y, t.y))
      const dist = Math.hypot(cx - x, cy - y)
      if (dist > r) return
      hitTarget(t, damage * (1 - dist / r), 0, cx, cy, 'blast', false, false, null, Math.atan2(t.y - t.h / 2 - y, t.x - x))
    })
  }

  // an instrument bursting: the chord rings out, everything around takes harmony and a push, and notes fly out in a circle
  // amount: its share of the item's burst (the notes of a chord split one)
  function musicBurst(x: number, y: number, r: number, amount: number, b: Bullet) {
    const force = bulletForce(b.item) * Math.min(1, amount / (items[b.item].explodeDamage || amount || 1))
    const note = b.note!
    booms.push({ x, y, r, life: 0.5, color: note.color })
    const chord = music.chord(true).map(m => m + 12 * Math.round((note.midi - 60) / 12))
    if (b.item === 'tambourine') out.drum('jingle', 0)
    chord.forEach((m, i) => out.note(note.voice, m, i * 0.03, 0.5, b.remote ? 0.35 : 0.6))
    if (!b.remote) targets.forEach(t => {
      if (t.deadT > 0 || t.room !== b.room?.id) return
      const cx = Math.max(t.x - t.w / 2, Math.min(x, t.x + t.w / 2)), cy = Math.max(t.y - t.h, Math.min(y, t.y))
      const dist = Math.hypot(cx - x, cy - y)
      if (dist > r) return
      harmonize(t, force, 0, cx, cy, note, items[b.item].stun, b.item)
    })
    const n = Math.round(b.ring ?? 0)
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 - Math.PI / 2, m = chord[i % chord.length] + (i >= chord.length ? 12 : 0)
      bullets.push({
        x, y: y - 6, vx: Math.cos(a) * 420, vy: Math.sin(a) * 420, dist: 0, damage: Math.max(5, amount * 0.35), pierce: 0, hits: new Set(), size: 9, drop: 0, range: r * 1.6,
        item: b.item, t: 0, explode: 0, explodeDamage: 0, fuse: 0, bounce: 0,
        note: { midi: m, color: DEGREE_COLORS[music.degreeOf(m) % DEGREE_COLORS.length], sym: NOTE_SYMBOLS[i % 4], wave: 3, phase: rand(0, 6), voice: note.voice }, ring: 0, ghost: true, remote: b.remote, by: b.by, room: b.room,
      })
    }
  }

  // ---------- the decks of cards (lib/pigchicken/cards.ts) ----------
  // Atirar with a deck: its next card still in it flies to the reticle (no further than the deck reaches) and stays
  // there. A music deck's card keeps the note of the scale she aims at, to play when it bursts
  // the card a deck throws next (null: as many as it may have away already are)
  function deckNext(h: Owned, d: ItemDef) {
    const away = cards.filter(c => c.owned === h).map(c => c.rank)
    return away.length >= awayMax(d) ? null : nextCard(h.next ?? 0, away)
  }
  function throwCard(h: Owned, d: ItemDef, from: { x: number; y: number }) {
    const rank = deckNext(h, d)
    if (rank === null) return false
    const angle = aimPoint ? Math.atan2(aimPoint.y - from.y, aimPoint.x - from.x) : aimAngle
    const to = cardSpot(from.x, from.y, angle, aimPoint ? Math.hypot(aimPoint.x - from.x, aimPoint.y - from.y) : d.returnRange * aimReach, d.returnRange)
    let note: NoteInfo | undefined
    if (d.instrument) {
      const t = tones(d), m = t.note()
      note = { midi: m + detuneNow(), color: t.color(m), sym: NOTE_SYMBOLS[rank % NOTE_SYMBOLS.length], wave: 0, phase: 0, voice: d.voice }
    }
    const c: Card = { id: nextId++, rank, x: from.x, y: from.y, tx: to.x, ty: to.y, phase: 'out', t: 0, seed: Math.random(), speed: d.returnSpeed, angle, item: h.item, owned: h, owner: active, note, net: Math.floor(Math.random() * 190000) }
    cards.push(c)
    h.next = (rank + 1) % DECK_SIZE
    leaves(h, d)
    sound('throw', null)
    if (netOn) netShots.push({ k: 'cd', i: h.item, c: c.net, r: rank, x: Math.round(from.x), y: Math.round(from.y), tx: Math.round(to.x), ty: Math.round(to.y), sp: d.returnSpeed, ...(note ? { col: note.color } : {}) })
    return true
  }
  // who makes a card burst by touching it: the enemies still standing and the training dummies (a broken one only
  // for a music card, which mends it), the other players (never the one who threw it, nor the chicks) and, online,
  // the other browsers' chickens
  function cardTouched(c: Card, touch: number) {
    for (const g of targets) {
      if (!alive(g) || apart(g, c.owner) || g.kind === 'button' || (g.shield ?? 0) >= 1 || (g.kind === 'undead' && (g.data as UndeadState).bird) || (g.dummy && g.hp <= 0 && !c.note)) continue
      if (cardTouches(c.x, c.y, touch, { l: g.x - g.w / 2, r: g.x + g.w / 2, t: g.y - g.h, b: g.y })) return true
    }
    for (const a of blastActors) if (a.id && a.id !== c.owner && cardTouches(c.x, c.y, touch, a.box)) return true
    for (const b of netBodies) if (cardTouches(c.x, c.y, touch, { l: b.x - 45, r: b.x + 45, t: b.y - 200, b: b.y })) return true
    return false
  }
  // a burst reaches the cards floating around it: each one bursts too, a moment later (a chain goes off in a row)
  const chainCards = (x: number, y: number, r: number) => {
    for (const o of burstReaches(cards, x, y, r, CARD_HALF)) if (!o.remote && o.fuse === undefined) o.fuse = CHAIN_DELAY
  }
  // a card bursts: it is gone from the world and back in its deck; whoever is in the burst's radius is pushed and
  // takes its damage, or its harmony in the note the card kept (a music deck). The 7 and the Ás burst wider
  function burstCard(c: Card) {
    const d = items[c.item], at = cards.indexOf(c)
    if (at >= 0) cards.splice(at, 1)
    arrives(c.owned)
    const r = Math.max(10, d.explodeRadius) * (burstsAlone(c.rank) ? Math.max(1, d.deckBig) : 1)
    blastPush(c.x, c.y, r, d.explodePush, d.explodeDamage, shotRooms.get(c.owner)?.id)
    const reach = (hit: (t: Target, cx: number, cy: number, dist: number) => void) => targets.forEach(t => {
      if (t.deadT > 0 || apart(t, c.owner)) return
      const cx = Math.max(t.x - t.w / 2, Math.min(c.x, t.x + t.w / 2)), cy = Math.max(t.y - t.h, Math.min(c.y, t.y))
      const dist = Math.hypot(cx - c.x, cy - c.y)
      if (dist <= r) hit(t, cx, cy, dist)
    })
    const note = c.note
    if (note) {
      booms.push({ x: c.x, y: c.y, r, life: 0.5, color: note.color })
      out.note(note.voice, note.midi, 0, d.noteLen, 0.7, undefined, vibOf(d))
      burst(c.x, c.y, 14, note.color, 260, 3)
      reach((t, cx, cy) => harmonize(t, forces.attack, 0, cx, cy, note, d.stun, c.item))
    } else {
      booms.push({ x: c.x, y: c.y, r, life: 0.35 })
      sound('explode', null)
      burst(c.x, c.y, 20, '#ff6b5b', 340, 4); burst(c.x, c.y, 10, '#fff3b0', 200, 3)
      reach((t, cx, cy, dist) => hitTarget(t, d.explodeDamage * (1 - dist / r), 0, cx, cy, 'blast'))
    }
    chainCards(c.x, c.y, r)
    if (netOn) netShots.push({ k: 'cx', i: c.item, c: c.net, x: Math.round(c.x), y: Math.round(c.y), rd: Math.round(r), ...(note ? { n: { m: note.midi, c: note.color, v: note.voice } } : {}) })
  }
  // a card is gone without bursting (its owner left the game): a little cloud where it was
  function dropCard(c: Card) {
    const at = cards.indexOf(c)
    if (at >= 0) cards.splice(at, 1)
    if (!c.remote) { arrives(c.owned); if (netOn) netShots.push({ k: 'cb', i: c.item, c: c.net }) }
    puffs.push({ x: c.x, y: c.y, t: 0, life: PUFF_LIFE, seed: Math.random(), color: '#ffffff' })
  }
  // the cards in the world, one step: out to where they were thrown (a wall or the floor stops them short), floating
  // there, and back to their owner once she is further than the deck's leash. Touching someone on any of the three
  // bursts them; the 7 and the Ás burst on their own as they arrive
  function stepCards(frameDt: number, { boxes, groundY }: StepCtx) {
    for (let i = cards.length - 1; i >= 0; i--) {
      const c = cards[i], d = items[c.item], dt = frameDt * timeAt(c.x, c.y)
      c.t += dt
      if (c.remote) {
        // another browser's card: it only shows. Out to its place and floating; sent back, to where it left from
        const to = c.phase === 'back' ? c.home ?? { x: c.tx, y: c.ty } : { x: c.tx, y: c.ty }
        const dx = to.x - c.x, dy = to.y - c.y, dist = Math.hypot(dx, dy), go = c.speed * dt
        if (c.phase === 'park') { if (c.t > REMOTE_CARD_LIFE) cards.splice(i, 1); continue }
        if (dist <= Math.max(1, go)) { if (c.phase === 'back') cards.splice(i, 1); else { c.x = to.x; c.y = to.y; c.phase = 'park'; c.t = 0 } continue }
        c.x += (dx / dist) * go; c.y += (dy / dist) * go
        continue
      }
      if (c.fuse !== undefined) { c.fuse -= dt; if (c.fuse <= 0) { burstCard(c); continue } }
      const her = bodyOf(c.owner)
      if (c.phase === 'out') {
        let arrived = false, burstNow = false
        // in short steps, so it never jumps over a thin wall or a small enemy
        for (let left = c.speed * dt; left > 0 && !arrived && !burstNow; left -= 12) {
          const rem = Math.hypot(c.tx - c.x, c.ty - c.y), s = Math.min(12, left, rem)
          if (rem < 0.5) { arrived = true; break }
          const nx = c.x + ((c.tx - c.x) / rem) * s, ny = c.y + ((c.ty - c.y) / rem) * s
          if (ny >= groundY || solidAt(boxes, nx, ny)) { arrived = true; break }
          c.x = nx; c.y = ny
          if (cardTouched(c, d.deckTouch)) burstNow = true
          else if (rem - s < 0.5) arrived = true
        }
        if (burstNow || (arrived && burstsAlone(c.rank))) { burstCard(c); continue }
        if (arrived) { c.phase = 'park'; c.t = 0; c.tx = c.x; c.ty = c.y }
        continue
      }
      // its owner is gone: it goes in a little cloud
      if (!her) { dropCard(c); continue }
      const hx = her.x, hy = her.y - 90 * her.scale, dx = hx - c.x, dy = hy - c.y, dist = Math.hypot(dx, dy) || 1
      if (c.phase === 'park') {
        if (dist > d.deckLeash) { c.phase = 'back'; c.t = 0; c.speed = d.returnSpeed * 0.5; if (netOn) netShots.push({ k: 'cb', i: c.item, c: c.net }) }
      } else {
        c.speed = Math.min(c.speed + 2400 * dt, d.returnSpeed * 1.6)
        if (dist <= Math.max(34, c.speed * dt)) { cards.splice(i, 1); arrives(c.owned); sound('catch', null); continue }
        c.x += (dx / dist) * c.speed * dt; c.y += (dy / dist) * c.speed * dt
      }
      if (cardTouched(c, d.deckTouch)) burstCard(c)
    }
  }

  type StepCtx = { boxes: Box[]; groundY: number }
  const boxAt = (boxes: Box[], x: number, y: number, note = false) => boxes.find(b => (note ? b.notes === true : b.shots !== false) && boxContains(b, x, y))
  const solidAt = (boxes: Box[], x: number, y: number) => boxes.find(b => b.solid !== false && boxContains(b, x, y))
  // Resolve before body damage, including a fast shot that crosses the whole sector in one frame.
  function guardBullet(b: Bullet, x: number, y: number) {
    for (const [id, sectors] of guards) {
      if (id === b.by || (b.by && allied(id, b.by)) || (b.pid !== undefined && alliedNet(id, b.pid))) continue
      for (const { blow, origin, angle, arc, reach, parry } of sectors) {
        if (blow.struck?.has(b) || !inSector(origin.x, origin.y, angle, arc, reach, x, y, b.size)) continue
        const was = active
        useLoadout(id)
        try {
          const h = held()
          if (!h || h !== blow.item || (!parry && swing !== blow) || shotRooms.has(id)) continue
          const remote = b.remote
          const damage = remote ? items[b.item].damage : b.damage
          if (!(damage > 0)) continue
          const speed = Math.hypot(b.vx, b.vy)
          b.x = x; b.y = y; b.vx = Math.cos(aimAngle) * speed; b.vy = Math.sin(aimAngle) * speed
          b.damage = damage; b.by = id; b.remote = false; delete b.pid
          b.dist = 0
          ;(blow.struck ??= new Set()).add(b)
          burst(x, y, 7, '#ffd166', 180, 2)
          // Configured durability counts hits. Otherwise only bullets wear the instrument down, by damage.
          if (parry) parried(id, x, y)
          else if (!blow.durability && !h.durability) h.durability = INSTRUMENT_GUARD_HP
          if (!parry) wearOut(blow, h, blow.durability ? 1 : damage, origin)
          // A local instant shot already sends a separate trace for each stretch of its path.
          if (netOn && (remote || !items[b.item].hitscan)) netShots.push(shotOf(b))
          return true
        } finally { useLoadout(was) }
      }
    }
    return false
  }

  // what takes the instruments' notes on their way (the machines of a Fábrica de mostarda, lib/pigchicken/factory.ts):
  // where it took the one going from (ax, ay) to (bx, by), ok: it was in time; null: it goes on
  let catcher: NoteCatcher | null = null
  // moves a projectile one step; true when it is gone
  function stepBullet(b: Bullet, dt: number, ctx: StepCtx, dry = false): boolean {
    // fired inside a house: its world is that room
    const { boxes, groundY } = b.room ?? ctx
    const px = b.x, py = b.y
    b.t += dt
    // a note of the glissando floating round her: it goes with her (nothing to hit yet); her gone, it is gone
    const fl = b.float
    if (fl) {
      const body = bodyOf(fl.owner)
      if (!body) return true
      stepFloat(fl.f, dt, fl.scale)
      b.x = body.x + fl.ax + fl.f.dx; b.y = body.y + fl.ay + fl.f.dy; b.vx = fl.f.vx + body.vx; b.vy = fl.f.vy
      return false
    }
    // a note spinning on a Hangdrum ball: it goes there and round it, with her (no range, pull, walls or floor);
    // its time over, or her gone, it is gone
    const spin = b.orbit
    if (spin) {
      const c = orbitCenter(spin), p = c && stepOrbit(spin, b, c, dt)
      if (!p) return true
      b.x = p.x; b.y = p.y; b.vx = p.vx; b.vy = p.vy
    } else {
      // (a grenade lying on the ground stays there)
      if (!b.room && !(b.fuse > 0 && !b.drop)) magnetize(b, dt, b.hits)
      if (b.drop) b.vy += b.drop * gravityAt(b.x, b.y) * dt
      if (air && !b.room && !(b.fuse > 0 && !b.drop)) {
        if (b.note) inAir(b, WIND_GRIP.note, air.push.notes, dt, dry)
        else inAir(b, b.explode > 0 ? WIND_GRIP.heavy : WIND_GRIP.bullet, air.push.shots, dt, dry)
      }
      b.x += b.vx * dt; b.y += b.vy * dt
      b.dist += Math.hypot(b.x - px, b.y - py)
      // a sustained note draws its trail while held; let go, the trail fades
      if (b.hold) { if (b.hold.on) pushTrail(b.hold.trail, b.x, b.y); else b.hold.fade = Math.max(0, b.hold.fade - dt) }
    }
    const gone = (x: number, y: number) => { if (b.explode > 0 && !dry) explode(x, y, b.explode, b.explodeDamage, b); return true }
    if (!spin && b.fuse > 0 && b.t >= b.fuse) return gone(b.x, b.y)
    if (!spin && b.dist > b.range) return b.explode > 0 && b.fuse === 0 ? gone(b.x, b.y) : true
    const steps = Math.max(1, Math.ceil(Math.hypot(b.x - px, b.y - py) / 8))
    // an instrument's note that reaches a Filhote (not the one who played it) fills its music bar
    if (b.note && !b.room) {
      for (let k = 1; k <= steps; k++) {
        const x = px + (b.x - px) * k / steps, y = py + (b.y - py) * k / steps, baby = babyAt(x, y, b.size, b.by)
        if (baby) { baby.fill(); burst(x, y, 6, b.note.color, 140, 2); return true }
      }
    }
    if (catcher && b.note && !b.room && !b.remote && !dry && !spin) {
      const at = catcher(px, py, b.x, b.y, b.by)
      if (at) { burst(at.x, at.y, at.ok ? 12 : 4, at.ok ? b.note.color : '#8f969c', at.ok ? 220 : 120, at.ok ? 3 : 2); return true }
    }
    if (b.note && !b.room && !b.remote && !dry && b.item !== 'piu' && noteLoad > 0 && noteShots.length && loadNote(b, px, py)) return true
    // A bullet can meet a guarding instrument or a note first, along the same swept path.
    const guardable = pvp && guards.size > 0 && !b.explode && !b.fuse && weaponClass(b.item) === 'bullet'
    const canPop = !b.remote && (b.damage > 0 || b.explode > 0)
    if (!b.note && !b.room && !dry && !spin && (guardable || canPop)) {
      for (let k = 0; k <= steps; k++) {
        const x = px + (b.x - px) * k / steps, y = py + (b.y - py) * k / steps
        if (guardable && guardBullet(b, x, y)) return false
        if (!canPop) continue
        const n = noteShots.find(o => poppable(o) && !b.hits.has(o.id) && Math.hypot(o.x - x, o.y - y) <= o.size + b.size)
        if (!n) continue
        // (an explosive: its blast pops what is around)
        if (b.explode > 0) { b.x = x; b.y = y; return gone(x, y) }
        // the shot goes with the note, one that pierces too: its smoke trails off the way it was going
        const way = Math.atan2(b.vy, b.vx)
        popNoteShot(n, way, b.by ?? active)
        for (let i = 0; i < SHOT_PUFFS; i++) puffs.push({ x: x + Math.cos(way) * (14 + i * 17), y: y + Math.sin(way) * (14 + i * 17), t: -i * 0.035, life: PUFF_LIFE * 0.8, seed: Math.random(), color: '#e9e6df', size: 0.42 - i * 0.07 })
        b.x = x; b.y = y
        return true
      }
    }
    // swept test against targets: points along the step's segment inside the target's box
    // (what stands in another room is not in its way)
    for (const t of targets) {
      if (t.room !== b.room?.id || t.deadT > 0 || b.hits.has(t.id)) continue
      const l = t.x - t.w / 2, r = t.x + t.w / 2, top = t.y - t.h, bot = t.y
      for (let k = 1; k <= steps; k++) {
        const x = px + (b.x - px) * k / steps, y = py + (b.y - py) * k / steps
        if (x >= l && x <= r && y >= top && y <= bot) {
          if (b.explode > 0 || dry) { b.x = x; b.y = y; return gone(x, y) }
          // another browser's shot: it stops where it hit (that browser tells the owner what it did)
          if (b.remote) {
            b.hits.add(t.id)
            if (b.hits.size > b.pierce) { b.x = x; b.y = y; burst(x, y, 4, b.note ? b.note.color : '#ffd166', 120, 2); return true }
            break
          }
          if (b.note) {
            harmonize(t, bulletForce(b.item), Math.sign(b.vx) * 40, x, y, b.note, items[b.item].stun, b.item, Math.atan2(b.vy, b.vx))
            hitStop(b.item, false)
            if (t.kind === 'alien' || t.kind === 'zombie') grooveGain(b.by, 'play')
          }
          else hitTarget(t, b.damage, Math.sign(b.vx) * 40, x, y, weaponClass(b.item), false, headOfTarget(t, x, y, b.vx, b.vy), b.item, Math.atan2(b.vy, b.vx))
          b.hits.add(t.id)
          if (b.hits.size > b.pierce) return true
          break
        }
      }
    }
    // Dano entre jogadores: a shot (not a note) hurts the other players here; one of this browser's also stops at
    // another browser's chicken, which decides what it does over there
    if (pvp && !b.note && !b.room && !b.float) {
      for (let k = 1; k <= steps; k++) {
        const x = px + (b.x - px) * k / steps, y = py + (b.y - py) * k / steps
        const a = playerAt(x, y, b.size, b.remote ? undefined : b.by, b.pid)
        if (a?.id) {
          if (pvpHits.get(b)?.has(a.id)) continue
          if (b.explode > 0 || dry) { b.x = x; b.y = y; return gone(x, y) }
          firstPvpHit(b, a.id)
          hurtPlayer(a, b.remote ? items[b.item].damage : b.damage, Math.sign(b.vx) * 120, x, y, headOfPlayer(a, x, y, b.vx, b.vy), b.remote ? null : b.item)
          if (pvpHits.get(b)!.size + b.hits.size > b.pierce) { b.x = x; b.y = y; return true }
          break
        }
        const far = b.remote ? undefined : netBodyHit(x, y, b.size)
        if (far) {
          if (b.explode > 0 || dry) { b.x = x; b.y = y; return gone(x, y) }
          // (her browser decides the damage; the crack and the micropausa are of who shot)
          const h = far.pid === undefined ? null : netHead(far.pid, far.slot ?? 0)
          const head = !!h && hitsHead(h, { l: far.x - 45, r: far.x + 45, t: h.y - h.r, b: far.y }, x, y, b.vx, b.vy)
          hitStop(b.item, head)
          if (head) sound('headshot', null)
          b.x = x; b.y = y; burst(x, y, 4, '#ff6b5b', 120, 2); return true
        }
      }
    }
    if (spin) return false
    // the instruments' notes: a "Rebate notas" surface bounces them back, playing (a few times at most); crossing
    // the map's fixed lanes tunes them to the lane
    if (b.note) {
      for (let k = 1; k <= steps && (b.bounces ?? 0) < SURFACE_BOUNCES; k++) {
        const lx = px + (b.x - px) * (k - 1) / steps, ly = py + (b.y - py) * (k - 1) / steps
        const x = px + (b.x - px) * k / steps, y = py + (b.y - py) * k / steps
        const wall = surfaceHit(boxes, lx, ly, x, y)
        const zw = wall ? null : zoneWalls?.(lx, ly, x, y, !dry) ?? null
        // the wall of a closed block of the Grade de blocos: the note counts there (one the zone's "Só notas do tom"
        // leaves out only glances off) and, with "Notas quicam nas paredes", bounces
        let mw = wall || zw || b.room ? null : mine?.note(lx, ly, x, y, dry || b.remote || !music.fits(b.note.midi) ? null : b.by ?? null) ?? null
        // a note that bursts on hitting (the Teclado's) bursts on the wall, like a rocket, instead of going on or bouncing
        if (mw && b.explode > 0 && b.fuse <= 0) { b.x = lx; b.y = ly; return gone(lx, ly) }
        if (mw && !mw.bounce) mw = null
        if (!wall && !zw && !mw) continue
        b.x = lx; b.y = ly
        if (mw?.normal) reflectVelocity(b, mw.normal)
        else if ((wall ?? zw ?? mw)!.flipX) b.vx = -b.vx
        else b.vy = -b.vy
        b.bounces = (b.bounces ?? 0) + 1
        if (mw) {
          if (!dry) { b.hits.clear(); burst(lx, ly, 5, mw.color, 140, 2) }
          return false
        }
        if (zw) {
          if (!dry) { b.hits.clear(); burst(lx, ly, zw.died ? 28 : 5, zw.color, zw.died ? 340 : 140, zw.died ? 4 : 2) }
          return false
        }
        if (wall && !dry) {
          const notes = surfaceSound(wall.box.rebate!, lx, ly, b.note.midi, b.note.voice, items[b.item].rebateChain, undefined)
          const main = notes.find(o => !o.drum)?.midi
          if (main !== undefined) b.note = { ...b.note, midi: main, color: DEGREE_COLORS[music.degreeOf(main) % DEGREE_COLORS.length] }
          b.hits.clear()
          burst(lx, ly, 5, b.note.color, 140, 2)
        }
        return false
      }
      if (!dry) {
        const tuned = laneRetune(b.x, b.y)
        if (tuned !== null && tuned !== b.note.midi) b.note = { ...b.note, midi: tuned, color: DEGREE_COLORS[music.degreeOf(tuned) % DEGREE_COLORS.length] }
      }
    }
    // walls and the floor: explode, bounce (with a fuse) or stop
    for (let k = 1; k <= steps; k++) {
      const x = px + (b.x - px) * k / steps, y = py + (b.y - py) * k / steps
      // the wall of a closed block of the Grade de blocos stops a shot and takes its damage (an explosive's comes
      // from its blast); one with a fuse bounces off it
      if (mine && !b.note && !b.room) {
        const lx = px + (b.x - px) * (k - 1) / steps, ly = py + (b.y - py) * (k - 1) / steps
        const mw = mine.shot(lx, ly, x, y, b.explode > 0 || b.fuse > 0 ? 0 : b.damage, dry || b.remote ? null : b.by ?? null)
        if (mw) {
          b.x = lx; b.y = ly
          if (b.fuse > 0) {
            if (mw.normal) reflectVelocity(b, mw.normal, b.bounce)
            else if (mw.flipX) b.vx = -b.vx * b.bounce
            else { b.vy = -b.vy * b.bounce; b.vx *= 0.7; if (Math.abs(b.vy) < 60) { b.vy = 0; b.drop = 0; b.vx *= 0.5 } }
            return false
          }
          if (b.explode > 0) return gone(lx, ly)
          if (!dry) burst(lx, ly, 4, '#c9ced6', 120, 2)
          return true
        }
      }
      const box = boxAt(boxes, x, y, !!b.ghost)
      const floor = y >= groundY
      if (!box && !floor) continue
      if (b.fuse > 0) {
        const top = floor || !box ? null : crossedTop(box, x, py, y)
        const fromAbove = floor || top !== null
        if (fromAbove && !dry && Math.abs(b.vy) > 120) sound('bounce', b.item)
        if (fromAbove) { b.y = floor ? groundY - 1 : top! - 1; b.vy = -Math.abs(b.vy) * b.bounce; b.vx *= 0.7; if (Math.abs(b.vy) < 60) { b.vy = 0; b.drop = 0; b.vx *= 0.5 } }
        else { b.x = px; b.vx = -b.vx * b.bounce }
        if (!floor && box && !fromAbove) b.y = py
        return false
      }
      b.x = x; b.y = Math.min(y, groundY)
      if (b.explode > 0) return gone(b.x, b.y)
      if (!dry) burst(b.x, b.y, 4, b.note ? b.note.color : floor ? '#8a6d4b' : '#9fd3a8', 120, 2)
      return true
    }
    return false
  }

  // where a shot would go now (for the reticles): its path and where it ends
  function predict(from: { x: number; y: number }, angle: number, power: number, ctx: StepCtx) {
    const d = def()
    const b: Bullet = {
      x: from.x, y: from.y, vx: Math.cos(angle) * d.speed * power, vy: Math.sin(angle) * d.speed * power, dist: 0, damage: 0, pierce: d.explodeRadius > 0 ? 0 : d.pierce, hits: new Set(), size: d.size, drop: d.drop, range: d.range,
      item: d.id, t: 0, explode: 0, explodeDamage: 0, fuse: d.fuse, bounce: d.bounce, ghost: d.instrument, room: shotRooms.get(active),
    }
    // a dry run: it stops at the first target and changes nothing
    const points: { x: number; y: number }[] = [{ x: b.x, y: b.y }]
    for (let n = 0; n < 400; n++) {
      const done = stepBullet(b, 1 / 60, ctx, true)
      points.push({ x: b.x, y: b.y })
      if (done) break
    }
    return { points, end: points[points.length - 1] }
  }

  // a throw let go now: its speed at this charge (0..1), plus half of her own run
  function throwVelocity(angle: number, charge: number, bodyVx: number, d = def()) {
    const v = d.throwMin + (Math.max(d.throwMin, d.throwSpeed) - d.throwMin) * charge
    return { vx: Math.cos(angle) * v + bodyVx * 0.5, vy: Math.sin(angle) * v }
  }

  // an item leaves her wing (or her inventory) through the air; whoever calls it takes it off the inventory
  function throwOwned(o: Owned, d: ItemDef, from: { x: number; y: number }, angle: number, charge: number, bodyVx: number) {
    const { vx, vy } = throwVelocity(angle, charge, bodyVx, d)
    sound('throw', null)
    const spin = (Math.cos(angle) >= 0 ? 1 : -1) * (8 + 10 * charge)
    thrown.push({ x: from.x, y: from.y, vx, vy, spin, angle, owned: o, damage: d.throwDamage * (0.4 + 0.6 * charge), hit: false, room: shotRooms.get(active), by: active })
    if (netOn) netShots.push({ k: 'th', i: o.item, x: from.x, y: from.y, vx, vy, sp: spin, a: angle })
  }

  // an item dragged out of the bar: a throw with no charge towards the point where it was let go. One that is away
  // (a Boomerang in the air) or being eaten stays. Another item than the held one leaves without touching her wing;
  // the held one gives way to the one before it, as in a throw
  function tossOut(toss: { item: Owned; x: number; y: number }, from: { x: number; y: number }, bodyVx: number) {
    const o = toss.item, i = inv.indexOf(o), h = held()
    if (i < 0 || o.out || o.flying || (o === h && consumption)) return
    throwOwned(o, o === h ? def() : skilled(items[o.item]), from, Math.atan2(toss.y - from.y, toss.x - from.x), 0, bodyVx)
    if (o === h) {
      stopBeam(); removeHeld(); cur = Math.max(0, i - 1)
      reloadT = 0; burstLeft = 0; chargeT = 0; pumpT = 0
      return
    }
    inv.splice(i, 1)
    cur = h ? inv.indexOf(h) : inv.length
  }

  // the arc a throw let go now would fly (a dry run of the thrown item's flight): until it lands or hits a target
  function predictThrow(from: { x: number; y: number }, ctx: StepCtx) {
    const charge = throwT > 0 ? Math.min(1, throwT / Math.max(0.05, def().throwCharge)) : 0
    let { vx, vy } = throwVelocity(throwAngle, charge, lastBody?.vx ?? 0)
    let x = from.x, y = from.y
    const points = [{ x, y }], dt = 1 / 60
    for (let n = 0; n < 180; n++) {
      const py = y
      vy += THROW_GRAVITY * gravityAt(x, y) * dt; x += vx * dt; y += vy * dt
      points.push({ x, y })
      if (targets.some(g => g.deadT <= 0 && g.room === shotRooms.get(active)?.id && Math.abs(x - g.x) < g.w / 2 + 10 && y > g.y - g.h && y < g.y)) break
      const top = vy > 0 ? landing(ctx.boxes, x, py, y) : null
      if (top) { points[points.length - 1] = { x, y: top.y }; break }
      if (vy > 0 && y >= ctx.groundY) { points[points.length - 1] = { x, y: ctx.groundY }; break }
      if (boxAt(ctx.boxes, x, y)) break
    }
    return points
  }

  // a blow pressed while the last one is still going interrupts it and the new one starts right away (with no
  // interval, every note of a song can be hit), unless the item says not to: then it waits for the move to end
  function canSwing(wing: boolean) {
    const d = wing ? bareDef() : def()
    // (a flick's blow is over once its move is, even with the wing held out)
    return d.meleeInterrupt || !swing || swing.t >= swing.time || (!!swing.path?.flick && swing.t >= pathEnd(swing.path))
  }
  // an item only for hitting with blows to count (the taco): a blow needs one loaded and not reloading
  // how far the reload is (0: not reloading; above 0 all through it). An item with Fôlego breathes in: it waits a
  // moment, then fills fast and slows down at the end (breathFill)
  function reloadShown(d: ItemDef): number {
    if (reloadT <= 0) return 0
    const p = 1 - reloadT / Math.max(0.01, d.reloadTime)
    return Math.max(0.01, breathOn(d) && !d.shellReload ? breathFill(p) : p)
  }
  const blowsLeft = (h: Owned | null, d: ItemDef) => !h || !d.meleeOnly || d.mag <= 0 || (reloadT <= 0 && h.ammo > 0)
  // an empty taco: the dry click, and it reloads on its own when set to
  function dryBlow(h: Owned, d: ItemDef) { sound('dry'); if (reloadT > 0) fireDeny = FIRE_DENY; if (h.ammo <= 0 && emptyReloads(d)) startReload() }
  // Atirar pressed while the weapon reloads: the dry click and the reticle's shake
  const reloadingDry = () => { sound('dry'); fireDeny = FIRE_DENY }
  // the new item offered at her body (the nearest one in Pegar's reach) that a Golpe would store now
  function takesAtBody(body: Body) {
    const box = pickupBox(body.x, body.y, body.scale, body.angle)
    let near: Pickup | null = null
    for (const p of pickups) if (inReach(box, p.x, p.y) && canTake(p) && (!near || Math.abs(p.x - body.x) < Math.abs(near.x - body.x))) near = p
    if (!near) return false
    if (isMoney(near.owned.item)) return true
    if (near.owned.cage) return cages.length < (isBabyNow() && babyRules.oneCage ? 1 : CAGES_MAX)
    return inv.some(o => o.item === near!.owned.item) || babySwaps(near.owned.item) || roomFor(near.owned.item)
  }
  // an enemy or a training dummy (not a button) in the hit area the next Golpe would have, aimed where she aims now
  function foeInBlow(origin: { x: number; y: number }, wing: boolean, scale: number) {
    const d = wing ? bareDef() : def()
    const order = d.combo.length ? d.combo : DEFAULT_COMBO
    const step = order[Math.max(0, nextCombo(lastStrong ? -1 : swingCombo, swingGap, d.comboWindow, order.length)) % order.length]
    const arc = blowKind(step.kind, aimAngle) === 'spin' ? Math.PI * 2 : step.arc * DEG
    const reach = d.meleeRange * step.reach + (wing ? 0 : d.length * scale * step.reach)
    const line = isThrust(blowKind(step.kind, aimAngle))
    return targets.some(t => {
      if (t.deadT > 0 || t.kind === 'button' || apart(t)) return false
      if (line) return thrustContact(origin.x, origin.y, aimAngle, reach, targetBox(t)) !== null
      const dx = t.x - origin.x, dy = t.y - t.h / 2 - origin.y, dist = Math.hypot(dx, dy) - t.w / 2
      if (dist > reach) return false
      const diff = Math.atan2(Math.sin(Math.atan2(dy, dx) - aimAngle), Math.cos(Math.atan2(dy, dx) - aimAngle))
      return Math.abs(diff) <= arc / 2 || dist <= 10
    })
  }
  // heavy: the strong blow, with the share of the charge it was let go with (0..1). path: the Golpe desenhado's move
  // the slide thrown out by the Golpe: the note under the aim going down a fourth as the slide goes out, fading
  function thrustWah(d: ItemDef) {
    const m = tones(d).note(), w = out.hold(d.voice, m + detuneNow(), vibOf(d), 0.6 * noteVol(d))
    if (!w) return
    w.setMute?.(slideNow().mute)
    w.setPitch(m - 5 + detuneNow(), 0.22)
    w.stop(0.3)
  }
  const heavyGrowth = (d: ItemDef, charge: number) => ({ far: 1 + (Math.max(1, d.heavyReachMax) - 1) * charge, size: 1 + (Math.max(1, d.heavySizeMax) - 1) * charge })
  // Atirar still held on a strong blow being drawn (its "Arraste do golpe"): a flick's piece is a blow with the charge
  // it has, which starts over; live, the blade comes out and grows as the charge goes on filling
  function heavyDrag(wing: boolean, d: ItemDef, scale: number, input: FrameInput) {
    const charge = Math.min(1, heavyT / staffCharge(d))
    if (swing?.live?.held && swing.heavy) {
      const { far, size } = heavyGrowth(d, charge)
      swing.charge = charge; swing.size = size; swing.trail.width = d.heavyTrailWidth * size
      swing.range = d.heavyRange * far; swing.reach = swing.range + (wing ? 0 : d.length * scale * size)
      return
    }
    if ((!input.heavyPath && !input.heavyLive) || meleeCool > 0 || !canSwing(wing)) return
    const own = wing ? null : held()
    if (own && !blowsLeft(own, d)) { if (input.heavyPath) dryBlow(own, d); return }
    if (input.heavyPath) { melee(wing, scale, charge, input.heavyPath); heavyT = 0 }
    else liveStart(wing, scale, input.heavyLive!, charge)
  }
  // let go: the strong blow with the charge it has, unless its drawing already gave its blows
  function heavyRelease(wing: boolean, d: ItemDef, scale: number, input: FrameInput) {
    if ((input.heavyDrawn && !input.heavyPath) || meleeCool > 0 || !canSwing(wing)) return
    const own = wing ? null : held()
    if (own && !blowsLeft(own, d)) dryBlow(own, d)
    else melee(wing, scale, Math.min(1, heavyT / staffCharge(d)), d.drawnFollow || input.heavyPath?.flick ? input.heavyPath : null)
  }
  function melee(wing: boolean, scale: number, heavy: number | null = null, path: SwingPath | null = null) {
    const d = wing ? bareDef() : def()
    const strong = heavy !== null
    const own = wing ? null : held()
    if (own && d.meleeOnly && d.mag > 0) {
      own.ammo = Math.max(0, own.ammo - 1); if (own.refill) own.refill = 0
      if (own.ammo <= 0 && emptyReloads(d)) startReload()
    }
    // (a live move's air is a sound that follows its speed: liveSweep)
    // a blade of light (glow) hums as it moves, deeper and longer in the strong blow
    if (!path?.live) { if (own && d.glow) sound(strong ? 'heavySwing' : 'swing'); else if (!d.conducts) sound('swing', d.fencing ? d.id : null); else if (path || strong) sound('swing', d.id) }
    // the Vara's Golpe throws the slide out: a “uá” going down
    if (own && d.instrument && scaleOf(own, d) instanceof SlideScale) thrustWah(d)
    // The trail keeps the scale colour. Only contact with a note makes music.
    let color = d.trailColor
    if (!wing && d.instrument) {
      const a = path ? pathAngle(path, 0) : aimAngle
      const tone = tones(d, a)
      color = tone.color(tone.note())
    }
    // the strong blow: its own numbers, and the charge stretches its reach and makes the staff and its air bigger
    const { far, size } = strong ? heavyGrowth(d, heavy) : { far: 1, size: 1 }
    const order = strong ? (d.heavyCombo.length ? d.heavyCombo : [comboBlow(d.heavyKind, d.heavyArc)]) : d.combo.length ? d.combo : DEFAULT_COMBO
    const window = strong ? d.heavyComboWindow : d.comboWindow
    swingCombo = path ? -1 : nextCombo(lastStrong === strong ? swingCombo : -1, swingGap, window, order.length)
    lastStrong = strong
    const step = path ? comboBlow('down', 0) : order[swingCombo]
    const kind = blowKind(step.kind, aimAngle)
    const arc = kind === 'spin' ? Math.PI * 2 : step.arc * DEG
    const face = Math.cos(aimAngle) >= 0 ? 1 : -1
    // the combo blow's reach multiplies the whole reach (wing and item); the wing stretches by the same share
    const mult = step.reach
    const range = (strong ? d.heavyRange : d.meleeRange) * far * mult
    // an item in the wing rides on its tip: the blow reaches its length further
    const reach = range + (wing ? 0 : d.length * scale * size * mult)
    // the item's interval and the blow's own block both hold the next blow, counted from this one's start
    meleeCool = Math.max(strong ? d.heavyCooldown : d.meleeCooldown, step.cooldown)
    // a drawn blow that cuts a drawn one short keeps its air dissolving; with the wing still out, it takes over
    // without going back to rest
    const before = (path?.live || path?.flick) && swing?.path && swing.t < swing.life ? swing : null
    if (before) {
      delete before.prev
      if (before.t < before.time) {
        path!.chain = true
        // (a flick's blow starts from where the wing is)
        if (path!.flick) path = joinPath(path!, pathPoint(before.path!, before.t))
      }
    }
    const time = path ? pathEnd(path) + DRAWN_RECOVER : Math.max(0.02, (strong ? d.heavyTime : d.meleeTime) * step.time), trailTime = Math.max(0.05, strong ? d.heavyTrailTime : d.trailTime)
    swing = {
      angle: aimAngle, arc, range, reach, t: 0, time, wing,
      dir: kind === 'up' ? -face : face, kind, combo: Math.max(0, swingCombo), hitAt: swingHitAt(time), hit: false, hits: 0,
      life: swingLife(time, trailTime), impacts: [], seed: Math.random(),
      trail: strong
        ? { width: d.heavyTrailWidth * size, color, time: trailTime, wisps: Math.round(d.heavyTrailWisps), opacity: d.heavyTrailOpacity }
        : { width: d.trailWidth, color, time: trailTime, wisps: Math.round(d.trailWisps), opacity: d.trailOpacity },
      ...(!wing && d.glow ? { glow: d.glow } : {}),
      item: wing ? null : held() ?? null, damage: strong ? d.heavyDamage : d.meleeDamage, push: strong ? d.heavyPush : d.meleePush, durability: d.durability > 0, name: d.name,
      ...(strong ? { heavy: true, charge: heavy, size } : {}),
    }
    if (path) {
      const lo = Math.min(...path.a), hi = Math.max(...path.a)
      swing.angle = (lo + hi) / 2
      swing.arc = Math.min(Math.PI * 2, hi - lo)
      swing.dir = path.a[path.a.length - 1] >= path.a[0] ? 1 : -1
      swing.hitAt = 0
      swing.life = Math.max(time, pathEnd(path) + trailTime)
      swing.path = path
      swing.struck = new Set()
      if (path.flick && d.drawnFat > 0) swing.fat = d.drawnFat / 100
      if (before) swing.prev = before
    }
    if (d.fencing && !wing) {
      // the point does more from far: on a thrust, or on a drag that went (almost) straight out
      if (path ? swing.arc < 0.6 : isThrust(kind)) swing.tip = d.tipBonus
      if (!path && isThrust(kind)) swing.struck = new Set()
      // the answer to a parry, once
      const f = fences.get(active)
      if (f && f.riposte > 0) { f.riposte = 0; swing.damage *= d.riposteBonus; swing.riposte = true }
      if (f) { f.parry = 0; f.blow = null }
    }
    // (a live move goes out in pieces as it is drawn: liveNet)
    if (netOn && !path?.live) netActs.push({ who: active, act: swingAct(swing, -1, stepOrigin) })
    swingGap = 0
    if (active === 'p1') announceComboBlow(() => ({ busy: Math.max(time, meleeCool), window: path ? 0 : window, ...(strong ? { heavy: true } : {}) }))
  }
  // Short sectors along each straight segment keep a folded path from hitting the outside of the fold.
  function sweepSketch(path: SwingPath, t0: number, t1: number, reach: number, sweep: (angle: number, arc: number, radius: number) => void) {
    const points = pathPoints(path, t0, t1)
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i]
      const count = Math.max(1, Math.ceil(Math.abs(b.a - a.a) / 0.08))
      const x = Math.cos(a.a) * a.r, y = Math.sin(a.a) * a.r
      const dx = Math.cos(b.a) * b.r - x, dy = Math.sin(b.a) * b.r - y
      let prev = a.a, radius = a.r
      for (let j = 1; j <= count; j++) {
        const u = x + dx * j / count, v = y + dy * j / count
        const r = Math.hypot(u, v), delta = Math.atan2(v * Math.cos(prev) - u * Math.sin(prev), u * Math.cos(prev) + v * Math.sin(prev))
        if (Math.abs(delta) > Math.PI / 2) {
          sweep(prev, 0, reach * radius)
          sweep(prev + delta, 0, reach * r)
        } else sweep(prev + delta / 2, Math.abs(delta), reach * Math.max(radius, r))
        prev += delta
        radius = r
      }
    }
  }
  // the Golpe desenhado from t0 to now: what the wing passed is hit (each thing once), the notes coming in its way are
  // rebated. When the move ends, the Grade de blocos takes the blow once, over all it covered
  function sweepPath(sw: Swing, path: SwingPath, origin: { x: number; y: number }, t0: number) {
    const end = pathEnd(path)
    if (sw.hit) return
    const t1 = Math.min(sw.t, end), { lo, hi } = pathSpan(path, t0, t1)
    // a live move hits with what it sweeps a little bigger than the blade, and only while it moves
    // (a flick's is as much bigger as the item says: that share of the reach further, and as thick on the sides)
    const fat = sw.fat ?? 0
    const grow = path.live ? LIVE_HIT_GROW : 1 + fat, pad = path.live ? SWEEP_PAD + LIVE_HIT_PAD : SWEEP_PAD + fat
    const sweep = (angle: number, arc: number, reach: number) => {
      const seg = { angle, arc: arc + pad, reach }
      strike(sw, origin, seg)
      rebateNotes(sw, origin, seg)
    }
    if (!sw.live || sw.live.moving) {
      if (path.r) sweepSketch(path, Math.max(t0, path.t[0]), t1, sw.reach * grow, sweep)
      else sweep((lo + hi) / 2, hi - lo, sw.reach * grow)
    }
    if (sw.live?.held) return
    if (sw.t >= end) { sw.hit = true; if (path.live && sw.live) strokeEnd(sw, path, origin); else strikeGrid(fat ? { ...sw, reach: sw.reach * grow, arc: Math.min(Math.PI * 2, sw.arc + fat) } : sw, origin) }
  }
  // ---------- the live Golpe desenhado (Aplica golpes seguindo o arraste do clique) ----------
  // held: the blade starts where the pointer is. While it is held, every frame the blade goes after the pointer and
  // its move grows; let go (target null), it goes back to rest like a drawn blow
  function liveStart(wing: boolean, scale: number, target: { a: number; r: number }, heavy: number | null = null) {
    melee(wing, scale, heavy, { t: [0], a: [target.a], r: [target.r], live: true })
    if (swing?.path?.live) swing.live = { held: true, rest: 0, dir: 0, from: 0, level: 0, sent: 0, moving: false }
  }
  function liveAdvance(sw: Swing, target: { a: number; r: number } | null, dt: number, origin: { x: number; y: number }) {
    const path = sw.path!, live = sw.live!, n = path.t.length - 1
    const cur = { a: path.a[n], r: path.r?.[n] ?? 1 }
    if (!target) {
      // let go: the move ends where the blade is, and the wing goes back to rest
      live.held = false; live.level = 0; live.moving = false
      const end = pathEnd(path)
      sw.time = end + DRAWN_RECOVER
      sw.life = Math.max(sw.time, end + LIVE_WEDGE + 0.05)
      liveNet(sw, origin, true)
      return
    }
    const next = followBlade(cur, target, dt)
    path.t.push(sw.t); path.a.push(next.a); path.r?.push(next.r)
    const turn = (next.a - cur.a) / Math.max(1e-6, dt), pull = (next.r - cur.r) / Math.max(1e-6, dt)
    live.moving = Math.abs(turn) >= LIVE_MOVING || Math.abs(pull) >= LIVE_MOVING
    live.level = liveLevel(Math.hypot(turn * sw.reach * next.r, pull * sw.reach))
    // a stroke ends when the blade turns back or rests: the Grade de blocos takes it, and the next one can hit the
    // same things again
    const dir = Math.abs(turn) >= LIVE_MOVING ? Math.sign(turn) : 0
    live.rest = live.moving ? 0 : live.rest + dt
    if ((dir && live.dir && dir !== live.dir) || (live.rest >= LIVE_REST && live.dir)) {
      strokeEnd(sw, path, origin)
      live.from = sw.t; sw.struck = new Set()
      live.dir = dir
    } else if (dir) live.dir = dir
    if (!live.moving && live.rest >= LIVE_REST) live.from = sw.t
    sw.time = sw.t + DRAWN_RECOVER
    sw.life = sw.time + 1
    liveNet(sw, origin, false)
    // (online, what has not gone out yet stays)
    trimPath(path, Math.max(sw.t - 3, Math.min(netOn ? live.sent : Infinity, sw.t - LIVE_KEEP)))
  }
  // the end of a stroke: the Grade de blocos takes the blow once, over all the stroke covered
  function strokeEnd(sw: Swing, path: SwingPath, origin: { x: number; y: number }) {
    const { lo, hi } = pathSpan(path, Math.max(sw.live?.from ?? 0, path.t[0]), pathEnd(path))
    if (hi - lo < 0.05) return
    strikeGrid({ ...sw, angle: (lo + hi) / 2, arc: Math.min(Math.PI * 2, hi - lo) }, origin)
  }
  // online, the live move goes out in pieces of LIVE_NET s, each one a drawn blow that takes over the last one
  function liveNet(sw: Swing, origin: { x: number; y: number }, last: boolean) {
    if (!netOn || !sw.path || !sw.live) return
    const live = sw.live, p = sw.path, end = pathEnd(p)
    if (!last && end - live.sent < LIVE_NET) return
    const idx = p.t.map((t, i) => (t >= live.sent - 1e-9 ? i : -1)).filter(i => i >= 0)
    const from = Math.max(0, (idx[0] ?? p.t.length - 1) - 1), start = p.t[from]
    if (end - start <= 1e-4) { live.sent = end; return }
    const piece: SwingPath = { t: p.t.slice(from).map(t => t - start), a: p.a.slice(from), ...(p.r ? { r: p.r.slice(from) } : {}), live: true, ...(live.sent > 0 ? { chain: true } : {}) }
    const time = pathEnd(piece) + DRAWN_RECOVER
    netActs.push({ who: active, act: swingAct({ ...sw, path: piece, time, t: 0 }, -1, origin) })
    live.sent = end
  }

  // the blow's hit area also collects the new items on the floor it touches, like Golpe near her body: each one is
  // stored in its group without changing the held item; with no room it stays on the floor (Golpe never swaps)
  function collectInSwing(sw: Swing, origin: { x: number; y: number }) {
    for (let i = pickups.length - 1; i >= 0; i--) {
      const p = pickups[i]
      if (!canTake(p) || !inSector(origin.x, origin.y, sw.angle, sw.arc, sw.reach, p.x, p.y - SWING_PICKUP_R, SWING_PICKUP_R)) continue
      if (p.mirror !== undefined) { askItem(p, false, true, false); continue }
      pickups.splice(i, 1)
      if (!pickUp(p, false)) pickups.splice(i, 0, p)
      else if (hover === p) hover = null
    }
  }

  // A Passaguá whose player carries no Gaiola keeps nothing. The chicks in its arc are shoved away; the birds (the
  // living ones and the undead ones flying) are scared off: each goes, in the quick flight of a soul being caught, to
  // a free spot on a wire the screen shows and sits there; with no wire in sight, to somewhere on the screen far
  // from whoever swung
  function scareSweep(sw: Swing, origin: { x: number; y: number }) {
    const box = { l: view.l + 40, r: view.r - 40, t: (soulAir?.top ?? floorY - 700) + 40, b: floorY - 120 }
    const spotFor = (pp: ReturnType<typeof birdPerchParams>) => (perchWorld?.spans.length ? perchSeekIn(perchWorld, box, pp, Math.random, origin) : null)
    let n = 0
    const fly = (x: number, y: number, soul: Soul, to: { x: number; y: number }, land: () => void) => {
      puffs.push({ x, y, t: 0, life: PUFF_LIFE, seed: Math.random(), color: '#cceef0' })
      scares.push({ soul, x, y, tx: to.x, ty: to.y, t: -n++ * ABDUCT_GAP, land })
    }
    for (let i = targets.length - 1; i >= 0; i--) {
      const t = targets[i]
      if (t.kind !== 'undead' || t.deadT > 0 || t.mirror) continue
      const u = t.data as UndeadState | undefined
      if (!u?.bird || (u.phase !== 'bird' && u.phase !== 'leave')) continue
      const x = t.x, y = t.y - t.h / 2
      if (!inSector(origin.x, origin.y, sw.angle, sw.arc, sw.reach, x, y, Math.max(t.w, t.h) * 0.35)) continue
      if (u.perch && perchWorld) perchEnd(perchWorld, u.perch)
      const pp = birdPerchParams(BIRDS[u.bird].perch), spot = spotFor(pp), to = spot ?? farSpot(box, origin)
      targets.splice(i, 1)
      fly(x, y, newSoul(0, originOf(soulSpecies(u.look), 'dead', t.soul), u.eye, u.bird), to, () => {
        t.x = to.x; t.y = to.y + t.h / 2; u.phase = 'bird'; u.homeX = to.x; u.homeY = to.y; u.t = 0
        u.perch = spot && perchWorld?.byId.has(spot.span) ? perchSit(perchWorld, spot, pp) : null
        targets.push(t)
      })
    }
    for (let i = critters.length - 1; i >= 0; i--) {
      const c = critters[i]
      if (c.kind !== 'bird' || !inSector(origin.x, origin.y, sw.angle, sw.arc, sw.reach, c.x, c.y, 16)) continue
      if (c.perch && perchWorld) perchEnd(perchWorld, c.perch)
      const pp = birdPerchParams(c.bird ? BIRDS[c.bird].perch : undefined), spot = spotFor(pp), to = spot ?? farSpot(box, origin)
      critters.splice(i, 1)
      fly(c.x, c.y, newSoul(0, c.soul ?? originOf('horde', 'alive'), c.color, c.bird ?? null), to, () => {
        // on a wire it sits; in the air it circles there for as long as its kind stays, then leaves as it would have
        c.x = to.x; c.y = to.y; c.vx = 0; c.vy = 0; c.homeX = to.x; c.homeY = to.y; c.groundY = 0; c.t = 0
        c.perch = spot && perchWorld?.byId.has(spot.span) ? perchSit(perchWorld, spot, pp) : null
        critters.push(c)
      })
    }
    // the chicks only get a shove away from her (the other browsers' are theirs to move)
    for (const c of catchables) {
      if (c.net || !c.push || !inSector(origin.x, origin.y, sw.angle, sw.arc, sw.reach, c.x, c.y, c.r)) continue
      c.push((Math.sign(c.x - origin.x) || 1) * rand(380, 520), -rand(260, 380))
      puffs.push({ x: c.x, y: c.y, t: 0, life: PUFF_LIFE, seed: Math.random(), color: '#cceef0' })
      n++
    }
    if (n) sound('puff', null)
  }

  // a thrust from t0 to now: the blade goes out along the aim and hits what its line meets, once each. The Grade de
  // blocos takes it when the arm is all the way out
  function stab(sw: Swing, origin: { x: number; y: number }, t0: number) {
    const end = thrustEnd(sw.time)
    if (sw.t < sw.hitAt || t0 > end) return
    const reach = thrustNow({ ...sw, t: Math.min(sw.t, end) })
    if (reach !== null) strike(sw, origin, { angle: sw.angle, arc: sw.arc, reach, line: true })
    if (!sw.hit && sw.t >= sw.hitAt + sw.time * SWING_PHASES.strike) { sw.hit = true; strikeGrid(sw, origin) }
  }

  // the blow lands at the end of the preparação: everything in its arc is hit once. seg: the stretch a Golpe desenhado
  // passed in this frame (its own sector; what the blow already hit is left alone, and the Grade de blocos waits for
  // the end of the move, strikeGrid); with `line`, a thrust: what its straight line meets, and only the first of
  // them unless it is a strong one
  function strike(blow: Swing, origin: { x: number; y: number }, seg?: { angle: number; arc: number; reach?: number; line?: boolean }) {
    const sw = seg ? { ...blow, ...seg } : blow
    if (!seg) blow.hit = true
    collectInSwing(sw, origin)
    // the passaguá catches birds and souls first: what it catches is gone before the blow could hurt or push it.
    // Without a Gaiola nothing can be kept: it only shoves the chicks and scares the birds off
    if ((sw.item as Owned | null)?.item === 'passagua' && !cages.length) scareSweep(sw, origin)
    else if ((sw.item as Owned | null)?.item === 'passagua') {
      const caught: { x: number; y: number; soul: Soul; wild: boolean }[] = []
      // each one needs a place in one of her cages (the souls on their way and the ones asked of other browsers
      // already have theirs); what does not fit stays where it is
      let room = cageRoomLeft(), denied = false
      const fits = () => { if (room > 0) { room--; return true } denied = true; return false }
      // Undead birds stay Targets while circling; the other undead phases are not capturable.
      for (let i = targets.length - 1; i >= 0; i--) {
        const t = targets[i]
        if (t.kind !== 'undead' || t.deadT > 0) continue
        const u = t.data as UndeadState | undefined
        if (!u?.bird || (u.phase !== 'bird' && u.phase !== 'leave')) continue
        const x = t.x, y = t.y - t.h / 2
        if (!inSector(origin.x, origin.y, sw.angle, sw.arc, sw.reach, x, y, Math.max(t.w, t.h) * 0.35) || !fits()) continue
        // the lobby owner's bird, on another browser: it is asked of the owner, and hides here until the answer
        if (t.mirror && reportHit && netAsks && t.net !== undefined) { targets.splice(i, 1); takenFoes.set(t.net, TAKE_WAIT); askFor({ k: 'f', id: t.net }, x, y); continue }
        if (u.perch && perchWorld) perchEnd(perchWorld, u.perch)
        targets.splice(i, 1); caught.push({ x, y, wild: true, soul: newSoul(nextId++, originOf(soulSpecies(u.look), 'dead', t.soul), u.eye, u.bird) })
      }
      // Converted living birds fly as critters rather than targets and use the same capture sweep.
      for (let i = critters.length - 1; i >= 0; i--) {
        const c = critters[i]
        if (c.kind !== 'bird' || !inSector(origin.x, origin.y, sw.angle, sw.arc, sw.reach, c.x, c.y, 16) || !fits()) continue
        if (c.perch && perchWorld) perchEnd(perchWorld, c.perch)
        critters.splice(i, 1); caught.push({ x: c.x, y: c.y, wild: true, soul: newSoul(nextId++, c.soul ?? originOf('horde', 'alive'), c.color, c.bird ?? null) })
      }
      // souls flying free, whoever let them out: they change cages (or go back to her own)
      for (let i = freed.length - 1; i >= 0; i--) {
        const f = freed[i]
        if (f.portal || !inSector(origin.x, origin.y, sw.angle, sw.arc, sw.reach, f.x, f.y, 16) || !fits()) continue
        letGo(f); freed.splice(i, 1); caught.push({ x: f.x, y: f.y, wild: false, soul: f.soul })
      }
      // online, a soul another browser flies: it is asked of that browser
      for (const m of soulMirrors) {
        if (m.asked !== null || !inSector(origin.x, origin.y, sw.angle, sw.arc, sw.reach, m.x, m.y, 16) || !fits()) continue
        m.asked = 0; askFor({ k: 's', id: m.net, pid: m.pid }, m.x, m.y)
      }
      // the chicks that follow her: caught like the birds, they are souls too (and still chicks: "almas pintinho")
      catchables = catchables.filter(c => {
        if (!inSector(origin.x, origin.y, sw.angle, sw.arc, sw.reach, c.x, c.y, c.r) || !fits()) return true
        c.catch()
        // online, another browser's chick: it is asked of that browser
        if (c.net) askFor({ k: 'c', id: c.net.id, pid: c.net.pid }, c.x, c.y)
        else caught.push({ x: c.x, y: c.y, wild: true, soul: c.soul ? c.soul(nextId++) : { ...newSoul(nextId++, originOf('chick', 'alive'), CHICK_SOUL_COLOR, null), ...(c.style !== undefined ? { chick: c.style } : {}) } })
        return false
      })
      if (caught.length) {
        // each one leaves a little cloud and flies to the cage of this player's that takes it, where it counts (one
        // after the other). A full cage in front gives its place to one with room
        caught.forEach(({ x, y, soul, wild }, i) => {
          puffs.push({ x, y, t: 0, life: PUFF_LIFE, seed: Math.random(), color: '#cceef0' })
          abductions.push({ soul, owner: active, x, y, t: -i * ABDUCT_GAP, cage: cageForCatch() })
          if (wild) soulNews.push({ soul, owner: active, x, y })
        })
        sound('puff', null)
      }
      // nothing has room for what was left in the net: the cages shake their no
      if (denied) denyCatch()
      // whatever it did not catch (aliens, zombies, dummies, undead on the ground) takes its damage and push below
    }
    const struck: Target[] = []
    let hits = 0
    // the point's bonus: how much more a touch at `at` px does (and it says so)
    const tipOf = (at: number, x: number, y: number) => {
      if (!sw.tip || sw.tip <= 1 || !isTipTouch(at, blow.reach)) return 1
      addText(x, y - 34, tr('Toque!'), '#bfe6ff')
      return sw.tip
    }
    const lineTo = (box: { l: number; r: number; t: number; b: number }) => thrustContact(origin.x, origin.y, sw.angle, sw.reach, box)
    // a quick thrust stops on the first it meets
    let first: unknown = null
    if (seg?.line && !blow.heavy) {
      if (blow.hits > 0) return
      let near = Infinity
      const see = (who: unknown, at: number | null) => { if (at !== null && at < near) { near = at; first = who } }
      for (const t of targets) if (t.deadT <= 0 && !apart(t)) see(t, lineTo(targetBox(t)))
      if (pvp) for (const a of blastActors) if (a.id && a.id !== active && !allied(active, a.id)) see(a, lineTo(a.box))
      if (!first) return
    }
    targets.forEach(t => {
      if (t.deadT > 0 || apart(t) || sw.damage <= 0 || blow.struck?.has(t) || (first && first !== t)) return
      if (seg?.line) {
        const at = lineTo(targetBox(t))
        if (at === null) return
        const x = origin.x + Math.cos(sw.angle) * at, y = origin.y + Math.sin(sw.angle) * at
        hitTarget(t, sw.damage * (t.kind === 'button' ? 1 : tipOf(at, x, y)), Math.sign(Math.cos(sw.angle) || 1) * sw.push, x, y, 'impact', true, headOfTarget(t, x, y, Math.cos(sw.angle), Math.sin(sw.angle)), (sw.item as Owned | null)?.item, sw.angle)
        blow.impacts.push({ x: x - origin.x, y: y - origin.y, t: blow.t })
        blow.struck?.add(t)
        hits++
        if (t.kind !== 'button') struck.push(t)
        return
      }
      const cx = t.x, cy = t.y - t.h / 2
      const dx = cx - origin.x, dy = cy - origin.y, dist = Math.hypot(dx, dy) - t.w / 2
      if (dist > sw.reach) return
      let diff = Math.atan2(dy, dx) - sw.angle
      diff = Math.atan2(Math.sin(diff), Math.cos(diff))
      if (Math.abs(diff) > sw.arc / 2 && dist > 10) return
      const hx = cx - Math.sign(dx) * t.w / 2
      hitTarget(t, sw.damage * (t.kind === 'button' ? 1 : tipOf(dist, hx, cy)), Math.sign(dx || 1) * sw.push, hx, cy, 'impact', true, false, (sw.item as Owned | null)?.item, sw.angle)
      blow.impacts.push({ x: hx - origin.x, y: cy - origin.y, ...(seg ? { t: blow.t } : {}) })
      blow.struck?.add(t)
      hits++
      if (t.kind !== 'button') struck.push(t)
    })
    // Dano entre jogadores: the other players here in the blow's sector
    if (pvp && sw.damage > 0) for (const a of blastActors) {
      if (!a.id || a.id === active || allied(active, a.id) || pvpHits.get(blow)?.has(a.id) || (first && first !== a)) continue
      const cx = (a.box.l + a.box.r) / 2, cy = (a.box.t + a.box.b) / 2, half = (a.box.r - a.box.l) / 2
      const dx = cx - origin.x, dy = cy - origin.y, dist = Math.hypot(dx, dy) - half
      let diff = Math.atan2(dy, dx) - sw.angle
      diff = Math.atan2(Math.sin(diff), Math.cos(diff))
      const at = seg?.line ? lineTo(a.box) : dist
      if (at === null || (!seg?.line && (dist > sw.reach || (Math.abs(diff) > sw.arc / 2 && dist > 10)))) continue
      firstPvpHit(blow, a.id)
      if (parriesFrom(a.id, origin.x, origin.y, blow.path ? undefined : blow.kind)) { hits++; continue }
      const hx = cx - Math.sign(dx) * half
      hurtPlayer(a, sw.damage * tipOf(at, hx, cy), Math.sign(dx || 1) * sw.push, hx, cy, !!seg?.line && headOfPlayer(a, origin.x, origin.y, Math.cos(sw.angle), Math.sin(sw.angle)), (sw.item as Owned | null)?.item)
      blow.impacts.push({ x: hx - origin.x, y: cy - origin.y, ...(seg ? { t: blow.t } : {}) })
      hits++
    }
    blow.hits += hits
    if (hits && seg) blow.lastHit = blow.t
    if (hits && blow.riposte) { blow.riposte = false; addText(origin.x, origin.y - 70, tr('Resposta!'), '#ffd166') }
    // items wear out on hits; the wing never breaks
    const h = sw.item as Owned | null
    // a lightning weapon: whoever the blow hit is shocked, and the ones around after them
    if (h && struck.length) zap({ x: origin.x + Math.cos(sw.angle) * sw.reach * 0.85, y: origin.y + Math.sin(sw.angle) * sw.reach * 0.85 }, struck, items[h.item], !!sw.heavy, h)
    if (!seg) strikeGrid(sw, origin)
    if (blow.durability) wearOut(blow, h, hits, origin)
  }
  // the blow on the Grade de blocos: a lightning weapon's turns the block it reaches back to grey
  function strikeGrid(sw: Swing, origin: { x: number; y: number }) {
    const h = sw.item as Owned | null
    if (h && items[h.item].shockRange > 0) mine?.shock(origin.x, origin.y, origin.x + Math.cos(sw.angle) * sw.reach, origin.y + Math.sin(sw.angle) * sw.reach)
    // any other blow on the wall of a closed block moves its seesaw: an instrument's toward the music, the rest
    // (the wing too) toward the damage. Not from inside a house, whose room is all she reaches.
    else if (sw.damage > 0 && !shotRooms.has(active)) mine?.blow(origin.x, origin.y, sw.angle, sw.arc, sw.reach, sw.damage, !!h && !!items[h.item].instrument, active)
  }
  // items wear out on hits (counted when they land); the wing never breaks
  function wearOut(sw: Swing, h: Owned | null, hits: number, origin: { x: number; y: number }) {
    if (h && hits > 0 && inv.includes(h)) {
      h.durability -= hits
      if (h.durability <= 0) {
        const i = inv.indexOf(h)
        if (i === cur) removeHeld(); else { inv.splice(i, 1); if (i < cur) cur-- }
        burst(origin.x + Math.cos(sw.angle) * 30, origin.y + Math.sin(sw.angle) * 30, 18, '#c9c9c9', 200, 4)
        addText(origin.x, origin.y - 50, tr('{name} quebrou!', { name: tr(sw.name) }), '#ff8c69')
      }
    }
  }

  // a blow rebates the incoming notes in its sector during the golpe and the continuação: judged against when the
  // note should arrive, it plays (the song's rule picks the note) and flies off where she aims
  // seg: the stretch a Golpe desenhado passed in this frame (its sector, whenever it is)
  // touches: what else says whether a note is hit (the Batuta's own line, in place of the sector)
  function rebateNotes(blow: Swing, origin: { x: number; y: number }, seg?: { angle: number; arc: number }, touches?: (n: NoteShot) => boolean) {
    const sw = seg ? { ...blow, ...seg } : blow
    let rebated = 0
    if (!seg && (sw.t < sw.hitAt || sw.t > sw.hitAt + sw.time * (SWING_PHASES.strike + SWING_PHASES.follow))) return 0
    const h = sw.item as Owned | null
    if (h && items[h.item].instrument && h === held() && !shotRooms.has(active)) {
      let list = guards.get(active)
      if (!list) guards.set(active, list = [])
      list.push({ blow, origin, angle: sw.angle, arc: sw.arc, reach: sw.reach })
    }
    for (const n of noteShots) {
      if ((n.state !== 'incoming' && n.state !== 'fused') || blow.struck?.has(n) || !(touches ? touches(n) : inSector(origin.x, origin.y, sw.angle, sw.arc, sw.reach, n.x, n.y, n.size))) continue
      rebated++
      if (n.state === 'fused') {
        // The ball keeps its contents and its age. Re-hitting it cannot score the same notes twice.
        ;(blow.struck ??= new Set()).add(n)
        const d = sw.wing ? bareDef() : def()
        const dir = snapAngle(n.x, n.y, aimAngle, d.rebateSnap * DEG, d.rebateSnapForce, origin)
        const speed = REBATE_SPEED * Math.max(0.1, d.rebateSpeed) / (1 + n.size / 30)
        n.vx = Math.cos(dir) * speed; n.vy = Math.sin(dir) * speed; n.by = active
        const last = n.parts?.at(-1)
        const voice = d.instrument ? d.voice : last?.voice ?? last?.timbre ?? 'bells'
        playNotes([d.instrument ? { midi: tones(d).note(), at: 0, dur: 0.3, vel: 0.6 } : { midi: n.midi, at: 0, dur: 0.3, vel: 0.6, drum: last?.drum }], voice, d.rebateTok)
        burst(n.x, n.y, 6, n.color, 160, 3)
        continue
      }
      const off = music.time - n.arriveAt, grade = judgeNote(off)
      // what it plays: the sequenced note through the ambience (the stage's fan, the map's lanes and zone) and the
      // item's chain of transformations, in the order the note's rule says
      const d = sw.wing ? bareDef() : def()
      const env = noteEnv?.(n, Math.atan2(n.y - origin.y, n.x - origin.x)) ?? null
      // an instrument in hand plays its own voice in the note its aim is on (as if it fired it: no chain, no
      // lane, no fan). What the note becomes is the item's own choice (rebateAs);
      // anything else keeps the alien's note and timbre (else bells)
      const plays = !!d.instrument, voice: VoiceId = plays ? d.voice : n.timbre ?? 'bells'
      const seq: NoteOut = { midi: plays ? tones(d).note() : n.midi, at: 0, dur: grade === 'fora' ? 0.2 : 0.4, vel: grade === 'perfect' ? 0.85 : grade === 'good' ? 0.6 : 0.25, voice }
      // a percussion alien's note: the rebate is a beat
      const notes = plays ? [seq] : n.drum ? [{ midi: n.midi, at: 0, dur: 0.2, vel: Math.max(0.5, seq.vel), drum: n.drum }] : noteSound(n.x, n.y, seq, d.rebateChain, env?.rule ?? n.rule, env)
      playNotes(notes, voice, d.rebateTok)
      const main = notes.find(o => !o.drum)?.midi ?? seq.midi
      if (plays) delete n.drum
      if (d.rebateAs === 'attack') n.attack = true
      // off where she aims, pulled toward the nearest character by the item's snap
      const dir = snapAngle(n.x, n.y, aimAngle, d.rebateSnap * DEG, d.rebateSnapForce, origin)
      const speed = Math.max(REBATE_SPEED, Math.hypot(n.vx, n.vy) * 1.6) * Math.max(0.1, d.rebateSpeed)
      n.vx = Math.cos(dir) * speed; n.vy = Math.sin(dir) * speed
      n.state = 'rebated'; n.t = 0; n.grade = grade; n.midi = main; n.chain = d.rebateChain; n.voice = voice; n.bounces = 0; n.by = active
      n.color = DEGREE_COLORS[music.degreeOf(main) % DEGREE_COLORS.length]
      burst(n.x, n.y, grade === 'perfect' ? 12 : 6, n.color, grade === 'perfect' ? 260 : 160, 3)
      noteEvents.push({ kind: 'rebate', shot: n, grade, off, player: active, midi: main, notes })
      countNote('rebate', n.x, n.y, active)
    }
    return rebated
  }

  // ---------- the parry (Espada de esgrima, lib/pigchicken/fencing.ts) ----------
  // a press of Atirar puts the blade across for a moment: what comes from the front goes back (notes, bullets) or
  // stops there (a blow, a bite). It cuts the end of her own blow short, never its start
  function parryPress(h: Owned, d: ItemDef) {
    const f = fenceOf(active)
    if (d.parryTime <= 0 || f.cool > 0 || f.parry > 0) return
    if (swing && swing.t < (swing.path ? swing.time : thrustEnd(swing.time))) return
    swing = null
    startParry(f, d, {
      angle: aimAngle, arc: 0, range: 0, reach: 0, t: 0, time: d.parryTime, wing: false, dir: 1, kind: 'thrust', combo: 0, hitAt: 0, hit: true, hits: 0, life: 0, impacts: [], seed: 0,
      trail: { width: 0, color: d.trailColor, time: 0, wisps: 0, opacity: 0 }, item: h, damage: 0, push: 0, durability: false, name: d.name, struck: new Set(),
    })
    sound('parry', null)
  }
  function stepParry(origin: { x: number; y: number }, scale: number, dt: number) {
    const f = fences.get(active)
    if (!f) return
    const h = held(), d = h && items[h.item]
    if (!h || !d?.fencing || (f.blow && f.blow.item !== h) || locks.has(active)) { fences.delete(active); return }
    stepFence(f, dt)
    f.x = origin.x; f.y = origin.y; f.angle = aimAngle; f.reach = d.meleeRange + d.length * scale
    if (f.parry <= 0 || !f.blow || shotRooms.has(active)) return
    const sector = { angle: f.angle, arc: f.arc, reach: f.reach }
    let list = guards.get(active)
    if (!list) guards.set(active, list = [])
    list.push({ blow: f.blow, origin, ...sector, parry: true })
    if (rebateNotes({ ...f.blow, ...sector }, origin, sector)) parried(active, origin.x + Math.cos(f.angle) * f.reach * 0.7, origin.y + Math.sin(f.angle) * f.reach * 0.7)
  }

  // ---------- the Batuta (lib/pigchicken/baton.ts) ----------
  // held, still or moving, whatever nota de defesa touches it is rebated, with no blow. A quick flick of the aim is a
  // soft breath of air
  function stepBaton(origin: { x: number; y: number }, body: Body, dt: number) {
    const h = held(), d = h && items[h.item]
    const last = batons.get(active)
    if (!h || !d?.conducts || h.flying || shotRooms.has(active) || locks.has(active)) { if (last) batons.delete(active); return }
    const b = last ?? { angle: aimAngle, air: 0, blow: null }
    b.air = Math.max(0, b.air - dt)
    if (last && !swing && b.air <= 0 && isFlick(b.angle, aimAngle, dt)) { b.air = FLICK_AIR; sound('swing', d.id) }
    b.angle = aimAngle
    batons.set(active, b)
    if (!noteShots.length) return
    const line = batonLine(d, origin, aimAngle, body.face, body.scale)
    if (!noteShots.some(n => batonTouches(line, n, dt))) { b.blow = null; return }
    // (a ball it touches is turned once for each time it comes: the blow remembers it while it stays there)
    const blow = swing && swing.item === h ? swing : b.blow ??= {
      angle: aimAngle, arc: 0, range: 0, reach: 0, t: 0, time: 0, wing: false, dir: 1, kind: 'thrust', combo: 0, hitAt: 0, hit: true, hits: 0, life: 0, impacts: [], seed: 0,
      trail: { width: 0, color: d.trailColor, time: 0, wisps: 0, opacity: 0 }, item: h, damage: 0, push: 0, durability: false, name: d.name, struck: new Set(),
    }
    rebateNotes(blow, origin, { angle: aimAngle, arc: 0 }, n => batonTouches(line, n, dt))
  }

  // what a note hit at (x, y) plays: through the ambience there (the stage's, else the map's zone and fixed lanes)
  // and the chain, in the order of the rule. A silent lane plays nothing.
  function noteSound(x: number, y: number, seq: NoteOut, chain: Transform[], rule: RebateRule | undefined, env: ReturnType<NoteEnvFn> | null): NoteOut[] {
    const place = env ? null : placeEnv?.(x, y) ?? null
    const z = place?.zone?.zone ?? music.zone
    const chord = z.id === music.zone.id ? music.chord(true) : chordOn(z, z.progression[music.bar % z.progression.length], true)
    const harmony = { root: z.root, steps: SCALES[z.scale].steps, chord, spb: music.secondsPerBeat() }
    const lane = place?.lane
    if (lane === null) return []
    // inside fixed lanes the lane's note is the base and the taco ornaments it (unless the note says otherwise)
    const r = rule ?? (lane !== undefined ? 'ambiente-taco' : DEFAULT_RULE)
    return rebateSound(seq, r, chain, { base: env?.base ?? lane ?? null, fit: env?.fit ?? harmony, chain: place?.zone?.chain }, {
      ...harmony, combo: env?.combo ?? 0, angle: aimAngle, rand: Math.random, byAngle: (a, oct) => music.noteFor(a, 'scale', oct),
    })
  }
  function playNotes(notes: NoteOut[], voice: VoiceId, tok = false) {
    const grid = music.toGrid()
    notes.forEach(o => { if (o.drum) out.drum(o.drum, grid + o.at, o.vel); else out.note(o.voice ?? voice, o.midi, grid + o.at, o.dur, o.vel) })
    if (tok) out.drum('wood', grid, 0.9)
  }
  // a note meeting a "Rebate notas" surface between two points: the face it came through (null: it was already
  // inside, or met none)
  function surfaceHit(boxes: Box[], px: number, py: number, x: number, y: number) {
    for (const b of boxes) {
      if (!b.rebate || !boxContains(b, x, y) || boxContains(b, px, py)) continue
      const side = px < b.l || px > b.r, top = py < b.t || py > b.b
      // through a corner: the axis it crossed later decides
      const flipX = side && (!top || Math.abs(px - (px < b.l ? b.l : b.r)) <= Math.abs(py - (py < b.t ? b.t : b.b)))
      return { box: b, flipX }
    }
    return null
  }
  // what a surface plays when a note bounces off it: its chain, the last item's (delegate) or the note as it is
  function surfaceSound(s: SurfaceRebate, x: number, y: number, midi: number, voice: VoiceId, lastChain: Transform[] | undefined, rule: RebateRule | undefined) {
    const seq: NoteOut = { midi, at: 0, dur: 0.3, vel: 0.5, voice }
    const notes = s.mode === 'none' ? noteSound(x, y, seq, [], 'travada', null) : noteSound(x, y, seq, s.mode === 'chain' ? s.chain : lastChain ?? [], rule, null)
    playNotes(notes, voice)
    return notes
  }
  // a note crossing the map's fixed lanes takes the lane's note (and colour), silently
  function laneRetune(x: number, y: number): number | null {
    const lane = placeEnv?.(x, y)?.lane
    return typeof lane === 'number' ? lane : null
  }

  // a rebate's direction pulled toward the nearest character (enemy, dummy or another player) within `snap` of it
  function snapAngle(x: number, y: number, angle: number, snap: number, force: number, origin: { x: number; y: number }) {
    if (snap <= 0 || force <= 0) return angle
    let best = 0, bestAbs = Infinity
    const consider = (cx: number, cy: number) => {
      let diff = Math.atan2(cy - y, cx - x) - angle
      diff = Math.atan2(Math.sin(diff), Math.cos(diff))
      if (Math.abs(diff) <= snap && Math.abs(diff) < bestAbs) { bestAbs = Math.abs(diff); best = diff }
    }
    targets.forEach(t => { if (t.kind !== 'button' && !apart(t) && t.deadT <= 0 && t.state !== 'converted') consider(t.x, t.y - t.h / 2) })
    blastActors.forEach(a => { if (origin.x < a.box.l || origin.x > a.box.r || origin.y < a.box.t || origin.y > a.box.b) consider((a.box.l + a.box.r) / 2, (a.box.t + a.box.b) / 2) })
    return bestAbs === Infinity ? angle : angle + best * Math.min(1, force)
  }

  // the notes in flight, once per world step: incoming ones the peck and the piu cancel, ones that reach a player or come too
  // late are missed; rebated ones fill the harmony of the first alien or zombie they meet
  function stepNoteShots(dt: number, ctx: StepCtx) {
    for (let i = noteShots.length - 1; i >= 0; i--) {
      const n = noteShots[i]
      const px = n.x, py = n.y
      if (n.state === 'rebated') magnetize(n, dt)
      if (air) inAir(n, WIND_GRIP.alienNote, air.push.aliens, dt)
      n.t += dt; n.x += n.vx * dt; n.y += n.vy * dt
      if (n.state === 'incoming') {
        if (parryAt(n.x, n.y, n.size, n.color)) { noteEvents.push({ kind: 'parry', shot: n, player: parriedBy }); countNote('cancel', n.x, n.y, parriedBy); noteShots.splice(i, 1); continue }
        // the Filhote's piu cancels it too, like the peck (the piu's note stops there)
        const pi = bullets.findIndex(b => b.item === 'piu' && Math.hypot(b.x - n.x, b.y - n.y) < b.size + n.size + 6)
        if (pi >= 0) {
          puffs.push({ x: n.x, y: n.y, t: 0, life: PUFF_LIFE, seed: Math.random(), color: n.color }); sound('puff', null)
          noteEvents.push({ kind: 'parry', shot: n, player: bullets[pi].by ?? '' })
          countNote('cancel', n.x, n.y, bullets[pi].by ?? '')
          bullets.splice(pi, 1); noteShots.splice(i, 1); continue
        }
      }
      if (n.state === 'incoming') chorusRebate(n)
      if (n.state === 'incoming' || n.state === 'missed') {
        const intersects = (box: BlastBox) => {
          if (Math.max(px, n.x) + n.size < box.l || Math.min(px, n.x) - n.size > box.r ||
              Math.max(py, n.y) + n.size < box.t || Math.min(py, n.y) - n.size > box.b) return false
          // Segment vs. the body expanded by the note radius, including very fast diagonal shots.
          const dx = n.x - px, dy = n.y - py
          if (!dx || !dy) return true
          const x0 = (box.l - n.size - px) / dx, x1 = (box.r + n.size - px) / dx
          const y0 = (box.t - n.size - py) / dy, y1 = (box.b + n.size - py) / dy
          return Math.max(0, Math.min(x0, x1), Math.min(y0, y1)) <= Math.min(1, Math.max(x0, x1), Math.max(y0, y1))
        }
        if (blastActors.some(a => !!a.id && !shotRooms.has(a.id) && intersects(a.box)) || noteRemoteBoxes.some(intersects)) {
          if (n.state === 'incoming') noteEvents.push({ kind: 'miss', shot: n })
          noteEvents.push({ kind: 'damage', shot: n })
          noteHit(n, blastActors.find(a => !!a.id && !shotRooms.has(a.id) && intersects(a.box)))
          burst(n.x, n.y, 6, '#9aa0a8', 120, 2); noteShots.splice(i, 1); continue
        }
        for (const t of targets) if (t.kind === 'zombie' && t.deadT <= 0 && t.state !== 'converted' && intersects({ l: t.x - t.w / 2, r: t.x + t.w / 2, t: t.y - t.h, b: t.y })) zombify(n, t)
        if (n.state === 'missed') { if (n.t > 0.6) noteShots.splice(i, 1); continue }
        if (music.time - n.arriveAt > NOTE_LATE) {
          n.state = 'missed'; n.t = 0; noteEvents.push({ kind: 'miss', shot: n })
        }
        continue
      }
      // a fused ball drifts: it floats off the ground and fades a while after the last one it swallowed
      if (n.state === 'fused') {
        if (n.y + n.size > ctx.groundY) { n.y = ctx.groundY - n.size; if (n.vy > 0) n.vy = -n.vy }
        if (n.t > FUSE_LIFE) noteShots.splice(i, 1)
        continue
      }
      // a "Rebate notas" surface: it bounces back and plays again (a few times at most)
      const wall = (n.bounces ?? 0) < SURFACE_BOUNCES ? surfaceHit(ctx.boxes, px, py, n.x, n.y) : null
      const zw = wall || (n.bounces ?? 0) >= SURFACE_BOUNCES ? null : zoneWalls?.(px, py, n.x, n.y, true) ?? null
      if (zw) {
        n.x = px; n.y = py
        if (zw.flipX) n.vx = -n.vx; else n.vy = -n.vy
        n.bounces = (n.bounces ?? 0) + 1; n.t = 0
        burst(n.x, n.y, zw.died ? 28 : 6, zw.color, zw.died ? 340 : 160, zw.died ? 4 : 3)
        continue
      }
      if (wall) {
        n.x = px; n.y = py
        if (wall.flipX) n.vx = -n.vx; else n.vy = -n.vy
        n.bounces = (n.bounces ?? 0) + 1; n.t = 0
        const notes = surfaceSound(wall.box.rebate!, n.x, n.y, n.midi, n.voice ?? 'bells', n.chain, n.rule)
        const main = notes.find(o => !o.drum)?.midi
        if (main !== undefined) { n.midi = main; n.color = DEGREE_COLORS[music.degreeOf(main) % DEGREE_COLORS.length] }
        burst(n.x, n.y, 6, n.color, 160, 3)
        noteEvents.push({ kind: 'bounce', shot: n, midi: n.midi, notes })
        continue
      }
      const tuned = laneRetune(n.x, n.y)
      if (tuned !== null && tuned !== n.midi) { n.midi = tuned; n.color = DEGREE_COLORS[music.degreeOf(tuned) % DEGREE_COLORS.length] }
      // a rebated note that reaches a Filhote fills its music bar
      const baby = babyAt(n.x, n.y, n.size)
      if (baby) { baby.fill(); burst(n.x, n.y, 8, n.color, 160, 3); noteShots.splice(i, 1); continue }
      const hit = targets.find(t => (t.kind === 'alien' || t.kind === 'zombie' || (t.kind === 'undead' && !(t.data as UndeadState).bird)) && t.deadT <= 0 && t.state !== 'converted' && !apart(t, n.by ?? 'p1') &&
        n.x + n.size > t.x - t.w / 2 && n.x - n.size < t.x + t.w / 2 && n.y + n.size > t.y - t.h && n.y - n.size < t.y)
      if (hit) {
        const note: NoteInfo = { midi: n.midi, color: n.color, sym: '♪', wave: 0, phase: 0, voice: 'bells' }
        // (a full harmony turns it into a bird)
        // (sent back on the beat, in a Casa de ópera it also reaches the zombie beside)
        const beside = hit.kind === 'zombie' && n.grade && n.grade !== 'fora' ? zombieRules?.beside(hit) ?? null : null
        harmonize(hit, forceOf(n), Math.sign(n.vx) * 120, n.x, n.y, note, 0.3, 'rebate')
        const other = beside === null ? undefined : targets.find(t => t.id === beside)
        if (other) harmonize(other, forceOf(n), 0, other.x, other.y - other.h * 0.6, note, 0.3, 'rebate')
        noteShots.splice(i, 1); continue
      }
      if (n.t > REBATE_LIFE) noteShots.splice(i, 1)
    }
    fuseNoteShots(dt)
  }
  // a rebated note (or a ball) that meets another note shot sticks to it: one bigger ball with the notes of both,
  // drifting slowly along the sum of the two velocities (lib/pigchicken/note-fuse.ts). An incoming note taken this
  // way never arrives: it counts as cancelled
  function fuseNoteShots(dt: number) {
    const gone = new Set<NoteShot>()
    for (const a of noteShots) {
      if (gone.has(a) || !sticks(a)) continue
      for (const b of noteShots) {
        if (b === a || gone.has(b) || !stickable(b) || a.solo || b.solo) continue
        // (two notes a blow sent off together fly side by side: they are not meeting)
        if (a.state === 'rebated' && b.state === 'rebated' && Math.hypot(a.vx - b.vx, a.vy - b.vy) < 80) continue
        if (!touches(a, a.x - a.vx * dt, a.y - a.vy * dt, b)) continue
        // (two notas de ataque fly past each other, and a ball that is full takes no more)
        if (a.attack && b.attack) continue
        const keep = fuseKeeps(a, b), other = keep === a ? b : a
        if (fusedParts(keep, other).length > noteLoad) continue
        const player = a.by ?? b.by ?? ''
        for (const o of [a, b]) if (o.state === 'incoming') { noteEvents.push({ kind: 'parry', shot: o, player }); countNote('cancel', o.x, o.y, player) }
        fuseInto(keep, other); keep.by = player
        gone.add(other)
        noteEvents.push({ kind: 'fuse', shot: other, into: keep })
        const g = keep.gulp!
        burst(keep.x + g.dx, keep.y + g.dy, 6, other.color, 130, 2)
        // the one swallowed is heard going in: its note, low and soft
        if (!other.drum) playNotes([{ midi: other.midi - 12, at: 0, dur: 0.18, vel: 0.22 }], other.voice ?? other.timbre ?? 'bells')
        if (keep !== a) break
      }
    }
    if (gone.size) for (let i = noteShots.length - 1; i >= 0; i--) if (gone.has(noteShots[i])) noteShots.splice(i, 1)
  }
  // an instrument's note in flight that meets a nota de defesa on its way from (px, py) goes inside it; true: it did
  function loadNote(b: Bullet, px: number, py: number) {
    const note = b.note!
    const from = Math.min(b.x, px), to = Math.max(b.x, px)
    for (const n of noteShots) {
      if (n.x + n.size + b.size < from || n.x - n.size - b.size > to || !isDefense(n) || !touches(b, px, py, n)) continue
      // (it counts as the shell's own when it comes out: an Entidade's note loaded and popped still tunes it)
      const shot: NoteShot = {
        id: nextId++, x: b.x, y: b.y, vx: b.vx, vy: b.vy, midi: Math.round(note.midi), color: note.color, size: b.size, glow: 0.6, arriveAt: 0,
        state: 'rebated', t: 0, source: n.source, voice: note.voice, attack: true, by: b.by,
      }
      if (fusedParts(n, shot).length > noteLoad) continue
      const player = b.by ?? active
      if (n.state === 'incoming') { noteEvents.push({ kind: 'parry', shot: n, player }); countNote('cancel', n.x, n.y, player) }
      fuseInto(n, shot); n.by = player
      noteEvents.push({ kind: 'fuse', shot, into: n })
      burst(n.x + n.gulp!.dx, n.y + n.gulp!.dy, 6, note.color, 130, 2)
      return true
    }
    return false
  }
  // what a physical shot or a blast pops: a nota de defesa, wherever it is going. An empty one is gone; one with notes
  // inside lets them out
  // The Campo de força: every bass note in flight (another browser's too) pushes the notes near it the way it goes, each
  // one once. A nota de defesa it is about to touch is left to it (it goes in: loadNote), unless that one is full. A
  // note still coming that is turned back or nearly stopped is cancelled (ANULOU) and flies on as one a weapon sent back
  function stepFields() {
    const carriers = bullets.filter(b => {
      if (b.note && b.field === undefined) b.field = b.orbit || b.float ? null : forceFieldOf(items[b.item], b.note.midi, b.note.voice)
      if (b.field && !b.field.round && STRIKES[b.note?.voice ?? '']?.round) b.field.round = roundMiddle(b, items[b.item].muzzleX)
      return !!b.field
    })
    for (const b of carriers) {
      const field = b.field!, on = fieldTargets(items[b.item].fieldOn), mid = field.round, reach = b.size + field.r
      if (on.notes && !b.room) for (const n of noteShots) {
        if (n.solo || n.state === 'missed' || field.done.has(n)) continue
        const near = mid ? roundMeets(mid, reach, n) : null, met = !mid ? fieldMeets(b, n, field) : near === null ? null : { force: near, direct: false }
        if (!met || (met.direct && !b.remote && isDefense(n) && (n.parts?.length ?? 1) < noteLoad)) continue
        field.done.add(n)
        const k = n.state === 'fused' ? ballPush(n.size) : 1, p = mid ? roundPush(mid, n.x, n.y, field.push * met.force) : fieldPush(b, field, met.force), vx = n.vx + p.x * k, vy = n.vy + p.y * k
        if (n.state === 'incoming' && knockedAway(n.vx, n.vy, vx, vy)) {
          const player = b.by ?? ''
          noteEvents.push({ kind: 'parry', shot: n, player }); countNote('cancel', n.x, n.y, player)
          n.state = 'rebated'; n.t = 0; n.by = player
          burst(n.x, n.y, 5, b.note!.color, 130, 2)
        }
        n.vx = vx; n.vy = vy
      }
      // (a round one guards who plays: the band's notes go through it)
      if (on.notes && !mid) for (const o of bullets) {
        // (the other instruments' notes: not another bass's, nor one still held, spinning or floating round her)
        if (!o.note || o.field || o.orbit || o.float || o.hold?.on || o.room?.id !== b.room?.id || field.done.has(o)) continue
        const met = fieldMeets(b, o, field)
        if (!met) continue
        field.done.add(o)
        carry(o, fieldPush(b, field, met.force), met.force)
      }
      // the enemies and the training dummies on its side of the walls (another browser's are moved there)
      if (on.foes) for (const t of targets) {
        if ((t.room ?? null) !== (b.room?.id ?? null) || t.kind === 'button' || t.deadT > 0 || (t.mirror && reportHit) || field.done.has(t)) continue
        const box = { l: t.x - t.w / 2, r: t.x + t.w / 2, t: t.y - t.h, b: t.y }
        const away = mid ? Math.hypot(Math.max(box.l - mid.x, 0, mid.x - box.r), Math.max(box.t - mid.y, 0, mid.y - box.b)) : 0
        const force = !mid ? fieldMeetsBox(b, box, field) : away < reach ? roundForce(away, reach) : null
        if (force === null) continue
        field.done.add(t)
        const m = t.blast ??= { x: 0, y: 0, vx: 0, vy: 0 }, k = force * BODY_PUSH * (field.body ?? 1)
        const p = shove(m.vx, m.vy, mid ? roundPush(mid, t.x, t.y - t.h / 2, field.push * k) : fieldPush(b, field, k))
        m.vx += p.x; m.vy += p.y
      }
    }
  }
  const poppable = isDefense
  function popNoteShot(n: NoteShot, dir: number, player: string) {
    const i = noteShots.indexOf(n)
    if (i < 0) return
    noteShots.splice(i, 1)
    if (n.state !== 'fused') {
      if (n.state === 'incoming') { noteEvents.push({ kind: 'parry', shot: n, player }); countNote('cancel', n.x, n.y, player) }
      noteEvents.push({ kind: 'pop', shot: n, player, notes: [] })
      puffs.push({ x: n.x, y: n.y, t: 0, life: PUFF_LIFE, seed: Math.random(), color: n.color })
      sound('puff', null)
      return
    }
    const parts = noteParts(n), gap = popGap(parts.length, music.secondsPerBeat())
    const notes: NoteOut[] = parts.map((p, k) => (p.drum
      ? { midi: p.midi, at: k * gap, dur: 0.2, vel: 0.6, drum: p.drum }
      : { midi: p.midi, at: k * gap, dur: 0.4, vel: 0.6, voice: p.voice ?? p.timbre ?? 'bells' }))
    playNotes(notes, 'bells')
    const off = parts.length > 1 ? n.size * 0.5 : 0
    popAngles(parts.length, dir).forEach((a, k) => {
      const p = parts[k]
      noteShots.push({
        ...p, id: nextId++, x: n.x + Math.cos(a) * off, y: n.y + Math.sin(a) * off, vx: Math.cos(a) * POP_SPEED, vy: Math.sin(a) * POP_SPEED,
        arriveAt: 0, state: 'rebated', t: 0, freed: true, attack: true, by: player, voice: p.voice ?? p.timbre ?? 'bells', bounces: 0,
      })
    })
    noteEvents.push({ kind: 'pop', shot: n, player, notes })
    booms.push({ x: n.x, y: n.y, r: n.size * 2.5, life: 0.3, color: n.color })
    burst(n.x, n.y, Math.min(40, 8 + parts.length * 4), n.color, 280, 3)
  }

  // the violin: a held note in a beam from the muzzle to the first thing it meets; its pitch follows the aim and the chord
  function stepBeam(d: ItemDef, h: Owned, dt: number, muzzle: { x: number; y: number }, ctx: StepCtx) {
    const way = assistAim(d, muzzle, d.speed).angle
    const dx = Math.cos(way), dy = Math.sin(way)
    pushBack(d, way, dt)
    let x = muzzle.x, y = muzzle.y, hit: Target | null = null, lx = x, ly = y, onWall = false
    for (let s = 0; s < d.range; s += 6) {
      x = muzzle.x + dx * s; y = muzzle.y + dy * s
      if (y >= ctx.groundY || boxAt(ctx.boxes, x, y, d.instrument)) break
      // the wall of a closed block of the Grade de blocos: the beam stops on it
      if (mine && !shotRooms.has(active) && mine.note(lx, ly, x, y, null)) { onWall = true; break }
      lx = x; ly = y
      hit = targets.find(t => t.deadT <= 0 && !apart(t) && t.state !== 'converted' && !(t.kind === 'undead' && (t.data as UndeadState).bird) && x >= t.x - t.w / 2 && x <= t.x + t.w / 2 && y >= t.y - t.h && y <= t.y) ?? null
      if (hit) break
    }
    // it leaves her gradually (Saída do feixe), as softly as its note comes in, and does nothing until it gets there
    const rise = beam?.rise ?? { t: 0, time: beamRise(d.softStart ? forceNow(d) : 0, d.beamTime) }
    rise.t = Math.min(rise.time, rise.t + dt)
    const out01 = rise.time > 0 ? (rise.t / rise.time) ** 2 : 1 // (slow at first, faster as it goes)
    if (out01 < 1) { x = muzzle.x + (x - muzzle.x) * out01; y = muzzle.y + (y - muzzle.y) * out01; hit = null; onWall = false }
    const t = tones(d), midi = t.note()
    const color = t.color(midi)
    // the sound bends with the aim's tremolo; the note (colour, harmony) stays the lane's. On the Violão the Slide
    // is a bottleneck: the sound follows the aim along the string without frets, and another string plucks anew
    const glide = t.glide(), cell = t.cell()
    if (glide !== null && beamHeld && !t.ties(beamCell)) { beamHeld.stop(); beamHeld = null }
    const pitch = (glide ?? midi) + tremBend + detuneNow()
    if (!beamHeld) { beamHeld = heldNote(d, d.voice, pitch, vibOf(d), undefined, false, fadeNow(d)); beamMidi = pitch; beamCell = cell }
    else if (Math.abs(pitch - beamMidi) > 0.005) { beamHeld.setPitch(pitch); beamMidi = pitch }
    beamHeld?.setVolume?.(noteVol(d))
    followPatch(beamHeld, d)
    // bend: semitones the aim's tremolo is bending it right now; vib: its "Vibrato natural" depth in cents (the beam's wave shows both)
    // on a block's wall it counts as a note there every sixteenth (the first one at once), as the notes it plays
    // would (one the zone leaves out only glances off)
    if (onWall) {
      const since = (beamWall.get(active) ?? Infinity) + dt, every = Math.max(0.05, music.secondsPerBeat() / 4)
      if (since >= every) {
        if (music.fits(midi)) mine?.note(lx, ly, x, y, active)
        burst(lx, ly, 3, color, 120, 2)
        beamWall.set(active, since >= 2 * every ? 0 : since - every)
      } else beamWall.set(active, since)
      x = lx; y = ly
    } else beamWall.delete(active)
    beam = { x1: muzzle.x, y1: muzzle.y, x2: x, y2: y, midi, color, target: hit?.id ?? null, bend: tremBend, vib: d.vibratoDepth, item: d.id, rise }
    h.ammo = Math.max(0, h.ammo - dt * d.rate); if (h.refill) h.refill = 0
    bloom = 0
    if (hit && offKey(hit, midi, x, y)) hit = null
    if (hit) {
      const note: NoteInfo = { midi, color, sym: '♩', wave: 0, phase: 0, voice: d.voice }
      // held, it is a note on every beat, given little by little; the target stays still; it answers every so often
      const flow = forces.attack * dt / music.secondsPerBeat()
      hit.stun = Math.max(hit.stun ?? 0, d.stun)
      if (hit.dummy) { mendDummy(hit, flow, color); answerDummy(hit) }
      else hit.harmony = (hit.harmony ?? 0) + flow
      hit.tint = color
      if (Math.random() < dt * 10) sparks.push({ x, y, vx: rand(-60, 60), vy: rand(-120, -30), life: 0.4, max: 0.4, color, size: 3 })
      if ((hit.answerCool ?? 0) <= 0 && hit.kind !== 'dummy' && hit.kind !== 'button') harmonize(hit, 0.0001, 0, x, y, note, d.stun, h.item)
      if (hit.kind === 'button' && buttonFree(hit)) hitTarget(hit, 1, 0, x, y)
      if (!hit.dummy && (hit.harmony ?? 0) >= MUSIC_BAR) { markSoul(hit, note, h.item); fullHarmony(hit, note) }
    }
    if (h.ammo <= 0) { stopBeam(); if (emptyReloads(d)) startReload() }
  }
  function stopBeam() { beamHeld?.stop(); beamHeld = null; beamCell = ''; beam = null; beamWall.delete(active) }
  // the arpeggiator held (a pattern, Repetir, the Galope, the Tremolo de rasgueado): the press plays at once (No ritmo as ever),
  // then a note on each of its beats of the zone's music (arpBeat a beat, twice running) while Atirar stays held
  function stepArp(h: Owned, d: ItemDef, input: FrameInput, muzzle: { x: number; y: number }, spreadDeg: number, ctx: StepCtx) {
    if (reloadT > 0) { if (input.firePressed) reloadingDry(); arpNext = NaN; return }
    if (h.ammo <= 0) { if (input.firePressed) { sound('dry'); if (emptyReloads(d)) startReload() } arpNext = NaN; return }
    if (!input.fire) { arpNext = NaN; return }
    const beat = music.beat, gap = arpGapBeats(d, runHeld)
    // (the next note on the grid of the pattern, at least half a step after this one: the press may be pulled to the
    // next sixteenth)
    const gallop = d.gallop > 0, after = (b: number) => gallop ? gallopAfter(b) : Math.ceil((b + gap / 2) / gap - 1e-9) * gap
    if (Number.isNaN(arpNext)) {
      if (cooldown > 0) return
      arpStep = 0
      shoot(muzzle, spreadDeg, 1, ctx)
      arpNext = after(beat)
      return
    }
    if (beat + 1e-9 < arpNext) return
    shoot(muzzle, spreadDeg, 1, ctx, undefined, false, true)
    // (a jump of the music, a block's pass skipped: back on the grid from here)
    const next = gallop ? nextGallop(arpNext) : arpNext + gap
    arpNext = beat >= next ? after(beat) : next
  }

  // ---------- what the souls flying free do for and against their owners (lib/pigchicken/soul-acts.ts) ----------
  // each owner's fall (a step in the air needs to know she is falling); what a soul did to a player: the sway of
  // their aim, how far off their notes play, how long their item does not answer (s); the floors of the world in this
  // frame; the beat the last frame was in
  const falls = new Map<string, { y: number; vy: number; air: number }>()
  const aimSways = new Map<string, { amp: number; left: number; total: number; seed: number }>()
  const detunes = new Map<string, { semis: number; left: number }>()
  const locks = new Map<string, number>()
  // (and the drift of an instrument played below Intermediário: each player drifts on their own)
  const detuneNow = () => (detunes.get(active)?.semis ?? 0) + skillDetune(levelFor(def()), performance.now() / 1000, active.length * 7.3 + active.charCodeAt(active.length - 1))
  // Desafinação de fábrica: how far this one of the item sounds out of tune (semitones; its fraction drawn the first
  // time it plays and kept with it)
  function tuneOf(h: Owned | null | undefined, d: ItemDef) {
    if (!h || !(d.outTune > 0)) return 0
    if (h.tune === undefined) h.tune = factoryTune()
    return tuneSemis(h.tune, d.outTune)
  }
  let actGround: StepCtx = { boxes: [], groundY: 0 }, actBeat = NaN
  const bodyOf = (id: string) => (id === active ? lastBody : loadouts.get(id)?.lastBody) ?? null
  const invOf = (id: string): readonly Owned[] => (id === active ? inv : loadouts.get(id)?.inv ?? [])
  const actorOf = (id: string) => blastActors.find(a => a.id === id)
  // the player nearest a soul flying free that is not its owner (the other local players and, online, the other
  // browsers' chickens), inside its alert radius: the middle of their body (null: nobody)
  function strangerNear(f: FreeSoul) {
    let best: { x: number; y: number } | null = null, near = f.params.alert
    if (near <= 0 || f.params.flee <= 0) return null
    const see = (x: number, y: number) => { const d = Math.hypot(x - f.x, y - f.y); if (d < near) { near = d; best = { x, y } } }
    for (const a of blastActors) if (a.id && a.id !== f.owner) see((a.box.l + a.box.r) / 2, (a.box.t + a.box.b) / 2)
    for (const b of netBodies) see(b.x, b.y - 100)
    return best as { x: number; y: number } | null
  }
  // the voice of a soul's notes is its real bird's
  const soulVoice = (f: FreeSoul): VoiceId => guideBird(f.bird).voice
  // the k-th note of the chord playing, `up` semitones above
  const chordNote = (k: number, up = 12) => { const chord = music.chord(true); return chord[((k % chord.length) + chord.length) % chord.length] + up }
  const alive = (t: Target) => t.deadT <= 0 && t.state !== 'converted' && t.state !== 'dead'
  // an enemy a sung note may fill; one that may hurt her
  const fillable = (t: Target) => alive(t) && (t.shield ?? 0) < 1 && (t.kind === 'alien' || t.kind === 'zombie' || (t.kind === 'undead' && !(t.data as UndeadState).bird))
  const threat = (t: Target) => alive(t) && (t.kind === 'alien' || t.kind === 'zombie' || (t.kind === 'undead' && ((t.data as UndeadState).phase === 'walk' || (t.data as UndeadState).phase === 'rise')))
  function trackFall(id: string, dt: number) {
    const her = bodyOf(id), was = falls.get(id)
    if (!her) { falls.delete(id); return }
    falls.set(id, { y: her.y, vy: was && dt > 0 ? Math.max(-3000, Math.min(3000, (her.y - was.y) / dt)) : 0, air: her.grounded ? 0 : (was?.air ?? 0) + dt })
  }
  // the item it carries hangs under it, and nobody takes it from the air
  const hang = (f: FreeSoul, p: Pickup) => { p.x = f.x; p.y = f.y + SOUL_ACT.fetch.hang; p.resting = true; p.vy = 0; p.noPick = Math.max(p.noPick, 0.2) }
  const cloud = (x: number, y: number) => puffs.push({ x, y, t: 0, life: PUFF_LIFE, seed: Math.random(), color: '#cceef0' })
  // online: this player's Passaguá went over something another browser decides. A little cloud now; the soul flies
  // to their Gaiola when that browser gives it
  function askFor(take: NetTake & { pid?: number }, x: number, y: number, owner = active) {
    cloud(x, y); sound('puff', null)
    asked.set(take.k + take.id, { owner, x, y, t: 0 })
    netTakes.push(take)
  }
  // a soul stops what it was off doing: what it carried falls from where it is
  function letGo(f: FreeSoul) {
    const item = f.job?.kind === 'carry' ? f.job.item : null
    if (item && pickups.includes(item)) { item.resting = false; item.vy = 0; item.noPick = 0.15 }
    f.job = null
  }

  // ---------- "cagar" (lib/pigchicken/poop.ts) ----------
  const poops: Poop[] = []
  // what a dropping left: on a chicken (it goes with her; dx, dy from the top of her box) and on the floor
  const poopStains: { id: string; dx: number; dy: number; x: number; y: number; left: number }[] = []
  const poopMarks: { x: number; y: number; left: number }[] = []
  const poopable = (t: Target) => alive(t) && !t.room && !t.blast && (t.kind === 'alien' || t.kind === 'zombie' || !!t.dummy || (t.kind === 'undead' && !(t.data as UndeadState).bird))
  const targetBox = (t: Target): BlastBox => ({ l: t.x - t.w / 2, r: t.x + t.w / 2, t: t.y - t.h, b: t.y })
  // a bird at (x, y) with the power: its clock, and a dropping as soon as a boneco is under it. by: the player whose
  // soul it is (null: a wild bird); spare: it never counts that player; foes: the enemies and dummies count
  function birdPoops(at: { x: number; y: number; poopIn?: number }, every: number, damage: number, vx: number, by: string | null, spare: boolean, foes: boolean, dt: number) {
    if (every <= 0) return
    if (at.poopIn === undefined) at.poopIn = poopWait(every, Math.random, true)
    at.poopIn -= dt
    if (at.poopIn > 0) return
    const bodies: BlastBox[] = []
    for (const a of blastActors) if (a.id && !(spare && a.id === by)) bodies.push(a.box)
    if (foes) for (const t of targets) if (poopable(t)) bodies.push(targetBox(t))
    const floors = actGround.boxes.filter(b => b.solid !== false)
    // nobody there: it looks again in a moment
    if (!poopUnder(at.x, at.y, bodies, floors)) { at.poopIn = POOP.look; return }
    poops.push(newPoop(at.x, at.y + 8, vx, damage, by, spare, foes))
    at.poopIn = poopWait(every)
  }
  // an undead bird: an enemy itself, it only lets them fall on the chickens
  const mirrorBirds = new WeakMap<Target, { whistleIn: number; poopIn?: number }>()
  function mirrorBirdStep(t: Target, dt: number) {
    const u = t.data as UndeadState | undefined
    if (!u?.bird || t.deadT > 0 || (u.phase !== 'bird' && !u.perch)) return
    const type = BIRDS[u.bird]
    if (!type) return
    let m = mirrorBirds.get(t)
    if (!m) { m = { whistleIn: whistleTime(type) }; mirrorBirds.set(t, m) }
    m.whistleIn -= dt
    if (m.whistleIn <= 0) { m.whistleIn = whistleTime(type); whistle(t.x, t.y - t.h / 2, type, u.params?.mode ?? null) }
    if (type.poop) {
      const at = { x: t.x, y: t.y - t.h / 2, poopIn: m.poopIn }
      birdPoops(at, type.poop.every, type.poop.damage, 0, null, false, false, dt)
      m.poopIn = at.poopIn
    }
  }
  function undeadPoops(t: Target, u: UndeadState, p: { every: number; damage: number }, dt: number) {
    const at = { x: t.x, y: t.y - t.h / 2, poopIn: u.poopIn }
    birdPoops(at, p.every, p.damage, 0, null, false, false, dt)
    u.poopIn = at.poopIn
  }
  // the droppings fall: on an enemy or a dummy they hurt; on a chicken they knock her a little and leave a stain; on
  // a floor they leave a mark
  function stepPoops(dt: number) {
    const splat = (x: number, y: number) => { burst(x, y, 6, '#f4f1e6', 110, 2); sound('splat', null) }
    for (let i = poops.length - 1; i >= 0; i--) {
      const p = poops[i], py = p.y
      let gone = !poopFall(p, dt * timeAt(p.x, p.y), gravityAt(p.x, p.y))
      if (!gone) {
        const who = blastActors.find(a => a.id && !(p.spare && a.id === p.by) && poopHits(p, a.box))
        const foe = !who && p.foes ? targets.find(t => poopable(t) && poopHits(p, targetBox(t))) : undefined
        if (who) {
          const k = poopKnock(p.damage), dir = p.vx > 0 ? 1 : p.vx < 0 ? -1 : Math.random() < 0.5 ? -1 : 1
          who.push(dir * k, -k * POOP.knock.up, p.damage)
          // on her back: nearer the middle of her box than where it fell, and below her head
          poopStains.push({ id: who.id!, dx: (p.x - (who.box.l + who.box.r) / 2) * POOP.stainIn, dy: (who.box.b - who.box.t) * POOP.stainAt, x: p.x, y: p.y, left: POOP.stain })
          splat(p.x, p.y); gone = true
        } else if (foe) {
          hitTarget(foe, p.damage, 0, p.x, p.y, 'impact'); splat(p.x, p.y); gone = true
        } else {
          const floor = floorUnder(actGround, p.x, py)
          if (p.y >= floor) { poopMarks.push({ x: p.x, y: floor, left: POOP.mark }); splat(p.x, floor); gone = true }
        }
      }
      if (gone) poops.splice(i, 1)
    }
    for (let i = poopStains.length - 1; i >= 0; i--) {
      const st = poopStains[i], a = actorOf(st.id)
      st.left -= dt
      if (!a || st.left <= 0) { poopStains.splice(i, 1); continue }
      st.x = (a.box.l + a.box.r) / 2 + st.dx; st.y = a.box.t + st.dy
    }
    for (let i = poopMarks.length - 1; i >= 0; i--) if ((poopMarks[i].left -= dt) <= 0) poopMarks.splice(i, 1)
  }

  // a note of the chord to the nearest enemy it reaches: it fills its harmony a little
  function soulSings(f: FreeSoul, onBeat: boolean) {
    let best: Target | null = null, near = f.act.range
    for (const t of targets) {
      if (!fillable(t) || apart(t, f.owner)) continue
      const d = Math.hypot(t.x - f.x, t.y - t.h / 2 - f.y)
      if (d < near) { near = d; best = t }
    }
    if (!best) return false
    const m = chordNote(f.acts), color = DEGREE_COLORS[music.degreeOf(m) % DEGREE_COLORS.length]
    const note: NoteInfo = { midi: m, color, sym: NOTE_SYMBOLS[m % NOTE_SYMBOLS.length], wave: 0, phase: 0, voice: soulVoice(f) }
    const x = best.x, y = best.y - best.h / 2
    // nobody played this one a note yet: the bird it becomes takes after the soul that sang to it
    if ((best.kind === 'alien' || best.kind === 'undead') && !best.soul?.shot) { const z = music.zone; best.soul = { ...best.soul, shot: f.soul.shot ?? 'wind', note: noteClass(m, z.root, SCALES[z.scale].steps) } }
    out.note(note.voice, m, 0, SOUL_ACT.sing.dur, SOUL_ACT.sing.vel)
    texts.push({ x: f.x, y: f.y - 18, text: note.sym, life: 0.7, color, size: 16 })
    // its note on the way to the enemy
    const n = Math.min(14, Math.max(3, Math.round(near / SOUL_ACT.sing.trail)))
    for (let i = 1; i <= n; i++) sparks.push({ x: f.x + ((x - f.x) * i) / (n + 1), y: f.y + ((y - f.y) * i) / (n + 1), vx: 0, vy: -20, life: 0.2 + (i / n) * 0.3, max: 0.5, color, size: 3 })
    harmonize(best, forces.attack * f.act.power * (onBeat ? SOUL_ACT.sing.beat : 1), 0, x, y, note, 0, 'soul')
    return true
  }
  // an item lying loose within its reach (thrown, dropped; not the ones on the racks) that its owner does not carry
  // and has room for: it goes for it
  function soulFetches(f: FreeSoul, her: Body) {
    const hers = invOf(f.owner)
    let best: Pickup | null = null, near = f.act.range
    for (const p of pickups) {
      if (p.owned.cage || isMoney(p.owned.item) || p.mirror !== undefined || p.room || !p.resting || p.noPick > 0 || Math.hypot(p.x - her.x, p.y - her.y) < SOUL_ACT.fetch.near * her.scale || racks.some(r => r.pickupId === p.id) || freed.some(o => o.job?.item === p) || f.brought === p) continue
      const has = hers.find(o => o.item === p.owned.item)
      const g = ownGroup(p.owned.item)
      if (has ? has.ammo >= (CONSUMABLE_LIMITS[has.item] ?? 0) : hers.length >= limit || countIn(hers, g) >= capOf(f.owner === active ? lastBody : loadouts.get(f.owner)?.lastBody, g)) continue
      const d = Math.hypot(p.x - f.x, p.y - f.y)
      if (d < near) { near = d; best = p }
    }
    if (!best) return false
    f.job = { kind: 'fetch', t: 0, item: best }
    return true
  }
  // the nearest enemy she has her back to, within its reach of her: a cry, and a mark over the enemy
  function soulWarns(f: FreeSoul, her: Body) {
    let best: Target | null = null, near = f.act.range
    for (const t of targets) {
      if (!threat(t) || apart(t, f.owner) || (t.x - her.x) * her.face >= 0) continue
      if (f.warned?.id === t.id && soulClock - f.warned.at < f.act.every * SOUL_ACT.warn.again) continue
      const d = Math.hypot(t.x - her.x, t.y - her.y)
      if (d < near) { near = d; best = t }
    }
    if (!best) return false
    f.warned = { id: best.id, at: soulClock }
    const m = chordNote(0, 24), v = soulVoice(f)
    out.note(v, m, 0, 0.07, 0.55); out.note(v, m, 0.12, 0.07, 0.55)
    texts.push({ x: f.x, y: f.y - 22, text: '!', life: 0.9, color: '#ff6b5b', size: 22 }, { x: best.x, y: best.y - best.h - 14, text: '!', life: 0.9, color: '#ff6b5b', size: 18 })
    return true
  }
  // she is falling, high above the floor, and it is near: it dives under her feet
  function soulSteps(f: FreeSoul, her: Body) {
    const fall = falls.get(f.owner), S = SOUL_ACT.step
    if (!fall || her.grounded || fall.air < S.air || fall.vy < S.fall || !actorOf(f.owner)) return false
    if (Math.hypot(her.x - f.x, her.y - f.y) > f.act.range || floorUnder(actGround, her.x, her.y) - her.y < S.drop) return false
    f.job = { kind: 'step', t: 0 }
    return true
  }
  // ---------- "Caçar almas" (a hunter: the Beija-flor-dourado; lib/pigchicken/soul-acts.ts) ----------
  // how many more souls `owner`'s cages take, with the ones on their way, the ones asked of other browsers and the
  // ones her other hunters are after
  const huntRoom = (owner: string) => {
    let n = cagesOf(owner).reduce((m, o) => m + (o.cage ? cageRoom(o.cage, reserved(o.cage)) : 0), 0)
    asked.forEach(a => { if (a.owner === owner) n-- })
    for (const o of freed) if (o.owner === owner && o.job?.kind === 'hunt' && o.act.hunt !== 'release') n--
    return n
  }
  const undeadBird = (t: Target) => { const u = t.data as UndeadState | undefined; return t.kind === 'undead' && t.deadT <= 0 && !!u?.bird && (u.phase === 'bird' || u.phase === 'leave') }
  // the owner's undead bird shown on another browser: it can only be asked for (through a server that relays it)
  const askedOfOwner = (t: Target) => !!t.mirror && !!reportHit && netAsks && t.net !== undefined
  // a soul a hunter that only sets them loose leaves alone: the chicks and the Beija-flores-dourados are no birds
  const looses = (s: Soul) => !isLoneSpecies(s.species)
  // the soul a hunter takes out of a player's cages: the last one of the cage in front that has one
  function cagedPrey(id: string, frees: boolean): { cage: CageState; i: number } | null {
    for (const o of cagesOf(id)) {
      const list = o.cage?.souls ?? NO_SOULS
      for (let i = list.length - 1; i >= 0; i--) if (!frees || looses(list[i])) return { cage: o.cage!, i }
    }
    return null
  }
  // where its prey is now (null: it is gone, or somebody had it first)
  function preyAt(prey: HuntPrey): { x: number; y: number } | null {
    if ('critter' in prey) return critters.includes(prey.critter) ? prey.critter : null
    if ('target' in prey) return targets.includes(prey.target) && undeadBird(prey.target) ? { x: prey.target.x, y: prey.target.y - prey.target.h / 2 } : null
    if ('soul' in prey) return freed.includes(prey.soul) && !prey.soul.portal && prey.soul.away === null ? prey.soul : null
    if ('mirror' in prey) return soulMirrors.includes(prey.mirror) && prey.mirror.asked === null ? prey.mirror : null
    if ('cage' in prey) { const b = bodyOf(prey.cage); return b && cagedPrey(prey.cage, false) ? { x: b.x, y: b.y - 90 * b.scale } : null }
    const b = netBodies.find(o => o.pid === prey.net.pid && o.slot === prey.net.slot)
    return b && (b.souls ?? 0) > 0 ? { x: b.x, y: b.y - 90 } : null
  }
  const samePrey = (a: HuntPrey, b: HuntPrey) => ('critter' in a && 'critter' in b && a.critter === b.critter) || ('target' in a && 'target' in b && a.target === b.target) || ('soul' in a && 'soul' in b && a.soul === b.soul) ||
    ('mirror' in a && 'mirror' in b && a.mirror === b.mirror) || ('cage' in a && 'cage' in b && a.cage === b.cage) || ('net' in a && 'net' in b && a.net.pid === b.net.pid && a.net.slot === b.net.slot)
  // the nearest prey of one kind within its sight that no other hunter is after. free: the birds loose in the Pátio;
  // caged: the other players' souls, flying with them or in their Gaiolas (frees: only the ones it can set loose)
  function huntPrey(f: FreeSoul, kind: 'free' | 'caged', frees: boolean): HuntPrey | null {
    let best: HuntPrey | null = null, near = f.act.range
    const see = (prey: HuntPrey, x: number, y: number) => {
      const d = Math.hypot(x - f.x, y - f.y)
      if (d >= near || freed.some(o => o !== f && o.job?.prey && samePrey(o.job.prey, prey))) return
      near = d; best = prey
    }
    if (kind === 'free') {
      for (const c of critters) if (c.kind === 'bird') see({ critter: c }, c.x, c.y)
      for (const t of targets) if (undeadBird(t) && (!t.mirror || !askedOfOwner(t) || !takenFoes.has(t.net!))) see({ target: t }, t.x, t.y - t.h / 2)
      return best
    }
    for (const o of freed) if (o.owner !== f.owner && !allied(f.owner, o.owner) && !o.portal && o.away === null && (!frees || looses(o.soul))) see({ soul: o }, o.x, o.y)
    for (const id of [active, ...loadouts.keys()]) {
      const b = id !== f.owner && !allied(f.owner, id) ? bodyOf(id) : null
      if (b && cagedPrey(id, frees)) see({ cage: id }, b.x, b.y - 90 * b.scale)
    }
    if (netAsks) {
      for (const m of soulMirrors) if (m.asked === null && !alliedNet(f.owner, m.pid) && (!frees || looses(m.soul))) see({ mirror: m }, m.x, m.y)
      for (const b of netBodies) if (b.pid !== undefined && b.slot !== undefined && !alliedNet(f.owner, b.pid) && (b.souls ?? 0) > 0 && !asked.has('g' + netIdFor(b.pid, b.slot))) see({ net: { pid: b.pid, slot: b.slot } }, b.x, b.y - 90)
    }
    return best
  }
  // its clock came round: it leaves for the nearest prey of what it hunts, in its order. What it catches needs a
  // place in its owner's cages; setting souls loose needs none
  function soulHunts(f: FreeSoul) {
    const frees = f.act.hunt === 'release'
    if (!frees && huntRoom(f.owner) <= 0) return false
    for (const kind of huntOrder(f.act.hunt)) {
      const prey = huntPrey(f, kind, frees)
      if (prey) { f.job = { kind: 'hunt', t: 0, prey }; return true }
    }
    return false
  }
  // a soul that was somebody's is a bird of the Pátio again: it flies off from where it was
  function setWild(soul: Soul, x: number, y: number) {
    const type = BIRDS[soul.bird ?? pickBird(birdsFor(music.zone.id, zoneBirds))], side = Math.random() < 0.5 ? -1 : 1
    critters.push({ kind: 'bird', x, y, vx: side * rand(90, 160), vy: -rand(140, 220), t: 0, color: soul.color, face: side, groundY: 0, bird: type.id, homeX: x, homeY: y - 60, whistleIn: whistleTime(type),
      soul: { species: soul.species, state: soul.state, shot: soul.shot, note: soul.note, weapon: soul.weapon } })
    cloud(x, y); burst(x, y, 10, soul.color, 200, 3); sound('puff', null)
  }
  // it got to its prey: the soul flies to its owner's Gaiola (or, a hunter that only sets them loose, off as a bird)
  function huntCatch(f: FreeSoul, prey: HuntPrey) {
    const frees = f.act.hunt === 'release', owner = f.owner
    const keep = (soul: Soul, x: number, y: number, wild: boolean) => {
      if (frees) { setWild(soul, x, y); return }
      cloud(x, y); sound('puff', null)
      abductions.push({ soul, owner, x, y, t: 0, cage: cageFor(owner) })
      if (wild) soulNews.push({ soul, owner, x, y })
    }
    if ('critter' in prey) {
      const c = prey.critter
      if (c.perch && perchWorld) perchEnd(perchWorld, c.perch)
      critters.splice(critters.indexOf(c), 1)
      keep(newSoul(nextId++, c.soul ?? originOf('horde', 'alive'), c.color, c.bird ?? null), c.x, c.y, true)
    } else if ('target' in prey) {
      const t = prey.target, u = t.data as UndeadState, x = t.x, y = t.y - t.h / 2
      targets.splice(targets.indexOf(t), 1)
      if (askedOfOwner(t)) { takenFoes.set(t.net!, TAKE_WAIT); askFor({ k: 'f', id: t.net! }, x, y, owner); return }
      if (u.perch && perchWorld) perchEnd(perchWorld, u.perch)
      keep(newSoul(nextId++, originOf(soulSpecies(u.look), 'dead', t.soul), u.eye, u.bird!), x, y, true)
    } else if ('soul' in prey) {
      const o = prey.soul
      letGo(o); freed.splice(freed.indexOf(o), 1)
      keep(o.soul, o.x, o.y, false)
    } else if ('mirror' in prey) {
      const m = prey.mirror
      m.asked = 0
      if (frees) { cloud(m.x, m.y); sound('puff', null); netTakes.push({ k: 's', id: m.net, pid: m.pid, r: 1 }) }
      else askFor({ k: 's', id: m.net, pid: m.pid }, m.x, m.y, owner)
    } else if ('cage' in prey) {
      const from = cagedPrey(prey.cage, frees), b = bodyOf(prey.cage)
      if (!from || !b) return
      const [soul] = from.cage.souls.splice(from.i, 1)
      flashCage(from.cage, 'lose')
      keep(soul, b.x, b.y - 90 * b.scale, false)
    } else {
      const b = netBodies.find(o => o.pid === prey.net.pid && o.slot === prey.net.slot), id = netIdFor(prey.net.pid, prey.net.slot)
      if (!b) return
      if (frees) { cloud(b.x, b.y - 90); sound('puff', null); netTakes.push({ k: 'g', id, pid: prey.net.pid, r: 1 }) }
      else askFor({ k: 'g', id, pid: prey.net.pid }, b.x, b.y - 90, owner)
    }
  }
  // against her: out of tune at once, from where it is; the others, it flies at her first
  function soulHinders(f: FreeSoul, her: Body) {
    const kind = hinderOf(f.act, f.soul)
    if (kind === 'none') return
    if (kind !== 'detune') { f.job = { kind, t: 0, side: f.x >= her.x ? 1 : -1 }; return }
    detunes.set(f.owner, { semis: (Math.random() < 0.5 ? -1 : 1) * SOUL_ACT.detune.semis, left: actLerp(SOUL_ACT.detune.time, f.act.force) })
    const m = chordNote(0), v = soulVoice(f)
    out.note(v, m, 0, 0.3, 0.5); out.note(v, m + 1, 0, 0.3, 0.5)
    texts.push({ x: f.x, y: f.y - 20, text: '♭', life: 1, color: '#9aa0a8', size: 20 })
  }
  // a frame of what a soul is off doing; false: done or given up (it flies back to its spot)
  function soulJobStep(f: FreeSoul, her: Body, dt: number): boolean {
    const job = f.job!, E = SOUL_ACT.errand, s = her.scale, fall = falls.get(f.owner)
    job.t += dt
    let speed = Math.max(E.min, f.params.speed * E.speed), time = E.time, to: { x: number; y: number }
    if (job.kind === 'fetch') {
      // (somebody took it first)
      if (!job.item || !pickups.includes(job.item) || !job.item.resting || job.item.noPick > 0) return false
      to = { x: job.item.x, y: job.item.y - SOUL_ACT.fetch.hang }
    } else if (job.kind === 'carry') {
      if (!job.item || !pickups.includes(job.item)) return false
      to = { x: her.x, y: her.y - (SOUL_FLIGHT.head + SOUL_ACT.fetch.drop) * s }; time = SOUL_ACT.fetch.time
    } else if (job.kind === 'step') {
      if (her.grounded || !fall) return false
      to = { x: her.x, y: her.y + 12 }; speed = Math.max(speed, fall.vy + SOUL_ACT.step.chase); time = SOUL_ACT.step.time
    } else if (job.kind === 'hunt') {
      // (its prey left, somebody had it first, or her cages filled up meanwhile: the wait starts again)
      const at = job.prey ? preyAt(job.prey) : null
      if (!at || job.t > SOUL_ACT.hunt.time) { actDone(f.clock, f.act); return false }
      const left = soulErrandStep(f.brain, f, at, f.act.huntSpeed, dt)
      if (Math.random() < dt * 50) sparks.push({ x: f.x, y: f.y, vx: 0, vy: 0, life: 0.3, max: 0.3, color: f.soul.color, size: 2 })
      if (left > SOUL_ACT.hunt.reach) return true
      huntCatch(f, job.prey!)
      const v = soulVoice(f)
      out.note(v, chordNote(0, 24), 0, 0.07, 0.45); out.note(v, chordNote(2, 24), 0.08, 0.1, 0.45)
      burst(f.x, f.y, 10, f.soul.color, 220, 3)
      // the time to its next hunt counts from this catch
      actDone(f.clock, f.act)
      return false
    } else if (job.kind === 'push') to = { x: her.x + (job.side ?? 1) * SOUL_ACT.push.beside * s, y: her.y - 80 * s }
    else if (job.kind === 'bounce') to = { x: her.x, y: her.y - 14 * s }
    else if (job.kind === 'aim') to = { x: her.x + her.face * 60 * s, y: her.y - 150 * s }
    else to = { x: her.x, y: her.y - 170 * s }
    if (job.t > time) return false
    const left = soulErrandStep(f.brain, f, to, speed, dt)
    if (job.kind === 'carry' && job.item) hang(f, job.item)
    // coming at her, it leaves a red trail
    else if (job.kind !== 'fetch' && job.kind !== 'step' && Math.random() < dt * 40) sparks.push({ x: f.x, y: f.y, vx: 0, vy: 0, life: 0.25, max: 0.25, color: '#ff6b5b', size: 2 })
    if (left > E.reach) return true
    // it got there
    const actor = actorOf(f.owner), force = f.act.force, v = soulVoice(f)
    if (job.kind === 'fetch') { job.kind = 'carry'; job.t = 0; if (job.item) hang(f, job.item); out.note(v, chordNote(1, 24), 0, 0.08, 0.35); return true }
    if (job.kind === 'carry') { if (f.act.help === 'friend') f.brought = job.item ?? null; return false }
    if (job.kind === 'step') {
      // whatever her fall was, she leaves upwards
      actor?.push(0, -(actLerp(SOUL_ACT.step.lift, f.act.power) + Math.max(0, fall?.vy ?? 0)))
      if (fall) { fall.air = 0; fall.vy = 0 }
      burst(her.x, her.y, 10, f.soul.color, 180, 3)
      out.note(v, chordNote(0), 0, 0.1, 0.5); out.note(v, chordNote(2), 0.07, 0.14, 0.5)
    } else if (job.kind === 'push') {
      const r = SOUL_ACT.push.r, strength = actLerp(SOUL_ACT.push.strength, force)
      for (const a of blastActors) { const p = explosionImpulse(f.x, f.y, r, strength, a.box); if (p) a.push(p.x, p.y - Math.abs(p.x) * SOUL_ACT.push.up) }
      booms.push({ x: f.x, y: f.y, r: r * 0.5, life: 0.3, color: f.soul.color }); sound('puff', null); burst(f.x, f.y, 14, f.soul.color, 300, 3)
    } else if (job.kind === 'bounce') {
      actor?.push(rand(-1, 1) * SOUL_ACT.bounce.side, -actLerp(SOUL_ACT.bounce.lift, force)); sound('bounce', null); burst(her.x, her.y, 8, f.soul.color, 200, 3)
    } else if (job.kind === 'aim') {
      const T = actLerp(SOUL_ACT.aim.time, force)
      aimSways.set(f.owner, { amp: actLerp(SOUL_ACT.aim.deg, force) * DEG, left: T, total: T, seed: rand(0, Math.PI * 2) })
      burst(f.x, f.y, 6, f.soul.color, 160, 2); out.note(v, chordNote(0, 25), 0, 0.12, 0.45)
    } else {
      // a peck: a knock away from it, and her item does not answer for a moment
      const dir = f.x >= her.x ? -1 : 1, p = actLerp(SOUL_ACT.peck.push, force)
      actor?.push(dir * p, -p * 0.6); locks.set(f.owner, Math.max(locks.get(f.owner) ?? 0, actLerp(SOUL_ACT.peck.lock, force)))
      sound('bite', null); burst(f.x, f.y, 8, '#ff6b5b', 200, 3)
    }
    return false
  }
  // a frame of a soul at its spot: its clock, and its help as soon as there is something to do
  function soulActs(f: FreeSoul, her: Body, dt: number, onBeat: boolean) {
    // now and then, as its clock comes round, the real song of its bird
    if (songDue(f.clock, f.act, soulClock - f.sang, dt)) {
      f.sang = soulClock; songs.push({ bird: f.bird, x: f.x, y: f.y })
      texts.push({ x: f.x, y: f.y - 20, text: '♪', life: 1.2, color: f.soul.color, size: 18 })
    }
    if (actClockStep(f.clock, f.act, f.soul, dt)) { soulHinders(f, her); return }
    // a friend breaks her fall whatever its clock says, every few seconds
    if (f.act.help === 'friend' && soulClock - f.stepped >= SOUL_ACT.step.again && soulSteps(f, her)) { f.stepped = soulClock; f.acts++; return }
    if (!f.clock.ready) return
    const help = (h: SoulHelp): boolean => h === 'sing' ? soulSings(f, false) : h === 'beat' ? onBeat && soulSings(f, true) : h === 'fetch' ? soulFetches(f, her) : h === 'warn' ? soulWarns(f, her) : h === 'step' ? soulSteps(f, her) : h === 'hunt' ? soulHunts(f) : h === 'friend' ? FRIEND_ORDER.some(help) : false
    const did = help(f.act.help)
    if (did) { actDone(f.clock, f.act); f.acts++ }
  }

  // a soul out of a cage (or with no cage to go to): it flies free with `owner` from (x, y)
  function flyFree(soul: Soul, owner: string, x: number, y: number) {
    // how it flies and what it does are its entry's in the library (the class of its family, or a rare one's own);
    // a Beija-flor-dourado hunts the way its flower said (soul.act)
    const entry = entryOf(soul), params = entryFollowParams(entry), act = { ...entryActParams(entry), ...soul.act }, brain = createSoulBrain(x, y, params)
    // it pops out, down and to one side
    brain.vx = rand(-160, 160); brain.vy = rand(80, 180)
    freed.push({ soul, owner, x, y, face: brain.vx >= 0 ? 1 : -1, t: 0, brain, params, roam: newSoulRoam(params), poopIn: poopWait(act.poopEvery, Math.random, true), recallIn: null, away: null, act, clock: newActClock(act), job: null, acts: 0, warned: null, bird: entry.bird, sang: -Infinity, stepped: -Infinity, brought: null })
  }

  // the zombies of a Casa de ópera (lib/pigchicken/opera.ts): what each goes after, whom it bites, what becomes of the
  // person it was and the notes that reach it. Every answer is for its own zombies only (null, false: the usual)
  let zombieRules: ZombieRules | null = null
  const env = (groundY: number, playerX: number, playerY: number, bounds?: { l: number; r: number }): EnemyEnv => ({
    playerX, playerY, groundY, viewL: bounds?.l ?? view.l, viewR: bounds?.r ?? view.r,
    // online: the other browsers' chickens count too (the nearest one is chased)
    nearest: netBodies.length ? (x: number, y: number) => {
      let best = { x: playerX, y: playerY }, dist = Math.hypot(playerX - x, playerY - y)
      for (const b of netBodies) { const d = Math.hypot(b.x - x, b.y - y); if (d < dist) { dist = d; best = b } }
      return best
    } : undefined,
    // whoever hunts someone in another room goes by the house's door
    way: (t, x, y) => doors.way(t, x, y, [{ x: playerX, y: playerY, room: shotRooms.get('p1')?.id }, ...netBodies], houseRooms),
    hold: t => doors.hold(t, houseRooms),
    prey: zombieRules ? t => zombieRules!.prey(t) : undefined,
    onBite: (t, at) => {
      if (at && zombieRules?.bite(t, at)) { enemyEffects.spill(BLOOD, { share: ZOMBIE_BITE.damage / 100, dir: t.face, down: false }, at.x - t.face * 12, at.y - 92); sound('bite', null); return }
      const px = at?.x ?? playerX, py = at?.y ?? playerY
      // (a parry stops the teeth)
      if (px === playerX && py === playerY && parriesFrom('p1', t.x, t.y - t.h * 0.6)) return
      // the bitten one is this browser's chicken: it counts here
      if (px === playerX && py === playerY) { kills.bites++; if (!isBaby('p1')) groove.hit('p1'); hurtSelf?.(ZOMBIE_BITE.damage, t.x, { x: t.face * ZOMBIE_PUSH.x, y: -ZOMBIE_PUSH.y }); struck.set('p1', { x: px - t.face * 20, y: py - 80, more: BITE_PLUMES }) }
      addText(px, py - 150, tr('mordida!'), '#ff6b5b'); burst(px - t.face * 20, py - 80, 4, '#fff1cf', 180, 2); sound('bite', null)
    },
  })

  return {
    setNoteRemoteBoxes(boxes: BlastBox[]) { noteRemoteBoxes = boxes },
    setBlastActors(actors: Actor[]) { blastActors = actors },
    /** The barra de música of a player here, and what fills and empties it (Personagem → Barra de música). */
    groove: (id: string) => groove.of(id),
    /** The fields of the players here in the Refrão, where the notes go back, and the notes just sent back by each. */
    chorusFields: () => blastActors.flatMap(o => { const f = fieldOf(o); return f ? [{ ...f, hits: fieldHits.filter(h => h.id === o.id) }] : [] }),
    grooveHit(id: string) { if (!isBaby(id)) groove.hit(id) },
    setGrooveRules(r: GrooveRules) { groove.rules = r },
    /** What damage to this browser's own player does (its health, lib/chicken/engine.ts): a zombie's bite, which also
     *  pushes her a little (px/s). */
    setHurt(fn: ((amount: number, fromX: number, push: { x: number; y: number }) => void) | null) { hurtSelf = fn },
    // Configurações do Pátio → Dano entre jogadores
    setPvp(on: boolean) { pvp = on },
    setZombieRules(rules: ZombieRules | null) { zombieRules = rules },
    setNoteCatcher(fn: NoteCatcher | null) { catcher = fn },
    /** A zombie of a known body at a place (its id). */
    spawnZombieBody: (x: number, y: number, body: HordeBody, face: number) => spawnZombieBody(targets, x, y, body, face),
    /** An enemy leaves the world without dying. */
    dropTarget(id: number, withPuff = false) {
      const i = targets.findIndex(t => t.id === id)
      if (i < 0) return
      if (withPuff) cloud(targets[i].x, targets[i].y - targets[i].h / 2)
      targets.splice(i, 1)
    },
    /** who does not hurt whom, nor hunts whose souls: two players here, and a player here with another browser's */
    setAllies(local: (a: string, b: string) => boolean, net: (local: string, pid: number) => boolean = () => false) { allied = local; alliedNet = net },
    /** The Filhotes the notes can reach: each note that does fills a share of its music bar. */
    setBabies(list: { by?: string; box: BlastBox; fill: () => void }[]) { babies = list },
    /** Whether the local player `id` is a Filhote (what it can carry and do). */
    isBaby: (id: string) => isBaby(id),
    setBaby(id: string, on: boolean) { if (on) babyHere.add(id); else babyHere.delete(id) },
    /** Which of the Filhote's limits are on (Personagem → Filhote). */
    setBabyRules(rules: Partial<BabyRules>) { babyRules = { ...BABY_RULES, ...rules } },
    /** The active player becomes a Filhote: every item and Gaiola she had falls around her, up to `spread` px away. */
    dropAll(spread: number) {
      standUp()
      stopBeam(); peck = null; peckPrep = 0; swing = null; heavyItem = null; heavyT = 0; consumption = null; reloadT = 0; chargeT = 0; burstLeft = 0
      const at = lastBody ?? { x: 0, y: floorY }
      const fling = (o: Owned) => dropItem({ id: nextId++, owned: o, x: at.x + rand(-spread, spread), y: at.y - 40, vy: -rand(260, 460), resting: false, noPick: 1 })
      inv.splice(0).forEach(fling); cur = 0
      for (const o of cages.splice(0)) { o.cage!.enterT = Infinity; fling(o) }
      burstPiks(at)
    },
    setCatchables(list: Catchable[]) { catchables = list },
    /** a little cloud where something left (another browser's chick that is no longer there) */
    puff(x: number, y: number) { cloud(x, y) },
    /** what the Pátio's own things say and sound like (the Quadra's goals, the ball) */
    say(x: number, y: number, text: string, color: string, n = 0) { addText(x, y, text, color); if (n) burst(x, y, n, color, 260, 4) },
    hear(kind: WeaponSound) { sound(kind, null) },
    setPerchWorld(w: PerchWorld | null) { perchWorld = w },
    setSoulAir(air: SoulAir | null) { soulAir = air },
    // Local players: each one has their own items, aim, cooldowns and swing (a loadout); the world (targets,
    // enemies, shots, pickups, music) is shared. use(id) makes that player's loadout the current one; the
    // first one in use is 'p1'. Every getter and step() below act on the current loadout.
    use(id: string) { useLoadout(id) },
    get player() { return active },
    // this player's Gaiolas (lib/pigchicken/cages.ts): the first one is in front. capturedSouls: the souls in all of
    // them; bagOfSouls: the ones in the cage in front (the last one caught on top; none without a cage); cageDeny:
    // how much of the shake of a catch that did not fit is left (1 right then, 0 at rest)
    get cages() { return cages as readonly Owned[] },
    // ---------- Piks (lib/pigchicken/piks.ts) ----------
    /** the active player's Piks, and her purse (its bag: null until her first ones) */
    get piks() { return purseOf(active).piks },
    get purse() { return purseOf(active) as Readonly<Purse> },
    purseOf(id: string) { return purseOf(id) as Readonly<Purse> },
    /** what was picked and is seen flying to a bag (it already counts) */
    pikFlights: pikFlights as readonly PikFlight[],
    /** a reward of `amount` Piks jumps out of (x, top) as piles that fall around it (room: the house it is in) */
    /** what a zombie and an alien leave when beaten in this Pátio */
    setEnemyPiks(v: EnemyPiks) { enemyPiks = cleanEnemyPiks(v) },
    payPiks(x: number, top: number, amount: number, room: string | null = null) { popPiks(x, top, cleanPiks(amount, 0), room) },
    /** `amount` Piks straight into the active player's bag (a prize with no place in the world to jump out of) */
    grantPiks(amount: number) {
      const got = addPiks(purseOf(active), cleanPiks(amount, 0, 999999))
      if (got && lastBody) { pikFlights.push({ owner: active, x: lastBody.x, y: lastBody.y - 60, t: 0, value: got, seed: Math.random() * 6.283 }); addText(lastBody.x, lastBody.y - 150, `+${got} Piks`, '#8fe07a'); sound('piks', null) }
      return got
    },
    // ovos de ouro straight into the current player's cesto (a chickenchess match won at a Mesa), seen flying from her
    grantEggs(amount: number) {
      const got = addEggs(purseOf(active), cleanPiks(amount, 0, EGGS_MAX))
      if (got && lastBody) { pikFlights.push({ owner: active, x: lastBody.x, y: lastBody.y - 60, t: 0, value: got, seed: Math.random() * 6.283, egg: true }); addText(lastBody.x, lastBody.y - 120, `+${got} ${got === 1 ? tr('ovo de ouro') : tr('ovos de ouro')}`, '#ffd34a'); sound('egg', null) }
      return got
    },
    cagesOf(id: string) { return cagesOf(id) as readonly Owned[] },
    get capturedSouls() { return cageSouls(cages) },
    /** what her souls count as for a Baú de Merecimento (a Beija-flor-dourado is worth many) */
    get soulsWorth() { return cageWorth(cages) },
    /** the active player's last soul leaves her Gaiolas for her team's Ninho (components/pigchicken/soul-match-play.ts);
     * null: she has none */
    bankSoul(): Soul | null {
      const from = cagedPrey(active, false)
      if (!from) return null
      const [soul] = from.cage.souls.splice(from.i, 1)
      flashCage(from.cage, 'lose')
      return soul
    },
    /** the active player's Gaiolas lose every soul (a match begins) */
    emptyCages() { for (const o of cagesOf(active)) if (o.cage?.souls.length) { o.cage.souls.length = 0; flashCage(o.cage, 'lose') } },
    get bagOfSouls() { return cages[0]?.cage?.souls ?? NO_SOULS },
    get cageDeny() { return cageDeny / CAGE_DENY },
    // the next cage comes to the front (the bind), or the one at `i` swaps places with the one in front (a press on it)
    rotateCages(i?: number) {
      const ok = i === undefined ? cycleCages(cages) : bringFront(cages, i)
      if (ok) sound('equip', cages[0].item)
      return ok
    },
    // every player's souls flying to their Gaiolas (lib/pigchicken/souls.ts), the birds a Passaguá without a Gaiola
    // scared off, on their way, and the chicks let out of a cage, for the screen to take (splice) into the flock
    get abductions() { return abductions as readonly Abduction[] },
    get scares() { return scares as readonly Scare[] },
    chickReleases,
    // the souls caught from the wild, to be taken (spliced) by whoever keeps the library; (x, y): where, in world px
    soulNews,
    // the library's sheets changed: the souls flying free take the numbers their entries have now
    refreshSouls() { for (const f of freed) { const e = entryOf(f.soul); f.params = entryFollowParams(e); f.act = entryActParams(e); f.bird = e.bird } },
    // the souls out of the bags, every player's (lib/pigchicken/soul-follow.ts), and how many are this player's
    get freedSouls() { return freed as readonly FreeSoul[] },
    // the droppings falling, the stains they left on the chickens and the marks on the floor (lib/pigchicken/poop.ts)
    get poops() { return poops as readonly Poop[] },
    get poopStains() { return poopStains as readonly { x: number; y: number; left: number }[] },
    get poopMarks() { return poopMarks as readonly { x: number; y: number; left: number }[] },
    get looseSouls() { let n = 0; for (const f of freed) if (f.owner === active) n++; return n },
    // lets the soul on top of this player's cage in front out at `from` (world px: where that cage is); it flies with
    // them. A chick ("alma pintinho") is a chick again: it goes to chickReleases, for the screen's flock
    releaseSoul(from: { x: number; y: number }) {
      const cage = cages[0]?.cage, soul = cage?.souls.pop()
      if (!cage || !soul) return null
      flashCage(cage, 'lose'); lastRelease.set(active, soulClock)
      sound('puff', null)
      if (soul.species === 'chick') chickReleases.push({ soul, owner: active, x: from.x, y: from.y })
      else flyFree(soul, active, from.x, from.y)
      return soul
    },
    // Callback: the souls of this player's flying free go back to their Gaiolas (the one in front first), one every
    // CALLBACK_GAP, the one nearest to them first; only as many as still fit. Returns how many were called.
    callSouls() {
      if (soulClock - (lastRelease.get(active) ?? -Infinity) < CALLBACK_GUARD) return 0
      const mine = freed.filter(f => f.owner === active && f.recallIn === null && f.away === null && !f.portal)
      const her = lastBody ? { x: lastBody.x, y: lastBody.y - 90 * lastBody.scale } : null
      if (her) mine.sort((a, b) => Math.hypot(a.x - her.x, a.y - her.y) - Math.hypot(b.x - her.x, b.y - her.y))
      let room = cageRoomLeft()
      for (const f of freed) if (f.owner === active && f.recallIn !== null) room--
      const called = mine.slice(0, Math.max(0, room))
      if (mine.length && !called.length) denyCatch()
      called.forEach((f, i) => { f.recallIn = i * CALLBACK_GAP })
      return called.length
    },
    // a local player left: their souls fly away and their Gaiolas fall where they were, with what is in them
    /** the house that player is inside of (null: outside): what she fires and throws stays in its room */
    setPlayerRoom(id: string, room: ShotRoom | null) { if (room) shotRooms.set(id, room); else shotRooms.delete(id) },
    /** the houses' rooms, by house: what lies in one that is gone (or no longer one to go into) lies outside again */
    setHouseRooms(rooms: ReadonlyMap<string, ShotRoom>) {
      houseRooms = rooms
      for (const p of pickups) if (p.room && !rooms.has(p.room)) { delete p.room; p.resting = false }
    },
    drop(id: string) {
      if (id === active) return
      const l = loadouts.get(id)
      if (l?.seated && l.seated.seat.by === id) l.seated.seat.by = null
      seatNear.delete(id)
      if (l) for (const o of l.cages) {
        o.cage!.enterT = Infinity
        dropItem({ id: nextId++, owned: o, x: (l.lastBody?.x ?? 0) + rand(-50, 50), y: (l.lastBody?.y ?? floorY) - 40, vy: -220, resting: false, noPick: 0.6 }, shotRooms.get(id)?.id ?? null)
      }
      // (their Piks stay where they were, as one pile)
      const left = purses.get(id)
      if (left && left.piks > 0) dropItem({ id: nextId++, owned: pikPile(left.piks), x: l?.lastBody?.x ?? 0, y: (l?.lastBody?.y ?? floorY) - 40, vy: -220, resting: false, noPick: 0.6 }, shotRooms.get(id)?.id ?? null)
      if (left && left.eggs > 0) dropItem({ id: nextId++, owned: eggPile(left.eggs), x: (l?.lastBody?.x ?? 0) + 24, y: (l?.lastBody?.y ?? floorY) - 40, vy: -220, resting: false, noPick: 0.6 }, shotRooms.get(id)?.id ?? null)
      purses.delete(id)
      loadouts.delete(id); guards.delete(id); fences.delete(id); knocks.delete(id); parryZones.delete(id); falls.delete(id); aimSways.delete(id); detunes.delete(id); locks.delete(id); shotRooms.delete(id)
      // (her spinning notes go with her)
      hangBalls.delete(id); scaleFans.delete(id); glissFloats.delete(id); scaleOffsets.delete(id); strumUps.delete(id); strumRings.delete(id); cutRing(id); ringChords.delete(id); dragCells.delete(id); picks.delete(id); endSustain(id, true)
      for (const f of freed) if (f.owner === id && f.away === null) { letGo(f); f.away = 0 }
    },
    // the players in a portal this frame (by player; world px), for their souls flying free
    setSoulPortals(list: ReadonlyMap<string, SoulPortal>) { soulPortals.clear(); list.forEach((t, id) => soulPortals.set(id, t)) },
    // Leaving this Pátio for another: what each local player takes along. Everything else of this world stays behind.
    exportCarry(): WorldCarry {
      loadouts.set(active, save())
      const out: WorldCarry = {}
      loadouts.forEach((l, id) => {
        // her Gaiolas go as they hang (the first one in front), each with its souls. The souls on their way to one are
        // in it (the one that kept their place, else another of hers with room); with no room left they fly free
        const kept = l.cages.map(o => ({ item: o.item, cap: o.cage!.cap, souls: o.cage!.souls.slice() }))
        const loose = freed.filter(f => f.owner === id && f.away === null).map(f => f.soul)
        for (const a of abductions) {
          if (a.owner !== id) continue
          const at = l.cages.findIndex(o => o.cage === a.cage)
          const to = at >= 0 && kept[at].souls.length < kept[at].cap ? kept[at] : kept.find(k => k.souls.length < k.cap)
          if (to) to.souls.push(a.soul); else loose.push(a.soul)
        }
        out[id] = {
          // a hammer still on its way back is in her wing again; the specials are ready (the next world's clock is new)
          // (the Boomerangs and a deck's cards too; the deck goes on from the card it was at)
          // (and a Vuvuzela keeps its Desafinação de fábrica)
          inv: l.inv.map(({ item, ammo, durability, refill, group, scale, next, tune }) => ({ item, ammo, durability, refill, group, scale, ...(next !== undefined ? { next } : {}), ...(tune !== undefined ? { tune } : {}) })),
          cur: l.cur, cages: kept, loose,
          // her Piks go along (the ones still flying to the bag already count)
          ...(purses.get(id)?.piks ? { piks: purses.get(id)!.piks } : {}),
          // and her cesto de ovos
          ...(purses.get(id)?.eggs ? { eggs: purses.get(id)!.eggs } : {}),
        }
      })
      return out
    },
    // Arriving from another Pátio (a new world: call it before the first step). The souls that were flying free wait
    // unseen until their owner comes out of the portal, and come out with them.
    importCarry(carry: WorldCarry) {
      for (const [id, c] of Object.entries(carry)) {
        const hung = c.cages.slice(0, CAGES_MAX).map(k => { const o = fresh(k.item, k.cap); o.cage!.souls.push(...k.souls.slice(0, o.cage!.cap)); return o })
        const l: Loadout = { ...blank(), inv: c.inv.map(o => ({ ...o })), cur: Math.max(0, Math.min(c.cur, c.inv.length)), cages: hung }
        if (id === active) { inv.splice(0, inv.length, ...l.inv); cur = l.cur; cages = l.cages } else loadouts.set(id, l)
        // (the bag hangs already: it does not come in swinging again)
        if (c.piks) { const q = purseOf(id); addPiks(q, cleanPiks(c.piks, 0, 999999)); q.flash = 0; if (q.bag) q.bag.enterT = Infinity }
        if (c.eggs) { const q = purseOf(id); addEggs(q, cleanPiks(c.eggs, 0, EGGS_MAX)); q.eggFlash = 0; if (q.basket) q.basket.enterT = Infinity }
        for (const soul of [...c.cages.flatMap(k => k.souls), ...c.loose]) nextId = Math.max(nextId, soul.id + 1)
        for (const soul of c.loose) {
          const entry = entryOf(soul), params = entryFollowParams(entry), act = { ...entryActParams(entry), ...soul.act }
          freed.push({ soul, owner: id, x: 0, y: 0, face: 1, t: 0, brain: createSoulBrain(0, 0, params), params, roam: newSoulRoam(params), poopIn: poopWait(act.poopEvery, Math.random, true), recallIn: null, away: null, act, clock: newActClock(act), job: null, acts: 0, warned: null, bird: entry.bird, sang: -Infinity, stepped: -Infinity, brought: null, portal: { x: 0, y: 0 }, k: 0 })
        }
      }
    },
    // the slots shown (her items plus the empty one while there is room) and the one she holds
    get inventory() { return shown() },
    // each shown slot's group (the empty slot counts as the last group)
    get inventoryGroups(): ItemGroup[] { return shown().map(o => o ? groupOf(o) : 2) },
    // the Pátio's inventory limit (Configurações do Pátio): items already carried past it stay, no new ones fit
    get inventoryLimit() { return limit },
    /** how many notes a nota de defesa holds here (Configurações do Pátio) */
    setNoteLoad(n: number) { noteLoad = n },
    /** what the notas de ataque and de defesa do to a barra de música here (Configurações do Pátio) */
    setNoteForces(f: NoteForces) { forces = f },
    setInventoryLimit(n: number) { limit = clampInventoryLimit(n) },
    get current() { return cur },
    get held() { return held() },
    /** What a local player has in hand. */
    /** How many times the players of this browser fired a weapon (not an instrument). */
    get gunShots() { return gunShots },
    /** Whether a player has an instrument in the hand. */
    playing(id: string) { const it = this.holding(id); return !!it && items[it].instrument },
    holding: (id: string): ItemId | null => (id === active ? held() : loadouts.get(id)?.inv[loadouts.get(id)!.cur])?.item ?? null,
    get reloading() { return reloadShown(def()) },
    // 1..0: the reticle's shake after Atirar was pressed while reloading (it fades out)
    get fireDeny() { return fireDeny / FIRE_DENY },
    get kick() { return kick },
    get swing() { return swing },
    // the live Golpe desenhado held now: how loud its air is (0..1, from the tip's speed) and whether its blade glows
    get liveSweep() { return swing?.live?.held ? { level: swing.live.level, glow: swing.glow ?? null, gain: !swing.wing && def().conducts ? BATON_AIR : 1 } : null },
    // a flick's blow can start now (Golpe a cada flick): no drawn move still going and no Intervalo holding the next
    get drawnReady() { return meleeCool <= 0 && canSwing(!held()) && !(swing?.path && swing.t < pathEnd(swing.path)) },
    // Atirar goes before the Golpe being held (what is drawn meanwhile is no blow)
    get fireFirst() { return !!fireFirst },
    // how far a Golpe desenhado reaches now (the held item's, or the empty hand's): the wing plus the item
    drawnReach(scale: number) {
      const h = held(), d = h ? items[h.item] : bareDef()
      return d.meleeRange + (h ? d.length * scale : 0)
    },
    // the reach of the next Golpe (the held item's, or the empty hand's blow) when its point-and-click is on (right
    // button, Itens → Golpe): a click farther than this also walks her toward the clicked point; null: off
    pointClickReach(scale: number) {
      const h = held(), d = h ? items[h.item] : bareDef()
      if (!d.pointClick || seated) return null
      const order = d.combo.length ? d.combo : DEFAULT_COMBO
      const step = order[Math.max(0, nextCombo(lastStrong ? -1 : swingCombo, swingGap, d.comboWindow, order.length)) % order.length]
      return d.meleeRange * step.reach + (h ? d.length * scale * step.reach : 0)
    },
    get puffs() { return puffs as readonly Puff[] },
    get parryZones() { return [...parryZones.values()] },
    // a damaging note or projectile at (x, y), radius r: a peck defending there cancels it in a little cloud
    parry(x: number, y: number, r = 0, color = '#f4f1ea') { return parryAt(x, y, r, color) },
    // note shots: fire one (a note spawner), what happened to them this frame, which note a rebate plays
    fireNoteShot(n: Omit<NoteShot, 'id' | 'state' | 't'>) { const shot: NoteShot = { ...n, id: nextId++, state: 'incoming', t: 0 }; noteShots.push(shot); return shot },
    get noteShots() { return noteShots as readonly NoteShot[] },
    get noteEvents() { return noteEvents },
    // the ambience a note is rebated in (the stage's fan, the zone): its base note, its scale, the note's rule, the combo
    setNoteEnv(fn: NoteEnvFn | null) { noteEnv = fn },
    // what a point of the map plays (its Zonas sonoras and Faixas fixas); the stage's ambience wins over it
    setPlaceEnv(fn: PlaceEnvFn | null) { placeEnv = fn },
    // what the Zona at a point does to the bodies there: gravity for what falls and flies, x-ray for the canvas
    setZoneEffects(fn: ((x: number, y: number) => ZoneEffects) | null) { zoneFx = fn },
    // the weather (lib/pigchicken/weather.ts, components/pigchicken/weather-play.ts): what blows on the things here
    setAir(hooks: AirHooks | null) { air = hooks },
    // a lightning falls on (x, y): its bolt and, on an enemy or a dummy of this browser, the damage and the shock
    skyStrike(x: number, y: number, t: Target | null, damage: number) {
      bolts.push({ x1: x + rand(-120, 120), y1: y - 1300, x2: x, y2: y, t: 0, life: BOLT_LIFE_SPECIAL, seed: Math.random() * 1000, special: true, sky: true })
      if (t && !t.mirror) shockTarget(t, 1.6, SHOCK_POWER.special, 0, damage)
    },
    // the rain on an enemy: a little damage, or a note's harmony
    rainHit(t: Target, damage: number) { if (!t.mirror && shockable(t)) hitTarget(t, damage, 0, t.x, t.y - t.h) },
    rainNote(t: Target, note: NoteInfo) { if (!t.mirror && shockable(t)) harmonize(t, 4, 0, t.x, t.y - t.h, note, 0) },
    // the hail breaks notes in the air: each one out in it has `chance` this frame
    breakNotes(chance: number, open: (x: number, y: number) => boolean) {
      let n = 0
      for (let i = noteShots.length - 1; i >= 0; i--) {
        const s = noteShots[i]
        if (s.state === 'missed' || Math.random() >= chance || !open(s.x, s.y)) continue
        if (s.state === 'incoming') noteEvents.push({ kind: 'parry', shot: s, player: '' })
        burst(s.x, s.y, 7, s.color, 190, 3); noteShots.splice(i, 1); n++
      }
      for (let i = bullets.length - 1; i >= 0; i--) {
        const b = bullets[i]
        if (!b.note || b.room || b.orbit || b.float || b.hold?.on || Math.random() >= chance || !open(b.x, b.y)) continue
        burst(b.x, b.y, 7, b.note.color, 190, 3); bullets.splice(i, 1); n++
      }
      return n
    },
    // a golden egg of the rain of eggs, lying where it fell
    dropGoldEgg(x: number, y: number) { dropItem({ id: nextId++, owned: eggPile(1), x, y, vy: 0, resting: false, noPick: 0.3 }, null) },
    zoneEffectsAt(x: number, y: number): ZoneEffects { return zoneFx?.(x, y) ?? NO_EFFECTS },
    // the walls of the zones with life (zone-life.ts)
    setZoneWalls(fn: ZoneWallsFn | null) { zoneWalls = fn },
    // the Grade de blocos: what the notes, the shots, the blasts and the shocks do to its blocks
    setMine(hooks: MineHooks | null) { mine = hooks },
    // the bomb of a block going off: the blast everyone sees, hears and is pushed by, which hurts the enemies in it
    boom(x: number, y: number, r: number, damage: number, push: number) {
      mineQuiet = true
      try { explode(x, y, r, damage); blastPush(x, y, r, push, damage) } finally { mineQuiet = false }
    },
    // a song is playing (the undead wait for it to end before leaving); the birds of the place (null: the zone's)
    setPlaying(on: boolean) { playing = on },
    setZoneBirds(list: BirdId[] | null) { zoneBirds = list?.length ? list : null },
    get undead() { return targets.filter(t => t.kind === 'undead' && t.deadT <= 0) },
    // one note leaves the world: whoever it reached swallowed it (an Entity's part or echo, lib/pigchicken/entity.ts)
    takeNoteShot(id: number) { const i = noteShots.findIndex(n => n.id === id); if (i >= 0) noteShots.splice(i, 1) },
    clearNoteShots(source?: string) { for (let i = noteShots.length - 1; i >= 0; i--) if (!source || noteShots[i].source === source) noteShots.splice(i, 1) },
    get peck(): PeckPose | null {
      if (held()) return null
      if (peck) return peckPose(peck)
      return peckPrep > 0 ? { angle: aimAngle, pull: items.peck.peckPull * Math.min(1, peckPrep / 0.12), reach: items.peck.meleeRange, thrust: 0 } : null
    },
    // the Bicada's hit area while the beak is out (the Hit-boxes layer): aim, reach, cone and whether it has landed
    get peckZone() { return peck && !held() ? { angle: peck.angle, reach: peck.reach, arc: Math.min(160, Math.max(0, items.peck.meleeArc)) * DEG, hit: peck.hit } : null },
    // the item she stands on that grab would take (drawn with a blue outline)
    get hover() { return hover },
    // whether the active player may take this item from the ground now (not theirs yet, in their room, not just dropped): a bot's choice
    takeable(p: Pickup) { return canTake(p) },
    get hoverOwned() { return hoverOwned },
    // grab on the hovered item swaps (inventory full) instead of taking it into a free slot
    get hoverSwaps() { return hover && isMoney(hover.owned.item) ? false : hover?.owned.cage ? cages.length >= CAGES_MAX : !(hover ? roomFor(hover.owned.item) : room()) && !inv.some(o => o.item === hover?.owned.item) },
    // the strong blow being charged with the staff in the wing: whether it is armed and how full the charge is (0..1)
    // the class of the body it last stepped (Pig's and Ken's items have their own Pontos)
    get species() { return lastBody?.species },
    get heavyCharging() { return !!heavyItem && heavyItem === (held() ?? BARE) },
    /** the Espada de esgrima: how far her parry is (0..1; null: none up), whether the answer to one is open and how
     *  fast she walks (× her speed) while she stands on guard */
    get parryPose() { return parryProgress(fences.get(active)) },
    /** the Baquetas: s since her last knock (null: at rest); the strokes of the knocks; and who takes one for a game (it
     *  answers whether it plays its own sound) */
    get stickTap() { return knocks.get(active) ?? null },
    stickTaps,
    onStickTap(fn: ((who: string) => boolean) | null) { tapTaken = fn },
    get riposte() { return (fences.get(active)?.riposte ?? 0) > 0 },
    get footwork() { return heavyItem && heavyItem === held() && def().fencing ? def().guardSpeed : 1 },
    get heavyCharge() { return heavyItem && heavyItem === (held() ?? BARE) ? staffShare(def()) : 0 },
    // the lightning weapons (lib/pigchicken/shock.ts): the bolts showing, the staffs thrown that are coming back,
    // how bright the sky is from a special (0..1) and where a throw that comes back would fly if let go now
    bolts, flights,
    // the Corrente-gancho (lib/pigchicken/grapple.ts): its hooks out in the world, where it would latch if thrown now
    // (the orange dot), and the angle of the chain spinning in her hand while Atirar charges
    get hooks() { return hooks as readonly Hook[] },
    predictHook,
    get hookSpin() { return spins.get(active) ?? 0 },
    get hookSpinning() { return !!heavyItem && heavyItem === held() && def().grapple },
    // the cards of the decks out in the world (lib/pigchicken/cards.ts)
    get cards() { return cards as readonly Card[] },
    // the card a deck throws next (its place in CARD_RANKS), or null: not a deck, or all its cards are away
    nextCard(o: Owned) { return items[o.item]?.deck ? deckNext(o, items[o.item]) : null },
    // how many of an item that comes back are in her wings now (the Boomerang: one in each)
    inHand(o: Owned) { const d = items[o.item]; return d?.returnThrow ? Math.max(0, awayMax(d) - (o.out ?? 0)) : 1 },
    get skyFlash() { return skyFlash },
    predictReturn,
    // an item's special: null when it has none, else how full it is (1 = ready, the next blow that hits is one)
    special(o: Owned) {
      const d = items[o.item]
      return d.specialCooldown > 0 && d.specialRange > 0 ? Math.max(0, Math.min(1, 1 - ((o.specialAt ?? 0) - clock) / d.specialCooldown)) : null
    },
    get throwCharge() { return throwT > 0 ? Math.min(1, throwT / Math.max(0.05, def().throwCharge)) : 0 },
    get aimAngle() { return aimAngle },
    // the angle the instrument's scale is aimed at, from her shoulder (the note under the aim)
    get noteAngle() { return noteAngle() },
    // how far the scale's angle (shoulder → reticle) is from the item's (muzzle → reticle), for the active player
    setScaleAimOffset(rad: number) { if (Number.isFinite(rad) && rad !== 0) scaleOffsets.set(active, Math.atan2(Math.sin(rad), Math.cos(rad))); else scaleOffsets.delete(active) },
    // what a soul's mischief does to this player right now (lib/pigchicken/soul-acts.ts): how far it turns their aim
    // (radians: the screen adds it to the aim it gives the step) and how far off their notes play (semitones)
    get aimSkew() { const j = aimSways.get(active); if (!j) return 0; return j.amp * (j.left / j.total) * Math.sin((j.total - j.left) * SOUL_ACT.aim.rate + j.seed) },
    get detune() { return detuneNow() },
    // the aim's reach (0..1) for the current player, set by the page before step; the loudness it gives the held item
    // (kind: what that reach is: the pointer's place, a stick's push or nothing; the Cordas soltas read it)
    // where this player's scale drawing is in the world (her shoulder) and its radius: the Aim Assist's cells
    setScaleFan(fan: { x: number; y: number; r: number } | null) { if (fan && [fan.x, fan.y, fan.r].every(Number.isFinite)) scaleFans.set(active, { ...fan }); else scaleFans.delete(active) },
    setAimReach(r: number, kind: AimKind = 'none') { aimReach = Number.isFinite(r) ? Math.max(0, Math.min(1, r)) : 1; aimKind = kind },
    // the Cordas soltas for the current player: where along the strings her aim is (the aim's reach) and how long
    // ago string `i` was plucked (s; Infinity: not yet)
    get stringReach() { return stringReach() },
    /** Her hands over the Cordas soltas for this player's next frames ([front, back]; null: one hand, the aim itself). */
    setStringHands(hands: (StringAim | null)[] | null) { stringAims = hands },
    /** The Bateria: what the page read this frame (the sticks' places on the chart, the clicks, each piece's shortcuts). */
    setDrumInput(input: DrumInput | null) { kit.input = input },
    /** The Bateria's drawing: the sticks on the chart, how long ago and how hard a piece was hit, the Chimbal's pedal. */
    get drumSticks() { return kit.st.sticks.map(s => (s.live ? { x: s.x, y: s.y } : null)) },
    drumPulse(piece: DrumPiece) { const s = kit.struck.get(piece); return s ? { age: kit.t - s.at, vel: s.vel } : null },
    get hatOpen() { return kit.st.open },
    /** The knocks between the pieces still showing: where on the chart and how long ago (s). */
    get drumKnocks() { return kit.knocks.filter(k => kit.t - k.at < 0.4).map(k => ({ x: k.x, y: k.y, age: kit.t - k.at })) },
    /** The same pulse for the kit in the world: of whoever sits at that Bateria (null: nobody, or never hit). */
    seatPulse(seat: Seat, piece: DrumPiece) {
      const k = seat.by === null ? null : seat.by === active ? kit : loadouts.get(seat.by)?.kit
      const s = k?.struck.get(piece)
      return k && s ? { age: k.t - s.at, vel: s.vel } : null
    },
    /** Where each hand is over the strings now: its angle and its place along the radius (null: off the strings). */
    get stringHands() { return handAims().map(a => a ? { angle: a.angle, r: stringReachOf(a.kind, a.reach, a.sharp) } : null) },
    stringAge(i: number) { const at = harp.plucked.get(i); return at === undefined ? Infinity : harp.t - at },
    /** The Estrela for this player: the cell each hand is on (-1: none), how long ago cell `i` was played (s), the
     * dynamic now and the cells Correr's run keeps (to show them). A hand points at its cell even without playing. */
    get starHands() { return handAims().slice(0, 2).map(a => (a ? starCellOf(a) : -1)) },
    starAge(i: number) { const at = harp.star.struck.get(i); return at === undefined ? Infinity : harp.star.t - at },
    get starDynamic() { return harp.star.dyn },
    get starRun() { return harp.star.run.held ? harp.star.run.notes.map(n => n.index) : [] },
    // where the current player's reticle is, in world px (a deck's card is thrown there); null: only the aim's angle
    setAimPoint(p: { x: number; y: number } | null) { aimPoint = p && Number.isFinite(p.x) && Number.isFinite(p.y) ? { x: p.x, y: p.y } : null },
    get aimReach() { return aimReach },
    // the aim has no distance (the keys): the Harpejji takes each string's lowest fret in the zone's scale
    get aimFree() { return aimKind === 'none' },
    // the held instrument's scale now (the primary one for anything else)
    get scale() { return scaleOf(held(), def()) },
    // the Violão horizontal's cells whose note just sounded or is still to (a negative age)
    get ringFlashes(): readonly RingFlash[] { return ringChords.get(active)?.flashes ?? [] },
    get aimVolume() { return noteVol(def()) },
    /** On an instrument whose voice is the Synth, how open its filter is in her stance now (0 to 1); null: another. */
    get synthOpen(): number | null { const d = def(); return d.instrument && d.voice === SYNTH_VOICE ? synthOpen(d) : null },
    /** Dinâmica pelo estado do boneco: her stance now (null: sitting at an instrument with binds of its own) and the
     * dynamic it gives the instrument she holds (null: no instrument, or no stance). */
    get stance() { return stance },
    /** What her body is doing changes on the instrument she holds (Ajustes → Debug: lib/pigchicken/stance-labels.ts):
     * the item with no stance over it, her stance, Correr held, the plunger, the valves and the toot. null: nothing. */
    get stanceNow() {
      const h = held(), d = h && items[h.item]
      if (!h || !d?.instrument || !stance) return null
      const vara = scaleOf(h, d) instanceof SlideScale, sd = staged(d), toot = !!sustains.get(active)?.drone?.toot
      return { item: d, stance, run: runHeld, mute: vara ? slideNow().mute : 0, valve: vara ? valveSemis(runHeld, crouchHeld, sd.valve1, sd.valve2) : 0, toot, dynamic: heldDyn(d, toot), ring: scaleOf(h, d).stanceChords }
    },
    // the Vara in her wing: where the slide is (0 the 1st position … 1 the 7th; the Golpe throws it all the way out),
    // the plunger (0 open … 1 shut) and the valves held (semitones); null: no Vara
    get slide(): { x: number; mute: number; valve: number } | null {
      const h = held(), d = h && items[h.item]
      if (!h || !d?.instrument || !(scaleOf(h, d) instanceof SlideScale)) return null
      const st = slideNow(), sd = staged(d)
      return { x: swing && !swing.wing ? 1 : st.x, mute: st.mute, valve: valveSemis(runHeld, crouchHeld, sd.valve1, sd.valve2) }
    },
    // she fell (her health at zero) holding a trombone: it plays the sad “uá-uá-uá-uáaa” by itself, four notes down
    // from the Vara's 3rd partial, the last one long and swaying
    sadTrombone() {
      const h = held(), d = h && items[h.item]
      if (!h || !d?.instrument || !(scaleOf(h, d) instanceof SlideScale)) return
      const sc = scaleOf(h, d) as SlideScale, lay = sc.layout(music, { octave: pitchOctave(d), slide: slideShapeOf(d) })
      const top = lay.second + 7, beat = Math.max(0.3, Math.min(0.6, music.secondsPerBeat()))
      const notes = sadWah(top, beat)
      notes.forEach((n, i) => out.note(d.voice, n.midi, n.at, n.dur, 0.7, 0.02, i === notes.length - 1 ? { depth: 45, rate: 5, delay: 0.25 } : vibOf(d)))
    },
    get dynamic(): Dynamic | null { const h = held(); return h && stance && items[h.item].instrument ? heldDyn(items[h.item], !!sustains.get(active)?.drone?.toot) : null },
    get throwAngle() { return throwAngle },
    // a throw called off (she switched items while charging): nothing happens until the button is let go
    get throwVoid() { return throwVoid },
    // the consumables' effects on the current player, combined (null: none): speed and acceleration multiply, the
    // curve, ramp and look are the latest dose's
    get effect() { return combineEffects(effects) },
    // each dose running on the current player (the inventory slots show their time)
    get effects() { return effects as readonly Effect[] },
    get consumption() { return consumption },
    predictThrow,
    // the note the held instrument would play now (the space ring's next note, lib/pigchicken/note-hud.ts): its scale
    // degree's colour and whether the aim is between the Hangdrum's notes (a slap). null: no instrument in the wing
    get aimTone() {
      const h = held(), d = def()
      if (!h || !d.instrument) return null
      const t = tones(d), m = t.note()
      return { color: t.color(m), slap: t.slap() }
    },
    // how far the wait until the next shot still is (1 just after a shot, 0: it may go): the Granada's ring
    get cadence() { return Math.max(0, Math.min(1, cooldown * Math.max(0.1, def().rate))) },
    // Atirar held on the last step
    get firing() { return prevFire },
    // Carga em glissando: the notes of the arpeggio spent in this charge, of FLOAT_MAX (null: the item has none)
    get gliss() { const d = def(); return d.gliss && d.instrument && d.fireMode === 'charge' ? { spent: chargeT > 0 ? glissSteps : 0, max: FLOAT_MAX } : null },
    get fireCharge() { const d = def(); return d.fireMode === 'charge' && chargeT > 0 ? Math.min(1, chargeT / Math.max(0.05, d.chargeTime)) : 0 },
    predict,
    booms, tracers, sounds, arpTurns, songs, critters, music,
    get beam() { return beam },
    get converted() { return conv },
    setMusicOut(o: MusicOut) { out = o },
    /** A player's shares of the instruments diagram (Sopros, Cordas, Teclas, Percussão); null: the instruments as configured. */
    setInstrumentDex(id: string, shares: readonly number[] | null) { if (shares) instrumentDex.set(id, [...shares]); else instrumentDex.delete(id) },
    setQuantize(v: boolean) { quantizeAll = v },
    bullets, thrown, targets, pickups, sparks, texts, racks, chests, seats, enemyEffects, headgear,
    /** the share of a frame this browser's players live now: less than 1 in the micropausa of a hit */
    get stopTime() { return stopLeft > 0 ? STOP_TIME : 1 },
    // the fixed instrument the current player sits at (null: none), the free one they are next to, and getting up
    get seated() { return seated?.seat ?? null },
    /** The Clavemusicum's register just chosen, while its name shows over the keys (left: seconds to go). */
    get registerSaid(): { name: string; left: number } | null { return seated && seated.saidT > 0 ? { name: REGISTER_NAMES[seated.register], left: seated.saidT } : null },
    get seatNear() { return seatNear.get(active) ?? null },
    standUp,
    addSeat(id: string, kind: FixedKind, x: number, y: number, face: 1 | -1): Seat { const s: Seat = { id, kind, x, y, face, by: null }; seats.push(s); return s },
    /** Online: the other browsers' chickens in the seated pose (world px): the seats they are at are taken here. */
    setNetSeated(list: readonly { x: number; y: number; first: boolean }[]) { markNetSeats(seats, list) },
    // the nearest closed Baú this player is next to (null: none), for the hint over it
    get chestNear() { return chestNear.get(active) ?? null },
    // the keys this player carries
    get keys() { return keyCount() },
    // how many of a stacked item the current player has, and one less of it (false: they had none)
    count(item: ItemId) { return inv.reduce((n, o) => n + (o.item === item ? o.ammo : 0), 0) },
    spend(item: ItemId) { return spend(id => id === item) },
    // n of a stacked item straight into the current player's inventory, without taking it in the wing
    grant(item: ItemId, n = 1) {
      // (Piks go to the bag, never to the inventory)
      if (isPiks(item)) { addPiks(purseOf(active), n); return }
      if (isGoldEgg(item)) { addEggs(purseOf(active), n); return }
      for (let k = 0; k < n; k++) {
        const stack = inv.find(o => o.item === item)
        if (stack) { stack.ammo = Math.min(CONSUMABLE_LIMITS[item] ?? 1, stack.ammo + 1); continue }
        if (!roomFor(item)) return
        if (takeIn({ ...fresh(item), ammo: 1 }) <= cur) cur++
      }
    },
    // effects for the modes built on top (the temple): sparks and floating text
    burst, addText(x: number, y: number, text: string, color = '#ffffff', size?: number) { texts.push({ x, y, text, life: size ? 1.2 : 0.9, color, size }) },
    def,
    // an item's sheet (names and numbers for the bar and the wheel)
    item(id: ItemId): ItemDef { return items[id] },
    // Equip the carried copy first. A new item follows Pegar without creating a pickup in the shared world.
    equipFromConfig(item: ItemId) {
      if (!lastBody || seated || !isInventoryItem(item) || lastBody.state.startsWith('portal')) return false
      const slot = inv.findIndex(o => o.item === item)
      if (slot >= 0) { equip(slot); return true }
      const { x, y } = lastBody
      const room = shotRooms.get(active)?.id
      const p: Pickup = { id: nextId++, owned: fresh(item), x, y, resting: true, vy: 0, noPick: 0, room }
      if (!canTake(p)) return false
      if (pickUp(p)) return true
      if (!swapFits(item)) return false
      swapIn(p)
      return true
    },
    // creative mode / tests: put an item straight into the inventory (in its group's place) and hold it
    give(item: ItemId) {
      if (item === 'peck' || item === 'wing') return
      if (isPiks(item)) { addPiks(purseOf(active), PIKS_REWARD.loose); return }
      if (isGoldEgg(item)) { addEggs(purseOf(active), 1); return }
      // a Gaiola hangs with the others (not in the inventory)
      if (isCage(item)) { if (cages.length < CAGES_MAX) { const o = fresh(item); o.cage!.enterT = 0; cages.push(o); sound('equip', item) } return }
      peck = null; peckPrep = 0
      const stack = inv.find(o => o.item === item)
      if (stack) { if (CONSUMABLE_LIMITS[item]) stack.ammo = Math.min(CONSUMABLE_LIMITS[item]!, stack.ammo + 1); return }
      if (!roomFor(item)) return
      stopBeam(); cur = takeIn(fresh(item)); sound('equip', item)
    },
    setItems(next: Record<ItemId, ItemDef>) {
      items = next
      tuneZombies(items.zombieBite)
      inv.forEach(o => { if (o) { o.ammo = Math.min(o.ammo, CONSUMABLE_LIMITS[o.item] ?? items[o.item].mag); if (items[o.item].durability > 0 && o.durability <= 0) o.durability = items[o.item].durability } })
    },
    // a training dummy with its own params (the tip it shows when destroyed, its total life); returns its id
    addTarget(x: number, y: number, params?: Partial<DummyParams>) {
      const p = cleanDummyParams(params)
      const id = nextId++
      targets.push({ id, kind: 'dummy', home: x, x, y, w: 46, h: 112, hp: p.maxHp, maxHp: p.maxHp, flash: 0, wobble: 0, vx: 0, deadT: 0, face: 1, state: 'idle', animT: 0, dummy: { params: p, stage: DUMMY_STAGE_MAX, tipT: 0, crackT: 0 } })
      return id
    },
    addTrainingAlien(x: number, y: number, alien: { w: number; h: number; hp: number; data: unknown }) {
      const id = nextId++
      targets.push({ id, kind: 'alien', home: x, x, y, w: alien.w, h: alien.h, hp: alien.hp, maxHp: alien.hp, flash: 0, wobble: 0, vx: 0, deadT: 0, face: 1, state: 'idle', animT: Math.random(), data: alien.data })
      return id
    },
    addTrainingZombie(x: number, y: number) { spawnZombieAt(targets, x, y) },
    // the editor changes a dummy's params: a new total life keeps the share of life it had
    setDummyParams(id: number, params: Partial<DummyParams>) {
      const t = targets.find(g => g.id === id && g.dummy)
      if (!t?.dummy) return false
      const p = cleanDummyParams(params, t.dummy.params)
      const share = t.maxHp > 0 ? t.hp / t.maxHp : 1
      t.dummy.params = p; t.maxHp = p.maxHp; t.hp = Math.round(share * p.maxHp * 100) / 100
      t.dummy.stage = dummyStage(t.hp, t.maxHp)
      if (!p.message) t.dummy.tipT = 0
      return true
    },
    addButton(x: number, y: number, id: string, w = 40, h = 40) { targets.push({ id: nextId++, kind: 'button', home: x, x, y, w, h, hp: 1, maxHp: 1, flash: 0, wobble: 0, vx: 0, deadT: 0, face: 1, state: 'idle', animT: 0, label: id }) },
    // the part of the world on screen (enemies enter from its sides)
    setView(l: number, r: number) { view = { l, r } },
    // the Pátio's sides and ceiling (world px): where the birds flying away leave the world
    setBirdSky(l: number, r: number, t: number) { birdSky = { l, r, t } },
    pressed, pressedAliens, pressedZombies, autoSpawns, kills,
    // the horde buttons in a chain: what was pressed and beaten, and whether one still waits for another
    chain, buttonLocked: locked,
    // bounds: the scene the horde is for (by default the one on screen here); the aliens keep to it
    // pattern: which aliens, in how many rows and columns (lib/pigchicken/alien-patterns.ts; the Fileira by default)
    // count: only that many of the formation (a horde button in Modo switch); none: all of it
    // cfg: the Aliens button's own settings (lib/pigchicken/horde-aliens.ts)
    // anchorY: world Y of the button that spawned this horde (height is measured above it)
    // from: that button's id (its creatures gone, the horde was beaten: lib/pigchicken/button-chain.ts)
    spawnAliens(groundY: number, playerX: number, bounds?: { l: number; r: number }, pattern?: AlienPatternDef, count?: number, cfg?: AlienHordeConfig, anchorY?: number, from?: string) {
      const e = env(groundY, playerX, 0, bounds), at = targets.length
      spawnAlienRow(targets, e, pattern, count, resolveAlienHorde(cfg, pattern, count, e.rand), anchorY)
      markWave(at, from)
    },
    spawnZombies(groundY: number, playerX: number, count: number, bounds?: { l: number; r: number }, from?: string) { const at = targets.length; spawnZombies(targets, env(groundY, playerX, 0, bounds), count); markWave(at, from) },
    // ---------- online (lib/pigchicken/net-world-sync.ts) ----------
    // follower: report hits on the owner's enemies to fn instead of applying them (null: this browser decides)
    setNetFollower(fn: ((h: NetHit) => void) | null) { reportHit = fn },
    get netFollower() { return !!reportHit },
    // while online, the shots fired here are kept for the sync to send (it empties the list)
    setNetOn(on: boolean) { netOn = on; if (!on) { netShots.length = 0; netActs.length = 0; remoteBlows.length = 0; [...remoteBeams.keys()].forEach(stopRemoteBeam); chestOpens.length = 0; netBodies = []; soulMirrors.length = 0; netTakes.length = 0; asked.clear(); takenFoes.clear(); netAsks = false } },
    netShots,
    netActs,
    /** What a local player keeps doing that the others must keep seeing (said again every batch): the Bicada's
     *  wind-up and the violin's beam. */
    liveActs(id: string): NetAct[] {
      if (id !== active && !loadouts.has(id)) return []
      const was = active
      useLoadout(id)
      try {
        const out: NetAct[] = []
        const own = held(), d = def(), r2 = (v: number) => Math.round(v * 100) / 100
        if (peckPrep > 0 && !own) out.push({ k: 'pp', s: -1, a: r2(aimAngle), p: Math.round(items.peck.peckPull * Math.min(1, peckPrep / 0.12)), r: Math.round(items.peck.meleeRange) })
        const b = beam
        if (b?.item) out.push({ k: 'vb', s: -1, i: b.item, x1: Math.round(b.x1), y1: Math.round(b.y1), x2: Math.round(b.x2), y2: Math.round(b.y2), m: r2(b.midi), c: b.color, ...(b.bend ? { b: r2(b.bend) } : {}), ...(b.vib ? { v: b.vib } : {}) })
        // how the item in her wing is held when it is not just carried: a throw or a shot charging, a staff winding,
        // the chain spinning, eating, its quiver empty, away (thrown), reloading, a pair of Boomerangs
        const hp: Extract<NetAct, { k: 'hp' }> = { k: 'hp', s: -1 }
        const tc = throwT > 0 ? Math.min(1, throwT / Math.max(0.05, d.throwCharge)) : 0
        const fc = d.fireMode === 'charge' && chargeT > 0 ? Math.min(1, chargeT / Math.max(0.05, d.chargeTime)) : 0
        const winding = !!heavyItem && heavyItem === (own ?? BARE)
        if (tc > 0) { hp.tc = r2(tc); hp.ta = r2(throwAngle) }
        if (fc > 0) hp.fc = r2(fc)
        if (winding) hp.hc = r2(staffShare(d))
        { const pr = parryProgress(fences.get(id)); if (pr !== null) hp.pr = r2(pr) }
        if (consumption) { hp.ei = consumption.item; hp.ec = r2(1 - consumption.left / Math.max(0.01, consumption.total)) }
        if (own?.flying) hp.fl = 1
        if (swing?.held) hp.sh = 1
        if (own && reloadT > 0) hp.rl = r2(reloadShown(d))
        if (own && d.archery && own.ammo <= 0) hp.am = 0
        if (own && d.returnThrow && !d.deck) { hp.ih = Math.max(0, awayMax(d) - (own.out ?? 0)); if (own.back) hp.bk = 1 }
        if (Object.keys(hp).length > 2) out.push(hp)
        return out
      } finally { useLoadout(was) }
    },
    /** Another browser's acts (cleaned): its violins' beams play and show here (softer), its blows and pecks are
     *  heard when they are near (the poses are lib/pigchicken/net-acts.ts's store). */
    addRemoteActs(list: readonly NetAct[], pid: number) {
      let heard = 0
      for (const a of list) {
        if (a.k === 'hh') { if (a.o && a.x !== undefined && a.y !== undefined) headgear.fly({ id: a.o, x: a.x, y: a.y, k: a.z ?? 0.5, face: a.f ?? 1, dir: a.d }); continue }
        if (a.k === 'tk') {
          addTap(a.x, a.y, a.z)
          if (!a.q && a.x > view.l - 200 && a.x < view.r + 200 && heard++ < 4) sounds.push({ kind: 'sticks', item: null })
          continue
        }
        if (a.k === 'vb') {
          const key = `${pid}:${a.s}`, d = items[a.i]
          if (!d) continue
          const beamNow = { x1: a.x1, y1: a.y1, x2: a.x2, y2: a.y2, midi: a.m, color: a.c, target: null, bend: a.b, vib: a.v }
          const near = Math.max(a.x1, a.x2) > view.l - 200 && Math.min(a.x1, a.x2) < view.r + 200
          let r = remoteBeams.get(key)
          if (r && r.item !== a.i) { stopRemoteBeam(key); r = undefined }
          if (!r) { r = { beam: beamNow, held: null, midi: a.m, item: a.i, left: 0 }; remoteBeams.set(key, r) }
          r.beam = beamNow; r.left = ACT_HOLD_MS / 1000
          const pitch = a.m + (a.b ?? 0)
          // its note, softer than one's own, only while it is in the scene
          if (near && !r.held) { r.held = out.hold(d.voice, pitch, vibOf(d)); r.midi = pitch }
          else if (!near && r.held) { r.held.stop(); r.held = null }
          else if (r.held && Math.abs(pitch - r.midi) > 0.005) { r.held.setPitch(pitch); r.midi = pitch }
          r.held?.setVolume?.(0.6 * aimVolume(d.volMin, d.volMax, 1))
          continue
        }
        if (a.k === 'hu') { enemyEffects.spill(a.c ? { spill: 'feathers', colors: a.c } : BLOOD, { share: a.v, dir: a.d, down: !!a.z }, a.x, a.y, { size: a.sc, more: a.m ?? 1 }); continue }
        if (a.k !== 'pk' && a.k !== 'sw') continue
        // with its place and damage, it may reach the players here (Dano entre jogadores); a few at a time at most
        if (a.ox !== undefined && a.oy !== undefined && a.dm && remoteBlows.length < 32) {
          if (a.k === 'pk') remoteBlows.push({ pid, peck: true, fat: 0, t: 0, at: a.tm * PECK_CONTACT, x: a.ox, y: a.oy, angle: a.a, arc: a.ar ?? 0, reach: a.r, damage: a.dm, push: a.pu ?? 0 })
          else remoteBlows.push({ pid, ...(a.pt?.[2] ? { path: { t: a.pt[0], a: a.pt[1], r: a.pt[2] }, struck: new Set<string>() } : {}), peck: false, fat: a.ft ?? 0, t: 0, at: a.pt ? pathEnd({ t: a.pt[0], a: a.pt[1] }) : swingHitAt(a.tm) + (isThrust(a.kd) ? a.tm * SWING_PHASES.strike : 0), x: a.ox, y: a.oy, angle: a.a, arc: a.ar, reach: a.re, damage: a.dm, push: a.pu ?? 0, kind: a.kd, heavy: !!a.h, ...(a.tp ? { tip: a.tp } : {}) })
        }
        const at = netBodies.find(b => b.pid === pid)
        if (at && at.x > view.l - 200 && at.x < view.r + 200 && heard++ < 2) {
          // (a blade of light hums; one following a drag comes in pieces, each a plain whoosh)
          const blade = a.k === 'sw' && !!a.gl && !a.lv
          sounds.push({ kind: blade && a.h ? 'heavySwing' : 'swing', item: blade ? 'lightstaff' : null })
        }
      }
    },
    /** the other browsers' violins' beams now (drawn like one's own) */
    get remoteBeams() { return [...remoteBeams.values()].map(r => r.beam) },
    setNetBodies(list: NetBody[]) { netBodies = list },
    setNetHead(fn: (pid: number, slot: number) => Head | null) { netHead = fn },
    /** the other browsers' chickens, where they stand (world px, their feet) */
    get netBodies(): readonly NetBody[] { return netBodies },
    addRemoteShots,
    // the owner applies another browser's hit on one of its enemies, as if it were its own
    applyNetHit(h: NetHit) {
      const t = targets.find(g => g.net === h.id && !g.mirror)
      if (!t) return false
      if (h.un) { untune(t, h.un); return true }
      // a note in a voice no instrument has was sung by a soul flying free: it fills, and leaves no mark
      if (h.n) harmonize(t, h.d, h.px, h.x, h.y, { midi: h.n.m, color: h.n.c, sym: h.n.s, wave: h.n.w, phase: 0, voice: h.n.v as VoiceId }, h.st ?? 0, shotClass(null, h.n.v) ? null : 'soul')
      else hitTarget(t, h.d, h.px, h.x, h.y, null, false, !!h.hs && !!targetHead(t))
      if (h.sh && shockable(t)) applyShock(t, h.sh[0], h.sh[1], h.sh[2])
      return true
    },
    // what a follower plays on its own screen when the owner's enemy dies, turns into a bird / a person, comes back
    netChange(t: Target, change: FoeChange, share = 0.1) {
      if (change === 'die') {
        const color = (t.data as { color?: string } | undefined)?.color ?? '#ffffff'
        burst(t.x, t.y - t.h / 2, 24, color, 260, 5); sound('alienDie', null)
        playNotes(deathNotes(deathSoundsFor(t.data).physical, music.chord(true), music.secondsPerBeat()), 'chip')
      } else if (change === 'convert') convert(t)
      else if (change === 'zombieHit' || change === 'zombieDie') {
        const killed = change === 'zombieDie' && !!(t.data as { hs?: number } | undefined)?.hs
        enemyEffects.bleed(t, { share, dir: 0, down: change === 'zombieDie' }, undefined, undefined, killed ? HEADSHOT.kill : t.snap ? HEADSHOT.more : 1)
        if (change === 'zombieDie') { sound('zombieDie', null); if (killed) headBurst(targetHead(t)) }
      } else if (change === 'hatOff') {
        const id = hordeHat(hordeBody(t.data, t.id))
        if (id) zombieGearOff(t, id, (t.data as { hat?: ZombieHat }).hat?.d ?? 1)
      } else if (change === 'zombieRest') enemyEffects.rest(t)
      else if (change === 'undeadDie') breakUndead(t)
      else { burst(t.x, t.y - t.h / 2, 16, (t.data as UndeadState | undefined)?.eye ?? '#ffffff', 200, 4); addText(t.x, t.y - t.h - 50, tr('pássaro morto-vivo!'), '#c9ced6') }
    },
    // ---------- online: the souls flying free (lib/pigchicken/net-souls.ts) ----------
    // the souls the other browsers fly, drawn here
    get netSouls() { return soulMirrors as readonly SoulMirror[] },
    // a browser's souls as it just sent them; the ones that left (called back, caught) go in a little cloud
    importNetSouls(pid: number, list: unknown) { for (const m of importSouls(soulMirrors, pid, list)) if (m.asked === null && (m.k ?? 1) > 0.2) cloud(m.x, m.y) },
    // only these browsers are still in the lobby
    keepNetSouls(pids: ReadonlySet<number>) { for (let i = soulMirrors.length - 1; i >= 0; i--) if (!pids.has(soulMirrors[i].pid)) soulMirrors.splice(i, 1) },
    // what this browser asks of the others (the sync empties the list), and whether it can ask
    netTakes,
    setNetAsks(on: boolean) { netAsks = on },
    // an undead bird of the owner's this browser asked for: hidden until the answer has had time to come
    netFoeTaken(id: number) { return takenFoes.has(id) },
    // another browser's Passaguá went over a soul this browser flies or a chick of its own (pid: this browser's) or,
    // on the lobby's owner, over one of its undead birds: it leaves here and what it is goes back (null: it is not
    // here any more)
    giveNetTake(take: NetTake, pid: number, locals: readonly string[] = [active]): NetSoulWho | null {
      // (take.r: a hunter that only sets souls loose: it is a bird of the Pátio again here, and nothing goes back)
      if (take.k === 's') {
        const i = freed.findIndex(f => !f.portal && netIdFor(pid, f.soul.id) === take.id)
        if (i < 0 || (take.r && !looses(freed[i].soul))) return null
        const [f] = freed.splice(i, 1)
        letGo(f)
        if (take.r) { setWild(f.soul, f.x, f.y); return null }
        cloud(f.x, f.y); sound('puff', null)
        return soulWho(f.soul)
      }
      // a hunter of another browser's got to one of this browser's players: a soul leaves her Gaiolas
      if (take.k === 'g') {
        const who = locals.find((_, slot) => netIdFor(pid, slot) === take.id), from = who ? cagedPrey(who, !!take.r) : null, b = who ? bodyOf(who) : null
        if (!from || !b) return null
        const [soul] = from.cage.souls.splice(from.i, 1)
        flashCage(from.cage, 'lose')
        if (take.r) { setWild(soul, b.x, b.y - 90 * b.scale); return null }
        cloud(b.x, b.y - 90 * b.scale); sound('puff', null)
        return soulWho(soul)
      }
      if (take.k === 'c') {
        const i = catchables.findIndex(c => c.id !== undefined && netIdFor(pid, c.id) === take.id)
        if (i < 0) return null
        const [c] = catchables.splice(i, 1)
        c.catch(); cloud(c.x, c.y); sound('puff', null)
        return soulWho(c.soul ? c.soul(0) : { ...newSoul(0, originOf('chick', 'alive'), CHICK_SOUL_COLOR, null), ...(c.style !== undefined ? { chick: c.style } : {}) })
      }
      const i = targets.findIndex(t => t.net === take.id && !t.mirror && t.kind === 'undead' && t.deadT <= 0)
      const t = targets[i], u = t?.data as UndeadState | undefined
      if (!t || !u?.bird || (u.phase !== 'bird' && u.phase !== 'leave')) return null
      if (u.perch && perchWorld) perchEnd(perchWorld, u.perch)
      targets.splice(i, 1)
      cloud(t.x, t.y - t.h / 2); sound('puff', null)
      return soulWho(newSoul(0, originOf(soulSpecies(u.look), 'dead', t.soul), u.eye, u.bird))
    },
    // the answer: the soul flies from where it was caught to the Gaiola of the player who caught it, and is new
    // to this browser's library
    applyNetGive(g: NetGive) {
      const a = asked.get(g.k + g.id), soul = a ? soulFromWho(g.soul, nextId++) : null
      if (!a || !soul) return false
      asked.delete(g.k + g.id)
      abductions.push({ soul, owner: a.owner, x: a.x, y: a.y, t: 0, cage: cageFor(a.owner) })
      soulNews.push({ soul, owner: a.owner, x: a.x, y: a.y })
      return true
    },
    // ---------- the items on the floor, online (lib/pigchicken/net-items.ts) ----------
    get shareRole() { return shareRole },
    /** owner: this browser keeps the items for everyone; follower: it shows the owner's (its own leave); off */
    setShareRole(next: 'off' | 'owner' | 'follower') {
      if (next === shareRole) return
      if (next === 'follower') { pickups.length = 0; racks.forEach(r => { r.pickupId = undefined; r.t = 0 }) }
      else if (shareRole === 'follower') {
        // the owner's become this browser's; each rack holds again the item of it lying at its spot
        for (const p of pickups) p.mirror = undefined
        for (const r of racks) {
          const at = pickups.find(p => p.owned.item === r.item && Math.abs(p.x - r.x) < 30 && !racks.some(o => o.pickupId === p.id))
          if (at) { r.pickupId = at.id; r.given = Math.max(1, r.given); r.spawnX = r.x; r.spawnY = r.y }
        }
        pickups.push(...itemDrops.splice(0))
      }
      shareRole = next
      itemAsks.length = 0; itemDrops.length = 0; itemWaits.clear(); dummyDeltas.clear()
    },
    /** follower: the life its hits took (−) or gave (+) each dummy since the sync last asked, by key */
    dummyDeltas,
    /** owner: each dummy's life, by key, as everyone shows it */
    exportDummies(): [string, number][] {
      const out: [string, number][] = []
      for (const t of targets) if (t.dummy?.key) out.push([t.dummy.key, Math.round(t.hp * 10) / 10])
      return out
    },
    /** follower: the owner's life for each dummy (one hit here a moment ago keeps its own until the owner has it) */
    importNetDummies(list: readonly [string, number][]) {
      for (const [key, hp] of list) {
        const t = targets.find(g => g.dummy?.key === key)
        if (t?.dummy && !t.dummy.hold) setDummyLife(t, hp)
      }
    },
    /** owner: another browser's hits took (−) or gave (+) this much life of each dummy */
    addNetDummyDeltas(list: readonly [string, number][]) {
      for (const [key, delta] of list) {
        const t = targets.find(g => g.dummy?.key === key)
        if (t?.dummy) setDummyLife(t, t.hp + delta)
      }
    },
    /** follower: the owner ids asked since the sync last sent them, and what fell here for the owner */
    itemAsks, itemDrops,
    /** follower: the owner's list of items arrived; the ones asked for stay out of sight while the answer may come */
    importNetItems(list: readonly NetItemIn[]) {
      const hidden = new Set<number>()
      itemWaits.forEach((w, id) => { if (w.t < ITEM_TAKE_WAIT) hidden.add(id) })
      importItems(pickups, list, hidden, () => nextId++, raw => ownedIn(raw, items, () => nextId++))
    },
    /** follower: the owner gave the item `id` a player here asked for: she takes it as her press would have */
    takeNetItem(id: number, owned: Owned) {
      const w = itemWaits.get(id)
      // (asked too long ago: it falls back where she is, for everyone)
      if (!w) { dropItem({ id: nextId++, owned, x: lastBody?.x ?? 0, y: (lastBody?.y ?? floorY) - 40, vy: -220, resting: false, noPick: 0.6 }); return false }
      itemWaits.delete(id)
      const was = active
      useLoadout(w.who === active || loadouts.has(w.who) ? w.who : active)
      try {
        const p: Pickup = { id: nextId++, owned, x: w.x, y: w.y, vy: 0, resting: false, noPick: 0 }
        if (!pickUp(p, w.equip, w.replace)) { if (w.swap && !p.owned.cage) swapIn(p); else dropItem(p) }
      } finally { useLoadout(was) }
      return true
    },
    /** follower: the owner says the item is gone (someone took it first) */
    netItemGone(id: number) { itemWaits.delete(id) },
    /** owner: another browser asks for the item `id`; it leaves the floor and goes to it (null: gone, or not yet) */
    giveNetItem(id: number): Owned | null {
      const i = pickups.findIndex(p => p.id === id)
      if (i < 0 || pickups[i].noPick > 0) return null
      const [p] = pickups.splice(i, 1)
      if (hover === p) hover = null
      return p.owned
    },
    /** owner: what fell in another browser lies here now, for everyone */
    addNetDrops(list: ReturnType<typeof cleanDrops>) {
      for (const d of list) pickups.push({ id: nextId++, owned: d.owned, x: d.x, y: d.y, vy: d.vy, resting: false, noPick: d.noPick, ...(d.room ? { room: d.room } : {}), ...(d.fly ? { fly: d.fly } : {}), ...(d.vx ? { vx: d.vx } : {}) })
    },
    /** what new souls in a Gaiola that came from another browser take as their ids */
    nextNetId: () => nextId++,
    // the owner's world becomes this browser's (it is the new owner): the mirrors move here from now on
    adoptMirrors() { targets.forEach(t => { if (t.mirror) { t.mirror = false; t.netX = undefined; t.netY = undefined } }) },
    // another browser became the owner: this browser's shared enemies become mirrors until its snapshot replaces them
    yieldShared() {
      chain.dropWaves()
      for (let i = targets.length - 1; i >= 0; i--) {
        const t = targets[i]
        if (!isSharedTarget(t)) continue
        if (t.net !== undefined) t.mirror = true; else targets.splice(i, 1)
      }
      for (let i = pendingUndead.length - 1; i >= 0; i--) if (isSharedTarget(pendingUndead[i])) pendingUndead.splice(i, 1)
    },
    clearEnemies() { chain.dropWaves(); for (let i = targets.length - 1; i >= 0; i--) if (targets[i].kind === 'alien' || targets[i].kind === 'zombie') targets.splice(i, 1) },
    get enemies() { return targets.filter(t => (t.kind === 'alien' || t.kind === 'zombie') && t.deadT <= 0 && t.state !== 'dead').length },
    // an item on its own in the world (a Pátio's "Item solto"): it falls to the floor there and never comes back
    // (online, a follower: the owner's are the ones on its floor)
    addPickup(x: number, item: ItemId, y: number, cageSouls?: number, room?: string) { const id = nextId++; if (shareRole !== 'follower') pickups.push({ id, owned: fresh(item, cageSouls), x, y, vy: 0, resting: false, noPick: 0, ...(room ? { room } : {}) }); return id },
    // online: the Baús opened here since the sync last asked
    chestOpens,
    // another browser opened this Baú `t` s ago: it opens here too, with its animation and sound when it is news (the
    // items came out only for whoever opened it)
    openNetChest(id: string, t: number) {
      const c = chests.find(o => o.id === id)
      if (!c) return
      // already open here: only its clock follows (the one that closes again closes with the others)
      if (c.open) { c.t = Math.max(c.t, t); return }
      if (t < 0.5) { openChestFx(c); c.t = t } else { c.open = true; c.lid = 1; c.t = t }
    },
    // the lobby's owner has it shut (its time ran out there, or it never opened)
    closeNetChest(id: string) { const c = chests.find(o => o.id === id); if (c?.open) { c.open = false; c.t = 0 } },
    // a Baú of the layout (x: its middle, y: its floor); the layout sync keeps its place and params up to date
    // a won song's prize (the Jukebox's or Vitrola's): its items jump out of the sequencer's top, with a glint
    // and its Piks with them (side: they are thrown to that side)
    /** An item somebody hands over: tossed a little way to that side. */
    handItem(item: ItemId, x: number, y: number, side: 1 | -1) { sound('throw', null); dropItem({ id: nextId++, owned: fresh(item), x, y, vx: side * 130, vy: -360, resting: false, noPick: 0.5 }, null) },
    popPrize(x: number, top: number, loot: ItemId[], piks = 0, side?: 1 | -1) {
      if (!loot.length && !piks) return
      sound('chest', null)
      burst(x, top + 20, 18, '#ffd76a', 220, 3)
      addText(x, top - 16, tr('Prêmio!'), '#ffd76a')
      popItems(x, top, loot, null, side)
      popPiks(x, top, cleanPiks(piks, 0), null)
    },
    addChest(id: string, x: number, y: number, params: ChestParams): Chest { const c: Chest = { id, x, y, params, open: false, lid: 0, t: 0, shake: 0 }; chests.push(c); return c },
    // cageSouls: a Gaiola's limit of souls on this rack (none: the item's own)
    // (a Gaiola's rack waits longer between one cage and the next, but its first one is there from the start)
    addRack(x: number, item: ItemId, y?: number, respawnDelay?: number, cageSouls?: number, refillLimit?: number, showTable?: boolean) { const delay = rackRespawnDelay(item, respawnDelay); racks.push({ x, item, t: isCage(item) ? delay : 0, label: items[item].name.toUpperCase(), y, respawnDelay: delay, cageSouls, refillLimit: rackRefillLimit(refillLimit), showTable: !!showTable, given: 0 }) },
    // the spread right now, in degrees (the reticle draws it)
    spread(body: Body) {
      const d = def()
      // (a chord instrument's cone, the Violão's, is its notes' fan: a note alone goes right where she aims)
      if (d.instrument && d.reticle === 'cone' && (Math.round(d.pellets) <= 1 || arpWalks(d))) return 0
      // (a chord with its own Afastamento entre as notas: its whole fan)
      if (d.instrument && d.noteFan > 0 && Math.round(d.pellets) > 1 && !arpWalks(d)) return d.noteFan * (Math.round(d.pellets) - 1)
      let s = d.spreadBase + bloom
      if (!body.grounded) s += d.spreadAir
      else if (Math.abs(body.vx) > 5) s += d.spreadMove
      if (body.state === 'crouch') s *= d.crouchMult
      if (body.state === 'brood') s *= d.broodMult
      return Math.min(s, d.spreadMax + d.spreadAir + d.spreadMove)
    },

    // world: false steps only the current player's loadout (another local player in the same frame)
    step(frameDt: number, body: Body, origin: { x: number; y: number }, muzzle: { x: number; y: number }, targetAngle: number, input: FrameInput, boxes: Box[], groundY: number, onRecoil: (vx: number, vy: number) => void, opts: { world?: boolean; throwOrigin?: { x: number; y: number }; peckOrigin?: { x: number; y: number }; hand?: { x: number; y: number }; lunge?: (vx: number, vy: number) => void } = {}) {
      const world = opts.world !== false
      guards.delete(active)
      stepOrigin = origin
      magnetCache = null
      // her own hands (aim, cooldowns, swings, charges) live on the time of the Zona she is in; the world below goes
      // thing by thing, each on the time of where it is, and the music keeps the frame's
      let dt = frameDt * timeAt(body.x, body.y - 60 * body.scale)
      floorY = groundY
      recoilOut = onRecoil
      let peckStarted = false
      // what calls a strong blow's charge off without hitting: the interface, empty hands, a soul's peck
      const heavyCancel = !!input.cancelFire || !!input.deselect || locks.has(active)
      // sitting at a fixed instrument: only the aim and Atirar count; Pegar gets her up (not a key that is one of the
      // instrument's own binds);
      // a portal, being carried or the instrument leaving the Pátio too (online: another browser's player who sat
      // at it at the same time and comes first)
      let stoodUp = false
      if (seated) {
        if (!seats.includes(seated.seat) || seated.seat.yield || (input.grab && !input.grabKeep) || (seatKeepsJump(seated.seat.kind) && input.melee) || body.state === 'held' || body.state.startsWith('portal')) { standUp(); stoodUp = true; input = { ...input, grab: false, grabHeld: false, grabReleased: false, runPressed: false } }
        else input = { ...input, ...NO_SWITCH, move: null, toss: null, deselect: false, melee: false, throwHeld: false, throwReleased: false, reload: false, grab: false, grabHeld: false, grabReleased: false, runPressed: false }
      }
      // rearranging the bar never changes what she holds (nor what is being done with it)
      if (input.move) moveSlot(input.move.from, input.move.to, input.move.after)
      if (input.toss) tossOut(input.toss, opts.throwOrigin ?? origin, body.vx)
      if (input.deselect) {
        stopBeam(); peck = null; peckPrep = 0; swing = null; consumption = null; heavyItem = null; heavyT = 0
        cur = inv.length; reloadT = 0; burstLeft = 0; chargeT = 0; pumpT = 0
        throwT = 0; throwItem = null; throwVoid = input.throwHeld
        input = { ...input, ...NO_SWITCH, cancelFire: true, fire: false, firePressed: false, melee: false, throwReleased: false, reload: false, grab: false, grabHeld: false, grabReleased: false, runPressed: false }
      }
      // pecked by a soul (lib/pigchicken/soul-acts.ts): her item does not answer for a moment
      if (locks.has(active)) input = { ...input, fire: false, firePressed: false, melee: false }
      // an instrument played as a Desastre (or Iniciante) sometimes fails the note: a squeak and a moment without answer
      if (input.firePressed && skillMisses(levelFor(def()), Math.random())) {
        locks.set(active, MISS_LOCK); sound('dry')
        input = { ...input, fire: false, firePressed: false }
      }
      // her hammer is out flying: the wing waits for it (she can still change items). With one of two Boomerangs or
      // some of a deck's cards away she still hits and throws the rest, but the item itself is not thrown (Arremesso)
      // the Corrente-gancho out: a press on Atirar lets go of it and the chain comes back
      if (held()?.flying && items[held()!.item].grapple && input.firePressed) releaseHooks(active)
      if (held()?.flying) input = { ...input, fire: false, firePressed: false, melee: false, throwHeld: false, throwReleased: false }
      else if (held()?.out) input = { ...input, throwHeld: false, throwReleased: false }
      // her stance: her body's; sitting, the binds' as if she moved when the instrument plays the Estrela (the Piano de
      // cauda) or the Clavemusicum, and none at the others (their binds are their own: the Harpa's sustenido, the Bateria's pieces)
      {
        const moves = input.moves ?? NO_MOVES, hs = held()
        runHeld = moves.run; crouchHeld = moves.crouch
        seatJump = seated && moves.jump ? seatJump + frameDt : 0
        const seatScale = seated && hs ? scaleOf(hs, items[hs.item]).id : null
        stance = !seated ? stanceOf(body, moves.run) : seatScale === 'star' || seatScale === 'clave' ? bindStance(moves, seatJump, seatScale === 'clave') : null
        // the Clavemusicum: Olhar pra cima goes to its next register
        if (seated && seatScale === 'clave') {
          if (moves.up && !seated.up) {
            seated.register = nextRegister(seated.register); seated.saidT = REGISTER_SAID
          }
          seated.up = !!moves.up; seated.saidT = Math.max(0, seated.saidT - frameDt)
        }
        // (the Vara's slide follows the aim, held or not)
        if (hs && items[hs.item].instrument) stepSlideOf(staged(items[hs.item]), frameDt)
      }
      const d = def()
      if (consumption) {
        consumption.left -= dt
        if (consumption.left <= 0) consumption = null
        input = { ...input, ...NO_SWITCH, fire: false, firePressed: false, melee: false, throwHeld: false, throwReleased: false, reload: false, grab: false, grabHeld: false, grabReleased: false, runPressed: false }
      }
      // aim turns at the item's speed
      if (d.turnRate > 0) {
        let diff = Math.atan2(Math.sin(targetAngle - aimAngle), Math.cos(targetAngle - aimAngle))
        const max = d.turnRate * DEG * dt
        diff = Math.max(-max, Math.min(max, diff))
        aimAngle += diff
      } else aimAngle = targetAngle
      throwAngle = targetAngle
      // tremolo: shaking the aim inside a lane of the instrument's fan, after the note starts, bends its notes
      // (the press, or the violin's bow coming on, starts it in tune)
      // ("Tremolo: reage a" the movement along the string: the aim going away from her raises the note, coming closer
      // lowers it, from where it was when the note started; on the Cordas soltas each string slides by itself)
      if (d.instrument && d.tremolo > 0 && d.tremoloAxis === 'along' && scaleOf(held(), d).id !== 'strings') {
        if (Number.isFinite(trem.slow)) trem = newTremolo()
        if (!(input.fire && (!bowed(d) || !!beamHeld))) { tremReach = null; tremBend = 0 }
        else {
          if (tremReach === null) tremReach = aimReach
          tremBend = Math.max(-d.tremoloRange, Math.min(d.tremoloRange, (aimReach - tremReach) * 2 * d.tremoloRange * d.tremolo))
        }
      } else if (d.instrument && d.tremolo > 0 && d.tremoloAxis !== 'along' && scaleOf(held(), d).id === 'primary') {
        tremReach = null
        const pool = music.aimPool(d.pitchSet, pitchOctave(d), d.span)
        const playing = input.fire && (!bowed(d) || !!beamHeld)
        const lane = stepTremolo(trem, pool, aimUp(noteAngle()), dt, d.tremolo, d.fretless, playing, d.tremoloRange)
        tremBend = pool.length ? lane - music.noteFor(noteAngle(), d.pitchSet, pitchOctave(d), d.span) : 0
      } else { if (tremBend || Number.isFinite(trem.slow)) trem = newTremolo(); tremBend = 0; tremReach = null }

      lastBody = body
      hands.set(active, opts.hand ?? opts.throwOrigin ?? origin)
      if (world) {
        music.step(frameDt); bonusTextT = Math.max(0, bonusTextT - frameDt); clock += frameDt; skyFlash = Math.max(0, skyFlash - frameDt * 2.2)
        // a held note nobody held for a while (her step stopped: she left, died, sat down…) is let go
        for (const [id, s] of [...sustains]) if (clock - s.seen > SUSTAIN_STALE) endSustain(id)
      }
      // the arpeggio starts over after a pause
      if (!input.fire) { arpIdle += dt; if (arpIdle > 0.6) arpStep = 0 } else arpIdle = 0
      cooldown = Math.max(0, cooldown - dt); meleeCool = Math.max(0, meleeCool - dt)
      kick = Math.max(0, kick - dt * 60)
      bloom = Math.max(0, bloom - d.spreadRecover * dt)
      // Atirar pressed with Golpe held, on an item that shoots: the blow stops right there and the shot goes. The blows
      // wait until Atirar is let go and what it fired is out (a charge, a shot on release, a whole burst); letting
      // Golpe go ends the wait too
      const shoots = !!held() && !d.consumable && !d.meleeOnly && d.mag !== 0
      if (fireFirst && (!shoots || !input.meleeHeld || (!input.fire && !prevFire && burstLeft <= 0))) {
        if (fireFirst.redo && shoots && input.meleeHeld === 'press') input = { ...input, melee: true }
        fireFirst = null
      }
      if (!fireFirst && shoots && input.meleeHeld && input.firePressed && !input.cancelFire && (body.state !== 'slide' || d.slideFire)) {
        fireFirst = { redo: input.meleeHeld === 'press' && (input.melee || (!!swing && !swing.path && !swing.hit)) }
        // (online, the blade that followed the pointer says where it stopped)
        if (swing?.live?.held) liveAdvance(swing, null, dt, origin)
        swing = null; fireResume = null
      }
      if (fireFirst) input = { ...input, melee: false, meleePath: null, meleeLive: null, meleeOut: false }
      if (swing) {
        const t0 = swing.t
        swing.t += dt
        if (swing.prev) { swing.prev.t += dt; if (swing.prev.t > swing.prev.life) delete swing.prev }
        // the wing stays where a flick's blow ended while the drag goes on; firing, a Throw or another item lets it go
        // (the strong blow's flicks are drawn with Atirar held)
        swing.held = !!swing.path?.flick && (swing.heavy ? !!input.heavyOut : !!input.meleeOut && !input.fire) && !input.throwHeld && (swing.wing ? !held() : held() === swing.item)
        if (swing.held) holdSwing(swing)
        if (swing.live?.held) liveAdvance(swing, (swing.heavy ? input.heavyLive : input.meleeLive) ?? null, dt, origin)
        if (swing.path) sweepPath(swing, swing.path, origin, t0)
        else {
          if (isThrust(swing.kind)) stab(swing, origin, t0)
          else if (!swing.hit && swing.t >= swing.hitAt) strike(swing, origin)
          rebateNotes(swing, origin)
        }
        if (swing.t > swing.life) swing = null
      }
      stepParry(origin, body.scale, dt)
      stepBaton(origin, body, frameDt)
      { const k = knocks.get(active); if (k !== undefined) { if (k + frameDt > TAP_TIME) knocks.delete(active); else knocks.set(active, k + frameDt) } }
      // the combo window counts from the end of the move, and not while the blow's block still holds the next one
      if ((!swing || swing.t > swing.time) && meleeCool <= 0) swingGap += dt

      // switching items
      // the shown slots: the empty one (empty hands) belongs to the last group, so Próximo utilitário passes by it
      let groupSlot = -1, pick = input.pick
      if (!input.slot && !pick && input.groupPick != null) {
        groupSlot = groupStep(shown().map(o => o ? groupOf(o) : 2), cur, input.groupPick)
        // no instrument: Próximo instrumento works as Item anterior; no weapon: Próxima arma as Próximo item
        if (groupSlot < 0) pick = input.groupPick === 0 ? -1 : input.groupPick === 1 ? 1 : 0
      }
      if (input.slot) { if (input.slot <= shown().length) equip(input.slot - 1) }
      else if (pick) {
        // with "Incluir variações", an instrument with more scales goes through them first (each switch sounds its
        // weapon's reload); with none left that way, the next item, arriving at its first scale (backward: its last).
        // Without it, straight to the next item, keeping the scale each instrument has.
        const h = held(), count = h ? d.scales.length : 0
        const next = input.pickVariations && h && d.instrument ? scaleStep(count, h.scale ?? 0, pick) : null
        if (h && next !== null) switchScale(h, next)
        else {
          // A full inventory has no displayed empty slot; Deselecionar can still leave it unequipped.
          const from = !room() && !held() ? (pick > 0 ? -1 : inv.length) : cur
          equip(from + pick)
          const now = held()
          if (input.pickVariations && now && now !== h && items[now.item].instrument && items[now.item].scales.length > 1) now.scale = arrivalScale(items[now.item].scales.length, pick)
        }
      }
      else if (groupSlot >= 0) {
        // with "Incluir escalas" (Próximo instrumento), the held instrument goes through its scales first, then the
        // group's next item at its first scale; the group's only item goes round its scales
        const h = held(), count = h ? d.scales.length : 0
        const ofGroup = !!h && groupOf(h) === input.groupPick
        const next = input.groupVariations && h && ofGroup && d.instrument ? scaleStep(count, h.scale ?? 0, 1) ?? (groupSlot === cur && count > 1 ? 0 : null) : null
        if (h && next !== null) switchScale(h, next)
        else {
          equip(groupSlot)
          const now = held()
          if (input.groupVariations && now && now !== h && items[now.item].instrument && items[now.item].scales.length > 1) now.scale = 0
        }
      }
      else if (input.variation) {
        // Próxima variação: the held instrument's next scale, round to the first after the last
        const h = held()
        if (h && d.instrument && d.scales.length > 1) switchScale(h, ((h.scale ?? 0) + 1) % d.scales.length)
      }
      const dNow = def()
      // Golpe is taken before firing, even with Atirar held: on an item that shoots, the blow interrupts firing
      // (no shot, charge, beam or rest of a burst while it moves). When it ends with Atirar still held, firing
      // starts again as if the button had just been pressed.
      const hNow = held()
      // a Golpe on a new item offered at her body, with no enemy in the blow's hit area, only takes it (below): no blow.
      // A Golpe desenhado always strikes
      // the live Golpe desenhado: the drag held starts the blade (or a blade already going goes on: liveAdvance)
      if (input.meleeLive && !swing?.live?.held && meleeCool <= 0 && !(isBabyNow() && babyRules.noMelee) && canSwing(!hNow) && !(hNow && !blowsLeft(hNow, dNow))) liveStart(!hNow, body.scale, input.meleeLive)
      const drawn = input.melee ? input.meleePath ?? null : null
      const onlyTake = !!input.melee && !drawn && !input.grab && !input.grabHeld && takesAtBody(body) && !foeInBlow(origin, !hNow, body.scale)
      // a Filhote never hits: Golpe with the hand empty is its piu (below)
      if (input.melee && !onlyTake && meleeCool <= 0 && !(isBabyNow() && babyRules.noMelee) && canSwing(!hNow)) { if (hNow && !blowsLeft(hNow, dNow)) dryBlow(hNow, dNow); else melee(!hNow, body.scale, null, drawn) }
      // a strong blow being charged is called off by Golpe (the quick blow comes out instead), by another item in
      // the wing and by a Throw
      if (heavyItem && (heavyCancel || input.melee || heavyItem !== (hNow ?? BARE) || input.throwHeld)) { heavyItem = null; heavyT = 0 }
      if (hNow && !dNow.consumable && !dNow.meleeOnly && dNow.mag !== 0 && swing && swing.t < swing.time) {
        fireResume = input.fire ? hNow : null
        input = { ...input, fire: false, firePressed: false }
        prevFire = false; chargeT = 0; glissSteps = 0; burstLeft = 0
      } else if (fireResume) {
        // only the same item: switching or emptying the wing during the blow asks for a new press, as usual
        if (input.fire && hNow === fireResume) input = { ...input, firePressed: true }
        fireResume = null
      }
      if (beam && (!input.fire || !bowed(dNow))) stopBeam()

      // reload
      if (reloadT > 0) {
        reloadT -= dt
        if (reloadT <= 0) {
          const h = held()
          if (h && d.shellReload) { h.ammo = Math.min(d.mag, h.ammo + 1); reloadT = h.ammo < d.mag ? d.reloadTime : 0; sound(reloadT ? 'shell' : 'reloadDone') }
          else { if (h) { h.ammo = items[h.item].mag; if (!breathOn(items[h.item])) sound('reloadDone') } reloadT = 0 }
        }
      }
      if (input.reload) reloadKey()
      if (pumpT > 0) { pumpT -= dt; if (pumpT <= 0) sound('pump') }
      // gradual auto reload: while the held item is not being used (and not reloading), every refillTime s a few
      // shots (or blows) come back on their own, up to a full magazine
      const hr = held()
      if (hr) {
        const dr = items[hr.item]
        // a never-ending one (the Granada) is always full, even one carried empty from before
        if (dr.infiniteAmmo && dr.mag > 0 && hr.ammo < dr.mag) hr.ammo = dr.mag
        if (!dr.consumable && dr.mag > 0 && dr.refillTime > 0 && reloadT <= 0 && hr.ammo < dr.mag) {
          hr.refill = (hr.refill ?? 0) + dt
          while (hr.refill >= dr.refillTime && hr.ammo < dr.mag) { hr.ammo = Math.min(dr.mag, hr.ammo + Math.max(1, dr.refillAmount)); hr.refill -= dr.refillTime }
          if (hr.ammo >= dr.mag) hr.refill = 0
        } else if (hr.refill) hr.refill = 0
      }

      // A peck is armed only by a fresh Fire press with empty hands. UI/selection/Golpe
      // cancel it, so a later release can never strike with a newly selected item.
      peckCool = Math.max(0, peckCool - dt)
      if (held() || input.cancelFire || input.melee || body.state.startsWith('portal') || body.state === 'held') { peck = null; peckPrep = 0 }
      if (peck) {
        peck.t += dt
        if (!peck.hit && peck.t >= peck.time * PECK_CONTACT) {
          peck.hit = true
          const at = opts.peckOrigin ?? origin, d = items.peck
          // Sweep a narrow cone from the neck base; solid scenery stops the beak.
          const hit = new Set<number>(), touched = new Set<Pickup>()
          const arc = Math.min(160, Math.max(0, d.meleeArc)) * DEG
          for (let ray = 0; ray <= 8; ray++) {
            const a = peck.angle + (ray / 8 - 0.5) * arc
            for (let r = 0; r <= peck.reach; r += 3) {
              const x = at.x + Math.cos(a) * r, y = at.y + Math.sin(a) * r
              if (y > groundY || boxAt(boxes, x, y)) break
              targets.forEach(t => {
                if (hit.has(t.id) || apart(t) || t.deadT > 0 || x < t.x - t.w / 2 || x > t.x + t.w / 2 || y < t.y - t.h || y > t.y) return
                hit.add(t.id)
                hitTarget(t, d.meleeDamage, Math.cos(peck!.angle) * d.meleePush, x, y, 'impact', true, headOfTarget(t, at.x, at.y, Math.cos(peck!.angle), Math.sin(peck!.angle)), 'peck', peck!.angle)
              })
              // Dano entre jogadores: the beak hurts the other players here too
              const pal = pvp ? playerAt(x, y, 0, active) : undefined
              if (pal?.id && firstPvpHit(peck!, pal.id)) hurtPlayer(pal, d.meleeDamage, Math.cos(peck!.angle) * d.meleePush, x, y, headOfPlayer(pal, at.x, at.y, Math.cos(peck!.angle), Math.sin(peck!.angle)), 'peck')
              for (const p of pickups) if (Math.hypot(x - p.x, y - (p.y - PICKUP_HIT_R)) <= PICKUP_HIT_R) touched.add(p)
            }
          }
          // the beak also collects the new items it touches, like Golpe: stored without changing hands, never swapped
          touched.forEach(p => {
            const i = pickups.indexOf(p)
            if (i < 0 || !canTake(p)) return
            if (p.mirror !== undefined) { askItem(p, false, true, false); return }
            pickups.splice(i, 1)
            if (!pickUp(p, false)) pickups.splice(i, 0, p)
            else if (hover === p) hover = null
          })
          // and it chips the closed blocks of the Grade de blocos whose wall it reaches, like a Golpe with the wing
          if (d.meleeDamage > 0 && !shotRooms.has(active)) mine?.blow(at.x, at.y, peck.angle, arc, peck.reach, d.meleeDamage, false, active)
        }
        if (peck.t >= peck.time) peck = null
      }
      const pk = peck as Peck | null, pf = pk ? pk.t / pk.time : -1
      if (pk && pf >= PARRY_WINDOW[0] && pf <= PARRY_WINDOW[1]) {
        const at = opts.peckOrigin ?? origin
        parryZones.set(active, { x: at.x, y: at.y, angle: pk.angle, reach: pk.reach, arc: Math.min(160, Math.max(0, items.peck.meleeArc)) * DEG })
      } else parryZones.delete(active)
      // Fire with an item shoots; Golpe continues to use the wing/item.
      const h = held()
      if (input.fire && h && h !== fireHeldItem) {
        const firingItem = items[h.item]
        if (!firingItem.consumable && !firingItem.meleeOnly && firingItem.mag > 0) {
          // Switching items while the trigger stays down acts like a new press for this weapon.
          input = { ...input, firePressed: true }
          cooldown = 0
        }
      }
      const canFire = body.state !== 'slide' || d.slideFire
      sustainSeen = false
      // (the Dedilhado's notes still to leave: on the frame's time, like their sound)
      stepRing(frameDt)
      stepPicks(frameDt, muzzle)
      if (effects.length) { effects.forEach(e => { e.left -= dt }); effects = effects.filter(e => e.left > 0) }
      piuCool = Math.max(0, piuCool - dt)
      if (!h && isBabyNow() && babyRules.piu) {
        // the Filhote's empty hand: Atirar (and Golpe, while it has no quick blow) peeps a small note that flies a little way
        if ((input.firePressed || (input.melee && babyRules.noMelee)) && !input.cancelFire && piuCool <= 0 && body.state !== 'held' && !body.state.startsWith('portal')) {
          piu(opts.peckOrigin ?? origin, targetAngle)
          piuCool = 1 / Math.max(0.2, items.piu.rate)
        }
      } else if (!h && bareDef() !== items.wing) {
        // Pig, Ken and a person with empty hands: Atirar is the strong blow of the chain, the tail or the fist, like a staff's
        const bd = bareDef()
        if (input.cancelFire || body.state === 'held' || body.state.startsWith('portal')) { heavyItem = null; heavyT = 0 }
        else if (input.firePressed && !heavyCancel && !input.melee && !input.throwHeld) { heavyItem = BARE; heavyT = 0 }
        else if (heavyItem === BARE && input.fire) { if (meleeCool <= 0) heavyT += dt; heavyDrag(true, bd, body.scale, input) }
        else if (heavyItem === BARE) {
          heavyRelease(true, bd, body.scale, input)
          heavyItem = null; heavyT = 0
        }
      } else if (!h) {
        if (!input.cancelFire && !input.melee && body.state !== 'held' && !body.state.startsWith('portal')) {
          if (input.firePressed && peckCool <= 0 && meleeCool <= 0 && !peck) peckPrep = dt
          else if (input.fire && peckPrep > 0) peckPrep += dt
          if (!input.fire && prevFire && peckPrep > 0) {
            const p = items.peck
            peck = { angle: targetAngle, pull: p.peckPull * Math.min(1, peckPrep / 0.12), reach: p.meleeRange, t: 0, time: Math.max(0.05, p.meleeTime), hit: false }
            peckPrep = 0; peckCool = Math.max(p.meleeCooldown, p.meleeTime); sound('swing', null); peckStarted = true
            if (netOn) {
              const at = opts.peckOrigin ?? origin
              netActs.push({ who: active, act: { k: 'pk', s: -1, a: Math.round(peck.angle * 100) / 100, p: Math.round(peck.pull), r: Math.round(peck.reach), tm: Math.round(peck.time * 1000) / 1000, ox: Math.round(at.x), oy: Math.round(at.y), ar: Math.round(Math.min(160, Math.max(0, p.meleeArc)) * DEG * 100) / 100, ...(p.meleeDamage > 0 ? { dm: p.meleeDamage, pu: p.meleePush } : {}) } })
            }
          }
        }
      } else if (h && d.consumable) {
        // a key (Chave) is only for the Baús: Atirar does nothing with it
        if (input.firePressed && cooldown <= 0 && !isKey(h.item) && !isMineItem(h.item)) consume(h, d, origin)
      } else if (isStaff(items[h.item])) {
        // a staff (the taco, the passaguá): Atirar is its strong blow. A press arms it, holding charges it (once the
        // interval of the last blow is over) and letting go hits, with whatever charge it has
        // (the item in the wing now: `d` is still the one she held when the frame started)
        const sd = items[h.item]
        // the Baquetas: each press is a knock, one right after another; there is no strong blow
        if (sd.taps) { if (input.firePressed && !input.cancelFire && !input.throwHeld) tapSticks(sd, origin, body) }
        else if (sd.deck) {
          // a deck: a press throws its next card where she aims; held, one more every `deckGap` s
          if (input.firePressed && !heavyCancel && !input.melee && !input.throwHeld) heavyItem = h
          else if (heavyItem === h && !input.fire) heavyItem = null
          if (heavyItem === h && cooldown <= 0 && throwCard(h, sd, opts.throwOrigin ?? origin)) cooldown = Math.max(0.05, sd.deckGap)
        }
        else if (input.firePressed && !heavyCancel && !input.melee && !input.throwHeld) { if (!blowsLeft(h, sd)) dryBlow(h, sd); else { heavyItem = h; heavyT = 0; if (sd.fencing) parryPress(h, sd) } }
        else if (heavyItem === h && input.fire) {
          if (meleeCool <= 0) heavyT += dt
          // the Corrente-gancho: the chain spins in her hand, faster as the charge fills
          if (sd.grapple) spins.set(active, ((spins.get(active) ?? 0) + dt * spinRate(staffShare(sd))) % (Math.PI * 2))
          else if (!sd.returnThrow && !sd.fencing) heavyDrag(false, sd, body.scale, input)
        }
        else if (heavyItem === h) {
          // one that comes back is thrown instead (the Martelo de Thor); the Corrente-gancho throws its hook
          if (sd.grapple) throwHook(h, sd, opts.throwOrigin ?? origin, staffShare(sd), { boxes, groundY })
          else if (sd.returnThrow) launch(h, sd, opts.throwOrigin ?? origin, staffShare(sd))
          // fencing, a press let go before the parry is over was only the parry; held longer, the lunge (never drawn:
          // the aim moves while she waits on guard). Running, it is the flecha
          else if (sd.fencing) {
            if (meleeCool <= 0 && canSwing(false) && heavyT >= sd.parryTime) {
              const charge = staffShare(sd), run = body.state === 'run' && body.vx * Math.cos(aimAngle) > 0
              melee(false, body.scale, charge)
              const push = lungePush(sd, charge, aimAngle, run), k = body.grounded ? 1 : LUNGE_AIR
              opts.lunge?.(push.x * k, push.y * k)
            }
          }
          else heavyRelease(false, sd, body.scale, input)
          heavyItem = null; heavyT = 0
        }
      } else if (items[h.item].instrument && scaleOf(h, items[h.item]).id === 'drums') {
        // the Bateria: the sticks, the clicks and the pieces' shortcuts hit by themselves (no Atirar)
        if (beam) stopBeam()
        chargeT = 0; burstLeft = 0
        if (input.cancelFire) { kit.hat?.stop(0.05); kit.hat = null; kit.st = newDrumState(); kit.input = null }
        else stepKit(h, staged(items[h.item]), muzzle, dt)
      } else if (items[h.item].instrument && scaleOf(h, items[h.item]).id === 'star') {
        // an instrument on the Estrela: the hands play its cells (no magazine, no charge, no reload)
        if (beam) stopBeam()
        chargeT = 0; burstLeft = 0
        stepStar(h, staged(items[h.item]), input, muzzle, body, dt)
      } else if (items[h.item].instrument && scaleOf(h, items[h.item]).id === 'strings') {
        // an instrument on the Cordas soltas: Atirar plucks the strings (no magazine, no charge, no reload)
        if (beam) stopBeam()
        chargeT = 0; burstLeft = 0
        harp.t += dt
        if (input.cancelFire) harp.hands.forEach(hand => { hand.on = -1 })
        else stepStrings(h, staged(items[h.item]), input, muzzle)
      } else if (d.meleeOnly || d.mag === 0) {
        // an item with no shots: Atirar swings it too
        if (input.firePressed && meleeCool <= 0 && canSwing(false)) melee(false, body.scale)
      } else if (canFire) {
        const spreadDeg = this.spread(body)
        const ctx = { boxes, groundY }
        // shell by shell: firing with something loaded stops the reload
        if (reloadT > 0 && d.shellReload && h.ammo > 0 && input.firePressed) reloadT = 0
        // the Slide: the note held in the beam while Atirar is held
        if (bowed(d)) { if (reloadT <= 0 && h.ammo > 0 && input.fire) stepBeam(d, h, dt, muzzle, ctx); else if (beam) stopBeam(); if (input.firePressed && reloadT > 0) reloadingDry(); else if (input.firePressed && h.ammo <= 0) { sound('dry'); if (emptyReloads(d)) startReload() } }
        // the arpeggiator (a pattern, Repetir or the Tremolo de rasgueado): while Atirar is held, a note on each of
        // its beats of the zone's music, whatever the fire mode (not charging nor on release)
        else if (arpHolds(d) && d.fireMode !== 'charge' && d.fireMode !== 'release') stepArp(h, d, input, muzzle, spreadDeg, ctx)
        // the violin's Nota única: one plucked note a press
        else if (pizzicato(d)) {
          if (reloadT > 0) { if (input.firePressed) reloadingDry() }
          else if (h.ammo <= 0) { if (input.firePressed) { sound('dry'); if (emptyReloads(d)) startReload() } }
          else if (input.firePressed && cooldown <= 0) shoot(muzzle, spreadDeg, 1, ctx)
        }
        // Nota sustentada no clique: Atirar held keeps the note under the aim (its own reload and empty checks)
        else if (sustainOn(d)) stepSustain(h, d, input, muzzle, spreadDeg, ctx, dt)
        else if (reloadT > 0) { if (input.firePressed) reloadingDry() }
        else if (h.ammo <= 0) { if (input.firePressed) { sound('dry'); if (emptyReloads(d)) startReload(); else addText(origin.x, origin.y - 40, tr('vazio'), '#aaaaaa') } }
        else if (d.fireMode === 'semi') {
          // the Violão's necks and the Clavemusicum in Nota única: with Atirar held, each cell the aim is dragged into plays too
          const neck = scaleOf(h, d), cell = d.instrument && d.arp === 'off' && neck.dragPlays ? tones(d).cell() : null, last = dragCells.get(active)
          if (last) last.t += dt
          const entered = !!last && cell !== null && input.fire && cell !== last.cell && !(cell === last.from && last.t < DRAG_BACK)
          if ((input.firePressed || entered) && cooldown <= 0) {
            shoot(muzzle, spreadDeg, 1, ctx, undefined, false, false, false, !input.firePressed && last && cell ? neck.brush(last.cell, cell) : 0)
            if (cell !== null) dragCells.set(active, { cell, from: input.firePressed ? '' : last?.cell ?? '', t: 0 })
          }
        }
        // on release: aim with the button held, the shot leaves when it is let go
        else if (d.fireMode === 'release') { if (!input.fire && prevFire && cooldown <= 0) shoot(muzzle, spreadDeg, 1, ctx) }
        else if (d.fireMode === 'auto') { if (input.fire && cooldown <= 0) shoot(muzzle, spreadDeg, 1, ctx) }
        else if (d.fireMode === 'charge') {
          // hold to charge, let go to shoot; force and precision grow with the charge
          if (input.fire && cooldown <= 0) {
            if (chargeT === 0) { sound('charge'); glissSteps = 0; glissLast = d.gliss && d.instrument ? tones(d).note() : 0; dropFloats(active) }
            chargeT += dt
            // Carga em glissando: dragging the aim over the scale plays each note it goes into (one of the arpeggio's
            // FLOAT_MAX), which leaves the instrument and floats round her
            if (d.gliss && d.instrument) {
              const m = tones(d).note()
              if (m !== glissLast) {
                glissLast = m
                if (glissSteps < FLOAT_MAX) {
                  const voice = d.voice
                  out.note(voice, m + tremBend + detuneNow(), 0, Math.min(0.5, d.noteLen), 0.55 * noteVol(d), undefined, vibOf(d))
                  addFloat(d, h.item, glissSteps, m, voice, origin, muzzle)
                  glissSteps++
                }
              }
            }
          }
          if (!input.fire && prevFire && chargeT > 0) {
            const p = Math.min(1, chargeT / Math.max(0.05, d.chargeTime))
            // (Carga em glissando: how far the aim is from her in the scale fan sets the main note's speed)
            const shot = shoot(muzzle, spreadDeg * (1 - 0.7 * p), d.chargeMin + (1 - d.chargeMin) * p, ctx, d.gliss && d.instrument ? reachSpeed(aimReach) : undefined)
            if (glissFloats.has(active)) launchFloats(active, shot, d, p)
            chargeT = 0; glissSteps = 0
          }
        } else {
          if (input.firePressed && burstLeft <= 0 && cooldown <= 0) burstLeft = d.burst
          // only while Atirar is held: letting go keeps the rest of the burst in (the press's own shot always leaves)
          else if (d.burstHold && !input.fire) burstLeft = 0
          if (burstLeft > 0 && cooldown <= 0 && h.ammo > 0) {
            shoot(muzzle, spreadDeg, 1, ctx); burstLeft--
            if (burstLeft <= 0) cooldown = 3 / d.rate
            else if (d.instrument) cooldown = arpGapBeats(d, runHeld) * music.secondsPerBeat() // at the arpeggio's speed
          }
        }
      }
      prevFire = input.fire
      if (!input.fire) dragCells.delete(active)
      fireHeldItem = input.fire ? h : null
      // (no charge going on: the glissando's floating notes that were left vanish)
      if (chargeT <= 0 && glissFloats.has(active)) dropFloats(active)
      // (not holding the sustained note this frame: another item, a blow, sliding… it is let go)
      if (!sustainSeen && sustains.has(active)) endSustain(active)

      // throw: hold to charge, let go to throw what she holds; another item in the wing while charging
      // (switched, grabbed) calls the throw off completely, until the button is let go
      if (throwVoid || (throwT > 0 && held() !== throwItem)) {
        throwT = 0; throwItem = null
        throwVoid = input.throwHeld
      } else if (input.throwHeld) {
        if (throwT === 0) throwItem = held()
        throwT += dt
      }
      if (input.throwReleased && !throwVoid && throwT > 0) {
        const t = held()
        if (t) {
          const p = Math.min(1, throwT / Math.max(0.05, d.throwCharge))
          throwOwned(t, d, opts.throwOrigin ?? origin, throwAngle, p, body.vx)
          const thrownAt = cur
          removeHeld(); reloadT = 0
          // the next item in the wing: the one before the thrown one (the new first when it was the first; empty
          // hands when she has none)
          cur = Math.max(0, thrownAt - 1)
        }
        throwT = 0; throwItem = null
      }

      const inBox = (x: number, y: number) => solidAt(boxes, x, y)

      // projectiles
      const ctx = { boxes, groundY }
      // from here on, the world: each thing on the time of the Zona where it is
      dt = frameDt
      if (world) {
        spreadOrbits(dt)
        // the other browsers' violins: a beam they stopped saying stops here too
        remoteBeams.forEach((r, key) => { r.left -= dt; if (r.left <= 0) stopRemoteBeam(key) })
        stepRemoteBlows(dt, ctx)
        // (before the notes move: one that ends right where it left still pushes)
        stepFields()
        for (let i = bullets.length - 1; i >= 0; i--) {
          const b = bullets[i]
          if (!stepBullet(b, dt * (b.remote ? zoneTimeAt(b.x, b.y) : timeAt(b.x, b.y)), ctx)) continue
          bullets.splice(i, 1)
          // (one's own spinning note: the others drop theirs too, whatever ended it)
          if (b.orbit && !b.remote && netOn) netShots.push({ k: 'ox', i: b.item, c: b.orbit.id })
        }
      }
      if (world) stepNoteShots(dt, ctx)
      if (world) for (let i = booms.length - 1; i >= 0; i--) { booms[i].life -= dt; if (booms[i].life <= 0) booms.splice(i, 1) }
      if (world) for (let i = tracers.length - 1; i >= 0; i--) { tracers[i].life -= dt; if (tracers[i].life <= 0) tracers.splice(i, 1) }

      // thrown items: spin, hit once, land as a pickup
      if (world) for (let i = thrown.length - 1; i >= 0; i--) {
        const t = thrown[i], dt = frameDt * (t.remote ? zoneTimeAt : timeAt)(t.x, t.y)
        const py = t.y
        if (air && !t.room) inAir(t, WIND_GRIP.thrown, air.push.shots, dt)
        t.vy += THROW_GRAVITY * gravityAt(t.x, t.y) * dt; t.x += t.vx * dt; t.y += t.vy * dt; t.angle += t.spin * dt
        // thrown inside a house: it stays in that room
        const tBoxes = t.room?.boxes ?? boxes, tGround = t.room?.groundY ?? groundY
        if (!t.hit) for (const g of targets) {
          if (g.deadT > 0 || g.room !== t.room?.id) continue
          if (Math.abs(t.x - g.x) < g.w / 2 + 10 && t.y > g.y - g.h && t.y < g.y) {
            if (!t.remote) { hitTarget(g, t.damage, Math.sign(t.vx) * 220, t.x, t.y, 'impact', false, headOfTarget(g, t.x, t.y, t.vx, t.vy), t.owned.item, Math.atan2(t.vy, t.vx)); zap({ x: t.x, y: t.y }, [g], items[t.owned.item], false, t.owned) }
            t.hit = true; t.vx *= -0.3; t.vy = Math.min(t.vy, -200)
          }
        }
        // Dano entre jogadores: it hits the other players here once (another browser's, with its item's damage)
        if (pvp && !t.hit && !t.room) {
          const a = playerAt(t.x, t.y, 10, t.remote ? undefined : t.by, t.pid)
          if (a) { hurtPlayer(a, t.remote ? items[t.owned.item].throwDamage : t.damage, Math.sign(t.vx) * 220, t.x, t.y, headOfPlayer(a, t.x, t.y, t.vx, t.vy), t.remote ? null : t.owned.item); t.hit = true; t.vx *= -0.3; t.vy = Math.min(t.vy, -200) }
        }
        const top = landing(tBoxes, t.x, py, t.y, b => b.solid !== false)
        const side = !top && solidAt(tBoxes, t.x, t.y)
        if (side) { t.vx *= -0.4; t.x += t.vx * dt * 2 }
        const floor = top ? top.y : t.y >= tGround ? tGround : null
        if (floor !== null && t.vy > 0) {
          // another browser's throw: the item lands on that browser's floor, not here
          if (!t.remote) dropItem({ id: nextId++, owned: t.owned, x: t.x, y: floor, vy: 0, resting: true, noPick: 0.5 }, t.room?.id ?? null)
          burst(t.x, floor, 6, '#c9b48a', 120, 2)
          thrown.splice(i, 1)
        }
      }

      // where she aims steers her staff in the air
      for (const f of flights) if (!f.remote && f.owner === active) f.aim = aimAngle
      // a staff thrown that comes back: out along its curve, hitting and shocking whoever it crosses, then to its
      // owner's wing. Its path bends to the side its owner aims, the more the further the aim is from its line
      if (world) for (let i = flights.length - 1; i >= 0; i--) {
        const f = flights[i], fd = items[f.owned.item], dt = frameDt * timeAt(f.x, f.y)
        f.angle += f.spin * dt
        const touch = () => {
          if (!f.remote && fd.shockRange > 0) mine?.shock(f.x, f.y, f.x, f.y)
          if (!f.remote) for (const g of targets) {
            if (g.deadT > 0 || apart(g, f.owner) || f.hits.has(g.id) || Math.abs(f.x - g.x) > g.w / 2 + 16 || f.y < g.y - g.h - 12 || f.y > g.y + 12) continue
            f.hits.add(g.id)
            hitTarget(g, f.damage, Math.sign(f.vx || 1) * f.push, f.x, f.y, 'impact', false, headOfTarget(g, f.x, f.y, f.vx, f.vy), f.owned.item, Math.atan2(f.vy, f.vx))
            if (g.kind !== 'button') zap({ x: f.x, y: f.y }, [g], fd, false, f.owned)
          }
          // Dano entre jogadores: the other players here it crosses (another browser's, with its item's numbers)
          const a = pvp ? playerAt(f.x, f.y, 16, f.remote ? undefined : f.owner, f.pid) : undefined
          if (a?.id && firstPvpHit(f, a.id)) hurtPlayer(a, f.remote ? fd.returnDamage : f.damage, Math.sign(f.vx || 1) * (f.remote ? fd.returnPush : f.push), f.x, f.y, headOfPlayer(a, f.x, f.y, f.vx, f.vy), f.remote ? null : f.owned.item)
        }
        // it bends to the side she turned the aim to since the throw; the bend follows the aim in about a tenth of a
        // second, so a change of side is a smooth turn
        const steer = steerCurve((f.aim ?? f.launch) - f.launch, f.side, fd.returnCurveMin, fd.returnCurveMax)
        f.side = steer.side
        f.bend += (steer.side * steer.curve - f.bend) * Math.min(1, dt * 12)
        if (!f.back) {
          // on the way out it is its heading that turns
          const turn = f.reach > 0 ? f.bend / f.reach : 0
          // in short steps, so it never jumps over a thin wall or a small enemy
          for (let left = f.speed * dt; left > 0 && !f.back; left -= 12) {
            const s = Math.min(12, left)
            f.dir += turn * s * 0.5; f.vx = Math.cos(f.dir) * f.speed; f.vy = Math.sin(f.dir) * f.speed
            f.x += Math.cos(f.dir) * s; f.y += Math.sin(f.dir) * s; f.left -= s; f.dir += turn * s * 0.5
            touch()
            if (f.left <= 0 || f.y >= groundY || inBox(f.x, f.y)) { if (f.left > 0) { burst(f.x, f.y, 8, '#c9d6e2', 170, 2); sound('bounce', null) } f.back = true; f.hits.clear() }
          }
          continue
        }
        const her = f.remote ? null : bodyOf(f.owner)
        const home = f.home ?? (her ? { x: her.x, y: her.y - 90 * her.scale } : null)
        // its owner is gone: it falls where it is
        if (!home) { arrives(f.owned); if (!f.owned.out) dropItem({ id: nextId++, owned: f.owned, x: f.x, y: f.y, vy: 0, resting: false, noPick: 0.3 }, shotRooms.get(f.owner)?.id ?? null); flights.splice(i, 1); continue }
        const dx = home.x - f.x, dy = home.y - f.y, dist = Math.hypot(dx, dy) || 1
        f.speed = Math.min(f.speed + 2400 * dt, fd.returnSpeed * 1.6)
        if (dist <= Math.max(34, f.speed * dt)) {
          arrives(f.owned); flights.splice(i, 1)
          if (!f.remote) sound('catch', null)
          continue
        }
        // on the way back it swings round her to the same side, less and less as it gets near, so it always arrives
        f.far = Math.max(f.far ?? dist, 1)
        f.dir = Math.atan2(dy, dx) - Math.max(-1, Math.min(1, f.bend * 0.5)) * Math.min(1, dist / f.far)
        f.vx = Math.cos(f.dir) * f.speed; f.vy = Math.sin(f.dir) * f.speed
        f.x += f.vx * dt; f.y += f.vy * dt
        touch()
      }
      if (world) stepHooks(frameDt, { boxes, groundY })
      if (world) itemWaits.forEach((w, id) => { w.t += frameDt; if (w.t >= ITEM_ANSWER_WAIT) itemWaits.delete(id) })
      if (world) stepCards(dt, { boxes, groundY })
      if (world) for (let i = bolts.length - 1; i >= 0; i--) { bolts[i].t += dt; if (bolts[i].t >= bolts[i].life) bolts.splice(i, 1) }

      // pickups: fall to the floor; walking over one only offers it, grab (Pegar) takes it
      hover = null; hoverOwned = null
      const { x: pickupReachX, y: pickupReachY } = pickupReach(body.scale)
      const reachBox = pickupBox(body.x, body.y, body.scale, body.angle)
      const clinging = Math.abs(body.angle ?? 0) > 0.05
      for (let i = pickups.length - 1; i >= 0; i--) {
        const p = pickups[i], dt = frameDt * timeAt(p.x, p.y)
        if (world) p.noPick = Math.max(0, p.noPick - dt)
        if (world && !p.resting) {
          const py = p.y
          // (a bill of Piks in the air floats down: lib/pigchicken/piks.ts)
          if (p.fly) { stepBillFly(p, dt, gravityAt(p.x, p.y)); if (air && !p.room) p.x += air.wind(p.x, p.y).x * 0.5 * air.push.shots * dt }
          else { p.vy += ITEM_GRAVITY * gravityAt(p.x, p.y) * dt; p.y += p.vy * dt }
          // (thrown aside: it goes on until it lands or finds a wall)
          if (p.vx) { const nx = p.x + p.vx * dt; if (!p.room && solidAt(boxes, nx, py)) delete p.vx; else p.x = nx }
          const home = p.room ? houseRooms.get(p.room) : undefined
          if (home) {
            // in a house: the first floor of its room it falls through, else its ground floor
            const floor = roomLanding(home, py, p.y)
            if (floor !== null) { p.y = floor; p.resting = true; p.vy = 0 }
          } else {
            const top = landing(boxes, p.x, py, p.y, b => b.solid !== false)
            if (top) { p.y = top.y; p.resting = true; p.vy = 0 }
            if (p.y >= groundY) { p.y = groundY; p.resting = true; p.vy = 0 }
          }
          if (p.resting) delete p.vx
          // on the floor a bill is a pile like any other, and joins one lying right there
          if (p.resting && p.fly) { delete p.fly; if (p.mirror === undefined && joinPile(p)) { pickups.splice(i, 1); continue } }
        }
        if (inReach(reachBox, p.x, p.y) && canTake(p)) {
          if (!hover || Math.abs(p.x - body.x) < Math.abs(hover.x - body.x)) hover = p
        } else if (p.noPick <= 0 && inHerRoom(p.room) && inReach(reachBox, p.x, p.y) && inv.some(o => o.item === p.owned.item)) {
          if (!hoverOwned || Math.abs(p.x - body.x) < Math.abs(hoverOwned.x - body.x)) hoverOwned = p
        }
      }

      // the offered item is outlined; Usar/Pegar takes it into a free slot, or swaps it with the held one when full
      // holding Pegar while walking takes every item she passes over, as if it were pressed on each one
      if (!input.grabHeld) heldTaken.clear()
      // Golpe or a Bicada (when it is let go) also stores the new item offered at her body
      // a Gaiola with no room for it (she has CAGES_MAX): it is only offered ("trocar"). Passing over it with Pegar
      // held (running) or a Golpe leaves it there; it is swapped with the one in front only by a whole press of
      // Pegar on it: pressed and let go while it is the item offered
      // Correr (its own press, or a Pegar that came only from keys/buttons Correr shares, like the gamepad's X) does
      // Correr's store on items: the one offered goes into a free place, never equipped nor swapped; held, it takes
      // nothing more. Pegar's own keys keep Pegar's rules
      const usarGrab = !!input.grab && !input.grabRun, usarHeld = !!input.grabHeld && !input.grabRun
      const fullCage = !!hover?.owned.cage && cages.length >= CAGES_MAX
      if (usarGrab && fullCage) cageArm = hover!.id
      else if (cageArm !== null && (input.grab || hover?.id !== cageArm)) cageArm = null
      const cageSwap = !!input.grabReleased && fullCage && cageArm === hover!.id
      if (input.grabReleased) cageArm = null
      const meleePickup = (!!input.melee || peckStarted) && !input.grab && !input.grabHeld && !!hover && !fullCage
      const runStore = !usarGrab && (!!input.runPressed || (!!input.grab && !!input.grabRun)) && !!hover
      const grabNow = fullCage ? cageSwap : usarGrab || meleePickup || runStore || (usarHeld && !!hover && !heldTaken.has(hover.id))
      const keeps = meleePickup || runStore // stored without changing the item in her hand
      // an item offered at her body (to take or to equip) goes before a Baú
      const itemOffered = !!hover || !!hoverOwned
      if (grabNow && hover && pickups.includes(hover) && (!!hover.owned.cage || isMoney(hover.owned.item) || roomFor(hover.owned.item) || swapFits(hover.owned.item) || babySwaps(hover.owned.item) || inv.some(o => o.item === hover!.owned.item))) {
        const g = hover, firstNew = nextId, at = pickups.indexOf(g)
        // (the owner's, online: asked of it, taken as this press would when it answers)
        if (g.mirror !== undefined) { askItem(g, !keeps, !runStore, !keeps); hover = null; heldTaken.add(g.id) }
        else {
        pickups.splice(at, 1)
        const picked = pickUp(g, !keeps, !runStore)
        if (!picked && keeps) pickups.splice(at, 0, g)
        else {
          if (!picked) swapIn(g)
          hover = null
          heldTaken.add(g.id); for (let id = firstNew; id < nextId; id++) heldTaken.add(id)
        }
        }
      }
      // no room in its category and nothing of it in her wing to trade: a word over it says why it stays
      else if (usarGrab && hover && !hover.owned.cage && !isMoney(hover.owned.item) && !hoverOwned && room()) addText(hover.x, hover.y - 30, tr(CATEGORY_FULL[ownGroup(hover.owned.item)]), '#c9ced6')
      else if (usarGrab && hoverOwned) {
        // the same item is in her inventory: grab equips it (the one on the floor stays);
        // not when the press is Correr's own key, so running over her items never swaps the one in her hand
        const slot = inv.findIndex(o => o.item === hoverOwned!.owned.item)
        if (slot >= 0 && slot !== cur) { equip(slot); addText(hoverOwned.x, hoverOwned.y - 30, `= ${tr(items[hoverOwned.owned.item].name)}`, '#c9ced6') }
      }
      // the nearest closed Baú in her reach: Pegar opens it when no item is offered, also from a key/button shared
      // with Correr (the gamepad's X has no other Pegar)
      let nearChest: Chest | null = null
      for (const c of chests) {
        if (c.open || !inHerRoom(c.room)) continue
        // (clinging or hanging upside down: the turned reach, on her body's side of the surface)
        if (clinging ? !inReach({ ...reachBox, l: reachBox.l - CHEST_REACH_X, r: reachBox.r + CHEST_REACH_X }, c.x, c.y)
          : Math.abs(c.x - body.x) > pickupReachX + CHEST_REACH_X || body.y < c.y - 70 - pickupReachY || body.y > c.y + pickupReachY) continue
        if (!nearChest || Math.abs(c.x - body.x) < Math.abs(nearChest.x - body.x)) nearChest = c
      }
      // (an item offered at her feet hides its hint: Pegar takes the item first)
      if (nearChest && !itemOffered) chestNear.set(active, { chest: nearChest, block: locked(nearChest) ? 'mission' : chestBlock(nearChest.params, chestHas()) })
      else chestNear.delete(active)
      if (nearChest && input.grab && !itemOffered) openChest(nearChest)
      // the nearest free fixed instrument in her reach: Pegar sits at it (Correr's shared key too), when no item
      // nor Baú comes first
      if (seated) { hover = null; hoverOwned = null }
      const nearSeat = seated || itemOffered || nearChest || !body.grounded || clinging ? null : nearestSeat(seats, body.x, body.y, pickupReachX, pickupReachY)
      if (nearSeat) seatNear.set(active, nearSeat); else seatNear.delete(active)
      if (nearSeat && input.grab && !stoodUp && body.state !== 'held' && !body.state.startsWith('portal')) sit(nearSeat)
      if (!world) return
      spillPlayers()
      enemyEffects.step(frameDt, boxes, groundY, gravityAt, timeAt)
      headgear.step(frameDt, boxes, groundY, gravityAt, timeAt, p => { sound('gearBreak', null); burst(p.x, p.y, 6, '#d8cdb8', 150, 2) })
      stepWears(frameDt)
      stopLeft = Math.max(0, stopLeft - frameDt); stopRest = Math.max(0, stopRest - frameDt)
      // the Baús: the lid eases open or shut, the shiver fades and one that closes again does so after its time
      for (const c of chests) {
        c.lid = c.open ? Math.min(1, c.lid + dt * 4) : Math.max(0, c.lid - dt * 3)
        c.shake = Math.max(0, c.shake - dt)
        stepGate(c, c.x, c.y - CHEST_BOX.h / 2, dt)
        if (!c.open) continue
        c.t += dt
        if (c.params.reopen > 0 && c.t >= c.params.reopen) { c.open = false; c.t = 0 }
      }
      // Each rack owns its pickup, so neighbouring racks and dropped copies
      // cannot suppress its refill. A partially collected stack still occupies it.
      // (online, a follower: the owner's racks give the items everyone sees)
      if (shareRole !== 'follower') racks.forEach(r => {
        if (r.pickupId !== undefined) {
          const active = pickups.find(p => p.id === r.pickupId)
          if (active) {
            if (r.spawnX !== r.x || r.spawnY !== r.y || active.room !== r.room) {
              active.x = r.x; active.y = (r.y ?? groundY) - RACK_ITEM_START; active.vy = 0; active.resting = false
              if (r.room) active.room = r.room; else delete active.room
              r.spawnX = r.x; r.spawnY = r.y
            }
            r.t = 0; return
          }
          r.pickupId = undefined; r.t = 0
          if (r.respawnDelay > 0) return
        }
        // its "Limite de reposição": the first item and that many more, then it stays empty
        if (r.refillLimit !== undefined && r.given > r.refillLimit) return
        r.t += dt
        if (r.t + 1e-9 >= r.respawnDelay) {
          r.pickupId = nextId++; r.given++
          r.spawnX = r.x; r.spawnY = r.y
          pickups.push({ id: r.pickupId, owned: fresh(r.item, r.cageSouls), x: r.x, y: (r.y ?? groundY) - RACK_ITEM_START, vy: 0, resting: false, noPick: 0, ...(r.room ? { room: r.room } : {}) }); r.t = 0
        }
      })

      // targets: knockback, wobble, fall and come back
      // enemies move; the ones that finished dying leave
      // the owner's enemies (online, another browser owns the lobby) only glide to where the owner has them
      targets.forEach(t => { if (t.mirror) glideMirror(t, dt) })
      targets.forEach(t => { if (t.blast && !t.mirror) { t.x -= t.blast.x; t.y -= t.blast.y } })
      const e = env(groundY, body.x, body.y)
      doors.step(dt)
      // each target on the time of where it is (its middle)
      const tdt = (t: { x: number; y: number; h: number }) => frameDt * foeTimeAt(t.x, t.y - t.h / 2)
      for (const t of targets) if (t.snap && (t.snap.t += tdt(t)) >= HEAD_SNAP.time) delete t.snap
      stepFormations(targets.some(t => t.mirror) ? targets.filter(t => !t.mirror) : targets, dt, e, foeTimeAt)
      for (let i = targets.length - 1; i >= 0; i--) {
        const t = targets[i]
        if ((t.kind === 'alien' || t.kind === 'zombie') && !t.mirror && !stepEnemy(t, tdt(t), e)) {
          if (t.kind === 'zombie' && t.state === 'dead') {
            if (t.blast) { t.x += t.blast.x; t.y += t.blast.y }
            enemyEffects.rest(t)
          }
          targets.splice(i, 1)
        }
      }
      if (chain.waiting) chain.step(id => targets.reduce((n, t) => n + (t.wave === id && t.deadT <= 0 && t.state !== 'dead' && t.state !== 'converted' ? 1 : 0), 0))
      hordeNotes()
      stepGroove(dt)
      // the undead: fall, lie, get up and wander, fly as birds (and whistle), leave once the music ends
      targets.push(...pendingUndead.splice(0))
      for (let i = targets.length - 1; i >= 0; i--) {
        const t = targets[i]
        if (t.kind !== 'undead') continue
        // online, the lobby owner's undead bird on this browser: it whistles and drops on this browser's players too
        // (each browser keeps its own clock for them; the owner's own whistles go to its own players)
        if (t.mirror) { mirrorBirdStep(t, tdt(t)); continue }
        const u = t.data as UndeadState, dt = tdt(t)
        t.animT += dt
        // an undead bird may rest on a wire after circling a while, and runs from whoever comes near
        if (u.bird && u.perch !== null && perchWorld?.spans.length && t.deadT <= 0) {
          const type = BIRDS[u.bird], pp = birdPerchParams(type.perch)
          if (u.perch === undefined && u.phase === 'bird' && u.t > 2.5) u.perch = Math.random() < pp.perchChance ? perchStart(perchWorld, t.x, t.y - t.h / 2, pp) : null
          if (u.perch) {
            const pos = { x: t.x, y: t.y - t.h / 2, face: t.face }
            if (perchStep(perchWorld, u.perch, pos, dt, pp) === 'done') { u.perch = null; u.phase = 'leave'; u.t = 0; u.dir = pos.face >= 0 ? 1 : -1 }
            else {
              t.x = pos.x; t.y = pos.y + t.h / 2; t.face = pos.face; t.animT += dt
              u.whistleIn -= dt
              if (u.whistleIn <= 0) { u.whistleIn = whistleTime(type); whistle(t.x, t.y - t.h / 2, type, u.params.mode) }
              if (type.poop) undeadPoops(t, u, type.poop, dt)
              continue
            }
          }
        }
        if (!stepUndead(t, u, dt, { boxes, groundY, viewL: view.l, viewR: view.r, playing, rand: Math.random, gravity: gravityAt, sky: birdSky })) { targets.splice(i, 1); continue }
        if (u.bird && u.phase === 'bird' && t.deadT <= 0) {
          const type = BIRDS[u.bird]
          u.whistleIn -= dt
          if (u.whistleIn <= 0) { u.whistleIn = whistleTime(type); whistle(t.x, t.y - t.h / 2, type, u.params.mode) }
          if (type.poop) undeadPoops(t, u, type.poop, dt)
        }
      }
      // the creatures alive in the world, for the switches' limit (counted once, only when one is on)
      let alive = -1
      const aliveNow = () => alive >= 0 ? alive : (alive = targets.filter(g => (g.kind === 'alien' || g.kind === 'zombie') && g.deadT <= 0 && g.state !== 'dead').length)
      targets.forEach(t => {
        if (t.kind !== 'dummy' && t.kind !== 'button') return
        const dt = tdt(t)
        t.flash = Math.max(0, t.flash - dt)
        if (t.press) stepPress(t.press, dt)
        if (t.deny) t.deny = Math.max(0, t.deny - dt)
        stepGate(t, t.x, t.y - t.h / 2, dt)
        if (t.hordeSwitch?.on && (t.label === 'aliens' || t.label === 'zombies')) {
          const n = stepSwitch(t.hordeSwitch, dt, aliveNow())
          if (n > 0) { autoSpawns.push({ what: t.label, n, ...(t.label === 'aliens' ? { ...(t.hordeAliens ? { cfg: t.hordeAliens } : {}), y: t.y } : {}), ...(t.key ? { b: t.key } : {}) }); alive += n }
        }
        if (t.kind === 'button') return
        t.wobble *= Math.pow(0.02, dt)
        t.x += t.vx * dt; t.vx *= Math.pow(0.004, dt)
        t.x += (t.home - t.x) * Math.min(1, 1.5 * dt)
        if (t.dummy) { t.dummy.tipT = Math.max(0, t.dummy.tipT - dt); t.dummy.crackT = Math.max(0, t.dummy.crackT - dt); if (t.dummy.hold) t.dummy.hold = Math.max(0, t.dummy.hold - dt) }
      })

      targets.forEach(t => {
        if (t.mirror) return
        // the gale pushes the enemies and the training dummies; a hurricane takes them round
        if (air && air.push.bodies > 0 && t.kind !== 'button' && t.deadT <= 0 && !hooked.has(t) && !(t.kind === 'undead' && (t.data as UndeadState).bird)) {
          const x = t.x + (t.blast?.x ?? 0), y = t.y + (t.blast?.y ?? 0) - t.h / 2, pull = air.pull(t, x, y, tdt(t)), wind = pull ?? air.wind(x, y)
          if (pull) { const m = t.blast ??= { x: 0, y: 0, vx: 0, vy: 0 }; m.vx = pull.vx; m.vy = pull.vy }
          else if ('x' in wind && Math.abs(wind.x) > 60) blowAlong(t.blast ??= { x: 0, y: 0, vx: 0, vy: 0 }, { x: wind.x, y: 0 }, 0.8 * air.push.bodies, tdt(t))
        }
        if (!t.blast) return
        // (one a hook is pulling moves only with the pull)
        if (!hooked.has(t)) stepBlastMotion(t.blast, tdt(t))
        t.x += t.blast.x; t.y += t.blast.y
      })

      // every target: the stillness of a note wears off; answers cool down
      targets.forEach(t => {
        const dt = tdt(t)
        if (t.stun && !t.mirror) t.stun = Math.max(0, t.stun - dt); if (t.answerCool) t.answerCool = Math.max(0, t.answerCool - dt)
        if (t.shock && (t.shock.left -= dt) <= 0) t.shock = undefined
      })
      // converted enemies leave: birds flap up and away, people run off with little hops
      for (let i = critters.length - 1; i >= 0; i--) {
        const c = critters[i], dt = frameDt * timeAt(c.x, c.y)
        c.t += dt
        const type = c.kind === 'bird' && c.bird ? BIRDS[c.bird] : null
        // a wild bird of a type with the power lets its droppings fall on any boneco under it
        if (type?.poop) birdPoops(c, type.poop.every, type.poop.damage, c.perch ? 0 : c.vx, null, false, true, dt)
        // when it would leave, it may rest on a wire of the Postes and Torres instead (and run from whoever comes near)
        if (type && c.perch === undefined && perchWorld?.spans.length && c.t >= (type.flight === 'leave' ? 0.6 : type.stay)) {
          const pp = birdPerchParams(type.perch)
          c.perch = Math.random() < pp.perchChance ? perchStart(perchWorld, c.x, c.y, pp) : null
        }
        if (type && c.perch && perchWorld) {
          if (perchStep(perchWorld, c.perch, c, dt, birdPerchParams(type.perch)) === 'done') {
            // off the wires: it flies away as it would have
            c.perch = null; c.t = type.stay; c.vx = c.face * rand(110, 160); c.vy = -rand(140, 200)
          } else {
            if (c.whistleIn !== undefined) { c.whistleIn -= dt; if (c.whistleIn <= 0) { c.whistleIn = whistleTime(type); whistle(c.x, c.y, type, null) } }
            continue
          }
        }
        // circling or perched for a while, then away
        const staying = !!type && type.flight !== 'leave' && c.t < type.stay
        if (staying && type) {
          const hx = c.homeX ?? c.x, hy = type.flight === 'perch' ? (c.groundY || (c.groundY = floorUnder({ boxes, groundY }, hx, c.y))) - type.pixel * 4 : (c.homeY ?? c.y)
          const a = c.t * 1.6
          const nx = type.flight === 'circle' ? hx + Math.cos(a) * 80 : hx, ny = type.flight === 'circle' ? hy + Math.sin(a) * 30 : hy
          c.face = nx >= c.x ? 1 : -1
          c.x += (nx - c.x) * Math.min(1, dt * 2.5); c.y += (ny - c.y) * Math.min(1, dt * 2.5)
        } else if (c.kind === 'bird') {
          if (type && type.flight !== 'leave' && c.t - type.stay < dt * 1.5) { c.vx = c.face * rand(110, 160); c.vy = -rand(140, 200) }
          c.vy = Math.max(-260, c.vy - 40 * dt); c.x += c.vx * dt + Math.sin(c.t * 9) * 0.6; c.y += c.vy * dt + Math.sin(c.t * 14) * 1.2
        }
        if (type && c.whistleIn !== undefined) {
          c.whistleIn -= dt
          if (c.whistleIn <= 0) { c.whistleIn = whistleTime(type); whistle(c.x, c.y, type, null) }
        }
        else { c.x += c.vx * dt; c.vy += 1600 * dt; c.y += c.vy * dt; if (c.y >= c.groundY) { c.y = c.groundY; c.vy = Math.random() < 0.02 ? -380 : 0 } }
        if (c.t > 1.2 && c.kind === 'person' && Math.random() < dt * 1.5) texts.push({ x: c.x, y: c.y - (c.look?.child ? 135 : 180), text: Math.random() < 0.5 ? '♥' : '♪', life: 0.9, color: '#ff6b9a', size: 18 })
        const stay = c.bird ? BIRDS[c.bird].stay : 0
        // a bird is gone only once it is out of the Pátio, however far from the players and however long it takes
        // (it always climbs, so it gets there); the people still go with the time or off the scene
        if (c.kind === 'bird' ? birdOut(c.x, c.y, birdSky) : c.t > stay && (c.y < -120 || c.t > 9 + stay || c.x < view.l - 500 || c.x > view.r + 500)) critters.splice(i, 1)
      }
      // the souls flying free: each one flies with its owner; called back, it leaves for their Gaiola in its turn
      soulClock += dt
      // what they do needs each owner's fall, the floors and the beat; what they did to a player wears off
      actGround = ctx
      for (const id of new Set(freed.map(f => f.owner))) trackFall(id, dt)
      aimSways.forEach((j, id) => { j.left -= dt; if (j.left <= 0) aimSways.delete(id) })
      detunes.forEach((d, id) => { d.left -= dt; if (d.left <= 0) detunes.delete(id) })
      locks.forEach((left, id) => { if (left > dt) locks.set(id, left - dt); else locks.delete(id) })
      const beatNow = Math.floor(music.beat), onBeat = !Number.isNaN(actBeat) && beatNow !== actBeat
      actBeat = beatNow
      for (let i = freed.length - 1; i >= 0; i--) {
        const f = freed[i]
        f.t += dt
        if (f.away !== null) {
          // its owner left the game: it flies up and away
          f.away += dt; f.brain.vy = Math.max(-260, f.brain.vy - 240 * dt); f.x += f.face * 130 * dt; f.y += f.brain.vy * dt
          if (f.away > 5) freed.splice(i, 1)
          continue
        }
        // its owner is in a portal: it is sucked in with them (from where it was to the portal's centre, shrinking) and
        // waits inside; it comes out with them, small as when let out, or pops back by them if they never left
        const transit = soulPortals.get(f.owner)
        if (transit?.mode === 'enter') {
          if (!f.portal) { letGo(f); f.recallIn = null; f.portal = { x: f.x, y: f.y } }
          const u = transit.k * transit.k * (3 - 2 * transit.k)
          f.x = f.portal.x + (transit.x - f.portal.x) * u; f.y = f.portal.y + (transit.y - f.portal.y) * u; f.k = 1 - u
          continue
        }
        if (f.portal) {
          const owner = bodyOf(f.owner)
          const at = transit ?? (owner ? { x: owner.x, y: owner.y - 90 * owner.scale } : null)
          if (!at) continue
          f.portal = null; f.k = undefined
          f.x = at.x; f.y = at.y; f.t = 0; f.brain = createSoulBrain(at.x, at.y, f.params); f.roam = newSoulRoam(f.params); f.clock = newActClock(f.act)
        }
        if (f.recallIn !== null) {
          f.recallIn -= dt
          // its turn: it leaves for the cage that takes it; with none left (they filled up meanwhile) it stays out
          const cage = f.recallIn <= 0 ? cageFor(f.owner) : null
          if (f.recallIn <= 0 && !cage) f.recallIn = null
          else if (cage) { letGo(f); freed.splice(i, 1); abductions.push({ soul: f.soul, owner: f.owner, x: f.x, y: f.y, t: 0, cage }); sound('puff', null); continue }
        }
        const her = bodyOf(f.owner)
        if (!her) continue
        // called back, it drops everything; off doing something, it does not follow
        if (f.job && (f.recallIn !== null || !soulJobStep(f, her, dt))) letGo(f)
        if (f.job) { roamLift(f.roam); continue }
        // out exploring (on its way to a wire, a tree, a platform or an object, or resting there), it does not follow
        if (!soulRoamStep(f.roam, f.brain, f, her, f.params, perchWorld, dt)) soulFollowStep(f.brain, f, her, f.params, { beat: beatNow, air: soulAir }, dt)
        // it keeps away from the other players (never from its owner); called back, it minds nobody
        if (f.recallIn === null) soulFleeStep(f.roam, f.brain, f, strangerNear(f), f.params, perchWorld, soulAir, dt)
        if (f.recallIn === null) {
          soulActs(f, her, dt, onBeat)
          birdPoops(f, f.act.poopEvery, f.act.poopDamage, f.brain.vx, f.owner, f.act.poopSpare, true, dt)
        }
      }
      spreadSouls(freed, dt)
      stepPoops(dt)
      // online: the other browsers' souls glide to where they are; what was asked and never answered is forgotten
      for (const m of soulMirrors) glideSoulMirror(m, dt)
      asked.forEach((a, key) => { if ((a.t += dt) > TAKE_WAIT * 2) asked.delete(key) })
      takenFoes.forEach((left, id) => { if (left > dt) takenFoes.set(id, left - dt); else takenFoes.delete(id) })
      // souls on their way: each one counts in the cage that kept its place when it gets there (it glows blue). A cage
      // that left its player meanwhile gives the place to another of theirs; with nowhere to go, the soul flies free
      for (const a of stepAbductions(abductions, dt)) {
        const theirs = cagesOf(a.owner)
        const cage = a.cage && a.cage.souls.length < a.cage.cap && theirs.some(o => o.cage === a.cage) ? a.cage : cageFor(a.owner)
        if (cage) { cage.souls.push(a.soul); flashCage(cage, 'gain') }
        else if (a.soul.species === 'chick') chickReleases.push({ soul: a.soul, owner: a.owner, x: a.x, y: a.y })
        else flyFree(a.soul, a.owner, a.x, a.y)
      }
      // the scared birds land where they were going
      stepScares(scares, dt)
      // the Piks on their way to a bag, and every bag (its way in, a torn one's last moments)
      stepPikFlights(pikFlights, dt)
      purses.forEach(q => stepPurse(q, dt))
      // every cage's glow and way in (the ones lying in the world keep still), and the shake of a catch that did not fit
      cageDeny = Math.max(0, cageDeny - dt); fireDeny = Math.max(0, fireDeny - dt)
      for (const o of cages) stepCage(o.cage!, dt)
      loadouts.forEach((l, id) => { if (id === active) return; l.cageDeny = Math.max(0, l.cageDeny - dt); l.fireDeny = Math.max(0, l.fireDeny - dt); for (const o of l.cages) stepCage(o.cage!, dt) })
      for (let i = puffs.length - 1; i >= 0; i--) { puffs[i].t += dt; if (puffs[i].t >= puffs[i].life) puffs.splice(i, 1) }
      for (let i = stickTaps.length - 1; i >= 0; i--) if ((stickTaps[i].t += dt) > TAP_MARK_TIME) stickTaps.splice(i, 1)
      for (let i = sparks.length - 1; i >= 0; i--) { const s = sparks[i]; s.life -= dt; s.vy += 600 * dt; s.x += s.vx * dt; s.y += s.vy * dt; if (s.life <= 0) sparks.splice(i, 1) }
      for (let i = texts.length - 1; i >= 0; i--) { const t = texts[i]; t.life -= dt; t.y -= 40 * dt; if (t.life <= 0) texts.splice(i, 1) }
    },
  }
}

export type Combat = ReturnType<typeof createCombat>
