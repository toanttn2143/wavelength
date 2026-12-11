/* Wavelength — WL.db: IndexedDB storage (tracks, blobs, playlists) + settings. */
window.WL = window.WL || {};

WL.db = (function () {
  'use strict';

  var DB_NAME = 'wavelength';
  var DB_VERSION = 1;
  var dbPromise = null;
  var SETTINGS_PREFIX = 'wl.setting.';

  function uuid() {
    if (window.crypto && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
      var r = (Math.random() * 16) | 0;
      return (c === 'x' ? r : (r & 3) | 8).toString(16);
    });
  }

  function open() {
    return new Promise(function (resolve, reject) {
      if (!window.indexedDB) { reject(new Error('IndexedDB is not available')); return; }
      var req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = function () {
        var db = req.result;
        if (!db.objectStoreNames.contains('tracks')) db.createObjectStore('tracks', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('blobs')) db.createObjectStore('blobs');
        if (!db.objectStoreNames.contains('playlists')) db.createObjectStore('playlists', { keyPath: 'id' });
      };
      req.onsuccess = function () {
        var db = req.result;
        db.onversionchange = function () { db.close(); dbPromise = null; };
        resolve(db);
      };
      req.onerror = function () { reject(req.error || new Error('Failed to open database')); };
      req.onblocked = function () { reject(new Error('Database open blocked')); };
    });
  }

  function init() {
    if (!dbPromise) {
      dbPromise = open().then(function (db) { return db; }, function (err) {
        dbPromise = null;
        throw err;
      });
    }
    return dbPromise.then(function () { return undefined; });
  }

  function getDb() {
    return init().then(function () { return dbPromise; });
  }

  function reqP(req) {
    return new Promise(function (resolve, reject) {
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error); };
    });
  }

  // Run fn(tx) inside a transaction; resolve with fn's return value (or its promise) once tx completes.
  function withTx(stores, mode, fn) {
    return getDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(stores, mode);
        var result;
        tx.oncomplete = function () { resolve(result); };
        tx.onerror = function () { reject(tx.error); };
        tx.onabort = function () { reject(tx.error || new Error('Transaction aborted')); };
        try {
          var r = fn(tx);
          if (r && typeof r.then === 'function') {
            r.then(function (v) { result = v; }, function (e) {
              try { tx.abort(); } catch (_) {}
              reject(e);
            });
          } else {
            result = r;
          }
        } catch (e) {
          try { tx.abort(); } catch (_) {}
          reject(e);
        }
      });
    });
  }

  /* ---------- tracks ---------- */

  function addTrack(track, blob) {
    var t = Object.assign({}, track);
    if (!t.id) t.id = uuid();
    if (typeof t.addedAt !== 'number') t.addedAt = Date.now();
    if (typeof t.liked !== 'boolean') t.liked = false;
    if (t.artUrl === undefined) t.artUrl = null;
    return withTx(['tracks', 'blobs'], 'readwrite', function (tx) {
      tx.objectStore('tracks').put(t);
      if (blob) tx.objectStore('blobs').put(blob, t.id); // remote tracks have no blob
      return t;
    });
  }

  function getAllTracks() {
    return withTx(['tracks'], 'readonly', function (tx) {
      return reqP(tx.objectStore('tracks').getAll());
    }).then(function (list) {
      return (list || []).sort(function (a, b) { return (b.addedAt || 0) - (a.addedAt || 0); });
    });
  }

  function getTrack(id) {
    return withTx(['tracks'], 'readonly', function (tx) {
      return reqP(tx.objectStore('tracks').get(id));
    });
  }

  function updateTrack(id, patch) {
    return withTx(['tracks'], 'readwrite', function (tx) {
      var store = tx.objectStore('tracks');
      return reqP(store.get(id)).then(function (cur) {
        if (!cur) throw new Error('Track not found: ' + id);
        var next = Object.assign({}, cur, patch || {}, { id: cur.id });
        store.put(next);
        return next;
      });
    });
  }

  function deleteTrack(id) {
    return withTx(['tracks', 'blobs', 'playlists'], 'readwrite', function (tx) {
      tx.objectStore('tracks').delete(id);
      tx.objectStore('blobs').delete(id);
      var pls = tx.objectStore('playlists');
      var cursorReq = pls.openCursor();
      cursorReq.onsuccess = function () {
        var cursor = cursorReq.result;
        if (!cursor) return;
        var pl = cursor.value;
        if (pl.trackIds && pl.trackIds.indexOf(id) !== -1) {
          pl.trackIds = pl.trackIds.filter(function (t) { return t !== id; });
          cursor.update(pl);
        }
        cursor.continue();
      };
    }).then(function () { return undefined; });
  }

  function getBlob(id) {
    return withTx(['blobs'], 'readonly', function (tx) {
      return reqP(tx.objectStore('blobs').get(id));
    });
  }

  /* ---------- playlists ---------- */

  function getAllPlaylists() {
    return withTx(['playlists'], 'readonly', function (tx) {
      return reqP(tx.objectStore('playlists').getAll());
    }).then(function (list) {
      return (list || []).sort(function (a, b) { return (a.createdAt || 0) - (b.createdAt || 0); });
    });
  }

  function createPlaylist(name) {
    var pl = { id: uuid(), name: String(name == null ? '' : name).trim() || 'New playlist', trackIds: [], createdAt: Date.now() };
    return withTx(['playlists'], 'readwrite', function (tx) {
      tx.objectStore('playlists').put(pl);
      return pl;
    });
  }

  function modifyPlaylist(id, mutate) {
    return withTx(['playlists'], 'readwrite', function (tx) {
      var store = tx.objectStore('playlists');
      return reqP(store.get(id)).then(function (pl) {
        if (!pl) throw new Error('Playlist not found: ' + id);
        if (!Array.isArray(pl.trackIds)) pl.trackIds = [];
        mutate(pl);
        store.put(pl);
        return pl;
      });
    });
  }

  function renamePlaylist(id, name) {
    return modifyPlaylist(id, function (pl) {
      var n = String(name == null ? '' : name).trim();
      if (n) pl.name = n;
    });
  }

  function deletePlaylist(id) {
    return withTx(['playlists'], 'readwrite', function (tx) {
      tx.objectStore('playlists').delete(id);
    }).then(function () { return undefined; });
  }

  function addToPlaylist(playlistId, trackId) {
    return modifyPlaylist(playlistId, function (pl) {
      if (pl.trackIds.indexOf(trackId) === -1) pl.trackIds.push(trackId);
    });
  }

  function removeFromPlaylist(playlistId, trackId) {
    return modifyPlaylist(playlistId, function (pl) {
      pl.trackIds = pl.trackIds.filter(function (t) { return t !== trackId; });
    });
  }

  /* ---------- settings (localStorage) ---------- */

  function getSetting(key, fallback) {
    return Promise.resolve().then(function () {
      try {
        var raw = localStorage.getItem(SETTINGS_PREFIX + key);
        if (raw === null) return fallback;
        return JSON.parse(raw);
      } catch (e) {
        return fallback;
      }
    });
  }

  function setSetting(key, value) {
    return Promise.resolve().then(function () {
      try {
        localStorage.setItem(SETTINGS_PREFIX + key, JSON.stringify(value));
      } catch (e) { /* storage unavailable or full: ignore */ }
    });
  }

  return {
    init: init,
    addTrack: addTrack,
    getAllTracks: getAllTracks,
    getTrack: getTrack,
    updateTrack: updateTrack,
    deleteTrack: deleteTrack,
    getBlob: getBlob,
    getAllPlaylists: getAllPlaylists,
    createPlaylist: createPlaylist,
    renamePlaylist: renamePlaylist,
    deletePlaylist: deletePlaylist,
    addToPlaylist: addToPlaylist,
    removeFromPlaylist: removeFromPlaylist,
    getSetting: getSetting,
    setSetting: setSetting
  };
})();
