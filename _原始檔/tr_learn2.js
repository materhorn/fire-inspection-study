
/* ════ 第三十八輪:測試報告書的逐段讀背 —— 和檢修基準共用同一個視窗、同一套按鍵;紀錄鍵 ft- 開頭 ════ */
let tlR = readJ('ft-lnr', {}), tlSet = +store.get('ft-goal', '0') || 0, tDays = readJ('ft-days', {});
function tDay(k, n) { const d = today(), o = tDays[d] || (tDays[d] = {}); o[k] = (o[k] || 0) + (n || 1); store.set('ft-days', JSON.stringify(tDays)); }
/* 切段:同一個項目底下連續的小項放在一起(約 8 行),一項不拆成兩段 */
function tlPages(b) {
  if (b._ln) return b._ln;
  const out = [], R = tOf(b), up = x => x.r.p.slice(0, -1), wt = x => x.cl.reduce((a, c) => a + 1 + c.sub.length * .7, 0), leaf = x => [x.r.p[x.r.p.length - 1]].concat(x.r.also || []).join('、');
  for (let i = 0, j; i < R.length; i = j + 1) {
    const u = up(R[i]), q = R[i].q, run = []; j = i; while (R[j + 1] && R[j + 1].q === q && up(R[j + 1]).join('›') === u.join('›')) j++;
    for (let a = i, k; a <= j; a = k + 1) { let n = wt(R[a]); k = a; while (k < j && (n + wt(R[k + 1]) <= 8 || k + 1 === j && n + wt(R[j]) <= 10.5)) n += wt(R[++k]); run.push(R.slice(a, k + 1)); }
    run.forEach((x, m) => {
      const one = x.length < 2, nm = one ? leaf(x[0]) : u.length ? u[u.length - 1] + (run.length > 1 ? '(' + (m + 1) + '/' + run.length + ')' : '') : x.map(leaf).join('、');
      out.push({ ch: b, u: q, x, k: 't' + x[0].key, i: out.length, els: [], path: [], un: q.k ? q.k + '、' + q.name : q.name || '', up: one ? u : u.slice(0, -1), nm, rp: x.every(y => y.nb || y.rep), q: { j: x.some(y => !y.nb) ? 't' + x[0].key : '', inn: [], out: [] } });
    });
  }
  return (b._ln = out);
}
const tlOwn = x => x.nb || !!tQ[x.key];
const tlDone = p => !!tlR[p.k] || !!p.q.j && p.x.every(tlOwn);
const tlDup = p => !!p.q.j && !tlDone(p) && p.x.every(x => x.nb || tGood(x.key));      // 每一項都在別的地方背過而且記得
const tlMs = p => !p.q.j ? tlR[p.k] ? 'rd' : '' : !tlDone(p) ? tlDup(p) ? 'sa' : '' : p.x.some(x => tQ[x.key] && !tQ[x.key][2]) ? 'ng' : p.x.every(x => x.nb || tGood(x.key)) ? 'ok' : 'rd';
const tlFrom = p => { const x = p.x.find(x => !x.nb && !tQ[x.key]), t = x && x.tw.find(y => tQ[y.key] && tQ[y.key][2]); return !t ? '前面' : t.b === p.ch ? '本章前面' : tN(t.b); };
/* 畫面:測試項目|測試方法|判定要領;只有一項時項目名就是標題,不另外佔一欄 */
function tlPaint(p) {
  const S = lnS, q = S.ph === 'q', one = p.x.length < 2, b = p.ch; let pv = null;
  S.bad = new Set(); lnB.classList.remove('tlOk');
  const line = c => [[c.l, c.s]].concat(c.sub), full = ([l, s], i) => l === '#' ? tTbl(s) : l === '%' ? tFig(s) : '<div class="wh' + (i ? ' sb' : '') + '">' + (l ? '<i class="lab">' + esc(l) + '</i>' : '') + '<span>' + tNum(s, 1) + '</span></div>';
  const row = (x, i) => {
    const m = tMk(x.r), same = m === pv; pv = m;
    const df = q ? [] : tDf(b.id).filter(z => z[2][2] === x.key);
    const jd = q && !x.nb ? '<ul class="tzJ">' + x.cl.map(c => '<li class="' + (c.hd ? 'hd' : 'qh') + '">' + line(c).map(jFull && !c.hd ? full : tzLine).join('') + '</li>').join('') + '</ul>'
      : '<ul>' + x.cl.map(c => '<li>' + (c.l ? '<i class="lab">' + esc(c.l) + '</i>' : '') + '<div class="tx">' + tNum(c.s, 1) + c.sub.map(tSub).join('') + '</div></li>').join('') + '</ul>';
    return '<div class="tR">' + (one ? '' : '<div class="tN">' + tLeaf(x.r) + (x.rep ? '<span class="tlS">同' + tN(x.tw[0].b) + '</span>' : '') + (q && !x.nb ? '<button type="button" class="tlB" data-i="' + i + '" aria-pressed="false">不熟</button>' : '') + '</div>') +
      '<div class="tM"><i class="tc">測試方法</i>' + (same ? '<span class="tlS">〃 同上</span>' : tMeth(x)) + '</div><div class="tJ"><i class="tc">判定要領</i>' + jd +
      df.map(z => '<p class="tlX">⇄ 兩本不一樣:檢修基準寫 <b>' + esc(z[3][0]) + '</b>' + (z[3][1] ? '(' + esc(z[3][1]) + ')' : '') + '</p>').join('') + '</div></div>';
  };
  lnB.innerHTML = '<div class="lnP">' + esc([p.un].concat(p.up).filter(Boolean).join(' › ')) + '</div><div class="lnHd"><h3 class="lnH">' + esc(clip(p.nm, 46)) + (one && p.x[0].rep ? '<span class="tlS">同' + tN(p.x[0].tw[0].b) + '</span>' : '') + '</h3>' +
    (q ? '<div class="lnTl"><button type="button" data-a="look">再看原文</button><button type="button" data-a="hint">給首字</button><button type="button" data-a="full">' + (jFull ? '換成填空(較好記)' : '整句遮住(較難)') + '</button></div>' : '') + '</div>' +
    (!p.i && b.nt ? '<div class="tNt">' + b.nt.map(s => '<p>' + esc(s) + '</p>').join('') + '</div>' : '') +
    '<div class="tlR' + (one ? ' one' : '') + '"><div class="tlH" aria-hidden="true">' + (one ? '' : '<span>測試項目</span>') + '<span><i class="w">測試方法</i></span><span><i class="j">判定要領</i></span></div>' + p.x.map(row).join('') + '</div>';
  const l = lnB.querySelectorAll('.tzJ li.qh'); let n = 0;
  l.forEach(li => { if (!li.querySelector('.qzB,.wh')) li.classList.remove('qh'); else li.dataset.qs = n++; });
  S.m = n; lnB.scrollTop = 0; lnActs();
}
/* 全部翻開之後:記得/不熟;有好幾項時可以只點不熟的那幾項 */
function tlAct() {
  const S = lnS, n = S.bad.size, m = S.ps[S.i].x.filter(x => !x.nb).length;
  lnB.classList.add('tlOk');
  lnEl.querySelector('.lnKey').textContent = m > 1 ? '只有幾項不熟時,先點那幾項的「不熟」 · 鍵盤:1 ' + (n ? '記好了' : '全部記得') + ' · 2 全部不熟' : '鍵盤:1 記得 · 2 不熟 · ← 上一段 · Esc 離開';
  return (n ? '' : '<button type="button" class="ng" data-a="ng">✗ ' + (m > 1 ? '全部不熟' : '不熟') + '</button>') + '<button type="button" class="ok" data-a="ok">✓ ' + (n ? (n < m ? n + ' 項不熟,其他記得,下一段' : m + ' 項都不熟,下一段') : m > 1 ? '全部記得,下一段' : '記得,下一段') + '</button>';
}
function tlTap(e) {                         // 視窗裡這本特有的按鈕;處理掉了就回 true
  const f = e.target.closest('.tfg'); if (f) { f.classList.toggle('big'); return true; }
  const b = e.target.closest('.tlB'); if (b) { const i = +b.dataset.i, B = lnS.bad; if (B.has(i)) B.delete(i); else B.add(i); b.setAttribute('aria-pressed', B.has(i)); lnActs(); return true; }
  const li = lnS.ph === 'q' && !e.target.closest('.qzB,summary,a') && e.target.closest('.tzJ li.qh'); if (li) { lnOpen(li); lnActs(); return true; }
  return false;
}
function tlMark(v) {
  const S = lnS, p = S.ps[S.i], g = tlGoal(), a = (tDays[today()] || {}).n || 0, X = p.x.map((x, i) => [x, i]).filter(z => !z[0].nb);
  if (X.some(z => !tRec(z[0].key))) tDay('n');
  X.forEach(([x, i]) => tSet(x.key, v && !S.bad.has(i))); tDay('q', X.length);
  S.res[S.i] = v && !S.bad.size ? 1 : 0; lnRead(p); lnFwd();
  const b = (tDays[today()] || {}).n || 0;
  if (b > a && b === g) toast('今天要背的 ' + g + ' 段背完了,想繼續也可以', [{ t: '回設備總覽', fn: () => { lnShut(); tShow(''); } }], 8000);
}
/* ── 總覽的讀書面板:1 複習 → 2 讀背 → 3 再練不熟的 ── */
const tlUni = () => tRows.filter(x => !x.nb && x.tw[0] === x);      // 好幾章共用的同一項只算一次
const tlLast = x => x.tw.filter(y => tQ[y.key]).sort((a, b) => (tQ[a.key][3] || '') < (tQ[b.key][3] || '') ? 1 : -1)[0];
const tlRv = () => tlUni().map(tlLast).filter(x => x && tDueR(tQ[x.key]) <= today()).map(x => x.key).sort((a, b) => tQ[a][2] - tQ[b][2] || (tDueR(tQ[a]) < tDueR(tQ[b]) ? -1 : 1));
const tlWk = () => tRows.filter(x => tQ[x.key] && !tQ[x.key][2]).map(x => x.key);
const tlNw = () => tlUni().filter(x => !tlLast(x)).map(x => x.key);
const tlLeft = () => TRB.reduce((n, b) => n + tlPages(b).filter(p => !p.rp && !tlDone(p)).length, 0);
const tlGoal = l => tlSet || lnAuto(l == null ? tlLeft() : l, tDays);
function tlStep() {
  const rv = tlRv().length, wk = tlWk().length, p = lnNextP(null, true), nw = (tDays[today()] || {}).n || 0;
  if (rv) return { k: 'rv', t: '複習 ' + rv + ' 項' };
  if (wk && (!p || nw >= tlGoal())) return { k: 'wk', t: '再練不熟的 ' + wk + ' 項' };
  return p ? { k: 'ln', t: '讀背 ' + tN(p.ch) + ' ' + clip(p.nm, 10) } : null;
}
function tlGo(k) {
  if (k === 'rv') tzStart(tlRv().slice(0, 30), '複習', true);      // 一次最多 30 項
  else if (k === 'wk') tzStart(tlWk(), '不熟的項目', true);
  else { const p = lnNextP(null, true); if (p) lnStart(p.ch, p.i); else toast('28 章都讀背過了', [], 3000); }
}
function tlNext(ng) { const s = tlStep(); return !s || s.k === 'wk' && ng ? '' : '<button type="button" class="' + (ng ? 'sub' : 'show') + '" data-a="step">下一步:' + esc(s.t) + ' ›</button>'; }
function tlPanel() {
  const box = document.getElementById('tStudy'); if (!box) return;
  if (!box.firstChild) box.innerHTML = '<div class="stH"><b>讀書</b><span></span></div><div class="ocSteps stSteps"></div><div class="stToday"></div><div class="stMore"></div>';
  const l = tlLeft(), s = tlStep(), tr = Object.keys(tQ).length > 0, U = tlUni(), nw = tlNw().length, all = tRows.filter(x => !x.nb);
  lnPan(box, { a: 'data-tl', u: ' 項', rv: tlRv().length, sk: skDue(true).length, wk: tlWk().length, l, g: tlGoal(l), set: tlSet, au: lnAuto(l, tDays), td: tDays[today()] || {}, cur: s ? s.k : '', p: lnNextP(null, true), tr, st: Object.keys(tlR).length, tot: [['讀完', TRB.filter(b => tlPages(b).every(tlDone)).length, TRB.length, '章'], ['判定記得', all.filter(x => tGood(x.key)).length, all.length, '項']] });
  box.querySelector('.stMore').innerHTML = '<span>單獨練習</span>' + (nw ? '<button type="button" data-tl="nw" title="依條文順序一次 20 項;好幾章共用的同一項只算一次">背判定</button>' : '') + '<button type="button" data-sk="t" title="每一大項有哪些項目,遮起來一項一項想;一次 6 張">' + skBtn(true) + '</button>' +
    '<button type="button" data-ch="n" title="兩本都有的設備,數字放在一起;先列寫得不一樣的">兩本的數字對照<small>' + T_DFN + ' 項不一樣</small></button>';
  stRec(box, true);
}
function tlHead() {                         // 章首與總覽卡片上的進度
  const cn = (b, a, d, n) => (b.d >= b.n ? d : b.d ? '接著讀背' : n) + ' <small>' + b.d + ' / ' + b.n + ' 段</small>';
  tb.querySelectorAll('.thRw .ovLn').forEach(e => lnRw(e, lnCnt(TRB.find(b => b.id === e.closest('.thRw').dataset.ch))));
  const h = tb.querySelector('.tLnB'); if (!h || !tCur) return;
  const sk = skCards(tCur), sn = sk.filter(c => skTd(c) && skTd(c)[2]).length;
  h.innerHTML = '<button type="button" class="stLn" data-tl="ln" title="一段一段來:讀一段、背一段,自動接下一段">' + cn(lnCnt(tCur), 0, '再讀背一次', '讀背') + '</button>' + (sk.length ? '<button type="button" data-sk="ch" title="每一組有哪些項目,遮起來一項一項想">背大綱 <small>' + (sn ? sn + '/' : '') + sk.length + ' 張</small></button>' : '') + '<button type="button" data-t="qz">背判定 <small>' + tCnt(tCur).n + ' 項</small></button>';
}
{ const o = tPaint; tPaint = function () { o(); tlPanel(); tlHead(); }; }
function tlClick(b) {
  const a = b.dataset.tl, c = b.closest('.thRw'), ch = c ? TRB.find(x => x.id === c.dataset.ch) : tCur, box = document.getElementById('tStudy');
  if (a === 'here') tlHere();
  else if (a === 'ln' && ch) lnStart(ch);
  else if (a === 'qz') tzStart(tOf(ch).map(x => x.key), tN(ch) + ' ' + ch.title);
  else if (a === 'ck') { tShow(ch.id); if (!tCkOn) tb.querySelector('[data-t="ck"]').click(); }
  else if (a === 'nw') tzStart(tlNw().slice(0, 20), '沒背過的', true);
  else if (a === 'mask') { setTMask(tMask + 1); tlPanel(); }
  else if (a === 'ex') { lnEd = true; tlPanel(); box.querySelector('.exD').focus(); }
  else if (a === 'exok') { lnExOk(box, true); tlPanel(); lnPanel(); }
  else if (a === 'reset') tlReset();
  else tlGo(a);
}
tb.addEventListener('change', e => { if (!e.target.matches('.exD')) return; const box = document.getElementById('tStudy'), n = box.querySelector('.exN').value; lnExam = e.target.value || ''; store.set('fi-exam', lnExam); tlPanel(); box.querySelector('.exN').value = n; });
function tlReset() {
  const o = [tQ, tlR, tDays[today()], store.get('ft-ln', ''), skT], sv = () => { store.set('ft-qz', JSON.stringify(tQ)); store.set('ft-sk', JSON.stringify(skT)); store.set('ft-lnr', JSON.stringify(tlR)); store.set('ft-days', JSON.stringify(tDays)); tPaint(); };
  tQ = {}; tlR = {}; skT = {}; if (o[2]) tDays[today()] = {}; store.set('ft-ln', ''); sv();
  toast('已重設測試報告書的讀書紀錄(檢修基準的不受影響)', [{ t: '復原', pri: true, fn: () => { tQ = o[0]; tlR = o[1]; skT = o[4]; if (o[2]) tDays[today()] = o[2]; store.set('ft-ln', o[3]); sv(); } }], 10000);
}
/* 「背這段」:背畫面上這一段,背完自動接下一段;在總覽就做現在該做的那一步 */
function tlHere() {
  if (!tCur) { const s = tlStep(); if (s && !tPgN) tlGo(s.k); return; }
  const top = document.getElementById('tbBar').getBoundingClientRect().bottom, y = top + (innerHeight - top) * .3, R = [...tb.querySelectorAll('.tR')].filter(e => e.getClientRects().length).map(e => [e, e.getBoundingClientRect()]),
    r = R.length && !(R[0][1].top > y && window.scrollY < innerHeight) && (R.find(z => z[1].top <= y && z[1].bottom >= y) || R.find(z => z[1].top > y) || R[R.length - 1])[0];
  const p = r && tlPages(tCur).find(p => p.x.some(x => x.key === r.dataset.k));
  if (p) lnStart(tCur, p.i, p.q.j ? 'q' : 'r'); else lnStart(tCur);
}
if (tb.firstChild) { tRender(); tSpy(); }
