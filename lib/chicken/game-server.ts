// Where the Pátio's game server (server/, Colyseus) is. Apart from online-room.ts, so that asking whether there is one
// (the globe's portal, the lobby's entry mode) does not bring the connection's client along.

/* global process */
// ws(s)://host[:port] of the game server; in development it defaults to the one `cd server && npm start` runs
export const GAME_SERVER_URL = (process.env.NEXT_PUBLIC_GAME_SERVER_URL?.trim() || (process.env.NODE_ENV === 'development' ? 'ws://localhost:2567' : '')).replace(/\/$/, '')
export const gameServerAvailable = () => !!GAME_SERVER_URL
