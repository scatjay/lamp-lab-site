(function () {
  var A = document.getElementById('app'), D = LAMP.D, esc = LAMP.esc, txt = LAMP.txt, me, C, cfg, code, S = {}, cons, cur = 0, tick, coachOn, qa = {}, steps = [], turns = [], onImg = null;
  function j(s) { try { return JSON.parse(s); } catch (e) { return null; } }
  function em(e) { return e.code || e.message; }
  LAMP.gate(A, { title: '燈具設計學習單', ready: function (u) {
    me = u; code = u.code; document.getElementById('who').textContent = u.email + (code ? '・' + code : '');
    var o = document.getElementById('out'); o.hidden = false; o.onclick = LAMP.signOut; document.getElementById('adm').hidden = !u.admin;
    if (!code) { A.innerHTML = '<div class="card"><p>你是後台管理者，沒有學習單編號。</p><a class="btn main" href="admin.html">開後台</a></div>'; return; }
    Promise.all([D.get('lamp/cfg'), D.get('lamp/u/' + code), D.get('lamp/consent/' + code), D.get('lamp/grp/' + code)]).then(function (r) {
      cfg = r[0] || {}; C = j(cfg.content) || {}; var u0 = r[1] || {}; Object.keys(u0).forEach(function (k) { S[k] = j(u0[k]); }); cons = r[2];
      var g = r[3] || cfg.coach || 'on'; coachOn = g !== 'none' && g !== 'off'; D.on('lamp/a/' + code, function (v) { qa = v || {}; if (onImg) onImg(); drawCoach(); }); boot(); live();
    }).catch(function (e) { A.innerHTML = '<div class="msg bad">讀取失敗：' + esc(em(e)) + '</div>'; });
  } });
  function boot() {
    if (!cfg.open && !me.admin) { A.innerHTML = '<div class="card"><h2>還沒開放</h2><p>實驗時間到了老師會打開。</p></div>'; return; }
    if (cons && cons.withdrawn) { A.innerHTML = '<div class="card"><h2>你已退出這次研究</h2><p>不會再收集你的資料。' + txt(C.withdrawNote || '') + '</p></div>'; return; }
    mkSteps();
    for (cur = 0; cur < steps.length - 1 && fin(steps[cur]); cur++);
    if (coachOn) mkCoach(); show();
  }
  function mkSteps() {
    steps = [{ k: 'consent', t: '說明與同意書', f: vConsent }].concat((C.steps || []).map(function (s) { return { k: s.k, t: s.t, s: s, f: VIEW[s.type] }; })).concat([{ k: 'end', t: '完成', f: vEnd }]).filter(function (s) { return s.f; });
  }
  function fin(st) { return st.k === 'consent' ? !!(cons && cons.agree) : st.k !== 'end' && !!(S[st.k] && S[st.k].done); }
  /* 會議模式：管理者開著時，內容一改畫面就更新並標出改了哪裡；學生填寫中不會被打斷 */
  var LIVE = /[?&]live=1/.test(location.search);
  function live() {
    D.on('lamp/cfg', function (v) {
      if (!v) return; var n = j(v.content); if (!me.admin) return; cfg = v; if (!n || JSON.stringify(n) === JSON.stringify(C)) return bar();
      C = n; if (!steps.length) return; var k = steps[cur].k;
      var lg = (n.log || []).slice(-1)[0] || {}, own = function (e) { return [].map.call(e.childNodes, function (x) { return x.nodeType === 3 ? x.data.trim() : ''; }).join('|'); }, old = {}; document.querySelectorAll('#v *').forEach(function (e) { old[own(e)] = 1; });
      mkSteps(); var w = LIVE && lg.go ? lg.go : k, f; cur = 0; steps.forEach(function (s, i) { if (s.k === w) cur = i; }); show(); bar(1);
      if (w === k) { document.querySelectorAll('#v *').forEach(function (e) { if (/[^|]/.test(own(e)) && !old[own(e)] && !e.closest('.timer')) { e.classList.add('fresh'); f = f || e; } }); if (f) f.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
    });
  }
  function bar(hot) { if (!me.admin || !LIVE) return; var b = document.getElementById('lbar'); if (!b) { b = document.createElement('div'); b.id = 'lbar'; document.body.appendChild(b); } b.className = hot ? 'hot' : ''; b.innerHTML = '<b>🛠 會議中即時修改</b>' + ((C.log || []).slice(-4).reverse().map(function (x) { return '<span>' + esc(x.t) + '　' + esc(x.w) + '</span>'; }).join('') || '<span>還沒有修改</span>'); }
  function reach(i) { if (LIVE && me.admin) return true; for (var n = 0; n < i; n++) if (!fin(steps[n])) return false; return true; }
  function save(k, v) { S[k] = v; v.t = Date.now(); return D.set('lamp/u/' + code + '/' + k, JSON.stringify(v)); }
  function ev(n, x) { if (cons && cons.agree) D.set('lamp/ev/' + code + '/' + Date.now() + '_' + Math.floor(Math.random() * 1e4), JSON.stringify({ n: n, s: steps[cur].k, x: x || '' })).catch(function () {}); }
  function show() {
    clearInterval(tick); onImg = null; var st = steps[cur];
    A.innerHTML = (cfg.approved ? '' : '<div class="draft">🧪 試用版：同意書與內容還沒核准，現在不能收正式資料。</div>') + '<nav class="steps" aria-label="步驟">' + steps.map(function (s, i) { return '<button data-i="' + i + '" class="' + (i === cur ? 'cur' : fin(s) ? 'fin' : '') + '" ' + (reach(i) ? '' : 'disabled') + '>' + (fin(s) ? '✓ ' : '') + esc(s.t) + '</button>'; }).join('') + '</nav><div id="v"></div>';
    A.querySelectorAll('nav button').forEach(function (b) { b.onclick = function () { cur = +b.dataset.i; show(); }; }); st.f(document.getElementById('v'), st); window.scrollTo(0, 0);
  }
  function next() { cur = Math.min(cur + 1, steps.length - 1); ev('enter', steps[cur].k); show(); }
  function fail(v, m) { v.querySelector('.err').innerHTML = '<div class="msg bad" role="alert">' + esc(m) + '</div>'; }
  function timer(v, st) {
    if (!st.s.min) return; var el = document.createElement('div'), k = 'lamp_t_' + code + '_' + st.k, t0 = 0; el.className = 'timer'; v.prepend(el); try { t0 = +localStorage.getItem(k) || 0; } catch (e) {}
    function go() { t0 = Date.now(); try { localStorage.setItem(k, t0); } catch (e) {} ev('timer', st.s.min); }
    if (!t0 && st.s.auto) go();   // 這一步設成自動：一進來就開始倒數
    function draw() {
      if (!t0) { el.innerHTML = '<span>這一步約 ' + st.s.min + ' 分鐘</span><button class="main">開始計時</button>'; el.querySelector('button').onclick = function () { t0 = Date.now(); try { localStorage.setItem(k, t0); } catch (e) {} ev('timer', st.s.min); tick = setInterval(draw, 500); draw(); }; return; }
      var l = st.s.min * 60 - Math.floor((Date.now() - t0) / 1000), lk = st.s.lock && !(S[st.k] || {}).done, g = v.querySelector('.go'); el.innerHTML = l > 0 ? '剩下 <b>' + Math.floor(l / 60) + ':' + ('0' + l % 60).slice(-2) + '</b>' + (lk ? '<span>至少玩滿 ' + st.s.min + ' 分鐘，才能按下一步</span>' : '') : lk ? '<b>✓ 可以按下一步了</b><span>想多玩一下也可以</span>' : '<b>⏰ 時間到</b><span>請收尾，進到下一步</span>'; if (lk && g && !me.admin) g.disabled = l > 0;
    }
    draw(); if (t0) tick = setInterval(draw, 500);
  }
  function vConsent(v) {
    var c = C.consent || { sections: [], checks: [] }, ro = cons && cons.agree;
    v.innerHTML = '<div class="card"><h1>' + txt(c.title) + '</h1>' + (c.meta || []).map(function (m) { return '<p class="small">' + txt(m[0]) + '：' + txt(m[1]) + '</p>'; }).join('') + '</div>' + c.sections.map(function (s, i) { return '<div class="card"><h2>' + (i + 1) + '. ' + txt(s.h) + '</h2>' + (s.p || []).map(function (p) { return '<p>' + txt(p) + '</p>'; }).join('') + (s.ul ? '<ul>' + s.ul.map(function (x) { return '<li>' + txt(x) + '</li>'; }).join('') + '</ul>' : '') + '</div>'; }).join('') +
      (ro ? '<div class="card"><div class="msg ok">你已同意（版本 ' + esc(cons.ver) + '，' + new Date(cons.t).toLocaleString('zh-TW') + '）</div><div class="row"><button class="main" id="n">繼續</button><button id="w">我要退出研究</button></div><div class="err"></div></div>'
        : '<div class="card"><h2>我的決定</h2>' + c.checks.map(function (x) { return '<p><label><input type="checkbox" class="ck"> ' + txt(x) + '</label></p>'; }).join('') + '<p><label>簽名（打全名）<input type="text" id="nm" maxlength="30" autocomplete="name"></label></p><div class="row"><button class="main" id="y">我同意參加</button><button id="no">我不參加</button></div><div class="err"></div></div>');
    if (ro) {
      v.querySelector('#n').onclick = next; var w = v.querySelector('#w'), armed = false;
      w.onclick = function () { if (!armed) { armed = true; w.textContent = '再按一次，確定退出'; setTimeout(function () { armed = false; w.textContent = '我要退出研究'; }, 6000); return; } D.set('lamp/consent/' + code + '/withdrawn', Date.now()).then(function () { cons.withdrawn = 1; boot(); }).catch(function (e) { fail(v, '沒有成功：' + em(e)); }); };
      return;
    }
    v.querySelector('#no').onclick = function () { v.innerHTML = '<div class="card"><h2>謝謝你看完</h2><p>' + txt(c.decline || '不參加不會有任何影響，也沒有留下任何資料。可以直接關掉這一頁。') + '</p></div>'; };
    v.querySelector('#y').onclick = function () {
      var b = this, n = v.querySelector('#nm').value.trim(); if ([].some.call(v.querySelectorAll('.ck'), function (x) { return !x.checked; })) return fail(v, '還有沒勾的項目。'); if (n.length < 2) return fail(v, '請打上你的全名。');
      b.disabled = true; var o = { agree: true, name: n, ver: c.ver || 'draft', t: Date.now() };
      D.set('lamp/consent/' + code, o).then(function () { cons = o; next(); }).catch(function (e) { b.disabled = false; fail(v, '沒有存成功：' + em(e)); });
    };
  }
  function head(st) { return '<h1>' + txt(st.s.title || st.t) + '</h1>' + (st.s.intro || []).map(function (p) { return '<p>' + txt(p) + '</p>'; }).join('') + (st.s.task ? '<p><b>任務：</b>' + txt(st.s.task) + '</p>' : '') + (st.s.link ? '<p><a class="btn" target="_blank" rel="noopener" href="' + esc(st.s.link[1]) + '">' + esc(st.s.link[0]) + '</a></p>' : ''); }
  var foot = '<div class="row"><button class="main go">存好，下一步</button></div><div class="err"></div>';
  function fnext(v, st, get) { v.querySelector('.go').onclick = function () { var b = this, x; try { x = get(); } catch (m) { return fail(v, typeof m === 'string' ? m : em(m)); } b.disabled = true; x.done = true; save(st.k, x).then(next).catch(function (e) { b.disabled = false; fail(v, '沒有存成功：' + em(e)); }); }; }
  function plain(v, st, mid) { v.innerHTML = '<div class="card">' + head(st) + mid + foot + '</div>'; timer(v, st); }
  /* 影片要看完（實際播放累計 ≥ 90%）才能按下一步；快轉跳過的秒數不算。影片打不開（15 秒內沒有任何訊號）改成滿 min 分鐘放行 */
  function watch(v, st) {
    var fr = [].slice.call(v.querySelectorAll('[data-vid]')), g = v.querySelector('.go'), p = document.createElement('p'), born = Date.now(), key = 'lamp_w_' + code + '_' + st.k, W = {}, sig = false;
    try { W = JSON.parse(localStorage.getItem(key)) || {}; } catch (e) {}
    p.className = 'small'; p.setAttribute('role', 'status'); g.parentNode.after(p);
    function add(id, t, d) { var o = W[id] = W[id] || { s: 0, d: 0 }; sig = true; if (d > 0) o.d = d; if (o.l !== undefined) { var x = t - o.l; if (x > 0 && x < 4) o.s += x; } o.l = t; }
    function msg(e) { if (!document.contains(v)) return off(); var m = e.data, f = fr.filter(function (x) { return x.contentWindow === e.source; })[0]; if (!f || !/youtube/.test(e.origin)) return; try { m = typeof m === 'string' ? JSON.parse(m) : m; } catch (x) { return; } if (m && m.info && typeof m.info === 'object') { if (m.info.duration) (W[f.dataset.vid] = W[f.dataset.vid] || { s: 0, d: 0 }).d = m.info.duration; if (typeof m.info.currentTime === 'number') add(f.dataset.vid, m.info.currentTime, m.info.duration); } }
    function off() { window.removeEventListener('message', msg); clearInterval(h); }
    function ask1(f) { try { f.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: f.dataset.vid, channel: 'widget' }), '*'); } catch (e) {} }
    fr.forEach(function (f) { delete (W[f.dataset.vid] || {}).l; if (f.tagName === 'VIDEO') { f.addEventListener('timeupdate', function () { add('mp4', f.currentTime, f.duration); }); f.addEventListener('loadedmetadata', function () { sig = true; (W.mp4 = W.mp4 || { s: 0, d: 0 }).d = f.duration; }); } else f.addEventListener('load', function () { ask1(f); }); });
    window.addEventListener('message', msg);
    function draw() {
      if (!document.contains(v) || !document.contains(p)) return off();
      fr.forEach(function (f) { if (f.tagName !== 'VIDEO' && !W[f.dataset.vid]) ask1(f); });
      try { localStorage.setItem(key, JSON.stringify(W)); } catch (e) {}
      var left = fr.filter(function (f) { var o = W[f.dataset.vid]; return !(o && o.d > 0 && o.s >= o.d * .9); }), dead = !sig && Date.now() - born > Math.max(15, (st.s.min || 3) * 60) * 1000, ok = (S[st.k] || {}).done || !left.length || dead || !fr.length;
      if (!me.admin) g.disabled = !ok;
      p.textContent = ok ? '✓ 影片看完了，可以按下一步。' : '要把影片看完才能按下一步：' + fr.map(function (f, i) { var o = W[f.dataset.vid]; return (fr.length > 1 ? '第 ' + (i + 1) + ' 支 ' : '已看 ') + (o && o.d ? Math.min(100, Math.floor(o.s / o.d / .9 * 100)) + '%' : '還沒播'); }).join('，') + '（快轉跳過的不算）' + (me.admin ? '　※管理者不鎖' : '');
    }
    var subs = null; fetch('media/subs_zh.json').then(function (r) { return r.json(); }).then(function (x) { subs = x; }).catch(function () {});
    var h2 = setInterval(function () { if (!document.contains(v)) return clearInterval(h2); if (subs) fr.forEach(function (f) { var b = v.querySelector('[data-sub="' + f.dataset.vid + '"]'), L = subs[f.dataset.vid], t = (W[f.dataset.vid] || {}).l; if (!b || !L) return; var c = L.filter(function (x) { return t >= x[0] && t < x[1] + .3; }).pop(); b.textContent = c ? c[2] : ''; b.hidden = false; }); }, 200);
    var h = setInterval(draw, 1000); draw();
  }
  /* 學習單裡的 AI 對話（st.s.chat）：同一步驟的對話接續；onPick(第幾個, 文字, 你問的話) 有給就出現「放到概念」鈕 */
  function chat(v, box, st, onPick) {
    var L = [], key = 'x';
    box.innerHTML = '<section class="mix chat"><h3>💬 AI 對話（Gemini）</h3><div class="log" aria-live="polite"></div><div class="in"><textarea maxlength="1500" placeholder="想問什麼就打在這裡，可以一直追問、請它改" aria-label="問 AI"></textarea><button class="main" type="button">送出</button></div><div class="err1"></div></section>';
    var log = box.querySelector('.log'), t = box.querySelector('textarea'), b = box.querySelector('.in button'), er = box.querySelector('.err1');
    function draw() {
      if (!document.contains(box)) return; var wait = L.length && !qa[L[L.length - 1].id], k = L.map(function (q) { return q.id + (qa[q.id] ? 1 : 0); }).join();
      b.disabled = !!wait; b.textContent = wait ? '想一下…' : '送出'; if (k === key) return; key = k;
      log.innerHTML = L.length ? L.map(function (q) { var a = qa[q.id]; return '<div class="bub me">' + esc(q.m) + '</div><div class="bub ai">' + esc(a ? (a.text || a.err) : '想一下…') + (a && a.text && onPick ? '<div class="row">' + [1, 2, 3].map(function (i) { return '<button type="button" data-p="' + i + '" data-id="' + q.id + '">放到概念 ' + i + '</button>'; }).join('') + '</div>' : '') + '</div>'; }).join('') : '<div class="bub ai">從這裡開始。想到什麼就問什麼，回答不滿意就請我改。請不要輸入自己或別人的姓名、電話。</div>';
      log.querySelectorAll('[data-p]').forEach(function (x) { x.onclick = function () { var q = L.filter(function (y) { return y.id === x.dataset.id; })[0]; onPick(+x.dataset.p - 1, qa[q.id].text, q.m); x.textContent = '✓ 已放到概念 ' + x.dataset.p; }; }); log.scrollTop = log.scrollHeight;
    }
    function send() {
      var m = t.value.trim(); if (!m || b.disabled) return; if (!(cons && cons.agree)) { er.innerHTML = '<div class="msg bad">請先完成說明與同意書。</div>'; return; }
      er.innerHTML = ''; b.disabled = true; var o = { k: 'chat', s: st.k, m: m }; ask(o).then(function (id) { o.id = id; L.push(o); t.value = ''; draw(); }).catch(function (e) { b.disabled = false; er.innerHTML = '<div class="msg bad" role="alert">送不出去：' + esc(em(e)) + '</div>'; });
    }
    b.onclick = send; t.onkeydown = function (e) { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(); } };
    t.oninput = function (e) { e.stopPropagation(); };
    D.get('lamp/q/' + code).then(function (q) { q = q || {}; L = Object.keys(q).sort().map(function (id) { var x = j(q[id]) || {}; x.id = id; return x; }).filter(function (x) { return x.k === 'chat' && x.s === st.k; }); key = 'x'; draw(); });
    onImg = draw; draw();
  }
  var VIEW = {
    form: function (v, st) {
      var d = S[st.k] || {}; plain(v, st, st.s.q.map(function (q) { return '<div class="q" role="radiogroup"><b>' + txt(q.q) + '</b>' + q.o.map(function (o) { return '<div><label><input type="radio" name="' + q.k + '" value="' + esc(o) + '" ' + (d[q.k] === o ? 'checked' : '') + '> ' + txt(o) + '</label></div>'; }).join('') + '</div>'; }).join(''));
      fnext(v, st, function () { var x = {}; st.s.q.forEach(function (q) { var c = v.querySelector('[name="' + q.k + '"]:checked'); if (!c) throw '還有題目沒選。'; x[q.k] = c.value; }); return x; });
    },
    note: function (v, st) { plain(v, st, st.s.chat ? '<div class="cb"></div>' : ''); if (st.s.chat) chat(v, v.querySelector('.cb'), st); fnext(v, st, function () { return {}; }); },
    video: function (v, st) {
      plain(v, st, (st.s.videos || []).map(function (x) { return '<h3>' + txt(x.t) + '</h3><iframe class="video" loading="lazy" src="https://www.youtube-nocookie.com/embed/' + encodeURIComponent(x.id) + '?cc_load_policy=1&hl=zh-TW&enablejsapi=1&origin=' + encodeURIComponent(location.origin) + '" data-vid="' + esc(x.id) + '" title="' + esc(x.t) + '" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe><div class="sub" data-sub="' + esc(x.id) + '" aria-live="off"></div><p class="small"><a target="_blank" rel="noopener" href="https://www.youtube.com/watch?v=' + encodeURIComponent(x.id) + '">看不到影片就點這裡</a></p>'; }).join('') + (st.s.mp4 ? '<video class="video" data-vid="mp4" controls playsinline src="' + esc(st.s.mp4) + '"><track kind="subtitles" srclang="zh-Hant" label="中文" src="' + esc(st.s.vtt || '') + '" default></video>' : ''));
      fnext(v, st, function () { return {}; }); if (st.s.must) watch(v, st);
    },
    gallery: function (v, st) {
      var h = '<p class="small">讀取中…</p>'; plain(v, st, '<div class="imgs" id="gl">' + h + '</div><p class="small" id="gc"></p>');
      fetch('refs/refs.json?v=9').then(function (r) { return r.json(); }).then(function (L) { v.querySelector('#gl').innerHTML = L.map(function (x) { return '<figure><img loading="lazy" src="refs/' + esc(x.file) + '" alt="' + esc(x.name) + '"><figcaption><b>' + esc(x.name) + '</b><br>' + esc([x.type, x.light].filter(Boolean).join('・')) + (x.note ? '<br>' + esc(x.note) : '') + '<br><span class="small">' + esc(x.credit) + '・<a target="_blank" rel="noopener" href="' + esc(x.source) + '">' + esc(x.license) + '</a></span></figcaption></figure>'; }).join(''); }).catch(function () { v.querySelector('#gl').innerHTML = '<p>參考圖還沒放上來。</p>'; });
      fnext(v, st, function () { return {}; });
    },
    texts: function (v, st) {
      var d = S[st.k] || { a: ['', '', ''], pick: 0 }, to;
      plain(v, st, (st.s.chat ? '<div class="cb"></div>' : '') + '<p><label>你用的提示詞（貼最後一次的）<textarea id="pr" maxlength="2000">' + esc(d.pr || '') + '</textarea></label></p>' + [0, 1, 2].map(function (i) { return '<div class="q"><label><b>文本概念 ' + (i + 1) + (i ? '（選填）' : '') + '</b><textarea class="tx" maxlength="4000" placeholder="把生成的文字貼在這裡">' + esc(d.a[i] || '') + '</textarea></label><label><input type="radio" name="pk" value="' + i + '" ' + (d.pick === i ? 'checked' : '') + '> 這篇最滿意</label></div>'; }).join(''));
      function get() { return { pr: v.querySelector('#pr').value, a: [].map.call(v.querySelectorAll('.tx'), function (t) { return t.value; }), pick: +((v.querySelector('[name=pk]:checked') || {}).value || 0) }; }
      if (st.s.chat) chat(v, v.querySelector('.cb'), st, function (i, text, m) { v.querySelectorAll('.tx')[i].value = text.slice(0, 4000); v.querySelector('#pr').value = m; v.querySelectorAll('[name=pk]')[i].checked = true; v.oninput(); });
      v.oninput = function () { clearTimeout(to); to = setTimeout(function () { var x = get(); x.done = !!d.done; save(st.k, x); }, 1500); };
      fnext(v, st, function () { clearTimeout(to); var x = get(); if (!x.pr.trim()) throw '請貼上你的提示詞。'; if (!(x.a[x.pick] || '').trim()) throw '選為最滿意的那篇還是空的。'; return x; });
    },
    images: function (v, st) { LAMP_IMAGES({ C: C, cfg: cfg, S: S, code: code, plain: plain, fnext: fnext, save: save, ev: ev, ask: ask, qa: function () { return qa; }, onImg: function (f) { onImg = f; } }, v, st); },
    sheet: function (v, st) {
      var d = S[st.k] || {}, pick = (S[st.s.from] || {}).pick, src = qa[pick] && qa[pick].img, busy = false;
      plain(v, st, '<div class="duel"><section class="mix"><h3>📐 透視圖</h3><p class="small">白底、一盞燈、斜上方看。看得清楚造型和材質。</p><button class="main" data-g="persp">用選定的燈生成</button><div data-o="persp"></div></section><section class="mix"><h3>📏 三視圖</h3><p class="small">正視、側視、俯視加斜角。要先有透視圖。</p><button class="main" data-g="three">用透視圖生成</button><div data-o="three"></div></section></div><section class="mix"><h3>你選定的燈</h3>' + (src ? '<img alt="選定的燈" src="' + esc(src) + '" style="width:220px;max-width:100%;border-radius:8px">' : '還沒有選定的圖') + '</section><div class="quota" id="left"></div><div class="err0"></div><p><a class="btn" target="_blank" rel="noopener" href="sheets.html">看圖面範例</a></p>');
      function last(q, mode, okOnly) { return Object.keys(q).sort().reverse().filter(function (id) { var x = j(q[id]) || {}; return x.mode === mode && (!okOnly || (qa[id] && qa[id].img)); })[0]; }
      function draw() {
        if (!v.querySelector('[data-g]')) return;
        D.get('lamp/q/' + code).then(function (q) {
          q = q || {}; var ok = {}; if (!v.querySelector('[data-g]')) return;
          ['persp', 'three'].forEach(function (m) { var id = last(q, m), a = id && qa[id], w = id && !a && Date.now() - (+id.split('_')[0]) < 900000, good = last(q, m, true), o = v.querySelector('[data-o=' + m + ']'), b = v.querySelector('[data-g=' + m + ']'); ok[m] = good; o.innerHTML = (w ? '<p>💡 <span class="qs">' + LAMP.qtext(v._q) + '</span></p>' : a && a.err ? '<div class="msg bad">' + esc(a.err) + '</div>' : '') + (good ? '<img alt="" src="' + esc(qa[good].img) + '" style="width:100%;margin-top:10px;border-radius:8px;background:#fff">' : ''); b.disabled = busy || w || (m === 'persp' ? !src : !ok.persp); b.textContent = good ? '再生成一次' : m === 'persp' ? '用選定的燈生成' : '用透視圖生成'; b.onclick = function () { busy = true; b.disabled = true; ask({ k: 'img', s: st.k, mode: m, ref: m === 'persp' ? pick : ok.persp, m: (S[st.s.from] || {}).pr || '燈具' }).then(function () { busy = false; draw(); }).catch(function (e) { busy = false; b.disabled = false; v.querySelector('.err0').innerHTML = '<div class="msg bad">送不出去：' + esc(em(e)) + '</div>'; }); }; });
        });
        Promise.all([D.get('lamp/usage/' + code), D.get('lamp/extra/' + code)]).then(function (r) { var u = r[0] || {}, x = r[1] || {}, e = v.querySelector('#left'); if (e) e.innerHTML = '<span>全部還可以生 <b>' + Math.max(0, (cfg.totalImg || 20) + (x.total || 0) - (u.img || 0)) + '</b> 張</span>'; });
      }
      D.on('lamp/usage/' + code + '/q', function (x) { v._q = x; v.querySelectorAll('.qs').forEach(function (e) { e.textContent = LAMP.qtext(x); }); });
      onImg = draw; draw(); fnext(v, st, function () { return {}; });
    },
    scale: function (v, st) {
      var d = S[st.k] || {}, ar = C.arcs, ue = C.ueq, part = 'a', to;
      var g = []; ar.items.forEach(function (q) { var z = g[g.length - 1]; if (!z || z.d !== q.d) g.push(z = { d: q.d, q: [] }); z.q.push(q); });
      var arcs = '<div data-p="a"><h2>' + txt(ar.title) + '</h2>' + g.map(function (z, zi) { return '<section class="zone z' + (zi + 1) + '"><h3>' + esc(z.d) + '<span>' + z.q.length + ' 題</span></h3><div class="in">' + z.q.map(function (q) { var k = 'a' + q.n; return '<div class="q" data-k="' + k + '"><div>' + txt(q.q) + '</div><div class="scale s5" role="radiogroup">' + ar.labels.map(function (l, i) { return '<label><input type="radio" name="' + k + '" value="' + (i + 1) + '" ' + (d[k] === i + 1 ? 'checked' : '') + '>' + (i + 1) + '<span>' + esc(l) + '</span></label>'; }).join('') + '</div></div>'; }).join('') + '</div></section>'; }).join('') + '</div>';
      var ueq = '<div data-p="u" hidden><h2>' + txt(ue.title) + '</h2><p>每題左右兩個相反的詞，選比較接近你感受的位置。0 是中間。</p>' + [0, 9, 18].map(function (from, zi) { var part2 = ue.items.slice(from, from + 9); return '<section class="zone z' + (5 + zi) + '"><h3>第 ' + (from + 1) + '–' + (from + part2.length) + ' 題<span>共 ' + ue.items.length + ' 題</span></h3><div class="in">' + part2.map(function (q, n) { var i = from + n, k = 'u' + (i + 1); return '<div class="q" data-k="' + k + '"><div class="poles"><span>' + txt(q[0]) + '</span><span>' + txt(q[1]) + '</span></div><div class="scale s7" role="radiogroup" aria-label="' + esc(q[0] + '到' + q[1]) + '">' + [-3, -2, -1, 0, 1, 2, 3].map(function (x) { return '<label><input type="radio" name="' + k + '" value="' + x + '" ' + (d[k] === x ? 'checked' : '') + '>' + x + '</label>'; }).join('') + '</div></div>'; }).join('') + '</div></section>'; }).join('') + '</div>';
      plain(v, st, '<p class="msg ok">題目裡的「此AI生成工具」＝ <b>' + txt(st.s.tool) + '</b></p><div class="tabs"><button data-t="a"></button><button data-t="u"></button></div>' + arcs + ueq);
      function get() { var x = {}; v.querySelectorAll('.q').forEach(function (q) { var c = q.querySelector(':checked'); if (c) x[q.dataset.k] = +c.value; }); return x; }
      function tabs() { var x = get(), na = ar.items.filter(function (q) { return x['a' + q.n] !== undefined; }).length, nu = ue.items.filter(function (q, i) { return x['u' + (i + 1)] !== undefined; }).length; v.querySelectorAll('.tabs button').forEach(function (b) { var a = b.dataset.t === 'a'; b.className = b.dataset.t === part ? 'on' : ''; b.innerHTML = (a ? '① ' + esc(ar.short) + '<small>' + na + '／' + ar.items.length : '② ' + esc(ue.short) + '<small>' + nu + '／' + ue.items.length) + ' 題已填</small>'; }); v.querySelectorAll('[data-p]').forEach(function (p) { p.hidden = p.dataset.p !== part; }); v.querySelector('.go').textContent = part === 'a' ? '到第二份量表' : '存好，下一步'; return { a: na === ar.items.length, u: nu === ue.items.length }; }
      function miss(p) { var x = get(), f = null, c = 0; v.querySelectorAll('[data-p=' + p + '] .q').forEach(function (q) { var m = x[q.dataset.k] === undefined; q.classList.toggle('miss', m); if (m) { c++; f = f || q; } }); if (f) { part = p; tabs(); f.scrollIntoView({ block: 'center' }); throw '還有 ' + c + ' 題沒填（左邊紅線的題目）。'; } }
      v.querySelectorAll('.tabs button').forEach(function (b) { b.onclick = function () { part = b.dataset.t; tabs(); }; }); tabs();
      v.onchange = function (e) { var q = e.target.closest('.q'); if (q) q.classList.remove('miss'); tabs(); clearTimeout(to); to = setTimeout(function () { var x = get(); x.done = !!d.done; save(st.k, x); }, 1500); };
      fnext(v, st, function () { miss('a'); if (part === 'a') { part = 'u'; tabs(); v.querySelector('.tabs').scrollIntoView(); throw '第一份填完了，接著填第二份。'; } clearTimeout(to); miss('u'); return get(); });
    }
  };
  function vEnd(v) { var h = 0, s = code + (cons && cons.t); for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; v.innerHTML = '<div class="card"><h1>完成了，謝謝你</h1><p>你的完成碼：<b style="font-size:24px">' + h.toString(36).toUpperCase().slice(-6) + '</b></p><p>' + txt(C.endNote || '') + '</p></div>'; }
  function ask(o) { var id = Date.now() + '_' + ('000000' + Math.floor(Math.random() * 1e6)).slice(-6); return D.set('lamp/q/' + code + '/' + id, JSON.stringify(o)).then(function () { return id; }); }
  function mkCoach() {
    if (document.getElementById('coach')) return; var d = document.createElement('div');
    d.innerHTML = '<button id="coachBtn" class="main">💬 問智慧教練</button><div id="coach" hidden><div class="log" aria-live="polite"></div><div class="in"><textarea maxlength="400" placeholder="說說你現在想到哪" aria-label="跟教練說"></textarea><button class="main">送出</button></div></div>';
    while (d.firstChild) document.body.appendChild(d.firstChild);
    var box = document.getElementById('coach'), t = box.querySelector('textarea'), b = box.querySelector('.in button');
    document.getElementById('coachBtn').onclick = function () { box.hidden = !box.hidden; if (!box.hidden) { drawCoach(); t.focus(); } };
    D.get('lamp/q/' + code).then(function (q) { q = q || {}; turns = Object.keys(q).sort().map(function (id) { var x = j(q[id]) || {}; x.id = id; return x; }).filter(function (x) { return x.k === 'coach'; }); drawCoach(); });
    function send() {
      var m = t.value.trim(); if (!m) return; if (!(cons && cons.agree)) { turns.push({ id: 'x', m: m, loc: '請先完成第一步的說明與同意書，再來找我。' }); t.value = ''; drawCoach(); return; }
      b.disabled = true; var o = { k: 'coach', s: steps[cur].k, m: m }; ask(o).then(function (id) { o.id = id; turns.push(o); t.value = ''; b.disabled = false; drawCoach(); }).catch(function (e) { b.disabled = false; turns.push({ id: 'x', m: m, loc: '送不出去：' + em(e) }); drawCoach(); });
    }
    b.onclick = send; t.onkeydown = function (e) { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(); } };
  }
  function drawCoach() { var l = document.querySelector('#coach .log'); if (!l) return; l.innerHTML = '<div class="bub ai">' + esc(C.coachHello || '我是智慧教練。我會問你問題，幫你把想法想清楚，但不會替你寫。') + '</div>' + turns.map(function (q) { var a = qa[q.id]; return '<div class="bub me">' + esc(q.m) + '</div><div class="bub ai">' + esc(q.loc || (a ? (a.text || a.err) : '想一下…')) + '</div>'; }).join(''); l.scrollTop = l.scrollHeight; }
})();
