/* Wavelength — WL.player: single HTMLAudioElement playback engine. Classic script. */
(function () {
  'use strict';
  window.WL = window.WL || {};

  var audio = new Audio();
  audio.preload = 'auto';

  var listeners = { trackchange: [], statechange: [], timeupdate: [], error: [] };

  // Queue model: entries are {track}. `original` = insertion order, `order` = play order.
  var original = [];
  var order = [];
  var cur = null;          // current entry (reference into order)
  var loadToken = 0;
  var currentUrl = null;
  var muted = false;
  var volume = 0.8;
  var shuffle = false;
  var repeat = 'off';
  var failStreak = 0;      // consecutive load/playback failures (all-failed guard)

  // YouTube engine state
  var yt = null;           // YT.Player instance once ready
  var ytPromise = null;    // lazy init promise
  var ytLoadedId = null;   // videoId currently loaded in the player
  var ytLoadedToken = 0;   // loadToken that loaded it
  var ytPlaying = false;
  var ytTimer = null;
  var ytLastT = -1;

  function isYT() { return !!(cur && cur.track && cur.track.youtubeId); }
  function ytActive() { return !!(yt && isYT() && ytLoadedToken === loadToken && ytLoadedId === cur.track.youtubeId); }
  function ytCall(fn, fallback) { try { return yt ? fn(yt) : fallback; } catch (e) { return fallback; } }

  // ---------- persistence ----------
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, String(v)); } catch (e) { /* ignore */ } }

  (function restore() {
    var v = parseFloat(lsGet('wl.volume'));
    if (isFinite(v)) volume = Math.min(1, Math.max(0, v));
    var s = lsGet('wl.shuffle');
    shuffle = (s === 'true' || s === '1');
    var r = lsGet('wl.repeat');
    repeat = (r === 'all' || r === 'one') ? r : 'off';
    audio.volume = volume;
    audio.muted = false;
  })();

  // ---------- events ----------
  function emit(ev, payload) {
    var list = listeners[ev];
    if (!list) return;
    list.slice().forEach(function (fn) {
      try { fn(payload); } catch (e) { if (window.console) console.error(e); }
    });
  }

  function curTime() {
    if (isYT()) return ytActive() ? (ytCall(function (p) { return p.getCurrentTime(); }, 0) || 0) : 0;
    return audio.currentTime || 0;
  }

  function isPlayingNow() {
    if (!cur) return false;
    if (isYT()) return ytPlaying;
    return !audio.paused && !audio.ended;
  }

  function getDuration() {
    var d;
    if (isYT()) d = ytActive() ? ytCall(function (p) { return p.getDuration(); }, 0) : 0;
    else d = audio.duration;
    if (isFinite(d) && d > 0) return d;
    return (cur && cur.track && cur.track.duration) || 0;
  }

  function getState() {
    return {
      current: cur ? cur.track : null,
      index: cur ? order.indexOf(cur) : -1,
      queue: order.map(function (e) { return e.track; }),
      playing: isPlayingNow(),
      currentTime: curTime(),
      duration: getDuration(),
      volume: volume,
      muted: muted,
      shuffle: shuffle,
      repeat: repeat
    };
  }

  function emitState() {
    var st = getState();
    emit('statechange', st);
    updateMediaSessionState(st);
  }

  // ---------- helpers ----------
  function shuffled(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function rebuildOrder() {
    if (shuffle) {
      var rest = original.filter(function (e) { return e !== cur; });
      order = shuffled(rest);
      if (cur && original.indexOf(cur) !== -1) order.unshift(cur);
    } else {
      order = original.slice();
    }
  }

  function releaseUrl() {
    if (currentUrl) {
      try { URL.revokeObjectURL(currentUrl); } catch (e) { /* ignore */ }
      currentUrl = null;
    }
  }

  function safePlay() {
    var p;
    try { p = audio.play(); } catch (e) { p = null; }
    if (p && typeof p.then === 'function') {
      return p.then(function () {}, function (err) {
        // AbortError: interrupted by a new load/pause — expected. NotAllowedError: autoplay policy.
        if (err && err.name !== 'AbortError') emitState();
      });
    }
    return Promise.resolve();
  }

  function stopAudioEl() {
    audio.pause();
    audio.removeAttribute('src');
    try { audio.load(); } catch (e) { /* ignore */ }
    releaseUrl();
  }

  function stopYT() {
    stopPoll();
    ytPlaying = false;
    ytLoadedId = null;
    ytCall(function (p) { p.stopVideo(); }, null);
  }

  function pauseAll() {
    audio.pause();
    if (ytActive()) ytCall(function (p) { p.pauseVideo(); }, null);
  }

  function clearCurrent() {
    loadToken++;
    stopYT();
    audio.pause();
    audio.removeAttribute('src');
    try { audio.load(); } catch (e) { /* ignore */ }
    releaseUrl();
    cur = null;
    updateMediaSessionMeta(null);
    emit('trackchange', getState());
    emitState();
  }

  // Load an entry and optionally start playback. `skipped` counts consecutive failures.
  function loadEntry(entry, autoplay, skipped) {
    skipped = skipped || 0;
    failStreak = skipped;
    var token = ++loadToken;
    cur = entry;
    var track = entry.track;
    updateMediaSessionMeta(track);
    emit('trackchange', getState());
    emitState();

    if (track.youtubeId) {
      stopAudioEl();
      ytPlaying = false;
      return ytLoad(entry, token, autoplay, skipped);
    }
    if (ytLoadedId) stopYT();

    if (track.streamUrl) {
      // Remote track: play the URL directly (no blob, no object URL).
      var oldUrl = currentUrl;
      currentUrl = null;
      audio.src = track.streamUrl;
      if (oldUrl) { try { URL.revokeObjectURL(oldUrl); } catch (e) { /* ignore */ } }
      try { audio.load(); } catch (e) { /* ignore */ }
      emitState();
      return autoplay ? safePlay() : Promise.resolve();
    }

    var getBlob;
    try {
      getBlob = Promise.resolve(window.WL.db.getBlob(track.id));
    } catch (e) {
      getBlob = Promise.reject(e);
    }

    return getBlob.then(function (blob) {
      if (token !== loadToken) return;
      if (!blob) throw new Error('Audio data missing for "' + (track.title || track.id) + '"');
      var url = URL.createObjectURL(blob);
      var old = currentUrl;
      currentUrl = url;
      audio.src = url;
      if (old) { try { URL.revokeObjectURL(old); } catch (e) { /* ignore */ } }
      try { audio.load(); } catch (e) { /* ignore */ }
      emitState();
      if (autoplay) return safePlay();
    }).catch(function (err) {
      if (token !== loadToken) return;
      emit('error', err instanceof Error ? err : new Error(String(err)));
      skipAfterFailure(entry, autoplay, skipped + 1);
    });
  }

  function skipAfterFailure(entry, autoplay, skipped) {
    if (skipped >= order.length) {
      // Every track failed: stop here to avoid an infinite loop.
      pauseAll();
      emitState();
      return;
    }
    var i = order.indexOf(entry);
    var nextEntry = null;
    if (i !== -1 && i + 1 < order.length) nextEntry = order[i + 1];
    else if (repeat === 'all' && order.length) nextEntry = order[0];
    if (!nextEntry) { pauseAll(); emitState(); return; }
    loadEntry(nextEntry, autoplay, skipped);
  }

  // ---------- transport ----------
  function setQueue(tracks, startIndex) {
    tracks = Array.isArray(tracks) ? tracks : [];
    original = tracks.map(function (t) { return { track: t }; });
    if (!original.length) { order = []; clearCurrent(); return Promise.resolve(); }
    var si = (startIndex | 0);
    if (si < 0 || si >= original.length) si = 0;
    cur = original[si];
    rebuildOrder();
    return loadEntry(cur, true, 0);
  }

  function play() {
    if (!cur) {
      if (!order.length) return Promise.resolve();
      return loadEntry(order[0], true, 0);
    }
    if (isYT()) {
      if (!ytActive()) return loadEntry(cur, true, 0);
      ytCall(function (p) { p.playVideo(); }, null);
      return Promise.resolve();
    }
    if (!audio.getAttribute('src')) return loadEntry(cur, true, 0);
    return safePlay();
  }

  function pause() {
    audio.pause();
    if (ytActive()) ytCall(function (p) { p.pauseVideo(); }, null);
  }

  function toggle() {
    if (isPlayingNow()) pause(); else play();
  }

  function next() {
    if (!cur) return;
    var i = order.indexOf(cur);
    if (i + 1 < order.length) loadEntry(order[i + 1], true, 0);
    else if (repeat === 'all' && order.length) loadEntry(order[0], true, 0);
    // else: end of queue, stay put
  }

  function restartCurrent() {
    if (isYT()) { ytCall(function (p) { p.seekTo(0, true); }, null); return; }
    try { audio.currentTime = 0; } catch (e) { /* ignore */ }
  }

  function prev() {
    if (!cur) return;
    if (curTime() > 3) { restartCurrent(); emit('timeupdate', { currentTime: 0, duration: getDuration() }); return; }
    var i = order.indexOf(cur);
    if (i > 0) loadEntry(order[i - 1], true, 0);
    else if (repeat === 'all' && order.length > 1) loadEntry(order[order.length - 1], true, 0);
    else restartCurrent();
  }

  function seek(seconds) {
    if (!cur) return;
    var s = Number(seconds);
    if (!isFinite(s)) return;
    var d = isYT() ? getDuration() : audio.duration;
    s = Math.max(0, (isFinite(d) && d > 0) ? Math.min(s, d) : s);
    if (isYT()) { if (ytActive()) ytCall(function (p) { p.seekTo(s, true); }, null); }
    else { try { audio.currentTime = s; } catch (e) { /* not seekable yet */ } }
    emit('timeupdate', { currentTime: s, duration: getDuration() });
  }

  function setVolume(v) {
    v = Number(v);
    if (!isFinite(v)) return;
    volume = Math.min(1, Math.max(0, v));
    audio.volume = volume;
    if (volume > 0 && muted) { muted = false; audio.muted = false; }
    applyYTVolume();
    lsSet('wl.volume', volume);
    emitState();
  }

  function toggleMute() {
    muted = !muted;
    audio.muted = muted;
    applyYTVolume();
    emitState();
  }

  function setShuffle(b) {
    b = !!b;
    if (b === shuffle) { lsSet('wl.shuffle', shuffle); return; }
    shuffle = b;
    lsSet('wl.shuffle', shuffle);
    rebuildOrder();
    emitState();
  }

  function cycleRepeat() {
    repeat = repeat === 'off' ? 'all' : (repeat === 'all' ? 'one' : 'off');
    lsSet('wl.repeat', repeat);
    emitState();
    return repeat;
  }

  // ---------- queue ops ----------
  function addToQueue(track) {
    if (!track) return;
    var e = { track: track };
    original.push(e);
    order.push(e);
    if (!cur) { /* nothing playing: just queued */ }
    emitState();
  }

  function playNext(track) {
    if (!track) return;
    var e = { track: track };
    if (!cur) {
      original.push(e);
      order.push(e);
      emitState();
      return;
    }
    var oi = original.indexOf(cur);
    original.splice(oi === -1 ? original.length : oi + 1, 0, e);
    var i = order.indexOf(cur);
    order.splice(i + 1, 0, e);
    emitState();
  }

  function removeFromQueue(index) {
    index = index | 0;
    if (index < 0 || index >= order.length) return;
    var e = order[index];
    var wasPlaying = isPlayingNow();
    var oi = original.indexOf(e);
    if (oi !== -1) original.splice(oi, 1);
    order.splice(index, 1);
    if (e !== cur) { emitState(); return; }
    if (!order.length) { clearCurrent(); return; }
    var replacement;
    var play = wasPlaying;
    if (index < order.length) replacement = order[index];
    else if (repeat === 'all') replacement = order[0];
    else { replacement = order[order.length - 1]; play = false; }
    loadEntry(replacement, play, 0);
  }

  function jumpTo(index) {
    index = index | 0;
    if (index < 0 || index >= order.length) return;
    loadEntry(order[index], true, 0);
  }

  // ---------- audio element events ----------
  audio.addEventListener('timeupdate', function () {
    if (isYT()) return;
    var d = getDuration(), t = audio.currentTime || 0;
    emit('timeupdate', { currentTime: t, duration: d });
    updatePosition(t, d);
  });
  audio.addEventListener('durationchange', function () {
    if (isYT()) return;
    emit('timeupdate', { currentTime: audio.currentTime || 0, duration: getDuration() });
    emitState();
  });
  audio.addEventListener('play', emitState);
  audio.addEventListener('pause', emitState);
  audio.addEventListener('playing', function () { if (!isYT()) failStreak = 0; emitState(); });

  // Shared end-of-track logic for both engines.
  function handleEnded() {
    if (!cur) return;
    if (repeat === 'one') {
      if (isYT()) { ytCall(function (p) { p.seekTo(0, true); p.playVideo(); }, null); }
      else { audio.currentTime = 0; safePlay(); }
      return;
    }
    var i = order.indexOf(cur);
    if (i + 1 < order.length) loadEntry(order[i + 1], true, 0);
    else if (repeat === 'all' && order.length) loadEntry(order[0], true, 0);
    else {
      if (!isYT()) {
        audio.pause();
        try { audio.currentTime = 0; } catch (e) { /* ignore */ }
      }
      emitState();
    }
  }
  audio.addEventListener('ended', function () { if (!isYT()) handleEnded(); });
  audio.addEventListener('error', function () {
    if (isYT() || !cur || !audio.getAttribute('src')) return;
    var entry = cur;
    var tok = loadToken;
    var msg = (audio.error && audio.error.message) || 'Playback error';
    emit('error', new Error(msg + ' ("' + (entry.track.title || entry.track.id) + '")'));
    if (tok !== loadToken) return;
    skipAfterFailure(entry, true, failStreak + 1);
  });

  // ---------- YouTube engine ----------
  function applyYTVolume() {
    ytCall(function (p) {
      p.setVolume(Math.round(volume * 100));
      if (muted) p.mute(); else p.unMute();
    }, null);
  }

  function startPoll() {
    if (ytTimer) return;
    ytTimer = setInterval(function () {
      if (!ytActive()) return;
      var t = curTime(), d = getDuration();
      if (!ytPlaying && t === ytLastT) return;
      ytLastT = t;
      emit('timeupdate', { currentTime: t, duration: d });
      updatePosition(t, d);
    }, 250);
  }

  function stopPoll() {
    if (ytTimer) { clearInterval(ytTimer); ytTimer = null; }
    ytLastT = -1;
  }

  function ensureYT() {
    if (yt) return Promise.resolve(yt);
    if (ytPromise) return ytPromise;
    ytPromise = new Promise(function (resolve, reject) {
      var host = document.getElementById('yt-player-host');
      if (!host) { reject(new Error('YouTube player host (#yt-player-host) not found')); return; }
      var done = false;
      var timer = setTimeout(function () { fail(new Error('YouTube player failed to load')); }, 15000);
      function fail(err) { if (done) return; done = true; clearTimeout(timer); reject(err); }
      function create() {
        try {
          var mount = document.createElement('div');
          host.appendChild(mount);
          new window.YT.Player(mount, {
            width: '100%',
            height: '100%',
            playerVars: { playsinline: 1, rel: 0, modestbranding: 1, controls: 1, origin: location.protocol.indexOf('http') === 0 ? location.origin : undefined },
            events: {
              onReady: function (e) {
                if (done) return;
                done = true; clearTimeout(timer);
                yt = e.target;
                applyYTVolume();
                resolve(yt);
              },
              onStateChange: onYTState,
              onError: onYTError
            }
          });
        } catch (err) { fail(err); }
      }
      if (window.YT && window.YT.Player) { create(); return; }
      var prevReady = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = function () {
        if (typeof prevReady === 'function') { try { prevReady(); } catch (e) { /* ignore */ } }
        create();
      };
      var sc = document.createElement('script');
      sc.src = 'https://www.youtube.com/iframe_api';
      sc.async = true;
      sc.onerror = function () { fail(new Error('Could not load the YouTube player (offline or blocked)')); };
      document.head.appendChild(sc);
    });
    ytPromise.catch(function () { ytPromise = null; });
    return ytPromise;
  }

  function ytLoad(entry, token, autoplay, skipped) {
    var id = entry.track.youtubeId;
    return ensureYT().then(function (p) {
      if (token !== loadToken) return;
      ytLoadedId = id;
      ytLoadedToken = token;
      ytPlaying = false;
      ytLastT = -1;
      applyYTVolume();
      if (autoplay) p.loadVideoById({ videoId: id }); else p.cueVideoById({ videoId: id });
      startPoll();
      emitState();
    }).catch(function (err) {
      if (token !== loadToken) return;
      emit('error', err instanceof Error ? err : new Error(String(err)));
      skipAfterFailure(entry, autoplay, skipped + 1);
    });
  }

  function onYTState(e) {
    if (!ytActive()) return;
    var s = e.data;
    if (s === 1) { ytPlaying = true; failStreak = 0; }
    else if (s === 3) { ytPlaying = true; }
    else if (s === 0) { ytPlaying = false; emitState(); handleEnded(); return; }
    else { ytPlaying = false; }
    emit('timeupdate', { currentTime: curTime(), duration: getDuration() });
    emitState();
  }

  function onYTError(e) {
    if (!ytActive()) return;
    var entry = cur;
    var code = e && e.data;
    var reason = (code === 101 || code === 150) ? 'embedding disabled by the video owner'
      : (code === 100) ? 'video not found or private'
      : (code === 2) ? 'invalid video id'
      : (code === 5) ? 'HTML5 player error' : 'error ' + code;
    var tok = loadToken;
    ytPlaying = false;
    emit('error', new Error('YouTube: ' + reason + ' ("' + (entry.track.title || entry.track.youtubeId) + '")'));
    if (tok !== loadToken) return;
    skipAfterFailure(entry, true, failStreak + 1);
  }

  // ---------- mediaSession ----------
  var hasMS = typeof navigator !== 'undefined' && 'mediaSession' in navigator;

  function updateMediaSessionMeta(track) {
    if (!hasMS) return;
    try {
      if (!track) { navigator.mediaSession.metadata = null; return; }
      if (typeof window.MediaMetadata === 'function') {
        var md = { title: track.title || '', artist: track.artist || '', album: track.album || '' };
        if (track.artUrl) md.artwork = [{ src: track.artUrl, sizes: '512x512' }];
        navigator.mediaSession.metadata = new window.MediaMetadata(md);
      }
    } catch (e) { /* ignore */ }
  }

  function updateMediaSessionState(st) {
    if (!hasMS) return;
    try { navigator.mediaSession.playbackState = st.current ? (st.playing ? 'playing' : 'paused') : 'none'; } catch (e) { /* ignore */ }
  }

  function updatePosition(t, d) {
    if (!hasMS || !navigator.mediaSession.setPositionState) return;
    try {
      if (d > 0 && isFinite(d)) {
        navigator.mediaSession.setPositionState({ duration: d, playbackRate: audio.playbackRate || 1, position: Math.min(t, d) });
      }
    } catch (e) { /* ignore */ }
  }

  if (hasMS) {
    var handlers = {
      play: function () { play(); },
      pause: function () { pause(); },
      previoustrack: function () { prev(); },
      nexttrack: function () { next(); },
      seekto: function (d) { if (d && typeof d.seekTime === 'number') seek(d.seekTime); },
      seekbackward: function (d) { seek(curTime() - ((d && d.seekOffset) || 10)); },
      seekforward: function (d) { seek(curTime() + ((d && d.seekOffset) || 10)); }
    };
    Object.keys(handlers).forEach(function (k) {
      try { navigator.mediaSession.setActionHandler(k, handlers[k]); } catch (e) { /* unsupported action */ }
    });
  }

  // ---------- public API ----------
  function on(event, handler) {
    if (!listeners[event] || typeof handler !== 'function') return function () {};
    listeners[event].push(handler);
    return function () {
      var i = listeners[event].indexOf(handler);
      if (i !== -1) listeners[event].splice(i, 1);
    };
  }

  WL.player = {
    setQueue: setQueue,
    play: play,
    pause: pause,
    toggle: toggle,
    next: next,
    prev: prev,
    seek: seek,
    setVolume: setVolume,
    toggleMute: toggleMute,
    setShuffle: setShuffle,
    cycleRepeat: cycleRepeat,
    addToQueue: addToQueue,
    playNext: playNext,
    removeFromQueue: removeFromQueue,
    jumpTo: jumpTo,
    getState: getState,
    isVideo: isYT,
    on: on
  };
})();
