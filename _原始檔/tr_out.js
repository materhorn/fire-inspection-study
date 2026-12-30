
/* ════ 第三十九輪:背大綱 —— 每一大項「有哪些項目」一張卡;只用條文原來的標題,先看一遍、遮起來、一項一項對 ════ */
let skK = readJ('fi-sk', {}), skT = readJ('ft-sk', {}), skS = null;      // {卡片鍵:[記得次數, 不熟次數, 最近一次, 日期, 盒號, 下次複習日]}
const skNum = /^(?:（[一二三四五六七八九十]+）|[0-9０-９]+、|（[０-９]+）|[A-ZＡ-Ｚ][.．、])/;
/* 編號的數字:（十二）→ 12、３、→ 3;沒有編號 → 0 */
const skNo = s => { let m = s.match(/^（([一二三四五六七八九十]+)）/); if (m) { const z = '一二三四五六七八九', [a, b] = m[1].includes('十') ? m[1].split('十') : ['', m[1]]; return (m[1].includes('十') ? (a ? z.indexOf(a) + 1 : 1) * 10 : 0) + (b ? z.indexOf(b) + 1 : 0); } m = s.match(/^([0-9０-９]+)、/); return m ? +m[1].normalize('NFKC') : 0; };
/* 檢修基準:照條文標題的層級抽。(一)(二)是第一層、1、2、是第二層;擷取時掉了編號的標題,看前後的編號補不補得上來決定是第一層還是底下的小項 */
function skTree(u, ps) {
  const H = [...u.querySelectorAll('.n')].filter(e => !e.closest('.kwblock')).map(e => {
    const lv = +((e.className.match(/\bl(\d)\b/) || [])[1] || 0), nx = e.nextElementSibling, t = txOf(e).trim(), hd = e.classList.contains('hn') || !!(nx && nx.classList.contains('lvl') && nx.querySelector('.kwblock'));
    const jn = t.match(/^(自動式啟動裝置|自動啟動裝置|直降式救助袋|連結管及集合管)(?=偵煙|火災探測|除了|準用)/), lb = e.querySelector(':scope>.lab');      // 標題和內文黏在同一行的五處
    const nm = (jn ? (lb ? lb.textContent : '') + jn[1] : hdTx(e)).replace(/(?<=[\u4e00-\u9fff]) (?=[\u4e00-\u9fff])/g, '').replace(/依下列方式.*$|。$/, '');
    return { e, lv, nm, no: skNo(nm), ok: hd || !!jn || lv > 1 && lv < 4 && t.length <= 20 && !/。/.test(t) };
  }).filter(h => h.ok && h.lv < 4 && h.lv !== 1);
  const at = h => (ps.find(p => p.path.includes(h.e)) || ps.find(p => p.els[0] === h.e || h.e.compareDocumentPosition(p.els[0]) & 4) || ps[ps.length - 1]).i, top = []; let last = 0;
  H.forEach((h, i) => {
    let lv = h.lv;
    if (!lv) {                              // 沒有編號
      const p2 = top[top.length - 1], nx = H.slice(i).findIndex(x => x.lv === 2), run = H.slice(i, nx < 0 ? H.length : i + nx).filter(x => !x.lv).length, nn = nx < 0 ? 0 : H[i + nx].no;
      if (!top.length || !nn || nn > top.length + run) lv = 2; else if (last === 3) return; else lv = p2 ? 3 : 2;
    } else last = lv;
    const o = { nm: h.nm, i: at(h), sub: [] };
    if (lv === 2) { if (h.lv === 0) last = 2; if (!top.some(z => z.nm === o.nm)) top.push(o); } else if (top.length && !top[top.length - 1].sub.some(z => z.nm === o.nm)) top[top.length - 1].sub.push(o);
  });
  top.forEach(o => { let n = 0; if (o.sub.some(s => { const k = skNo(s.nm); return k && k !== ++n; })) o.sub = []; });      // 底下的編號不連續,表示那幾行是內文不是標題
  return top;
}
const skR = t => t ? skT : skK;
/* 一章的卡片:大項 → 第一層標題 → 第二層標題;沒有再分小項的大項不出卡 */
function skCards(ch) {
  if (ch._sk) return ch._sk;
  const by = new Map(), out = [];
  lnPages(ch).forEach(p => { if (!by.has(p.u)) by.set(p.u, []); by.get(p.u).push(p); });
  by.forEach((ps, u) => {
    const top = [], put = (a, p) => { let L = top; a.slice(0, 2).forEach(nm => { let o = L.find(z => z.nm === nm); if (!o) L.push(o = { nm, i: p.i, sub: [] }); L = o.sub; }); };
    if (ps[0].x) ps.forEach(p => p.x.forEach(x => { const a = x.r.p.slice(); a[a.length - 1] = [a[a.length - 1]].concat(x.r.also || []).join('、'); put(a, p); })); else top.push(...skTree(u, ps));
    if (top.length > 1 || top.length && top[0].sub.length > 1) out.push({ ch, t: !!ch.parts, k: lnKey(ps[0]), un: lnUn(ps[0]), p: ps[0], top });
  });
  return (ch._sk = out);
}
const skAll = t => (t ? TRB : chapters).flatMap(skCards), skTd = c => skR(c.t)[c.k];
const skDue = t => { const d = today(), R = skR(t); return Object.keys(R).length ? skAll(t).filter(c => R[c.k] && (R[c.k][5] || d) <= d) : []; };
const skNew = t => skAll(t).filter(c => !skTd(c));
function skRec(c, v) {
  const R = skR(c.t), r = R[c.k] || [0, 0, 0, '', 0, ''], early = v && r[2] && r[5] > today();
  r[v ? 0 : 1]++; r[2] = v ? 1 : 0; r[3] = today();
  if (!early) { r[4] = v ? Math.min((r[4] || 0) + 1, 5) : 0; r[5] = addDays(today(), GAP[r[4]]); }
  R[c.k] = r; store.set(c.t ? 'ft-sk' : 'fi-sk', JSON.stringify(R)); if (c.t) tDay('q'); else logDay('q');
}
const skEl = document.createElement('div'); skEl.id = 'outl'; skEl.className = 'dlg'; skEl.setAttribute('role', 'dialog'); skEl.setAttribute('aria-modal', 'true'); skEl.setAttribute('aria-label', '背大綱');
skEl.innerHTML = '<div class="box"><div class="lnTop"><b class="lnT"></b><span class="lnN1"></span><button type="button" data-a="src">看條文</button><button type="button" data-a="close">離開</button></div><div class="qzBar lnBar"><i></i></div><div class="skB"></div><div class="qzAct"></div><div class="qzKey lnKey"></div></div>';
document.body.appendChild(skEl);
const skB = skEl.querySelector('.skB');
/* 開始背一疊卡:沒背過的先看一遍,背過的直接遮起來 */
function skStart(list) {
  if (!list.length) { toast('這裡沒有大綱可以背', [], 2500); return; }
  skS = { l: list, i: 0, ph: '', res: {} }; skGo(0); dlgShow(skEl, true);
}
function skChip(t) { const n = skNew(t), w = skAll(t).filter(c => skTd(c) && !skTd(c)[2]); skStart(n.length ? n.slice(0, 6) : w.length ? w : skAll(t)); }
function skGo(i) { const S = skS; S.i = i; S.ph = i >= S.l.length ? 'e' : skTd(S.l[i]) ? 'q' : 'r'; skPaint(); }
const skUn = c => c.un.replace(/^.*?、/, '').replace(/[（(](?=.{12})[^]*$/, '');      // 大項名稱後面的長括號不放進題目
const skNm = (o, on) => { const m = o.nm.match(skNum), w = m ? o.nm.slice(m[0].length) : o.nm; return (m ? '<i>' + esc(m[0]) + '</i>' : '') + '<button type="button" class="skW' + (on ? ' on' : '') + '" data-i="' + o.i + '" data-w="' + esc(w) + '" style="--w:' + Math.max(3, w.length + 1.2) + 'em"' + (on ? ' title="看這一段條文"' : '') + '>' + (on ? esc(w) : '?') + '</button>'; };
function skPaint() {
  const S = skS, c = S.l[Math.min(S.i, S.l.length - 1)], on = S.ph === 'r', n = S.l.length;
  skEl.querySelector('.lnT').textContent = S.ph === 'e' ? '背大綱' : lnChN(c.ch) + ' ' + c.ch.title;
  skEl.querySelector('.lnN1').innerHTML = S.ph === 'e' ? '' : '大綱 第 <b>' + (S.i + 1) + '</b> / ' + n + ' 張';
  skEl.querySelector('.lnBar i').style.width = (Object.keys(S.res).length / n * 100) + '%';
  skEl.querySelector('[data-a="src"]').hidden = S.ph === 'e';
  skEl.querySelector('.lnKey').textContent = S.ph === 'e' ? '' : S.ph === 'q' ? '鍵盤:空白鍵 看下一項 · Enter 全部翻開 · 1 記得 · 2 不熟 · ← 上一張 · Esc 離開' : '鍵盤:空白鍵 遮起來背 · ← 上一張 · Esc 離開';
  if (S.ph === 'e') { skEnd(); return; }
  const u = skUn(c), sb = c.top.reduce((a, o) => a + o.sub.length, 0);
  skB.innerHTML = '<div class="lnHd"><h3 class="lnH">' + (u ? esc(u) + ',有哪些項目?' : '有哪些測試項目?') + '</h3>' + (on ? '' : '<div class="lnTl"><button type="button" data-a="look">再看一遍</button><button type="button" data-a="hint">給首字</button></div>') + '</div>' +
    '<p class="skH">共 <b>' + c.top.length + '</b> 項' + (sb ? ',底下再分 ' + sb + ' 小項' : '') + '。' + (on ? '先照順序看一遍,再遮起來。' : '先自己說一遍,再一項一項對。') + '</p>' +
    '<ul class="skL">' + c.top.map(o => '<li class="' + (on ? '' : 'qh') + '"><div class="skT">' + skNm(o, on) + '</div>' + (o.sub.length ? '<div class="skS">' + o.sub.map(s => '<span>' + skNm(s, on) + '</span>').join('') + '</div>' : '') + '</li>').join('') + '</ul>';
  skB.scrollTop = 0; skActs();
}
function skActs() {
  const S = skS, h = [...skB.querySelectorAll('.skL .qh')], m = S.l[S.i].top.length, pv = '<button type="button" class="sub" data-a="prev"' + (S.i ? '' : ' disabled') + ' aria-label="上一張">← 上一張</button>';
  skB.querySelectorAll('.now').forEach(x => x.classList.remove('now')); if (h[0]) h[0].classList.add('now');
  skEl.querySelector('.qzAct').innerHTML = pv + (S.ph === 'r' ? '<button type="button" class="show" data-a="q">遮起來背</button>'
    : h.length ? '<button type="button" class="show" data-a="one">看下一項 <small>' + (m - h.length) + ' / ' + m + '</small></button>' + (h.length > 1 ? '<button type="button" class="sub" data-a="all">全部翻開</button>' : '')
    : '<button type="button" class="ng" data-a="ng">✗ 不熟</button><button type="button" class="ok" data-a="ok">✓ 記得,' + (S.i + 1 < S.l.length ? '下一張' : '完成') + '</button>');
}
const skOpenW = b => { b.textContent = b.dataset.w; b.classList.remove('hn'); b.classList.add('on'); b.title = '看這一段條文'; };
const skOpen = li => { li.classList.remove('qh', 'now'); li.querySelectorAll('.skW').forEach(skOpenW); };
function skEnd() {
  const S = skS, ng = S.l.filter((c, i) => S.res[i] === 0), ok = Object.values(S.res).filter(x => x === 1).length, t = S.l[0].t, m = !ng.length, one = S.l.every(c => c.ch === S.l[0].ch), rest = one ? 0 : skNew(t).length;
  const st = t ? tlStep() : nextStep(); S.ng = ng; S.st = st;
  skB.innerHTML = '<div class="qzEnd"><h3>' + (one ? esc(lnChN(S.l[0].ch)) + '的大綱背完了' : '這幾張背完了') + '</h3><div class="qzSum"><div class="o"><b>' + ok + '</b><span>張記得</span></div><div class="n"><b>' + ng.length + '</b><span>張不熟</span></div></div>' +
    (ng.length ? '<h4>不熟的大綱</h4><ul class="skNg">' + ng.map(c => '<li>' + esc(lnChN(c.ch) + ' ' + c.ch.title + (c.un ? ' › ' + skUn(c) : '')) + '</li>').join('') + '</ul>' : '') +
    '<p class="qzNext">記得的會在 1~30 天後再出現,不熟的明天再出;到時候總覽的「1 複習」會提醒你。</p></div>';
  skEl.querySelector('.qzAct').innerHTML = (ng.length ? '<button type="button" class="show" data-a="again">再背不熟的 ' + ng.length + ' 張</button>' : '') +
    (rest ? '<button type="button" class="' + (m ? 'show' : 'sub') + '" data-a="more">接著背,還有 ' + rest + ' 張</button>' : '') +
    (st ? '<button type="button" class="' + (m && !rest ? 'show' : 'sub') + '" data-a="step">下一步:' + esc(st.t) + ' ›</button>' : '') + '<button type="button" class="sub" data-a="close">關閉</button>';
  skB.scrollTop = 0;
}
function skDo(a) {
  const S = skS;
  if (a === 'close') dlgShow(skEl, false);
  else if (a === 'q') { S.ph = 'q'; skPaint(); }
  else if (a === 'look') { S.ph = 'r'; skPaint(); }
  else if (a === 'prev') { if (S.i) skGo(S.i - 1); }
  else if (a === 'one' || a === 'all') { [...skB.querySelectorAll('.skL .qh')].slice(0, a === 'one' ? 1 : 99).forEach(skOpen); skActs(); const nx = skB.querySelector('.now'); if (nx && a === 'one') nx.scrollIntoView({ block: 'nearest' }); }
  else if (a === 'hint') skB.querySelectorAll('.skW:not(.on)').forEach(b => { b.textContent = b.dataset.w.charAt(0) + '…'; b.classList.add('hn'); });
  else if (a === 'ok' || a === 'ng') { skRec(S.l[S.i], a === 'ok'); S.res[S.i] = a === 'ok' ? 1 : 0; skGo(S.i + 1); }
  else if (a === 'again') skStart(S.ng);
  else if (a === 'more') skChip(S.l[0].t);
  else if (a === 'step') { dlgShow(skEl, false); if (S.l[0].t) tlGo(S.st.k); else doStep(S.st.k); }
  else if (a === 'src') {
    const c = S.l[S.i], ph = S.ph; dlgShow(skEl, false);
    if (c.t) { tClear(); tOpenRow(c.p.x[0].key); } else jumpTo(c.ch, lnKey(c.p));
    toast('這是這張大綱在條文中的位置', [{ t: '回到大綱', pri: true, fn: () => { S.ph = ph; skS = S; skPaint(); dlgShow(skEl, true); } }], 12000);
  }
}
skEl.addEventListener('click', e => {
  if (e.target === skEl) { dlgShow(skEl, false); return; }
  const w = e.target.closest('.skW');
  if (w) {                                  // 沒翻開的:只翻這一格;翻開的:看那一段條文(關掉就回到這張卡)
    if (w.classList.contains('on')) { lnStart(skS.l[skS.i].ch, +w.dataset.i, 'r'); return; }
    skOpenW(w); const li = w.closest('li'); if (!li.querySelector('.skW:not(.on)')) li.classList.remove('qh', 'now'); skActs(); return;
  }
  const b = e.target.closest('button[data-a]'); if (b) { skDo(b.dataset.a); return; }
  const li = e.target.closest('.skL .qh'); if (li) { skOpen(li); skActs(); }
});
document.addEventListener('keydown', e => {
  if (!skEl.classList.contains('show') || !skS || e.ctrlKey || e.metaKey || e.altKey || peekEl.classList.contains('show')) return;
  if (lnEl.classList.contains('show')) { if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); lnShut(); } return; }      // 從大綱點進去看條文:先回到大綱
  const k = e.key, f = a => skEl.querySelector('.qzAct [data-a="' + a + '"]:not(:disabled)');
  if (k === ' ' || k === 'Enter') { e.preventDefault(); const a = k === 'Enter' && f('all') ? 'all' : ['q', 'one', 'again', 'more', 'step'].find(f); if (a) skDo(a); }
  else if (k === '1' && f('ok')) skDo('ok'); else if (k === '2' && f('ng')) skDo('ng');
  else if (k === 'ArrowLeft' && f('prev')) skDo('prev');
}, true);
const skBtn = () => '背大綱';
