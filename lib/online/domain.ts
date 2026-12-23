import { Chess, type Square } from "chess.js";
import { z } from "zod";
import { HARMONY_PLAN_IDS } from "../music/harmony";
import { cappedMatchEggs, rankedMoveEggsForPosition, rankedMoveStreakKind, rankedMovesPerList, rankedStreakDoubles, squareEggsExtraMs } from "../egg-rewards";
import { ROOTS, SCALE_NAMES } from "../music/scales";
import { tonalityCost } from "../music/tonality-cost";
import {
  advanceMatchPowers,
  createMatchPower,
  type MatchPower,
  type MatchPowerKind,
} from "../chess-powers";
import {
  makePoweredChess,
  setPoweredChessPowers,
  syncPoweredMoveSan,
  clonePoweredChess,
  freezeApplicationError,
} from "../powered-chess";
import { pickPoweredBotMove } from "../powered-analysis";
import type {
  GameAction,
  MatchState,
  MatchCommand,
  OnlineColor,
  SharedSuggestion,
  TeamTonality,
} from "./types";

const square = z.string().regex(/^[a-h][1-8]$/);
const suggestion = z
  .object({
    uci: z.string().regex(/^[a-h][1-8][a-h][1-8][qrbn]?$/),
    score: z.number().int().min(-1000000).max(1000000),
    mate: z.number().int().min(-1000).max(1000).nullable().optional(),
  })
  .strict();
const suggestions = z.array(suggestion).min(1).max(3);
const position = z.string().max(8000);
const simpleCommands = [
  "undo",
  "redo",
  "resign",
  "offer-draw",
  "accept-draw",
  "decline-draw",
  "offer-rematch",
  "accept-rematch",
  "bot-turn",
] as const;
const tonality = z.object({ root: z.enum(ROOTS), scale: z.enum(SCALE_NAMES) }).strict();
const commandSchema = z.union([
  z
    .object({
      kind: z.literal("team-tonality"),
      root: z.enum(ROOTS),
      scale: z.enum(SCALE_NAMES),
      base: tonality,
    })
    .strict(),
  z
    .object({
      kind: z.literal("board-music"),
      patch: z
        .object({
          root: z.enum(ROOTS).optional(),
          scale: z.enum(SCALE_NAMES).optional(),
          harmony: z.enum(HARMONY_PLAN_IDS).optional(),
        })
        .strict()
        .refine(
          (patch) => Object.keys(patch).length > 0 && Object.values(patch).every(value => value !== undefined),
          "Provide at least one musical setting",
        ),
    })
    .strict(),
  z
    .object({
      kind: z.literal("move"),
      from: square,
      to: square,
      promotion: z.enum(["q", "r", "b", "n"]).optional(),
      analysis: z
        .object({ position, best: suggestions, worst: suggestions })
        .strict()
        .optional(),
    })
    .strict(),
  z
    .object({
      kind: z.literal("power"),
      power: z.enum(["freeze", "shield"]),
      square,
    })
    .strict(),
  z
    .object({
      kind: z.literal("suggest"),
      group: z.enum(["best", "worst"]),
      moves: suggestions,
      position,
    })
    .strict(),
  ...simpleCommands.map((kind) => z.object({ kind: z.literal(kind) }).strict()),
]);

export function parseMatchCommand(value: unknown): MatchCommand {
  return commandSchema.parse(value) as MatchCommand;
}

export function createMatchState(): MatchState {
  return {
    schema: 1,
    actions: [],
    usage: { freeze: 0, shield: 0, undo: 0, redo: 0, best: 0, worst: 0 },
    redo: null,
    eggs: { w: 1, b: 1 },
    collected: { w: 0, b: 0 },
    rewarded: [],
    suggestions: null,
    seen: [],
    result: null,
    drawOffer: null,
    rematchOffer: null,
  };
}

/** Eggs a ranked move of `actor` earns now: x2 from the third in a row (at most 3 with a single Best/Worst move), never past the match cap. */
export function rankedRewardEggs(
  state: Pick<MatchState, "actions" | "eggs">,
  actor: OnlineColor,
  reward: "best" | "worst",
  legalMoves = Infinity,
  comeback = false,
): number {
  return cappedMatchEggs(state.eggs[actor], rankedRewardTotal(state, actor, reward, legalMoves, comeback));
}

/**
 * Whole reward of a ranked move, before the match cap: x2 from the third in a row, at most 3 with a single Best/Worst move.
 * A comeback (Best-list move paid as Worst for its bad score) counts in the Best streak and is never doubled.
 */
export function rankedRewardTotal(
  state: Pick<MatchState, "actions">,
  actor: OnlineColor,
  reward: "best" | "worst",
  legalMoves = Infinity,
  comeback = false,
): number {
  return rankedMoveEggsForPosition(
    (reward === "best" ? 1 : 3) * (rankedStreakDoubles(rankedStreakCount(state, actor, reward, comeback), comeback) ? 2 : 1),
    legalMoves,
  );
}

/** Position of the next ranked move of `actor` in its streak: 1 starts a new one. */
export function rankedStreakCount(
  state: Pick<MatchState, "actions">,
  actor: OnlineColor,
  reward: "best" | "worst",
  comeback = false,
): number {
  const kind = rankedMoveStreakKind(reward, comeback);
  let streak = 1;
  for (const action of [...state.actions].reverse()) {
    if (action.kind !== "move" || action.color !== actor) continue;
    if (!action.reward || rankedMoveStreakKind(action.reward, action.comeback === true) !== kind) break;
    streak++;
  }
  return streak;
}

/** Destination squares of the actor's shared suggestions keep their eggs until this time. */
export function squareEggsUntil(suggestions: NonNullable<MatchState["suggestions"]>): number {
  return suggestions.expiresAt + squareEggsExtraMs();
}

/** The reward any piece earns by landing on a destination square of the visible suggestions. */
export function squareReward(
  state: Pick<MatchState, "suggestions">,
  actor: OnlineColor,
  key: string,
  uci: string,
  now: number,
): RankedReward | null {
  const shared = state.suggestions;
  if (!shared || shared.actor !== actor || shared.position !== key || now > squareEggsUntil(shared)) return null;
  const move = shared.moves.find((m) => m.uci.slice(2, 4) === uci.slice(2, 4));
  if (!move) return null;
  return listedReward(shared.kind, move);
}

/** How a ranked move pays; `comeback` marks a Best-list move paid as Worst. */
export interface RankedReward {
  reward: "best" | "worst";
  comeback: boolean;
}
/** A Best-list move with its own score below -1.00 pawn, or mate against the mover, pays as Worst. */
function listedReward(list: "best" | "worst", move: SharedSuggestion): RankedReward {
  const reward = list === "best" && move.score >= -100 && !(move.mate != null && move.mate < 0) ? "best" : "worst";
  return { reward, comeback: list === "best" && reward === "worst" };
}

/** Each team may apply each power at most once per turn: since the last move. */
export function powerUsedThisTurn(
  state: Pick<MatchState, "actions">,
  power: MatchPowerKind,
  color: OnlineColor,
): boolean {
  const lastMove = state.actions.findLastIndex((action) => action.kind === "move");
  return state.actions
    .slice(lastMove + 1)
    .some((action) => action.kind === "power" && action.power === power && action.color === color);
}

/** JSON actions are the durable format; chess.js's private snapshot is never sent. */
export function replayMatch(state: Pick<MatchState, "actions">) {
  const game = makePoweredChess(new Chess(), []);
  let powers: MatchPower[] = [];
  const positions: Chess[] = [clonePoweredChess(game, powers)];
  for (const action of state.actions) {
    if (action.kind === "power") {
      powers = [
        ...powers.filter(
          (p) => !(p.kind === action.power && p.square === action.square),
        ),
        createMatchPower(action.power, action.square, game, action.id),
      ];
      setPoweredChessPowers(game, powers);
      if (!game.moves().length && clonePoweredChess(game, []).moves().length) {
        powers = [];
        setPoweredChessPowers(game, powers);
      }
      positions[positions.length - 1] = clonePoweredChess(game, powers);
    } else {
      const move = game.move({
        from: action.from,
        to: action.to,
        promotion: action.promotion,
      });
      powers = advanceMatchPowers(powers, move, game, game.history().length);
      setPoweredChessPowers(game, powers);
      syncPoweredMoveSan(game, move);
      if (
        powers.length &&
        !game.moves().length &&
        clonePoweredChess(game, []).moves().length
      ) {
        powers = [];
        setPoweredChessPowers(game, powers);
      }
      positions.push(clonePoweredChess(game, powers));
    }
  }
  return { game, powers, positions };
}

export function matchPosition(state: Pick<MatchState, "actions">): string {
  const { game, powers } = replayMatch(state);
  return positionFor(game, powers);
}

function positionFor(game: Chess, powers: MatchPower[]) {
  const ply = game.history().length;
  // Exclude command IDs and FEN clocks, so Undo or a repeated position cannot farm a reward.
  const identity = powers.map(
    ({ id: _id, blocksOnPly, trapUntilPly, ...power }) => ({
      ...power,
      blocksOnPly: blocksOnPly - ply,
      ...(trapUntilPly === undefined
        ? {}
        : { trapUntilPly: trapUntilPly - ply }),
    }),
  );
  return JSON.stringify([
    game.fen().split(" ").slice(0, 4).join(" "),
    identity,
  ]);
}

function reject(message: string): never {
  throw new Error(message);
}
function spend(state: MatchState, actor: OnlineColor, amount: number) {
  if (state.eggs[actor] < amount)
    reject(
      `You need ${amount - state.eggs[actor]} more golden egg(s) to use this`,
    );
  state.eggs[actor] -= amount;
}
function validateSuggestions(game: Chess, moves: SharedSuggestion[]) {
  const legal = new Set(
    game
      .moves({ verbose: true })
      .map((m) => `${m.from}${m.to}${m.promotion ?? ""}`),
  );
  if (
    new Set(moves.map((m) => m.uci)).size !== moves.length ||
    moves.some((m) => !legal.has(m.uci))
  )
    reject("Invalid move suggestions");
}
function clearSuggestions(state: MatchState) {
  state.suggestions = null;
  state.seen = [];
}
function rewardFor(
  state: MatchState,
  game: Chess,
  key: string,
  uci: string,
  analysis?: Extract<MatchCommand, { kind: "move" }>["analysis"],
): RankedReward | null {
  const legalMoves = game.moves().length;
  if (legalMoves < 2) return null;
  // Only the head of each list earns eggs; positions with few moves reward fewer.
  const count = rankedMovesPerList(legalMoves);
  for (const seen of state.seen) {
    if (seen.position !== key) continue;
    const move = seen.moves.slice(0, count).find((m) => m.uci === uci);
    if (move) return listedReward(seen.kind, move);
  }
  if (analysis?.position !== key) return null;
  validateSuggestions(game, analysis.best);
  validateSuggestions(game, analysis.worst);
  const best = analysis.best.slice(0, count).find((m) => m.uci === uci);
  if (best) return listedReward("best", best);
  const worst = analysis.worst.slice(0, count).find((m) => m.uci === uci);
  return worst ? listedReward("worst", worst) : null;
}

/** Serial command evaluation; Postgres rechecks identity/version and commits atomically. */
export function applyMatchCommand(
  original: MatchState,
  actor: OnlineColor,
  input: unknown,
  now = Date.now(),
  /** The host kit's key/scale, from the server (lib/online/match-tonality.ts). `base` in the command is only what a client says. */
  trustedTonality?: TeamTonality,
): MatchState {
  const command = parseMatchCommand(input);
  if (command.kind === "bot-turn") reject("The bot chooses its own move");
  const state: MatchState = globalThis.structuredClone(original);
  state.usage = {
    freeze: Math.max(0, state.usage?.freeze ?? 0),
    shield: Math.max(0, state.usage?.shield ?? 0),
    undo: Math.max(0, state.usage?.undo ?? 0),
    redo: Math.max(0, state.usage?.redo ?? 0),
    best: Math.max(0, state.usage?.best ?? 0),
    worst: Math.max(0, state.usage?.worst ?? 0),
  };
  const { game, powers } = replayMatch(state);
  if (command.kind === "offer-rematch" || command.kind === "accept-rematch") {
    if (!state.result) reject("The match has not ended");
    if (command.kind === "accept-rematch") {
      if (!state.rematchOffer || state.rematchOffer === actor)
        reject("No rematch invitation to accept");
      state.rematchOffer = null;
    } else state.rematchOffer = actor;
    return state;
  }
  if (state.result) reject("This match has ended");
  if (command.kind === "board-music") {
    const tonal = command.patch.root !== undefined || command.patch.scale !== undefined;
    // the shared key/scale is set before the first move; from then on each player pays for their own (team-tonality)
    // (a key already paid for stays, even after an Undo back to the first move)
    if (tonal && (state.actions.length > 0 || state.teamMusic))
      reject("Each player changes their own key once the match started");
    state.boardMusic = { ...state.boardMusic, ...command.patch };
    return state;
  }
  if (command.kind === "team-tonality") {
    const context = trustedTonality ?? command.base;
    const shared = {
      root: state.boardMusic?.root ?? context.root,
      scale: state.boardMusic?.scale ?? context.scale,
    };
    state.boardMusic = { ...state.boardMusic, ...shared };
    const own = state.teamMusic?.[actor] ?? shared;
    if (own.root === command.root && own.scale === command.scale)
      reject("That is already your key");
    const other = state.teamMusic?.[actor === "w" ? "b" : "w"] ?? shared;
    const cost = tonalityCost({ root: command.root, scale: command.scale }, other);
    if (cost > 0) spend(state, actor, cost);
    state.teamMusic = { ...state.teamMusic, [actor]: { root: command.root, scale: command.scale } };
    return state;
  }
  if (command.kind === "resign") {
    state.result = { winner: actor === "w" ? "b" : "w", reason: "resign" };
    clearSuggestions(state);
    return state;
  }
  if (command.kind === "offer-draw") {
    state.drawOffer = actor;
    return state;
  }
  if (command.kind === "accept-draw" || command.kind === "decline-draw") {
    if (!state.drawOffer || state.drawOffer === actor)
      reject("No draw offer to answer");
    state.drawOffer = null;
    if (command.kind === "accept-draw") {
      state.result = { winner: null, reason: "draw" };
      clearSuggestions(state);
    }
    return state;
  }
  const key = positionFor(game, powers);
  if (command.kind === "suggest") {
    if (powers.some(p => (p.appliedBy ?? "w") === actor))
      reject("Best/Worst are unavailable while powers are active");
    if (command.position !== key) reject("The board changed; try again");
    if (state.suggestions?.position === key && state.suggestions.kind === command.group && state.suggestions.expiresAt > now)
      reject("Wait for the visible suggestions to expire");
    validateSuggestions(game, command.moves);
    spend(state, actor, 1);
    state.usage[command.group]++;
    const moves = command.moves.slice(0, rankedMovesPerList(game.moves().length));
    state.suggestions = {
      kind: command.group,
      moves,
      position: key,
      expiresAt: now + 3000,
      actor,
    };
    state.seen = [
      { kind: command.group, moves, position: key },
      ...state.seen.filter(
        (s) => s.kind !== command.group && s.position === key,
      ),
    ];
    return state;
  }
  if (command.kind === "undo") {
    const index = state.actions.findLastIndex(
      (a) => a.kind === "move" && a.color === actor,
    );
    if (index < 0) reject("No move of yours to undo");
    spend(state, actor, 2);
    state.usage.undo++;
    state.redo = { actor, actions: state.actions.slice(index) };
    state.actions = state.actions.slice(0, index);
    clearSuggestions(state);
    state.drawOffer = null;
    return state;
  }
  if (game.turn() !== actor) reject("Wait for your turn");
  if (command.kind === "redo") {
    if (!state.redo || state.redo.actor !== actor)
      reject("No continuation of yours to redo");
    state.actions.push(...state.redo.actions);
    state.redo = null;
    state.usage.redo++;
    clearSuggestions(state);
    state.drawOffer = null;
  } else if (command.kind === "power") {
    if (state.actions.length >= 768) reject("Match action limit reached");
    if (powerUsedThisTurn(state, command.power, actor))
      reject(`${command.power === "freeze" ? "Freeze" : "Shield"} can be used once per turn`);
    const power = createMatchPower(command.power, command.square as Square, game, state.actions.length + 1);
    const freezeError = freezeApplicationError(game, powers, power);
    if (freezeError) reject(freezeError);
    spend(state, actor, 3);
    state.usage[command.power]++;
    state.actions.push({
      kind: "power",
      power: command.power,
      square: command.square as Square,
      color: actor,
      id: state.actions.length + 1,
    });
    state.redo = null;
    clearSuggestions(state);
  } else if (command.kind === "move") {
    if (state.actions.length >= 768) reject("Match action limit reached");
    const uci = `${command.from}${command.to}${command.promotion ?? ""}`;
    const legalMoves = game.moves().length;
    const ranked =
      (legalMoves > 1 ? squareReward(state, actor, key, uci, now) : null) ??
      rewardFor(state, game, key, uci, command.analysis);
    const reward = ranked?.reward ?? null;
    const comeback = ranked?.comeback ?? false;
    // Powered adapter validates castling, en passant, frozen movement and protected captures.
    game.move({
      from: command.from,
      to: command.to,
      promotion: command.promotion,
    });
    state.actions.push({
      kind: "move",
      from: command.from,
      to: command.to,
      promotion: command.promotion,
      color: actor,
      reward,
      ...(comeback ? { comeback: true } : {}),
    });
    const rewardKey = `${actor}|${key}|${uci}`;
    if (reward && !state.rewarded.includes(rewardKey)) {
      // The move was already pushed: count the streak before it.
      const total = rankedRewardTotal({ actions: state.actions.slice(0, -1) }, actor, reward, legalMoves, comeback);
      const earned = cappedMatchEggs(state.eggs[actor], total);
      state.eggs[actor] += earned;
      // `collected` holds the eggs earned with a full counter: the settlement adds them as historic points.
      state.collected[actor] += total - earned;
      state.rewarded.push(rewardKey);
    }
    state.redo = null;
    state.drawOffer = null;
    clearSuggestions(state);
  }
  const next = replayMatch(state).game;
  if (next.isCheckmate())
    state.result = {
      winner: next.turn() === "w" ? "b" : "w",
      reason: "checkmate",
    };
  else if (next.isDraw()) state.result = { winner: null, reason: "draw" };
  if (state.result) clearSuggestions(state);
  return state;
}

export function applyLobbyBotTurn(original: MatchState, color: OnlineColor, now: number, random?: () => number): MatchState {
  const { game, powers } = replayMatch(original);
  if (original.result || game.turn() !== color) reject("It is not the bot’s turn");
  const move = pickPoweredBotMove(game, powers, random);
  if (!move) reject("The bot has no legal move");
  return applyMatchCommand(original, color, { kind: "move", from: move.from, to: move.to, promotion: move.promotion }, now);
}

/**
 * Music events both peers can rebuild from the durable action list: powers at the
 * ply they were cast, and ranked Best/Worst moves at the ply they completed.
 */
export function onlineActionEvents(actions: readonly GameAction[]) {
  const events: Array<{ trigger: "freeze" | "shield" | "playBest" | "playWorst"; color: OnlineColor; ply: number }> = [];
  let ply = 0;
  for (const action of actions) {
    if (action.kind === "power") events.push({ trigger: action.power, color: action.color, ply });
    else {
      ply++;
      if (action.reward) events.push({ trigger: action.reward === "best" ? "playBest" : "playWorst", color: action.color, ply });
    }
  }
  return events;
}
