-- PigChicKen's songs: a clean slate for the jukebox's example songs (lib/pigchicken/example-songs.ts, in the code).
-- Every song saved in any account is deleted, as the owner of the project asked on 04/12/2026. The table, its
-- functions and permissions stay as they are. Each browser that had synced a song sees it gone from the account on
-- its next sync and drops it too (lib/pigchicken/song-online.ts).
delete from online_private.pigchicken_songs;
