
/* ════ 5. 狀態與共用小工具(須在任何呼叫之前宣告,避免 TDZ) ════ */
const store = {
  get(k, d) { try { return localStorage.getItem(k) || d; } catch (_) { return d; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (_) {} }
};
let filt = '';                       // 目前「只看」篩選:'' | kwc | kwj | kwn
let curChId = null;                  // 目前閱讀中的章
// 位置由本頁自行管理(網址章節、上次閱讀),關閉瀏覽器重新整理時的自動捲動還原,以免開好章節又被拉回頂端
try { history.scrollRestoration = 'manual'; } catch (_) {}
let bookT = false;                    // 目前看的是哪一本:false 檢修基準、true 測試報告書(程式在檔尾)
const FNAME = { kwc: '檢查方法', kwj: '判定方法', kwn: '注意事項' };
/* 設備分組:僅為方便查找所加(頁面上已註明非原文結構),章次與內容不變 */
const GROUPS = [
  { name: '滅火設備', color: '#8b95a1', ids: ['1','2','3','4','5','6','7','8','9','10','11','12'] },
  { name: '警報設備', color: '#8b95a1', ids: ['13','14','15','16'] },
  { name: '避難逃生設備', color: '#8b95a1', ids: ['17','18','19'] },
  { name: '消防搶救上之必要設備', color: '#8b95a1', ids: ['20','21','22','23','24','24-1'] },
  { name: '其他', color: '#8b95a1', ids: ['25','26','27'] }
];
const groupOf = id => GROUPS.find(g => g.ids.indexOf(id) >= 0) || GROUPS[GROUPS.length - 1];
const clip = (s, n) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n) + '…' : s; };
const isMobile = () => window.innerWidth <= 900;
function flash(el) { el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); }
function setHash(id) {
  try { history.replaceState(history.state, '', id ? '#ch' + id : location.pathname + location.search); } catch (_) {}
}
/* 讓元素可見:展開所屬 details;若被「只看」篩選藏起來,就先取消篩選 */
function reveal(el) {
  for (let p = el.parentElement; p; p = p.parentElement) if (p.tagName === 'DETAILS') p.open = true;
  for (let k = el.closest('.kwblock'); k; k = k.parentElement.closest('.kwblock')) k.classList.add('smOpen');
  if (filt && !el.offsetParent) setFilter('', true);
}

/* 先把 28 章解析成樹(不渲染,很快),供總覽卡片與章首統計使用 */
chapters.forEach(ch => { if (!ch.nodes) parseChapter(ch); });
function countType(list, type) {
  let n = 0;
  for (const x of list) { if (x.type === type) n++; if (x.children) n += countType(x.children, type); }
  return n;
}
const topItems = ch => ch.nodes.filter(n => n.type === 'item' && n.lv === 1 && n.label);
function statText(ch) {
  const a = topItems(ch).length, t = countType(ch.nodes, 'pre');
  return [a ? a + ' 大項' : '', t ? t + ' 表' : ''].filter(Boolean).join(' · ');
}

/* ════ 6. 單章渲染(含章內導航、章末上下章) ════ */
/* 「更多」選單的「圖先展開」:關(預設)=圖都收起,按「看圖」才出現 */
let figOn = store.get('fi-fig') === '1';
const figAll = (el, on) => el.querySelectorAll('.fgB').forEach(b => figTog(b, on));
function renderChapter(ch) {
  if (ch.rendered) return;
  if (!ch.nodes) parseChapter(ch);
  const body = document.querySelector('#ch' + CSS.escape(ch.id) + ' .chapBody');
  nodeSeq = 0; idp = 'x' + ch.id + '_';
  renderNodes(ch.nodes, body, 0, ch.id, '');
  // 章內快捷導航(一、外觀檢查 / 二、性能檢查 / 三、綜合檢查 …)
  const dets = [...body.querySelectorAll(':scope > details.l1')];
  if (dets.length > 1) {
    const nav = document.createElement('div');
    nav.className = 'chapNav flow';
    for (const d of dets) {
      const a = document.createElement('a');
      if (nav.childNodes.length) nav.appendChild(Object.assign(document.createElement('i'), { textContent: '→' }));
      a.innerHTML = '<span class="st"></span><small class="pg"></small>';
      a.firstChild.textContent = d.querySelector('summary').textContent.trim().slice(0, 16);
      a._d = d;
      a.onclick = () => { d.open = true; d.scrollIntoView({ block: 'start' }); };
      nav.appendChild(a);
    }
    body.insertBefore(nav, body.firstChild);
  }
  // 章末:上一章 / 回本章開頭 / 下一章
  const k = chapters.indexOf(ch), pv = chapters[k - 1], nx = chapters[k + 1];
  const foot = document.createElement('div');
  foot.className = 'chapFoot';
  foot.innerHTML =
    (pv ? '<button type="button" class="pv"><small>‹ 上一章</small>第' + esc(pv.zh) + '章 ' + esc(pv.title) + '</button>' : '<span class="ph"></span>') +
    '<button type="button" class="up">↑ 本章開頭</button>' +
    (nx ? '<button type="button" class="nx"><small>下一章 ›</small>第' + esc(nx.zh) + '章 ' + esc(nx.title) + '</button>' : '<span class="ph"></span>');
  if (pv) foot.querySelector('.pv').onclick = () => focusChapter(pv);
  if (nx) foot.querySelector('.nx').onclick = () => focusChapter(nx);
  foot.querySelector('.up').onclick = () => document.getElementById('ch' + ch.id).scrollIntoView({ block: 'start' });
  body.appendChild(foot);
  if (ch.id === '14') { const n = [...body.querySelectorAll('.n>.tx')].find(x => /^標示燈與裝置面成十五度角/.test(x.textContent.trim())); if (n) n.insertAdjacentHTML('beforeend', '<div class="fgL">' + figBtn(['標示燈']) + '</div>'); }     // 原 PDF 此條下方有圖,沒有圖號
  decorateChapter(ch, body);     // 本章重點、查核圓圈、複製鈕(見第 14-1 節)
  ch.rendered = true;
  paintStBar(ch);
  if (filt) applyFilter(body);
  if (figOn) figAll(body, true);
}

/* ════ 7. 章節卡與側欄目錄 ════ */
const chWrap = document.getElementById('chapters');
const toc = document.getElementById('toc');
for (const [id, label] of [['overview', '設備總覽'], ['quick', '重點數值速查']]) {
  const d = document.createElement('div');
  d.className = 't special';
  d.innerHTML = '<span>' + label + '</span>';
  d.onclick = () => goSpecial(id);
  toc.appendChild(d);
}
/* 一次只看一頁:總覽、某一章、重點數值、資料說明。換頁就從頭看起,不再把 28 章接成一長頁 */
let PG = 'overview';
function pgSet(p) {
  PG = p; document.body.dataset.pg = p;
  if (p !== 'ch') { document.querySelectorAll('#chapters>.chap.open').forEach(s => s.classList.remove('open')); setHash(''); }
}
document.body.dataset.pg = PG;
function goSpecial(id) {
  if (clearFind) clearFind();
  pgSet(id); window.scrollTo({ top: 0, behavior: 'instant' });
  if (id === 'overview') offerResume();
  updateBar(true);
}

let lastGroup = null;
for (const ch of chapters) {
  const g = groupOf(ch.id);
  if (g !== lastGroup) {
    const gh = document.createElement('div');
    gh.className = 'tg'; gh.style.setProperty('--gc', g.color); gh.textContent = g.name;
    toc.appendChild(gh); lastGroup = g;
  }
  const sec = document.createElement('section');
  sec.className = 'chap'; sec.id = 'ch' + ch.id;
  sec.innerHTML =
    '<div class="chapHead"><span class="no">第' + esc(ch.zh) + '章</span><h2>' + esc(ch.title) + '</h2>' +
    '<span class="cnt">' + statText(ch) + '</span><span class="arrow">▶</span></div>' +
    '<div class="chapBody"></div>';
  chWrap.appendChild(sec);

  const t = document.createElement('div');
  t.className = 't'; t.dataset.ch = ch.id;
  t.innerHTML = '<span class="no">第' + esc(ch.zh) + '章</span><span>' + esc(ch.title) + '</span>';
  t.onclick = () => focusChapter(ch);
  toc.appendChild(t);
}
{ const d = document.createElement('div'); d.className = 't special last'; d.innerHTML = '<span>這份資料怎麼整理的</span>'; d.onclick = () => goSpecial('meta'); toc.appendChild(d); }
function openChapter(ch) {
  renderChapter(ch);
  document.getElementById('ch' + ch.id).classList.add('open');
}
/* 專注閱讀:開啟指定章、收起其他章,頁面不會越拉越長 */
function focusChapter(ch, opt) {
  opt = opt || {};
  const keep = 'ch' + ch.id;
  if (clearFind) clearFind();
  document.querySelectorAll('#chapters > section.chap.open').forEach(s => { if (s.id !== keep) s.classList.remove('open'); });
  const was = PG === 'ch' && curChId === ch.id;
  openChapter(ch); pgSet('ch'); markToc(ch.id); setHash(ch.id);
  if (opt.scroll !== false) window.scrollTo({ top: 0, behavior: was && !opt.instant ? 'smooth' : 'instant' });
  if (isMobile()) drawer(false);
  updateBar(true);
}
function goSection(ch, nd) {
  remember();
  focusChapter(ch, { scroll: false });
  const el = nd && nd.domId && document.getElementById(nd.domId);
  if (!el) { document.getElementById('ch' + ch.id).scrollIntoView({ block: 'start' }); return; }
  reveal(el); el.open = true;
  el.scrollIntoView({ block: 'start' });
  flash(el.querySelector('summary') || el);
}
function markToc(id) {
  document.querySelectorAll('#toc .t').forEach(e => e.classList.toggle('on', e.dataset.ch === id));
}
window.togChap = function () {};
document.querySelectorAll('#meta,#quick').forEach(s => s.classList.add('open'));

// 速查表跳章
document.querySelectorAll('[data-jump]').forEach(a => {
  a.onclick = e => {
    e.preventDefault();
    const ch = chapters.find(c => c.id === a.dataset.jump);
    if (ch) focusChapter(ch);
  };
});

/* ════ 8. 設備總覽(首頁卡片) ════ */
function shortHead(n) {
  const s = String(n.head || n.text || '').replace(/[。:：；;，,（(].*$/, '').trim();
  return s ? clip(s, 8) : n.label;
}
function buildOverview() {
  const ov = document.getElementById('overview');
  let h = '<div id="ovFind"><input id="ovQ" type="search" autocomplete="off" placeholder="找設備或條文,如:泡沫、放水壓力" aria-label="找設備或條文"></div>' +
    '<div id="ovMsg" role="status"></div>' +
    '<div id="ovStudy"></div>' +
    '<button type="button" id="ovResume" class="rsm" hidden><b>上次看的條文</b><span class="lb"></span></button>' +
    '<div id="ovCkPanel"></div>';
  for (const g of GROUPS) {
    h += '<div class="ovGroup"><h3>' + g.name + ' <small>' + g.ids.length + ' 章</small></h3><div class="rwG">';
    for (const id of g.ids) {
      const ch = chapters.find(c => c.id === id);
      if (!ch) continue;
      h += '<div class="chRow ovRw" data-ch="' + esc(id) + '"><button type="button" class="rwN" title="看第' + esc(ch.zh) + '章的條文"><small>第' + esc(ch.zh) + '章</small><b>' + esc(ch.title) + '</b></button><span class="ovSt"></span>' +
        '<div class="ovAct"><button type="button" class="ovGo" title="只查這一種設備:一段一段判定合格/不合格">查核</button></div></div>';
    }
    h += '</div></div>';
  }
  h += '<div class="ovNote">分組是為了好找而加的,不是原文的章節結構;章次、章名與內容都依原文。</div><div id="ovHits"></div><div id="ovUse"></div>';
  ov.innerHTML = h;
  ov.addEventListener('click', e => {
    const row = e.target.closest('.ovRw');
    if (row) focusChapter(chapters.find(c => c.id === row.dataset.ch));
  });
  wireOvFind(ov);
}

/* 首頁搜尋:邊打字邊留下名稱相符的卡片,其下直接列出相符的條文 */
function wireOvFind(ov) {
  const q = ov.querySelector('#ovQ'), msg = ov.querySelector('#ovMsg');
  const cards = [...ov.querySelectorAll('.ovRw')].map(el => {
    const ch = chapters.find(c => c.id === el.dataset.ch);
    return { el, ch, key: fold('第' + ch.zh + '章' + ch.title + ' 第' + ch.id + '章').t };
  });
  let only = null;
  const run = () => {
    const s = q.value.trim(), f = fold(s).t;
    const hit = cards.filter(c => { const on = !f || c.key.indexOf(f) >= 0; c.el.hidden = !on; return on; });
    ov.querySelectorAll('.ovGroup').forEach(g => { g.hidden = !g.querySelector('.ovRw:not([hidden])'); });
    document.body.classList.toggle('finding', !!f);          // 找設備時只留符合的卡片,下方章節列先收起
    only = f && hit.length === 1 ? hit[0].ch : null;
    if (!f) msg.innerHTML = '';
    else if (only) msg.innerHTML = '按 <kbd>Enter</kbd> 開啟 <b>第' + esc(only.zh) + '章 ' + esc(only.title) + '</b>,相符的條文列在下方';
    else msg.innerHTML = hit.length ? '名稱含「' + esc(s) + '」的設備有 <b>' + hit.length + '</b> 章,相符的條文列在下方' : '';
    clearTimeout(hitT);
    if (f) hitT = setTimeout(() => ovHits(s), 160); else hitBox.innerHTML = '';
  };
  let hitT = null;
  const hitBox = ov.querySelector('#ovHits');
  hitBox.addEventListener('click', e => {
    const b = e.target.closest('button[data-n]');
    if (!b) return;
    const s = q.value.trim(), f = flatIdx[+b.dataset.n];
    addRecent(s);
    jumpTo(chapters.find(c => c.id === f.chId), f.nodeId, s);      // 左下「返回」會回到這份搜尋結果
  });
  ov.addEventListener('click', e => { if (e.target.closest('[data-help]')) showHelp(true); });
  setFind = (s, now) => { if (PG !== 'overview') { pgSet('overview'); updateBar(true); } q.value = s; run(); if (now !== false) { clearTimeout(hitT); ovHits(s); } };
  q.addEventListener('input', run);
  q.addEventListener('keydown', e => {
    if (e.isComposing || e.keyCode === 229) return;          // 中文輸入法選字中
    if (e.key === 'Enter') {
      e.preventDefault();
      if (only) { q.blur(); focusChapter(only); }
      else { clearTimeout(hitT); ovHits(q.value.trim()); const b = hitBox.querySelector('button'); if (b) b.focus(); }
    } else if (e.key === 'Escape' && q.value) { e.preventDefault(); e.stopPropagation(); q.value = ''; run(); }
  });
  clearFind = () => { if (q.value) { q.value = ''; run(); } };
  run();
}
let clearFind = null, setFind = null;
/* 條文屬於哪一種(看所在卡片) */
function kindOf(f) {
  const s = String(f.path || '') + String(f.text || '').slice(0, 14);
  const k = [['檢查方法', 'kwc'], ['判定方法', 'kwj'], ['注意事項', 'kwn']].map(x => [s.lastIndexOf(x[0]), x]).sort((a, b) => b[0] - a[0])[0];
  return k[0] >= 0 ? k[1] : null;
}
function ovHits(s) {
  const hb = document.getElementById('ovHits');
  if (s.length < 2) { hb.innerHTML = '<p class="ohN">再多打一個字就會列出相符的條文</p>'; return; }
  const { hits, counts } = findHits(s), LIM = 80;
  let h = hits.length ? '<h3>條文 <small>' + hits.length + ' 筆,分布於 ' + Object.keys(counts).length + ' 章' + (hits.length > LIM ? ';先列前 ' + LIM + ' 筆,多打幾個字可縮小範圍' : ';點一下開到該條') + '</small></h3>'
    : '<p class="ohN">條文中找不到「' + esc(s) + '」,可試較短的關鍵字</p>', cur = '';
  for (const x of hits.slice(0, LIM)) {
    const ch = chapters.find(c => c.id === x.f.chId), k = kindOf(x.f), a = Math.max(0, x.s0 - 40);
    if (cur !== ch.id) { cur = ch.id; h += '<h4>第' + esc(ch.zh) + '章 ' + esc(ch.title) + '<small>' + counts[ch.id] + ' 筆</small></h4>'; }
    h += '<button type="button" data-n="' + x.n + '">' + (k ? '<em class="' + k[1] + '">' + k[0].slice(0, 2) + '</em>' : '<em></em>') +
      '<span>' + (a > 0 ? '…' : '') + esc(x.f.text.slice(a, x.s0)) + '<mark>' + esc(x.f.text.slice(x.s0, x.e0)) + '</mark>' + esc(x.f.text.substr(x.e0, 90)) + (x.f.text.length > x.e0 + 90 ? '…' : '') +
      '<small>' + esc(String(x.f.path || '').replace(/\s*›\s*$/, '')) + '</small></span></button>';
  }
  hb.innerHTML = h;
}

/* ════ 9. 展開/收合/回頂、交叉引用 ════ */


document.getElementById('chapters').addEventListener('click', e => {
  const a = e.target.closest ? e.target.closest('a.xref') : null;
  if (!a) return;
  e.preventDefault();
  const key = a.dataset.ref;
  if (openPeek(key)) return;
  const ch = chapters.find(c => c.id === refIndex.get(key));
  if (!ch) return;
  remember();
  focusChapter(ch, { scroll: false });
  const sec = document.getElementById('ch' + ch.id);
  const flat = key.replace(/\s/g, '');
  const target = [...sec.querySelectorAll('.cap')].find(c => c.textContent.replace(/\s/g, '').indexOf(flat) === 0);
  const dest = target || sec;
  reveal(dest);
  dest.scrollIntoView({ block: target ? 'center' : 'start' });
  flash(dest);
  const from = a.closest('section.chap');
  const other = from && from.id !== sec.id ? '(第' + ch.zh + '章 ' + ch.title + ')' : '';
  toast('已跳至 ' + key + other + ';左下角「返回」可回到剛才位置', [], 4000);
});

/* ════ 10. 顯示設定(深色/字級/列印) ════ */
const root = document.documentElement;
const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
let theme = store.get('fi-theme', prefersDark ? 'dark' : 'light');
let fs = parseInt(store.get('fi-fs', '16'), 10) || 16;
function applyView() {
  root.setAttribute('data-theme', theme);
  root.style.setProperty('--fs', fs + 'px');
  document.getElementById('btnTheme').textContent = theme === 'dark' ? '換淺色' : '換深色';
}
applyView();
document.getElementById('btnTheme').onclick = () => {
  theme = theme === 'dark' ? 'light' : 'dark'; store.set('fi-theme', theme); applyView();
};
document.getElementById('btnFontUp').onclick = () => { fs = Math.min(fs + 1, 22); store.set('fi-fs', fs); applyView(); };
document.getElementById('btnFontDown').onclick = () => { fs = Math.max(fs - 1, 12); store.set('fi-fs', fs); applyView(); };
function expandAllForPrint() {
  document.documentElement.setAttribute('data-theme', 'light');      // 深色模式也以白底黑字列印,印完由 afterprint 還原
  if (document.body.classList.contains('bookT')) return;      // 正在看測試報告書,不展開檢修基準
  if (document.body.classList.contains('rp-print')) return;   // 只印查核報告時不展開全文
  if (!prAll && (PG === 'quick' || PG === 'meta')) { document.body.classList.add('pg-print'); return; }      // 只印正在看的這一頁
  if (!prAll && PG === 'ch' && !document.querySelector('.chap.prOne')) { const s = document.querySelector('#chapters>.chap.open'); if (s) { s.classList.add('prOne'); document.body.classList.add('one-print'); } }
  const one = document.querySelector('.chap.prOne');
  chapters.forEach(c => { if (!one || one.id === 'ch' + c.id) openChapter(c); });
  (one || document).querySelectorAll('details.l1').forEach(d => d.open = true);
  (one || document.getElementById('chapters')).querySelectorAll('.fgB[aria-expanded="false"]').forEach(b => { figTog(b, true); b.classList.add('prF'); });
}
window.addEventListener('afterprint', () => document.querySelectorAll('.fgB.prF').forEach(b => { b.classList.remove('prF'); figTog(b, false); }));
let prAll = false, prPg = null;
function printDoc(ch) {
  prAll = !ch; prPg = [PG, curChId];
  document.querySelectorAll('.prOne').forEach(e => e.classList.remove('prOne'));
  document.body.classList.toggle('one-print', !!ch);
  if (ch) document.getElementById('ch' + ch.id).classList.add('prOne');
  expandAllForPrint();
  setTimeout(() => window.print(), 120);
}
document.getElementById('btnPrint').onclick = () => {      // 全書很長,在某一章時先問只印本章或全部
  const ch = PG === 'ch' && chapters.find(c => c.id === curChId);
  if (PG === 'quick' || PG === 'meta') { prAll = false; setTimeout(() => window.print(), 60); return; }
  if (!ch) toast('全部 28 章篇幅很長;只要一章時,先開啟該章再按列印', [{ t: '仍要列印全部', fn: () => printDoc(), pri: true }], 10000);
  else toast('列印', [{ t: '只印第' + ch.zh + '章', fn: () => printDoc(ch), pri: true }, { t: '全部 28 章', fn: () => printDoc() }], 10000);
};
window.addEventListener('beforeprint', expandAllForPrint);
window.addEventListener('afterprint', () => { document.body.classList.remove('pg-print'); if (prAll) document.querySelectorAll('#chapters>.chap.open').forEach(s => { if (PG !== 'ch' || s.id !== 'ch' + curChId) s.classList.remove('open'); }); prAll = false; document.body.classList.remove('one-print'); document.querySelectorAll('.prOne').forEach(e => e.classList.remove('prOne')); applyView(); });

/* ════ 11. 抽屜、浮鈕、提示列、說明視窗 ════ */
const side = document.getElementById('side'), scrim = document.getElementById('scrim');
function drawer(open) { side.classList.toggle('open', open); scrim.classList.toggle('show', open); }
document.getElementById('drawerBtn').onclick = () => drawer(!side.classList.contains('open'));
scrim.onclick = () => drawer(false);
document.getElementById('toc').addEventListener('click', () => { if (isMobile()) drawer(false); });
document.getElementById('fab').onclick = () => window.scrollTo({ top: 0, behavior: 'smooth' });
let rsz = null;
window.addEventListener('resize', () => {          // 桌面↔手機切換時暫停動畫,避免側欄無故滑出
  side.style.transition = 'none';
  clearTimeout(rsz);
  rsz = setTimeout(() => { side.style.transition = ''; }, 250);
});

const toastEl = document.getElementById('toast');
let toastTimer = null;
function toast(text, actions, ms) {
  toastEl.innerHTML = '<span class="tt"></span>';
  toastEl.firstChild.textContent = text;
  toastEl.firstChild.title = text;
  (actions || []).forEach(ac => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = ac.t; if (ac.pri) b.className = 'pri';
    b.onclick = () => { hideToast(); ac.fn(); };
    toastEl.appendChild(b);
  });
  const x = document.createElement('button');
  x.type = 'button'; x.className = 'x'; x.textContent = '✕'; x.setAttribute('aria-label', '關閉提示');
  x.onclick = hideToast;
  toastEl.appendChild(x);
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hideToast, ms || 5000);
}
function hideToast() { toastEl.classList.remove('show'); clearTimeout(toastTimer); }

const helpEl = document.getElementById('help');
function showHelp(on) { helpEl.classList.toggle('show', on); if (on) { document.getElementById('helpClose').focus({ preventScroll: true }); helpEl.querySelector('.box').scrollTop = 0; } }
document.getElementById('helpBtn').onclick = () => showHelp(true);
document.getElementById('helpClose').onclick = () => showHelp(false);
helpEl.addEventListener('click', e => { if (e.target === helpEl) showHelp(false); });

/* ════ 12. 「只看」篩選:檢查方法/判定方法/注意事項 ════ */
const fchip = document.getElementById('fchip');
function applyFilter(body) {
  body.querySelectorAll('.fkeep,.fpath,.fctx').forEach(e => e.classList.remove('fkeep', 'fpath', 'fctx'));
  const old = body.querySelector(':scope > .fnote');
  if (old) old.remove();
  if (!filt) return;
  const hits = body.querySelectorAll('.kwblock.' + filt);
  hits.forEach(k => {
    k.classList.add('fkeep');
    for (let p = k.parentElement; p && p !== body; p = p.parentElement) {
      p.classList.add('fpath');
      if (p.tagName === 'DETAILS') p.open = true;
      // 子層容器的前一個兄弟即其標題(如「(三)加壓送水裝置」),淡色保留供對照
      if (p.classList.contains('lvl') && p.previousElementSibling) p.previousElementSibling.classList.add('fctx');
    }
  });
  const note = document.createElement('div');
  note.className = 'fnote';
  note.innerHTML = hits.length
    ? '<span>篩選中:本章只顯示「<b>' + FNAME[filt] + '</b>」共 <b>' + hits.length + '</b> 段;淡色字為其所屬上層標題。</span>'
    : '<span>本章沒有「<b>' + FNAME[filt] + '</b>」段落。</span>';
  const b = document.createElement('button');
  b.type = 'button'; b.textContent = '顯示全部內容';
  b.onclick = () => setFilter('');
  note.appendChild(b);
  body.insertBefore(note, body.firstChild);
}
function setFilter(f, quiet) {
  f = f || '';
  if (f === filt) return;
  const before = probe();
  const anchor = before.items.length ? before.items[before.items.length - 1].el : null;
  filt = f;
  document.body.classList.toggle('fmode', !!filt);
  document.querySelectorAll('#fseg button').forEach(b => b.classList.toggle('on', b.dataset.f === filt));
  fchip.hidden = !filt; fchip.innerHTML = filt ? '只看' + FNAME[filt] + ' <b>✕</b>' : '';
  let openShown = 0;
  for (const ch of chapters) {
    if (!ch.rendered) continue;
    const sec = document.getElementById('ch' + ch.id);
    applyFilter(sec.querySelector('.chapBody'));
    if (sec.classList.contains('open')) openShown++;
  }
  // 切換後盡量停留在原本閱讀的位置
  if (anchor && anchor.offsetParent) anchor.scrollIntoView({ block: 'start', behavior: 'instant' });
  else if (curChId) {
    const s = document.getElementById('ch' + curChId);
    if (s && s.classList.contains('open')) s.scrollIntoView({ block: 'start', behavior: 'instant' });
  }
  if (!quiet && filt && !openShown) toast('已切換為只看「' + FNAME[filt] + '」:開啟任一章即套用', [], 4500);
  updateBar(true);
}
document.getElementById('fseg').addEventListener('click', e => {
  const b = e.target.closest('button[data-f]');
  if (b) { setFilter(b.dataset.f); moreShow(false); }
});
fchip.onclick = () => setFilter('');
/* 「更多」:較少用的功能收在這裡,快捷鍵照舊 */
const moreBtn = document.getElementById('moreBtn'), moreM = document.getElementById('moreM');
function moreShow(on) { moreM.hidden = !on; moreBtn.setAttribute('aria-expanded', on ? 'true' : 'false'); }
moreBtn.onclick = () => moreShow(moreM.hidden);
moreM.addEventListener('click', e => { if (e.target.closest('#olBtn,#favBtn,#helpBtn')) moreShow(false); }, true);
document.addEventListener('click', e => { if (!moreM.hidden && !moreM.contains(e.target) && !moreBtn.contains(e.target)) moreShow(false); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !moreM.hidden) { e.stopImmediatePropagation(); moreShow(false); moreBtn.focus(); } }, true);

/* ════ 13. 工作列:目前位置(麵包屑)、上下章 ════ */
const barEl = document.getElementById('bar'), crumbEl = document.getElementById('crumb');
const prevBtn = document.getElementById('prevCh'), nextBtn = document.getElementById('nextCh');
let crumbKey = '';
function headLabel(h) {
  if (!h) return '';
  if (h.tagName === 'SUMMARY') return clip(h.textContent, 14);
  if (h.classList.contains('kwline')) {
    const l = h.querySelector('.lab'), c = h.querySelector('.kwchip');
    return (l ? l.textContent : '') + (c ? c.textContent : clip(h.textContent, 8));
  }
  const l = h.querySelector('.lab'), t = h.querySelector('.tx');
  return (l ? l.textContent : '') + clip(t ? t.textContent : h.textContent, l ? 10 : 14);
}
/* 取工作列正下方那一點的元素,往上回推出「章 › 大項 › 細項」 */
function probe() {
  const res = { sec: null, items: [], special: null };
  if (PG !== 'ch') { res.special = PG; return res; }
  const main = document.getElementById('main');
  const mr = main.getBoundingClientRect();
  const y = barEl.getBoundingClientRect().bottom + 26;   // 須落在 scroll-margin 之下,剛跳轉到的標題才算「目前位置」
  const x = mr.left + Math.min(320, mr.width * 0.5);
  const el = document.elementFromPoint(x, y);
  if (!el || !main.contains(el)) return res;
  const sp = el.closest('#overview, #meta, #quick');
  if (sp) { res.special = sp.id; return res; }
  const sec = el.closest('section.chap');
  res.sec = sec;
  if (!sec || !sec.classList.contains('open')) return res;
  const items = [];
  for (let p = el; p && p !== sec; p = p.parentElement) {
    if (p.classList.contains('lvl') && p.previousElementSibling) items.unshift({ el: p.previousElementSibling, label: headLabel(p.previousElementSibling) });
    else if (p.tagName === 'DETAILS' && p.classList.contains('l1')) items.unshift({ el: p, label: headLabel(p.querySelector('summary')) });
  }
  const hd = el.closest('.n,.kwline');      // 標題列本身正在頂端
  if (hd && sec.contains(hd) && hd.nextElementSibling && hd.nextElementSibling.classList.contains('lvl')) items.push({ el: hd, label: headLabel(hd) });
  res.items = items;
  return res;
}
function spyChapter() {
  const s = PG === 'ch' && document.querySelector('#chapters>.chap.open');
  return s ? s.id.slice(2) : null;
}

function updateBar(force) {
  if (scrim.classList.contains('show') || helpEl.classList.contains('show')) return;
  const r = probe();
  let chId = null;
  if (!r.special) chId = (r.sec && r.sec.id.indexOf('ch') === 0) ? r.sec.id.slice(2) : spyChapter();
  if (curChId !== chId) { curChId = chId; updateCkBtn(); }
  const ch = chId ? chapters.find(c => c.id === chId) : null;
  document.body.classList.toggle('atHome', !ch && !filt);     // 首頁用不到「大綱」「只看」,先收起來
  const parts = [];
  if (ch) {
    parts.push({ label: '總覽', title: '回設備總覽', go: () => goSpecial('overview') });
    parts.push({ label: '第' + ch.zh + '章 ' + ch.title, go: () => document.getElementById('ch' + ch.id).scrollIntoView({ block: 'start' }) });
    if (r.sec && r.sec.id === 'ch' + ch.id)
      for (const it of r.items) parts.push({ label: it.label, go: () => { it.el.scrollIntoView({ block: 'start' }); flash(it.el.tagName === 'DETAILS' ? it.el.querySelector('summary') : it.el); } });
  } else {
    const sp = r.special || 'overview';
    if (sp !== 'overview') parts.push({ label: '總覽', title: '回設備總覽', go: () => goSpecial('overview') });
    parts.push({ label: sp === 'meta' ? '這份資料怎麼整理的' : sp === 'quick' ? '重點數值速查' : '設備總覽', go: () => goSpecial(sp) });
  }
  // 層級太多時,中間各層收成「…」(滑鼠移上可看完整路徑),避免每一層都被擠成兩三個字
  if (parts.length > 5) {
    const mid = parts.slice(3, parts.length - 1);
    parts.splice(3, mid.length, { label: '…', more: true, title: mid.map(p => p.label).join(' › '), go: mid[mid.length - 1].go });
  }
  const key = parts.map(p => p.label + (p.title || '')).join('|');
  if (force || key !== crumbKey) {
    crumbKey = key;
    crumbEl.innerHTML = '';
    for (const p of parts) {
      const a = document.createElement('a');
      a.textContent = p.label; a.title = p.title || p.label; a.onclick = p.go; if (p.more) a.className = 'more';
      crumbEl.appendChild(a);
    }
  }
  const k = ch ? chapters.indexOf(ch) : -1, pv = chapters[k - 1], nx = chapters[k + 1];
  prevBtn.disabled = !pv; nextBtn.disabled = !nx;
  prevBtn.title = pv ? '上一章:第' + pv.zh + '章 ' + pv.title + '(快捷鍵 [ )' : '已是第一章';
  nextBtn.title = nx ? '下一章:第' + nx.zh + '章 ' + nx.title + '(快捷鍵 ] )' : '已是最後一章';
  if (ch) { markToc(ch.id); saveLast(ch, r); }
  const chOpen = ch && document.getElementById('ch' + ch.id).classList.contains('open');
  syncOutline(chOpen ? ch : null, r);
}
function stepChapter(d) {
  const k = curChId ? chapters.findIndex(c => c.id === curChId) : -1;
  const t = chapters[k + d];
  if (t) focusChapter(t);
}
prevBtn.onclick = () => stepChapter(-1);
nextBtn.onclick = () => stepChapter(1);

/* 記住上次閱讀位置(存在本機瀏覽器,不會上傳) */
let saveT = null;
function saveLast(ch, r) {
  const sec = document.getElementById('ch' + ch.id);
  if (!sec || !sec.classList.contains('open')) return;
  clearTimeout(saveT);
  saveT = setTimeout(() => {
    const last = r.items.length ? r.items[r.items.length - 1].el : null;
    const label = '第' + ch.zh + '章 ' + ch.title + (r.items.length ? ' › ' + r.items.map(i => i.label).join(' › ') : '');
    store.set('fi-last', JSON.stringify({ ch: ch.id, id: last ? last.id : '', label }));
  }, 800);
}
function offerResume() {
  let last = null;
  try { last = JSON.parse(store.get('fi-last', 'null')); } catch (_) { last = null; }
  if (!last) return;
  const ch = chapters.find(c => c.id === last.ch);
  if (!ch) return;
  const card = document.querySelector('.ovRw[data-ch="' + CSS.escape(ch.id) + '"]');
  document.querySelectorAll('.ovRw.last').forEach(c => { if (c !== card) c.classList.remove('last'); });
  if (card) card.classList.add('last');
  const rb = document.getElementById('ovResume');
  if (rb) {
    rb.hidden = false;
    rb.querySelector('.lb').textContent = last.label;
    rb.onclick = () => resume(ch, last.id);
  }
}
function resume(ch, id) {
  focusChapter(ch, { scroll: false });
  const el = id ? document.getElementById(id) : null;
  const dest = el || document.getElementById('ch' + ch.id);
  reveal(dest);
  dest.scrollIntoView({ block: 'start' });
  if (el) flash(el.tagName === 'DETAILS' ? el.querySelector('summary') : el);
}

/* 捲動:進度條、回頂端浮鈕、工作列、目錄高亮 */
let spy = null;
window.addEventListener('scroll', () => {
  if (spy) return;
  spy = setTimeout(() => {
    spy = null;
    const h = document.documentElement, max = h.scrollHeight - h.clientHeight;
    document.getElementById('prog').style.width = (max > 0 ? (h.scrollTop / max) * 100 : 0) + '%';
    document.getElementById('fab').classList.toggle('show', h.scrollTop > 600);
    if (bookT) return;                   // 正在看測試報告書,不更新檢修基準的位置
    updateBar();
    if (curChId) {
      const item = document.querySelector('#toc .t[data-ch="' + CSS.escape(curChId) + '"]');
      if (item) {
        const r = item.getBoundingClientRect(), tr = toc.getBoundingClientRect();
        if (r.top < tr.top || r.bottom > tr.bottom) item.scrollIntoView({ block: 'nearest' });
      }
    }
  }, 120);
}, { passive: true });

/* ════ 14. 搜尋 ════ */
const box = document.getElementById('searchBox');
const resWrap = document.getElementById('results');
const info = document.getElementById('searchInfo');
const INFO0 = info.innerHTML;
const chOrder = new Map(chapters.map((c, i) => [c.id, i]));
let timer = null, lastQ = '', act = -1;
box.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(doSearch, 220); });
function ensureAllParsed() {
  for (const ch of chapters) if (!ch.rendered) renderChapter(ch); // 渲染以建立索引(不會展開章節)
}
function findHits(q) {
  const qf = fold(q).t, hits = [], counts = {};
  ensureAllParsed();
  if (qf) flatIdx.forEach((f, n) => {
    const fd = f.fd || (f.fd = fold(f.text));
    const p = fd.t.indexOf(qf);
    if (p >= 0) { hits.push({ f, n, s0: fd.map[p], e0: fd.map[p + qf.length - 1] + 1 }); counts[f.chId] = (counts[f.chId] || 0) + 1; }   // 換算回原文位置
  });
  hits.sort((a, b) => (chOrder.get(a.f.chId) - chOrder.get(b.f.chId)) || (a.n - b.n));   // 依章次、原文順序
  return { hits, counts };
}
function doSearch() {
  const q = box.value.trim();
  lastQ = q; act = -1;
  resWrap.innerHTML = '';
  renderSuggest();
  const qf = fold(q).t;          // 全形/半形、㎏/kg、大小寫、空格一律視為相同
  if (q.length < 2 || qf.length < 1) { resWrap.style.display = 'none'; info.innerHTML = INFO0; return; }
  const { hits, counts } = findHits(q), LIMIT = 200;
  const nCh = Object.keys(counts).length;
  info.textContent = hits.length
    ? '找到 ' + hits.length + ' 筆,分布於 ' + nCh + ' 章' + (hits.length > LIMIT ? '(列出前 ' + LIMIT + ' 筆)' : '') + '。↑↓ 選擇、Enter 跳轉、Esc 清除'
    : '找不到「' + q + '」,可試較短的關鍵字。';
  resWrap.style.display = hits.length ? 'block' : 'none';
  let curG = null;
  for (const h of hits.slice(0, LIMIT)) {
    const ch = chapters.find(c => c.id === h.f.chId);
    if (curG !== ch.id) {
      curG = ch.id;
      const g = document.createElement('div');
      g.className = 'rg';
      g.innerHTML = '第' + esc(ch.zh) + '章 ' + esc(ch.title) + '<span>' + counts[ch.id] + ' 筆</span>';
      resWrap.appendChild(g);
    }
    const s = Math.max(0, h.s0 - 16);
    const snippet = esc(h.f.text.slice(s, h.s0)) + '<mark>' + esc(h.f.text.slice(h.s0, h.e0)) + '</mark>' + esc(h.f.text.substr(h.e0, 34));
    const path = String(h.f.path || '').replace(/\s*›\s*$/, '');
    const d = document.createElement('div');
    d.className = 'r';
    d.innerHTML = (path ? '<div class="rp">' + esc(path) + '</div>' : '') + '<div>' + (s > 0 ? '…' : '') + snippet + '…</div>';
    d.onclick = () => {
      setAct([...resWrap.querySelectorAll('.r')].indexOf(d), true);
      addRecent(q);
      jumpTo(ch, h.f.nodeId, q);
      if (isMobile()) drawer(false);
    };
    resWrap.appendChild(d);
  }
}
function setAct(i, noScroll) {
  const items = resWrap.querySelectorAll('.r');
  if (!items.length) return;
  act = Math.max(0, Math.min(items.length - 1, i));
  items.forEach((e, k) => e.classList.toggle('act', k === act));
  if (!noScroll) items[act].scrollIntoView({ block: 'nearest' });
}
/* 搜尋說明與常用關鍵字只在使用搜尋時展開,平時把空間讓給目錄(點到別處後才收起,避免點擊時版面移動) */
const srchWrap = document.getElementById('searchWrap');
srchWrap.addEventListener('focusin', () => srchWrap.classList.add('act'));
document.addEventListener('click', e => { if (e.isTrusted && !srchWrap.contains(e.target) && document.activeElement !== box) srchWrap.classList.remove('act'); });
box.addEventListener('keydown', e => {
  if (e.isComposing || e.keyCode === 229) return;             // 中文輸入法選字中
  if (e.key === 'ArrowDown') { e.preventDefault(); setAct(act + 1); }
  else if (e.key === 'ArrowUp') { e.preventDefault(); setAct(act - 1); }
  else if (e.key === 'Enter') {
    e.preventDefault();
    if (box.value.trim() !== lastQ) { clearTimeout(timer); doSearch(); }
    const items = resWrap.querySelectorAll('.r');
    const it = items[act >= 0 ? act : 0];
    if (it) it.click();
  } else if (e.key === 'Escape') {
    e.preventDefault(); e.stopPropagation();
    if (box.value) { box.value = ''; doSearch(); }
    else { box.blur(); if (isMobile()) drawer(false); }
  }
});
/* 只在目標段落內標出第一個命中字(不破壞段落內的交叉引用連結) */
function markIn(el, q) {
  document.querySelectorAll('mark.hit').forEach(m => { const p = m.parentNode; while (m.firstChild) p.insertBefore(m.firstChild, m); m.remove(); p.normalize(); });
  const qf = fold(q).t;
  if (!qf) return null;
  const scopes = el.classList.contains('cap') ? [el, el.nextElementSibling] : [el];
  for (const sc of scopes) {
    if (!sc || sc.style.display === 'none') continue;
    // 把範圍內所有文字節點串起來比對,命中處可跨越數值標示等行內標籤
    const tw = document.createTreeWalker(sc, NodeFilter.SHOW_TEXT);
    const nodes = [], starts = [];
    let all = '', n;
    while ((n = tw.nextNode())) { if (n.parentElement.closest('.ngNote, button')) continue; starts.push(all.length); nodes.push(n); all += n.nodeValue; }
    const fd = fold(all);
    const i = fd.t.indexOf(qf);
    if (i < 0) continue;
    const s0 = fd.map[i], e0 = fd.map[i + qf.length - 1] + 1;
    let first = null;
    for (let k = nodes.length - 1; k >= 0; k--) {          // 由後往前切,前面節點的位置不受影響
      const a = starts[k], b = a + nodes[k].nodeValue.length;
      if (b <= s0 || a >= e0) continue;
      let t = nodes[k];
      const from = Math.max(s0, a) - a, to = Math.min(e0, b) - a;
      if (to < t.nodeValue.length) t.splitText(to);
      if (from > 0) t = t.splitText(from);
      const m = document.createElement('mark'); m.className = 'hit';
      t.parentNode.replaceChild(m, t); m.appendChild(t);
      first = m;
    }
    return first;
  }
  return null;
}
function jumpTo(ch, nodeId, q) {
  remember();
  focusChapter(ch, { scroll: false });
  const el = document.getElementById(nodeId);
  if (!el) return;
  reveal(el);
  const m = q ? markIn(el, q) : null;
  (m || el).scrollIntoView({ block: 'center' });
  flash(el);
}

/* ════ 14-1. 搜尋容錯、本章大綱、查核模式、複製本段 ════ */

/* 搜尋用的字元摺疊:全形英數符號→半形、㎏→kg 等、去空白、轉小寫。
   同時記錄每個摺疊後字元對應的原文位置,以便把命中處換算回原文來標示。 */
const FOLD1 = { '㎏': 'kg', '㎎': 'mg', '㎝': 'cm', '㎜': 'mm', '㎞': 'km', '㎡': 'm2', '㎥': 'm3', '²': '2', '³': '3' };
function fold(s) {
  let t = '';
  const map = [];
  for (let i = 0; i < s.length; i++) {
    const c = s[i], code = c.charCodeAt(0);
    let o;
    if (code >= 0xFF01 && code <= 0xFF5E) o = String.fromCharCode(code - 0xFEE0);
    else if (FOLD1[c] !== undefined) o = FOLD1[c];
    else if (/\s/.test(c)) o = '';
    else o = c;
    o = o.toLowerCase();
    for (let k = 0; k < o.length; k++) { t += o[k]; map.push(i); }
  }
  return { t, map };
}

/* 搜尋建議:最近搜尋 + 常用關鍵字(僅為搜尋詞,點了就是搜尋) */
const SUGGEST = ['放水壓力', '放水量', '動作時間', '絕緣電阻', '音壓', '照度', '遲延', '水帶', '緊急電源', '綜合檢查'];
let recent = [];
try { recent = JSON.parse(store.get('fi-recent', '[]')) || []; } catch (_) { recent = []; }
function addRecent(q) {
  recent = [q].concat(recent.filter(x => x !== q)).slice(0, 6);
  store.set('fi-recent', JSON.stringify(recent));
}
const sgEl = document.getElementById('suggest');
function renderSuggest() {
  if (box.value.trim()) { sgEl.style.display = 'none'; return; }
  sgEl.style.display = '';
  let h = '';
  if (recent.length) h += '<span class="sl">最近搜尋</span>' + recent.map(t => '<a class="rc">' + esc(t) + '</a>').join('');
  h += '<span class="sl">常用關鍵字</span>' + SUGGEST.map(t => '<a>' + esc(t) + '</a>').join('');
  sgEl.innerHTML = h;
}
sgEl.addEventListener('click', e => {
  const a = e.target.closest('a');
  if (!a) return;
  box.value = a.textContent;
  doSearch();
  box.focus();
});

/* 共用:某元素在章內的路徑(大項 › 細項 …) */
function pathOf(el) {
  const sec = el.closest('section.chap');
  const items = [];
  for (let p = el.parentElement; p && p !== sec; p = p.parentElement) {
    if (p.classList.contains('lvl') && p.previousElementSibling) items.unshift(headLabel(p.previousElementSibling));
    else if (p.tagName === 'DETAILS' && p.classList.contains('l1')) items.unshift(headLabel(p.querySelector('summary')));
  }
  return items.join(' › ');
}
function itemText(t) {
  const l = t.querySelector(':scope > .lab'), x = t.querySelector(':scope > .tx');
  return ((l ? l.textContent : '') + (x ? x.textContent : t.textContent)).replace(/\s+/g, ' ').trim();
}
function copyText(s, okMsg) {
  const done = () => toast(okMsg || '已複製到剪貼簿', [], 2200);
  const fallback = () => {
    const ta = document.createElement('textarea');
    ta.value = s; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (_) { ok = false; }
    ta.remove();
    if (ok) done(); else toast('瀏覽器不允許自動複製,請手動選取文字', [], 3500);
  };
  if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(s).then(done, fallback);
  else fallback();
}

/* ── 本章大綱 ── */
const olEl = document.getElementById('outline'), olBtn = document.getElementById('olBtn');
let olCh = null, olEntries = [];
function olLabel(n) {
  const l = n.querySelector(':scope > .lab'), t = n.querySelector(':scope > .tx');
  return (l ? l.textContent : '') + clip(t ? t.textContent : n.textContent, 20);
}
function buildOutline(ch) {
  if (olCh === ch && olEl.childElementCount) return;
  olCh = ch; olEntries = [];
  olEl.innerHTML = '';
  olEl.classList.toggle('has', !!ch);
  if (!ch) {
    olEl.innerHTML = '<div class="olEmpty">開啟任一章後,這裡會列出該章大綱。</div>';
    if (olEl.classList.contains('pop')) olPop(false);
    return;
  }
  const body = document.querySelector('#ch' + CSS.escape(ch.id) + ' .chapBody');
  const hd = document.createElement('div');
  hd.className = 'olHd';
  hd.innerHTML = esc('第' + ch.zh + '章 ' + ch.title) + '<small>本章大綱 · 點選即跳至該處</small>';
  olEl.appendChild(hd);
  const add = (el, label, cls) => {
    const a = document.createElement('a');
    a.className = cls; a.textContent = label; a.title = label;
    a.onclick = () => {
      remember();
      reveal(el);
      if (el.tagName === 'DETAILS') el.open = true;
      el.scrollIntoView({ block: 'start' });
      flash(el.tagName === 'DETAILS' ? el.querySelector('summary') : el);
      olPop(false);
    };
    olEl.appendChild(a);
    olEntries.push({ el, a });
  };
  body.querySelectorAll(':scope > details.l1').forEach(d => {
    add(d, clip(d.querySelector('summary').textContent, 24), 'o1');
    d.querySelectorAll(':scope > .inner > .n.l2, :scope > .inner > .n.uhead').forEach(n => {
      // 只列真正的標題:有編號者或無編號節名;圖後接續的段落文字不列
      if (n.classList.contains('uhead') || n.querySelector(':scope > .lab')) add(n, olLabel(n), 'o2');
    });
  });
}
function syncOutline(ch, r) {
  buildOutline(ch);
  if (!ch) return;
  const els = new Set((r.items || []).map(i => i.el));
  let last = null;
  for (const e of olEntries) {
    const on = els.has(e.el);
    e.a.classList.toggle('on', on);
    if (on) last = e.a;
  }
  if (last && getComputedStyle(olEl).display !== 'none') {     // 讓目前項目留在大綱可視範圍內(只捲大綱本身)
    const ar = last.getBoundingClientRect(), orr = olEl.getBoundingClientRect();
    if (ar.top < orr.top + 30 || ar.bottom > orr.bottom - 10) olEl.scrollTop += ar.top - orr.top - orr.height / 3;
  }
}
function olPop(on) {
  if (on && !olCh) { toast('請先開啟任一章,才有本章大綱', [], 2500); return; }
  olEl.classList.toggle('pop', on);
  olBtn.setAttribute('aria-expanded', on ? 'true' : 'false');
  if (on) updateBar(true);
}
olBtn.onclick = e => { e.stopPropagation(); olPop(!olEl.classList.contains('pop')); };
document.addEventListener('click', e => {
  if (olEl.classList.contains('pop') && !olEl.contains(e.target) && !olBtn.contains(e.target)) olPop(false);
});

/* ── 查核模式:判定方法逐條記錄 ✓ 合格 / ✗ 不合格;不合格可加備註(只存本機) ──
   儲存:fi-ck = {節點id:1|2};fi-cknote = {節點id:備註文字} */
let ckOn = false;
const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const readJ = (k, dflt) => { try { const v = JSON.parse(store.get(k, 'null')); return v && typeof v === 'object' ? v : dflt; } catch (_) { return dflt; } };
let ck = readJ('fi-ck', {}), ckNotes = readJ('fi-cknote', {});
let ckVals = readJ('fi-ckval', {}), ckFix = readJ('fi-ckfix', {});      // ckVals = {節點id:實測值};ckFix = {節點id:{n:原不合格備註,d:改善確認日期}}(複查後改為合格者)
function saveCk() {
  for (const k in ckFix) if (ck[k] !== 1) delete ckFix[k];
  store.set('fi-ck', JSON.stringify(ck)); store.set('fi-cknote', JSON.stringify(ckNotes));
  store.set('fi-ckval', JSON.stringify(ckVals)); store.set('fi-ckfix', JSON.stringify(ckFix));
}
/* 條文要求量測或讀表的,查核時附「實測值」欄(只供記錄,不自動判定合格與否) */
const MEAS = /指示值|電壓表等?之?指示應|電壓表等指示|運轉電流|放水壓力|放射壓力|放水量|放射量|出水量|全閉壓力|設定壓力值?(應|適當)|設定壓力值，|照度|音量應|音壓|絕緣電阻|動作時間|動作時限|端子電壓|動作電壓值|規定電壓值|測定值|轉矩|水量應|藥劑量之|重量|發泡倍率|下降速度/;
function isMeas(t) {
  const x = t.querySelector(':scope > .tx'), s = x ? x.textContent : '';
  return (MEAS.test(s) || !!x && !!x.querySelector('.nv:not(.cn)')) && !/^應標示|^介入中繼器|^檢查方法採用|不得發現|應明顯易見/.test(s);
}
// 曾短暫提供的「案場」版本:把當時選用案場的紀錄併回單一紀錄,不遺失
(function () {
  const st = readJ('fi-sites', null);
  if (!st || !st.cur) return;
  const d = readJ('fi-ck:' + st.cur, null);
  if (d && d.marks) { ck = d.marks; ckNotes = d.notes || {}; saveCk(); }
  try { localStorage.removeItem('fi-sites'); } catch (_) {}
})();

const ckBtn = document.getElementById('ckBtn');
/* 不合格備註的現成用語:只取自該條條文本身「應無…」所列的缺失名稱,點一下填入,不必打字 */
const NQ = /變形|損傷|脫落|腐蝕|鏽蝕|銹蝕|污損|鬆動|鬆脫|鬆弛|洩漏|漏水|漏氣|漏油|漏液|斷線|彎曲|阻塞|堵塞|發熱|龜裂|斷裂|破裂|裂開|裂痕|生鏽|生銹|熔斷|溶斷|灰塵附著|異物附著|振動|震動|雜音|燒損|剝離|剝落|變質|短缺|劣化|老化|浮游物|沈澱物|沉澱物|模糊不清|破損|障礙物|磨損|閃爍|熄燈|綻開|變色|異臭|積水|受潮|固化/;
function noteWords(t) {
  const x = t.querySelector(':scope > .tx'), out = [];
  for (const m of (x ? x.textContent : '').matchAll(/無([^。；，,;:：（(]{2,60})/g))
    for (let w of m[1].replace(/等.*$/, '').split(/[、及或與]/)) {
      w = w.trim().replace(/^(顯著|明顯)(的|之)?/, '').replace(/(之|的)?(情形|現象|狀況)$/, '');
      if (w.length >= 2 && w.length <= 7 && NQ.test(w) && !/[應無被因]/.test(w) && out.indexOf(w) < 0) out.push(w);
    }
  return out.slice(0, 8);
}
function noteBox(t, ph) {
  const nb = document.createElement('div'), ws = noteWords(t);
  nb.className = 'ngNote';
  nb.innerHTML = '<input type="text" maxlength="120" placeholder="' + ph + '">' +
    (ws.length ? '<span class="nq">' + ws.map(w => '<button type="button" data-w="' + esc(w) + '" aria-label="備註填入 ' + esc(w) + '"></button>').join('') + '</span>' : '');
  nb.firstChild.value = ckNotes[t.id] || '';
  return nb;
}
document.addEventListener('mousedown', e => { if (e.target.closest && e.target.closest('.nq button')) e.preventDefault(); });   // 點用語時不搶走輸入框的焦點
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('.nq button');
  if (!b) return;
  const inp = b.closest('.ngNote').querySelector('input'), w = b.dataset.w, v = inp.value.trim(), re = new RegExp('(^|[、,，]\\s*)' + w + '(?=$|[、,，])');
  inp.value = re.test(v) ? v.replace(re, '').replace(/^[、,，]\s*/, '') : v + (v && !/[、,，]$/.test(v) ? '、' : '') + w;      // 再點一次 = 拿掉;自己打的字不動
  inp.dispatchEvent(new Event('input', { bubbles: true }));
});
function setCk(on, quiet) {
  ckOn = !!on;
  document.body.classList.toggle('ckmode', ckOn);
  store.set('fi-ckmode', ckOn ? '1' : '0');
  updateCkBtn();
  chapters.forEach(c => { if (c.rendered) renderCkBar(c); });
  if (!quiet) toast(ckOn ? '條文旁已顯示 ✓ ✗,可直接按' : '條文旁的 ✓ ✗ 已隱藏,紀錄仍保留', [], 2500);
}
/* 工作列「查核」:在總覽 → 選設備或接續;閱讀某章時 → 從目前這段往下第一條沒查的開始 */
function checkHere() {
  const p = probeHere(), ch = p.r.sec && chapters.find(c => 'ch' + c.id === p.r.sec.id);
  if (!ch) { if (checkRows().length) continueCheck(); else openPick(); return; }
  let at = null;
  if (p.r.items.length && p.el) {
    const el = p.el.closest('.n,.kwline,.kwblock,.lvl') || p.el;
    at = ckTargetsOf(ch).find(t => !ck[t.id] && (t === el || el.contains(t) || el.compareDocumentPosition(t) & 4));
  }
  startGuide(ch, at ? { at } : null);
}
ckBtn.onclick = checkHere;
function paintCk(t) {
  const s = ck[t.id] || 0;
  t.classList.toggle('ck-ok', s === 1);
  t.classList.toggle('ck-ng', s === 2);
  t.classList.toggle('ck-na', s === 3);
  if (ckVals[t.id]) t.dataset.val = ckVals[t.id]; else delete t.dataset.val;
  const b = t.querySelector(':scope > .ck');
  if (b) b.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', +x.dataset.s === s ? 'true' : 'false'));
  // 不合格時,於該條下方提供備註欄
  let nb = t.querySelector(':scope > .ngNote');
  if (s === 2) {
    if (!nb) {
      nb = noteBox(t, '不合格備註(位置、狀況等),可留白');
      t.appendChild(nb);
    }
    const inp = nb.firstChild;
    inp.dataset.k = t.id;
    if (document.activeElement !== inp) inp.value = ckNotes[t.id] || '';
  } else if (nb) nb.remove();
}
function ckStatOf(marks, ch) {
  const pre = 'x' + ch.id + '_';
  let ok = 0, ng = 0, na = 0;                       // na = 現場無此項;n = 已處理條數(三者合計)
  for (const k in marks) if (k.indexOf(pre) === 0) { if (marks[k] === 1) ok++; else if (marks[k] === 2) ng++; else if (marks[k] === 3) na++; }
  return { ok, ng, na, n: ok + ng + na };
}
const ckStat = ch => ckStatOf(ck, ch);
const ckTargetsOf = ch => [...document.querySelectorAll('#ch' + CSS.escape(ch.id) + ' .ckt')];
function failLine(t, i) {
  const note = ckNotes[t.id];
  return (i + 1) + '. ' + pathOf(t) + ' › ' + itemText(t) + (note ? '\n   備註:' + note : '');
}
function renderCkBar(ch) {
  updateCkBtn();
  const bar = document.querySelector('#ch' + CSS.escape(ch.id) + ' .ckBar');
  if (!bar) return;
  const { ok, ng, na, n: done } = ckStat(ch), tot = ch.ckTotal || 0;
  const pct = v => (tot ? Math.min(100, v / tot * 100) : 0).toFixed(1) + '%';
  bar.innerHTML =
    '<div class="row"><span class="ckS"><b>已查</b> ' + done + ' / ' + tot + ' 條' +
    '<span class="meter"><i class="mo" style="width:' + pct(ok) + '"></i><i class="mn" style="width:' + pct(ng) + '"></i><i class="ma" style="width:' + pct(na) + '"></i></span></span>' +
    '<button type="button" class="gGo" data-a="guide">逐頁查核' + (done ? (done < tot ? '(接續)' : '(已完成)') : '') + '</button>' +
    '<button type="button" data-a="mode" aria-pressed="' + ckOn + '" title="在判定方法每一條前面直接按 ✓ 合格 或 ✗ 不合格(可填備註),再按同一顆取消。紀錄只存在這台裝置,不取代法定檢查表">條文旁 ✓✗:' + (ckOn ? '開' : '關') + '</button></div>' +
    '<div class="row"' + (done ? '' : ' hidden') + '><span>✓ <b class="o">' + ok + '</b>  ✗ <b class="n">' + ng + '</b>' + (na ? '  無此項 <b>' + na + '</b>' : '') + '</span>' +
    '<button type="button" data-a="next"' + (ckOn && done && done < tot ? '' : ' hidden') + '>下一條未查 ↓</button>' +
    '<button type="button" data-a="ng"' + (ng ? '' : ' hidden') + ' title="列出本章不合格的條文">不合格(' + ng + ')</button>' +
    '<button type="button" data-a="rep" title="查核報告">報告</button>' +
    '<button type="button" data-a="clr" title="清除本章的查核紀錄">清除</button></div>';
  bar.querySelector('[data-a="rep"]').onclick = () => openReport();
  bar.querySelector('[data-a="guide"]').onclick = () => startGuide(ch);
  bar.querySelector('[data-a="mode"]').onclick = () => setCk(!ckOn);
  updateFlow(ch);
  bar.querySelector('[data-a="next"]').onclick = () => {
    const t = ckTargetsOf(ch).find(x => !ck[x.id]);
    if (!t) return;
    remember(); reveal(t); t.scrollIntoView({ block: 'center' }); flash(t);
  };
  bar.querySelector('[data-a="ng"]').onclick = () => { bar.dataset.ng = bar.dataset.ng === '1' ? '' : '1'; renderCkBar(ch); };
  bar.querySelector('[data-a="clr"]').onclick = () => {
    if (!window.confirm('確定要清除「第' + ch.zh + '章 ' + ch.title + '」的全部查核紀錄(含備註)?清除後無法復原。')) return;
    const pre = 'x' + ch.id + '_';
    Object.keys(ck).forEach(k => { if (k.indexOf(pre) === 0) delete ck[k]; });
    [ckNotes, ckVals].forEach(o => Object.keys(o).forEach(k => { if (k.indexOf(pre) === 0) delete o[k]; }));
    saveCk();
    ckTargetsOf(ch).forEach(paintCk);
    bar.dataset.ng = '';
    renderCkBar(ch); updateOvCk();
  };
  if (bar.dataset.ng === '1' && ng) {
    const list = document.createElement('div');
    list.className = 'ngList';
    const fails = ckTargetsOf(ch).filter(t => ck[t.id] === 2);
    for (const t of fails) {
      const a = document.createElement('a');
      const note = ckNotes[t.id];
      a.innerHTML = '<small>' + esc(pathOf(t)) + '</small>' + esc(itemText(t)) + (note ? '<em>備註:' + esc(note) + '</em>' : '');
      a.onclick = () => { remember(); reveal(t); t.scrollIntoView({ block: 'center' }); flash(t); };
      list.appendChild(a);
    }
    const ops = document.createElement('div');
    ops.className = 'ngOps';
    const cb = document.createElement('button');
    cb.type = 'button'; cb.textContent = '複製本章不合格清單';
    cb.onclick = () => copyText('第' + ch.zh + '章 ' + ch.title +
      ' 不合格項目(共 ' + fails.length + ' 條)\n' + fails.map(failLine).join('\n'), '不合格清單已複製');
    ops.appendChild(cb);
    list.appendChild(ops);
    bar.appendChild(list);
  }
}
function updateOvCk() {
  renderOvPanel();                 // 會先渲染有紀錄的章,之後才有判定總條數
  document.querySelectorAll('.ovRw').forEach(row => {
    const ch = chapters.find(c => c.id === row.dataset.ch), { ng, n } = ckStat(ch), b = row.querySelector('.ovGo'), all = n && ch.ckTotal && n >= ch.ckTotal;
    b.innerHTML = !n ? '查核' : '查核 <small>' + (all ? '✓' : n + (ch.ckTotal ? '/' + ch.ckTotal : '')) + (ng ? ' <i>✗' + ng + '</i>' : '') + '</small>';
    b.title = !n ? '只查這一種設備:一段一段判定合格/不合格' : '已查 ' + n + (ch.ckTotal ? ' / ' + ch.ckTotal : '') + ' 條' + (ng ? ',不合格 ' + ng + ' 條' : '') + ';按一下' + (all ? '再看一次' : '接著查');
  });
}

/* 不合格備註:輸入即存(稍作延遲) */
let noteT = null;
document.getElementById('chapters').addEventListener('input', e => {
  const inp = e.target;
  if (!inp.matches || !inp.matches('.ngNote input')) return;
  const k = inp.dataset.k, v = inp.value.trim();
  if (v) ckNotes[k] = v; else delete ckNotes[k];
  clearTimeout(noteT);
  noteT = setTimeout(() => {
    saveCk();
    const sec = inp.closest('section.chap'), ch = chapters.find(c => 'ch' + c.id === sec.id);
    const bar = sec.querySelector('.ckBar');
    if (ch && bar && bar.dataset.ng === '1') renderCkBar(ch);
  }, 400);
});
document.getElementById('chapters').addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.matches && e.target.matches('.ngNote input')) e.target.blur();
});

/* ── 對話框共用 ── */
function dlgShow(el, on) {
  if (el === gEl && !on) store.set('fi-gopen', '');          // 正常離開;沒走到這裡(頁面被關掉)的,下次開啟自動接回
  el.classList.toggle('show', on);
  document.documentElement.classList.toggle('dlgOpen', !!document.querySelector('.dlg.show'));
}
document.querySelectorAll('.dlg').forEach(d => d.addEventListener('click', e => { if (e.target === d) dlgShow(d, false); }));

/* ── 全部查核報告(可列印/存成 PDF、可複製文字) ── */
const repEl = document.getElementById('report');
let repText = '';
/* 「現場無此項」的列法:整段都是就只列段落名稱,只有部分條文時才逐條列 */
function naLines(ch) {
  const by = new Map();
  ckTargetsOf(ch).forEach(t => { const kb = t.closest('.kwblock.kwj'); if (!by.has(kb)) by.set(kb, []); by.get(kb).push(t); });
  const out = [];
  by.forEach((ts, kb) => {
    const na = ts.filter(t => ck[t.id] === 3);
    if (na.length === ts.length) out.push(pathOf(kb)); else na.forEach(t => out.push(pathOf(t) + ' › ' + itemText(t)));
  });
  return out.filter((x, i) => out.indexOf(x) === i);
}
function openReport(y) {
  ensureAllParsed();                // 各章需渲染後才知道判定條數
  const now = new Date();
  const stamp = today() + ' ' + String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
  let T = { tot: 0, ok: 0, ng: 0, na: 0, n: 0 }, naHtml = '', naTxt = '', fixHtml = '', fixTxt = '', fixN = 0, valHtml = '', valTxt = '', valN = 0, rows = '', untouched = 0, failsHtml = '', failsTxt = '', fn = 0;
  const txtRows = [];
  const todo = checkRows().filter(c => !chDone(c)).map(c => c.title + '(未查 ' + (c.ckTotal - ckStat(c).n) + ' 條)');
  for (const ch of chapters) {
    const tot = ch.ckTotal || 0, { ok, ng, na, n } = ckStat(ch);
    T.tot += tot; T.ok += ok; T.ng += ng; T.na += na; T.n += n;
    if (!n) { untouched++; continue; }
    rows += '<tr><td>第' + esc(ch.zh) + '章</td><td>' + esc(ch.title) + '</td><td class="num">' + n + ' / ' + tot + '</td>' +
      '<td class="num o">' + ok + '</td><td class="num' + (ng ? ' n' : '') + '">' + ng + '</td><td class="num">' + na + '</td></tr>';
    txtRows.push('第' + ch.zh + '章 ' + ch.title + ':已查 ' + n + '/' + tot + ',合格 ' + ok + ',不合格 ' + ng + ',無此項 ' + na);
    if (na) {
      const ls = naLines(ch);
      naHtml += '<div class="rpNa"><h4>第' + esc(ch.zh) + '章 ' + esc(ch.title) + '(' + na + ' 條)</h4><ul>' + ls.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul></div>';
      naTxt += '\n【第' + ch.zh + '章 ' + ch.title + '】\n' + ls.map(x => '- ' + x).join('\n') + '\n';
    }
    const ts = ckTargetsOf(ch), head = '第' + ch.zh + '章 ' + ch.title;
    const li = (t, extra) => '<li data-id="' + esc(t.id) + '"><small>' + esc(pathOf(t)) + '</small>' + esc(itemText(t)) + extra + '</li>';
    const fx = ts.filter(t => ckFix[t.id] && ck[t.id] === 1), vs = ts.filter(t => ckVals[t.id] && ck[t.id] !== 3);
    if (fx.length) {
      fixN += fx.length;
      fixHtml += '<div class="rpCh"><h4>' + esc(head) + '(' + fx.length + ' 條)</h4><ol>' + fx.map(t => li(t, '<div class="rpFix">' + esc(fixLine(t)) + '</div>')).join('') + '</ol></div>';
      fixTxt += '\n【' + head + '】\n' + fx.map((t, i) => (i + 1) + '. ' + pathOf(t) + ' › ' + itemText(t) + '\n   ' + fixLine(t)).join('\n') + '\n';
    }
    if (vs.length) {
      valN += vs.length;
      valHtml += '<div class="rpCh"><h4>' + esc(head) + '(' + vs.length + ' 筆)</h4><ol>' + vs.map(t => li(t, '<div class="rpVal">實測值:' + esc(ckVals[t.id]) + '</div>')).join('') + '</ol></div>';
      valTxt += '\n【' + head + '】\n' + vs.map((t, i) => (i + 1) + '. ' + pathOf(t) + ' › ' + itemText(t) + '\n   實測值:' + ckVals[t.id]).join('\n') + '\n';
    }
    if (ng) {
      const fails = ts.filter(t => ck[t.id] === 2);
      failsHtml += '<div class="rpCh"><h4>第' + esc(ch.zh) + '章 ' + esc(ch.title) + '(' + fails.length + ' 條)</h4><ol>' +
        fails.map(t => li(t, ckNotes[t.id] ? '<div class="rpNote">備註:' + esc(ckNotes[t.id]) + '</div>' : '')).join('') + '</ol></div>';
      failsTxt += '\n【第' + ch.zh + '章 ' + ch.title + '】\n' + fails.map(failLine).join('\n') + '\n';
      fn += fails.length;
    }
  }
  const warn = '本紀錄為使用者於本易讀版自行勾選之結果,僅供現場自我核對,不取代法定檢查表及檢修申報書表。' +
    '判定基準文字摘自「消防安全設備及必要檢修項目檢修基準」(內政部 114 年 1 月 9 日修正,內授消字第1131606634號)。';
  // 有內容的部分才列,依序編號:[標題, 畫面內容, 文字內容]
  const extra = [
    fixN && ['複查已改善(共 ' + fixN + ' 條)', fixHtml, fixTxt],
    valN && ['實測值(共 ' + valN + ' 筆)', valHtml, valTxt],
    T.na && ['現場無此項(共 ' + T.na + ' 條)', naHtml, naTxt],
    todo.length && ['尚未查完的設備(' + todo.length + ' 種)', '<p class="rpSmall">' + todo.map(esc).join('、') + '</p>', '\n' + todo.join('、')]
  ].filter(Boolean).map((x, i) => ['三四五六'.charAt(i) + '、' + x[0], x[1], x[2]]);
  repEl.querySelector('.rpBody').innerHTML =
    '<h2>消防安全設備檢修 查核紀錄</h2>' +
    '<div class="rpMeta"><span>產生時間:' + stamp + '</span></div>' +
    '<p class="rpWarn">※ ' + warn + '</p>' +
    '<div class="rpSum"><div><b>' + T.n + '</b><span>已查條數</span></div><div class="o"><b>' + T.ok + '</b><span>合格</span></div>' +
    '<div class="n"><b>' + T.ng + '</b><span>不合格</span></div><div><b>' + T.na + '</b><span>現場無此項</span></div><div><b>' + (28 - untouched) + '</b><span>已查章數 / 28</span></div></div>' +
    '<h3>一、各章查核進度</h3>' +
    (rows ? '<table class="rpT"><thead><tr><th>章</th><th>設備</th><th>已查 / 判定條數</th><th>合格</th><th>不合格</th><th>無此項</th></tr></thead><tbody>' + rows + '</tbody></table>' +
            (untouched ? '<p class="rpSmall">其餘 ' + untouched + ' 章尚無查核紀錄,未列出。</p>' : '')
          : '<p class="rpSmall">尚無任何查核紀錄。請回設備總覽,從「1 選設備」開始。</p>') +
    '<h3>二、不合格項目' + (fn ? '(共 ' + fn + ' 條)' : '') + '</h3>' +
    (failsHtml || '<p class="rpSmall">無不合格項目。</p>') +
    extra.map(x => '<h3>' + x[0] + '</h3>' + x[1]).join('');
  repText = '消防安全設備檢修 查核紀錄\n產生時間:' + stamp + '\n※ ' + warn +
    '\n\n一、各章查核進度\n' + (txtRows.join('\n') || '(尚無紀錄)') +
    '\n合計:已查 ' + T.n + ' 條,合格 ' + T.ok + ',不合格 ' + T.ng + ',無此項 ' + T.na +
    '\n\n二、不合格項目' + (fn ? '(共 ' + fn + ' 條)' : '') + (failsTxt || '\n(無)') + extra.map(x => '\n\n' + x[0] + x[2]).join('');
  repEl.querySelector('[data-a="re"]').hidden = !T.ng;
  dlgShow(repEl, true);
  repEl.scrollTop = y > 0 ? y : 0;
}
const fixLine = t => '已改善,' + ckFix[t.id].d + ' 複查合格' + (ckFix[t.id].n ? ';原不合格備註:' + ckFix[t.id].n : '');
const chOf = t => { const id = t.closest('section.chap').id; return chapters.find(c => 'ch' + c.id === id); };

/* ── 複查不合格:改善後逐條確認,改記為合格但保留原來的不合格紀錄 ── */
const reEl = document.getElementById('recheck');
function openRe(y) {
  const box = reEl.querySelector('.reBody');
  let h = '', left = 0, fixed = 0;
  for (const ch of chapters) {
    const pre = 'x' + ch.id + '_', ks = Object.keys(ck).filter(k => k.indexOf(pre) === 0 && (ck[k] === 2 || ckFix[k]));
    if (!ks.length) continue;
    renderChapter(ch);
    const ts = ckTargetsOf(ch).filter(t => ck[t.id] === 2 || ckFix[t.id]);
    h += '<h4>第' + esc(ch.zh) + '章 ' + esc(ch.title) + '</h4>';
    for (const t of ts) {
      const fx = ck[t.id] === 1; if (fx) fixed++; else left++;
      h += '<div class="reI' + (fx ? ' done' : '') + '" data-id="' + esc(t.id) + '"><div class="reT"><small>' + esc(pathOf(t)) + '</small>' + esc(itemText(t)) +
        (fx ? '<em class="o">' + esc(fixLine(t)) + '</em>' : ckNotes[t.id] ? '<em>備註:' + esc(ckNotes[t.id]) + '</em>' : '') + '</div>' +
        '<div class="reB">' + (fx ? '<button type="button" data-a="unfix">改回不合格</button>' : '<button type="button" class="pri" data-a="fix">✓ 已改善</button><button type="button" data-a="see">看檢查方法/改備註</button>') + '</div></div>';
    }
  }
  reEl.querySelector('.reSum').innerHTML = left ? '待改善 <b>' + left + '</b> 條' + (fixed ? ' · 已改善 ' + fixed + ' 條' : '') : fixed ? '<b class="o">✓ ' + fixed + ' 條都已改善</b>' : '';
  box.innerHTML = h || '<p class="rpSmall">目前沒有不合格項目。</p>';
  dlgShow(reEl, true);
  reEl.scrollTop = y > 0 ? y : 0;
}
reEl.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  const a = b.dataset.a, y = reEl.scrollTop, it = b.closest('.reI'), t = it && document.getElementById(it.dataset.id);
  if (a === 'close') dlgShow(reEl, false);
  else if (a === 'rep') { dlgShow(reEl, false); openReport(); }
  else if (t && a === 'see') { dlgShow(reEl, false); startGuide(chOf(t), { at: t, back: () => openRe(y) }); }
  else if (t) {
    if (a === 'fix') { ck[t.id] = 1; ckFix[t.id] = { n: ckNotes[t.id] || '', d: today() }; delete ckNotes[t.id]; }
    else { const n = ckFix[t.id].n; ck[t.id] = 2; delete ckFix[t.id]; if (n) ckNotes[t.id] = n; }
    saveCk(); paintCk(t); renderCkBar(chOf(t)); updateOvCk(); openRe(y);
  }
});
repEl.querySelector('.rpBody').addEventListener('click', e => {
  const li = e.target.closest('li[data-id]');
  if (!li) return;
  const t = document.getElementById(li.dataset.id);
  if (!t) return;
  const y = repEl.scrollTop;
  dlgShow(repEl, false);
  startGuide(chOf(t), { at: t, back: () => openReport(y) });      // 直接在查核畫面修改,關閉後回到報告原處
});
repEl.querySelector('[data-a="exp"]').onclick = () => exportCk();
repEl.querySelector('[data-a="re"]').onclick = () => { dlgShow(repEl, false); openRe(); };
repEl.querySelector('[data-a="print"]').onclick = () => {
  document.body.classList.add('rp-print');
  setTimeout(() => window.print(), 60);
};
window.addEventListener('afterprint', () => document.body.classList.remove('rp-print'));
repEl.querySelector('[data-a="copy"]').onclick = () => copyText(repText, '查核報告文字已複製');
repEl.querySelector('[data-a="close"]').onclick = () => dlgShow(repEl, false);
repEl.querySelector('[data-a="clear"]').onclick = () => { if (clearAllCk()) dlgShow(repEl, false); };

/* 章節渲染後的加工:本章重點數值、複製鈕、查核圓圈 */
function decorateChapter(ch, body) {
  const tops = [];
  const qa = document.querySelector('#quick a[data-jump="' + ch.id + '"]');
  if (qa) {
    const kb = document.createElement('div');
    kb.className = 'keyBox';
    kb.innerHTML = '<div class="kbH">本章重點數值<small>整理自本章原文,方便速查;施作與申報以下方全文為準</small></div>' +
      '<div class="kbB">' + qa.closest('tr').children[1].innerHTML + '</div>';
    tops.push(kb);
  }
  const sb = document.createElement('div');
  sb.className = 'stBar';
  const bar = document.createElement('div');
  bar.className = 'ckBar';
  const two = document.createElement('div');      // 讀書與查核併成一排
  two.className = 'topRow';
  two.append(sb, bar);
  tops.push(two);
  for (let i = tops.length - 1; i >= 0; i--) body.insertBefore(tops[i], body.firstChild);

  markPairs(body);
  smPaint(ch, body);
  kPaint(body);                  // 綠字=合格的標準、橘字=例外(程式在檔尾)
  body.querySelectorAll('.kwblock').forEach(kb => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'cp';
    b.title = '複製本段(含所屬章節路徑)'; b.setAttribute('aria-label', '複製本段');
    kb.appendChild(b);
    const f = document.createElement('button');
    f.type = 'button'; f.className = 'fv';
    kb.appendChild(f);
    paintFav(kb);
  });

  // 查核對象:判定方法卡片內的最末層條文;卡片內沒有細項時,以該行「判定方法…」本身為對象
  const targets = [];
  body.querySelectorAll('.kwblock.kwj').forEach(kb => {
    const leaves = [...kb.querySelectorAll('.n:not(.uhead)')].filter(n =>
      n.closest('.kwblock') === kb && !(n.nextElementSibling && n.nextElementSibling.classList.contains('lvl') && n.nextElementSibling.querySelector('.n:not(.uhead), .kwline')));   // 底下只有表格的條文也算一條
    if (leaves.length) targets.push(...leaves);
    else { const kl = kb.querySelector(':scope > .kwline'); if (kl) targets.push(kl); }
  });
  for (const t of targets) {
    if (!t.id) continue;
    const b = document.createElement('span');
    b.className = 'ck';
    b.innerHTML = '<button type="button" class="ok" data-s="1" title="合格(再按一次取消)" aria-label="合格"></button><button type="button" class="ng" data-s="2" title="不合格(再按一次取消)" aria-label="不合格"></button><button type="button" class="na" data-s="3" title="現場無此項(再按一次取消)" aria-label="現場無此項"></button>';
    t.insertBefore(b, t.firstChild);
    t.classList.add('ckt');
    paintCk(t);
  }
  // 舊版有些「判定方法」只能整張標記,現已逐條可標:原來的 ✗ 與備註移到該張第一條,原來的 ✓ 不沿用(當時沒有逐條看到),請重新確認
  const pre = 'x' + ch.id + '_', valid = new Set([...body.querySelectorAll('.ckt')].map(t => t.id)), old = Object.keys(ck).filter(k => k.indexOf(pre) === 0 && !valid.has(k));
  for (const k of old) {
    const o = document.getElementById(k), first = o && o.closest('.kwblock') && o.closest('.kwblock').querySelector('.ckt');
    if (ck[k] === 2 && first && !ck[first.id]) { ck[first.id] = 2; if (ckNotes[k]) ckNotes[first.id] = ckNotes[k]; paintCk(first); }
    delete ck[k]; delete ckNotes[k];
  }
  if (old.length) saveCk();
  ch.ckTotal = valid.size;
  renderCkBar(ch);
}

/* ── 左右對照:寬螢幕時,相鄰的「檢查方法」與「判定方法」並排(只改排版,不動文字與順序);
      含表格或圖題者、或兩段長短差太多者,維持上下排列 ── */
let pairOn = store.get('fi-pair', '1') !== '0';
document.body.classList.toggle('nopair', !pairOn);
function markPairs(body) {
  let n = 0;
  body.querySelectorAll('.kwblock.kwc').forEach(c => {
    const j = c.nextElementSibling;
    if (!j || !j.classList.contains('kwblock') || !j.classList.contains('kwj')) return;
    c.classList.add('pL'); j.classList.add('pR'); c.parentElement.classList.add('pairs'); n++;
    alignPair(c, j);
    if (wantStack(c, j)) [c, j].forEach(e => {
      e.classList.remove('pL', 'pR', 'al'); e.classList.add('stk'); e.style.removeProperty('--rs');
      e.querySelectorAll(':scope>.lvl>.pt').forEach(p => p.replaceWith(...p.childNodes));
    });
  });
}
/* 並排會讓半邊整片空白、或把寬表格壓扁時,改成上下排、用滿整個寬度 */
function estRows(els, w) {                 // 估計佔幾行(w = 一行約幾個字)
  let h = 0;
  els.forEach(el => [el, ...el.querySelectorAll('.n,.para,.cap,.rtaddon,.kwline>.tx,tr')].forEach(e => {
    if (e.tagName === 'TR') { const c = [...e.cells], per = Math.max(3, w * 1.1 / c.length); if (c.length) h += .4 + Math.max(...c.map(x => Math.ceil(x.textContent.trim().length / (per * (x.colSpan || 1))))); }
    else if (e.matches('.n,.para,.cap,.rtaddon,.kwline>.tx')) h += .35 + e.querySelectorAll('.shd').length * 1.6 + Math.max(1, Math.ceil(e.textContent.trim().length / w));
  }));
  return h;
}
function wantStack(c, j) {
  if ([c, j].some(e => [...e.querySelectorAll('table')].some(t => t.rows.length && Math.max(...[...t.rows].map(r => r.cells.length)) > 2))) return true;
  const both = estRows([c, j], 46) + 2;
  if (c.classList.contains('al')) {      // 逐項對齊的,空白超過四成、上下排又比較短才改
    const g = {}; [c, j].forEach((e, i) => e.querySelectorAll(':scope>.lvl>.pt').forEach(p => { const k = parseInt(p.style.gridRow, 10); (g[k] = g[k] || [0, 0])[i] = estRows([p], 22); }));
    const v = Object.values(g), s = v.reduce((t, x) => t + Math.max(x[0], x[1]), 0), a = v.reduce((t, x) => t + x[0] + x[1], 0);
    return s > 12 && 1 - a / (2 * s) > .3 && both < s * .95;
  }
  const a = estRows([c], 22), b = estRows([j], 22);
  return Math.max(a, b) >= 9 && Math.min(a, b) < Math.max(a, b) * .5 && both < Math.max(a, b) * 1.3;
}
/* 逐項對齊:兩邊同名的部位(水量…/水量…)排在同一列。只把每一條包進 .pt 外框以便定位,文字、編號與先後順序都不變 */
const PT_NO = /^[應以確有無如將用依於不當其在由]/;      // 這些字開頭的是敘述,不是部位名稱
function partSim(a, b) {
  if (PT_NO.test(a) || PT_NO.test(b)) return 0;
  let n = 0; while (n < a.length && n < b.length && a[n] === b[n]) n++;
  if (n === 2 && /^(加壓|固定|下降|懸吊|動作)/.test(a)) return 0;      // 「加壓式者」和「加壓用…容器」、「固定收藏型」和「固定架」不是同一部位
  return n > 1 ? 10 + Math.min(n, 8) : 0;
}
function partsOf(lv) {                    // 一條 = 有編號的條文 + 它的細項、圖題、表格與接續文字
  const out = [];
  for (const e of lv.children) {
    const nw = e.classList.contains('n') && (e.querySelector(':scope > .lab') || e.classList.contains('uhead'));
    if (nw || !out.length) out.push({ t: nw ? (e.querySelector(':scope > .tx') || e).textContent.trim() : '', els: [e] }); else out[out.length - 1].els.push(e);
  }
  return out;
}
/* 沒有同名、只能照編號並排時,先看是不是兩種不同的分法:右邊是「…方式」「…水箱」這類標題,或左邊的名稱其實寫在右邊別的編號 */
function numClash(a, b) {
  const kind = t => t.length < 15 && /(方式|水箱)$/.test(t);
  if (b.some((p, i) => kind(p.t) && !kind(a[i].t))) return true;
  return a.some((p, i) => !PT_NO.test(p.t) && b.some((r, k) => k !== i && r.t.slice(0, 14).includes(p.t.slice(0, 3)) && !b[i].t.slice(0, 14).includes(p.t.slice(0, 3))));
}
function alignPair(c, j) {

  const lc = c.querySelector(':scope > .lvl'), lj = j.querySelector(':scope > .lvl');
  if (!lc || !lj) return;
  const A = partsOf(lc), B = partsOf(lj), m = A.length, k = B.length;
  if (m < 2 && k < 2) return;
  /* 依原文順序配對(前後不交叉),同名字數多者優先 */
  const D = Array.from({ length: m + 1 }, () => Array(k + 1).fill(0));
  for (let x = m - 1; x >= 0; x--) for (let y = k - 1; y >= 0; y--) {
    const s = partSim(A[x].t, B[y].t);
    D[x][y] = Math.max(D[x + 1][y], D[x][y + 1], s ? D[x + 1][y + 1] + s : 0);
  }
  const rows = [];                        // [左邊各條, 右邊各條, 是否同名]
  let x = 0, y = 0, x0 = 0, y0 = 0;
  const gap = () => {                     // 對不上的:條數相同就照編號並排,不同就各自往下排
    const a = A.slice(x0, x), b = B.slice(y0, y);
    if (a.length && a.length === b.length && !numClash(a, b)) a.forEach((p, i) => rows.push([[p], [b[i]], false]));
    else if (a.length || b.length) rows.push([a, b, false]);
  };
  while (x < m && y < k) {
    const s = partSim(A[x].t, B[y].t);
    if (s && D[x][y] === D[x + 1][y + 1] + s) { gap(); rows.push([[A[x++]], [B[y++]], true]); x0 = x; y0 = y; }
    else if (D[x][y] === D[x + 1][y]) x++; else y++;
  }
  x = m; y = k; gap();
  if (rows.length < 2 || (rows.filter(r => r[0].length && r[1].length).length < 2 && rows.some(r => !r[0].length || !r[1].length))) return;      // 只對得上一條、其餘落單:各自往下排
  rows.forEach((r, i) => [lc, lj].forEach((lv, side) => {
    if (!r[side].length) return;
    const w = document.createElement('div');
    w.className = 'pt' + (i && (r[2] || rows[i - 1][2]) ? ' mt' : '');
    w.style.gridRow = String(i + 1);
    lv.insertBefore(w, r[side][0].els[0]);
    r[side].forEach(p => w.append(...p.els));
  }));
  [c, j].forEach(e => { e.classList.add('al'); e.style.setProperty('--rs', rows.length); });
}
function paintPair() {
  document.querySelectorAll('.pairBtn').forEach(b => {
    b.setAttribute('aria-pressed', pairOn ? 'true' : 'false');
  });
}
document.getElementById('pairBtn').onclick = () => setPair(!pairOn);
const figSw = document.getElementById('figBtn');
function setFig(on) { figOn = on; store.set('fi-fig', on ? '1' : ''); figSw.setAttribute('aria-pressed', on ? 'true' : 'false'); figAll(document.getElementById('chapters'), on); }
figSw.setAttribute('aria-pressed', figOn ? 'true' : 'false');
figSw.onclick = () => { setFig(!figOn); toast(figOn ? '圖都展開了;再按一次全部收起' : '圖都收起了,按「看圖」才會出現', [], 3000); };
paintPair();
function setPair(on) {
  pairOn = on; store.set('fi-pair', on ? '1' : '0');
  document.body.classList.toggle('nopair', !on);
  paintPair();
}

/* ✓✗ 與複製鈕的點擊(事件委派) */
document.getElementById('chapters').addEventListener('click', e => {
  const b = e.target.closest ? e.target.closest('.ck > button, .kwblock > .cp, .kwblock > .fv') : null;
  if (!b) return;
  e.preventDefault(); e.stopPropagation();
  const sec = b.closest('section.chap');
  const ch = chapters.find(c => 'ch' + c.id === sec.id);
  if (b.classList.contains('fv')) { toggleFav(b.parentElement); return; }
  if (b.parentElement.classList.contains('ck')) {
    const t = b.parentElement.parentElement;
    let s = +b.dataset.s;
    if (ck[t.id] === s) s = 0;               // 再按同一顆 = 取消
    if (s) ck[t.id] = s; else delete ck[t.id];
    if (s !== 2) delete ckNotes[t.id];      // 不再是不合格時,備註一併清除
    saveCk(); paintCk(t); renderCkBar(ch); updateOvCk();
    if (s === 2) { const nb = t.querySelector(':scope > .ngNote'); if (nb && !(nb.querySelector('.nq') && matchMedia('(hover:none)').matches)) nb.querySelector('input').focus({ preventScroll: true }); }
  } else {
    const kb = b.parentElement;
    const path = pathOf(kb);
    const txt = kb.innerText.replace(/\n{2,}/g, '\n').trim();
    copyText('第' + ch.zh + '章 ' + ch.title + (path ? ' › ' + path : '') + '\n' + txt +
      '\n(出處:消防安全設備及必要檢修項目檢修基準 第' + ch.zh + '章)', '已複製本段(含章節路徑)');
  }
});

/* ── ☆ 收藏:把常用的「檢查方法/判定方法/注意事項」卡片收起來,下次直接打開(只存本機 fi-fav,以卡片首行節點 id 為鍵) ── */
let fav = (() => { try { const v = JSON.parse(store.get('fi-fav', '[]')); return Array.isArray(v) ? v.filter(x => typeof x === 'string') : []; } catch (_) { return []; } })();
const saveFav = () => store.set('fi-fav', JSON.stringify(fav));
const favBtn = document.getElementById('favBtn'), favEl = document.getElementById('fav');
const favKey = kb => { const kl = kb.querySelector(':scope > .kwline'); return kl ? kl.id : ''; };
function paintFav(kb) {
  const b = kb.querySelector(':scope > .fv');
  if (!b) return;
  const on = fav.indexOf(favKey(kb)) >= 0;
  b.classList.toggle('on', on);
  b.title = on ? '已收藏(點一下取消)' : '加入收藏(工作列「收藏」可查看)';
  b.setAttribute('aria-pressed', on ? 'true' : 'false');
}
function updateFavCount() { favBtn.querySelector('.cnt').textContent = fav.length ? String(fav.length) : ''; }
function toggleFav(kb) {
  const k = favKey(kb);
  if (!k) return;
  const i = fav.indexOf(k);
  if (i >= 0) fav.splice(i, 1); else fav.push(k);
  saveFav(); paintFav(kb); updateFavCount();
  toast(i >= 0 ? '已取消收藏' : '已加入收藏,可從上方「收藏」直接打開', i >= 0 ? [] : [{ t: '查看收藏', fn: openFav }], 3000);
}
function favPreview(kb) {
  const leaf = kb.querySelector('.lvl .n .tx');
  const s = (leaf ? leaf.textContent : '').replace(/\s+/g, ' ').trim();
  return s.length > 46 ? s.slice(0, 46) + '…' : s;
}
function openFav() {
  ensureAllParsed();                         // 收藏可能在尚未開啟過的章節
  fav = fav.filter(k => document.getElementById(k));
  saveFav(); updateFavCount();
  const body = favEl.querySelector('.fvBody');
  if (!fav.length) {
    body.innerHTML = '<p class="fvEmpty">還沒有收藏。<br>在任何一張「檢查方法/判定方法/注意事項」卡片右上角按 <b>☆</b>,就會收進這裡,下次一點就到。</p>';
  } else {
    const els = fav.map(k => document.getElementById(k))
      .sort((a, b) => a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1);
    let h = '', cur = null;
    for (const el of els) {
      const sec = el.closest('section.chap');
      if (sec !== cur) {
        if (cur) h += '</ol></div>';
        const ch = chapters.find(c => 'ch' + c.id === sec.id);
        h += '<div class="rpCh"><h4>第' + esc(ch.zh) + '章 ' + esc(ch.title) + '</h4><ol>';
        cur = sec;
      }
      const kb = el.parentElement, kind = el.classList.contains('kwj') ? 'kwj' : el.classList.contains('kwn') ? 'kwn' : 'kwc';
      const p = pathOf(el);
      h += '<li data-id="' + esc(el.id) + '"><span class="fvK ' + kind + '">' + esc((el.querySelector('.kwchip') || el).textContent.trim()) + '</span>' +
        '<span class="fvT"><b>' + esc(p || itemText(el)) + '</b><small>' + esc(favPreview(kb)) + '</small></span>' +
        '<button type="button" class="fvDel" title="取消收藏" aria-label="取消收藏">✕</button></li>';
    }
    h += '</ol></div>';
    body.innerHTML = '<p class="fvTip">共 ' + els.length + ' 段 · 點一下直接打開該段</p>' + h;
  }
  dlgShow(favEl, true);
}
favBtn.onclick = openFav;
favEl.querySelector('[data-a="close"]').onclick = () => dlgShow(favEl, false);
favEl.querySelector('.fvBody').addEventListener('click', e => {
  const li = e.target.closest('li[data-id]');
  if (!li) return;
  const el = document.getElementById(li.dataset.id);
  if (e.target.closest('.fvDel')) {
    fav = fav.filter(k => k !== li.dataset.id); saveFav(); updateFavCount();
    if (el) paintFav(el.parentElement);
    openFav();
    return;
  }
  if (!el) return;
  dlgShow(favEl, false);
  remember();
  const ch = chapters.find(c => 'ch' + c.id === el.closest('section.chap').id);
  focusChapter(ch, { scroll: false });
  reveal(el); el.scrollIntoView({ block: 'center' }); flash(el.parentElement);
});

/* ── 章首流程條:一、外觀檢查 → 二、性能檢查 → 三、綜合檢查;查核模式下顯示各步驟進度 ── */
function updateFlow(ch) {
  const nav = document.querySelector('#ch' + CSS.escape(ch.id) + ' .chapNav.flow');
  if (!nav) return;
  nav.querySelectorAll('a').forEach(a => {
    const ts = [...a._d.querySelectorAll('.ckt')];
    const done = ts.filter(t => ck[t.id]).length, ng = ts.filter(t => ck[t.id] === 2).length;
    const pg = a.querySelector('.pg');
    pg.textContent = ts.length ? done + '/' + ts.length : '';
    a.classList.toggle('done', !!ts.length && done === ts.length);
    a.classList.toggle('hasng', ng > 0);
    a.title = ts.length ? a._d.querySelector('summary').textContent.trim() + ':判定 ' + ts.length + ' 條,已查 ' + done + (ng ? ',不合格 ' + ng : '') : '';
  });
}

/* ── 逐頁查核:同一大項的小段併成一頁,左「檢查方法」右「判定基準」;沒問題的一次記為合格,有問題的標 ✗,現場沒有的構造標「無此項」 ── */
const gEl = document.getElementById('guide');
let gCh = null, gList = [], gSecs = [], gPages = [], gI = 0, gCur = 0, gEnd = false, gUndo = null, gAdvT = null;
const gItems = () => gPages[gI].ts;
const gLeft = p => p.ts.filter(t => !ck[t.id]).length;
function cleanClone(el) {
  const c = el.cloneNode(true);
  c.querySelectorAll('mark.hit').forEach(m => m.replaceWith(...m.childNodes));      // 搜尋標示只拿掉底色,文字保留
  c.querySelectorAll('.ck,.cp,.fv,.ngNote,.x2w,.smT,.smD').forEach(e => e.remove());
  c.querySelectorAll('.ks,.ex').forEach(e => e.replaceWith(...e.childNodes)); c.normalize();      // 背誦題不帶重點顏色,免得洩題
  c.querySelectorAll('.pt').forEach(e => e.replaceWith(...e.childNodes));                 // 左右對齊用的外框,離開條文頁就不需要
  c.classList.remove('al', 'pL', 'pR', 'stk', 'sm0', 'sm2', 'smOpen'); c.style.removeProperty('--rs');
  c.removeAttribute('id'); c.querySelectorAll('.fgB').forEach(b => figTog(b, false));
  c.querySelectorAll('[id]').forEach(e => e.removeAttribute('id'));
  [c, ...c.querySelectorAll('.ckt')].forEach(e => e.classList.remove('ckt', 'ck-ok', 'ck-ng', 'ck-na', 'flash'));
  return c;
}
function siblingCard(kb, cls) {      // 與判定方法卡同一段落內的「檢查方法」或「注意事項」卡;同段有多張時取前面最近的一張
  if (!kb || !kb.parentElement) return null;
  const is = e => e.classList.contains('kwblock') && e.classList.contains(cls);
  for (let p = kb.previousElementSibling; p; p = p.previousElementSibling) if (is(p)) return p;
  return [...kb.parentElement.children].find(e => e !== kb && is(e)) || null;
}
function stepOf(t) { const d = t.closest('details.l1'); return d ? d.querySelector('summary').textContent.trim() : ''; }

/* 本次要查的設備(選用):決定「查完一種接哪一種」;沒有選就依章次往下 */
let picks = (() => { try { const v = JSON.parse(store.get('fi-pick', '[]')); return Array.isArray(v) ? v.filter(id => chapters.some(c => c.id === id)) : []; } catch (_) { return []; } })();
const savePicks = () => store.set('fi-pick', JSON.stringify(picks));
const pickedChs = () => chapters.filter(c => picks.indexOf(c.id) >= 0);
function chDone(ch) { if (!ch.rendered) renderChapter(ch); return !!ch.ckTotal && ckStat(ch).n >= ch.ckTotal; }
function nextCh(ch) {          // 只接「本次」的設備(選定的,或已經開始查的);都查完就沒有下一種
  const k = chapters.indexOf(ch), rows = checkRows();
  return chapters.slice(k + 1).concat(chapters.slice(0, k)).find(c => rows.indexOf(c) >= 0 && !chDone(c)) || null;
}

/* 分段:每張「判定方法」卡一段;分頁:同一大項內相鄰的小段併成一頁,以大約一個畫面的份量為限,附表格的段落自成一頁 */
function gLines(e) { return e ? [...e.querySelectorAll('.n,.kwline')].reduce((a, x) => a + Math.ceil(x.textContent.length / 22), 0) : 0; }
function gBuild(ch) {
  gList = ckTargetsOf(ch); gSecs = []; gPages = [];
  for (const t of gList) {
    const kb = t.closest('.kwblock.kwj'), last = gSecs[gSecs.length - 1];
    if (last && last.kb === kb) last.ts.push(t); else gSecs.push({ kb, ts: [t], step: stepOf(t) });
  }
  let h = 0;
  gSecs.forEach((s, i) => {
    s.i = i; s.anc = [];
    for (let e = s.kb.parentElement; e && !e.classList.contains('chapBody'); e = e.parentElement)
      if (e.classList.contains('lvl') && e.previousElementSibling) s.anc.unshift({ el: e, name: headLabel(e.previousElementSibling) });
    s.name = s.anc.length ? s.anc[s.anc.length - 1].name : s.step;
    s.kc = siblingCard(s.kb, 'kwc'); s.kn = siblingCard(s.kb, 'kwn');
    s.keys = tableKeys(s.ts, s.kb, s.kc, s.kn);
    const big = s.keys.length > 0, need = 60 + 30 * Math.max(gLines(s.kc), gLines(s.kb));
    const key = s.anc.length > 1 ? s.anc[0].el : s.step, p = gPages[gPages.length - 1];
    if (p && !big && !p.big && p.step === s.step && p.key === key && h + need <= 480) { p.secs.push(s); p.ts.push(...s.ts); h += need; }
    else { gPages.push({ secs: [s], ts: s.ts.slice(), step: s.step, key, big }); h = need; }
    s.pg = gPages.length - 1;
  });
}
let gBack = null;                                 // 從報告/複查清單進來的,離開時回到那裡
function startGuide(ch, opt) {
  if (!ch) return;
  gBack = opt && opt.back || null;
  if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
  if (gBack || PG !== 'ch') renderChapter(ch); else { remember(); focusChapter(ch, { scroll: false }); }      // 從總覽開始查,離開就回總覽
  if (!ckOn) setCk(true, true);
  gBuild(ch);
  if (!gList.length) { toast('本章沒有可查核的判定基準', [], 3000); return; }
  gCh = ch; gUndo = null;
  store.set('fi-gch', ch.id);
  const i = gPages.findIndex(gLeft);
  gI = Math.max(0, i);
  gEnd = i < 0;                                  // 整章都查過了 → 直接顯示本章結果
  gRail(false);
  gEl.querySelector('[data-a="close"]').textContent = gBack ? '← 改好了,回清單' : '✕ 離開';
  dlgShow(gEl, true);
  const at = opt && opt.at, sec = at && gSecs.find(s => s.ts.indexOf(at) >= 0);
  if (!sec) { renderGuide(); return; }
  gGoSec(sec);
  gCur = gItems().indexOf(at);
  const e = gEl.querySelector('.gJud .ckt[data-gi="' + gCur + '"]');
  e.scrollIntoView({ block: 'nearest', behavior: 'instant' }); flash(e);
}
function gState(ts) {                              // 一組條文的狀態:ng 有不合格/ok 查完/na 全部無此項/part 查了一部分
  const v = ts.map(t => ck[t.id] || 0);
  return v.indexOf(2) >= 0 ? 'ng' : v.indexOf(0) < 0 ? (v.every(x => x === 3) ? 'na' : 'ok') : v.some(x => x) ? 'part' : '';
}
function gHeadPaint() {
  const tot = gList.length, done = gList.filter(t => ck[t.id]).length;
  const pc = checkRows(), pi = pc.indexOf(gCh);
  gEl.querySelector('.gTitle').innerHTML = '第' + esc(gCh.zh) + '章 ' + esc(gCh.title) + (pi >= 0 && pc.length > 1 ? '<small>本次第 ' + (pi + 1) + ' / ' + pc.length + ' 種設備</small>' : '');
  gEl.querySelector('.gCount').innerHTML = '<i>已查 </i>' + done + ' / ' + tot + '<i> 條</i>';
  gEl.querySelector('.gBar i').style.width = (tot ? done / tot * 100 : 0).toFixed(1) + '%';
  const steps = [];
  gPages.forEach((p, i) => { let s = steps[steps.length - 1]; if (!s || s.s !== p.step) steps.push(s = { s: p.step, i, ts: [], secs: [] }); s.ts.push(...p.ts); s.secs.push(...p.secs); });
  const cur = gEnd ? null : gPages[gI].step;
  const cnt = o => o.ts.filter(t => ck[t.id]).length + '/' + o.ts.length;
  gEl.querySelector('.gSteps').innerHTML = steps.map(o =>
    '<button type="button" data-step="' + o.i + '" class="' + (o.s === cur ? 'cur ' : '') + gState(o.ts) + '">' + esc(o.s.slice(0, 10) || '本章') + '<small>' + cnt(o) + '</small></button>').join('<i>›</i>');
  // 本章目錄:大項 › 各段名稱與狀態
  let h = '';
  for (const o of steps) {
    h += '<button type="button" class="rSt" data-step="' + o.i + '">' + esc(o.s || '本章') + '<small>' + cnt(o) + '</small></button>';
    let g = [];
    for (const s of o.secs) {
      const up = s.anc.slice(0, -1), pad = k => ' style="padding-left:' + (8 + 12 * Math.min(k, 3)) + 'px"';
      up.forEach((a, k) => { if (g[k] !== a.el) { h += '<div class="rG"' + pad(k) + '>' + esc(a.name) + '</div>'; g = g.slice(0, k); g[k] = a.el; } });
      g = up.map(a => a.el);
      h += '<button type="button" class="rS ' + (!gEnd && s.pg === gI ? 'cur ' : '') + gState(s.ts) + '" data-sec="' + s.i + '" title="' + esc(s.name) + '"' + pad(up.length) + '><span>' + esc(s.name) + '</span></button>';
    }
  }
  gEl.querySelector('.gRail').innerHTML = h;
}
function gRail(on) { gEl.classList.toggle('rail', on); gEl.querySelector('[data-a="rail"]').setAttribute('aria-expanded', on ? 'true' : 'false'); if (on) gRailSeek(); }
function gRailSeek() {
  const r = gEl.querySelector('.gRail'), c = r.querySelector('.rS.cur');
  if (!c) return;
  const y = c.offsetTop - r.offsetTop;
  if (y < r.scrollTop + 40 || y > r.scrollTop + r.clientHeight - 90) r.scrollTop = y - r.clientHeight / 3;
}
/* 段落標題用完整文字(目錄才縮短) */
function secTitle(s) {
  for (let e = s.kb.parentElement; e && !e.classList.contains('chapBody'); e = e.parentElement) {
    if (e.classList.contains('lvl') && e.previousElementSibling) {
      const h = e.previousElementSibling, l = h.querySelector(':scope > .lab'), c = h.querySelector(':scope > .kwchip'), x = h.querySelector(':scope > .tx');
      return ((l ? l.textContent : '') + (c ? c.textContent + ' ' : '') + (x ? x.textContent : l ? '' : h.textContent)).replace(/\s+/g, ' ').trim();
    }
  }
  return s.step;
}
/* 切到某一頁:重畫整頁 */
/* 「怎麼查」可收起(記住選擇),熟悉檢查方法的人直接看判定;該段用得到的器材列在標題旁 */
let gNoHow = store.get('fi-ghow', '') === '0';
function paintHow() {
  gEl.classList.toggle('nohow', gNoHow);
  const b = gEl.querySelector('.gHowT');
  if (b) { b.innerHTML = '怎麼查 <small>' + (gNoHow ? '▸ 展開' : '▾ 收起') + '</small>'; b.setAttribute('aria-expanded', String(!gNoHow)); }
}
function gKit(s) {
  const ks = [...new Set([...s.kc.querySelectorAll('.tx')].flatMap(x => kitIn(nodeText(x.parentElement))))];
  return ks.length ? '<div class="gKit">要帶 ' + ks.map(k => '<span>' + esc(k) + '</span>').join('') + '</div>' : '';
}
function renderGuide(toSec) {
  const box = gEl.querySelector('.gBody');
  gHeadPaint(); gRailSeek();
  gEl.querySelector('.gAct').hidden = gEnd;
  if (!gBack) store.set('fi-gopen', gEnd ? '' : JSON.stringify({ ch: gCh.id, s: gPages[gI].secs[0].i }));
  if (gEnd) { renderGuideEnd(box); paintUndo(); return; }
  const p = gPages[gI], s0 = p.secs[0];
  box.innerHTML = '<div class="gPath"><span>' + esc(p.step + (s0.anc.length > 1 ? ' › ' + s0.anc[0].name : '')) + '</span><small>第 ' + (gI + 1) + ' / ' + gPages.length + ' 頁</small></div>' +
    (Object.keys(ck).length < 20 ? '<div class="gTip"><b class="n">✗</b> 有問題 <b>無</b> 現場沒有這一項,沒標的最後按下方大按鈕一次記為合格</div>' : '');      // 上手後就不再佔位置
  let gi = 0, how = false;
  for (const s of p.secs) {
    const el = document.createElement('section'), mid = s.anc.slice(1, -1).map(a => a.name).join(' › ');
    el.className = 'gS'; el.dataset.s = s.i;
    el.innerHTML = '<div class="gSh"><h3 class="gSec">' + (mid ? '<small>' + esc(mid) + '</small>' : '') + esc(clip(secTitle(s), 60)) + '</h3><button type="button" class="gNa" data-a="na"></button></div>' +
      '<div class="gCols' + (s.kc ? '' : ' one') + '">' + (s.kc ? '<div class="gHow">' + (how ? '' : '<button type="button" class="gHowT" data-a="how"></button>') + gKit(s) + '</div>' : '') + '<div class="gJud"><div class="gLab">怎樣算合格</div></div></div><div class="gMore"></div>';
    if (s.kc) { how = true; el.querySelector('.gHow').appendChild(cleanClone(s.kc)); }
    // 判定方法整卡複製過來,保留上層標題;✓✗ 對應回正文同一條
    const j = s.kb.cloneNode(true);
    j.querySelectorAll('.pt').forEach(e => e.replaceWith(...e.childNodes));
    j.querySelectorAll('mark.hit').forEach(m => m.replaceWith(...m.childNodes));
    j.querySelectorAll('.cp,.fv,.ngNote,.x2w').forEach(e => e.remove());
    j.querySelectorAll('.ckt').forEach(e => { e.dataset.gi = gi++; });
    j.querySelectorAll('[id]').forEach(e => e.removeAttribute('id'));
    j.querySelectorAll('.flash').forEach(e => e.classList.remove('flash'));
    el.querySelector('.gJud').appendChild(j);
    const more = el.querySelector('.gMore');
    more.appendChild(guideTables(s.keys));
    if (s.kn) {
      const d = document.createElement('details');
      d.className = 'gRef gNote'; d.innerHTML = '<summary>注意事項</summary><div class="gRefB"></div>';
      d.lastChild.appendChild(cleanClone(s.kn)); more.appendChild(d);
    }
    box.appendChild(el);
  }
  paintHow();
  gCur = Math.max(0, p.ts.findIndex(t => !ck[t.id]));
  box.scrollTop = 0;
  if (toSec) {
    const el = box.querySelector('.gS[data-s="' + toSec.i + '"]');
    if (el && toSec !== s0) { box.scrollTop = el.offsetTop - box.offsetTop - 8; flash(el); }
    gCur = Math.max(0, p.ts.indexOf(toSec.ts.find(t => !ck[t.id]) || toSec.ts[0]));
  }
  paintGuide();
  paintPass();                                      // 「復原」列顯示後高度會變,再確認一次
}
/* 只更新狀態(不重畫,游標與捲動位置不變) */
function paintGuide() {
  const ts = gItems(), left = gLeft(gPages[gI]);
  gEl.querySelectorAll('.gJud .ckt').forEach(e => {
    const i = +e.dataset.gi, t = ts[i], s = ck[t.id] || 0;
    e.classList.toggle('ck-ok', s === 1); e.classList.toggle('ck-ng', s === 2); e.classList.toggle('ck-na', s === 3);
    e.classList.toggle('gcur', i === gCur && left > 0);
    e.querySelectorAll(':scope > .ck > button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.s === s ? 'true' : 'false'));
    let mv = e.querySelector(':scope > .mv');
    if (!mv && isMeas(t)) {
      mv = document.createElement('label'); mv.className = 'mv';
      mv.innerHTML = '<span>實測值</span><input type="text" maxlength="60" placeholder="可留白">';
      mv.lastChild.value = ckVals[t.id] || '';
      e.appendChild(mv);
    }
    if (mv) mv.hidden = s === 3;
    const nb = e.querySelector(':scope > .ngNote');
    if (s === 2 && !nb) e.appendChild(noteBox(t, '哪裡不合格?(位置、狀況,可留白)'));
    else if (s !== 2 && nb) nb.remove();
  });
  gEl.querySelectorAll('.gS').forEach(el => {
    const na = gState(gSecs[+el.dataset.s].ts) === 'na';
    el.classList.toggle('isna', na);
    el.querySelector('.gNa').textContent = na ? '取消無此項' : '現場無此項';
  });
  gHeadPaint();
  paintPass();
  gEl.querySelector('[data-a="prev"]').disabled = gI === 0;
  gEl.querySelector('[data-a="skip"]').style.visibility = left ? '' : 'hidden';
  paintUndo();
}
function paintPass() {
  if (gEnd) return;
  const left = gLeft(gPages[gI]), n = gItems().length, pass = gEl.querySelector('[data-a="pass"]'), low = gBelow();
  pass.classList.toggle('low', !!low);
  pass.innerHTML = low ? '↓ 往下看其餘條文' : !left ? (gBack ? '← 改好了,回清單' : '下一頁 →') : left === n ? (n > 1 ? '✓ 這頁 ' + n + ' 條都合格,下一頁' : '✓ 合格,下一頁') : '✓ 其餘 ' + left + ' 條合格,下一頁';
}
gEl.querySelector('.gBody').addEventListener('scroll', paintPass, { passive: true });
window.addEventListener('resize', () => { if (gEl.classList.contains('show')) paintPass(); });
function paintUndo() {
  const u = gEl.querySelector('.gUndo');
  u.hidden = !gUndo;
  if (gUndo) u.querySelector('span').textContent = gUndo.msg;
}
function renderGuideEnd(box) {
  const { ok, ng, na } = ckStat(gCh), left = gList.filter(t => !ck[t.id]).length, nx = nextCh(gCh);
  const fails = gList.filter(t => ck[t.id] === 2), pc = checkRows(), allDone = !left && !nx;
  const allNg = pc.reduce((a, c) => a + ckStat(c).ng, 0);
  box.innerHTML = '<div class="gDone"><div class="gBig">' + (left ? '本章還有 ' + left + ' 條沒查' : allDone && pc.length > 1 ? '✓ 本次 ' + pc.length + ' 種設備都查完了' : '✓ 本章查核完成') + '</div>' +
    '<div class="gSum"><span class="o">✓ 合格 <b>' + ok + '</b></span><span class="n">✗ 不合格 <b>' + ng + '</b></span>' + (na ? '<span>無此項 <b>' + na + '</b></span>' : '') + '<span>未查 <b>' + left + '</b></span></div>' +
    '<div class="gNext">' +
    (left ? '<button type="button" class="pri" data-a="resume">回到沒查的地方</button>' : '') +
    (nx ? '<button type="button" class="' + (left ? '' : 'pri') + '" data-a="nextch">接著查:第' + esc(nx.zh) + '章 ' + esc(nx.title) + '</button>' : '') +
    '<button type="button" class="' + (!left && !nx ? 'pri' : '') + '" data-a="rep">看查核報告</button>' +
    (allDone && allNg ? '<button type="button" data-a="re">複查不合格(' + allNg + ' 條)</button>' : '') +
    (allDone ? '<button type="button" data-a="pick">＋ 再查其他設備</button>' : '') +
    (jIds(gCh).length ? '<button type="button" data-a="jzch">背判定(' + jIds(gCh).length + ' 段)</button>' : '') +
    (qzIds(gCh).length ? '<button type="button" data-a="qzch">背數值(' + qzIds(gCh).length + ' 題)</button>' : '') +
    '<button type="button" data-a="home">回設備總覽</button></div>' +
    (left ? '<div class="gFails"><h4>還沒查的段落(點一下前往;現場沒有的,進去按「現場無此項」)</h4>' + gSecs.filter(s => s.ts.some(t => !ck[t.id])).map(s =>
      '<button type="button" data-sec="' + s.i + '"><small>' + esc([s.step].concat(s.anc.slice(0, -1).map(a => a.name)).join(' › ')) + '</small>' + esc(clip(secTitle(s), 60)) + '</button>').join('') + '</div>' : '') +
    (fails.length ? '<div class="gFails"><h4>本章不合格 ' + fails.length + ' 條(點一下可修改)</h4>' + fails.map(t =>
      '<button type="button" data-fail="' + esc(t.id) + '"><small>' + esc(pathOf(t)) + '</small>' + esc(itemText(t)) + (ckNotes[t.id] ? '<em>備註:' + esc(ckNotes[t.id]) + '</em>' : '') + '</button>').join('') + '</div>' : '') + '</div>';
  box.scrollTop = 0;
}
function gSaved(ts) { saveCk(); ts.forEach(paintCk); renderCkBar(gCh); updateOvCk(); }
/* 一次記錄多條,並留下可復原的原狀 */
function gSet(ts, v, msg) {
  gUndo = { pg: gI, msg, prev: ts.map(t => [t, ck[t.id] || 0, ckNotes[t.id]]) };
  ts.forEach(t => { if (v) ck[t.id] = v; else delete ck[t.id]; if (v !== 2) delete ckNotes[t.id]; });
  gSaved(ts);
}
function gAdvance() { clearTimeout(gAdvT); gAdvT = setTimeout(() => gNextOpen(), 350); }
function gMark(i, s) {
  if (gEnd) return;
  const ts = gItems(), t = ts[i], before = gLeft(gPages[gI]);
  if (!t) return;
  clearTimeout(gAdvT);
  if (ck[t.id] === s) s = 0;                        // 再按一次同一顆 = 取消
  if (s) ck[t.id] = s; else delete ck[t.id];
  if (s !== 2) delete ckNotes[t.id];
  gUndo = null; gCur = i;
  const ce = gEl.querySelector('.gJud .ckt[data-gi="' + i + '"]'); if (ce && s) gReveal(ce);     // 遮答案時,標了就顯示這一條
  if (s === 1 || s === 3) gNextItem();
  gSaved([t]); paintGuide();
  if (s === 2) {
    const nb = gEl.querySelector('.gJud .ckt[data-gi="' + i + '"] .ngNote');
    if (nb && !(nb.querySelector('.nq') && matchMedia('(hover:none)').matches)) nb.querySelector('input').focus({ preventScroll: true });   // 手機有現成用語可點時,不先跳出鍵盤
    if (nb) nb.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  } else if (s && before > 0 && !gLeft(gPages[gI])) gAdvance();   // 這頁最後一條也標好 → 自動下一頁
}
function gNextItem() {
  const ts = gItems(), n = ts.length;
  for (let k = 1; k <= n; k++) { const j = (gCur + k) % n; if (!ck[ts[j].id]) { gCur = j; return; } }
}
/* 「現場無此項」:只有本段時直接記;本段屬於更大的項目時,讓使用者選範圍 */
function naScopes(s) {
  const out = [{ name: '只有這一段', secs: [s] }];
  for (let k = s.anc.length - 1; k >= 0; k--) {
    const el = s.anc[k].el, secs = gSecs.filter(x => el.contains(x.kb));
    if (secs.length > out[out.length - 1].secs.length) out.push({ name: '整個「' + s.anc[k].name + '」', secs });
  }
  return out;
}
function naClick(el) {
  const s = gSecs[+el.dataset.s], old = el.querySelector('.gNaM');
  if (old) { old.remove(); return; }
  gEl.querySelectorAll('.gNaM').forEach(x => x.remove());
  if (gState(s.ts) === 'na') { gSet(s.ts, 0, '已取消「' + clip(s.name, 18) + '」的無此項'); gCur = gItems().indexOf(s.ts[0]); paintGuide(); return; }
  const sc = naScopes(s);
  if (sc.length === 1) { naApply(sc[0].secs, s.name); return; }
  const m = document.createElement('div');
  m.className = 'gNaM';
  m.innerHTML = '<b>現場沒有的是:</b>' + sc.map((o, i) => '<button type="button" data-scope="' + i + '">' + esc(o.name) + '<small>' +
    (i ? o.secs.length + ' 段:' + esc(clip(o.secs.map(x => x.name).join('、'), 70)) : esc(s.name)) + '</small></button>').join('');
  el.querySelector('.gSh').after(m);
  m.scrollIntoView({ block: 'nearest', behavior: 'instant' });
}
function naApply(secs, name) {
  const all = [].concat(...secs.map(s => s.ts)), ts = all.filter(t => ck[t.id] !== 2), kept = all.length - ts.length;      // 已標 ✗ 的不動
  gEl.querySelectorAll('.gNaM').forEach(x => x.remove());
  if (!ts.length) { toast('這段都已標為不合格,未更動', [], 3000); return; }
  gSet(ts, 3, '已將「' + clip(name, 18) + '」' + ts.length + ' 條記為無此項' + (kept ? '(已標 ✗ 的 ' + kept + ' 條不動)' : ''));
  gNextItem(); paintGuide();
  if (!gLeft(gPages[gI])) gAdvance();
}
/* 還沒標記、而且還在畫面下方沒看到的條文:先往下捲給使用者看,不會連沒看到的一起記為合格 */
function gBelow() {
  const box = gEl.querySelector('.gBody'), end = box.getBoundingClientRect().bottom;
  if (box.scrollTop + box.clientHeight >= box.scrollHeight - 2) return null;
  const ts = gItems();
  return [...gEl.querySelectorAll('.gJud .ckt')].find(e => !ck[ts[+e.dataset.gi].id] && e.getBoundingClientRect().bottom > end + 3) || null;
}
function gPass() {                                  // 其餘未標的記為合格(✗、無此項不動),到下一頁
  if (gEnd) return;
  clearTimeout(gAdvT);
  if (gEl.classList.contains('rail')) { gRail(false); return; }      // 目錄蓋住條文時,先收起目錄
  const low = gBelow();
  if (low) {
    const box = gEl.querySelector('.gBody'), y = box.scrollTop, top = box.getBoundingClientRect().top;
    const sec = low.closest('.gS').getBoundingClientRect().top;                       // 整段都還沒看到時,從該段標題開始
    box.scrollTo({ top: y + (sec > top + 12 ? sec - 6 : low.getBoundingClientRect().top - 46) - top, behavior: 'instant' });
    if (box.scrollTop > y + 1) { paintPass(); return; }
  }
  const un = gItems().filter(t => !ck[t.id]);
  if (!un.length) { if (gBack) closeGuide(); else gMove(1); return; }
  const ss = gPages[gI].secs;
  gSet(un, 1, '已將「' + clip(ss[0].name, 18) + '」' + (ss.length > 1 ? '等 ' + ss.length + ' 段 ' : '') + un.length + ' 條記為合格');
  gNextOpen();
}
function gUndoDo() {
  if (!gUndo) return;
  clearTimeout(gAdvT);
  const u = gUndo; gUndo = null;
  u.prev.forEach(([t, v, n]) => { if (v) ck[t.id] = v; else delete ck[t.id]; if (n) ckNotes[t.id] = n; });
  gSaved(u.prev.map(x => x[0])); gEnd = false; gI = u.pg; renderGuide();
}
/* 往後找下一個還沒查完的頁(整頁已標好的直接略過),後面都查完就到本章結果 */
function gNextOpen() {
  clearTimeout(gAdvT);
  const j = gPages.findIndex((p, k) => k > gI && gLeft(p));
  if (j < 0) gEnd = true; else gI = j;
  renderGuide();
}
function gMove(d) {
  clearTimeout(gAdvT);
  gUndo = null;
  if (gEnd) { if (d < 0) { gEnd = false; gI = gPages.length - 1; renderGuide(); } return; }
  const j = gI + d;
  if (j < 0) return;
  if (j >= gPages.length) { gEnd = true; renderGuide(); return; }
  gI = j; renderGuide();
}
function gGoSec(s) { clearTimeout(gAdvT); gUndo = null; gEnd = false; gI = s.pg; gRail(false); renderGuide(s); }
function closeGuide() {
  clearTimeout(gAdvT);
  const t = gEnd ? null : gItems()[gCur], back = gBack;
  dlgShow(gEl, false);
  if (back) { gBack = null; back(); return; }
  if (PG !== 'ch') { toast('進度已自動儲存', [], 3000); return; }
  if (t) { reveal(t); t.scrollIntoView({ block: 'center', behavior: 'instant' }); flash(t); }
  toast('進度已自動儲存', [{ t: '回設備總覽', fn: () => goSpecial('overview') }], 6000);
}
gEl.addEventListener('input', e => {
  if (e.target.matches('.mv input')) {
    const t = gItems()[+e.target.closest('.ckt').dataset.gi], v = e.target.value.trim();
    if (v) ckVals[t.id] = v; else delete ckVals[t.id];
    saveCk(); paintCk(t); return;
  }
  if (!e.target.matches('.ngNote input')) return;
  const t = gItems()[+e.target.closest('.ckt').dataset.gi], v = e.target.value.trim();
  if (v) ckNotes[t.id] = v; else delete ckNotes[t.id];
  saveCk(); paintCk(t);
});
gEl.addEventListener('click', e => {
  const xa = e.target.closest('a.xref');
  if (xa) { e.preventDefault(); const d = gEl.querySelector('.gTbl[data-ref="' + xa.dataset.ref + '"]'); if (d) { d.open = true; d.scrollIntoView({ block: 'nearest', behavior: 'instant' }); flash(d); } else if (!openPeek(xa.dataset.ref)) toast(xa.dataset.ref + ' 請離開查核後在正文點連結前往', [], 3000); return; }
  const b = e.target.closest('button');
  if (!b) { const c = e.target.closest('.gJud .ckt'); if (c && !e.target.closest('input,.mv')) { gCur = +c.dataset.gi; paintGuide(); } return; }
  if (e.detail) b.blur();                           // 滑鼠點過的按鈕不留焦點,接著按 Enter 才會是「下一頁」
  if (b.parentElement.classList.contains('ck')) { gMark(+b.closest('.ckt').dataset.gi, +b.dataset.s); return; }
  if (b.dataset.sec) { gGoSec(gSecs[+b.dataset.sec]); return; }
  if (b.dataset.step) {                             // 點大項:到該項第一個還沒查的段落
    const st = gPages[+b.dataset.step].step, ss = gSecs.filter(s => s.step === st);
    gGoSec(ss.find(s => s.ts.some(t => !ck[t.id])) || ss[0]); return;
  }
  if (b.dataset.scope) { const s = gSecs[+b.closest('.gS').dataset.s], k = +b.dataset.scope, o = naScopes(s)[k]; naApply(o.secs, k ? o.name.slice(3, -1) : s.name); return; }
  if (b.dataset.fail) { const t = document.getElementById(b.dataset.fail); gGoSec(gSecs.find(s => s.ts.indexOf(t) >= 0)); return; }
  const a = b.dataset.a;
  if (a === 'pass') gPass();
  else if (a === 'na') naClick(b.closest('.gS'));
  else if (a === 'rail') gRail(!gEl.classList.contains('rail'));
  else if (a === 'skip') gMove(1);
  else if (a === 'prev') gMove(-1);
  else if (a === 'undo') gUndoDo();
  else if (a === 'close') closeGuide();
  else if (a === 'resume') gGoSec(gSecs.find(s => s.ts.some(t => !ck[t.id])));
  else if (a === 'rep') { dlgShow(gEl, false); openReport(); }
  else if (a === 'how') { gNoHow = !gNoHow; store.set('fi-ghow', gNoHow ? '0' : '1'); paintHow(); paintPass(); }
  else if (a === 're') { dlgShow(gEl, false); openRe(); }
  else if (a === 'pick') { dlgShow(gEl, false); openPick(); }
  else if (a === 'home') { dlgShow(gEl, false); goSpecial('overview'); }
  else if (a === 'qzch') { dlgShow(gEl, false); qzChapter(gCh); }
  else if (a === 'jzch') { dlgShow(gEl, false); jzChapter(gCh); }
  else if (a === 'nextch') { const nx = nextCh(gCh); if (nx) startGuide(nx); }
});
document.addEventListener('keydown', e => {
  if (!gEl.classList.contains('show') || peekEl.classList.contains('show')) return;
  if (e.isComposing || e.keyCode === 229) return;                      // 中文輸入法選字中
  if (e.target && e.target.tagName === 'INPUT') {
    if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); if (e.target.closest('.mv')) { gCur = +e.target.closest('.ckt').dataset.gi; paintGuide(); } else if (gLeft(gPages[gI])) { gNextItem(); paintGuide(); } }
    else if (e.key === 'Escape') { e.stopImmediatePropagation(); e.target.blur(); }
    return;
  }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key;
  if (k === 'Enter') { if (e.target && e.target.tagName === 'BUTTON' || e.target && e.target.tagName === 'SUMMARY') return; e.preventDefault(); if (gEnd) { const p = gEl.querySelector('.gNext .pri'); if (p) p.click(); } else if (!e.repeat) gPass(); }
  else if (k === '1' || k === '2' || k === '3') { e.preventDefault(); gMark(gCur, +k); }
  else if (k === 'ArrowRight') gMove(1);
  else if (k === 'ArrowLeft') gMove(-1);
  else if ((k === 'ArrowDown' || k === 'ArrowUp') && !gEnd) {
    e.preventDefault();
    gCur = Math.max(0, Math.min(gItems().length - 1, gCur + (k === 'ArrowDown' ? 1 : -1))); paintGuide();
    const el = gEl.querySelector('.gJud .ckt[data-gi="' + gCur + '"]'); el.classList.add('gcur'); el.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  }
  else if (k === 'Escape') {
    e.stopImmediatePropagation();
    const m = gEl.querySelector('.gNaM');
    if (m) m.remove(); else if (gEl.classList.contains('rail')) gRail(false); else closeGuide();
  }
}, true);

/* ── 選這次要查的設備 ── */
const pickEl = document.getElementById('pick');
function openPick() {
  pickEl.querySelector('.pcBody').innerHTML = GROUPS.map((g, i) => '<div class="pcG" style="--gc:' + g.color + '"><div class="pcH"><b>' + g.name + '</b><button type="button" data-all="' + i + '">全選</button></div><div class="pcL">' +
    g.ids.map(id => { const c = chapters.find(x => x.id === id), s = ckStat(c); return '<label><input type="checkbox" value="' + esc(id) + '"' + (picks.indexOf(id) >= 0 ? ' checked' : '') + '><span>' + esc(c.title) + '<small>第' + esc(c.zh) + '章' + (s.n ? ' · 已查 ' + s.n + ' 條' : '') + '</small></span></label>'; }).join('') + '</div></div>').join('');
  paintPick();
  dlgShow(pickEl, true);
  pickEl.querySelector('.pcBody').scrollTop = 0;
}
function paintPick() {
  const n = pickEl.querySelectorAll('input:checked').length, go = pickEl.querySelector('[data-a="go"]');
  pickEl.querySelector('[data-a="kit"]').disabled = !n;
  go.disabled = !n; go.textContent = n ? '開始查核(' + n + ' 種設備)' : '請先勾選設備';
  pickEl.querySelectorAll('.pcG').forEach(g => { g.querySelector('[data-all]').textContent = g.querySelector('input:not(:checked)') ? '全選' : '取消全選'; });
}
function takePicks() { picks = [...pickEl.querySelectorAll('input:checked')].map(x => x.value); savePicks(); updateOvCk(); }
pickEl.addEventListener('change', () => { takePicks(); paintPick(); });
pickEl.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.all) { const bs = [...b.closest('.pcG').querySelectorAll('input')], on = bs.some(x => !x.checked); bs.forEach(x => { x.checked = on; }); takePicks(); paintPick(); }
  else if (b.dataset.a === 'close') dlgShow(pickEl, false);
  else if (b.dataset.a === 'go') { dlgShow(pickEl, false); continueCheck(); }
  else if (b.dataset.a === 'kit') { dlgShow(pickEl, false); openKit(); }
});
/* ── 要帶的器材:只取「檢查方法/注意事項」條文中寫到的名稱,附出處條文;不另外推薦 ── */
const KIT = [
  ['螺絲起子', /螺絲起子/], ['扳手', /(^|[^力歸卸])扳手/], ['扭力扳手', /扭力扳手/], ['復歸扳手', /復歸扳手/], ['拆卸扳手', /拆卸扳手/],
  ['三用電表', /三用電表/], ['電壓計', /以電壓計/], ['回路計', /以目視或回路計/], ['絕緣電阻計', /絕緣電阻計/], ['相位計', /以相位計/],
  ['檢尺', /檢尺/], ['量尺', /量尺/], ['水桶', /水桶/], ['壓力表(測試用)', /以壓力表測|測試用壓力表/],
  ['水壓試驗機', /水壓試驗機/], ['磅秤', /磅秤/], ['台秤', /台秤/], ['彈簧秤或秤重計', /彈簧秤或秤重計/],
  ['水平液面計', /水平液面計/], ['鋼瓶液面計', /鋼瓶液面計/], ['換算尺', /換算尺/], ['試驗用氣體', /試驗用(啟動用?)?氣體|試驗用二氧化碳|試驗用氮氣/], ['肥皂水', /肥皂水/],
  ['加熱試驗器', /加熱試驗器/], ['加煙試驗器', /加煙試驗器/], ['加瓦斯試驗器', /加瓦斯試驗器/], ['減光罩', /減光罩/],
  ['空氣注入試驗器', /空氣注入試驗器/], ['儀表繼電器試驗器', /儀表繼電器試驗器/], ['流體壓力計', /流體壓力計/],
  ['偵煙式探測器用感度試驗器', /感度試驗器/], ['火焰探測器用動作試驗器', /火焰式?探測器用動作試驗器/],
  ['通報裝置試驗機', /通報裝置試驗機/], ['噪音計', /噪音計/], ['光電管照度計', /光電管照度計/],
  ['燒杯或量筒', /燒杯或量筒/], ['糖度計或比色計', /糖度計法或比色計/], ['發泡倍率、還原時間測定器具(見原 PDF 第七章附表)', /依附表之發泡倍率/],
  ['內部檢視用照明器具', /內部檢視用照明器具/], ['反射鏡', /反射鏡/], ['撢子', /撢子/]
];
const nodeText = e => { const x = e.querySelector(':scope > .tx'); return x ? x.textContent.replace(/\s+/g, '') : ''; };
const kitIn = s => KIT.filter(k => k[1].test(s)).map(k => k[0]);
let kitOk = readJ('fi-kit', {});
const kitCache = {};
function kitOf(ch) {               // {器材名:[條文元素]}
  if (kitCache[ch.id]) return kitCache[ch.id];
  renderChapter(ch);
  const m = {}, body = document.getElementById('ch' + ch.id);
  body.querySelectorAll('.lab,.tx').forEach(x => {
    const e = x.parentElement;
    if (!x.classList.contains('tx') || e.closest('table,.kwj')) return;
    kitIn(nodeText(e)).forEach(k => { (m[k] = m[k] || []).push(e); });
  });
  return kitCache[ch.id] = m;
}
function kitList(chs) {            // 依 KIT 順序:[{k, by:[{ch, es}]}]
  return KIT.map(x => ({ k: x[0], by: chs.map(ch => ({ ch, es: kitOf(ch)[x[0]] })).filter(o => o.es) })).filter(o => o.by.length);
}
const kitEl = document.getElementById('kit');
function openKit() {
  const chs = checkRows(), ls = kitList(chs), none = chs.filter(c => !Object.keys(kitOf(c)).length);
  kitEl.querySelector('.kbBody').innerHTML = ls.map(o =>
    '<div class="kI' + (kitOk[o.k] ? ' on' : '') + '" data-k="' + esc(o.k) + '"><label><input type="checkbox"' + (kitOk[o.k] ? ' checked' : '') + '><b>' + esc(o.k) + '</b></label>' +
    '<details><summary>' + o.by.map(b => esc(b.ch.title)).join('、') + '</summary>' +
    o.by.map(b => '<h5>第' + esc(b.ch.zh) + '章 ' + esc(b.ch.title) + '</h5>' + b.es.map(e => '<p><small>' + esc(pathOf(e)) + '</small>' + esc(itemText(e)) + '</p>').join('')).join('') + '</details></div>').join('') +
    (none.length ? '<p class="rpSmall">條文未寫到器材名稱:' + none.map(c => esc(c.title)).join('、') + '</p>' : '');
  kitEl.querySelector('[data-a="go"]').textContent = chs.some(c => ckStat(c).n) ? '接續查核' : '開始查核';
  paintKit();
  dlgShow(kitEl, true); kitEl.scrollTop = 0;
}
function paintKit() {
  const all = kitEl.querySelectorAll('.kI'), on = kitEl.querySelectorAll('.kI.on').length;
  kitEl.querySelector('.reSum').innerHTML = on && on === all.length ? '<b class="o">✓ ' + on + ' 項都備妥了</b>' : '已備妥 ' + on + ' / ' + all.length + ' 項';
}
kitEl.addEventListener('change', e => {
  const it = e.target.closest('.kI'); if (!it) return;
  if (e.target.checked) kitOk[it.dataset.k] = 1; else delete kitOk[it.dataset.k];
  it.classList.toggle('on', e.target.checked);
  store.set('fi-kit', JSON.stringify(kitOk)); paintKit(); renderOvPanel();
});
kitEl.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  dlgShow(kitEl, false);
  if (b.dataset.a === 'go') continueCheck();
});
/* 接續查核:上次查到一半的設備優先,否則取第一個還沒查完的 */
function checkRows() { return chapters.filter(c => { return picks.indexOf(c.id) >= 0 || ckStat(c).n > 0; }); }
function continueCheck() {
  const rows = checkRows().filter(c => !chDone(c));
  const c = rows.find(x => x.id === store.get('fi-gch', '')) || rows[0];
  if (c || checkRows()[0]) startGuide(c || checkRows()[0]);      // 都查完了 → 開第一種,可回頭看或修改
}

/* ── 查核頁:該段(及其上層條文)提到的「表 X-X」,直接在下方附上該表,不必離開去找 ── */
function lineChain(t, kb) {
  const out = [t];
  for (let p = t.parentElement; p && p !== kb; p = p.parentElement)
    if (p.classList.contains('lvl') && p.previousElementSibling) out.push(p.previousElementSibling);
  const kl = kb.querySelector(':scope > .kwline');
  if (kl && out.indexOf(kl) < 0) out.push(kl);
  return out;
}
function findFigCap(key) {
  const ch = FIG[key] && chapters.find(c => c.id === refIndex.get(key));
  if (!ch) return null;
  renderChapter(ch);
  return [...document.querySelectorAll('#ch' + CSS.escape(ch.id) + ' .cap.fig')].find(c => { const b = c.querySelector('.fgB'); return b && b.dataset.fg.split('|').indexOf(key) >= 0; }) || null;
}
function findTableCap(key) {
  const ch = chapters.find(c => c.id === refIndex.get(key));
  if (!ch) return null;
  renderChapter(ch);
  const flat = key.replace(/\s/g, '');
  return [...document.querySelectorAll('#ch' + CSS.escape(ch.id) + ' .cap:not(.fig)')]
    .find(c => c.textContent.replace(/\s/g, '').indexOf(flat) === 0) || null;
}
function tableKeys(ts, kb, kc, kn) {
  const keys = [];
  for (const t of ts) for (const el of lineChain(t, kb))
    el.querySelectorAll(':scope > .tx a.xref').forEach(a => { const k = a.dataset.ref; if (/^表/.test(k) && keys.indexOf(k) < 0) keys.push(k); });
  [kc, kn].forEach(c => c && c.querySelectorAll('a.xref').forEach(a => { const k = a.dataset.ref; if (/^表/.test(k) && keys.indexOf(k) < 0) keys.push(k); }));   // 同段檢查方法、注意事項提到的表
  return keys.filter(findTableCap);
}
function guideTables(keys) {
  const frag = document.createDocumentFragment();
  keys.forEach((k, i) => {
    const cap = findTableCap(k);
    if (!cap) return;
    const d = document.createElement('details');
    d.className = 'gRef gTbl'; d.open = i === 0; d.dataset.ref = k;
    const sm = document.createElement('summary');
    const cc = cap.cloneNode(true); cc.querySelectorAll('.tag,.mode,.tgl,.rawwhy').forEach(x => x.remove());
    sm.textContent = '參照表格:' + cc.textContent.replace(/\s+/g, ' ').trim();
    d.appendChild(sm);
    const b = document.createElement('div'); b.className = 'gRefB';
    const nx = cap.nextElementSibling;
    if (nx && nx.classList.contains('rtwrap')) b.appendChild(cleanClone(nx));
    else b.innerHTML = '<div class="rawwhy">本表版面無法正確轉成文字,請直接對照原始 PDF。</div>';
    d.appendChild(b);
    frag.appendChild(d);
  });
  return frag;
}

/* ── 清除全部查核紀錄(查完一棟、印好報告後,開始下一次) ── */
function clearAllCk() {
  const n = Object.keys(ck).length;
  if (!n && !picks.length) { toast('目前沒有任何查核紀錄', [], 2500); return false; }
  if (n) store.set('fi-bak', JSON.stringify({ ck, ckNotes, ckVals, ckFix, picks, n, d: today() }));      // 留一份,按錯可找回
  applyCk({});
  kitOk = {}; store.set('fi-kit', '{}'); renderOvPanel();
  toast(n ? '已清除 ' + n + ' 條紀錄,可以開始新的查核' : '已清除選定的設備', n ? [{ t: '復原', fn: unclearCk, pri: true }] : [], 10000);
  return true;
}
function unclearCk() {
  const b = readJ('fi-bak', {});
  if (!b.n) return;
  applyCk({ ck: Object.assign(b.ck, ck), ckNotes: Object.assign(b.ckNotes, ckNotes), ckVals: Object.assign(b.ckVals, ckVals), ckFix: Object.assign(b.ckFix, ckFix), picks: [...new Set(b.picks.concat(picks))] });
  store.set('fi-bak', '{}');
  toast('已找回 ' + b.n + ' 條紀錄', [], 3000);
}
/* ── 傳到另一台裝置:存成檔案(手機可直接分享),另一台按「載入紀錄檔」;資料不經過任何伺服器 ── */
function exportCk() {
  const n = Object.keys(ck).length;
  if (!n) { toast('目前沒有查核紀錄', [], 2500); return; }
  const name = '消防檢修查核紀錄_' + today() + '.txt';
  const txt = '這是「消防安全設備檢修基準 易讀版」的查核紀錄(' + n + ' 條)。請在另一台裝置開啟易讀版,於設備總覽按「載入紀錄檔」並選這個檔案。\r\n' +
    JSON.stringify({ app: 'fire-inspection-reader', v: 1, d: today(), ck, ckNotes, ckVals, ckFix, picks });
  const save = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([txt], { type: 'text/plain' })); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    toast('已存成「' + name + '」,傳到另一台後按「載入紀錄檔」', [], 9000);
  };
  let f = null;
  try { f = new File([txt], name, { type: 'text/plain' }); } catch (_) {}
  if (isMobile() && f && navigator.canShare && navigator.canShare({ files: [f] })) navigator.share({ files: [f] }).catch(e => { if (e.name !== 'AbortError') save(); });
  else save();
}
function importCk(txt) {
  let o = null;
  try { o = JSON.parse(txt.slice(txt.indexOf('{'))); } catch (_) {}
  if (!o || o.app !== 'fire-inspection-reader' || !o.ck) { toast('這不是易讀版的查核紀錄檔,沒有載入', [], 5000); return; }
  const okId = k => /^x[\d-]+_\d+$/.test(k), str = (m, len) => { const r = {}; for (const k in m || {}) if (okId(k) && typeof m[k] === 'string') r[k] = m[k].slice(0, len); return r; };
  const nk = {}, nf = {};
  for (const k in o.ck) if (okId(k) && [1, 2, 3].indexOf(o.ck[k]) >= 0) nk[k] = o.ck[k];
  for (const k in o.ckFix || {}) { const v = o.ckFix[k]; if (okId(k) && v && typeof v.d === 'string') nf[k] = { n: String(v.n || '').slice(0, 120), d: v.d.slice(0, 10) }; }
  const n = Object.keys(nk).length;
  if (!n) { toast('檔案裡沒有查核紀錄', [], 4000); return; }
  const prev = JSON.parse(JSON.stringify({ ck, ckNotes, ckVals, ckFix, picks })), keep = {};
  for (const k in ckNotes) if (!nk[k]) keep[k] = ckNotes[k];                  // 同一條兩邊都有時,以載入的為準
  applyCk({ ck: Object.assign({}, ck, nk), ckNotes: Object.assign(keep, str(o.ckNotes, 120)), ckVals: Object.assign({}, ckVals, str(o.ckVals, 60)), ckFix: Object.assign({}, ckFix, nf),
    picks: [...new Set(picks.concat((Array.isArray(o.picks) ? o.picks : []).filter(id => chapters.some(c => c.id === id))))] });
  toast('已載入 ' + n + ' 條紀錄', [{ t: '復原', fn: () => applyCk(prev) }], 10000);
}
function pickCkFile() {
  const i = document.createElement('input');
  i.type = 'file'; i.accept = '.txt,text/plain';
  i.onchange = () => { if (i.files[0]) i.files[0].text().then(importCk); };
  i.click();
}
function applyCk(o) {
  ck = o.ck || {}; ckNotes = o.ckNotes || {}; ckVals = o.ckVals || {}; ckFix = o.ckFix || {}; picks = o.picks || [];
  saveCk(); savePicks();
  document.querySelectorAll('#chapters .ckt').forEach(paintCk);
  chapters.forEach(c => { if (c.rendered) { const b = document.querySelector('#ch' + CSS.escape(c.id) + ' .ckBar'); if (b) b.dataset.ng = ''; renderCkBar(c); } });
  updateOvCk();
}

/* ── 總覽頂端「現場查核」:① 選設備 ② 逐頁查核 ③ 複查不合格 ④ 查核報告;目前該做的一步以綠色標示,每一步都可直接點 ── */
function renderOvPanel() {
  const box = document.getElementById('ovCkPanel');
  if (!box) return;
  const rows = [];
  let tOk = 0, tNg = 0, tNa = 0;
  for (const ch of chapters) {
    const { ok, ng, na, n } = ckStat(ch);
    if (!n && picks.indexOf(ch.id) < 0) continue;
    if (!ch.rendered) renderChapter(ch);          // 需渲染後才知道本章判定條數
    tOk += ok; tNg += ng; tNa += na;
    rows.push({ ch, n, ng, tot: ch.ckTotal || 0 });
  }
  const all = rows.every(r => r.n >= r.tot), some = tOk + tNg + tNa > 0;
  const tot = rows.reduce((a, r) => a + r.tot, 0), fixN = Object.keys(ckFix).length, has = rows.length > 0;
  const cur = !has ? 0 : !all ? 1 : tNg ? 2 : 3;
  const bak = readJ('fi-bak', {}), kit = has && !all ? kitList(rows.map(r => r.ch)) : [], kitN = kit.filter(o => kitOk[o.k]).length;
  const steps = [
    ['pick', '選設備', has ? '已選 ' + rows.length + ' 種,可增減' : '勾選這次要查的', has, true],
    ['cont', !has || all ? '逐頁查核' : some ? '接續查核' : '開始查核', has ? '已查 ' + (tOk + tNg + tNa) + ' / ' + tot + ' 條' : '有問題按 ✗,其餘一次通過', has && all, has],
    ['re', '複查不合格', tNg ? tNg + ' 條待改善' : fixN ? fixN + ' 條都已改善' : some ? '目前沒有不合格' : '改善後逐條確認', has && all && !tNg, !!(tNg || fixN)],
    ['rep', '查核報告', '列印、存 PDF 或複製', false, some]
  ];
  box.innerHTML = '<div class="ocH"><b>現場查核</b>' + (has ? '<span>✓ ' + tOk + ' · <span class="n">✗ ' + tNg + '</span>' + (tNa ? ' · 無此項 ' + tNa : '') + '</span><button type="button" class="ocClr" data-a="clear">清除,重新開始</button>' : '<span>照 1 → 4 的順序,亮綠色的就是現在該按的</span>') + '</div>' +
    '<div class="ocSteps">' + steps.map((s, i) => '<button type="button" data-a="' + s[0] + '" class="' + (i === cur ? 'cur' : s[3] ? 'done' : '') + '"' + (s[4] ? '' : ' disabled') + '><i>' + (s[3] && i !== cur ? '✓' : i + 1) + '</i><span><b>' + s[1] + '</b><small>' + s[2] + '</small></span></button>').join('') + '</div>' +
    '<div class="ocKit">' + (!has && bak.n ? '<button type="button" data-a="unclr">找回上次清除的紀錄(' + bak.n + ' 條,' + esc(bak.d) + ')</button>' : '') +
    (kit.length ? '<button type="button" data-a="kit">要帶的器材 <b>' + kit.length + '</b> 項' + (kitN ? ' · 已備妥 ' + kitN : '') + '</button>' : '') +
    '<span class="ocMv">' + (some ? '<button type="button" data-a="exp" title="把紀錄存成檔案,帶到電腦或另一支手機">存成檔案</button>' : '') +
    '</span></div>' +
    '<div class="ocRows">' + rows.map(r => {
      const pct = r.tot ? Math.round(r.n / r.tot * 100) : 0;
      return '<div class="ocR"><span class="t">第' + esc(r.ch.zh) + '章 ' + esc(r.ch.title) + '</span>' +
        '<span class="m"><i style="width:' + pct + '%"></i></span><span class="c">' + r.n + '/' + r.tot + (r.ng ? ' <b>✗' + r.ng + '</b>' : '') + '</span>' +
        '<button type="button" data-go="' + esc(r.ch.id) + '">' + (r.n >= r.tot ? '✓ 已查完' : r.n ? '接續' : '查核') + '</button></div>';
    }).join('') + '</div>';
}
document.getElementById('overview').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.classList.contains('ovGo') || b.dataset.go) {
    e.stopPropagation();
    const ch = chapters.find(c => c.id === (b.dataset.go || b.closest('.ovRw').dataset.ch));
    if (ch) { if (!ch.rendered) renderChapter(ch); startGuide(ch); }
  } else if (b.dataset.a === 'rep') openReport();
  else if (b.dataset.a === 'clear') clearAllCk();
  else if (b.dataset.a === 'kit') openKit();
  else if (b.dataset.a === 'unclr') unclearCk();
  else if (b.dataset.a === 'exp') exportCk();
  else if (b.dataset.a === 'imp') pickCkFile();
  else if (b.dataset.a === 'cont') continueCheck();
  else if (b.dataset.a === 're') openRe();
  else if (b.dataset.a === 'pick') openPick();
}, true);

/* ════ 第八輪:跳轉返回、表格速覽、對照矩陣十字定位 ════ */

/* ── 跳轉返回:搜尋、大綱、收藏、報告、表格連結…任何跳轉前先記下目前位置,左下角「返回」可一步步退回 ── */
const backStack = [];
const backEl = document.createElement('div');
backEl.id = 'backChip';
backEl.innerHTML = '<button type="button" class="bk" title="回到跳轉前的位置(快捷鍵 B)"><b>返回</b><span class="lb"></span><span class="n"></span></button><button type="button" class="x" title="清除返回紀錄" aria-label="清除返回紀錄">✕</button>';
document.body.appendChild(backEl);
function probeHere() {                       // 與麵包屑同一取點;暫時讓浮層不攔截,才取得到正文元素
  const html = document.documentElement;
  html.classList.add('probing');
  const r = probe();
  const main = document.getElementById('main'), mr = main.getBoundingClientRect();
  const el = document.elementFromPoint(mr.left + Math.min(320, mr.width * 0.5), barEl.getBoundingClientRect().bottom + 26);
  html.classList.remove('probing');
  return { r, el: el && main.contains(el) ? el : null };
}
function hereLabel(r) {
  if (r.special) return r.special === 'meta' ? '這份資料怎麼整理的' : r.special === 'quick' ? '重點數值速查' : '設備總覽';
  const ch = r.sec && r.sec.id.indexOf('ch') === 0 ? chapters.find(c => 'ch' + c.id === r.sec.id) : null;
  if (!ch) return '設備總覽';
  const last = r.items[r.items.length - 1];
  return '第' + ch.zh + '章' + (last ? ' › ' + last.label : ' ' + ch.title);
}
function remember() {
  const p = probeHere(), fq = document.body.classList.contains('finding') ? document.getElementById('ovQ').value.trim() : '';
  const el = p.el && (p.el.closest('.n,.kwline,.cap,summary,tr,.rtwrap,.ovRw,h2,h3') || p.el);
  const top = backStack[backStack.length - 1];
  if (!(top && top.el === el && Math.abs(top.sy - window.scrollY) < 30)) {
    backStack.push({ pg: PG, el, off: el ? el.getBoundingClientRect().top : 0, sy: window.scrollY, label: fq ? '搜尋「' + clip(fq, 8) + '」' : hereLabel(p.r), fq });
    if (backStack.length > 20) backStack.shift();
  }
  settleDest();
}
function settleDest() { setTimeout(paintBack, 120); }
function paintBack() {
  if (backStack.length && backStack[backStack.length - 1].label === '設備總覽' && hereLabel(probeHere().r) === '設備總覽') backStack.pop();      // 已經在總覽,不必再提供「返回 設備總覽」
  const top = backStack[backStack.length - 1];
  backEl.classList.toggle('show', !!top);
  if (!top) return;
  backEl.querySelector('.lb').textContent = top.label;
  backEl.querySelector('.bk').title = '回到跳轉前的位置:' + top.label + '(快捷鍵 B)';
  backEl.querySelector('.n').textContent = backStack.length > 1 ? String(backStack.length) : '';
}
function goBack() {
  const t = backStack.pop();
  if (!t) { toast('沒有可返回的位置', [], 2000); return; }
  if (t.fq) { setFind(t.fq); window.scrollTo({ top: t.sy, behavior: 'instant' }); paintBack(); return; }
  if (t.pg !== 'ch' && t.pg !== PG) { pgSet(t.pg); updateBar(true); }
  const el = t.el && t.el.isConnected ? t.el : null;
  const sec = el && el.closest('section.chap');
  if (sec) { const ch = chapters.find(c => 'ch' + c.id === sec.id); if (ch) focusChapter(ch, { scroll: false }); }
  if (el) reveal(el);
  if (el && el.getClientRects().length) window.scrollBy({ top: el.getBoundingClientRect().top - t.off, behavior: 'instant' });
  else window.scrollTo({ top: t.sy, behavior: 'instant' });
  if (el) flash(el.tagName === 'DETAILS' ? el.querySelector('summary') : el);
  paintBack();
}
backEl.querySelector('.bk').onclick = goBack;
backEl.querySelector('.x').onclick = () => { backStack.length = 0; paintBack(); };

/* ── 表格速覽:點條文中的「表 X-X」直接在視窗內看表,不必離開正在讀的地方 ── */
const peekEl = document.getElementById('peek');
let peekCap = null;
function openPeek(key) {
  const isF = /^圖/.test(key), cap = isF ? findFigCap(key) : findTableCap(key);
  if (!cap) return false;
  peekCap = cap;
  const ch = chapters.find(c => 'ch' + c.id === cap.closest('section.chap').id);
  const cc = cap.cloneNode(true); cc.querySelectorAll('.tag,.mode,.tgl,.rawwhy,.fgB,.fgW').forEach(x => x.remove());
  peekEl.querySelector('h3').textContent = cc.textContent.replace(/\s+/g, ' ').trim();
  const md = cap.querySelector('.mode');
  peekEl.querySelector('.pkWhere').textContent = '出自 第' + ch.zh + '章 ' + ch.title + (md ? ' · ' + md.textContent : '') + ' · 讀完按「關閉」或 Esc,仍停在原來位置';
  const b = peekEl.querySelector('.pkBody');
  b.innerHTML = '';
  const nx = cap.nextElementSibling;
  peekEl.querySelector('[data-a="go"]').textContent = isF ? '前往圖的位置' : '前往表格所在處';
  if (isF) b.innerHTML = '<div class="fgW">' + figImgs([key]) + '</div>';
  else if (nx && nx.classList.contains('rtwrap')) b.appendChild(cleanClone(nx));
  else b.innerHTML = '<div class="rawwhy">本表版面無法正確轉成文字,本頁不呈現內容;請直接對照原始 PDF。</div>';
  b.scrollTop = 0;
  dlgShow(peekEl, true);
  peekEl.querySelector('[data-a="close"]').focus({ preventScroll: true });
  return true;
}
peekEl.addEventListener('click', e => {
  const xa = e.target.closest('a.xref');
  if (xa) { e.preventDefault(); openPeek(xa.dataset.ref); return; }
  const b = e.target.closest('button[data-a]');
  if (!b) return;
  if (b.dataset.a === 'close') dlgShow(peekEl, false);
  else if (b.dataset.a === 'go' && peekCap) {
    dlgShow(peekEl, false); dlgShow(gEl, false);
    remember();
    const ch = chapters.find(c => 'ch' + c.id === peekCap.closest('section.chap').id);
    focusChapter(ch, { scroll: false });
    const fb = peekCap.querySelector('.fgB'); if (fb) figTog(fb, true);
    reveal(peekCap); peekCap.scrollIntoView({ block: 'start', behavior: 'instant' }); flash(peekCap);
  }
});

/* ── 對照矩陣(表 13-1、13-2):指到或點一格,整列與該欄表頭一起標亮,下方顯示「場所 × 欄位 = 記號」 ── */
function mxCell(td, on) {
  const tb = td.closest('table.mx');
  tb.querySelectorAll('.hlc,.hlr').forEach(x => x.classList.remove('hlc', 'hlr'));
  const rd = tb.parentElement.querySelector('.mxRead');
  if (!on) { if (rd) rd.classList.remove('on'); return; }
  const k = +td.dataset.k, tr = td.parentElement;
  tr.classList.add('hlr');
  tb.querySelectorAll('td.mk[data-k="' + k + '"]').forEach(x => x.classList.add('hlc'));
  tb.querySelectorAll('thead th[data-c]').forEach(th => { const [a, z] = th.dataset.c.split('-').map(Number); if (k >= a && k <= z) th.classList.add('hlc'); });
  if (rd) {
    const place = tr.querySelector('td.first').firstChild.textContent;
    const v = td.textContent.trim();
    rd.innerHTML = '<b>' + esc(place) + '</b><span>' + esc(td.dataset.p || td.dataset.h) + '</span><em class="' + (v === '○' ? 'ok' : v === '×' ? 'no' : 'na') + '">' + (v ? esc(v) : '(空白)') + '</em>' + (td.classList.contains('red') ? '<small>114 年修正:舊版是 ×</small>' : '');
    rd.classList.add('on');
  }
}
document.addEventListener('mouseover', e => { const td = e.target.closest && e.target.closest('table.mx td.mk'); if (td) mxCell(td, true); });
document.addEventListener('mouseout', e => { const td = e.target.closest && e.target.closest('table.mx td.mk'); if (td && !(e.relatedTarget && td.contains(e.relatedTarget))) mxCell(td, false); });
document.addEventListener('click', e => { const td = e.target.closest && e.target.closest('table.mx td.mk'); if (td) mxCell(td, true); });

/* ── 工作列「查核」鈕:查核模式開啟時直接顯示本章進度(已查/總數、不合格數) ── */
function updateCkBtn() {
  let pg = ckBtn.querySelector('.pg');
  if (!pg) { pg = document.createElement('span'); pg.className = 'pg'; ckBtn.appendChild(pg); }
  const ch = curChId && chapters.find(c => c.id === curChId);
  const st = ch && ch.ckTotal ? ckStat(ch) : { n: 0 }, done = st.n;
  ckBtn.classList.toggle('has', done > 0);
  if (!done) { pg.innerHTML = ''; ckBtn.title = ch ? '從目前這一段開始逐頁查核(快捷鍵 G)' : '選設備、開始或接續查核(快捷鍵 G)'; return; }
  pg.innerHTML = '<span class="d' + (done >= ch.ckTotal ? ' all' : '') + '">' + done + '/' + ch.ckTotal + '</span>' + (st.ng ? '<span class="x">✗' + st.ng + '</span>' : '');
  ckBtn.title = '第' + ch.zh + '章:已查 ' + done + '/' + ch.ckTotal + (st.ng ? ',不合格 ' + st.ng + ' 條' : '') + ';按一下從目前這一段接著查(快捷鍵 G)';
}

/* ── 手機:工作列直接有搜尋鈕(不必先開目錄) ── */
document.getElementById('srchBtn').onclick = () => openSearch();

/* ════ 15. 鍵盤快捷鍵 ════ */
/* 電腦:搜尋框固定在左上;手機:總覽有自己的搜尋框,其他頁從目錄抽屜進去 */
function openSearch() {
  const hq = document.getElementById('ovQ');
  if (isMobile() && PG === 'overview' && !side.classList.contains('open')) { window.scrollTo({ top: 0, behavior: 'instant' }); hq.focus(); hq.select(); return; }
  if (isMobile()) drawer(true);
  box.focus(); box.select();
}

document.addEventListener('keydown', e => {
  const tg = e.target;
  const typing = tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA' || tg.isContentEditable);
  if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) { e.preventDefault(); openSearch(); return; }
  if (e.key === 'Escape') {
    if (peekEl.classList.contains('show')) dlgShow(peekEl, false);          // 疊在逐段查核上的表格先關
    else if (document.querySelector('.dlg.show')) document.querySelectorAll('.dlg.show').forEach(d => dlgShow(d, false));
    else if (helpEl.classList.contains('show')) showHelp(false);
    else if (olEl.classList.contains('pop')) olPop(false);
    else if (side.classList.contains('open')) drawer(false);
    else if (toastEl.classList.contains('show')) hideToast();
    else if (filt) setFilter('');
    return;
  }
  if (typing || e.ctrlKey || e.metaKey || e.altKey) return;
  if (document.querySelector('.dlg.show')) return;   // 對話框開啟時不處理其他快捷鍵
  if (e.key === '/') { e.preventDefault(); openSearch(); }
  else if (e.key === '[') stepChapter(-1);
  else if (e.key === ']') stepChapter(1);
  else if (e.key === '?') showHelp(true);
  else if (/^[0-3]$/.test(e.key)) setFilter(['', 'kwc', 'kwj', 'kwn'][+e.key]);
  else if (e.key === 'o' || e.key === 'O') { if (getComputedStyle(olBtn).display !== 'none') olPop(!olEl.classList.contains('pop')); }
  else if ((e.key === 'c' || e.key === 'C') && useCk) setCk(!ckOn);
  else if (e.key === 'q' || e.key === 'Q') qzHere();
  else if (e.key === 'h' || e.key === 'H') { if (!document.body.classList.contains('atHome')) nextHide(); }
  else if (e.key === 'f' || e.key === 'F') openFav();
  else if (e.key === 'b' || e.key === 'B') goBack();
  else if ((e.key === 'g' || e.key === 'G') && useCk) checkHere();
});

/* ════ 第十七輪:讀書模式 —— 閱讀進度、背數值(只把條文原有的數值挖空)、遮數值閱讀;現場查核改為選用 ════ */
let useCk = store.get('fi-use', '') !== 'study';          // 現場查核預設顯示(使用者用它來背);在總覽最下方可自行隱藏
/* 遮答案閱讀:0 不遮、1 遮數值、2 遮判定方法(點開後可直接標記記得/不熟) */
let hideM = +store.get('fi-nvhide', '0') || 0, nvHide = hideM === 1;
const HM = ['關', '數值', '判定'];
const nextHide = () => setNvHide((hideM + 1) % 3);
let readS = readJ('fi-read', {});           // {大項節點id(或整章 'c'+章號):日期}:捲到該大項結尾就算讀過
let qz = readJ('fi-qz', {});                // {節點id:[記得次數, 不熟次數, 最近一次 1記得/0不熟, 日期]}
const saveQz = () => store.set('fi-qz', JSON.stringify(qz));
const shuf = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
{ let n = 0;                                 // 舊紀錄若記在重複的那一段,併到最早出現的那一段(以日期較新的為準);原樣另存一份
  Object.keys(qz).forEach(id => { const k = rk(id); if (k === id) return; if (!n++) store.set('fi-qz-r35', JSON.stringify(qz)); if (!qz[k] || String(qz[id][3]) > String(qz[k][3])) qz[k] = qz[id]; delete qz[id]; });
  if (n) saveQz(); }
const known = id => !!(qz[rk(id)] && qz[rk(id)][2]);
const weak = id => !!(qz[rk(id)] && !qz[rk(id)][2]);
/* 間隔複習:記得一次就把間隔拉長(1→3→7→14→30 天),不熟就明天再出。qz[id][4]=盒號,[5]=下次該複習的日期 */
const GAP = [1, 1, 3, 7, 14, 30];
const addDays = (d, n) => { const t = new Date(d + 'T00:00:00'); t.setDate(t.getDate() + n); return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0'); };
const dueOf = id => { const r = qz[rk(id)]; return r ? r[5] || addDays(r[3] || today(), 1) : null; };
const toReview = id => !!qz[rk(id)] && dueOf(id) <= today();                 // 不熟的也是隔天才到期;當天想再練走「再練」或不熟清單
/* 記一次作答。還沒到期又答對只加次數,不拉長間隔(同一天重複練不會一路跳到 30 天) */
function qzRec(id, v) {
  id = rk(id);
  const r = qz[id] || [0, 0, 0, ''], early = v && r[2] && dueOf(id) > today();
  if (early && !r[5]) r[5] = dueOf(id);
  r[v ? 0 : 1]++; r[2] = v ? 1 : 0; r[3] = today();
  if (!early) { r[4] = v ? Math.min((r[4] || 0) + 1, 5) : 0; r[5] = addDays(today(), GAP[r[4]]); }
  qz[id] = r; saveQz(); logDay('q');
  return r;
}
/* 每天的讀書紀錄:{日期:{r 讀完大項, q 背數值題數, c 查核條數}},用來顯示今天做了多少、連續幾天 */
let days = readJ('fi-days', {});
function logDay(k, n) { const d = today(), o = days[d] || (days[d] = {}); o[k] = (o[k] || 0) + (n || 1); store.set('fi-days', JSON.stringify(days)); }
function streak() { let n = 0, d = today(); if (!days[d]) d = addDays(d, -1); while (days[d]) { n++; d = addDays(d, -1); } return n; }
let ckN = Object.keys(ck).length, ckQuiet = false;
const saveCk0 = saveCk, applyCk0 = applyCk;
let psT = 0;
saveCk = function () {
  saveCk0();
  const n = Object.keys(ck).length;
  if (n > ckN && !ckQuiet) { logDay('c', n - ckN); clearTimeout(psT); psT = setTimeout(paintStudy, 300); }
  ckN = n;
};
applyCk = function (o) { ckQuiet = true; try { applyCk0(o); } finally { ckQuiet = false; ckN = Object.keys(ck).length; } };     // 載入、清除、復原不算當天查核量
function setUse(on) {
  useCk = !!on; store.set('fi-use', useCk ? 'ck' : 'study');
  document.body.classList.toggle('useCk', useCk);
  if (!useCk && ckOn) setCk(false, true);
  paintStudy();
  toast(useCk ? '已顯示現場查核工具:每一章的右邊都有「查核」' : '已隱藏現場查核工具,紀錄仍保留;最下方可再顯示', [], 3500);
}
/* ── 閱讀進度 ── */
function readUnits(ch) {
  if (!ch.rendered) renderChapter(ch);
  const b = document.querySelector('#ch' + CSS.escape(ch.id) + ' .chapBody'), d = [...b.querySelectorAll(':scope > details.l1')];
  return d.length ? d : [b];
}
const unitKey = (ch, u) => u.tagName === 'DETAILS' ? u.id : 'c' + ch.id;
function readStat(ch) { const us = readUnits(ch); return { n: us.length, r: us.filter(u => readS[unitKey(ch, u)]).length }; }
let readT = 0;
window.addEventListener('scroll', () => { if (!readT) readT = setTimeout(() => { readT = 0; trackRead(); }, 350); }, { passive: true });
function trackRead() {
  if (bookT) return;
  if (filt || document.body.classList.contains('atHome') || document.querySelector('.dlg.show')) return;
  const H = innerHeight, hits = new Set();
  let nr = 0;
  document.querySelectorAll('section.chap.open').forEach(sec => {
    const ch = chapters.find(c => 'ch' + c.id === sec.id);
    if (!ch || !ch.rendered) return;
    readUnits(ch).forEach(u => {
      const k = unitKey(ch, u);
      if (readS[k] || u.tagName === 'DETAILS' && !u.open) return;
      const end = u.tagName === 'DETAILS' ? u.getBoundingClientRect().bottom : sec.querySelector('.chapFoot').getBoundingClientRect().top;
      if (end > H * 0.15 && end < H) { readS[k] = today(); hits.add(ch); nr++; }      // 該大項的結尾出現在畫面上 = 讀到底了
    });
  });
  if (hits.size) { store.set('fi-read', JSON.stringify(readS)); logDay('r', nr); hits.forEach(paintStBar); paintStudy(); }
}
/* 從最近讀完的那一段往後找,到底了再從頭補(readS 的鍵依讀完的先後排列) */
function nextUnread() {
  const all = chapters.flatMap(ch => readUnits(ch).map(u => ({ ch, u, k: unitKey(ch, u) })));
  const ks = Object.keys(readS), at = all.findIndex(x => x.k === ks[ks.length - 1]) + 1;
  const x = all.slice(at).concat(all.slice(0, at)).find(x => !readS[x.k]);
  return x || null;
}
function goUnit(ch, u) {
  if (u.tagName === 'DETAILS') { jumpTo(ch, u.id); u.scrollIntoView({ block: 'start' }); } else focusChapter(ch);
}
function goUnread() {
  const x = nextUnread();
  if (!x) { toast('28 章都讀過了', [], 3000); return; }
  goUnit(x.ch, x.u);
}
/* ── 讀書流程:1 複習 → 2 讀一段 → 3 背剛讀的。一段 = 一個大項(一、外觀檢查…) ── */
const unitName = u => u.tagName === 'DETAILS' ? u.querySelector('summary').textContent.trim() : '';
const unitIds = (ch, u) => u._ids || (u._ids = allIds(ch).filter(id => u.contains(keyEl(id))).sort((a, b) => keyEl(a) === keyEl(b) ? 0 : keyEl(a).compareDocumentPosition(keyEl(b)) & 4 ? -1 : 1));
function pendUnit() {                     // 讀過但還有題目沒背過的段落:最近讀的優先
  const at = new Map(Object.keys(readS).map((k, i) => [k, i]));
  let best = null;
  for (const ch of chapters) for (const u of readUnits(ch)) {
    const d = at.get(unitKey(ch, u));
    if (d === undefined || best && best.d >= d) continue;
    const n = uq(unitIds(ch, u)).filter(id => !qz[rk(id)]).length;
    if (n) best = { ch, u, n, d };
  }
  return best;
}
function nextStep() {
  const rv = uq(chapters.flatMap(allIds)).filter(toReview).length;
  if (rv) return { k: 'rv', n: rv, t: '複習 ' + rv + ' 題' };
  const p = pendUnit();
  if (p) return Object.assign(p, { k: 'mem', t: '背 第' + p.ch.zh + '章 ' + clip(unitName(p.u), 10) });
  const x = nextUnread();
  if (x) return { k: 'read', ch: x.ch, u: x.u, t: '讀 第' + x.ch.zh + '章 ' + clip(unitName(x.u), 10) };
  return null;
}
function doStep(k) {
  if (k === 'rv') qzReview();
  else if (k === 'mem') { const p = pendUnit(); if (p) qzUnit(p.ch, p.u); }
  else goUnread();
}
function markRead(ch, u) {
  const k = unitKey(ch, u);
  if (readS[k]) return;
  readS[k] = today(); store.set('fi-read', JSON.stringify(readS)); logDay('r'); paintStBar(ch); paintStudy();
}
/* 一次 10 題:還沒記住的、這一輪還沒出過的;都記住了就整份再出一次 */
const QZ_N = 10;
function qzPool(pool, title, o, seen) {
  seen = seen || new Set(); pool = uq(pool);
  let ids = pool.filter(id => !known(id) && !seen.has(id)).slice(0, QZ_N);
  if (!ids.length && !seen.size) ids = pool.slice();
  qzStart(ids, title, o.ch);
  if (!ids.length) return;
  ids.forEach(id => seen.add(id));
  Object.assign(Q, { pool, seen, u: o.u || null, kind: o.kind || 'm' });
  qzPaint();
}
const qzRest = () => Q.pool ? Q.pool.filter(id => !known(id) && !Q.seen.has(id)).length : 0;
function qzUnit(ch, u) { qzPool(unitIds(ch, u), '第' + ch.zh + '章 ' + unitName(u), { u }); }
function mzChapter(ch) { qzPool(readUnits(ch).flatMap(u => unitIds(ch, u)), '第' + ch.zh + '章 ' + ch.title, { ch, kind: 'm' }); }
/* 每個大項結尾:讀完直接背這一段,或接下一段 */
function paintUnEnd(ch) {
  const us = readUnits(ch);
  us.forEach((u, i) => {
    if (u.tagName !== 'DETAILS') return;
    let b = u.querySelector(':scope > .unEnd');
    if (!b) { b = document.createElement('div'); b.className = 'unEnd'; b.dataset.i = i; u.appendChild(b); }
    const ids = unitIds(ch, u), j = ids.filter(isJ).length, ok = ids.filter(known).length, nx = us[i + 1];
    b.innerHTML = '<span>' + (ok && ok === ids.length ? '✓ 這一大項都記得了' : '這一大項讀完了') + '</span>' +
      (ids.length ? '<button type="button" class="m" data-u="mem">背這一大項 <small>' + [j ? '判定 ' + j : '', ids.length - j ? '數值 ' + (ids.length - j) : ''].filter(Boolean).join(' · ') + (ok ? ',記得 ' + ok : '') + '</small></button>' : '') +
      (nx ? '<button type="button" data-u="nx">下一大項:' + esc(clip(unitName(nx), 12)) + ' ›</button>' : '');
  });
}
document.getElementById('chapters').addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('.unEnd button');
  if (!b) return;
  const ch = chOf(b), us = readUnits(ch), i = +b.closest('.unEnd').dataset.i, act = b.dataset.u;
  markRead(ch, us[i]);
  if (act === 'mem') qzUnit(ch, us[i]); else goUnit(ch, us[i + 1]);
});
/* ── 背數值:題目 = 條文中標了數值的句子,數值挖空;答案就是原文 ── */
function qzIds(ch) {
  if (!ch.rendered) renderChapter(ch);
  return ch._qz || (ch._qz = [...document.querySelectorAll('#ch' + CSS.escape(ch.id) + ' .chapBody [id] > .tx')]
    .filter(x => x.querySelector('.nv') && /^x/.test(x.parentElement.id)).map(x => x.parentElement.id));
}
const qzEl = document.getElementById('quiz');
let Q = null;           // {title, ids, i, res:{id:1|0|null}, ch}
function qzStart(ids, title, ch) {
  if (!ids.length) { toast('沒有可以練習的題目', [], 3000); return; }
  Q = { title, ids, i: 0, res: {}, ch: ch || null, j: isJ(ids[0]) };
  dlgShow(qzEl, true); qzPaint();
}
/* ── 背判定:每一段「判定方法」是一張卡(共 834 段)。題目 = 所在項目(可看檢查方法當提示);答案 = 判定方法原文。紀錄鍵為 'j'+節點id ── */
const isJ = k => k.charAt(0) === 'j';
const keyEl = k => document.getElementById(isJ(k) ? k.slice(1) : k);
function jIds(ch) {
  if (!ch.rendered) renderChapter(ch);
  return ch._jq || (ch._jq = [...document.querySelectorAll('#ch' + CSS.escape(ch.id) + ' .chapBody .kwblock.kwj > .kwline[id]')].map(e => 'j' + e.id));
}
const allIds = ch => qzIds(ch).concat(jIds(ch));
let jFull = store.get('fi-jfull') === '1';                 // 判定題的難度:填空(預設)/整句遮住
function jzChapter(ch) { qzPool(jIds(ch), '第' + ch.zh + '章 ' + ch.title + ' · 判定', { ch, kind: 'j' }); }
function jzNew() {                        // 依條文順序,一次 10 段還沒背過的
  const all = uq(chapters.flatMap(jIds)), fresh = all.filter(id => !qz[rk(id)]);
  qzStart((fresh.length ? fresh : all.filter(id => !known(id))).slice(0, 10), fresh.length ? '背新的判定基準' : '判定基準:還沒記住的');
}
/* ── 判定填空:在原文句子裡把「合格的標準」挖空,主詞與條件留著,看得出在問什麼。只遮字,不改字 ── */
const CZ_NUM = /[±≧≦]?(?:\d[\d.]*\s*(?:至|~|～)\s*)?(?:\d[\d.,•\/]*|[一二三四五六七八九十百千兩]+(?:點[一二三四五六七八九]+|•[一二三四五六七八九]+|分之[一二三四五六七八九十]+)?)\s*(?:kgf\s*[\/／]\s*(?:cm|㎝)\s*[2²]|l\s*[\/／]\s*min(?:\s*m2)?|MPa|Mpa|MΩ|Ω|mm|cm|㎝|公分|公尺|公厘|公斤|公升|公克|平方公尺|立方公尺|分鐘|分貝|秒鐘?|小時|勒克斯|lx|℃|°C|度|%|％|伏特|Hz|kg|V|A|倍|次|支|個|具|條|把|層|處|年|月|日|g|m)(?:\s*(?:以上|以下|以內|未滿|之間|範圍內))?/g;
const CZ_NEG = /應無|應沒有|應未(?!滿|達|能|警戒)有?|不得有|不應有|沒有|有無|(?<!有)無(?![法線])|未(?!滿|達|能|警戒|設)/;
const CZ_POS = /(?:應不得|應不能|應不可|不得|不應|不可|(?<![對感相供效反因適])應(?!答|變|急))(?:均|皆|分別|僅|同時|再|需|須)?(?:能夠|能|可)?|(?<!必)須|必須|(?<![功性機效])(?:能夠|能|可)(?![燃能性力撓動])/;
const CZ_END = /(?:(?:正常|確實|動作|相)?不?(?:正常|正確|確實|牢固|牢靠|良好|明確|適當|相符|符合|亮燈|鳴動|停止|動作|閉合|開啟|解除|充足|足夠|完好|連接)|保持.{1,14}|切換成?.{2,8}|加封條|確實.{2,9}|(?<=均)符合.{2,})$/;
function czRanges(s) {
  const out = [], add = (a, b) => {
    while (a < b && /[\s、,，]/.test(s[a])) a++;
    while (b > a && /[\s、,，]/.test(s[b - 1])) b--;
    if (b > a && !out.some(r => a < r[1] && b > r[0])) out.push([a, b]);
  };
  const nums = (a, b) => { let n = 0, m; CZ_NUM.lastIndex = a; while ((m = CZ_NUM.exec(s)) && m.index < b) { add(m.index, Math.min(b, m.index + m[0].length)); n++; } return n; };
  /* 並列的東西(變形、損傷及腐蝕)逐個挖空;句尾的「等情形」留著 */
  const list = (a, b) => {
    const ob = s.slice(a, b).match(/^(?:造成)?(?:檢查上?(?:及|或)使用上|通行(?:或|及)避難上)之障礙/);
    if (ob) { add(a, a + ob[0].length); return; }
    const t = s.slice(a, b), tail = t.match(/(?:等)?(?:之|的)?(?:情形|情況|現象|痕跡|處所|部分|情事|狀況|狀態)?$/)[0];
    const e = b - (tail.length < t.length ? tail.length : 0), seg = s.slice(a, e).split(/(、|以及|及|或|與|和)/);
    let p = a;
    seg.forEach((x, i) => {
      if (!(i % 2)) { const k = x.match(/^.*應(?:無|能|可)?/) || (i ? null : x.match(/^有(?!效)/)); add(p + (k ? k[0].length : 0), p + x.length); }
      p += x.length;
    });
  };
  const core = (a, b) => {
    let t = s.slice(a, b), m = t.match(/^(?:設置於|設置在|裝設於|設於|裝置於|位於|確保在|保持在|維持在|符合|依照|按照|依|於|在|為|與|以|由|將|設有|備有|設置|標示|有(?!效))/);
    if (m && t.length - m[0].length >= 2) { a += m[0].length; t = s.slice(a, b); }
    if (/^(?:下列|此限|當)/.test(t)) return;
    if (t.length > 8) {                     // 太長就多留一點線索:「固定放置於___」「採取___」
      const h = t.match(/^(?:.{2,8}?(?:於|在|與)(?!.{0,2}$)|採取|設在|貼有|裝設有|保持|確保|得到|具有|具|維持|使用|指示)/);
      if (h && t.length - h[0].length >= 3 && !(m && h[0] === '使用')) { a += h[0].length; t = s.slice(a, b); }
    }
    const tl = t.match(/(?:之位置|之處所|之狀態|的狀態|之情形|等)$/);
    if (tl && t.length - tl[0].length >= 3) b -= tl[0].length;
    if (b - a <= 14) add(a, b); else list(a, b);
  };
  /* 切成子句;括號裡的補充說明不挖 */
  const cl = [];
  let depth = 0, st = 0, sen = 0;
  const cut = i => { if (i > st) cl.push({ a: st, b: i, sen, end: s[i] }); st = i + 1; };
  for (let i = 0; i <= s.length; i++) {
    const c = s[i];
    if (c === '（' || c === '(') { if (!depth) cut(i); depth++; }
    else if ((c === '）' || c === ')') && depth) { if (!--depth) st = i + 1; }
    else if (!depth && (c === undefined || /[，。；;：:！且]/.test(c))) { cut(i); if (c !== '，' && c !== '且') sen++; }
  }
  cl.forEach((c, i) => {
    const { a, b } = c, t = s.slice(a, b), hard = /應|不得|須/.test(t);
    if (/不在此限/.test(t) || !hard && /(?:者|時|前|後|情況下)$/.test(t)) return;                                   // 條件句留著當線索
    if (!hard && (!i || cl[i - 1].sen !== c.sen) && /[，（(]/.test(c.end || '') && cl.slice(i + 1).some(x => x.sen === c.sen && /應|不得|須/.test(s.slice(x.a, x.b)))) return;      // 句首的主詞
    const P = t.match(CZ_POS), N = t.match(CZ_NEG);
    if (N && (!P || N.index <= P.index + P[0].length)) { list(a + N.index + N[0].length, b); return; }
    if (P) { const k = a + P.index + P[0].length; if (!nums(k, b)) core(k, b); return; }
    if (nums(a, b)) return;
    const y = t.match(/(依據|依照|準用|依|在|達)(.{2,}?)(?:設置|裝設配置|裝設|判定之?|確認之?|設定|動作|閉合|解除|範圍內|以上)?$/);
    if (y) { add(a + y.index + y[1].length, a + y.index + y[1].length + y[2].length); return; }
    const q = t.match(CZ_END);
    if (q && (q.index || i)) add(a + q.index, b);
  });
  const f = s.match(/(?:ｑ\s*=|Ｌ\s*×Ｃｑ)[^：]*?∆ｔ(?=ｑ：)/);                                                                        // 排放水量的計算公式
  if (f) add(f.index, f.index + f[0].length);
  return out.sort((x, y) => x[0] - y[0]);
}
/* 一張判定卡 = 題目(檢查什麼)+ 怎麼查(檢查方法原文)+ 判定原文挖空 */
const txOf = n => { const t = n.querySelector(':scope > .tx'); return t ? t.textContent.trim() : ''; };
function jWhere(el) {                     // 所在項目的全名(不截短、去掉編號):[外觀檢查, 啟動裝置, 直接操作部]
  const sec = el.closest('section.chap'), a = [];
  for (let p = el.parentElement; p && p !== sec; p = p.parentElement) {
    const h = p.classList.contains('lvl') ? p.previousElementSibling : p.tagName === 'DETAILS' && p.classList.contains('l1') ? p.querySelector('summary') : null;
    if (!h || h.classList.contains('kwline')) continue;
    a.unshift(clip((h.tagName === 'SUMMARY' ? h.textContent.trim().replace(/^[一二三四五六七八九十]+、/, '') : txOf(h)).replace(/[。：:]$/, ''), 34));
  }
  return a;
}
function jAsk(el) {
  const w = jWhere(el), it = w.slice(1);
  return it.length ? '檢查「<b>' + esc(it.join(' › ')) + '</b>」,怎樣才算合格?' : '做「<b>' + esc(w[0] || '這一段') + '</b>」時,怎樣才算合格?';
}
const kidN = lv => lv ? [...lv.children].filter(x => x.classList.contains('n')).map(n => ({ n, t: txOf(n), k: n.nextElementSibling && n.nextElementSibling.classList.contains('lvl') ? n.nextElementSibling : null })) : [];
const allTx = c => c.t + (c.k ? [...c.k.querySelectorAll('.n')].map(n => ' ' + (n.querySelector('.lab') || {}).textContent + txOf(n)).join('') : '');
/* 判定的「水量…」配到檢查方法的「水量…」:開頭同名才算同一個部位;回傳沒配到的檢查條目 */
function ckPair(jl, cl, out) {
  const cs = kidN(cl), used = new Set();
  kidN(jl).forEach(j => {
    let best = null, bn = 1;
    cs.forEach(c => {
      if (used.has(c)) return;
      let n = 0; while (n < j.t.length && n < c.t.length && j.t[n] === c.t[n]) n++;
      if (n > bn && !/^[應以確有無如將用]/.test(j.t)) { best = c; bn = n; }
    });
    if (!best) return;
    used.add(best);
    if (best.k && j.k) {
      const o2 = [], rest = ckPair(j.k, best.k, o2);
      out.push(...o2);
      if (rest.length) out.push({ n: j.n, ttl: true, t: rest.map(c => (o2.length ? c.n.querySelector('.lab').textContent : (c.n.querySelector('.lab') || {}).textContent) + allTx(c)).join(' ') });
      return;
    }
    const ttl = !!j.k, t = allTx(best);
    out.push({ n: j.n, ttl, t: ttl && t.length > j.t.length && t.startsWith(j.t) ? t.slice(j.t.length).trim() : t });
  });
  return cs.filter(c => !used.has(c));
}
function czWrap(tx, rs) {
  rs.slice().reverse().forEach(([s, e]) => {
    const w = document.createTreeWalker(tx, 4), g = document.createRange();
    let p = 0, n, ok = 0;
    while ((n = w.nextNode())) {
      const L = n.data.length;
      if (!(ok & 1) && s < p + L) { g.setStart(n, s - p); ok |= 1; }
      if ((ok & 1) && e <= p + L) { g.setEnd(n, e - p); ok |= 2; break; }
      p += L;
    }
    if (ok !== 3) return;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'qzB'; b.dataset.a = g.toString(); b.textContent = '?';
    b.style.minWidth = Math.max(2.6, Math.min(12, b.dataset.a.length * .95)) + 'em';
    g.deleteContents(); g.insertNode(b);
  });
  tx.querySelectorAll('a,span').forEach(x => { if (!x.textContent) x.remove(); });
}
/* 回傳要逐條翻的元素;沒有空格可挖的句子整句遮住,純標題照常顯示 */
function jFill(a) {
  const st = [];
  a.querySelectorAll('.n, .kwline.kwj, .rtwrap').forEach(n => {
    if (n.closest('.kwn')) return;
    if (n.classList.contains('rtwrap')) { n.classList.add('wh'); st.push(n); return; }
    const tx = n.querySelector(':scope > .tx'), s = tx ? tx.textContent : '';
    if (!s.trim()) return;
    const rs = czRanges(s), box = n.classList.contains('kwline') ? tx : n;
    if (rs.length) { czWrap(tx, rs); st.push(box); return; }
    const nx = n.nextElementSibling;
    if (nx && nx.classList.contains('lvl') && nx.querySelector('.n') || !/[。；]\s*$/.test(s) && s.trim().length <= 24) return;
    box.classList.add('wh'); st.push(box);
  });
  return st;
}
function jAnswer(el) {
  const kb = el.closest('.kwblock'), p = kb.previousElementSibling;
  return { a: cleanClone(kb), kc: p && p.classList.contains('kwc') ? cleanClone(p) : null };
}
function qzChapter(ch) { qzPool(qzIds(ch), '第' + ch.zh + '章 ' + ch.title + ' · 數值', { ch, kind: 'q' }); }
function qzRandom() {                     // 背新的:先出沒背過的,背完了才出還不熟的
  const all = uq(chapters.flatMap(qzIds)), fresh = all.filter(id => !qz[rk(id)]);
  qzStart((fresh.length ? shuf(fresh) : shuf(all.filter(id => !known(id))).concat(shuf(all.filter(known)))).slice(0, 20), fresh.length ? '背新的數值' : '隨機 20 題');
}
function qzReview() {                     // 今天要複習:不熟的優先,再來是到期的(越早到期越先)
  const ids = chapters.flatMap(allIds).filter(toReview);
  qzStart(shuf(ids.filter(weak)).concat(ids.filter(id => !weak(id)).sort((a, b) => dueOf(a) < dueOf(b) ? -1 : 1)), '複習');
}
const inDays = d => { const n = Math.round((new Date(d + 'T00:00:00') - new Date(today() + 'T00:00:00')) / 864e5); return n <= 0 ? '今天' : n === 1 ? '明天' : n + ' 天後'; };
function qzHere() {
  if (!document.body.classList.contains('atHome')) {
    const p = probeHere(), ch = p.r.sec && chapters.find(c => 'ch' + c.id === p.r.sec.id);
    if (ch) {                             // 正在讀的那一段
      const us = readUnits(ch), u = us.find(x => x.getBoundingClientRect().bottom > innerHeight * .3) || us[us.length - 1];
      if (unitIds(ch, u).length) { qzUnit(ch, u); return; }
      mzChapter(ch); return;
    }
  }
  const s = nextStep();
  if (s && s.k !== 'read') doStep(s.k); else jzNew();
}
function qzSrcHtml(el, blank) {          // 取該條的編號與內文;blank = 把數值換成空格按鈕
  const lab = el.querySelector(':scope > .lab'), chip = el.querySelector(':scope > .kwchip'), tx = el.querySelector(':scope > .tx').cloneNode(true);
  tx.querySelectorAll('a').forEach(a => a.replaceWith(...a.childNodes));
  const cond = v => v.classList.contains('cn') && v.nextSibling && /^(?:者|時)/.test(v.nextSibling.textContent);      // 「十八公斤以上者」「超過五支時」是條件,留著當線索
  const nvs = [...tx.querySelectorAll('.nv')], ans = nvs.filter(v => !cond(v));
  if (blank) (ans.length ? ans : nvs).forEach(v => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'qzB'; b.dataset.a = v.textContent; b.textContent = '?';
    b.style.minWidth = Math.max(2.6, Math.min(9, v.textContent.length * .62)) + 'em';
    v.replaceWith(b);
  });
  return (lab ? '<span class="lab">' + esc(lab.textContent) + '</span>' : '') + (chip ? '<span class="qzK">' + esc(chip.textContent) + '</span>' : '') + tx.innerHTML;
}
function qzPaint() {
  const body = qzEl.querySelector('.qzBody'), act = qzEl.querySelector('.qzAct'), n = Q.ids.length;
  qzEl.querySelector('.qzT').textContent = (Q.j ? '' : '') + Q.title;
  qzEl.querySelector('.qzBar i').style.width = (Math.min(Q.i, n) / n * 100) + '%';
  if (Q.i >= n) {                             // 練完:統計 + 不熟的題目連答案一起列出
    const v = Object.values(Q.res), ok = v.filter(x => x === 1).length, ng = Q.ids.filter(id => Q.res[id] === 0), sk = n - ok - ng.length;
    const rest = qzRest(), st = !Q.ch && !rest ? nextStep() : null;
    const nx = Q.ch && !rest && chapters.slice(chapters.indexOf(Q.ch) + 1).find(c => (Q.kind === 'm' ? allIds : Q.j ? jIds : qzIds)(c).length);
    qzEl.querySelector('.qzN').textContent = '練完了';
    body.innerHTML = '<div class="qzEnd"><div class="qzSum"><div class="o"><b>' + ok + '</b><span>記得</span></div><div class="n"><b>' + ng.length + '</b><span>不熟</span></div>' +
      (sk ? '<div><b>' + sk + '</b><span>跳過</span></div>' : '') + '</div>' +
      (ng.length ? '<h4>不熟的題目' + (Q.ids.some(id => !isJ(id)) ? '(數值題黃底是答案)' : '') + '</h4><ol>' + ng.map(id => { const el = keyEl(id); return '<li><small>第' + esc(chOf(el).zh) + '章 › ' + esc(jWhere(el).join(' › ')) + '</small><div>' + (isJ(id) ? jAnswer(el).a.outerHTML : qzSrcHtml(el, false)) + '</div></li>'; }).join('') + '</ol>'
        : '<p class="qzAll">' + (ok ? '全部都記得,很好!' : '') + '</p>') +
      (ok || ng.length ? '<p class="qzNext">' + (ok ? '記得的會在 1~30 天後再出現(記得越多次,隔越久);' : '') + (ng.length ? '不熟的明天再出;' : '') + '到時候總覽的「1 複習」會提醒你。</p>' : '') + '</div>';
    act.innerHTML = (ng.length ? '<button type="button" class="show" data-a="again">再練這 ' + ng.length + ' 題</button>' : '') +
      (rest ? '<button type="button" class="' + (ng.length ? 'sub' : 'show') + '" data-a="more">接著背,還有 ' + rest + ' 題 ›</button>' : '') +
      (st ? '<button type="button" class="' + (ng.length ? 'sub' : 'show') + '" data-a="step" data-k="' + st.k + '">下一步:' + esc(st.t) + ' ›</button>' : '') +
      (nx ? '<button type="button" class="' + (ng.length ? 'sub' : 'show') + '" data-a="next" data-ch="' + esc(nx.id) + '">下一章:第' + esc(nx.zh) + '章 ' + esc(nx.title) + ' ›</button>' : '') +
      (Q.ch && useCk ? '<button type="button" class="sub" data-a="guide">逐頁查核本章</button>' : '') +
      '<button type="button" class="sub" data-a="close">關閉</button>';
    qzEl.querySelector('.qzKey').hidden = true;
    paintStudy();
    return;
  }
  const id = Q.ids[Q.i], el = keyEl(id), ch = chOf(el), r = qz[rk(id)];
  if (isJ(id)) {
    const { a, kc } = jAnswer(el);
    qzEl.querySelector('.qzN').textContent = '第 ' + (Q.i + 1) + ' / ' + n + ' 段';
    const prs = [];
    if (kc && !jFull) {                       // 檢查方法拆到各部位旁邊;配不到的留在上面整塊顯示
      const left = ckPair(a.querySelector(':scope > .lvl'), kc.querySelector(':scope > .lvl'), prs);
      if (prs.length) kidN(kc.querySelector(':scope > .lvl')).forEach(c => { if (!left.includes(c) && !left.some(x => x.n === c.n)) { if (c.k) c.k.remove(); c.n.remove(); } });
    }
    const kt = kc ? [...kc.querySelectorAll('.tx')].map(x => x.textContent.trim()).join('') : '';
    body.innerHTML = '<div class="qzP">第' + esc(ch.zh) + '章 ' + esc(ch.title) + ' · ' + esc(jWhere(el)[0] || '') + '</div>' +
      '<div class="qzJQ">' + jAsk(el) + '</div>' + smKin(id) +
      '<div class="qzTl">' + (jFull ? '' : '<span>把空格裡的合格標準想出來</span><button type="button" data-a="hint">給首字</button>') + '<button type="button" data-a="full">' + (jFull ? '換成填空(較好記)' : '整句遮住(較難)') + '</button></div>' +
      (kt ? '<details class="qzHint"' + (!jFull && kt.length <= 220 ? ' open' : '') + '><summary>怎麼查(檢查方法)</summary></details>' : '') +
      '<div class="qzJA"><div class="qzCover">先在心裡說一遍,再按「看答案」</div></div>' +
      (r ? '<div class="qzLast">上次:' + (r[2] ? '記得' : '<b>不熟</b>') + '(記得 ' + r[0] + ' 次、不熟 ' + r[1] + ' 次)</div>' : '<div class="qzLast">第一次背這段</div>');
    if (kt) body.querySelector('.qzHint').appendChild(kc);
    body.querySelector('.qzJA').appendChild(a);
    /* 有 2 條以上子項(A、B、C…)時一條一條翻,邊想邊對;開頭那行若本身有文字也算一條 */
    const ht = a.querySelector(':scope > .kwline > .tx'), ls = [...a.querySelectorAll('.n')];
    if (jFull) Q.stp = ls.length >= 2 ? (ht && ht.textContent.trim() ? [ht] : []).concat(ls) : null;
    else {
      Q.stp = jFill(a);
      body.querySelector('.qzJA').classList.add('fill');
      prs.forEach(p => { const d = document.createElement('div'); d.className = 'qzCk'; d.innerHTML = '<b>怎麼查</b>' + esc(p.t); if (p.ttl) p.n.after(d); else p.n.before(d); });
      if (!Q.stp.length) Q.stp = null;
    }
    if (Q.stp) { body.querySelector('.qzJA').classList.add('stp'); Q.stp.forEach((x, i) => { x.classList.add('qh'); x.dataset.qs = i; }); }
    qzEl.querySelector('.qzKey').hidden = false;
    qzAct(false); body.scrollTop = 0;
    return;
  }
  qzEl.querySelector('.qzN').textContent = '第 ' + (Q.i + 1) + ' / ' + n + ' 題';
  body.innerHTML = '<div class="qzP">第' + esc(ch.zh) + '章 ' + esc(ch.title) + ' · ' + esc(jWhere(el)[0] || '') + '</div>' +
    (jWhere(el).length > 1 ? '<div class="qzJQ">「<b>' + esc(jWhere(el).slice(1).join(' › ')) + '</b>」規定的數值是多少?</div>' : '') + smKin(id) + '<div class="qzQ">' + qzSrcHtml(el, true) + '</div>' +
    (r ? '<div class="qzLast">上次:' + (r[2] ? '記得' : '<b>不熟</b>') + '(記得 ' + r[0] + ' 次、不熟 ' + r[1] + ' 次)</div>' : '<div class="qzLast">第一次背這題</div>');
  qzEl.querySelector('.qzKey').hidden = false;
  qzAct(false);
  body.scrollTop = 0;
}
function qzAct(shown) {
  const st = !shown && Q.stp && Q.ids[Q.i] && isJ(Q.ids[Q.i]), m = st ? Q.stp.length : 0, k = st ? Q.stp.filter(x => !x.classList.contains('qh')).length : 0;
  if (st) Q.stp.forEach((x, i, l) => x.classList.toggle('now', m > 1 && x.classList.contains('qh') && !l.slice(0, i).some(y => y.classList.contains('qh'))));
  qzEl.querySelector('.qzAct').innerHTML = (Q.i ? '<button type="button" class="sub" data-a="prev" aria-label="上一題">←</button>' : '') +
    (shown ? '<button type="button" class="ng" data-a="ng">✗ 不熟</button><button type="button" class="ok" data-a="ok">✓ 記得</button><button type="button" class="sub" data-a="src">看條文</button>'
      : st && m > 1 ? '<button type="button" class="show" data-a="show">' + (jFull ? '翻下一條' : '看這一條答案') + ' <small>' + k + ' / ' + m + '</small></button><button type="button" class="sub" data-a="all">全部翻開</button><button type="button" class="sub" data-a="skip">跳過</button>'
           : '<button type="button" class="show" data-a="show">看答案</button><button type="button" class="sub" data-a="skip">跳過</button>');
}
const openB = b => { b.textContent = b.dataset.a; b.classList.remove('hn'); b.classList.add('on'); };
/* step=true:逐條模式時只翻下一條(翻到最後一條才算看完答案);否則全部顯示 */
function qzShow(step, upto) {
  const jA = qzEl.querySelector('.qzJA.stp');
  if (step && jA) {
    const hid = [...jA.querySelectorAll('.qh')], n = upto == null ? 0 : hid.findIndex(x => +x.dataset.qs >= upto);
    hid.slice(0, n < 0 ? hid.length : n + 1).forEach(x => { x.classList.remove('qh', 'now'); x.querySelectorAll('.qzB').forEach(openB); });
    if (jA.querySelector('.qh')) { qzAct(false); const nx = jA.querySelector('.qh'); nx.scrollIntoView({ block: 'nearest' }); return; }
  }
  qzEl.querySelectorAll('.qzB').forEach(openB);
  qzEl.querySelectorAll('.qzJA').forEach(x => { x.classList.add('on'); x.querySelectorAll('.qh').forEach(y => y.classList.remove('qh', 'now')); });
  qzAct(true);
}
function qzMark(v) {
  const id = Q.ids[Q.i];
  qzRec(id, v);
  Q.res[id] = v ? 1 : 0; Q.i++; qzPaint(); paintStudy();
  (KIN[rk(id)] ? [rk(id)].concat(KIN[rk(id)]) : []).forEach(k => { const c = chOf(keyEl(k)); if (c) paintStBar(c); });
  const ch = chOf(keyEl(id)); if (ch) paintStBar(ch);
}
qzEl.addEventListener('click', e => {
  const jb = e.target.closest('.qzJA .qzB');
  if (jb) {                                   // 判定填空:點一格開一格,一條的空格都開了就算看完這條
    if (jb.classList.contains('on')) return;
    openB(jb);
    const row = jb.closest('.qh');
    if (row && !row.querySelector('.qzB:not(.on)')) row.classList.remove('qh', 'now');
    if (qzEl.querySelector('.qzJA .qh')) qzAct(false); else qzShow();
    return;
  }
  const jA = e.target.closest('.qzJA:not(.on)');
  if (jA) { const h = e.target.closest('.qh'); jA.classList.contains('stp') ? qzShow(true, h ? +h.dataset.qs : null) : qzShow(); return; }
  const blank = e.target.closest('.qzB');
  if (blank) { blank.textContent = blank.dataset.a; blank.classList.add('on'); if (!qzEl.querySelector('.qzB:not(.on)')) qzAct(true); return; }
  const b = e.target.closest('button[data-a]');
  if (!b || !Q) return;
  const a = b.dataset.a;
  if (a === 'close') { dlgShow(qzEl, false); paintStudy(); }
  else if (a === 'show') qzShow(true);
  else if (a === 'all') qzShow();
  else if (a === 'hint') { qzEl.querySelectorAll('.qzJA .qzB:not(.on)').forEach(x => { x.textContent = x.dataset.a.trim().charAt(0) + '…'; x.classList.add('hn'); }); }
  else if (a === 'full') { jFull = !jFull; store.set('fi-jfull', jFull ? '1' : '0'); qzPaint(); }
  else if (a === 'ok' || a === 'ng') qzMark(a === 'ok');
  else if (a === 'skip') { Q.res[Q.ids[Q.i]] = null; Q.i++; qzPaint(); }
  else if (a === 'prev') { Q.i--; qzPaint(); }
  else if (a === 'again') {
    const { pool, seen, u, kind } = Q;
    qzStart(Q.ids.filter(id => Q.res[id] === 0), Q.title.replace(/\(再練\)$/, '') + '(再練)', Q.ch);
    Object.assign(Q, { pool, seen, u, kind });
  }
  else if (a === 'more') qzPool(Q.pool, Q.title.replace(/\(再練\)$/, ''), { ch: Q.ch, u: Q.u, kind: Q.kind }, Q.seen);
  else if (a === 'step') { dlgShow(qzEl, false); doStep(b.dataset.k); }
  else if (a === 'next') (Q.kind === 'm' ? mzChapter : Q.j ? jzChapter : qzChapter)(chapters.find(c => c.id === b.dataset.ch));
  else if (a === 'guide') { dlgShow(qzEl, false); startGuide(Q.ch); }
  else if (a === 'src') {
    const el = keyEl(Q.ids[Q.i]);
    dlgShow(qzEl, false);
    jumpTo(chOf(el), el.id);
    toast('這是該題在條文中的位置', [{ t: '回到題目', pri: true, fn: () => { dlgShow(qzEl, true); qzShow(); } }], 12000);
  }
});
document.addEventListener('keydown', e => {
  if (!qzEl.classList.contains('show') || !Q || e.ctrlKey || e.metaKey || e.altKey) return;
  const shown = !!qzEl.querySelector('[data-a="ok"]'), k = e.key;
  if ((k === ' ' || k === 'Enter') && qzEl.querySelector('[data-a="show"]')) { e.preventDefault(); qzShow(true); }
  else if (shown && (k === '1' || k === '2')) { e.preventDefault(); qzMark(k === '1'); }
  else if (k === 'ArrowLeft' && Q.i > 0 && Q.i < Q.ids.length) { e.preventDefault(); Q.i--; qzPaint(); }
  else if (k === 'ArrowRight' && Q.i < Q.ids.length && !shown) { e.preventDefault(); Q.res[Q.ids[Q.i]] = null; Q.i++; qzPaint(); }
}, true);
/* ── 遮數值閱讀:條文中的規定值先遮住,點一下才顯示 ── */
function setNvHide(m, quiet) {
  hideM = typeof m === 'boolean' ? (m ? 1 : 0) : (m | 0) % 3; nvHide = hideM === 1; store.set('fi-nvhide', String(hideM));
  document.body.classList.toggle('nvHide', hideM === 1);
  document.body.classList.toggle('jdHide', hideM === 2);
  document.querySelectorAll('.nv.nvOn').forEach(x => x.classList.remove('nvOn'));
  document.querySelectorAll('#chapters .jdOn').forEach(x => x.classList.remove('jdOn'));
  document.querySelectorAll('#chapters .jdMk').forEach(x => x.remove());
  const nb = document.getElementById('nvBtn');
  nb.setAttribute('aria-pressed', hideM > 0); nb.querySelector('.lb').textContent = hideM ? '遮:' + HM[hideM] : '遮答案';
  nb.title = '讀條文時遮住答案:按一下依序切換 不遮 → 遮數值 → 遮判定方法(快捷鍵 H)';
  chapters.forEach(c => { if (c.rendered) paintStBar(c); });
  if (document.getElementById('ovStudy')) paintStudy(true);
  if (!quiet) toast(['已全部顯示', '條文中的數值已遮住,先想再點一下看答案', '判定方法已遮住:先看檢查方法想想看,點一下判定方法顯示,再標記記得或不熟'][hideM], [], 3500);
}
document.addEventListener('click', e => {
  if (!hideM || !e.target.closest || e.target.closest('.smT,.smD')) return;
  if (hideM === 1) {
    const v = e.target.closest('#chapters .nv');
    if (!v) return;
    e.preventDefault(); e.stopPropagation();
    v.classList.toggle('nvOn');
    return;
  }
  const kb = e.target.closest('#chapters .kwblock.kwj:not(.jdOn)');
  if (!kb) return;
  e.preventDefault(); e.stopPropagation();
  jdOpen(kb);
}, true);
/* 遮判定時點開一段:顯示原文,下面附「記得 / 不熟」,記錄跟背判定是同一份 */
function jdOpen(kb) {
  kb.classList.add('jdOn');
  const ln = kb.querySelector(':scope > .kwline[id]');
  if (!ln) return;
  const id = 'j' + ln.id, r = qz[rk(id)], m = document.createElement('div');
  m.className = 'jdMk';
  m.innerHTML = '<span>' + (r ? '上次' + (r[2] ? '記得' : '<b>不熟</b>') : '想得起來嗎?') + '</span><button type="button" class="ng" data-v="0">✗ 不熟</button><button type="button" class="ok" data-v="1">✓ 記得</button><button type="button" class="hd" data-v="h" title="再遮起來">遮</button>';
  m.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    e.stopPropagation();
    if (b.dataset.v === 'h') { kb.classList.remove('jdOn'); m.remove(); return; }
    const v = b.dataset.v === '1', q = qzRec(id, v);
    m.classList.add('done', v ? 'isOk' : 'isNg');
    m.innerHTML = '<span>' + (v ? '✓ 記得,' + inDays(q[5]) + '再複習' : '✗ 不熟,已加入不熟清單,明天再複習') + '</span>';
    const ch = chOf(ln); if (ch) paintStBar(ch);
    paintStudy();
  });
  kb.appendChild(m);
}
/* ── 章首讀書列 ── */
function paintStBar(ch) {
  paintUnEnd(ch);
  const bar = document.querySelector('#ch' + CSS.escape(ch.id) + ' .stBar');
  if (!bar) return;
  const { n, r } = readStat(ch), ids = qzIds(ch), ok = ids.filter(known).length, js = jIds(ch), jo = js.filter(known).length;
  bar.innerHTML = '<span class="stR"><b>' + (r >= n ? '✓ 已讀完' : '已讀') + '</b>' + (r >= n ? '' : n > 1 ? r + ' / ' + n + ' 大項' : '未讀到結尾') +
    '<i class="m"><i style="width:' + (r / n * 100).toFixed(0) + '%"></i></i></span>' +
    (js.length ? '<button type="button" data-a="jz" title="本章判定共 ' + js.length + ' 段,記得 ' + jo + ' 段">背判定 <small>' + (jo ? jo + '/' : '') + js.length + ' 段</small></button>' : '') +
    (ids.length ? '<button type="button" data-a="qz" title="本章數值共 ' + ids.length + ' 題,記得 ' + ok + ' 題">背數值 <small>' + (ok ? ok + '/' : '') + ids.length + ' 題</small></button>' : '');
}
document.getElementById('chapters').addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('.stBar button');
  if (!b) return;
  const ch = chOf(b);
  if (b.dataset.a === 'qz') qzChapter(ch); else if (b.dataset.a === 'jz') jzChapter(ch); else nextHide();
});
/* ── 首頁「讀書」面板與卡片上的進度 ── */
/* 側欄每章:底線 = 判定+數值記得的比例;右側標不熟題數或已讀完 */
function paintToc() {
  for (const ch of chapters) {
    const t = document.querySelector('#toc .t[data-ch="' + CSS.escape(ch.id) + '"]');
    if (!t) continue;
    const ids = allIds(ch), ok = ids.filter(known).length, ng = ids.filter(weak).length, s = readStat(ch);
    let p = t.querySelector('.tp');
    if (!p) { p = document.createElement('span'); p.className = 'tp'; t.appendChild(p); }
    t.style.setProperty('--p', ids.length ? (ok / ids.length * 100).toFixed(1) + '%' : '0%');
    p.className = 'tp' + (ng ? ' ng' : s.r >= s.n ? ' ok' : '');
    p.textContent = ng ? '不熟 ' + ng : s.r >= s.n ? '✓' : '';
    t.title = '已讀 ' + s.r + '/' + s.n + ' · 記得 ' + ok + '/' + ids.length + (ng ? ' · 不熟 ' + ng : '');
  }
}
let stTot = [];
function paintStudy(light) {
  paintToc();
  const box = document.getElementById('ovStudy');
  if (!box) return;
  let done = 0;
  for (const ch of chapters) {
    const s = readStat(ch); if (s.r >= s.n) done++;
    if (light) continue;
    const row = document.querySelector('.ovRw[data-ch="' + ch.id + '"]');
    if (!row) continue;
    const ids = qzIds(ch), js = jIds(ch), ng = ids.filter(weak).length + js.filter(weak).length, sm = ch._sm;
    row.querySelector('.ovSt').innerHTML = ng ? '不熟 ' + ng : '';
    row.querySelector('.rwN').title = '看第' + ch.zh + '章的條文(' + statText(ch) + ')\n已讀 ' + s.r + '/' + s.n + ' 大項 · 判定記得 ' + js.filter(known).length + '/' + js.length + ' 段 · 數值記得 ' + ids.filter(known).length + '/' + ids.length + ' 題' +
      (sm && sm.n && sm.same / sm.n >= .15 ? '\n判定 ' + sm.n + ' 段裡,有 ' + sm.same + ' 段前面的章已經出現過' : '');
  }
  const J = uq(chapters.flatMap(jIds)), N = uq(chapters.flatMap(qzIds)), qg = J.concat(N).filter(weak).length;
  stTot = [['讀完', done, 28, '章'], ['判定記得', J.filter(known).length, J.length, '段'], ['數值記得', N.filter(known).length, N.length, '題']];
  box.innerHTML = '<div class="stH"><b>讀書</b><span></span></div><div class="ocSteps stSteps"></div><div class="stToday"></div>' +
    '<div class="stMore"><span>單獨練習</span>' +
    '<button type="button" data-st="jz" title="不管讀到哪裡,依條文順序一次 10 段;好幾章共用的同一段只算一次">背判定</button>' +
    '<button type="button" data-st="qz" title="打散順序,一次 20 題">背數值</button>' +
    '<button type="button" data-st="tp" title="放水壓力、放水量、音量、時間…各章放在一起比">同類數字比一比</button>' +
    (qg ? '<button type="button" class="stWk" data-st="wk" title="按過「不熟」、還沒答對的,依章列出來附原文">不熟清單 ' + qg + '</button>' : '') + '</div>';
  const u = document.getElementById('ovUse');
  if (u) u.innerHTML = useCk ? '用不到查核時可以先藏起來,紀錄會保留。<button type="button" data-use="0">隱藏查核工具</button>'
    : '查核工具(逐條勾合格/不合格、查核報告)目前藏起來了,紀錄還在。<button type="button" data-use="1">顯示查核工具</button>';
}

/* ── 不熟清單:所有按過「不熟」且還沒答對的判定、數值,依章排列附原文答案;可整份再練或列印帶著看 ── */
const wkEl = document.getElementById('weakL');
let wkMask = false;
function openWeak(y) {
  const ord = (a, b) => keyEl(a).compareDocumentPosition(keyEl(b)) & 4 ? -1 : 1;      // 依條文先後
  const once = new Set(uq(chapters.flatMap(allIds))), by = chapters.map(ch => ({ ch, ids: allIds(ch).filter(id => once.has(id) && weak(id)).sort(ord) })).filter(g => g.ids.length), n = by.reduce((s, g) => s + g.ids.length, 0);
  wkEl.querySelector('.wkN').textContent = n ? '共 ' + n + ' 題' : '';
  wkEl.classList.toggle('mask', wkMask);
  wkEl.querySelector('[data-a="mask"]').textContent = wkMask ? '顯示答案' : '遮答案';
  wkEl.querySelector('[data-a="mask"]').setAttribute('aria-pressed', wkMask);
  ['all', 'mask', 'print'].forEach(a => wkEl.querySelector('[data-a="' + a + '"]').disabled = !n);
  const body = wkEl.querySelector('.wkBody');
  body.innerHTML = n ? '<p class="wkTip">背數值、背判定時按「✗ 不熟」的題目都在這裡;之後答對一次就會從清單移除。' + (wkMask ? '答案已遮住,點一下顯示。' : '') + '</p>' : '<p class="wkTip">目前沒有不熟的題目。背數值、背判定時按「✗ 不熟」的會列在這裡。</p>';
  by.forEach(g => {
    const sec = document.createElement('section');
    sec.innerHTML = '<h4>第' + esc(g.ch.zh) + '章 ' + esc(g.ch.title) + '<small>' + g.ids.length + ' 題</small></h4><ol></ol>';
    const ol = sec.querySelector('ol');
    g.ids.forEach(id => {
      const el = keyEl(id), li = document.createElement('li');
      li.innerHTML = '<div class="wkP"><span class="wkK">' + (isJ(id) ? '判定' : '數值') + '</span>' + esc(pathOf(el)) + '<button type="button" class="wkGo" data-id="' + esc(el.id) + '">看條文</button></div><div class="wkA"></div>';
      const box = li.querySelector('.wkA');
      if (isJ(id)) box.appendChild(jAnswer(el).a); else box.innerHTML = qzSrcHtml(el, false);
      ol.appendChild(li);
    });
    body.appendChild(sec);
  });
  dlgShow(wkEl, true);
  body.scrollTop = y || 0;
}
wkEl.addEventListener('click', e => {
  const li = wkEl.classList.contains('mask') && e.target.closest('.wkBody li');
  if (li && !e.target.closest('button')) { li.classList.toggle('open'); return; }
  const b = e.target.closest('button');
  if (!b) return;
  const a = b.dataset.a;
  if (a === 'close') dlgShow(wkEl, false);
  else if (a === 'mask') { wkMask = !wkMask; openWeak(wkEl.querySelector('.wkBody').scrollTop); }
  else if (a === 'all') { dlgShow(wkEl, false); qzStart(uq(chapters.flatMap(allIds)).filter(weak), '不熟清單'); }
  else if (a === 'print') { document.body.classList.add('wk-print'); setTimeout(() => window.print(), 60); }
  else if (b.classList.contains('wkGo')) {
    const el = document.getElementById(b.dataset.id), y = wkEl.querySelector('.wkBody').scrollTop;
    dlgShow(wkEl, false); jumpTo(chOf(el), el.id);
    toast('這是該題在條文中的位置', [{ t: '回到不熟清單', pri: true, fn: () => openWeak(y) }], 12000);
  }
});
window.addEventListener('afterprint', () => document.body.classList.remove('wk-print'));
function resetStudy() {
  const prev = { r: readS, q: qz };
  readS = {}; qz = {}; store.set('fi-read', '{}'); saveQz();
  chapters.forEach(c => { if (c.rendered) paintStBar(c); }); paintStudy();
  toast('已重設檢修基準的讀書紀錄(測試報告書的不受影響)', [{ t: '復原', pri: true, fn: () => { readS = prev.r; qz = prev.q; store.set('fi-read', JSON.stringify(readS)); saveQz(); chapters.forEach(c => { if (c.rendered) paintStBar(c); }); paintStudy(); } }], 10000);
}
document.getElementById('overview').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  const st = b.dataset.st;
  if (b.dataset.use) { e.stopPropagation(); setUse(b.dataset.use === '1'); }
  else if (st) {
    e.stopPropagation();
    if (st === 'read' || st === 'mem') doStep(st); else if (st === 'qz') qzRandom(); else if (st === 'jz') jzNew(); else if (st === 'wk') openWeak(); else if (st === 'rv') qzReview(); else if (st === 'nv') nextHide(); else if (st === 'reset') resetStudy();
  }
}, true);
document.getElementById('qzBtn').onclick = qzHere;
/* ── 逐頁查核的記憶模式「遮答案」:關 → 只遮判定裡的數值 → 整條判定都遮住;先想,再點一下(或空白鍵)看 ── */
let gMask = +store.get('fi-gmask', '0') || 0;
function setGMask(m, quiet) {
  gMask = m; store.set('fi-gmask', String(m));
  gEl.classList.toggle('gm1', m === 1); gEl.classList.toggle('gm2', m === 2);
  gEl.querySelectorAll('.gOpen').forEach(e => e.classList.remove('gOpen'));
  gEl.querySelectorAll('.nvOn').forEach(e => e.classList.remove('nvOn'));
  const b = gEl.querySelector('.gMk');
  b.setAttribute('aria-pressed', m > 0);
  b.innerHTML = '<span>' + ['遮答案', '遮:數值', '遮:整條'][m] + '</span>';
  b.title = ['先把判定的數值遮住(再按一次遮整條)', '目前遮住數值;再按一次改成整條判定都遮住', '目前整條判定都遮住;再按一次全部顯示'][m];
  if (!quiet) toast(['判定內容已全部顯示', '判定裡的數值先遮住:想好再點一下該條(或按空白鍵)看答案', '判定內容整條先遮住:看檢查方法想一想,再點一下(或按空白鍵)顯示'][m], [], 4000);
}
function gReveal(c) {
  if (gMask === 2) c.classList.add('gOpen');
  else if (gMask === 1) c.querySelectorAll('.nv').forEach(v => v.classList.add('nvOn'));
}
const gHidden = c => gMask === 2 ? !c.classList.contains('gOpen') : gMask === 1 && !!c.querySelector(':scope > .tx .nv:not(.nvOn)');
gEl.querySelector('.gMk').onclick = () => setGMask((gMask + 1) % 3);
gEl.addEventListener('click', e => {
  if (!gMask) return;
  const c = e.target.closest('.gJud .ckt');
  if (!c || e.target.closest('button,input,.mv,.ngNote') || !gHidden(c)) return;
  e.stopPropagation(); gReveal(c); gCur = +c.dataset.gi; paintGuide();
}, true);
document.addEventListener('keydown', e => {
  if (!gMask || e.key !== ' ' || !gEl.classList.contains('show') || gEnd || /^(INPUT|TEXTAREA|BUTTON|SUMMARY)$/.test(e.target.tagName)) return;
  const c = gEl.querySelector('.gJud .ckt[data-gi="' + gCur + '"]');
  if (c && gHidden(c)) { e.preventDefault(); gReveal(c); }
}, true);
setGMask(gMask, true);
document.getElementById('nvBtn').onclick = nextHide;

/* ════ 16. 起始:網址指定章節 → 直接開啟;否則顯示總覽並提示上次位置 ════ */
document.body.classList.toggle('useCk', useCk);
buildOverview();
updateOvCk();
setNvHide(hideM, true);
renderSuggest();
updateFavCount();
if (useCk && store.get('fi-ckmode', '') === '1') setCk(true, true);
function route() {
  const m = location.hash.match(/^#ch(\d+(?:-1)?)$/);
  const ch = m ? chapters.find(c => c.id === m[1]) : null;
  if (ch) { focusChapter(ch, { instant: true }); return true; }
  return false;
}
window.addEventListener('hashchange', route);
route();
offerResume();          // 總覽頂端固定顯示「繼續上次」
paintStudy();
updateBar(true);
(() => {                // 上次查到一半頁面被關掉 → 直接接回那一頁
  const o = readJ('fi-gopen', null), ch = o && chapters.find(c => c.id === o.ch);
  if (!ch || !useCk || location.hash && location.hash !== '#ch' + ch.id) return;
  startGuide(ch);
  if (gSecs[o.s]) gGoSec(gSecs[o.s]);
  toast('已接回上次查到的地方', [{ t: '回設備總覽', fn: () => { dlgShow(gEl, false); goSpecial('overview'); } }], 6000);
})();
