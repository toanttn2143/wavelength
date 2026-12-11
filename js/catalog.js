/* Wavelength — WL.catalog: online search (Audius + Internet Archive), keyless, CORS-enabled. */
window.WL = window.WL || {};

WL.catalog = (function () {
  'use strict';

  var TIMEOUT_MS = 8000;
  var ARCHIVE_ITEMS = 8;
  var ARCHIVE_PER_ITEM = 4;
  var cache = {};

  function fetchJson(url) {
    var ctl = typeof AbortController === 'function' ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctl) ctl.abort(); }, TIMEOUT_MS);
    var timeout = new Promise(function (_, reject) {
      setTimeout(function () { reject(new Error('Request timed out')); }, TIMEOUT_MS + 500);
    });
    var req = fetch(url, ctl ? { signal: ctl.signal } : {}).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    });
    return Promise.race([req, timeout]).then(function (v) { clearTimeout(timer); return v; },
      function (e) { clearTimeout(timer); throw e; });
  }

  function num(v) {
    if (typeof v === 'string' && v.indexOf(':') !== -1) {
      var p = v.split(':').map(Number), s = 0;
      for (var i = 0; i < p.length; i++) { if (isNaN(p[i])) return 0; s = s * 60 + p[i]; }
      return s;
    }
    var n = parseFloat(v);
    return isFinite(n) && n > 0 ? n : 0;
  }

  function str(v, fb) {
    if (Array.isArray(v)) v = v[0];
    v = v == null ? '' : String(v).trim();
    return v || fb;
  }

  /* ---------- Audius ---------- */

  function searchAudius(q, limit) {
    var url = 'https://api.audius.co/v1/tracks/search?query=' + encodeURIComponent(q) +
      '&limit=' + limit + '&app_name=wavelength';
    return fetchJson(url).then(function (res) {
      var out = [];
      ((res && res.data) || []).forEach(function (t) {
        if (!t || !t.id) return;
        var key = 'audius:' + t.id;
        var art = t.artwork && (t.artwork['480x480'] || t.artwork['150x150'] || t.artwork['1000x1000']);
        out.push({
          id: key,
          remoteKey: key,
          source: 'audius',
          title: str(t.title, 'Untitled'),
          artist: str(t.user && t.user.name, 'Unknown Artist'),
          album: 'Audius',
          duration: num(t.duration),
          artUrl: art || null,
          streamUrl: 'https://api.audius.co/v1/tracks/' + encodeURIComponent(t.id) + '/stream?app_name=wavelength'
        });
      });
      return out;
    });
  }

  /* ---------- Internet Archive ---------- */

  function pickArchiveFiles(files) {
    var mp3s = (files || []).filter(function (f) {
      return f && typeof f.name === 'string' && /\.mp3$/i.test(f.name) && !/_sample\.mp3$/i.test(f.name);
    });
    var pref = mp3s.filter(function (f) { return /^(vbr )?mp3$/i.test(String(f.format || '').trim()); });
    var list = pref.length ? pref : mp3s;
    // de-dupe by base name (derivatives with same name in other dirs)
    var seen = {}, out = [];
    list.forEach(function (f) {
      var k = f.name.replace(/^.*\//, '').toLowerCase();
      if (!seen[k]) { seen[k] = 1; out.push(f); }
    });
    return out.slice(0, ARCHIVE_PER_ITEM);
  }

  function searchArchive(q, limit) {
    var query = '(' + q + ') AND mediatype:audio';
    var url = 'https://archive.org/advancedsearch.php?q=' + encodeURIComponent(query) +
      '&fl[]=identifier&fl[]=title&fl[]=creator&rows=' + Math.min(ARCHIVE_ITEMS, Math.max(limit, 1)) +
      '&output=json';
    return fetchJson(url).then(function (res) {
      var docs = (res && res.response && res.response.docs) || [];
      return Promise.all(docs.map(function (d) {
        if (!d || !d.identifier) return [];
        var ident = String(d.identifier);
        return fetchJson('https://archive.org/metadata/' + encodeURIComponent(ident)).then(function (m) {
          var album = str(d.title, ident);
          var artist = str(d.creator, 'Unknown Artist');
          return pickArchiveFiles(m && m.files).map(function (f) {
            var key = 'archive:' + ident + '/' + f.name;
            return {
              id: key,
              remoteKey: key,
              source: 'archive',
              title: str(f.title, f.name.replace(/^.*\//, '').replace(/\.mp3$/i, '')),
              artist: str(f.creator, artist),
              album: album,
              duration: num(f.length),
              artUrl: 'https://archive.org/services/img/' + encodeURIComponent(ident),
              streamUrl: 'https://archive.org/download/' + encodeURIComponent(ident) + '/' +
                f.name.split('/').map(encodeURIComponent).join('/')
            };
          });
        }).catch(function () { return []; }); // one bad item must not sink the rest
      })).then(function (lists) {
        return [].concat.apply([], lists);
      });
    });
  }

  /* ---------- iTunes (30s previews) ---------- */

  function searchItunes(q, limit) {
    var url = 'https://itunes.apple.com/search?term=' + encodeURIComponent(q) +
      '&media=music&entity=song&limit=' + limit;
    return fetchJson(url).then(function (res) {
      var out = [];
      ((res && res.results) || []).forEach(function (t) {
        if (!t || !t.trackId || !t.previewUrl) return;
        var key = 'itunes:' + t.trackId;
        out.push({
          id: key,
          remoteKey: key,
          source: 'itunes',
          title: str(t.trackName, 'Untitled'),
          artist: str(t.artistName, 'Unknown Artist'),
          album: str(t.collectionName, 'Unknown Album'),
          duration: 30,
          artUrl: t.artworkUrl100 ? String(t.artworkUrl100).replace('100x100', '600x600') : null,
          streamUrl: t.previewUrl,
          preview: true
        });
      });
      return out;
    });
  }

  /* ---------- YouTube (IFrame Player only; needs API key) ---------- */

  var YT_PREFIX = 'wl.ytcache.';
  var YT_TTL = 24 * 3600 * 1000;

  function decodeEntities(s) {
    var named = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', hellip: '…', ndash: '–', mdash: '—' };
    return String(s == null ? '' : s).replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, function (m, e) {
      try {
        if (e.charAt(0) === '#') {
          var cp = e.charAt(1).toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
          return String.fromCodePoint(cp);
        }
      } catch (err) { return m; }
      var v = named[e.toLowerCase()];
      return v === undefined ? m : v;
    });
  }

  function isoDuration(s) {
    var m = /^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(String(s || ''));
    if (!m) return 0;
    return (+m[1] || 0) * 86400 + (+m[2] || 0) * 3600 + (+m[3] || 0) * 60 + (+m[4] || 0);
  }

  function cleanArtist(name) {
    var a = decodeEntities(name).trim();
    a = a.replace(/\s*-\s*Topic$/i, '').replace(/\s*VEVO$/i, '').replace(/\s*Official$/i, '').trim();
    if (a && a === a.replace(/\s/g, '') && /[a-z][A-Z]/.test(a)) a = a.replace(/([a-z])([A-Z])/g, '$1 $2'); // TaylorSwift -> Taylor Swift
    return a || 'Unknown Artist';
  }

  function normName(s) { return String(s).toLowerCase().replace(/[^a-z0-9À-￿]+/g, ''); }

  function cleanTitle(title, artist) {
    var t = decodeEntities(title).trim();
    t = t.replace(/\s*[\(\[]\s*(official|lyric|lyrics|audio|video|music video|hd|hq|visuali[sz]er)[^\)\]]*[\)\]]/gi, '').trim();
    var m = /^(.+?)\s+[-–—:]\s+(.+)$/.exec(t);
    if (m) {
      var left = normName(m[1]), a = normName(artist);
      if (left && a && (left === a || a.indexOf(left) !== -1 || left.indexOf(a) !== -1)) t = m[2].trim();
    }
    return t || decodeEntities(title).trim() || 'Untitled';
  }

  function ytCacheGet(key) {
    try {
      var raw = localStorage.getItem(YT_PREFIX + key);
      if (!raw) return null;
      var o = JSON.parse(raw);
      if (o && o.t && Date.now() - o.t < YT_TTL && Array.isArray(o.v)) return o.v;
      localStorage.removeItem(YT_PREFIX + key);
    } catch (e) { /* ignore */ }
    return null;
  }

  function ytCacheSet(key, v) {
    try { localStorage.setItem(YT_PREFIX + key, JSON.stringify({ t: Date.now(), v: v })); } catch (e) { /* ignore */ }
  }

  function getYtKey() {
    try {
      if (window.WL && WL.db && typeof WL.db.getSetting === 'function') {
        return Promise.resolve(WL.db.getSetting('ytApiKey', '')).then(function (k) {
          return typeof k === 'string' ? k.trim() : '';
        }, function () { return ''; });
      }
    } catch (e) { /* ignore */ }
    return Promise.resolve('');
  }

  function searchYoutube(q, limit, key) {
    var cacheKey = limit + '|' + q.toLowerCase();
    var hit = ytCacheGet(cacheKey);
    if (hit) return Promise.resolve(hit);
    var n = Math.min(Math.max(limit, 1), 50);
    var url = 'https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&videoCategoryId=10&maxResults=' +
      n + '&q=' + encodeURIComponent(q) + '&key=' + encodeURIComponent(key);
    return fetchJson(url).then(function (res) {
      var items = ((res && res.items) || []).filter(function (it) { return it && it.id && it.id.videoId && it.snippet; });
      if (!items.length) return [];
      var ids = items.map(function (it) { return it.id.videoId; }).join(',');
      var durP = fetchJson('https://www.googleapis.com/youtube/v3/videos?part=contentDetails&id=' +
        encodeURIComponent(ids) + '&key=' + encodeURIComponent(key)).then(function (d) {
        var map = {};
        ((d && d.items) || []).forEach(function (v) { map[v.id] = isoDuration(v.contentDetails && v.contentDetails.duration); });
        return map;
      }).catch(function () { return {}; });
      return durP.then(function (durs) {
        var out = items.map(function (it) {
          var sn = it.snippet, vid = it.id.videoId, rk = 'youtube:' + vid;
          var artist = cleanArtist(sn.channelTitle);
          var th = sn.thumbnails || {};
          var art = (th.high || th.medium || th.default || {}).url || null;
          return {
            id: rk,
            remoteKey: rk,
            source: 'youtube',
            title: cleanTitle(sn.title, artist),
            artist: artist,
            album: 'YouTube',
            duration: durs[vid] || 0,
            artUrl: art,
            streamUrl: null,
            youtubeId: vid
          };
        });
        ytCacheSet(cacheKey, out);
        return out;
      });
    });
  }

  function clearCache() {
    cache = {};
    try {
      var del = [];
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k && k.indexOf(YT_PREFIX) === 0) del.push(k);
      }
      del.forEach(function (k) { localStorage.removeItem(k); });
    } catch (e) { /* ignore */ }
  }

  /* ---------- public ---------- */

  function interleave(lists) {
    var out = [], i = 0, more = true;
    while (more) {
      more = false;
      for (var k = 0; k < lists.length; k++) {
        if (i < lists[k].length) { out.push(lists[k][i]); more = true; }
      }
      i++;
    }
    return out;
  }

  function search(query, opts) {
    opts = opts || {};
    var source = opts.source || 'all';
    var limit = opts.limit > 0 ? Math.floor(opts.limit) : 20;
    var q = String(query == null ? '' : query).trim();
    if (!q) return Promise.resolve([]);

    var cacheKey = source + '|' + limit + '|' + q.toLowerCase();
    if (cache[cacheKey]) return cache[cacheKey];

    var p = getYtKey().then(function (ytKey) {
      var jobs = [];
      if (source === 'all' || source === 'youtube') { if (ytKey) jobs.push(searchYoutube(q, limit, ytKey)); }
      if (source === 'all' || source === 'itunes') jobs.push(searchItunes(q, limit));
      if (source === 'all' || source === 'audius') jobs.push(searchAudius(q, limit));
      if (source === 'all' || source === 'archive') jobs.push(searchArchive(q, limit));
      if (!jobs.length) {
        if (source === 'youtube') return []; // no key: skipped silently
        throw new Error('Unknown source: ' + source);
      }
      return Promise.all(jobs.map(function (j) {
        return j.then(function (v) { return { ok: true, v: v }; }, function (e) { return { ok: false, e: e }; });
      })).then(function (rs) {
        var good = rs.filter(function (r) { return r.ok; });
        if (!good.length) throw rs[0].e || new Error('Search failed');
        return interleave(good.map(function (r) { return r.v; })).slice(0, limit);
      });
    });
    cache[cacheKey] = p;
    p.catch(function () { delete cache[cacheKey]; }); // don't cache failures
    return p;
  }

  return { search: search, clearCache: clearCache };
})();
