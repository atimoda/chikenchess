import type { Square } from "chess.js";
import type { PlayerProfile } from "../game-progression";
import type { MatchPowerKind } from "../chess-powers";
import type { CreativeSession } from "../music/creative";
import type { HarmonyPlanId } from "../music/harmony";

export type OnlineColor = "w" | "b";
export interface OnlineProfile {
  id: string;
  code: string;
  display_name: string;
  baptismal_name: string;
  profile: PlayerProfile;
}
export interface RoomMember {
  user_id: string;
  color: OnlineColor;
  city_id: string;
  ready: boolean;
  profile: OnlineProfile;
}
export type RoomRole = OnlineColor | "observer";
export type RoomParticipant = Omit<RoomMember, "color"> & { color: OnlineColor | null };
export type RoomManagement =
  | { action: "role"; member: string; role: RoomRole }
  | { action: "remove"; member: string }
  | { action: "bot-role"; role: OnlineColor }
  | { action: "bot-kit"; cityId: string }
  | { action: "insert-bot" | "remove-bot" };
export interface OnlineRoom {
  id: string;
  code: string;
  is_public: boolean;
  status: "open" | "playing" | "closed";
  host_id: string;
  match_id: string | null;
  members: RoomParticipant[];
  bot?: { color: OnlineColor; city_id: string; kit_choice?: string } | null;
}
export interface PublicRoom {
  /** Missing from older backends, which then only refresh the whole list. */
  room_id?: string;
  code: string;
  creator_name: string;
  players: number;
  created_at?: string;
}
export interface RunningGame {
  id: string;
  context_city_id: string;
  updated_at: string;
  color: OnlineColor;
  turn: OnlineColor;
  opponent: { id: string; display_name: string };
  actions?: GameAction[];
}
export interface OnlineFriend {
  id: string;
  sender_id: string;
  status: "pending" | "accepted";
  profile: OnlineProfile;
}
export interface SharedSuggestion {
  uci: string;
  score: number;
  mate?: number | null;
}
export type BoardMusicSettings = Pick<CreativeSession, "root" | "scale"> & {
  harmony: HarmonyPlanId;
};
export type GameAction =
  | {
      kind: "move";
      from: Square;
      to: Square;
      promotion?: string;
      color: OnlineColor;
      reward: "best" | "worst" | null;
      /** A Best-list move paid as Worst for its bad score: Best streak, never doubled. */
      comeback?: boolean;
    }
  | {
      kind: "power";
      power: MatchPowerKind;
      square: Square;
      color: OnlineColor;
      id: number;
    };
export interface MatchUsageCounts {
  freeze: number;
  shield: number;
  undo: number;
  redo: number;
  best: number;
  worst: number;
}
export interface MatchState {
  schema: 1;
  /** Missing settings inherit the host kit's shared musical context. */
  boardMusic?: Partial<BoardMusicSettings>;
  /** A player's own key/scale once they paid to change it during the match (21/12/2026); missing: the shared one. */
  teamMusic?: Partial<Record<OnlineColor, TeamTonality>>;
  actions: GameAction[];
  /** Accepted feature uses over the whole match; Undo does not erase usage. */
  usage?: MatchUsageCounts;
  redo: { actor: OnlineColor; actions: GameAction[] } | null;
  eggs: Record<OnlineColor, number>;
  collected: Record<OnlineColor, number>;
  rewarded: string[];
  suggestions: {
    kind: "best" | "worst";
    moves: SharedSuggestion[];
    position: string;
    expiresAt: number;
    actor: OnlineColor;
  } | null;
  seen: Array<{
    kind: "best" | "worst";
    moves: SharedSuggestion[];
    position: string;
  }>;
  result: {
    winner: OnlineColor | null;
    reason: "checkmate" | "draw" | "resign";
  } | null;
  drawOffer: OnlineColor | null;
  rematchOffer: OnlineColor | null;
}
export interface OnlineMatch {
  id: string;
  room_id: string;
  version: number;
  state: MatchState;
  members: RoomMember[];
  rematch_id: string | null;
  context_city_id?: string;
  bot_color?: OnlineColor | null;
  observing?: boolean;
}
export type TeamTonality = Pick<BoardMusicSettings, "root" | "scale">;
export type MatchCommand =
  | { kind: "board-music"; patch: Partial<BoardMusicSettings> }
  /** `base`: the shared key/scale the client shows. The server ignores it and reads the host kit's (match-tonality.ts). */
  | { kind: "team-tonality"; root: TeamTonality["root"]; scale: TeamTonality["scale"]; base: TeamTonality }
  | { kind: "bot-turn" }
  | {
      kind: "move";
      from: Square;
      to: Square;
      promotion?: string;
      analysis?: {
        position: string;
        best: SharedSuggestion[];
        worst: SharedSuggestion[];
      };
    }
  | { kind: "power"; power: MatchPowerKind; square: Square }
  | {
      kind: "suggest";
      group: "best" | "worst";
      moves: SharedSuggestion[];
      position: string;
    }
  | {
      kind:
        | "undo"
        | "redo"
        | "resign"
        | "offer-draw"
        | "accept-draw"
        | "decline-draw"
        | "offer-rematch"
        | "accept-rematch";
    };
