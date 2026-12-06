/* sync.js — 기기 간 기록 동기화 (폰 ↔ 맥북·아이패드)
   서버 없이 구글 앱스 스크립트(math-sync.gs) 하나로 기록을 맞춘다.
   주소·암호는 이 기기 브라우저(localStorage)에만 있고, 시트에는 기록만 간다.
   DOM은 건드리지 않고 값·요청만 만든다 — 화면은 app.js, 자동 검사는 run_tests.py가 쓴다. */
var Sync = (function () {
  'use strict';

  var KEY_CFG = 'mathPractice.sync.v1';
  var KEY_DEL = 'mathPractice.deleted.v1';
  var APP = 'math-practice-sync';

  /* ---------------- 저장소 (없는 환경에서도 죽지 않게) ---------------- */
  function store() {
    try {
      if (typeof window !== 'undefined' && window.localStorage) return window.localStorage;
    } catch (e) { /* 사생활 모드 */ }
    return null;
  }
  function loadJson(key, fallback) {
    var s = store();
    if (!s) return fallback;
    try {
      var v = s.getItem(key);
      return v ? JSON.parse(v) : fallback;
    } catch (e) { return fallback; }
  }
  function saveJson(key, value) {
    var s = store();
    if (!s) return;
    try { s.setItem(key, JSON.stringify(value)); } catch (e) { /* 용량 초과 등 */ }
  }

  /* ---------------- 설정 ---------------- */
  function cfg() {
    var c = loadJson(KEY_CFG, null) || {};
    return {
      url: String(c.url || ''),
      pin: String(c.pin || ''),
      auto: c.auto !== false,
      lastSyncAt: String(c.lastSyncAt || '')
    };
  }
  function saveCfg(next) {
    var c = cfg();
    next = next || {};
    var out = {
      url: next.url !== undefined ? String(next.url) : c.url,
      pin: next.pin !== undefined ? String(next.pin) : c.pin,
      auto: next.auto !== undefined ? !!next.auto : c.auto,
      lastSyncAt: next.lastSyncAt !== undefined ? String(next.lastSyncAt) : c.lastSyncAt
    };
    saveJson(KEY_CFG, out);
    return out;
  }
  function clearCfg() {
    var s = store();
    if (!s) return;
    try { s.removeItem(KEY_CFG); } catch (e) { }
  }

  /* 앱스 스크립트 주소를 붙여 넣을 때 흔한 실수를 바로잡는다
     · 앞뒤 공백·따옴표·보이지 않는 문자
     · /dev 주소(로그인해야 열리는 주소) → /exec
     · 뒤에 붙은 ?query 나 #조각 떼기 */
  function normalizeUrl(raw) {
    var s = String(raw == null ? '' : raw);
    s = s.replace(/[\u200b-\u200d\uFEFF]/g, '').trim();
    s = s.replace(/^["'<]+|["'>]+$/g, '').trim();
    var cut = s.search(/[?#]/);
    if (cut >= 0) s = s.slice(0, cut);
    s = s.replace(/\/dev$/, '/exec');
    return s;
  }

  function ready(c) {
    c = c || cfg();
    return !!c.url && /^https?:\/\//i.test(c.url) && !!c.pin;
  }

  /* ?sync=<주소>&pin=<암호>  ·  #sync=…&pin=…  ·  ?url=…&pin=…
     둘 다 있어야 연결 링크로 본다. */
  function parseSyncParams(search, hash) {
    var out = { url: '', pin: '' };
    var raw = String(search || '').replace(/^\?/, '') + '&' + String(hash || '').replace(/^#/, '');
    raw.split('&').forEach(function (kv) {
      if (!kv) return;
      var i = kv.indexOf('=');
      if (i < 0) return;
      var k = '', v = '';
      try {
        k = decodeURIComponent(kv.slice(0, i).replace(/\+/g, ' '));
        v = decodeURIComponent(kv.slice(i + 1).replace(/\+/g, ' '));
      } catch (e) { return; }
      if (k === 'sync' || k === 'url') out.url = v;
      else if (k === 'pin') out.pin = v;
    });
    out.url = normalizeUrl(out.url);
    out.pin = String(out.pin || '').trim();
    if (!/^https?:\/\//i.test(out.url) || !out.pin) return null;
    return out;
  }

  /* ---------------- 지운 기록 표시(무덤) ----------------
     기기마다 지운 기록 id를 기억해 두고 시트와 합친다.
     (이게 없으면 다른 기기가 지운 기록을 다시 올려서 되살아난다) */
  function deletedIds() {
    var list = loadJson(KEY_DEL, []);
    if (Object.prototype.toString.call(list) !== '[object Array]') return [];
    return list.map(function (v) { return String(v); }).slice(-500);
  }
  function saveDeleted(list) {
    var seen = {}, out = [];
    (list || []).forEach(function (id) {
      id = String(id == null ? '' : id);
      if (!id || seen[id]) return;
      seen[id] = 1; out.push(id);
    });
    saveJson(KEY_DEL, out.slice(-500));
    return out.slice(-500);
  }
  function markDeleted(id) {
    id = String(id == null ? '' : id);
    if (!id) return deletedIds();
    var list = deletedIds();
    if (list.indexOf(id) < 0) list.push(id);
    return saveDeleted(list);
  }
  function mergeDeleted(a, b) {
    var list = deletedIds();
    (a || []).forEach(function (id) { list.push(String(id)); });
    (b || []).forEach(function (id) { list.push(String(id)); });
    return saveDeleted(list);
  }

  /* ---------------- 기록 합치기 (id 기준) ---------------- */
  function tsKey(r) { return String((r && (r.ts || r.date)) || ''); }

  function mergeRecords(localItems, incomingItems, deleted) {
    var del = {};
    (deleted || []).forEach(function (id) { del[String(id)] = 1; });
    var by = {}, order = [];
    function put(r) {
      if (!r || typeof r !== 'object' || !r.id) return;
      var id = String(r.id);
      if (del[id]) return;
      var cur = by[id];
      if (!cur) { by[id] = r; order.push(id); return; }
      /* 같은 판이면 시간이 비어 있는 쪽보다 채워진 쪽을 남긴다 */
      if ((cur.timeSec === null || cur.timeSec === undefined) && r.timeSec !== null && r.timeSec !== undefined) {
        by[id] = r;
      }
    }
    (localItems || []).forEach(put);
    (incomingItems || []).forEach(put);
    var out = order.map(function (id) { return by[id]; });
    out.sort(function (a, b) {
      var ka = tsKey(a), kb = tsKey(b);
      if (ka < kb) return -1;
      if (ka > kb) return 1;
      return 0;
    });
    return out;
  }

  /* ---------------- 요청 만들기 ---------------- */
  function buildPullUrl(url, pin) {
    var u = normalizeUrl(url);
    return u + (u.indexOf('?') >= 0 ? '&' : '?') + 'action=pull&pin=' + encodeURIComponent(String(pin == null ? '' : pin));
  }

  function buildUpsertBody(pin, items, deleted, nowIso) {
    return JSON.stringify({
      action: 'upsert',
      pin: String(pin == null ? '' : pin),
      app: APP,
      updatedAt: nowIso || new Date().toISOString(),
      items: (items || []).slice(-1000),
      deleted: (deleted || []).slice(-500)
    });
  }

  function parseJson(text) {
    var s = String(text == null ? '' : text).replace(/^\uFEFF/, '').trim();
    if (!s || s.charAt(0) !== '{') return null;
    try {
      var d = JSON.parse(s);
      return (d && typeof d === 'object') ? d : null;
    } catch (e) { return null; }
  }

  /* 앱스 스크립트가 CORS를 막는 경우가 있어, 안 되면 JSONP로 한 번 더 시도한다 */
  var seq = 0;
  function jsonp(url, ms) {
    return new Promise(function (resolve, reject) {
      if (typeof document === 'undefined') { reject(new Error('nodoc')); return; }
      var name = '__mathSyncCb' + (++seq);
      var s = document.createElement('script');
      var done = false;
      var timer = setTimeout(function () { finish(new Error('timeout')); }, ms || 15000);
      function finish(err, data) {
        if (done) return;
        done = true;
        clearTimeout(timer);
        try { delete window[name]; } catch (e) { window[name] = undefined; }
        if (s.parentNode) s.parentNode.removeChild(s);
        if (err) reject(err); else resolve(data);
      }
      window[name] = function (data) { finish(null, data); };
      s.onerror = function () { finish(new Error('jsonp')); };
      s.src = url + (url.indexOf('?') >= 0 ? '&' : '?') + 'callback=' + name;
      document.head.appendChild(s);
    });
  }

  function getJson(url, ms) {
    return new Promise(function (resolve, reject) {
      if (typeof fetch !== 'function') { reject(new Error('nofetch')); return; }
      var ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
      var timer = setTimeout(function () { if (ctrl) ctrl.abort(); reject(new Error('timeout')); }, ms || 12000);
      fetch(url, { method: 'GET', redirect: 'follow', cache: 'no-store', signal: ctrl ? ctrl.signal : undefined })
        .then(function (res) { return res.text(); })
        .then(function (text) {
          clearTimeout(timer);
          var d = parseJson(text);
          if (!d) reject(new Error('json')); else resolve(d);
        })
        .catch(function (e) { clearTimeout(timer); reject(e); });
    });
  }

  function pull(url, pin) {
    var u = buildPullUrl(url, pin);
    return getJson(u).catch(function () { return jsonp(buildPullUrl(url, pin)); })
      .then(function (d) {
        if (!d) return { ok: false, code: 'json', error: '시트가 보낸 답을 읽지 못했어요' };
        if (!d.ok) return { ok: false, code: d.code || 'error', error: d.error || '' };
        return {
          ok: true,
          updatedAt: String(d.updatedAt || ''),
          items: (d.items && d.items.length !== undefined) ? d.items : [],
          deleted: (d.deleted && d.deleted.length !== undefined) ? d.deleted : [],
          empty: !d.hasData
        };
      });
  }

  /* text/plain 으로 보내면 사전 요청(preflight)이 없어 앱스 스크립트로 바로 간다.
     답을 읽지 못해도(CORS) 보낸 것은 시트에 저장된다 → 뒤에 pull로 확인한다. */
  function post(url, body, ms) {
    return new Promise(function (resolve, reject) {
      if (typeof fetch !== 'function') { reject(new Error('nofetch')); return; }
      var ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
      var timer = setTimeout(function () { if (ctrl) ctrl.abort(); reject(new Error('timeout')); }, ms || 20000);
      fetch(normalizeUrl(url), {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: body,
        redirect: 'follow',
        cache: 'no-store',
        signal: ctrl ? ctrl.signal : undefined
      }).then(function (res) { return res.text(); })
        .then(function (text) {
          clearTimeout(timer);
          var d = parseJson(text);
          resolve({ ok: !!d && !!d.ok, data: d, unreadable: !d });
        })
        .catch(function (e) { clearTimeout(timer); reject(e); });
    });
  }

  function errorText(code, message) {
    if (code === 'pin') return '동기화 암호가 맞지 않아요 (시트 SYNC_PIN 값 확인)';
    if (code === 'setup') return '시트 코드 맨 위 SYNC_PIN 에 암호를 먼저 적어 주세요';
    if (code === 'action') return '시트 코드가 예전 버전이에요. 새 코드를 다시 붙여 넣어 주세요';
    return message ? String(message).slice(0, 80) : '구글 시트에 연결하지 못했어요';
  }

  return {
    APP: APP,
    cfg: cfg,
    saveCfg: saveCfg,
    clearCfg: clearCfg,
    ready: ready,
    normalizeUrl: normalizeUrl,
    parseSyncParams: parseSyncParams,
    deletedIds: deletedIds,
    markDeleted: markDeleted,
    mergeDeleted: mergeDeleted,
    mergeRecords: mergeRecords,
    buildPullUrl: buildPullUrl,
    buildUpsertBody: buildUpsertBody,
    parseJson: parseJson,
    pull: pull,
    post: post,
    errorText: errorText
  };
})();
if (typeof module !== 'undefined') module.exports = Sync;
