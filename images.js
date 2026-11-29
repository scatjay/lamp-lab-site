/* 步驟三：互動生圖（調色盤 → 生圖 → 只改一件事 → PK 選一張） */
window.LAMP_IMAGES = function (ctx, v, st) {
  var C = ctx.C, cfg = ctx.cfg, S = ctx.S, code = ctx.code, D = LAMP.D, esc = LAMP.esc;
  function j(s) { try { return JSON.parse(s); } catch (e) { return null; } }
  function em(e) { return e.code || e.message; }
  var d = S[st.k] || {}, src = S[st.s.from], concept = src ? (src.a[src.pick] || '') : '', P = st.s.practice, busy = false, full = false, M = C.mixer || [], sel = d.sel || {}, last = '', list = [];
  var concepts = concept.split(/[。！？!?；;\n]+/).map(function (x) { return x.trim(); }).filter(function (x) { return x.length > 3; }).slice(0, 14);
  ctx.plain(v, st, '<div class="missions" id="ms"></div>' +
    (P || !concept ? '' : '<section class="mix"><h3>📝 你選的文本概念</h3><p class="small">點一句，就放進提示詞。</p><div class="chips">' + concepts.map(function (x) { return '<button type="button" class="ch" data-add="' + esc(x) + '">' + esc(x) + '</button>'; }).join('') + '</div></section>') +
    '<section class="mix"><h3>🧪 燈具調色盤 <button type="button" id="dice">🎲 幫我抽一組</button></h3>' + M.map(function (m, i) { return '<div class="mixrow m' + (i + 1) + '"><b>' + esc(m.n) + '</b><div class="chips">' + m.o.map(function (o) { return '<button type="button" class="ch" data-m="' + esc(m.n) + '" data-o="' + esc(o) + '">' + esc(o) + '</button>'; }).join('') + '</div></div>'; }).join('') + '</section>' +
    '<p><label><b>圖像提示詞</b>（可以自己改）<textarea id="pr" maxlength="1200">' + esc(d.pr || '') + '</textarea></label></p><div class="row"><label>比例 <select id="ar" style="width:auto">' + ['1:1', '4:3', '3:4', '16:9', '9:16'].map(function (x) { return '<option>' + x + '</option>'; }).join('') + '</select></label><button class="main" id="gen">✨ 生成一張</button>' + (P ? '' : '<button id="pk" hidden>🥊 兩張 PK</button>') + '</div><div class="quota" id="left"></div><div id="rq"></div><div class="err0"></div><div id="duel"></div><div id="tune"></div><div class="imgs" id="im"></div>');
  var gen = v.querySelector('#gen'), pr = v.querySelector('#pr');
  function compose() { var k = M.map(function (m) { return sel[m.n] ? m.n + '：' + sel[m.n] : ''; }).filter(Boolean).join('，'); return k ? '一盞居家燈具。' + k + '。' : ''; }
  function chips() { v.querySelectorAll('[data-m]').forEach(function (b) { var on = sel[b.dataset.m] === b.dataset.o; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); }
  function apply() { var n = compose(), t = pr.value; if (last && t.indexOf(last) >= 0) t = t.replace(last, function () { return n; }); else t = n + (t ? '\n' + t : ''); pr.value = t.trim(); last = n; chips(); }
  if (d.pr && compose() && d.pr.indexOf(compose()) >= 0) last = compose();
  chips();
  v.querySelectorAll('[data-m]').forEach(function (b) { b.onclick = function () { if (sel[b.dataset.m] === b.dataset.o) delete sel[b.dataset.m]; else sel[b.dataset.m] = b.dataset.o; apply(); }; });
  v.querySelectorAll('[data-add]').forEach(function (b) { b.onclick = function () { if (pr.value.indexOf(b.dataset.add) < 0) pr.value = (pr.value + '\n' + b.dataset.add).trim(); b.classList.add('on'); }; });
  v.querySelector('#dice').onclick = function () { M.forEach(function (m) { sel[m.n] = m.o[Math.floor(Math.random() * m.o.length)]; }); apply(); ctx.ev('dice'); };
  function diff(a, b) { return M.map(function (m) { return (a[m.n] || '') !== (b[m.n] || '') ? m.n + '（' + (a[m.n] || '沒選') + ' → ' + (b[m.n] || '沒選') + '）' : ''; }).filter(Boolean); }
  function missions() {
    var okL = list.filter(function (x) { return x.img; }), one = false, n;
    for (n = 1; n < okL.length; n++) if (diff(okL[n - 1].o || {}, okL[n].o || {}).length === 1) one = true;
    var R = [['生出第一張', okL.length > 0], ['只改一件事，再生一張', one], [P ? '生到三張' : '選出最符合概念的一張', P ? okL.length >= 3 : !!d.pick]];
    v.querySelector('#ms').innerHTML = R.map(function (r, i) { return '<span class="ms' + (r[1] ? ' got' : '') + '">' + (r[1] ? '✅' : '⬜') + ' ' + (i + 1) + '. ' + r[0] + '</span>'; }).join('');
  }
  /* 微調：以某一張為底，只改選到的參數；0 或「不變」就不動 */
  var TP = [['燈光色溫', ['冷很多', '冷一點', '不變', '暖一點', '暖很多']], ['亮度', ['暗很多', '暗一點', '不變', '亮一點', '亮很多']], ['燈體粗細', ['細很多', '細一點', '不變', '粗一點', '粗很多']], ['燈罩大小', ['小很多', '小一點', '不變', '大一點', '大很多']], ['表面光澤', ['很霧', '霧一點', '不變', '亮面一點', '很亮面']]];
  function tlist(o) { return Object.keys(o).filter(function (k) { return o[k]; }).map(function (k) { return k + ' ' + o[k]; }); }
  function tune(id) {
    var box = v.querySelector('#tune'), i = list.map(function (y) { return y.id; }).indexOf(id), x = list[i], mats = (M.filter(function (m) { return m.n === '材質'; })[0] || { o: [] }).o; if (!x || !x.img) return;
    box.innerHTML = '<section class="mix tune"><h3>🔧 微調第 ' + (i + 1) + ' 張 <button type="button" id="tx">關閉</button></h3><div class="tg"><img alt="要微調的第 ' + (i + 1) + ' 張" src="' + esc(x.img) + '"><div>' + TP.map(function (t, n) { return '<div class="tr"><label for="tp' + n + '">' + t[0] + '</label><input type="range" id="tp' + n + '" min="0" max="4" step="1" value="2" data-n="' + n + '" aria-valuetext="不變"><output>不變</output></div>'; }).join('') +
      '<div class="tr"><label for="tcol">燈罩顏色</label><span><label><input type="checkbox" id="tcon"> 改顏色</label> <input type="color" id="tcol" value="#f2d9a0"></span><output></output></div><div class="tr"><label for="tmat">材質</label><select id="tmat"><option value="">不變</option>' + mats.map(function (o) { return '<option>' + esc(o) + '</option>'; }).join('') + '</select><output></output></div><p><label>其他想改的（可不填）<input type="text" id="tnote" maxlength="120" placeholder="例：底座換成木頭"></label></p><p class="small" id="tsum" role="status"></p><div class="row"><button type="button" class="main" id="tgo">用這些參數微調一張</button></div><div class="err2"></div></div></div></section>';
    var o = {}, q = function (z) { return box.querySelector(z); };
    function sum() { o = {}; box.querySelectorAll('[data-n]').forEach(function (e) { var t = TP[+e.dataset.n], w = t[1][+e.value]; e.setAttribute('aria-valuetext', w); e.nextElementSibling.textContent = w; if (w !== '不變') o[t[0]] = w; }); if (q('#tcon').checked) o['燈罩顏色'] = q('#tcol').value; if (q('#tmat').value) o['材質'] = q('#tmat').value; var L = tlist(o); if (L.length) q('.err2').innerHTML = ''; q('#tsum').textContent = L.length ? '會改：' + L.join('、') : '還沒動任何參數'; }
    box.oninput = function (e) { if (e.target.id === 'tcol') q('#tcon').checked = true; sum(); }; sum();
    q('#tx').onclick = function () { box.innerHTML = ''; };
    q('#tgo').onclick = function () {
      var note = q('#tnote').value.trim(), L = tlist(o); if (!L.length && note.length < 2) { q('.err2').innerHTML = '<div class="msg bad">先動一個參數，或寫一句想改什麼。</div>'; return; }
      if (gen.disabled) { q('.err2').innerHTML = '<div class="msg bad">上一張還在生成，或今天的張數用完了。</div>'; return; }
      var b = this; b.disabled = true; busy = true;
      ctx.ask({ k: 'img', s: st.k, edit: 1, ref: id, p: o, note: note, m: L.concat(note ? [note] : []).join('、'), ar: x.ar || '1:1', o: x.o || {} }).then(function () { busy = false; box.innerHTML = ''; draw(); v.querySelector('#im').scrollIntoView({ block: 'start' }); }).catch(function (e) { busy = false; b.disabled = false; q('.err2').innerHTML = '<div class="msg bad">送不出去：' + esc(em(e)) + '</div>'; });
    };
    box.scrollIntoView({ block: 'start' });
  }
  function setPick(id) { d.pick = id; d.pr = pr.value; d.sel = sel; ctx.save(st.k, Object.assign({}, d)); draw(); }
  function qsHook(v) { if (v._qs) return; v._qs = 1; D.on('lamp/usage/' + code + '/q', function (x) { v._q = x; v.querySelectorAll('.qs').forEach(function (e) { e.textContent = LAMP.qtext(x); }); }); }
  function draw() {
    if (!v.querySelector('#im')) return;
    D.get('lamp/q/' + code).then(function (q) {
      if (!v.querySelector('#im')) return;
      q = q || {}; var h = '', wait = false, prev = null, qa = ctx.qa(); list = [];
      Object.keys(q).sort().forEach(function (id) { var x = j(q[id]) || {}; if (x.k !== 'img' || x.s !== st.k) return; x.id = id; var a = qa[id] || {}; x.img = a.img; x.err = a.err; list.push(x); });
      list.forEach(function (x, i) {
        if (!x.img && !x.err) { if (Date.now() - (+x.id.split('_')[0]) < 900000) { wait = true; h += '<figure class="wait"><figcaption>💡 第 ' + (i + 1) + ' 張 <span class="qs">已排隊…</span></figcaption></figure>'; } else h += '<figure><figcaption>第 ' + (i + 1) + ' 張沒有回應，可以再生一次</figcaption></figure>'; return; }
        if (x.err) { h += '<figure><figcaption>第 ' + (i + 1) + ' 張沒有生成：' + esc(x.err) + '</figcaption></figure>'; return; }
        var df = prev ? diff(prev.o || {}, x.o || {}) : []; prev = x;
        h += '<figure class="' + (d.pick === x.id ? 'pick' : '') + '"><img alt="第 ' + (i + 1) + ' 張燈具圖" src="' + esc(x.img) + '"><figcaption><b>第 ' + (i + 1) + ' 張' + (d.pick === x.id ? '・👑 選定' : '') + '</b>' + (x.edit ? '<br>🔧 從第 ' + (list.map(function (y) { return y.id; }).indexOf(x.ref) + 1) + ' 張微調：' + esc(tlist(x.p || {}).join('、') || x.m) : df.length ? '<br>改了：' + esc(df.join('、')) : '') + (x.edit ? (x.note ? '<br>' + esc(x.note) : '') : '<br>' + esc(x.m.slice(0, 60))) + '<br><button type="button" class="tn" data-t="' + x.id + '">🔧 微調這張</button>' + (P ? '' : '<br><label><input type="radio" name="ip" value="' + x.id + '" ' + (d.pick === x.id ? 'checked' : '') + '> 最符合文本概念</label>') + '</figcaption></figure>';
      });
      v.querySelector('#im').innerHTML = h; v.querySelectorAll('.qs').forEach(function (e) { e.textContent = LAMP.qtext(v._q); }); gen.disabled = wait || busy || full; gen.textContent = wait ? '💡 點燈中…' : full ? '已到上限' : '✨ 生成一張'; missions();
      var pk = v.querySelector('#pk'); if (pk) pk.hidden = list.filter(function (x) { return x.img; }).length < 2;
      v.querySelectorAll('.tn').forEach(function (b) { b.onclick = function () { tune(b.dataset.t); }; });
      v.querySelectorAll('[name=ip]').forEach(function (r) { r.onchange = function () { setPick(r.value); }; });
    }).catch(function () {});
    qsHook(v);
    Promise.all([D.get('lamp/usage/' + code), D.get('lamp/extra/' + code), D.get('lamp/req/' + code)]).then(function (r) {
      var u = r[0] || {}, x = r[1] || {}, rq = r[2], t = new Date(Date.now() + 288e5).toISOString().slice(0, 10), dc = (cfg.dayImg || 10) + ((x.day || {})[t] || 0), tc = (cfg.totalImg || 20) + (x.total || 0), dn = (u.day || {})[t] || 0, tn = u.img || 0; full = dn >= dc || tn >= tc;
      var e = v.querySelector('#left'); if (e) e.innerHTML = '<span>今天還可以生 <b>' + Math.max(0, Math.min(dc - dn, tc - tn)) + '</b> 張</span><span>全部還剩 <b>' + Math.max(0, tc - tn) + '</b> 張</span>';
      reqBox(rq, Math.min(dc - dn, tc - tn));
      if (full) { gen.disabled = true; gen.textContent = '已到上限'; }
    }).catch(function () {});
  }
  var reqState = '';
  function reqBox(rq, left) {
    var b = v.querySelector('#rq'), key = JSON.stringify(rq || 0) + (left <= 2); if (!b || reqState === key) return; reqState = key;
    if (rq && rq.st === 'wait') { b.innerHTML = '<div class="msg ok">📨 加開申請已送出，等老師回覆。</div>'; return; }
    b.innerHTML = (rq && rq.st === 'no' ? '<div class="msg bad">上次的申請沒有通過' + (rq.note ? '：' + esc(rq.note) : '') + '</div>' : rq && rq.st === 'yes' ? '<div class="msg ok">🎉 老師幫你加了 ' + (+rq.add || 0) + ' 張</div>' : '') + (left <= 2 ? '<details><summary>快用完了？申請加開</summary><p><label>為什麼需要多生幾張<input type="text" id="why" maxlength="150" placeholder="例：還差一張想比較材質"></label></p><button id="sendrq">送出申請</button><div class="err1"></div></details>' : '');
    var s = v.querySelector('#sendrq'); if (s) s.onclick = function () { var w = v.querySelector('#why').value.trim(); if (w.length < 4) { v.querySelector('.err1').textContent = '請寫一句理由。'; return; } s.disabled = true; D.set('lamp/req/' + code, { st: 'wait', why: w, t: Date.now() }).then(draw).catch(function (e) { s.disabled = false; v.querySelector('.err1').textContent = '送不出去：' + em(e); }); };
  }
  ctx.onImg(draw); draw(); D.on('lamp/req/' + code, function () { draw(); });
  gen.onclick = function () {
    var m = pr.value.trim(), e0 = v.querySelector('.err0');
    if (m.length < 4) { e0.innerHTML = '<div class="msg bad">先點幾個調色盤，或自己描述一下燈的樣子。</div>'; return; }
    e0.innerHTML = ''; busy = true; gen.disabled = true; d.pr = m; d.sel = sel;
    ctx.ask({ k: 'img', s: st.k, m: m, ar: v.querySelector('#ar').value, o: Object.assign({}, sel) }).then(function () { busy = false; draw(); }).catch(function (e) { busy = false; gen.disabled = false; e0.innerHTML = '<div class="msg bad">送不出去：' + esc(em(e)) + '</div>'; });
  };
  if (!P) v.querySelector('#pk').onclick = function () {
    var L = list.filter(function (x) { return x.img; }), champ = 0, i = 1, box = v.querySelector('#duel');
    function round() {
      if (i >= L.length) { box.innerHTML = '<div class="msg ok">👑 選定第 ' + (list.indexOf(L[champ]) + 1) + ' 張！</div>'; ctx.ev('pk', L[champ].id); setPick(L[champ].id); return; }
      box.innerHTML = '<section class="mix"><h3>🥊 哪一張比較像你的文本概念？（' + i + '／' + (L.length - 1) + '）</h3><div class="duel">' + [champ, i].map(function (n) { return '<button data-w="' + n + '"><img alt="選第 ' + (list.indexOf(L[n]) + 1) + ' 張" src="' + esc(L[n].img) + '"><b>第 ' + (list.indexOf(L[n]) + 1) + ' 張</b></button>'; }).join('') + '</div></section>';
      box.querySelectorAll('[data-w]').forEach(function (b) { b.onclick = function () { champ = +b.dataset.w; i++; round(); }; });
      box.scrollIntoView({ block: 'center' });
    }
    var L0 = L; L = list.filter(function (x) { return x.img; }); if (L0.length > 1) round();
  };
  ctx.fnext(v, st, function () { var x = Object.assign({}, d); x.pr = pr.value; x.sel = sel; if (!P && !x.pick) throw '請先選一張最符合文本概念的圖（可以按「兩張 PK」）。'; return x; });
};
