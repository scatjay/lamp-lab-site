/* 共用層：Google 登入 → 白名單 → 資料。localhost 加 ?mock=1 用本機假資料（不連網）。
   研究內容、白名單、管理者名單都在資料庫，這份公開程式不含。 */
(function () {
  var CFG = { apiKey: "AIzaSyBwPR0oE5VK0eBlqq8JY1B56UXy3R9cyng", authDomain: "gen-lang-client-0929530380.firebaseapp.com", databaseURL: "https://gen-lang-client-0929530380-default-rtdb.asia-southeast1.firebasedatabase.app", projectId: "gen-lang-client-0929530380" };
  var MOCK = /[?&]mock=1/.test(location.search) && /^(localhost|127\.0\.0\.1)$/.test(location.hostname), db, auth, D = {};
  function ek(e) { return String(e || '').toLowerCase().replace(/\./g, ','); }
  if (MOCK) {
    var K = 'lampmock', ls = function () { try { return JSON.parse(localStorage.getItem(K) || '{}'); } catch (e) { return {}; } }, subs = [];
    var at = function (p) { var n = ls(); p.split('/').some(function (k) { n = n && typeof n === 'object' ? n[k] : undefined; return n === undefined; }); return n === undefined ? null : n; };
    D.get = function (p) { return Promise.resolve(at(p)); };
    D.set = function (p, v) {
      var t = ls(), a = p.split('/'), n = t; a.slice(0, -1).forEach(function (k) { if (!n[k] || typeof n[k] !== 'object') n[k] = {}; n = n[k]; });
      if (v === null) delete n[a[a.length - 1]]; else n[a[a.length - 1]] = JSON.parse(JSON.stringify(v));
      localStorage.setItem(K, JSON.stringify(t)); subs.forEach(function (s) { s.f(at(s.p)); });
      var m = /^lamp\/q\/([^/]+)\/([^/]+)$/.exec(p);
      if (m) setTimeout(function () { var q = JSON.parse(v); D.set('lamp/a/' + m[1] + '/' + m[2], q.k === 'img' ? { img: 'data:image/svg+xml;base64,' + btoa('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 4 4"><rect width="4" height="4" fill="#e8b25a"/></svg>'), t: Date.now() } : { text: '（模擬教練）你說的這盞燈，晚上誰會開它？', t: Date.now() }); }, 500);
      return Promise.resolve();
    };
    D.on = function (p, f) { subs.push({ p: p, f: f }); f(at(p)); };
  } else {
    D.get = function (p) { return db.ref(p).once('value').then(function (s) { return s.val(); }); };
    D.set = function (p, v) { return db.ref(p).set(v); };
    D.on = function (p, f) { db.ref(p).on('value', function (s) { f(s.val()); }); };
  }
  function start(h) {
    function go(email) {
      Promise.all([D.get('lamp/_wl/' + ek(email)), D.get('lamp/_admin/' + ek(email))]).then(function (r) {
        if (!r[0] && r[1] !== true) return h.denied(email);
        h.ready({ email: email, code: r[0] || null, admin: r[1] === true });
      }).catch(function (e) { h.error('讀取白名單失敗：' + (e.code || e.message)); });
    }
    if (MOCK) { var m = location.search.match(/[?&]as=([^&]+)/); return m ? go(decodeURIComponent(m[1])) : h.out(); }
    firebase.initializeApp(CFG); auth = firebase.auth(); db = firebase.database();
    auth.getRedirectResult().catch(function (e) { h.error('登入沒有完成：' + e.code); });
    auth.onAuthStateChanged(function (u) { if (!u) return h.out(); if (u.isAnonymous || !u.email) { auth.signOut(); return; } go(u.email.toLowerCase()); });
  }
  function signIn() {
    if (MOCK) return Promise.resolve();
    var p = new firebase.auth.GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' });
    return auth.signInWithPopup(p).catch(function (e) { if (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment') return auth.signInWithRedirect(p); throw e; });
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  /* 【…】＝還沒定的內容，一律標色 */
  function txt(s) { return esc(s).replace(/【([^】]*)】/g, '<mark>【$1】</mark>').replace(/\n/g, '<br>'); }
  function gate(root, h) {
    start({
      out: function () { root.innerHTML = '<div class="card"><h1>' + esc(h.title) + '</h1><p>請用已登記的 Google 帳號登入。</p><button class="main" id="in">用 Google 登入</button><div id="err"></div></div>'; document.getElementById('in').onclick = function () { signIn().catch(function (e) { document.getElementById('err').innerHTML = '<div class="msg bad">登入沒有成功：' + esc(e.code || e.message) + '</div>'; }); }; },
      denied: function (e) { root.innerHTML = '<div class="card"><h2>這個帳號還沒開放</h2><p>' + esc(e) + ' 不在名單內，請告訴老師你要用的 Google 帳號。</p><button id="o">換一個帳號</button></div>'; document.getElementById('o').onclick = LAMP.signOut; },
      error: function (m) { root.innerHTML = '<div class="card"><div class="msg bad">' + esc(m) + '</div><button id="o">重新登入</button></div>'; document.getElementById('o').onclick = LAMP.signOut; },
      ready: h.ready
    });
  }
  function qtext(x) { if (!x) return '已送出，正在排隊…'; return x.pos ? '排隊第 ' + x.pos + ' 位，約 ' + (x.eta < 60 ? x.eta + ' 秒' : Math.ceil(x.eta / 60) + ' 分鐘') : '正在畫，約 ' + x.eta + ' 秒'; }
  window.LAMP = { qtext: qtext, D: D, gate: gate, ek: ek, esc: esc, txt: txt, mock: MOCK, signOut: function () { if (MOCK) location.search = '?mock=1'; else auth.signOut().then(function () { location.reload(); }); } };
})();
