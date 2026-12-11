/* Wavelength — UI controller (classic script). Depends on WL.db, WL.metadata, WL.player. */
(function () {
  'use strict';
  window.WL = window.WL || {};

  /* ======================================================================
   * ICONS
   * ==================================================================== */
  const IC = {
    play: ['f', '<path d="M8 5.6v12.8a1 1 0 0 0 1.52.85l10.4-6.4a1 1 0 0 0 0-1.7L9.52 4.75A1 1 0 0 0 8 5.6z"/>'],
    pause: ['f', '<rect x="6" y="5" width="4.2" height="14" rx="1.3"/><rect x="13.8" y="5" width="4.2" height="14" rx="1.3"/>'],
    next: ['f', '<path d="M6 6.3v11.4a.8.8 0 0 0 1.25.66l8.3-5.7a.8.8 0 0 0 0-1.32l-8.3-5.7A.8.8 0 0 0 6 6.3z"/><rect x="16.6" y="5.5" width="2.4" height="13" rx="1.1"/>'],
    prev: ['f', '<g transform="matrix(-1 0 0 1 24 0)"><path d="M6 6.3v11.4a.8.8 0 0 0 1.25.66l8.3-5.7a.8.8 0 0 0 0-1.32l-8.3-5.7A.8.8 0 0 0 6 6.3z"/><rect x="16.6" y="5.5" width="2.4" height="13" rx="1.1"/></g>'],
    shuffle: ['s', '<path d="M3 7h3c1.6 0 3 .8 3.9 2.1l3.8 5.8c.9 1.3 2.300 2.100 3.900 2.100H20"/><path d="M3 17h3c1.600 0 3-.8 3.900-2.100M13.900 9.100C14.800 7.800 16.200 7 17.800 7H20"/><path d="M17.500 4.500 20 7l-2.500 2.500M17.500 14.500 20 17l-2.500 2.500"/>'],
    repeat: ['s', '<path d="M4 11V9.500A2.500 2.500 0 0 1 6.500 7H19"/><path d="M16.500 4.500 19 7l-2.500 2.500"/><path d="M20 13v1.500a2.500 2.500 0 0 1-2.500 2.500H5"/><path d="M7.500 14.500 5 17l2.500 2.500"/>'],
    'repeat-one': ['s', '<path d="M4 11V9.500A2.500 2.500 0 0 1 6.500 7H19"/><path d="M16.500 4.500 19 7l-2.500 2.500"/><path d="M20 13v1.500a2.500 2.500 0 0 1-2.500 2.500H5"/><path d="M7.500 14.500 5 17l2.500 2.500"/><path d="M11 10.600l1.400-1v5.400"/>'],
    heart: ['s', '<path d="M12 20s-7.500-4.600-9-9.400C2 7.400 4.100 4.500 7.100 4.500c1.800 0 3.600 1 4.900 2.900 1.300-1.900 3.100-2.900 4.900-2.900 3 0 5.100 2.900 4.100 6.100C19.500 15.400 12 20 12 20z"/>'],
    volume: ['s', '<path fill="currentColor" d="M4 9.500v5h3.500l4.500 3.800V5.700L7.500 9.500H4z"/><path d="M15.500 9a4 4 0 0 1 0 6M18 6.500a7.500 7.500 0 0 1 0 11"/>'],
    'volume-low': ['s', '<path fill="currentColor" d="M4 9.500v5h3.500l4.500 3.800V5.700L7.500 9.500H4z"/><path d="M15.500 9a4 4 0 0 1 0 6"/>'],
    'volume-mute': ['s', '<path fill="currentColor" d="M4 9.500v5h3.500l4.500 3.800V5.700L7.500 9.500H4z"/><path d="M16 9.500l5 5M21 9.500l-5 5"/>'],
    queue: ['s', '<path d="M4 6h11M4 11h11M4 16h6"/><path fill="currentColor" d="M15.500 14.500v5.500l4.500-2.750z"/>'],
    home: ['s', '<path d="M4 11l8-6.500 8 6.500v8a1 1 0 0 1-1 1h-4.500v-5.500h-5V20H5a1 1 0 0 1-1-1z"/>'],
    search: ['s', '<circle cx="11" cy="11" r="6.500"/><path d="M16 16l4.500 4.500"/>'],
    library: ['s', '<rect x="4" y="4" width="3.500" height="16" rx="1"/><rect x="10" y="4" width="3.500" height="16" rx="1"/><path d="M15.800 6.300l2.900-.8 3 12.200-2.900.8z"/>'],
    plus: ['s', '<path d="M12 5v14M5 12h14"/>'],
    more: ['f', '<circle cx="5.500" cy="12" r="1.800"/><circle cx="12" cy="12" r="1.800"/><circle cx="18.500" cy="12" r="1.800"/>'],
    note: ['s', '<path d="M9 18V6l10-2v12"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="16.500" cy="16" r="2.500"/>'],
    chevL: ['s', '<path d="M14.500 6l-6 6 6 6"/>'],
    chevR: ['s', '<path d="M9.500 6l6 6-6 6"/>'],
    close: ['s', '<path d="M6 6l12 12M18 6L6 18"/>'],
    edit: ['s', '<path d="M4 20l1-4L16.500 4.500a2 2 0 0 1 2.800 0l.2.2a2 2 0 0 1 0 2.800L8 19z"/>'],
    trash: ['s', '<path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12"/>'],
    check: ['s', '<path d="M5 12.500l4.500 4.500L19 7.500"/>'],
    cloud: ['s', '<path d="M7 18a4 4 0 0 1-.6-7.950A5.500 5.500 0 0 1 17 9.500a4.200 4.200 0 0 1 .5 8.500z"/>'],
    gear: ['s', '<circle cx="12" cy="12" r="3"/><path d="M12 3v2.500M12 18.500V21M3 12h2.500M18.500 12H21M5.600 5.600l1.800 1.800M16.600 16.600l1.800 1.800M5.600 18.400l1.800-1.800M16.600 7.400l1.800-1.800"/>'],
    compass: ['s', '<circle cx="12" cy="12" r="8.500"/><path fill="currentColor" d="M15.500 8.500l-2 5-5 2 2-5z"/>'],
    expand: ['s', '<path d="M14 4h6v6M10 20H4v-6M20 4l-6.500 6.500M4 20l6.500-6.500"/>'],
    minimize: ['s', '<path d="M5 12h14"/>']
  };

  function icon(name, cls) {
    const d = IC[name];
    if (!d) return '';
    const attrs = d[0] === 'f'
      ? 'fill="currentColor"'
      : 'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"';
    return '<svg class="ic' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" ' + attrs + ' aria-hidden="true" focusable="false">' + d[1] + '</svg>';
  }

  /* ======================================================================
   * STATE
   * ==================================================================== */
  const state = {
    tracks: [],            // newest first
    playlists: [],
    trackMap: new Map(),
    albums: [],
    albumMap: new Map(),
    artists: [],
    artistMap: new Map(),
    route: { name: 'home', arg: null },
    query: '',
    ytKey: '',
    discover: { q: '', source: 'all', status: 'idle', results: [], error: '', seq: 0, timer: null }
  };
  const saving = new Map();
  const SRC = { youtube: 'YouTube', itunes: 'iTunes', audius: 'Audius', archive: 'Archive' };
  let viewLists = [];      // lists rendered in the current view: {tracks, queue?, playlistId?}
  let menuEl = null;
  let modalOpen = false;
  let queueOpen = false;
  let seeking = false;
  let refreshTimer = null;
  let lastQueueSig = '';
  const bar = { trackId: undefined, playing: undefined, shuffle: undefined, repeat: undefined, vol: undefined };

  /* ======================================================================
   * UTILS
   * ==================================================================== */
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const enc = encodeURIComponent;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
  const dec = (s) => { try { return decodeURIComponent(s); } catch (e) { return s; } };
  const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
  const stripExt = (n) => String(n || '').replace(/\.[^./\\]+$/, '');

  function fmtTime(sec) {
    sec = Math.max(0, Math.floor(Number(sec) || 0));
    const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    return h ? h + ':' + String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0') : m + ':' + String(s).padStart(2, '0');
  }
  function fmtLong(sec) {
    const m = Math.round((sec || 0) / 60);
    if (m < 60) return Math.max(m, 1) + ' min';
    return Math.floor(m / 60) + ' hr ' + (m % 60) + ' min';
  }
  function fmtDate(ts) {
    if (!ts) return '';
    return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  }
  function hash(s) {
    let h = 2166136261;
    s = String(s || '?');
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function hues(seed) {
    const h = hash(seed);
    const a = h % 360;
    const b = (a + 40 + ((h >>> 9) % 90)) % 360;
    return [a, b];
  }
  function art(url, seed, cls) {
    if (url) return '<div class="art ' + (cls || '') + '"><img src="' + esc(url) + '" alt="" loading="lazy" draggable="false"></div>';
    const hs = hues(seed);
    return '<div class="art art-fallback ' + (cls || '') + '" style="background:linear-gradient(135deg,hsl(' + hs[0] + ',68%,52%),hsl(' + hs[1] + ',70%,32%))">' + icon('note') + '</div>';
  }
  function mosaic(tracks, fallbackIcon) {
    const urls = [];
    for (const t of tracks) { if (t.artUrl && !urls.includes(t.artUrl)) urls.push(t.artUrl); if (urls.length >= 4) break; }
    if (urls.length >= 4) return '<div class="mosaic">' + urls.map((u) => art(u, '')).join('') + '</div>';
    if (urls.length) return art(urls[0], '');
    return '<div class="art art-fallback brand-tile">' + icon(fallbackIcon || 'note') + '</div>';
  }
  function albumArtist(a) { return a.artists.size === 1 ? Array.from(a.artists)[0] : 'Various Artists'; }
  const newId = () => (crypto.randomUUID ? crypto.randomUUID() : 'id-' + Date.now() + '-' + Math.random().toString(16).slice(2));
  const isRemote = (t) => !!(t && (t.streamUrl || t.youtubeId || (t.source && t.source !== 'local')));
  const cloudHtml = (t) => (isRemote(t) ? '<span class="cloud" title="Streaming">' + icon('cloud') + '</span>' : '');
  function badgesHtml(t) {
    let h = '';
    if (t.source && SRC[t.source]) h += '<span class="badge src-' + esc(t.source) + '">' + esc(SRC[t.source]) + '</span>';
    if (t.preview) h += '<span class="badge preview">Preview</span>';
    return h;
  }
  function curTrack() { const s = WL.player.getState(); return s && s.current; }

  /* ======================================================================
   * DATA DERIVATION
   * ==================================================================== */
  function derive() {
    state.trackMap = new Map(state.tracks.map((t) => [t.id, t]));
    const am = new Map(), rm = new Map();
    for (const t of state.tracks) {
      const an = t.album || 'Unknown Album';
      let a = am.get(an);
      if (!a) { a = { name: an, tracks: [], artists: new Set(), artUrl: null, newest: 0 }; am.set(an, a); }
      a.tracks.push(t); a.artists.add(t.artist || 'Unknown Artist');
      if (!a.artUrl && t.artUrl) a.artUrl = t.artUrl;
      a.newest = Math.max(a.newest, t.addedAt || 0);

      const rn = t.artist || 'Unknown Artist';
      let r = rm.get(rn);
      if (!r) { r = { name: rn, tracks: [], albums: new Set(), artUrl: null }; rm.set(rn, r); }
      r.tracks.push(t); r.albums.add(an);
      if (!r.artUrl && t.artUrl) r.artUrl = t.artUrl;
    }
    for (const a of am.values()) a.tracks.reverse();                    // import order
    for (const r of rm.values()) { r.tracks.reverse(); r.tracks.sort((x, y) => (x.album || '').localeCompare(y.album || '')); }
    state.albumMap = am; state.artistMap = rm;
    state.albums = Array.from(am.values());
    state.artists = Array.from(rm.values());
  }

  /* ======================================================================
   * TOASTS & MODALS
   * ==================================================================== */
  function toast(msg, opts) {
    opts = opts || {};
    const el = document.createElement('div');
    el.className = 'toast' + (opts.error ? ' error' : '');
    el.innerHTML = '<div class="t-msg"></div>' + (opts.progress ? '<div class="prog"><i></i></div>' : '');
    $('.t-msg', el).textContent = msg;
    $('#toasts').appendChild(el);
    let timer = null;
    const api = {
      update(m, pct) {
        $('.t-msg', el).textContent = m;
        const i = $('.prog i', el);
        if (i && pct != null) i.style.width = Math.round(pct * 100) + '%';
      },
      close() {
        clearTimeout(timer);
        el.classList.add('out');
        setTimeout(() => el.remove(), 260);
      }
    };
    if (!opts.sticky) timer = setTimeout(api.close, opts.duration || 3000);
    return api;
  }

  function openModal(o) {
    return new Promise((resolve) => {
      const ov = document.createElement('div');
      ov.className = 'modal-ov';
      ov.innerHTML =
        '<div class="modal" role="dialog" aria-modal="true" aria-label="' + esc(o.title) + '">' +
        '<h3>' + esc(o.title) + '</h3>' +
        (o.message ? '<p>' + esc(o.message) + '</p>' : '') +
        (o.input != null ? '<input class="text-input" id="modalInput" maxlength="80" autocomplete="off" spellcheck="false" value="' + esc(o.input) + '">' : '') +
        '<div class="modal-actions"><button class="btn ghost" type="button" data-m="cancel">Cancel</button>' +
        '<button class="btn ' + (o.danger ? 'danger' : 'primary') + '" type="button" data-m="ok">' + esc(o.confirmLabel || 'OK') + '</button></div></div>';
      const input = $('#modalInput', ov);
      const prevFocus = document.activeElement;
      const done = (val) => {
        modalOpen = false; ov.remove();
        if (prevFocus && prevFocus.focus) { try { prevFocus.focus(); } catch (e) { /* ignore */ } }
        resolve(val);
      };
      const ok = () => done(input ? input.value : true);
      ov.addEventListener('mousedown', (e) => { if (e.target === ov) done(input ? null : false); });
      ov.addEventListener('click', (e) => {
        const b = e.target.closest('[data-m]');
        if (!b) return;
        if (b.dataset.m === 'ok') ok(); else done(input ? null : false);
      });
      ov.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') { e.stopPropagation(); done(input ? null : false); }
        else if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') { e.preventDefault(); ok(); }
      });
      modalOpen = true;
      closeMenu();
      $('#modalRoot').appendChild(ov);
      if (input) { input.focus(); input.select(); } else { $('[data-m="ok"]', ov).focus(); }
    });
  }
  const askName = (title, initial, label) => openModal({ title, input: initial, confirmLabel: label });
  const askConfirm = (title, message, label, danger) => openModal({ title, message, confirmLabel: label, danger });

  /* ======================================================================
   * CONTEXT MENU
   * ==================================================================== */
  function closeMenu() {
    if (menuEl) { menuEl.remove(); menuEl = null; }
    $$('.menu-open').forEach((r) => r.classList.remove('menu-open'));
  }

  function showMenu(items, x, y) {
    closeMenu();
    const m = document.createElement('div');
    m.className = 'menu';
    m.setAttribute('role', 'menu');
    const build = (list, parent) => {
      for (const it of list) {
        if (it.sep) { const s = document.createElement('div'); s.className = 'menu-sep'; parent.appendChild(s); continue; }
        const wrap = document.createElement('div');
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'menu-item' + (it.danger ? ' danger' : '');
        b.setAttribute('role', 'menuitem');
        b.innerHTML = '<span class="mi-ic">' + (it.icon ? icon(it.icon) : '') + '</span><span class="mi-label">' + esc(it.label) + '</span>' +
          (it.check ? '<span class="mi-check">' + icon('check') + '</span>' : '') +
          (it.submenu ? '<span class="mi-arrow">' + icon('chevR') + '</span>' : '');
        if (it.submenu) {
          wrap.className = 'has-sub';
          const sub = document.createElement('div');
          sub.className = 'menu submenu';
          build(it.submenu, sub);
          wrap.append(b, sub);
          b.addEventListener('click', (e) => { e.stopPropagation(); wrap.classList.toggle('open'); });
        } else {
          b.addEventListener('click', () => { closeMenu(); if (it.fn) it.fn(); });
          wrap.appendChild(b);
        }
        parent.appendChild(wrap);
      }
    };
    build(items, m);
    document.body.appendChild(m);
    menuEl = m;
    const r = m.getBoundingClientRect();
    m.style.left = Math.max(8, Math.min(x, innerWidth - r.width - 8)) + 'px';
    m.style.top = Math.max(8, Math.min(y, innerHeight - r.height - 8)) + 'px';
    $$('.submenu', m).forEach((sub) => {
      sub.style.display = 'block'; sub.style.visibility = 'hidden';
      const sr = sub.getBoundingClientRect();
      const pr = sub.parentElement.getBoundingClientRect();
      sub.style.display = ''; sub.style.visibility = '';
      if (pr.right + sr.width > innerWidth - 8) sub.classList.add('left');
      if (pr.top + sr.height > innerHeight - 8) sub.classList.add('up');
    });
  }

  function trackMenuItems(t, ctx) {
    const items = [
      { label: 'Play next', icon: 'next', fn: () => { WL.player.playNext(t); toast('Will play next'); } },
      { label: 'Add to queue', icon: 'queue', fn: () => { WL.player.addToQueue(t); toast('Added to queue'); } },
      {
        label: 'Add to playlist', icon: 'plus',
        submenu: [{
          label: 'New playlist…', icon: 'plus',
          fn: async () => { const pl = await createPlaylistFlow(); if (pl) addToPlaylist(pl.id, t.id); }
        }].concat(state.playlists.length ? [{ sep: true }] : [], state.playlists.map((p) => ({
          label: p.name, check: p.trackIds.includes(t.id), fn: () => addToPlaylist(p.id, t.id)
        })))
      },
      { label: t.liked ? 'Remove from Liked Songs' : 'Like', icon: 'heart', fn: () => toggleLike(t.id) }
    ];
    if (ctx && ctx.playlistId) items.push({ label: 'Remove from this playlist', icon: 'close', fn: () => removeFromPlaylist(ctx.playlistId, t.id) });
    items.push(
      { sep: true },
      { label: 'Go to album', icon: 'library', fn: () => { location.hash = '#/album/' + enc(t.album || 'Unknown Album'); } },
      { label: 'Go to artist', icon: 'note', fn: () => { location.hash = '#/artist/' + enc(t.artist || 'Unknown Artist'); } },
      { sep: true },
      { label: 'Delete from library', icon: 'trash', danger: true, fn: () => deleteTrack(t.id) }
    );
    return items;
  }

  function openTrackMenu(t, x, y, ctx, rowEl) {
    if (!t) return;
    showMenu(trackMenuItems(t, ctx), x, y);
    if (rowEl) rowEl.classList.add('menu-open');
  }

  /* ======================================================================
   * RENDER: VIEWS
   * ==================================================================== */
  function regList(tracks, extra) {
    viewLists.push(Object.assign({ tracks }, extra || {}));
    return viewLists.length - 1;
  }

  function emptyState(title, text, withButton) {
    return '<div class="empty"><div class="empty-art"><svg viewBox="0 0 32 32" fill="none" stroke="url(#wlg)" stroke-width="2.6" stroke-linecap="round"><path d="M3 18q3.2-11 6.500 0t6.500 0 6.500 0 6.500 0" opacity=".5"/><path d="M3 13q3.200-11 6.500 0t6.500 0 6.500 0 6.500 0"/></svg></div>' +
      '<h2>' + esc(title) + '</h2><p>' + esc(text) + '</p>' +
      (withButton ? '<button class="btn primary big" type="button" data-act="add-music">' + icon('plus') + 'Add music</button><div class="drop-hint">or drag &amp; drop audio files anywhere on this window</div><a class="btn ghost big" href="#/discover">' + icon('compass') + 'Discover music online</a>' : '') +
      '</div>';
  }

  function rowHtml(t, i, li) {
    const art40 = art(t.artUrl, t.album, 'sm');
    return '<div class="trow" data-id="' + esc(t.id) + '" data-list="' + li + '" data-idx="' + i + '">' +
      '<div class="c-num"><span class="num">' + (i + 1) + '</span><span class="eq"><i></i><i></i><i></i></span>' +
      '<button class="rowplay" type="button" data-act="row-play" aria-label="Play ' + esc(t.title) + '">' + icon('play', 'i-play') + icon('pause', 'i-pause') + '</button></div>' +
      '<div class="c-title">' + art40 + '<div class="tt"><div class="t-name" title="' + esc(t.title) + '">' + esc(t.title) + '</div>' +
      '<a class="t-artist" href="#/artist/' + esc(enc(t.artist || 'Unknown Artist')) + '">' + esc(t.artist) + '</a></div>' + cloudHtml(t) + (t.preview ? '<span class="badge preview">Preview</span>' : '') + '</div>' +
      '<div class="c-album"><a href="#/album/' + esc(enc(t.album || 'Unknown Album')) + '">' + esc(t.album) + '</a></div>' +
      '<div class="c-date">' + esc(fmtDate(t.addedAt)) + '</div>' +
      '<button class="icon-btn like-btn c-like' + (t.liked ? ' on' : '') + '" type="button" data-act="like" aria-label="' + (t.liked ? 'Unlike' : 'Like') + '">' + icon('heart') + '</button>' +
      '<div class="c-dur">' + fmtTime(t.duration) + '</div>' +
      '<button class="icon-btn more-btn c-more" type="button" data-act="more" aria-label="More options">' + icon('more') + '</button>' +
      '</div>';
  }

  function tableHtml(li) {
    const L = viewLists[li];
    return '<div class="tbl"><div class="thead"><div class="c-num">#</div><div>Title</div><div class="c-album">Album</div><div class="c-date">Date added</div><div></div><div class="c-dur">Time</div><div></div></div>' +
      L.tracks.map((t, i) => rowHtml(t, i, li)).join('') + '</div>';
  }

  function albumCard(a) {
    return '<a class="card" href="#/album/' + esc(enc(a.name)) + '">' +
      '<div class="card-art">' + art(a.artUrl, a.name) +
      '<button class="card-play" type="button" data-act="play-card" data-kind="album" data-key="' + esc(enc(a.name)) + '" aria-label="Play ' + esc(a.name) + '">' + icon('play') + '</button></div>' +
      '<div class="card-title">' + esc(a.name) + '</div>' +
      '<div class="card-sub">' + esc(albumArtist(a)) + ' · ' + plural(a.tracks.length, 'song') + '</div></a>';
  }
  function artistCard(r) {
    return '<a class="card round" href="#/artist/' + esc(enc(r.name)) + '">' +
      '<div class="card-art">' + art(r.artUrl, r.name) +
      '<button class="card-play" type="button" data-act="play-card" data-kind="artist" data-key="' + esc(enc(r.name)) + '" aria-label="Play ' + esc(r.name) + '">' + icon('play') + '</button></div>' +
      '<div class="card-title">' + esc(r.name) + '</div>' +
      '<div class="card-sub">Artist · ' + plural(r.tracks.length, 'song') + '</div></a>';
  }

  function detailHeader(o) {
    return '<div class="detail-head" style="--hue:' + o.hue + '"><div class="cover' + (o.round ? ' round' : '') + '">' + o.cover + '</div>' +
      '<div class="dh-text"><div class="eyebrow">' + esc(o.kind) + '</div><h1 class="dh-title">' + esc(o.title) + '</h1><div class="dh-meta">' + o.meta + '</div></div></div>' +
      '<div class="action-bar">' + o.actions + '</div>';
  }
  function playActions(li, extra) {
    return '<button class="fab" type="button" data-act="play-list" data-list="' + li + '" aria-label="Play" title="Play">' + icon('play') + '</button>' +
      '<button class="icon-btn lg" type="button" data-act="play-list" data-shuffle="1" data-list="' + li + '" aria-label="Shuffle play" title="Shuffle play">' + icon('shuffle') + '</button>' +
      (extra || '');
  }
  const totalDur = (tracks) => tracks.reduce((s, t) => s + (t.duration || 0), 0);

  function viewHome() {
    if (!state.tracks.length) return emptyState('Your library is empty', 'Add songs from your device to start listening. Everything stays private on this device — no accounts, no uploads.', true);
    const h = new Date().getHours();
    const greet = h >= 5 && h < 12 ? 'Good morning' : h >= 12 && h < 18 ? 'Good afternoon' : 'Good evening';
    const all = regList(state.tracks);
    const albums = state.albums.slice().sort((a, b) => b.newest - a.newest).slice(0, 12);
    const recent = regList(state.tracks.slice(0, 8), { queue: state.tracks });
    return '<div class="hero"><div><h1>' + greet + '</h1><p class="muted">' +
      plural(state.tracks.length, 'song') + ' · ' + plural(state.albums.length, 'album') + ' · ' + plural(state.artists.length, 'artist') + '</p></div>' +
      '<div class="hero-actions"><button class="btn primary big" type="button" data-act="play-list" data-list="' + all + '">' + icon('play') + 'Play all</button>' +
      '<button class="btn ghost big" type="button" data-act="play-list" data-shuffle="1" data-list="' + all + '">' + icon('shuffle') + 'Shuffle</button></div></div>' +
      '<h2 class="sec-title">Recently added</h2><div class="grid">' + albums.map(albumCard).join('') + '</div>' +
      '<h2 class="sec-title">Recent songs</h2>' + tableHtml(recent);
  }

  function viewSearch() {
    return '<div class="search-box">' + icon('search') +
      '<input id="searchInput" type="search" placeholder="Search songs, artists, albums" autocomplete="off" spellcheck="false" value="' + esc(state.query) + '" aria-label="Search"></div>' +
      '<div id="searchResults"></div>';
  }

  function searchResultsHtml() {
    const q = state.query.trim().toLowerCase();
    if (!q) return emptyState('Search your library', 'Find songs, artists and albums as you type.', false).replace('class="empty"', 'class="empty small"');
    const terms = q.split(/\s+/);
    const match = (s) => terms.every((w) => s.includes(w));
    const tracks = state.tracks.filter((t) => match(((t.title || '') + ' ' + (t.artist || '') + ' ' + (t.album || '')).toLowerCase()));
    const albums = state.albums.filter((a) => match((a.name + ' ' + Array.from(a.artists).join(' ')).toLowerCase())).slice(0, 8);
    const artists = state.artists.filter((r) => match(r.name.toLowerCase())).slice(0, 8);
    if (!tracks.length && !albums.length && !artists.length) {
      return '<div class="empty small"><h2>No results for “' + esc(state.query.trim()) + '”</h2><p>Check the spelling or try a different search.</p></div>';
    }
    let html = '';
    if (tracks.length) html += '<h2 class="sec-title">Songs</h2>' + tableHtml(regList(tracks));
    if (artists.length) html += '<h2 class="sec-title">Artists</h2><div class="grid">' + artists.map(artistCard).join('') + '</div>';
    if (albums.length) html += '<h2 class="sec-title">Albums</h2><div class="grid">' + albums.map(albumCard).join('') + '</div>';
    return html;
  }

  function renderSearchResults() {
    const box = $('#searchResults');
    if (!box) return false;
    viewLists = [];
    box.innerHTML = searchResultsHtml();
    highlightPlaying();
    return true;
  }

  /* ---- Discover ---- */
  function viewDiscover() {
    const d = state.discover;
    const chips = [['all', 'All'], ['youtube', 'YouTube'], ['itunes', 'iTunes previews'], ['audius', 'Audius'], ['archive', 'Internet Archive']];
    return '<h1 class="page-title" style="margin-top:14px">Discover</h1><p class="muted">Stream songs from free, legal sources and save your favourites to your library.</p>' +
      '<div class="search-box">' + icon('search') + '<input id="discInput" type="search" placeholder="Search artists, songs, albums online" autocomplete="off" spellcheck="false" value="' + esc(d.q) + '" aria-label="Search online"></div>' +
      '<div class="chips" role="group" aria-label="Source">' + chips.map((c) =>
        '<button class="chip' + (d.source === c[0] ? ' active' : '') + '" type="button" data-act="chip" data-src="' + c[0] + '">' + esc(c[1]) + '</button>').join('') + '</div>' +
      '<div class="notice offline" id="offNotice"' + (navigator.onLine ? ' hidden' : '') + '>' + icon('cloud') + '<span>You appear to be offline. Online search needs an internet connection; your library still works.</span></div>' +
      (state.ytKey ? '' : '<div class="notice" id="ytHint">' + icon('compass') + '<span>Add a free YouTube API key in Settings to unlock full songs.</span><button class="btn small ghost" type="button" data-act="open-settings">Open Settings</button></div>') +
      '<div id="discResults"></div>' +
      '<p class="disc-foot">Music from Audius and the Internet Archive — free and legal to stream. iTunes clips are 30-second previews; YouTube plays through its official embedded player.</p>';
  }

  function resultRowHtml(t, i, li, saved) {
    const isSaved = saved.has(t.remoteKey);
    return '<div class="rrow" data-list="' + li + '" data-idx="' + i + '" data-id="' + esc(t.id) + '" data-key="' + esc(t.remoteKey || '') + '">' +
      '<div class="r-art">' + art(t.artUrl, t.album || t.title, 'sm') +
      '<button class="r-play" type="button" data-act="res-play" aria-label="Play ' + esc(t.title) + '">' + icon('play', 'i-play') + icon('pause', 'i-pause') + '</button></div>' +
      '<div class="tt"><div class="t-name" title="' + esc(t.title) + '">' + esc(t.title) + '</div><div class="t-artist">' + esc(t.artist) + '</div></div>' +
      '<div class="c-album">' + esc(t.album || '') + '</div>' +
      '<div class="r-badges">' + cloudHtml(t) + badgesHtml(t) + '</div>' +
      '<div class="c-dur">' + (t.duration ? fmtTime(t.duration) : '') + '</div>' +
      '<button class="btn small add-btn' + (isSaved ? ' added' : '') + '" type="button" data-act="res-add"' + (isSaved ? ' disabled' : '') + '>' +
      (isSaved ? icon('check') + 'Added' : icon('plus') + 'Add') + '</button>' +
      '<button class="icon-btn more-btn" type="button" data-act="res-more" aria-label="More options">' + icon('more') + '</button></div>';
  }

  function renderDiscoverResults() {
    const box = $('#discResults');
    if (!box) return false;
    viewLists = [];
    const d = state.discover;
    let html = '';
    const msg = (title, text, extra) => '<div class="empty small"><h2>' + esc(title) + '</h2><p>' + esc(text) + '</p>' + (extra || '') + '</div>';
    if (d.status === 'loading') {
      html = '<div class="rtbl">' + new Array(8).fill('<div class="rrow skel"><div class="r-art"><div class="art"></div></div><div class="tt"><div class="sk-line w60"></div><div class="sk-line w35"></div></div><div class="c-album"><div class="sk-line w50"></div></div><div></div><div></div><div></div><div></div></div>').join('') + '</div>';
    } else if (d.status === 'error') {
      html = msg('Couldn’t reach the catalog', d.error || 'Something went wrong while searching. Check your connection and try again.', '<button class="btn ghost" type="button" data-act="disc-retry">Try again</button>');
    } else if (d.status === 'offline') {
      html = msg('You’re offline', 'Reconnect to the internet to search online music.', '<button class="btn ghost" type="button" data-act="disc-retry">Try again</button>');
    } else if (d.status === 'nokey') {
      html = msg('YouTube needs an API key', 'Add a free YouTube API key in Settings to unlock full songs.', '<button class="btn primary" type="button" data-act="open-settings">Open Settings</button>');
    } else if (d.status === 'empty') {
      html = msg('No results for “' + d.q.trim() + '”', 'Try different keywords or another source.');
    } else if (d.status === 'done') {
      const li = regList(d.results);
      const saved = new Set(state.tracks.map((t) => t.remoteKey).filter(Boolean));
      html = '<div class="rtbl">' + d.results.map((t, i) => resultRowHtml(t, i, li, saved)).join('') + '</div>';
    } else {
      html = msg('Find something new', 'Search for an artist, song or album to stream it instantly.');
    }
    box.innerHTML = html;
    highlightPlaying();
    return true;
  }

  async function runDiscover() {
    const d = state.discover;
    clearTimeout(d.timer);
    const q = d.q.trim();
    const seq = ++d.seq;
    d.results = [];
    if (!q) { d.status = 'idle'; renderDiscoverResults(); return; }
    if (d.source === 'youtube' && !state.ytKey) { d.status = 'nokey'; renderDiscoverResults(); return; }
    if (!navigator.onLine) { d.status = 'offline'; renderDiscoverResults(); return; }
    d.status = 'loading';
    renderDiscoverResults();
    try {
      const res = await WL.catalog.search(q, { source: d.source, limit: 20 });
      if (seq !== d.seq) return;
      d.results = Array.isArray(res) ? res : [];
      d.status = d.results.length ? 'done' : 'empty';
    } catch (e) {
      if (seq !== d.seq) return;
      d.status = 'error';
      d.error = (e && e.message) || '';
    }
    renderDiscoverResults();
  }

  function saveRemote(r) {
    const ex = state.tracks.find((t) => t.remoteKey && t.remoteKey === r.remoteKey);
    if (ex) return Promise.resolve(ex);
    if (saving.has(r.remoteKey)) return saving.get(r.remoteKey);
    const p = (async () => {
      const track = {
        id: newId(), title: r.title || 'Untitled', artist: r.artist || 'Unknown Artist', album: r.album || 'Unknown Album',
        duration: r.duration || 0, artUrl: r.artUrl || null, source: r.source, streamUrl: r.streamUrl || null,
        remoteKey: r.remoteKey, youtubeId: r.youtubeId || null, preview: !!r.preview, addedAt: Date.now(), liked: false
      };
      await WL.db.addTrack(track, null);
      state.tracks.unshift(track);
      return track;
    })();
    saving.set(r.remoteKey, p);
    const done = () => saving.delete(r.remoteKey);
    p.then(done, done);
    return p;
  }
  async function addResult(r) {
    try { await saveRemote(r); refresh(); toast('Added to library'); }
    catch (e) { toast('Could not save song', { error: true }); }
  }
  async function saveAndAdd(pid, r) {
    try { const t = await saveRemote(r); refresh(); await addToPlaylist(pid, t.id); }
    catch (e) { toast('Could not save song', { error: true }); }
  }
  function openResultMenu(r, x, y, rowEl) {
    if (!r) return;
    const saved = state.tracks.some((t) => t.remoteKey === r.remoteKey);
    const items = [
      { label: 'Play next', icon: 'next', fn: () => { WL.player.playNext(r); toast('Will play next'); } },
      { label: 'Add to queue', icon: 'queue', fn: () => { WL.player.addToQueue(r); toast('Added to queue'); } },
      {
        label: 'Add to playlist', icon: 'plus',
        submenu: [{ label: 'New playlist…', icon: 'plus', fn: async () => { const pl = await createPlaylistFlow(); if (pl) saveAndAdd(pl.id, r); } }]
          .concat(state.playlists.length ? [{ sep: true }] : [], state.playlists.map((p) => ({ label: p.name, fn: () => saveAndAdd(p.id, r) })))
      },
      { sep: true },
      saved ? { label: 'In your library', icon: 'check' } : { label: 'Add to library', icon: 'plus', fn: () => addResult(r) }
    ];
    showMenu(items, x, y);
    if (rowEl) rowEl.classList.add('menu-open');
  }

  /* ---- Settings ---- */
  function openSettings() {
    if (modalOpen) return;
    closeMenu();
    const ov = document.createElement('div');
    ov.className = 'modal-ov';
    ov.innerHTML = '<div class="modal wide" role="dialog" aria-modal="true" aria-label="Settings"><h3>Settings</h3>' +
      '<label class="field-label" for="ytKeyInput">YouTube API key</label>' +
      '<input class="text-input" id="ytKeyInput" autocomplete="off" spellcheck="false" placeholder="Paste your key to unlock full songs" value="' + esc(state.ytKey) + '">' +
      '<details class="howto"><summary>How to get a free key</summary><ol>' +
      '<li>Open the Google Cloud Console and create a new project.</li>' +
      '<li>Enable “YouTube Data API v3” under APIs &amp; Services → Library.</li>' +
      '<li>Go to Credentials → Create credentials → API key.</li>' +
      '<li>Paste the key above and save. It is stored only in this browser.</li></ol></details>' +
      '<div class="setting-row"><div><b>Search cache</b><div class="muted">Clears cached YouTube search results.</div></div><button class="btn ghost small" type="button" data-m="clear">Clear search cache</button></div>' +
      '<div class="modal-actions"><button class="btn ghost" type="button" data-m="cancel">Close</button><button class="btn primary" type="button" data-m="save">Save</button></div></div>';
    const prev = document.activeElement;
    const close = () => { modalOpen = false; ov.remove(); if (prev && prev.focus) { try { prev.focus(); } catch (e) { /* ignore */ } } };
    ov.addEventListener('mousedown', (e) => { if (e.target === ov) close(); });
    ov.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { e.stopPropagation(); close(); }
      else if (e.key === 'Enter' && e.target.id === 'ytKeyInput') { e.preventDefault(); $('[data-m="save"]', ov).click(); }
    });
    ov.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-m]');
      if (!b) return;
      if (b.dataset.m === 'cancel') close();
      else if (b.dataset.m === 'clear') {
        if (WL.catalog && WL.catalog.clearCache) WL.catalog.clearCache();
        toast('Search cache cleared');
      } else if (b.dataset.m === 'save') {
        const val = $('#ytKeyInput', ov).value.trim();
        try { await WL.db.setSetting('ytApiKey', val); } catch (err) { toast('Could not save settings', { error: true }); return; }
        state.ytKey = val;
        close();
        toast(val ? 'YouTube key saved' : 'YouTube key removed');
        if (state.route.name === 'discover') { render(false); if (state.discover.q.trim()) runDiscover(); }
      }
    });
    modalOpen = true;
    $('#modalRoot').appendChild(ov);
    $('#ytKeyInput', ov).focus();
  }

  function syncYt() {
    const v = !!(WL.player.isVideo && WL.player.isVideo());
    $('#ytCard').classList.toggle('show', v);
  }

  function viewLibrary(tab) {
    tab = ['songs', 'albums', 'artists'].includes(tab) ? tab : 'songs';
    const tabs = '<div class="tabs">' + ['songs', 'albums', 'artists'].map((t) =>
      '<a class="tab' + (t === tab ? ' active' : '') + '" href="#/library/' + t + '">' + t[0].toUpperCase() + t.slice(1) + '</a>').join('') + '</div>';
    let body;
    if (!state.tracks.length) body = emptyState('Nothing here yet', 'Your songs, albums and artists will show up here once you add some music.', true);
    else if (tab === 'songs') body = tableHtml(regList(state.tracks));
    else if (tab === 'albums') body = '<div class="grid">' + state.albums.slice().sort((a, b) => a.name.localeCompare(b.name)).map(albumCard).join('') + '</div>';
    else body = '<div class="grid">' + state.artists.slice().sort((a, b) => a.name.localeCompare(b.name)).map(artistCard).join('') + '</div>';
    return '<h1 class="page-title" style="margin-top:14px">Your Library</h1>' + tabs + body;
  }

  function viewAlbum(name) {
    const a = state.albumMap.get(name);
    if (!a) return emptyState('Album not found', 'This album is no longer in your library.', false);
    const li = regList(a.tracks);
    const artistsHtml = a.artists.size === 1
      ? '<a href="#/artist/' + esc(enc(Array.from(a.artists)[0])) + '"><b>' + esc(Array.from(a.artists)[0]) + '</b></a>'
      : '<b>Various Artists</b>';
    return detailHeader({
      kind: 'Album', title: a.name, hue: hues(a.name)[0], cover: art(a.artUrl, a.name),
      meta: artistsHtml + ' · ' + plural(a.tracks.length, 'song') + ' · ' + fmtLong(totalDur(a.tracks)),
      actions: playActions(li)
    }) + tableHtml(li);
  }

  function viewArtist(name) {
    const r = state.artistMap.get(name);
    if (!r) return emptyState('Artist not found', 'This artist is no longer in your library.', false);
    const li = regList(r.tracks);
    const albums = state.albums.filter((a) => a.artists.has(name));
    return detailHeader({
      kind: 'Artist', title: r.name, hue: hues(r.name)[0], round: true, cover: art(r.artUrl, r.name),
      meta: plural(r.tracks.length, 'song') + ' · ' + plural(r.albums.size, 'album') + ' · ' + fmtLong(totalDur(r.tracks)),
      actions: playActions(li)
    }) + '<h2 class="sec-title" style="margin-top:8px">Albums</h2><div class="grid">' + albums.map(albumCard).join('') + '</div>' +
      '<h2 class="sec-title">Songs</h2>' + tableHtml(li);
  }

  function viewLiked() {
    const tracks = state.tracks.filter((t) => t.liked);
    const li = regList(tracks);
    return detailHeader({
      kind: 'Playlist', title: 'Liked Songs', hue: 262, cover: mosaic(tracks, 'heart'),
      meta: plural(tracks.length, 'song') + (tracks.length ? ' · ' + fmtLong(totalDur(tracks)) : ''),
      actions: tracks.length ? playActions(li) : ''
    }) + (tracks.length ? tableHtml(li) : emptyState('Songs you like will appear here', 'Tap the heart on any track to save it to Liked Songs.', false));
  }

  function viewPlaylist(id) {
    const p = state.playlists.find((x) => x.id === id);
    if (!p) return emptyState('Playlist not found', 'This playlist may have been deleted.', false);
    const tracks = p.trackIds.map((tid) => state.trackMap.get(tid)).filter(Boolean);
    const li = regList(tracks, { playlistId: p.id });
    const extra = '<button class="icon-btn lg" type="button" data-act="rename-pl" data-id="' + esc(p.id) + '" aria-label="Rename playlist" title="Rename">' + icon('edit') + '</button>' +
      '<button class="icon-btn lg" type="button" data-act="delete-pl" data-id="' + esc(p.id) + '" aria-label="Delete playlist" title="Delete playlist">' + icon('trash') + '</button>';
    return detailHeader({
      kind: 'Playlist', title: p.name, hue: hues(p.name)[0], cover: mosaic(tracks, 'note'),
      meta: plural(tracks.length, 'song') + (tracks.length ? ' · ' + fmtLong(totalDur(tracks)) : ''),
      actions: (tracks.length ? playActions(li, extra) : extra)
    }) + (tracks.length ? tableHtml(li) : emptyState('This playlist is empty', 'Use the “⋯” menu on any song and choose Add to playlist.', false));
  }

  function render(animate) {
    const r = state.route;
    viewLists = [];
    const view = $('#view');
    let html = '';
    switch (r.name) {
      case 'search': html = viewSearch(); break;
      case 'library': html = viewLibrary(r.arg); break;
      case 'liked': html = viewLiked(); break;
      case 'discover': html = viewDiscover(); break;
      case 'playlist': html = viewPlaylist(r.arg); break;
      case 'album': html = viewAlbum(r.arg); break;
      case 'artist': html = viewArtist(r.arg); break;
      default: html = viewHome();
    }
    view.innerHTML = html;
    view.classList.remove('enter');
    if (animate) { void view.offsetWidth; view.classList.add('enter'); }
    if (r.name === 'discover') {
      renderDiscoverResults();
      if (animate) { const i = $('#discInput'); if (i) i.focus(); }
    }
    if (r.name === 'search') {
      renderSearchResults();
      if (animate) { const i = $('#searchInput'); if (i) i.focus(); }
    }
    highlightPlaying();
    updateNav();
  }

  function refresh() {
    derive();
    renderSidebar();
    if (state.route.name === 'discover' && $('#discResults')) { renderDiscoverResults(); updateNav(); return; }
    if (state.route.name === 'search' && $('#searchResults')) { renderSearchResults(); updateNav(); return; }
    const main = $('#main'), st = main.scrollTop;
    render(false);
    main.scrollTop = st;
  }
  function scheduleRefresh() {
    if (refreshTimer) return;
    refreshTimer = setTimeout(() => { refreshTimer = null; refresh(); }, 700);
  }

  /* ======================================================================
   * COMPONENTS: sidebar, queue, now-playing bar
   * ==================================================================== */
  function renderSidebar() {
    $('#plList').innerHTML = state.playlists.map((p) => {
      const hs = hues(p.name);
      return '<a class="nav-item" data-pl="' + esc(p.id) + '" href="#/playlist/' + esc(enc(p.id)) + '" title="' + esc(p.name) + '">' +
        '<span class="tile" style="background:linear-gradient(135deg,hsl(' + hs[0] + ',65%,50%),hsl(' + hs[1] + ',65%,36%))">' + esc((p.name.trim()[0] || '♪').toUpperCase()) + '</span>' +
        '<span class="label name">' + esc(p.name) + '</span></a>';
    }).join('');
    updateNav();
  }

  function updateNav() {
    const r = state.route;
    const active = r.name === 'album' || r.name === 'artist' ? 'library' : r.name;
    $$('.nav-item[data-route]').forEach((a) => a.classList.toggle('active', a.dataset.route === active));
    $$('.nav-item[data-pl]').forEach((a) => a.classList.toggle('active', r.name === 'playlist' && a.dataset.pl === r.arg));
  }

  function renderQueue(force) {
    const panel = $('#queuePanel');
    if (!queueOpen) return;
    const s = WL.player.getState();
    const sig = s.index + '|' + s.queue.map((t) => t.id).join(',');
    if (!force && sig === lastQueueSig) return;
    lastQueueSig = sig;
    const body = $('.q-body', panel);
    const scroll = body ? body.scrollTop : 0;
    const item = (t, idx, now) =>
      '<div class="qitem' + (now ? ' now' : '') + '" data-qi="' + idx + '">' + art(t.artUrl, t.album, 'sm') +
      '<div class="tt"><div class="t-name">' + esc(t.title) + '</div><div class="t-artist">' + esc(t.artist) + '</div></div>' +
      (now ? '<span class="eq" style="display:flex"><i></i><i></i><i></i></span>' : '<button class="icon-btn q-remove" type="button" data-q="remove" aria-label="Remove from queue">' + icon('close') + '</button>') + '</div>';
    let html = '<div class="q-head"><h2>Queue</h2><button class="icon-btn" type="button" data-q="close" aria-label="Close queue">' + icon('close') + '</button></div><div class="q-body">';
    if (!s.current) {
      html += '<div class="q-empty">Nothing is queued.<br>Play a song to get started.</div>';
    } else {
      const up = s.queue.slice(s.index + 1);
      html += '<div class="q-label">Now playing</div>' + item(s.current, s.index, true);
      html += '<div class="q-label"><span>Up next</span>' + (up.length ? '<button type="button" data-q="clear">Clear</button>' : '') + '</div>';
      html += up.length ? up.map((t, i) => item(t, s.index + 1 + i, false)).join('') : '<div class="q-empty">Nothing up next.</div>';
    }
    html += '</div>';
    panel.innerHTML = html;
    const nb = $('.q-body', panel);
    if (nb) nb.scrollTop = scroll;
    $$('.eq i', panel).forEach((i) => { i.style.animationPlayState = s.playing ? 'running' : 'paused'; });
  }

  function toggleQueue(open) {
    queueOpen = open == null ? !queueOpen : open;
    $('#queuePanel').classList.toggle('open', queueOpen);
    document.body.classList.toggle('queue-open', queueOpen);
    const b = $('#queueBtn');
    b.classList.toggle('on', queueOpen);
    b.setAttribute('aria-pressed', String(queueOpen));
    if (queueOpen) renderQueue(true);
  }

  function setPct(el) {
    const min = +el.min || 0, max = +el.max || 100;
    el.style.setProperty('--pct', ((el.value - min) / (max - min)) * 100 + '%');
  }

  function syncBar() {
    const s = WL.player.getState();
    const t = s.current;
    const id = t ? t.id : null;
    if (id !== bar.trackId) {
      bar.trackId = id;
      $('#barArt').innerHTML = t ? art(t.artUrl, t.album) : '<div class="ph">' + icon('note') + '</div>';
      $('#barTitle').textContent = t ? t.title : 'Nothing playing';
      const a = $('#barArtist');
      if (t) { a.textContent = t.artist; a.href = '#/artist/' + enc(t.artist || 'Unknown Artist'); } else { a.textContent = 'Pick a song to begin'; a.removeAttribute('href'); }
      document.title = t ? t.title + ' · ' + t.artist : 'Wavelength';
      $('#tDur').textContent = fmtTime(s.duration || (t && t.duration));
      if (!seeking) { $('#seek').value = 0; setPct($('#seek')); $('#tCur').textContent = '0:00'; }
      highlightPlaying();
    }
    const like = $('#barLike');
    const live = t ? state.trackMap.get(t.id) || t : null;
    like.classList.toggle('on', !!(live && live.liked));
    like.style.visibility = t ? 'visible' : 'hidden';

    if (s.playing !== bar.playing) {
      bar.playing = s.playing;
      $('#playBtn').innerHTML = icon(s.playing ? 'pause' : 'play');
      $('#playBtn').setAttribute('aria-label', s.playing ? 'Pause' : 'Play');
      document.body.classList.toggle('is-playing', !!s.playing);
    }
    if (s.shuffle !== bar.shuffle) {
      bar.shuffle = s.shuffle;
      $('#shuffleBtn').classList.toggle('on', !!s.shuffle);
      $('#shuffleBtn').setAttribute('aria-pressed', String(!!s.shuffle));
    }
    if (s.repeat !== bar.repeat) {
      bar.repeat = s.repeat;
      const rb = $('#repeatBtn');
      rb.innerHTML = icon(s.repeat === 'one' ? 'repeat-one' : 'repeat');
      rb.classList.toggle('on', s.repeat !== 'off');
      rb.title = 'Repeat: ' + s.repeat;
    }
    const vol = s.muted ? 0 : s.volume;
    const vkey = vol + '|' + s.muted;
    if (vkey !== bar.vol) {
      bar.vol = vkey;
      const v = $('#vol');
      v.value = Math.round(vol * 100); setPct(v);
      $('#muteBtn').innerHTML = icon(vol === 0 ? 'volume-mute' : vol < 0.5 ? 'volume-low' : 'volume');
    }
    syncYt();
    const eqRun = s.playing ? 'running' : 'paused';
    $$('#queuePanel .eq i').forEach((i) => { i.style.animationPlayState = eqRun; });
    renderQueue(false);
  }

  function onTime(p) {
    if (seeking) return;
    const d = p.duration || 0;
    const seek = $('#seek');
    seek.value = d ? Math.min(1000, (p.currentTime / d) * 1000) : 0;
    setPct(seek);
    $('#tCur').textContent = fmtTime(p.currentTime);
    $('#tDur').textContent = fmtTime(d);
  }

  function highlightPlaying() {
    const t = curTrack();
    const id = t ? t.id : null;
    const key = t && t.remoteKey;
    $$('.trow, .rrow').forEach((r) => r.classList.toggle('playing', !!id && (r.dataset.id === id || (!!key && r.dataset.key === key))));
  }

  function syncLikeUI(id) {
    const t = state.trackMap.get(id);
    if (!t) return;
    $$('.trow').forEach((r) => {
      if (r.dataset.id !== id) return;
      const b = $('.like-btn', r);
      b.classList.toggle('on', !!t.liked);
      b.setAttribute('aria-label', t.liked ? 'Unlike' : 'Like');
    });
    syncBar();
  }

  /* ======================================================================
   * ACTIONS (data mutations)
   * ==================================================================== */
  async function toggleLike(id) {
    const t = state.trackMap.get(id);
    if (!t) return;
    t.liked = !t.liked;
    syncLikeUI(id);
    if (state.route.name === 'liked') refresh();
    try { await WL.db.updateTrack(id, { liked: t.liked }); }
    catch (e) { t.liked = !t.liked; syncLikeUI(id); toast('Could not save change', { error: true }); return; }
    toast(t.liked ? 'Added to Liked Songs' : 'Removed from Liked Songs', { duration: 1800 });
  }

  async function createPlaylistFlow() {
    const name = await askName('New playlist', 'My playlist #' + (state.playlists.length + 1), 'Create');
    if (name == null || !name.trim()) return null;
    try {
      const pl = await WL.db.createPlaylist(name.trim());
      state.playlists.push(pl);
      renderSidebar();
      return pl;
    } catch (e) { toast('Could not create playlist', { error: true }); return null; }
  }

  function replacePlaylist(updated) {
    const i = state.playlists.findIndex((p) => p.id === updated.id);
    if (i >= 0) state.playlists[i] = updated; else state.playlists.push(updated);
  }

  async function addToPlaylist(pid, tid) {
    try {
      const pl = state.playlists.find((p) => p.id === pid);
      if (pl && pl.trackIds.includes(tid)) { toast('Already in “' + pl.name + '”'); return; }
      const updated = await WL.db.addToPlaylist(pid, tid);
      replacePlaylist(updated);
      toast('Added to “' + updated.name + '”');
      if (state.route.name === 'playlist' && state.route.arg === pid) refresh();
    } catch (e) { toast('Could not add to playlist', { error: true }); }
  }

  async function removeFromPlaylist(pid, tid) {
    try {
      const updated = await WL.db.removeFromPlaylist(pid, tid);
      replacePlaylist(updated);
      refresh();
      toast('Removed from playlist');
    } catch (e) { toast('Could not remove track', { error: true }); }
  }

  async function renamePlaylist(pid) {
    const p = state.playlists.find((x) => x.id === pid);
    if (!p) return;
    const name = await askName('Rename playlist', p.name, 'Save');
    if (name == null || !name.trim() || name.trim() === p.name) return;
    try { replacePlaylist(await WL.db.renamePlaylist(pid, name.trim())); refresh(); }
    catch (e) { toast('Could not rename playlist', { error: true }); }
  }

  async function deletePlaylist(pid) {
    const p = state.playlists.find((x) => x.id === pid);
    if (!p) return;
    const ok = await askConfirm('Delete playlist?', '“' + p.name + '” will be deleted. Your songs stay in the library.', 'Delete', true);
    if (!ok) return;
    try {
      await WL.db.deletePlaylist(pid);
      state.playlists = state.playlists.filter((x) => x.id !== pid);
      toast('Playlist deleted');
      if (state.route.name === 'playlist' && state.route.arg === pid) location.hash = '#/home';
      else refresh();
      renderSidebar();
    } catch (e) { toast('Could not delete playlist', { error: true }); }
  }

  async function deleteTrack(id) {
    const t = state.trackMap.get(id);
    if (!t) return;
    const ok = await askConfirm('Delete from library?', '“' + t.title + '” will be permanently removed from this device.', 'Delete', true);
    if (!ok) return;
    try {
      const s = WL.player.getState();
      for (let i = s.queue.length - 1; i >= 0; i--) {
        if (s.queue[i].id === id && i !== s.index) WL.player.removeFromQueue(i);
      }
      await WL.db.deleteTrack(id);
      state.tracks = state.tracks.filter((x) => x.id !== id);
      state.playlists.forEach((p) => { p.trackIds = p.trackIds.filter((x) => x !== id); });
      refresh();
      toast('Deleted “' + t.title + '”');
    } catch (e) { toast('Could not delete track', { error: true }); }
  }

  /* ======================================================================
   * PLAYBACK HELPERS
   * ==================================================================== */
  function playIndex(li, idx) {
    const L = viewLists[li];
    if (!L) return;
    WL.player.setQueue(L.queue || L.tracks, idx);
  }
  function playList(li, shuffle) {
    const L = viewLists[li];
    if (!L) return;
    const q = L.queue || L.tracks;
    if (!q.length) return;
    if (shuffle) { WL.player.setShuffle(true); WL.player.setQueue(q, Math.floor(Math.random() * q.length)); }
    else WL.player.setQueue(q, 0);
  }
  function playCard(kind, key) {
    const src = kind === 'album' ? state.albumMap.get(key) : state.artistMap.get(key);
    if (src && src.tracks.length) WL.player.setQueue(src.tracks, 0);
  }
  function seekBy(d) {
    const s = WL.player.getState();
    if (!s.current) return;
    WL.player.seek(Math.max(0, Math.min(s.duration || Infinity, s.currentTime + d)));
  }

  /* ======================================================================
   * IMPORT
   * ==================================================================== */
  const imp = { queue: [], running: false, total: 0, done: 0, added: 0, failed: 0 };

  function enqueueImport(files) {
    const all = Array.from(files || []);
    const audio = all.filter((f) => f && WL.metadata.isAudio(f));
    if (!audio.length) { if (all.length) toast('No supported audio files found', { error: true }); return; }
    if (audio.length < all.length) toast('Skipped ' + plural(all.length - audio.length, 'non-audio file'), { duration: 2500 });
    imp.queue.push.apply(imp.queue, audio);
    imp.total += audio.length;
    if (!imp.running) runImport();
  }

  async function runImport() {
    imp.running = true;
    const tst = toast('Importing 1 / ' + imp.total + '…', { sticky: true, progress: true });
    while (imp.queue.length) {
      const file = imp.queue.shift();
      tst.update('Importing ' + (imp.done + 1) + ' / ' + imp.total + '…', imp.done / imp.total);
      try {
        const meta = (await WL.metadata.parse(file)) || {};
        const track = {
          id: (crypto.randomUUID ? crypto.randomUUID() : 'id-' + Date.now() + '-' + Math.random().toString(16).slice(2)),
          title: meta.title || stripExt(file.name),
          artist: meta.artist || 'Unknown Artist',
          album: meta.album || 'Unknown Album',
          duration: meta.duration || 0,
          addedAt: Date.now(),
          liked: false,
          artUrl: meta.artUrl || null
        };
        await WL.db.addTrack(track, file);
        state.tracks.unshift(track);
        imp.added++;
      } catch (e) {
        console.error('Import failed for', file && file.name, e);
        imp.failed++;
      }
      imp.done++;
      scheduleRefresh();
    }
    tst.update('Importing ' + imp.total + ' / ' + imp.total + '…', 1);
    await new Promise((r) => setTimeout(r, 250));
    tst.close();
    if (refreshTimer) { clearTimeout(refreshTimer); refreshTimer = null; }
    refresh();
    toast('Added ' + plural(imp.added, 'song') + (imp.failed ? ' · ' + imp.failed + ' failed' : ''), { duration: 3500, error: imp.added === 0 });
    imp.total = imp.done = imp.added = imp.failed = 0;
    imp.running = false;
  }

  async function filesFromDrop(dt) {
    const fallback = Array.from(dt.files || []);
    const items = dt.items ? Array.from(dt.items) : [];
    const entries = items.map((i) => (i.kind === 'file' && i.webkitGetAsEntry ? i.webkitGetAsEntry() : null)).filter(Boolean);
    if (!entries.length) return fallback;
    const out = [];
    const walk = async (en) => {
      if (en.isFile) {
        const f = await new Promise((res) => en.file(res, () => res(null)));
        if (f) out.push(f);
      } else if (en.isDirectory) {
        const reader = en.createReader();
        for (;;) {
          const batch = await new Promise((res) => reader.readEntries(res, () => res([])));
          if (!batch.length) break;
          for (const c of batch) await walk(c);
        }
      }
    };
    for (const en of entries) await walk(en);
    return out.length ? out : fallback;
  }

  /* ======================================================================
   * EVENTS
   * ==================================================================== */
  function parseRoute() {
    const parts = location.hash.replace(/^#\/?/, '').split('/');
    const name = parts[0] || 'home';
    const arg = parts.slice(1).join('/');
    switch (name) {
      case 'search': return { name: 'search', arg: null };
      case 'library': return { name: 'library', arg: ['songs', 'albums', 'artists'].includes(arg) ? arg : 'songs' };
      case 'liked': return { name: 'liked', arg: null };
      case 'discover': return { name: 'discover', arg: null };
      case 'playlist': return { name: 'playlist', arg: dec(arg) };
      case 'album': return { name: 'album', arg: dec(arg) };
      case 'artist': return { name: 'artist', arg: dec(arg) };
      default: return { name: 'home', arg: null };
    }
  }

  function onRouteChange() {
    closeMenu();
    state.route = parseRoute();
    render(true);
    $('#main').scrollTop = 0;
  }

  function isTyping(el) {
    return !!(el && el.matches && el.matches('input:not([type=range]), textarea, select, [contenteditable="true"]'));
  }

  function focusSearch() {
    if (state.route.name !== 'search') { location.hash = '#/search'; }
    setTimeout(() => { const i = $('#searchInput'); if (i) { i.focus(); i.select(); } }, 30);
  }

  function bindEvents() {
    const view = $('#view');

    // Generic actions inside the view
    view.addEventListener('click', (e) => {
      const actEl = e.target.closest('[data-act]');
      if (actEl && actEl.closest('.rrow')) {
        const rrow = actEl.closest('.rrow');
        const L = viewLists[+rrow.dataset.list];
        const r = L && L.tracks[+rrow.dataset.idx];
        if (actEl.dataset.act === 'res-play') {
          const cur = curTrack();
          if (cur && r && (cur.id === r.id || (cur.remoteKey && cur.remoteKey === r.remoteKey))) WL.player.toggle();
          else playIndex(+rrow.dataset.list, +rrow.dataset.idx);
        } else if (actEl.dataset.act === 'res-add') {
          if (r) addResult(r);
        } else if (actEl.dataset.act === 'res-more') {
          const b = actEl.getBoundingClientRect();
          openResultMenu(r, b.left - 170, b.bottom + 4, rrow);
        }
        return;
      }
      if (!actEl) {
        const row = e.target.closest('.trow');
        if (row && !e.target.closest('a') && matchMedia('(pointer: coarse)').matches) playIndex(+row.dataset.list, +row.dataset.idx);
        return;
      }
      const act = actEl.dataset.act;
      const row = actEl.closest('.trow');
      switch (act) {
        case 'row-play': {
          const t = curTrack();
          if (t && row.dataset.id === t.id) WL.player.toggle();
          else playIndex(+row.dataset.list, +row.dataset.idx);
          break;
        }
        case 'like': toggleLike(row.dataset.id); break;
        case 'more': {
          const r = actEl.getBoundingClientRect();
          const L = viewLists[+row.dataset.list] || {};
          openTrackMenu(state.trackMap.get(row.dataset.id), r.left - 150, r.bottom + 4, { playlistId: L.playlistId }, row);
          break;
        }
        case 'play-list': playList(+actEl.dataset.list, !!actEl.dataset.shuffle); break;
        case 'play-card': e.preventDefault(); e.stopPropagation(); playCard(actEl.dataset.kind, dec(actEl.dataset.key)); break;
        case 'add-music': $('#fileInput').click(); break;
        case 'open-settings': openSettings(); break;
        case 'disc-retry': runDiscover(); break;
        case 'chip':
          state.discover.source = actEl.dataset.src;
          $$('.chip', view).forEach((c) => c.classList.toggle('active', c === actEl));
          if (state.discover.q.trim()) runDiscover();
          break;
        case 'rename-pl': renamePlaylist(actEl.dataset.id); break;
        case 'delete-pl': deletePlaylist(actEl.dataset.id); break;
        default: break;
      }
    });
    view.addEventListener('dblclick', (e) => {
      const row = e.target.closest('.trow, .rrow');
      if (!row || e.target.closest('button, a')) return;
      playIndex(+row.dataset.list, +row.dataset.idx);
    });
    view.addEventListener('contextmenu', (e) => {
      const rr = e.target.closest('.rrow');
      if (rr && !rr.classList.contains('skel')) {
        e.preventDefault();
        const L = viewLists[+rr.dataset.list];
        openResultMenu(L && L.tracks[+rr.dataset.idx], e.clientX, e.clientY, rr);
        return;
      }
      const row = e.target.closest('.trow');
      if (!row) return;
      e.preventDefault();
      const L = viewLists[+row.dataset.list] || {};
      openTrackMenu(state.trackMap.get(row.dataset.id), e.clientX, e.clientY, { playlistId: L.playlistId }, row);
    });
    view.addEventListener('input', (e) => {
      if (e.target.id === 'searchInput') { state.query = e.target.value; renderSearchResults(); }
      else if (e.target.id === 'discInput') {
        const d = state.discover;
        d.q = e.target.value;
        clearTimeout(d.timer);
        d.timer = setTimeout(runDiscover, 400);
      }
    });
    view.addEventListener('keydown', (e) => {
      if (e.target.id === 'discInput' && e.key === 'Enter') { e.preventDefault(); state.discover.q = e.target.value; runDiscover(); }
      if (e.target.id === 'searchInput' && e.key === 'Escape') { e.target.value = ''; state.query = ''; renderSearchResults(); e.target.blur(); }
    });

    // Sidebar & topbar
    $('#newPlaylistBtn').addEventListener('click', async () => {
      const pl = await createPlaylistFlow();
      if (pl) location.hash = '#/playlist/' + enc(pl.id);
    });
    const openPicker = () => $('#fileInput').click();
    $('#addMusicBtn').addEventListener('click', openPicker);
    $('#settingsBtn').addEventListener('click', openSettings);
    $('#ytMin').addEventListener('click', () => { const c = $('#ytCard'); c.classList.remove('big'); c.classList.toggle('min'); });
    $('#ytBig').addEventListener('click', () => { const c = $('#ytCard'); c.classList.remove('min'); c.classList.toggle('big'); });
    const setOff = () => { const n = $('#offNotice'); if (n) n.hidden = navigator.onLine; };
    window.addEventListener('online', setOff);
    window.addEventListener('offline', setOff);
    document.addEventListener('error', (e) => {
      const box = e.target && e.target.tagName === 'IMG' && e.target.closest('.art');
      if (!box) return;
      const extra = [...box.classList].filter((c) => c !== 'art').join(' ');
      box.outerHTML = art(null, e.target.getAttribute('src') || 'x', extra);
    }, true);
    $('#topAddBtn').addEventListener('click', openPicker);
    $('#backBtn').addEventListener('click', () => history.back());
    $('#fwdBtn').addEventListener('click', () => history.forward());
    $('#fileInput').addEventListener('change', (e) => {
      const files = Array.from(e.target.files || []);
      e.target.value = '';
      enqueueImport(files);
    });
    window.addEventListener('hashchange', onRouteChange);

    // Queue panel
    $('#queueBtn').addEventListener('click', () => toggleQueue());
    $('#queuePanel').addEventListener('click', (e) => {
      const q = e.target.closest('[data-q]');
      const item = e.target.closest('.qitem');
      const s = WL.player.getState();
      if (q) {
        if (q.dataset.q === 'close') toggleQueue(false);
        else if (q.dataset.q === 'clear') { for (let i = s.queue.length - 1; i > s.index; i--) WL.player.removeFromQueue(i); }
        else if (q.dataset.q === 'remove' && item) WL.player.removeFromQueue(+item.dataset.qi);
        return;
      }
      if (item && !item.classList.contains('now')) WL.player.jumpTo(+item.dataset.qi);
    });

    // Now-playing bar
    $('#playBtn').addEventListener('click', () => WL.player.toggle());
    $('#prevBtn').addEventListener('click', () => WL.player.prev());
    $('#nextBtn').addEventListener('click', () => WL.player.next());
    $('#shuffleBtn').addEventListener('click', () => WL.player.setShuffle(!WL.player.getState().shuffle));
    $('#repeatBtn').addEventListener('click', () => WL.player.cycleRepeat());
    $('#muteBtn').addEventListener('click', () => WL.player.toggleMute());
    $('#barLike').addEventListener('click', () => { const t = curTrack(); if (t) toggleLike(t.id); });
    const seek = $('#seek');
    seek.addEventListener('input', () => {
      seeking = true; setPct(seek);
      const s = WL.player.getState();
      const d = s.duration || (s.current && s.current.duration) || 0;
      $('#tCur').textContent = fmtTime((seek.value / 1000) * d);
    });
    seek.addEventListener('change', () => {
      const s = WL.player.getState();
      const d = s.duration || (s.current && s.current.duration) || 0;
      if (d) WL.player.seek((seek.value / 1000) * d);
      seeking = false;
      seek.blur();
    });
    const vol = $('#vol');
    vol.addEventListener('input', () => { setPct(vol); WL.player.setVolume(vol.value / 100); });
    vol.addEventListener('change', () => vol.blur());

    // Menus: dismiss
    document.addEventListener('mousedown', (e) => { if (menuEl && !menuEl.contains(e.target)) closeMenu(); });
    window.addEventListener('blur', closeMenu);
    window.addEventListener('resize', closeMenu);
    $('#main').addEventListener('scroll', closeMenu, { passive: true });

    // Keyboard
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (menuEl) { closeMenu(); return; }
        if (!modalOpen && queueOpen) toggleQueue(false);
        return;
      }
      if (modalOpen || e.ctrlKey || e.metaKey || e.altKey || isTyping(e.target)) return;
      switch (e.key) {
        case ' ': e.preventDefault(); WL.player.toggle(); break;
        case 'ArrowRight': e.preventDefault(); if (e.shiftKey) WL.player.next(); else seekBy(5); break;
        case 'ArrowLeft': e.preventDefault(); if (e.shiftKey) WL.player.prev(); else seekBy(-5); break;
        case 'm': case 'M': WL.player.toggleMute(); break;
        case '/': e.preventDefault(); focusSearch(); break;
        default: break;
      }
    });
    document.addEventListener('keyup', (e) => {
      if (e.key === ' ' && !modalOpen && !isTyping(e.target)) e.preventDefault();
    });

    // Window-wide drag & drop
    let depth = 0;
    const overlay = $('#dropOverlay');
    const hasFiles = (e) => e.dataTransfer && Array.from(e.dataTransfer.types || []).includes('Files');
    window.addEventListener('dragenter', (e) => { if (!hasFiles(e)) return; e.preventDefault(); depth++; overlay.classList.add('show'); });
    window.addEventListener('dragover', (e) => { if (!hasFiles(e)) return; e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; });
    window.addEventListener('dragleave', (e) => { if (!hasFiles(e)) return; depth = Math.max(0, depth - 1); if (!depth) overlay.classList.remove('show'); });
    window.addEventListener('drop', async (e) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      depth = 0; overlay.classList.remove('show');
      enqueueImport(await filesFromDrop(e.dataTransfer));
    });
  }

  function bindPlayer() {
    const P = WL.player;
    P.on('trackchange', () => { syncBar(); });
    P.on('statechange', () => { syncBar(); });
    P.on('timeupdate', onTime);
    P.on('error', (err) => { toast((err && err.message) || 'Playback error', { error: true, duration: 4000 }); });
  }

  /* ======================================================================
   * INIT
   * ==================================================================== */
  async function init() {
    $$('[data-icon]').forEach((el) => { el.innerHTML = icon(el.dataset.icon); });
    bindEvents();
    try {
      await WL.db.init();
      const res = await Promise.all([WL.db.getAllTracks(), WL.db.getAllPlaylists()]);
      state.tracks = res[0] || [];
      state.playlists = res[1] || [];
      try { state.ytKey = (await WL.db.getSetting('ytApiKey', '')) || ''; } catch (e2) { state.ytKey = ''; }
    } catch (e) {
      console.error(e);
      toast('Could not open the library: ' + ((e && e.message) || e), { error: true, duration: 8000 });
    }
    derive();
    renderSidebar();
    if (!location.hash) { try { history.replaceState(null, '', '#/home'); } catch (e) { /* file:// quirks */ } }
    state.route = parseRoute();
    render(true);
    bindPlayer();
    syncBar();
    setPct($('#seek'));
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
