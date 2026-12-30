
/* ════ 第三十七輪:逐段讀背 —— 讀一段 → 遮起來背 → 自動接下一段;隨時離開,下次從同一段接下去 ════ */
/* 把一章切成「段」:一組檢查/判定(連同注意事項、表、圖)是一段;沒有判定的條文自成一段,只讀不背 */
function lnPages(ch) {
  if (ch._ln) return ch._ln;
  const out = [];
  readUnits(ch).forEach((u, ui) => {
    let cur = null;
    const fresh = path => (cur = { ch, u, ui, path, els: [], loose: true });
    const put = (el, path) => {
      if (!cur || cur.path !== path) { fresh(path); }
      if (!cur.els.length) out.push(cur);
      cur.els.push(el);
    };
    const isH = (e, nx) => e.classList.contains('n') && nx && nx.classList.contains('lvl') && nx.querySelector('.kwblock');
    const walk = (box, path) => {
      const ks = [...box.children];
      ks.forEach((e, i) => {
        if (e.matches('summary,.unEnd,.keyBox,.topRow,.smBar,.chapNav,.chapFoot')) return;
        if (isH(e, ks[i + 1])) { cur = null; return; }
        const pv = ks[i - 1];
        if (e.classList.contains('lvl') && e.querySelector('.kwblock')) { walk(e, pv && isH(pv, e) ? path.concat(pv) : path); cur = null; return; }
        if (e.matches('.kwc') && cur && cur.els.some(x => x.matches('.kwblock'))) cur = null;
        if (e.matches('.kwj') && cur && cur.kb) cur = null;
        put(e, path);
        if (e.matches('.kwblock')) cur.loose = false;
        if (e.matches('.kwj')) cur.kb = e;
      });
    };
    walk(u.tagName === 'DETAILS' ? u.querySelector(':scope > .inner') || u : u, []);
  });
  return (ch._ln = out);
}
/* 整理:只有標題的併到下一段,只剩一兩個字的併回上一段 */
{ const f = lnPages; lnPages = function (ch) {
  if (ch.parts) return tlPages(ch);          // 測試報告書的章
  if (ch._ln) return ch._ln;
  const a = f(ch), out = []; let pre = null;
  a.forEach(p => {
    const t = p.els.map(e => e.textContent).join('').replace(/\s/g, ''), pv = out[out.length - 1];
    if (pre && pre.u === p.u) { p.pre = pre.els; pre = null; }
    if (p.loose && t.length < 10 && /^[^、（]*\)$/.test(t) && pv && pv.u === p.u) { pv.els.push(...p.els); return; }
    if (p.loose && t.length <= 24 && !/[。；]/.test(t) && !p.els.some(e => e.matches('.rtwrap,.cap'))) { pre = p; return; }
    out.push(p);
  });
  out.forEach((p, i) => { p.i = i; });
  return (ch._ln = out);
}; }
const lnEl = document.getElementById('learn'), lnB = lnEl.querySelector('.lnBody');
let lnS = null, lnR = readJ('fi-lnr', {}), lnMute = false;
const lnKey = p => p.k || (p.k = p.kb ? p.kb.querySelector(':scope>.kwline').id : p.els.map(e => e.id || (e.querySelector('[id]') || {}).id).find(Boolean) || 'ln' + p.ch.id + '_' + p.i);
/* 這一段的題目:j 判定;inn 判定裡的數值;out 判定以外(檢查方法、注意事項、標題)的數值 */
function lnIds(p) {
  if (p.q) return p.q;
  const own = e => p.els.concat(p.pre || []).some(x => x.contains(e)) || p.path.some(h => h.contains(e) && lnPages(p.ch).find(o => o.path.includes(h)) === p);
  const xs = qzIds(p.ch).filter(id => own(keyEl(id))), inn = xs.filter(id => p.kb && p.kb.contains(keyEl(id)));
  return (p.q = { j: p.kb ? 'j' + lnKey(p) : '', inn, out: xs.filter(id => !inn.includes(id)) });
}
const lnTried = id => !!qz[rk(id)];
/* 兩本共用這個視窗:p.x 有值的是測試報告書的段(tr_learn2.js) */
const lnChN = c => c.parts ? tN(c) : '第' + c.zh + '章', lnUn = p => p.x ? p.un : unitName(p.u), lnUp = p => p.x ? p.up : p.path.slice(0, -1).map(hdTx), lnPos = t => t ? 'ft-ln' : 'fi-ln';
const lnDone = p => p.x ? tlDone(p) : !!lnR[lnKey(p)] || !!p.kb && rk('j' + lnKey(p)) === 'j' + lnKey(p) && lnTried('j' + lnKey(p));
/* 和前面的章一樣、而且那一段背過了:可以整批跳過 */
const lnDup = p => p.x ? tlDup(p) : !!p.kb && !p.pre && !lnDone(p) && lnTried('j' + lnKey(p)) &&
  p.els.every(e => { const l = e.querySelector(':scope>.kwline'), s = l && SAME[l.id]; return s && s.k < 2; }) && lnIds(p).out.every(lnTried);
const lnMs = p => { if (p.x) return tlMs(p); const j = lnIds(p).j || lnIds(p).out[0]; if (p.kb && !lnDone(p)) return lnTried('j' + lnKey(p)) ? 'sa' : ''; return j && qz[rk(j)] ? (known(j) ? 'ok' : 'ng') : lnR[lnKey(p)] ? 'rd' : ''; };
const hdLong = h => txOf(h).length > 40;                    // 標題後面直接接了整段條文的,標題只取前面,全文放在內文
const hdTx = h => { const l = h.querySelector(':scope>.lab'); let t = txOf(h); if (t.length > 40) t = clip(t.replace(/^(.{4,30}?(?:方式|裝置))(?=將|檢查方法及)[^]*$/, '$1'), 30); return (l ? l.textContent : '') + (t || (l ? '' : h.textContent.trim())); };
const lnName = p => p.x ? p.nm : p.path.length ? hdTx(p.path[p.path.length - 1]) : p.els[0].matches('.cap') ? clip(p.els[0].firstChild.textContent, 40) : unitName(p.u) || p.ch.title;
const lnCnt = ch => { const ps = lnPages(ch); return { n: ps.length, d: ps.filter(lnDone).length }; };
function lnFrom(ch) {                       // 這一章從哪一段接下去
  const ps = lnPages(ch), o = readJ(lnPos(ch.parts), null);
  if (o && o.ch === ch.id && ps[o.i] && !lnDone(ps[o.i])) return o.i;
  const st = o && o.ch === ch.id ? o.i : 0, k = ps.findIndex((p, i) => i >= st && !lnDone(p)), z = k < 0 ? ps.findIndex(p => !lnDone(p)) : k;
  return z < 0 ? 0 : z;
}
function lnNextP(after, t) {                // 全書下一段:先接上次那一章,讀完了就往下一章
  t = t || !!(after && after.parts); const L = t ? TRB : chapters;
  const o = readJ(lnPos(t), null), a = o ? L.findIndex(c => c.id === o.ch) : 0, k = after ? L.indexOf(after) + 1 : Math.max(0, a);
  const c = L.slice(k).concat(L.slice(0, k)).find(c => c !== after && lnPages(c).some(p => !lnDone(p)));
  return c ? lnPages(c)[lnFrom(c)] : null;
}
function lnStart(ch, at, ph) {
  const ps = lnPages(ch), i = at == null ? lnFrom(ch) : at;
  lnS = { t: !!ch.parts, ch, ps, i, ph: ph || (lnDup(ps[i]) ? 's' : 'r'), res: {}, all: ps.every(lnDone), list: null };
  lnEl.classList.remove('railOn'); dlgShow(lnEl, true); lnPaint();
}
/* 複製條文:保留重點顏色,拿掉正文才用得到的按鈕 */
function lnClone(el, keepId) {
  const c = el.cloneNode(true);
  c.querySelectorAll('mark.hit').forEach(m => m.replaceWith(...m.childNodes));
  c.querySelectorAll('.ck,.cp,.fv,.ngNote,.x2w,.smT,.smD,.jdMk,.tbl,.mode').forEach(e => e.remove());
  c.querySelectorAll('.pt').forEach(e => e.replaceWith(...e.childNodes));
  [c, ...c.querySelectorAll('*')].forEach(e => { e.classList.remove('ckt', 'ck-ok', 'ck-ng', 'ck-na', 'flash', 'smX', 'jdOn', 'nvOn', 'al', 'pL', 'pR', 'stk', 'sm0', 'sm2', 'smOpen'); if (!keepId) e.removeAttribute('id'); });
  c.style.removeProperty('--rs'); c.querySelectorAll('.fgB').forEach(b => figTog(b, false));
  return c;
}
/* 把判定以外的數值挖空,回傳要逐條翻的列 */
function lnBlank(c, ids) {
  const st = [];
  ids.forEach(id => {
    const row = c.id === id ? c : c.querySelector('[id="' + id + '"]'), tx = row && row.querySelector(':scope>.tx'); if (!tx) return;
    const cond = v => v.classList.contains('cn') && v.nextSibling && /^(?:者|時)/.test(v.nextSibling.textContent), all = [...tx.querySelectorAll('.nv')], a = all.filter(v => !cond(v));
    (a.length ? a : all).forEach(v => { const b = document.createElement('button'); b.type = 'button'; b.className = 'qzB'; b.dataset.a = v.textContent; b.textContent = '?'; b.style.minWidth = Math.max(2.6, Math.min(9, v.textContent.length * .62)) + 'em'; v.replaceWith(b); });
    if (tx.querySelector('.qzB')) { row.classList.add('qh', 'lnN'); st.push(row); }
  });
  [c, ...c.querySelectorAll('[id]')].forEach(e => e.removeAttribute('id'));
  return st;
}
/* 和前面章的差別,寫在標題下面一行 */
function lnSame(p, cl) {
  const by = new Map(), hl = smNew();
  p.els.forEach(e => {
    const l = e.matches('.kwblock') && e.querySelector(':scope>.kwline[id]'), s = l && SAME[l.id]; if (!s) return;
    const w = smWho(s.src, l.id), o = by.get(w) || { same: 0, d: [] }; by.set(w, o);
    if (s.k < 2) { o.same++; return; }
    const A = smMap(smKb(s.src)), B = smMap(cl && cl.get(e) || e);
    smDiff(A, B).filter(h => !smTriv(A.s, h, B.s)).forEach(h => { o.d.push(smSay(A, B, h)); if (hl && cl && cl.get(e)) smRanges(B, h[2], h[3]).forEach(r => hl.add(r)); });
  });
  smHi('lnd', hl);
  const nk = p.els.filter(e => e.matches('.kwblock')).length, out = [];
  by.forEach((o, w) => { const d = [...new Set(o.d)]; if (!cl) { out.push(d.length ? '和' + w + '有幾個字不一樣,背的時候留意' : o.same === nk ? '和' + w + '一樣' : ''); return; }      // 遮起來背的時候不寫出差在哪,免得洩題
    out.push(d.length ? '和' + w + '差在:' + d.slice(0, 4).map(x => '<span>' + x + '</span>').join('') + (d.length > 4 ? '<span>…共 ' + d.length + ' 處</span>' : '') : o.same === nk ? '和' + w + '一樣' : ''); });
  return out.filter(Boolean).slice(0, 2).map(x => '<div class="lnSm">' + x + '</div>').join('');
}
function lnPaint() {
  const S = lnS, p = S.ps[S.i], n = S.ps.length, d = S.ps.filter(lnDone).length;
  lnEl.querySelector('.lnT').textContent = lnChN(S.ch) + ' ' + S.ch.title;
  lnEl.querySelector('.lnN1').innerHTML = S.ph === 'e' ? '' : '第 <b>' + (S.i + 1) + '</b> / ' + n + ' 段';
  lnEl.querySelector('.lnBar i').style.width = (d / n * 100) + '%';
  const g = S.t ? tlGoal() : lnGoal(), nw = ((S.t ? tDays : days)[today()] || {}).n || 0; lnEl.querySelector('.lnG1').textContent = '今天新背 ' + nw + ' / ' + g + ' 段';
  lnRail();
  lnEl.querySelector('.lnKey').textContent = S.ph === 'q' ? '鍵盤:空白鍵 看下一條 · Enter 全部翻開 · 1 記得 · 2 不熟 · ← 上一段 · Esc 離開' : '鍵盤:空白鍵 繼續 · → 下一段 · ← 上一段 · Esc 離開,下次從這裡接';
  if (S.ph === 'e') { lnEnd(); return; }
  if (S.ph === 's') { lnSkip(); return; }
  if (!skEl.classList.contains('show')) store.set(lnPos(S.t), JSON.stringify({ ch: S.ch.id, i: S.i }));      // 從大綱點進來看的,不動「繼續讀背」的位置
  if (S.t) { tlPaint(p); return; }
  const q = S.ph === 'q', ids = lnIds(p), up = [unitName(p.u)].concat(p.path.slice(0, -1).map(hdTx)).filter(Boolean), nm = lnName(p);
  const kc = p.kb && p.els.find(e => e.matches('.kwc')), k0 = p.els.findIndex(e => e.matches('.kwblock')), two = !!(kc && !p.kb.classList.contains('stk'));
  lnB.innerHTML = '<div class="lnP">' + esc(up.filter(x => x !== nm).join(' › ')) + '</div><div class="lnHd"><h3 class="lnH"></h3>' + (q ? '<div class="lnTl"><button type="button" data-a="look">再看原文</button><button type="button" data-a="hint">給首字</button>' + (ids.j ? '<button type="button" data-a="full">' + (jFull ? '換成填空(較好記)' : '整句遮住(較難)') + '</button>' : '') + '</div>' : '') + '</div><div class="lnSs"></div>' +
    '<div class="lnA"></div><div class="gCols' + (two ? '' : ' one') + '"><div class="gHow"></div><div class="gJud"></div></div><div class="lnX"></div>';
  const cl = new Map(), H = lnB.querySelector('.lnH'), st = [], add = (box, el) => { const c = q ? lnClone(el, true) : lnClone(el); cl.set(el, c); if (q) st.push(...lnBlank(c, ids.out)); box.appendChild(c); };
  { const h = p.path[p.path.length - 1];                 // 標題裡有數值時(例:每 5 支…),背的時候一樣挖空
    if (q && h && !hdLong(h) && ids.out.includes(h.id)) { const c = lnClone(h, true); st.push(...lnBlank(c, ids.out)); H.append(...c.childNodes); } else H.textContent = nm; }
  const A = lnB.querySelector('.lnA'), W = lnB.querySelector('.gHow'), J = lnB.querySelector('.gJud'), X = lnB.querySelector('.lnX');
  p.path.filter(h => hdLong(h) && lnPages(p.ch).find(o => o.path.includes(h)) === p).forEach(h => add(A, h));
  (p.pre || []).forEach(e => add(A, e));
  p.els.forEach((e, i) => {
    if (e === kc) add(W, e);
    else if (e === p.kb) {
      if (!q) { add(J, e); return; }
      const a = cleanClone(e); a.querySelectorAll('.tbl,.mode').forEach(x => x.remove()); const w = document.createElement('div'), ht = a.querySelector(':scope>.kwline>.tx'); w.className = 'qzJA stp' + (jFull ? '' : ' fill'); w.appendChild(a); J.appendChild(w);
      const ls = [...a.querySelectorAll('.n')], hd = ht && ht.textContent.trim() ? [ht] : [];
      let s = jFull ? hd.concat(ls) : jFill(a);
      if (!s.length) s = hd.length ? hd : [a.querySelector(':scope>.lvl') || a];
      s.forEach(x => { x.classList.add('qh'); if (!x.querySelector('.qzB')) x.classList.add('wh'); }); st.push(...s);
    } else add(i < k0 || k0 < 0 ? A : X, e);
  });
  if (!W.firstChild) W.remove(); if (!J.firstChild) J.remove();
  lnB.querySelector('.lnSs').innerHTML = lnSame(p, q ? null : cl);
  st.sort((x, y) => x.compareDocumentPosition(y) & 4 ? -1 : 1).forEach((x, i) => { x.dataset.qs = i; });
  S.m = st.length; lnB.scrollTop = 0; lnActs();
}
const lnHid = () => [...lnB.querySelectorAll('.qh')];
function lnActs() {
  const S = lnS, p = S.ps[S.i], ids = lnIds(p), has = ids.j || ids.out.length, h = lnHid(), act = lnEl.querySelector('.qzAct');
  const pv = '<button type="button" class="sub" data-a="prev"' + (S.i ? '' : ' disabled') + ' aria-label="上一段">← 上一段</button>';
  if (S.ph === 'r') { act.innerHTML = pv + (has ? '<button type="button" class="show" data-a="q">遮起來背</button><button type="button" class="sub" data-a="rd">先不背,下一段</button>' : '<button type="button" class="show" data-a="rd">看完了,下一段</button>'); return; }
  h.forEach((x, i) => x.classList.toggle('now', !i && S.m > 1));
  act.innerHTML = pv + (h.length ? '<button type="button" class="show" data-a="one">' + (S.m > 1 ? '看這一條答案 <small>' + (S.m - h.length) + ' / ' + S.m + '</small>' : '看答案') + '</button>' + (h.length > 1 ? '<button type="button" class="sub" data-a="all">全部翻開</button>' : '')
    : S.t ? tlAct() : '<button type="button" class="ng" data-a="ng">✗ 不熟</button><button type="button" class="ok" data-a="ok">✓ 記得,下一段</button>');
}
function lnOpen(x) { x.classList.remove('qh', 'now'); x.querySelectorAll('.qzB:not(.on)').forEach(openB); }
function lnRev(all, upto) {
  const h = lnHid(); (all ? h : upto != null ? h.filter(x => +x.dataset.qs <= upto) : h.slice(0, 1)).forEach(lnOpen);
  lnActs(); const nx = lnB.querySelector('.now') || (all ? null : lnB.querySelector('.qh')); if (nx) nx.scrollIntoView({ block: 'nearest' });
}
/* 記一段:判定記得時,裡面的數值也一起算記得 */
function lnMark(v) {
  if (lnS.t) { tlMark(v); return; }
  const S = lnS, p = S.ps[S.i], ids = lnIds(p), l = (ids.j ? [ids.j] : []).concat(v ? ids.inn : [], ids.out), g = lnGoal(), a = (days[today()] || {}).n || 0;
  if (ids.j && !lnTried(ids.j)) logDay('n');
  l.forEach((id, i) => { lnMute = i > 0; qzRec(id, v); }); lnMute = false;
  S.res[S.i] = v ? 1 : 0; lnRead(p); lnFwd();
  const b = (days[today()] || {}).n || 0;
  if (b > a && b === g) toast('今天要背的 ' + g + ' 段背完了,想繼續也可以', [{ t: '回設備總覽', fn: () => { lnShut(); goSpecial('overview'); } }], 8000);
}
function lnRead(p) {
  if (p.x) { if (!tlR[p.k]) { tlR[p.k] = today(); store.set('ft-lnr', JSON.stringify(tlR)); } return; }
  if (!lnR[lnKey(p)]) { lnR[lnKey(p)] = today(); store.set('fi-lnr', JSON.stringify(lnR)); }
  if (lnPages(p.ch).filter(x => x.u === p.u).every(lnDone)) markRead(p.ch, p.u);
}
function lnGo(i, ph) { const S = lnS; S.i = i; S.ph = ph || (lnDup(S.ps[i]) && !S.all ? 's' : 'r'); lnPaint(); }
function lnFwd() {                          // 接下一段;已經背過的自動略過
  const S = lnS, n = S.ps.length;
  if (S.list) { const k = S.list.indexOf(S.i) + 1; if (k > 0 && k < S.list.length) { lnGo(S.list[k], 'q'); return; } S.list = null; S.ph = 'e'; lnPaint(); return; }
  let i = S.i + 1; if (!S.all) while (i < n && lnDone(S.ps[i])) i++;
  if (i < n) lnGo(i); else { S.ph = 'e'; lnPaint(); }
}
function lnSkip() {
  const S = lnS, r = []; for (let i = S.i; i < S.ps.length && lnDup(S.ps[i]); i++) r.push(i);
  S.run = r; const last = r[r.length - 1] + 1;
  const fr = p => { if (p.x) return tlFrom(p); const l = p.kb.querySelector(':scope>.kwline').id; return smWho(SAME[l].src, l); };
  lnB.innerHTML = '<div class="lnSk"><h3>接下來 ' + r.length + ' 段,前面' + (S.t ? '' : '的章') + '都背過了</h3><p>' + (S.t ? '測試項目、方法、判定要領都一樣(標點不計)' : '文字一樣(標點、圖表編號不計)') + ',可以直接跳過。</p><ul>' +
    r.map(i => '<li><b>' + esc(clip(lnName(S.ps[i]), 30)) + '</b><span>同' + fr(S.ps[i]) + '</span></li>').join('') + '</ul></div>';
  lnEl.querySelector('.lnN1').innerHTML = r.length > 1 ? '第 <b>' + (S.i + 1) + '~' + last + '</b> / ' + S.ps.length + ' 段' : '第 <b>' + last + '</b> / ' + S.ps.length + ' 段';
  lnB.scrollTop = 0;
  lnEl.querySelector('.qzAct').innerHTML = '<button type="button" class="sub" data-a="prev"' + (S.i ? '' : ' disabled') + '>← 上一段</button><button type="button" class="show" data-a="skip">跳過這 ' + r.length + ' 段</button><button type="button" class="sub" data-a="see">還是看一遍</button>';
}
function lnEnd() {
  const S = lnS, c = { ok: 0, ng: 0, rd: 0 }, ng = []; S.ps.forEach((p, i) => { const m = lnMs(p); if (c[m] != null) c[m]++; if (m === 'ng') ng.push(i); });
  const un = S.ps.filter(p => !lnDone(p)).length, nx = lnNextP(S.ch), sk = un ? [] : skCards(S.ch).filter(c => !skTd(c));
  S.ngs = ng; S.nx = nx; S.sk = sk;
  lnB.innerHTML = '<div class="qzEnd"><h3>' + (un ? '這一章還有 ' + un + ' 段沒看' : esc(lnChN(S.ch)) + '走完了') + '</h3><div class="qzSum"><div class="o"><b>' + c.ok + '</b><span>段記得</span></div><div class="n"><b>' + c.ng + '</b><span>段不熟</span></div>' + (c.rd ? '<div><b>' + c.rd + '</b><span>段只讀過</span></div>' : '') + '</div>' +
    (ng.length ? '<h4>不熟的段落(點一下回去看)</h4><div class="lnNg">' + ng.map(i => '<button type="button" data-i="' + i + '">' + esc([lnUn(S.ps[i]).replace(/^.*?、/, '')].concat(lnName(S.ps[i])).filter(Boolean).join(' › ')) + '</button>').join('') + '</div>' : '') +
    '<p class="qzNext">記得的會在 1~30 天後再出現,不熟的明天再出;到時候總覽的「1 複習」會提醒你。</p></div>';
  const m = !ng.length;
  lnEl.querySelector('.qzAct').innerHTML = (ng.length ? '<button type="button" class="show" data-a="again">再背不熟的 ' + ng.length + ' 段</button>' : '') +
    (un ? '<button type="button" class="' + (m ? 'show' : 'sub') + '" data-a="rest">看還沒看的 ' + un + ' 段</button>' : '') + (sk.length ? '<button type="button" class="' + (m ? 'show' : 'sub') + '" data-a="sk">最後背大綱 ' + sk.length + ' 張</button>' : '') + (!un && nx ? '<button type="button" class="' + (m && !sk.length ? 'show' : 'sub') + '" data-a="nx">接著' + esc(lnChN(nx.ch)) + ' ' + esc(nx.ch.title) + '</button>' : '') +
    '<button type="button" class="sub" data-a="home">回設備總覽</button>';
}
function lnRail() {
  const S = lnS, R = lnEl.querySelector('.lnRail'); let h = '', u = null, g = '';
  S.ps.forEach((p, i) => {
    if (p.u !== u) { u = p.u; g = ''; const a = S.ps.filter(x => x.u === u); h += '<div class="rSt">' + esc(lnUn(p) || S.ch.title) + '<small>' + a.filter(lnDone).length + '/' + a.length + '</small></div>'; }
    const up = lnUp(p).join(' › ');
    if (up !== g) { g = up; if (up) h += '<div class="rG">' + esc(clip(up, 24)) + '</div>'; }
    h += '<button type="button" class="rS' + (up ? ' in' : '') + ' ' + lnMs(p) + (S.ph !== 'e' && i === S.i ? ' cur' : '') + '" data-i="' + i + '"><span>' + esc(lnName(p)) + '</span></button>';
  });
  const y = R.scrollTop; R.innerHTML = h; R.scrollTop = y;
  const c = R.querySelector('.cur'); if (c && R.offsetParent) { const t = c.offsetTop, b = t + c.offsetHeight; if (t < R.scrollTop + 30) R.scrollTop = t - 60; else if (b > R.scrollTop + R.clientHeight - 30) R.scrollTop = b - R.clientHeight + 90; }
}
function lnShut() { dlgShow(lnEl, false); }
{ const o = dlgShow; dlgShow = function (el, on) { const w = el === lnEl && !on && el.classList.contains('show'); o(el, on); if (w && lnS && lnS.t) tPaint(); else if (w && lnS) { [...new Set(chapters.filter(c => c.rendered))].forEach(paintStBar); paintStudy(); } }; }
{ const o = logDay; logDay = function (k, n) { if (!(lnMute && k === 'q')) o(k, n); }; }
lnEl.addEventListener('click', e => {
  if (e.target === lnEl) { lnShut(); return; }
  if (lnS.t && tlTap(e)) return;
  const xa = e.target.closest('a[data-ref]'); if (xa) { e.preventDefault(); e.stopPropagation(); openPeek(xa.dataset.ref); return; }
  const r = e.target.closest('.lnRail button,.lnNg button');
  if (r) { lnEl.classList.remove('railOn'); lnS.list = null; lnGo(+r.dataset.i, 'r'); return; }
  if (lnS.ph === 'q') {
    const jb = e.target.closest('.qzB:not(.on)');
    if (jb) { openB(jb); const row = jb.closest('.qh'); if (row && !row.querySelector('.qzB:not(.on)')) row.classList.remove('qh', 'now'); lnActs(); return; }
    const w = e.target.closest('.qh.wh'); if (w) { lnRev(false, +w.dataset.qs); return; }
  }
  const b = e.target.closest('button[data-a]'); if (b) lnDo(b.dataset.a);
});
function lnDo(a) {
  const S = lnS;
  if (a === 'close') lnShut();
  else if (a === 'rail') lnEl.classList.toggle('railOn');
  else if (a === 'q') { S.ph = 'q'; lnPaint(); }
  else if (a === 'look') { S.ph = 'r'; lnPaint(); }
  else if (a === 'rd') { lnRead(S.ps[S.i]); lnFwd(); }
  else if (a === 'prev') { if (S.i) lnGo(S.i - 1, 'r'); }
  else if (a === 'one') lnRev();
  else if (a === 'all') lnRev(true);
  else if (a === 'hint') lnB.querySelectorAll('.qzB:not(.on)').forEach(x => { x.textContent = x.dataset.a.trim().charAt(0) + '…'; x.classList.add('hn'); });
  else if (a === 'full') { jFull = !jFull; store.set('fi-jfull', jFull ? '1' : '0'); lnPaint(); }
  else if (a === 'ok' || a === 'ng') lnMark(a === 'ok');
  else if (a === 'skip') { S.run.forEach(i => lnRead(S.ps[i])); S.i = S.run[S.run.length - 1]; lnFwd(); }
  else if (a === 'see') { S.ph = 'r'; lnPaint(); }
  else if (a === 'again') { S.list = S.ngs; lnGo(S.ngs[0], 'q'); }
  else if (a === 'rest') lnGo(S.ps.findIndex(p => !lnDone(p)));
  else if (a === 'nx') lnStart(S.nx.ch);
  else if (a === 'sk') { lnShut(); skStart(S.sk); }
  else if (a === 'home') { lnShut(); if (S.t) tShow(''); else goSpecial('overview'); }
  else if (a === 'src' && S.t) { const i = S.i, ch = S.ch; lnShut(); tClear(); tOpenRow(S.ps[i].x[0].key); toast('這是這一段在條文中的位置', [{ t: '回到讀背', pri: true, fn: () => lnStart(ch, i, 'r') }], 12000); }
  else if (a === 'src') { const p = S.ps[S.i], i = S.i, ch = S.ch, el = p.kb || p.els[0]; lnShut(); jumpTo(ch, lnKey(p)); toast('這是這一段在條文中的位置', [{ t: '回到讀背', pri: true, fn: () => lnStart(ch, i, 'r') }], 12000); }
}
document.addEventListener('keydown', e => {
  if (!lnEl.classList.contains('show') || !lnS || e.ctrlKey || e.metaKey || e.altKey || peekEl.classList.contains('show')) return;
  { const z = lnEl.querySelector('.tfg.big'); if (z) { if (e.key === 'Escape' || e.key === ' ') { e.preventDefault(); e.stopImmediatePropagation(); z.classList.remove('big'); } return; } }      // 圖放大時先縮回來
  const k = e.key, f = a => lnEl.querySelector('.qzAct [data-a="' + a + '"]:not(:disabled)'), go = a => { e.preventDefault(); lnDo(a); };
  if (k === ' ' || k === 'Enter') { const a = k === 'Enter' && f('all') ? 'all' : ['q', 'one', 'skip', 'again', 'rest', 'sk', 'nx', 'rd'].find(f); if (a) go(a); else e.preventDefault(); }
  else if (k === '1' && f('ok')) go('ok'); else if (k === '2' && f('ng')) go('ng');
  else if (k === 'ArrowLeft' && f('prev')) go('prev');
  else if (k === 'ArrowRight' && lnS.ph !== 'e' && lnS.i + 1 < lnS.ps.length) { e.preventDefault(); lnS.list = null; lnGo(lnS.i + 1, 'r'); }
}, true);
/* 正文上按「背這段」:直接背畫面上這一段,背完自動接下一段 */
function lnHere() {
  const ch = PG === 'ch' && chapters.find(c => c.id === curChId); if (!ch) return false;
  const top = barEl.getBoundingClientRect().bottom, y = top + (innerHeight - top) * .3;      // 眼睛大多看在畫面偏上三分之一
  const ps = lnPages(ch).map(p => { const b = p.els.filter(e => e.getClientRects().length).map(e => e.getBoundingClientRect()); return { p, a: Math.min(...b.map(r => r.top)), z: Math.max(...b.map(r => r.bottom)) }; }).filter(o => o.a < 1e9);
  if (!ps.length || ps[0].a > y && window.scrollY < innerHeight) { lnStart(ch); return true; }      // 還在章首:從沒走過的那一段開始
  const p = (ps.find(o => o.a <= y && o.z >= y) || ps.find(o => o.a > y) || ps[ps.length - 1]).p;
  const q = lnIds(p); lnStart(ch, p.i, q.j || q.out.length ? 'q' : 'r'); return true;
}
qzHere = function () { if (lnHere()) return; const s = nextStep(); if (s) doStep(s.k); else jzNew(); };
document.getElementById('qzBtn').onclick = () => qzHere();

/* ── 每天背幾段:填了考試日期就自動算 ── */
let lnExam = store.get('fi-exam', ''), lnSet = +store.get('fi-goal', '0') || 0, lnEd = false;
const lnLeft = () => uq(chapters.flatMap(jIds)).filter(id => !lnTried(id)).length;
const lnDays = () => lnExam ? Math.round((new Date(lnExam + 'T00:00:00') - new Date(today() + 'T00:00:00')) / 864e5) : 0;
const lnAuto = (l, D) => { const d = lnDays(); return d > 0 ? Math.max(1, Math.ceil((l + (((D || days)[today()] || {}).n || 0)) / d)) : 10; };
const lnGoal = l => lnSet || lnAuto(l == null ? lnLeft() : l);
nextStep = function () {
  const all = uq(chapters.flatMap(allIds)), rv = all.filter(toReview).length, p = lnNextP(), nw = (days[today()] || {}).n || 0;
  if (rv) return { k: 'rv', n: rv, t: '複習 ' + rv + ' 題' };
  const wk = all.filter(weak).length;
  if (wk && (!p || nw >= lnGoal())) return { k: 'wk', n: wk, t: '再練不熟的 ' + wk + ' 題' };
  return p ? { k: 'ln', p, t: '讀背 第' + p.ch.zh + '章 ' + clip(lnName(p), 10) } : null;
};
doStep = function (k) { if (k === 'rv') qzReview(); else if (k === 'wk') qzStart(uq(chapters.flatMap(allIds)).filter(weak), '不熟清單'); else { const p = lnNextP(); if (p) lnStart(p.ch, p.i); else toast('28 章都讀背過了', [], 3000); } };
/* 讀書面板(兩本共用):I = 這一本的數量 */
function lnPan(box, I) {
  const td = I.td, nw = td.n || 0, g = I.g, l = I.l, p = I.p, c = p && lnCnt(p.ch);
  const step = (k, no, t, sub, dis, ok) => '<button type="button" ' + I.a + '="' + k + '" class="' + ((I.cur === 'sk' ? 'rv' : I.cur) === k ? 'cur' : ok ? 'done' : '') + '"' + (dis ? ' disabled' : '') + '><i>' + (ok ? '✓' : no) + '</i><span><b>' + t + '</b><small>' + sub + '</small></span></button>';
  box.querySelector('.stSteps').innerHTML = step('rv', 1, I.rv ? '複習 ' + I.rv + I.u : I.sk ? '複習大綱 ' + I.sk + ' 張' : '複習', I.rv || I.sk ? '以前背過,今天該再看一次' + (I.rv && I.sk ? ',還有大綱 ' + I.sk + ' 張' : '') : I.tr ? '今天沒有要複習的了' : '背過的,到期會出現在這裡', !I.rv && !I.sk, !I.rv && !I.sk && I.tr) +
    step('ln', 2, I.st ? '繼續讀背' : '開始讀背', p ? esc(lnChN(p.ch)) + ' ' + esc(p.ch.title) + ' › ' + esc(clip(lnName(p), 12)) + ',第 ' + (p.i + 1) + ' / ' + c.n + ' 段' : '28 章都讀背過了', !p, !p) +
    step('wk', 3, '再練不熟的' + (I.wk ? ' ' + I.wk + I.u : ''), I.wk ? '按過「不熟」、還沒答對的' : I.tr ? '目前沒有不熟的' : '按「不熟」的會集中在這裡', !I.wk, !I.wk && I.tr);
  box.querySelector('.stH>span').textContent = !I.tr ? '照 1 → 2 → 3 的順序,亮起來的就是現在該按的' : I.fire > 1 ? '連續 ' + I.fire + ' 天' : '';
  /* 數字各佔一格:今天、考試、累計;不寫成一長串 */
  const d = lnDays(), au = I.au, ok = g * d >= l, etc = [td.q ? '共練 ' + td.q + I.u : '', td.c ? '查核 ' + td.c + ' 條' : ''].filter(Boolean).join(' · ');
  const tl = (k, n, u, v, s, c) => '<div class="tl' + (c || '') + '"><small>' + k + '</small><b>' + n + '<i>' + u + '</i></b>' + (s ? '<em>' + s + '</em>' : '<span class="lnGb"><i style="width:' + Math.min(100, v * 100).toFixed(1) + '%"></i></span>') + '</div>';
  box.querySelector('.stToday').innerHTML = tl('今天新背', nw, ' / ' + g + ' 段', nw / g, '', nw >= g ? ' ok' : '').replace('<div', '<div title="' + esc((nw >= g ? '今天的背完了' : '還差 ' + (g - nw) + ' 段') + (etc ? ';' + etc : '')) + '"') +
    '<button type="button" class="tl ex" ' + I.a + '="ex" title="' + esc(d > 0 ? '考試 ' + lnExam.replace(/-/g, '/') + ';這本還沒背 ' + l + ' 段。按一下修改' : '填考試日期,自動算每天要背幾段') + '"><small>考試</small>' +
    (d > 0 ? '<b>' + d + '<i> 天</i></b><em' + (ok ? '' : ' class="no"') + '>' + (ok ? '每天 ' + g + ' 段背得完' : '背不完,每天要 ' + au + ' 段') + '</em>' : lnExam ? '<b class="s">' + (d ? '日期過了' : '就是今天') + '</b><em>按一下修改</em>' : '<b class="s">填日期</b><em>自動算每天幾段</em>') + '</button>' +
    I.tot.map(z => tl(z[0], z[1], ' / ' + z[2] + ' ' + z[3], z[1] / z[2])).join('');
  let x = box.querySelector('.stEx'); if (!x) { x = document.createElement('div'); x.className = 'stEx'; box.querySelector('.stToday').after(x); }
  x.hidden = !lnEd; x.innerHTML = lnEd ? '<label>考試日期 <input type="date" class="exD" value="' + esc(lnExam) + '" min="' + today() + '"></label><label>每天新背 <input type="number" class="exN" min="1" max="200" value="' + (I.set || '') + '" placeholder="' + au + '"> 段</label><span>段數留白就自動算:' + (d > 0 ? '還沒背的 ' + l + ' 段 ÷ ' + d + ' 天' : '沒填考試日期時是 10 段') + '</span><button type="button" ' + I.a + '="exok">好了</button>' : '';
}
/* 按「好了」:日期兩本共用,每天段數各記各的 */
function lnExOk(box, t) {
  const D = box.querySelector('.exD').value, n = parseInt(box.querySelector('.exN').value, 10), v = n > 0 ? Math.min(200, n) : 0;
  lnExam = /^\d{4}-\d\d-\d\d$/.test(D) ? D : ''; store.set('fi-exam', lnExam); lnEd = false;
  if (t) { tlSet = v; store.set('ft-goal', String(v)); } else { lnSet = v; store.set('fi-goal', String(v)); }
}
/* 清單上的讀背鈕:底色填到哪裡,就是背到哪裡(兩本共用) */
function lnRw(b, c) {
  const all = c.d >= c.n; b.innerHTML = (all ? '✓ 讀背' : '讀背') + ' <small>' + (all ? '完成' : c.d + '/' + c.n) + '</small>'; b.style.setProperty('--p', (c.d / c.n * 100).toFixed(1) + '%');
  b.title = (all ? '這一章 ' + c.n + ' 段都背過了,再走一次' : c.d ? '背過 ' + c.d + ' / ' + c.n + ' 段,從下一段接著' : '共 ' + c.n + ' 段:讀一段、背一段,自動接下一段');
}
function lnPanel() {
  const box = document.getElementById('ovStudy'), sp = box && box.querySelector('.stSteps'); if (!sp) return;
  const all = uq(chapters.flatMap(allIds)), l = lnLeft(), s = nextStep();
  lnPan(box, { a: 'data-ln', u: ' 題', rv: all.filter(toReview).length, sk: skDue(false).length, wk: all.filter(weak).length, l, g: lnGoal(l), set: lnSet, au: lnAuto(l), td: days[today()] || {}, cur: s ? s.k : '', p: lnNextP(), tr: l < uq(chapters.flatMap(jIds)).length, st: Object.keys(lnR).length, tot: stTot, fire: streak() });
  { const m = box.querySelector('.stMore'), b = m.querySelector('[data-sk]') || document.createElement('button'), a = m.querySelector('[data-st="tp"]'); b.type = 'button'; b.dataset.sk = 'k'; b.title = '每一大項有哪些項目,遮起來一項一項想;一次 6 張'; b.innerHTML = skBtn(false); if (a) a.before(b); }
  stRec(box);
  document.querySelectorAll('.ovRw .ovLn').forEach(b => lnRw(b, lnCnt(chapters.find(c => c.id === b.closest('.ovRw').dataset.ch))));
}
document.getElementById('overview').addEventListener('click', e => {
  const c = e.target.closest('.ovLn'), b = e.target.closest('[data-ln]');
  if (c) { e.stopPropagation(); lnStart(chapters.find(x => x.id === c.closest('.ovRw').dataset.ch)); return; }
  if (!b) return; e.stopPropagation(); const k = b.dataset.ln;
  if (k === 'ex') { lnEd = true; lnPanel(); const i = document.querySelector('#ovStudy .exD'); if (i) i.focus(); }
  else if (k === 'exok') { lnExOk(document.getElementById('ovStudy')); lnPanel(); }
  else doStep(k);
}, true);
document.getElementById('overview').addEventListener('change', e => { if (e.target.matches('.exD')) { const n = document.querySelector('#ovStudy .exN').value; lnExam = e.target.value || ''; store.set('fi-exam', lnExam); lnPanel(); document.querySelector('#ovStudy .exN').value = n; } });
document.querySelectorAll('.ovRw .ovAct').forEach(a => { const b = document.createElement('button'); b.type = 'button'; b.className = 'ovLn'; a.before(b); });
{ const o = paintStudy; paintStudy = function (x) { o(x); lnPanel(); }; }
{ const o = paintStBar; paintStBar = function (ch) { o(ch); const b = document.querySelector('#ch' + CSS.escape(ch.id) + ' .stBar'); if (!b) return; const c = lnCnt(ch), t = document.createElement('button'); t.type = 'button'; t.className = 'stLn'; t.dataset.a = 'ln'; t.innerHTML = (c.d >= c.n ? '再讀背一次' : c.d ? '接著讀背' : '讀背') + ' <small>' + c.d + '/' + c.n + ' 段</small>'; t.title = '一段一段來:讀一段、背一段,自動接下一段'; b.querySelector('.stR').after(t); }; }
document.getElementById('chapters').addEventListener('click', e => { const b = e.target.closest && e.target.closest('.stBar [data-a="ln"]'); if (b) { e.stopPropagation(); lnStart(chOf(b)); } }, true);
{ const o = resetStudy; resetStudy = function () { const r = lnR, ps = store.get('fi-ln') || '', d = Object.assign({}, days[today()]); lnR = {}; store.set('fi-lnr', '{}'); store.set('fi-ln', ''); if (days[today()]) delete days[today()].n; o(); const u = toastEl.querySelector('button.pri'), f = u && u.onclick; if (u) u.onclick = () => { lnR = r; store.set('fi-lnr', JSON.stringify(r)); store.set('fi-ln', ps); if (d.n) { (days[today()] = days[today()] || {}).n = d.n; store.set('fi-days', JSON.stringify(days)); } f(); }; }; }

chapters.forEach(c => { if (c.rendered) paintStBar(c); }); paintStudy();

/* ── 上一頁:瀏覽器、滑鼠側鍵、手機的返回鍵,都退回工具裡的前一步(關視窗 → 回剛才那一頁),不會直接離開 ── */
const hv = []; let hvNow = false, hvOff = false, hvT = 0;
try { history.replaceState({ fi: 0 }, ''); } catch (_) {}
const hvPlace = () => ({ pg: PG, fq: !bookT && document.body.classList.contains('finding') ? document.getElementById('ovQ').value : '', t: bookT, tid: bookT ? tId() : '', ch: (document.querySelector('#chapters>.chap.open') || {}).id || '', y: window.scrollY, bk: backStack.length });
function hvAdd(r) {                          // 前一步已經關掉的那格直接沿用,不會越按越多
  while (hv.length && hv[hv.length - 1].dead) hv.pop();
  hv.push(r); const d = hv.length;
  try { if ((history.state && history.state.fi || 0) >= d) history.replaceState({ fi: d }, ''); else history.pushState({ fi: d }, ''); } catch (_) {}
}
function hvGo() {                            // 要換地方之前呼叫;同一個動作只記一次
  if (hvOff || hvNow) return; hvNow = true; setTimeout(() => { hvNow = false; });
  const p = hvPlace(), l = hv[hv.length - 1]; if (l && l.p && !l.dead && l.p.ch === p.ch && l.p.pg === p.pg && l.p.fq === p.fq && l.p.t === p.t && l.p.tid === p.tid && Math.abs(l.p.y - p.y) < 30) return;
  hvAdd({ p });
}
function hvBack(p) {
  if (p.t !== bookT) setBook(p.t, true);
  if (p.t) { if (tId() !== p.tid) tShow(p.tid, true); }
  else {
    const c = p.ch && chapters.find(c => 'ch' + c.id === p.ch), op = document.querySelector('#chapters>.chap.open');
    if (c) { if (!op || op.id !== p.ch) focusChapter(c, { scroll: false }); } else if (p.fq) setFind(p.fq); else { if (clearFind) clearFind(); if (PG !== p.pg) pgSet(p.pg); }
  }
  while (backStack.length > p.bk) backStack.pop();
  window.scrollTo({ top: p.y, behavior: 'instant' }); if (p.t) tSpy(); else updateBar(true); paintBack();
}
window.addEventListener('popstate', e => {
  const d = e.state && e.state.fi || 0; if (d >= hv.length) { if (d > hv.length) history.back(); return; }      // 重新整理前留下的舊紀錄,略過
  const l = hv.splice(d), live = l.filter(r => !r.dead); clearTimeout(hvT); hvOff = true; hvT = setTimeout(() => { hvOff = false; }, 60);
  if (!live.length) { hvOff = false; history.back(); return; }      // 都是已經關掉的,再往前一步
  live.reverse().forEach(r => { if (r.el) { if (r.el.id === 'side') drawer(false); else if (r.el.classList.contains('show')) dlgShow(r.el, false); } else hvBack(r.p); });
});
{ const o = dlgShow; dlgShow = function (el, on) {
  const was = el.classList.contains('show'); o(el, on);
  if (hvOff || was === !!on) return;
  if (on) hvAdd({ el }); else hv.forEach(r => { if (r.el === el) r.dead = true; });
}; }
{ const o = drawer; drawer = function (on) { const was = side.classList.contains('open'); o(on); if (hvOff || was === !!on || !isMobile()) return; if (on) hvAdd({ el: side }); else hv.forEach(r => { if (r.el === side) r.dead = true; }); }; }
{ const w = f => function () { hvGo(); return f.apply(this, arguments); }; focusChapter = w(focusChapter); goSpecial = (f => function () { f.apply(this, arguments); setHash(''); })(w(goSpecial)); remember = w(remember); setBook = (f => function (t) { if (!!t !== bookT) hvGo(); return f.apply(this, arguments); })(setBook); tShow = (f => function (id) { if (tId() !== id) hvGo(); return f.apply(this, arguments); })(tShow); }
{ const o = goBack; goBack = function () { hvOff = true; o(); hvOff = false; const l = hv[hv.length - 1]; if (l && l.p) l.dead = true; }; }
/* 網址改變:只有使用者自己改網址時才換頁,按上一頁造成的不算 */
window.removeEventListener('hashchange', route); window.addEventListener('hashchange', () => { if (!hvOff) route(); });
window.removeEventListener('hashchange', tRoute); window.addEventListener('hashchange', () => { if (!hvOff) tRoute(); });
/* 看總覽、重點數值、資料說明時,側欄標在那一項 */
{ const S = [...document.querySelectorAll('#toc .t.special')], K = ['overview', 'quick', 'meta'], o = updateBar;
  updateBar = function (f) { o(f); if (scrim.classList.contains('show')) return; const c = curChId ? -1 : Math.max(0, K.indexOf(probe().special)); S.forEach((e, i) => e.classList.toggle('on', i === c)); if (c >= 0) document.querySelectorAll('#toc .t[data-ch].on').forEach(e => e.classList.remove('on')); };
  updateBar(true); }
