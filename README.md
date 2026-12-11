# Wavelength

A free, original, local-first music player. Plays music files you own — no account,
no subscription, no ads, no tracking. Everything (songs, playlists, likes) is stored
in your browser's IndexedDB on your own machine.

## Run it
- **Easiest:** double-click `index.html` (Chrome/Edge/Firefox).
- **Or serve it:** from this folder run `python -m http.server 5178` and open http://localhost:5178

## Discover — search and stream (no downloads)
Open **Discover** in the sidebar and search for any song. Results stream directly from:
- **YouTube** — full songs via YouTube's official embedded player (shown as a small video card,
  as YouTube requires). Needs a free API key: ⚙ Settings → paste key. Get one at
  console.cloud.google.com → new project → enable "YouTube Data API v3" → Credentials → API key.
- **iTunes** — the mainstream catalog, 30-second previews (no setup).
- **Audius** — full tracks from independent artists (no setup).
- **Internet Archive** — public-domain / Creative Commons recordings (no setup).

Click ▶ to play, **+ Add** to save to your library or playlists. Saved songs stream when played (internet needed).

## Use it
- Click **Add music** or drag audio files (mp3, m4a, flac, wav, ogg, opus…) onto the window.
- Double-click a song to play. Right-click (or ⋯) for Play next, Add to queue, Add to playlist, Like, Delete.
- Create playlists from the sidebar. ♥ songs to collect them in Liked Songs.

### Keyboard shortcuts
| Key | Action |
|-----|--------|
| Space | Play / pause |
| ← / → | Seek −5s / +5s |
| Shift + ← / → | Previous / next track |
| M | Mute |
| / | Focus search |

## Free music sources (legal)
Need music? These offer free, legally downloadable tracks:
Free Music Archive (freemusicarchive.org), Jamendo (jamendo.com), Internet Archive audio
(archive.org/details/audio), ccMixter (ccmixter.org), Musopen (musopen.org — public-domain classical).

## Project structure
```
index.html        app shell
css/styles.css    styles
js/db.js          IndexedDB storage (tracks, audio blobs, playlists)
js/metadata.js    ID3 tag + duration parsing
js/player.js      audio engine: queue, shuffle, repeat, media keys
js/app.js         UI, routing, views, import, shortcuts
SPEC.md           module contracts
```
