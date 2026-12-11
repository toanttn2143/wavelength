# Wavelength — Build Spec (owned by Project Lead)

An original, free, local-first music player web app. Plays the user's own audio files.
No accounts, no server, no external dependencies, no build step. Original name and visual
design — do NOT use any other product's name, logo, colors-as-branding, or copy.

## Tech rules
- Plain HTML + CSS + vanilla JS. **Classic `<script>` tags (NOT ES modules)** so the app works
  when `index.html` is double-clicked (file://) as well as when served.
- Everything shares one global namespace: `window.WL = window.WL || {};`
- Each file assigns only its own key on `WL` (e.g. `WL.db = {...}`). Never overwrite another key.
- Script load order in index.html: `js/db.js`, `js/metadata.js`, `js/player.js`, `js/app.js`.
- No network requests. No CDN fonts (use a system font stack).
- All async APIs return Promises.

## File ownership (one agent per file group — do not edit files you don't own)
| Owner        | Files |
|--------------|-------|
| Data agent   | `js/db.js`, `js/metadata.js` |
| Player agent | `js/player.js` |
| UI agent     | `index.html`, `css/styles.css`, `js/app.js` |
| Project lead | `SPEC.md`, `README.md`, integration fixes |

## Data model
```js
Track = {
  id: string,            // crypto.randomUUID()
  title: string,         // from tags, else filename without extension
  artist: string,        // from tags, else "Unknown Artist"
  album: string,         // from tags, else "Unknown Album"
  duration: number,      // seconds (0 if unknown)
  addedAt: number,       // Date.now()
  liked: boolean,
  artUrl: string|null,   // data: URL of embedded cover art, or null
  // the audio Blob is stored separately in the "blobs" store, keyed by track id
}
Playlist = { id: string, name: string, trackIds: string[], createdAt: number }
```

## WL.db  (js/db.js) — IndexedDB database "wavelength", version 1
Stores: `tracks` (keyPath id), `blobs` (key = track id, value = Blob), `playlists` (keyPath id).
```
WL.db.init(): Promise<void>
WL.db.addTrack(track: Track, blob: Blob): Promise<Track>
WL.db.getAllTracks(): Promise<Track[]>          // sorted by addedAt desc
WL.db.getTrack(id): Promise<Track|undefined>
WL.db.updateTrack(id, patch: Partial<Track>): Promise<Track>
WL.db.deleteTrack(id): Promise<void>            // also removes blob and id from every playlist
WL.db.getBlob(id): Promise<Blob|undefined>
WL.db.getAllPlaylists(): Promise<Playlist[]>    // sorted by createdAt asc
WL.db.createPlaylist(name): Promise<Playlist>
WL.db.renamePlaylist(id, name): Promise<Playlist>
WL.db.deletePlaylist(id): Promise<void>
WL.db.addToPlaylist(playlistId, trackId): Promise<Playlist>   // no duplicates
WL.db.removeFromPlaylist(playlistId, trackId): Promise<Playlist>
WL.db.getSetting(key, fallback): Promise<any>   // small "settings" kept in localStorage is fine
WL.db.setSetting(key, value): Promise<void>
```

## WL.metadata  (js/metadata.js)
```
WL.metadata.parse(file: File): Promise<{title, artist, album, duration, artUrl}>
```
- Parse ID3v2.3/2.4 (TIT2, TPE1, TALB, APIC) from MP3s; handle text encodings 0–3 and
  unsynchronisation flags reasonably. Optionally ID3v1 fallback. Unknown formats → fallbacks.
- duration: load the file into a temporary `Audio` element via object URL, read `duration`
  on `loadedmetadata` (timeout 5s → 0), then revoke the URL.
- Never throw for bad files: always resolve with fallbacks (title = filename minus extension).
- `WL.metadata.isAudio(file): boolean` — accept by MIME `audio/*` or extension
  mp3, m4a, aac, wav, ogg, oga, opus, flac, webm.

## WL.player  (js/player.js) — wraps a single HTMLAudioElement
```
WL.player.setQueue(tracks: Track[], startIndex = 0): Promise<void>  // replaces queue, plays startIndex
WL.player.play(): Promise<void>
WL.player.pause(): void
WL.player.toggle(): void
WL.player.next(): void        // respects shuffle & repeat
WL.player.prev(): void        // if currentTime > 3s restart track, else previous
WL.player.seek(seconds): void
WL.player.setVolume(0..1): void      // persists via localStorage "wl.volume"
WL.player.toggleMute(): void
WL.player.setShuffle(bool): void     // persists "wl.shuffle"
WL.player.cycleRepeat(): 'off'|'all'|'one'   // persists "wl.repeat"
WL.player.addToQueue(track): void    // append to "up next"
WL.player.playNext(track): void      // insert right after current
WL.player.removeFromQueue(index): void
WL.player.jumpTo(index): void        // index into getQueue()
WL.player.getState(): {
  current: Track|null, index: number, queue: Track[] /* in play order */,
  playing: boolean, currentTime: number, duration: number,
  volume: number, muted: boolean, shuffle: boolean, repeat: 'off'|'all'|'one'
}
WL.player.on(event, handler): unsubscribeFn
```
Events: `'trackchange'` (state), `'statechange'` (state; play/pause/volume/shuffle/repeat/
queue changes), `'timeupdate'` ({currentTime, duration}), `'error'` (Error).
- Load audio via `WL.db.getBlob(track.id)` → `URL.createObjectURL`; revoke the previous URL.
- Shuffle: keep an original order and a shuffled order; current track stays current when toggled.
- End of queue with repeat 'off' → stop, stay on last track.
- Integrate `navigator.mediaSession` (metadata with artwork if artUrl; play/pause/next/prev/seekto).
- If a blob is missing, emit 'error' and skip to next.

## v2: Online catalog search (Discover)
Network requests are now allowed ONLY to these free, legal, keyless, CORS-enabled APIs:
- **Audius** (independent artists, full tracks): `https://api.audius.co/v1/tracks/search?query=Q&limit=N&app_name=wavelength`
  → `data[]` with `id, title, duration, user.name, artwork['480x480'], genre`.
  Stream URL: `https://api.audius.co/v1/tracks/<id>/stream?app_name=wavelength` (redirects to audio/mpeg).
- **Internet Archive** (public domain / Creative Commons):
  search `https://archive.org/advancedsearch.php?q=<Q> AND mediatype:audio&fl[]=identifier&fl[]=title&fl[]=creator&rows=N&output=json`,
  then per item `https://archive.org/metadata/<identifier>` → `files[]`; playable = names ending `.mp3`
  (prefer `format` "VBR MP3"/"MP3"; skip `_sample`/derivative dupes). Stream URL:
  `https://archive.org/download/<identifier>/<encodeURIComponent(name)>`. Art: `https://archive.org/services/img/<identifier>`.

### Track additions (all optional, absent ⇒ local file)
```
source: 'local'|'audius'|'archive'
streamUrl: string|null   // remote tracks play from this URL; they have NO blob
remoteKey: string|null   // e.g. "audius:YmJWK" or "archive:<identifier>/<file>" — for de-duplication
// artUrl may be an https URL for remote tracks
```

### WL.catalog  (js/catalog.js — Data agent) — loaded after metadata.js, before player.js
```
WL.catalog.search(query, { source: 'all'|'audius'|'archive' = 'all', limit = 20 }): Promise<Result[]>
Result = { id /* = remoteKey */, remoteKey, source, title, artist, album, duration, artUrl, streamUrl }
```
- 'all' queries both in parallel, interleaves results; one source failing must not fail the other
  (reject only if all requested sources fail). Archive: fetch metadata for top ~8 items in
  parallel, ≤4 tracks per item, album = item title, artist = creator (string or first of array).
- 8s timeout per request (AbortController). Cache identical queries for the session.
- Results are Track-shaped so they can be passed straight to `WL.player.setQueue` for preview.

### Changes to existing modules
- `WL.db.addTrack(track, blob)` must accept `blob = null` for remote tracks. `deleteTrack` tolerates no blob.
- `WL.player`: if `track.streamUrl` is set, play it directly (do not call getBlob, nothing to revoke).
  Network/decode errors → emit 'error' and skip as today.
- UI: new sidebar item **Discover** (`#/discover`): search box (debounced 400ms, also Enter),
  source chips All / Audius / Internet Archive, results list with art, title, artist, source badge,
  duration, a play button (preview: queue = results list), and **+ Add** button that saves to the
  library (becomes "✓ Added" when `remoteKey` already in library). Results rows also get the
  context menu (Play next, Add to queue, Add to playlist ▸ — which saves to library first).
  Loading skeleton, empty and error states, and an offline notice when `!navigator.onLine`.
  Remote tracks everywhere show a small "streaming" cloud icon. Footer note in Discover:
  "Music from Audius and the Internet Archive — free and legal to stream."
  Load order becomes: db.js, metadata.js, catalog.js, player.js, app.js.

## v3: Mainstream search — iTunes previews + YouTube full tracks (streaming only, never downloading)
Additional allowed endpoints:
- **iTunes Search** (keyless, CORS ok): `https://itunes.apple.com/search?term=Q&media=music&entity=song&limit=N`
  → `results[]`: `trackId, trackName, artistName, collectionName, trackTimeMillis, artworkUrl100`
  (upgrade art by replacing `100x100` with `600x600`), `previewUrl` (30s AAC). source `'itunes'`,
  remoteKey `itunes:<trackId>`, streamUrl = previewUrl, `preview: true`, duration 30.
- **YouTube** (full songs via the official IFrame Player only — no ripping/proxies):
  search `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&videoCategoryId=10&maxResults=N&q=Q&key=KEY`
  (KEY = `WL.db.getSetting('ytApiKey')`; if absent, youtube source is simply skipped and the UI shows a
  "Add a free YouTube API key in Settings to unlock full songs" hint). Optionally one follow-up
  `videos?part=contentDetails&id=...` call to get ISO-8601 durations. Decode HTML entities in titles.
  source `'youtube'`, remoteKey `youtube:<videoId>`, `youtubeId: videoId`, streamUrl null,
  artUrl = snippet.thumbnails.high.url, artist = channelTitle (strip " - Topic", "VEVO"),
  title = video title with the artist prefix "Artist - " stripped when it matches.
- `WL.catalog.search` source option becomes `'all'|'audius'|'archive'|'itunes'|'youtube'`. 'all' = every
  source available (youtube only with a key). Sort/interleave so YouTube & iTunes come first for
  mainstream queries. Quota note: cache YouTube queries in localStorage for 24h.

### Track additions
`youtubeId?: string`, `preview?: boolean` (true for 30s iTunes clips — UI shows a "Preview" badge).

### WL.player — YouTube engine
- If `track.youtubeId`: play through a YouTube IFrame Player (load `https://www.youtube.com/iframe_api`
  lazily once) mounted into the element `#yt-player-host` (UI provides it). Pause the HTMLAudioElement
  while YT plays and vice-versa. Map all controls/state/events onto it: play/pause/seek/volume/mute,
  duration/currentTime (poll every 250ms for 'timeupdate'), ENDED → same next/repeat logic, errors
  (101/150 embedding disabled, 2/5/100) → emit 'error' and skip. Load-token race guard still applies.
- `WL.player.isVideo(): boolean` — true when current track is a YouTube track.

### UI additions
- `#yt-player-host`: YouTube requires the player to be visible (≥200×200). Show it as a floating
  "video card" (bottom-right, above the now-playing bar, 320×180 min 200px tall, rounded, with a
  minimize-to-240px and an expand button) whenever `WL.player.isVideo()`; hide it otherwise
  (do not destroy the iframe; move it off-screen-but-visible is NOT allowed — use display toggle only
  when no YouTube track is current).
- Discover chips: All / YouTube / iTunes previews / Audius / Internet Archive.
- Settings modal (gear icon in sidebar footer): YouTube API key input (stored via setSetting,
  with a "How to get a free key" collapsible: Google Cloud Console → new project → enable
  "YouTube Data API v3" → Credentials → API key), and a "Clear search cache" button.
- Badges: "Preview" for iTunes, "YouTube" / "Audius" / "Archive" source badges.

## UI  (index.html, css/styles.css, js/app.js)
Layout: left sidebar, main content area, bottom "now playing" bar (fixed, full width).
- Sidebar: logo/wordmark "Wavelength" (original simple wave SVG), nav: Home, Search, Library;
  "Liked Songs"; Playlists list with a "+ New playlist" button.
- **Home**: greeting by time of day, "Recently added" grid of album cards, quick "Play all".
  Empty state with big "Add music" call to action + drag-and-drop hint.
- **Search**: live filter on title/artist/album.
- **Library**: tabs Songs / Albums / Artists. Songs = table (#, title+artist, album, date added,
  ♥, duration). Album/artist click → detail view listing its tracks.
- **Liked Songs** and **Playlist** views: header with gradient + art mosaic, big play button,
  track table. Playlist: rename, delete, remove track.
- **Queue panel** (toggle from now-playing bar): now playing + up next, click to jump, remove.
- Track rows: double-click plays (queue = the current list); hover shows play icon; right-click
  or "⋯" menu: Play next, Add to queue, Add to playlist ▸, Like/Unlike, Delete from library.
- Currently playing row highlighted with accent color.
- Now playing bar: art, title, artist, ♥; prev / play-pause / next, shuffle, repeat (off/all/one
  visual states); seek bar with elapsed/total; volume slider + mute; queue toggle.
- Adding music: "Add music" button (file input, multiple, accept audio/*) AND drag-and-drop of
  files anywhere on the window; show a progress toast "Importing 3 / 12…".
- Keyboard: Space play/pause (not when typing in an input), ←/→ seek 5s, Shift+←/→ prev/next,
  M mute, / focuses search.
- Album art fallback: deterministic gradient generated from album name + music-note glyph.
- Hash routing: `#/home`, `#/search`, `#/library/songs|albums|artists`, `#/liked`,
  `#/playlist/<id>`, `#/album/<encoded album>`, `#/artist/<encoded artist>`.
- Visual design: dark theme, ORIGINAL palette — deep navy/ink background (#0d1021-ish),
  accent teal→violet gradient (e.g. #2ee6c5 → #7b5cff). Rounded cards, smooth hover states,
  responsive down to ~700px (sidebar collapses to icons).
- Escape all user-derived text inserted into HTML (tags can contain anything).
