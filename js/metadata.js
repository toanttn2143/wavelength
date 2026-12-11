/* Wavelength — WL.metadata: audio file detection + hand-rolled ID3 tag parsing. */
window.WL = window.WL || {};

WL.metadata = (function () {
  'use strict';

  var HEAD_BYTES = 2 * 1024 * 1024;       // normal read window
  var MAX_TAG_BYTES = 8 * 1024 * 1024;    // extend window up to this if the ID3 tag is larger (big cover art)
  var DURATION_TIMEOUT = 5000;
  var AUDIO_EXT = ['mp3', 'm4a', 'aac', 'wav', 'ogg', 'oga', 'opus', 'flac', 'webm'];

  /* ---------- helpers ---------- */

  function extOf(name) {
    var m = /\.([^.\\\/]+)$/.exec(name || '');
    return m ? m[1].toLowerCase() : '';
  }

  function baseName(name) {
    return String(name || '').replace(/^.*[\\\/]/, '').replace(/\.[^.]+$/, '').trim();
  }

  function isAudio(file) {
    if (!file) return false;
    if (file.type && /^audio\//i.test(file.type)) return true;
    return AUDIO_EXT.indexOf(extOf(file.name)) !== -1;
  }

  function readBytes(blob) {
    if (blob.arrayBuffer) return blob.arrayBuffer().then(function (b) { return new Uint8Array(b); });
    return new Promise(function (resolve, reject) {
      var fr = new FileReader();
      fr.onload = function () { resolve(new Uint8Array(fr.result)); };
      fr.onerror = function () { reject(fr.error); };
      fr.readAsArrayBuffer(blob);
    });
  }

  function syncsafe(b, o) {
    return ((b[o] & 0x7f) << 21) | ((b[o + 1] & 0x7f) << 14) | ((b[o + 2] & 0x7f) << 7) | (b[o + 3] & 0x7f);
  }

  function be32(b, o) {
    return ((b[o] * 16777216) + (b[o + 1] << 16) + (b[o + 2] << 8) + b[o + 3]);
  }

  // Reverse unsynchronisation: FF 00 -> FF
  function deunsync(b) {
    var out = new Uint8Array(b.length);
    var n = 0;
    for (var i = 0; i < b.length; i++) {
      out[n++] = b[i];
      if (b[i] === 0xff && i + 1 < b.length && b[i + 1] === 0x00) i++;
    }
    return out.subarray(0, n);
  }

  function decodeWith(label, bytes) {
    try {
      return new TextDecoder(label).decode(bytes);
    } catch (e) {
      var s = '';
      for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
      return s;
    }
  }

  // Decode text bytes in ID3 encoding 0..3. Returns first null-separated value, trimmed.
  function decodeText(bytes, enc) {
    var s;
    if (enc === 1) {
      var label = 'utf-16le', start = 0;
      if (bytes.length >= 2) {
        if (bytes[0] === 0xff && bytes[1] === 0xfe) { start = 2; }
        else if (bytes[0] === 0xfe && bytes[1] === 0xff) { label = 'utf-16be'; start = 2; }
      }
      s = decodeWith(label, bytes.subarray(start));
    } else if (enc === 2) {
      s = decodeWith('utf-16be', bytes);
    } else if (enc === 3) {
      s = decodeWith('utf-8', bytes);
    } else {
      s = decodeWith('iso-8859-1', bytes);
    }
    s = s.replace(/^﻿/, '');
    var z = s.indexOf('\u0000');
    if (z !== -1) s = s.slice(0, z);
    return s.trim();
  }

  // Find the terminator for encoding starting at `from`; returns {end, next} (end = index of terminator).
  function findTerm(b, from, enc) {
    var i;
    if (enc === 1 || enc === 2) {
      for (i = from; i + 1 < b.length; i += 2) {
        if (b[i] === 0 && b[i + 1] === 0) return { end: i, next: i + 2 };
      }
      return { end: b.length, next: b.length };
    }
    for (i = from; i < b.length; i++) {
      if (b[i] === 0) return { end: i, next: i + 1 };
    }
    return { end: b.length, next: b.length };
  }

  function bytesToDataUrl(bytes, mime) {
    var chunk = 0x6000; // multiple of 3 so chunked base64 concatenates cleanly
    var out = '';
    for (var i = 0; i < bytes.length; i += chunk) {
      out += btoa(String.fromCharCode.apply(null, bytes.subarray(i, Math.min(i + chunk, bytes.length))));
    }
    return 'data:' + mime + ';base64,' + out;
  }

  function sniffImage(b, hint) {
    if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8) return 'image/jpeg';
    if (b.length > 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'image/png';
    if (b.length > 4 && b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46) return 'image/gif';
    if (b.length > 12 && b[0] === 0x52 && b[1] === 0x49 && b[8] === 0x57 && b[9] === 0x45) return 'image/webp';
    if (b.length > 2 && b[0] === 0x42 && b[1] === 0x4d) return 'image/bmp';
    hint = String(hint || '').toLowerCase();
    if (hint === 'jpg' || hint === 'image/jpg') return 'image/jpeg';
    if (hint === 'png') return 'image/png';
    if (/^image\/[a-z0-9.+-]+$/.test(hint)) return hint;
    return 'image/jpeg';
  }

  /* ---------- ID3v2 ---------- */

  function parseApic(d, v22) {
    if (d.length < 4) return null;
    var enc = d[0];
    var pos = 1, mime;
    if (v22) {
      mime = decodeWith('iso-8859-1', d.subarray(1, 4));
      pos = 4;
    } else {
      var t = findTerm(d, 1, 0);
      mime = decodeWith('iso-8859-1', d.subarray(1, t.end));
      pos = t.next;
    }
    if (pos >= d.length) return null;
    var picType = d[pos++];
    var desc = findTerm(d, pos, enc);
    pos = desc.next;
    if (pos >= d.length) return null;
    var img = d.subarray(pos);
    if (!img.length) return null;
    return { type: picType, mime: sniffImage(img, mime), data: img };
  }

  function parseId3v2(b, out) {
    if (b.length < 10 || b[0] !== 0x49 || b[1] !== 0x44 || b[2] !== 0x33) return false;
    var ver = b[3];
    if (ver < 2 || ver > 4 || b[4] === 0xff) return false;
    var flags = b[5];
    var tagSize = syncsafe(b, 6);
    var end = Math.min(10 + tagSize, b.length);
    var body = b.subarray(10, end);

    var tagUnsync = (flags & 0x80) !== 0;
    // v2.2/2.3: unsynchronisation applies to the whole tag body; do it first.
    // v2.4: handled per frame (frame sizes are of the unsynchronised data).
    if (tagUnsync && ver <= 3) body = deunsync(body);

    var pos = 0;
    if ((flags & 0x40) && ver >= 3) { // extended header
      if (body.length >= 4) {
        var ext = ver === 4 ? syncsafe(body, 0) : be32(body, 0) + 4;
        if (ext > 0 && ext < body.length) pos = ext;
      }
    }

    var hdr = ver === 2 ? 6 : 10;
    var bestPic = null;

    while (pos + hdr <= body.length) {
      if (body[pos] === 0) break; // padding
      var id, size, fflags = 0;
      if (ver === 2) {
        id = String.fromCharCode(body[pos], body[pos + 1], body[pos + 2]);
        size = (body[pos + 3] << 16) | (body[pos + 4] << 8) | body[pos + 5];
      } else {
        id = String.fromCharCode(body[pos], body[pos + 1], body[pos + 2], body[pos + 3]);
        size = ver === 4 ? syncsafe(body, pos + 4) : be32(body, pos + 4);
        fflags = (body[pos + 8] << 8) | body[pos + 9];
      }
      if (!/^[A-Z0-9]+$/.test(id)) break;
      var dstart = pos + hdr;
      var dend = dstart + size;
      pos = dend;
      if (size <= 0) continue;
      if (dend > body.length) break; // truncated (e.g. cover art beyond read window)

      var want = ver === 2
        ? { TT2: 'title', TP1: 'artist', TAL: 'album', PIC: 'pic' }
        : { TIT2: 'title', TPE1: 'artist', TALB: 'album', APIC: 'pic' };
      var key = want[id];
      if (!key) continue;
      if (key !== 'pic' && out[key]) continue;

      var d = body.subarray(dstart, dend);
      var skipFrame = false;
      if (ver === 3) {
        if (fflags & 0x00c0) skipFrame = true;      // compressed / encrypted
        else if (fflags & 0x0020) d = d.subarray(1); // grouping id byte
      } else if (ver === 4) {
        if (fflags & 0x000c) skipFrame = true;      // compressed / encrypted
        else {
          if (fflags & 0x0040) d = d.subarray(1);   // grouping id byte
          if (fflags & 0x0001) d = d.subarray(4);   // data length indicator
          if ((fflags & 0x0002) || tagUnsync) d = deunsync(d);
        }
      }
      if (skipFrame || d.length < 1) continue;

      try {
        if (key === 'pic') {
          var pic = parseApic(d, ver === 2);
          if (pic && (!bestPic || (pic.type === 3 && bestPic.type !== 3))) bestPic = pic;
        } else {
          var txt = decodeText(d.subarray(1), d[0]);
          if (txt) out[key] = txt;
        }
      } catch (e) { /* ignore bad frame */ }
    }

    if (bestPic) {
      try { out.artUrl = bytesToDataUrl(bestPic.data, bestPic.mime); } catch (e) { /* ignore */ }
    }
    return true;
  }

  /* ---------- ID3v1 ---------- */

  function parseId3v1(b, out) {
    if (b.length < 128) return;
    var o = b.length - 128;
    if (b[o] !== 0x54 || b[o + 1] !== 0x41 || b[o + 2] !== 0x47) return;
    function field(s, e) { return decodeText(b.subarray(o + s, o + e), 0); }
    if (!out.title) out.title = field(3, 33);
    if (!out.artist) out.artist = field(33, 63);
    if (!out.album) out.album = field(63, 93);
  }

  /* ---------- duration ---------- */

  function getDuration(file) {
    return new Promise(function (resolve) {
      var done = false, url = null, audio = null, timer = null;
      function finish(v) {
        if (done) return;
        done = true;
        clearTimeout(timer);
        try {
          if (audio) { audio.removeAttribute('src'); audio.load(); }
        } catch (e) { /* ignore */ }
        if (url) { try { URL.revokeObjectURL(url); } catch (e) { /* ignore */ } }
        resolve(isFinite(v) && v > 0 ? v : 0);
      }
      try {
        audio = new Audio();
        audio.preload = 'metadata';
        audio.onloadedmetadata = function () { finish(audio.duration); };
        audio.onerror = function () { finish(0); };
        timer = setTimeout(function () { finish(0); }, DURATION_TIMEOUT);
        url = URL.createObjectURL(file);
        audio.src = url;
      } catch (e) {
        finish(0);
      }
    });
  }

  /* ---------- tags ---------- */

  function readTags(file) {
    var out = { title: '', artist: '', album: '', artUrl: null };
    var size = file.size || 0;
    var head = readBytes(file.slice(0, Math.min(size, 10))).then(function (h) {
      var want = HEAD_BYTES;
      if (h.length >= 10 && h[0] === 0x49 && h[1] === 0x44 && h[2] === 0x33) {
        var total = 10 + syncsafe(h, 6);
        if (total > want) want = Math.min(total, MAX_TAG_BYTES);
      }
      return readBytes(file.slice(0, Math.min(size, want)));
    });
    return head.then(function (b) {
      try { parseId3v2(b, out); } catch (e) { /* ignore */ }
      if (!out.title || !out.artist || !out.album) {
        if (size >= 128) {
          return readBytes(file.slice(size - 128, size)).then(function (t) {
            try { parseId3v1(t, out); } catch (e) { /* ignore */ }
            return out;
          });
        }
      }
      return out;
    }).catch(function () { return out; });
  }

  function parse(file) {
    var name = (file && file.name) || '';
    var fallbackTitle = baseName(name) || 'Untitled';
    var result = {
      title: fallbackTitle,
      artist: 'Unknown Artist',
      album: 'Unknown Album',
      duration: 0,
      artUrl: null
    };
    if (!file) return Promise.resolve(result);

    var tagsP;
    try {
      tagsP = readTags(file).catch(function () { return null; });
    } catch (e) {
      tagsP = Promise.resolve(null);
    }
    var durP;
    try {
      durP = getDuration(file).catch(function () { return 0; });
    } catch (e) {
      durP = Promise.resolve(0);
    }

    return Promise.all([tagsP, durP]).then(function (r) {
      var tags = r[0];
      if (tags) {
        if (tags.title) result.title = tags.title;
        if (tags.artist) result.artist = tags.artist;
        if (tags.album) result.album = tags.album;
        if (tags.artUrl) result.artUrl = tags.artUrl;
      }
      result.duration = r[1] || 0;
      return result;
    }).catch(function () { return result; });
  }

  return {
    parse: parse,
    isAudio: isAudio
  };
})();
