
/* ════ 第四十輪:左邊目錄的進度、電腦上只留一個搜尋框 ════ */
/* 章名右邊:有不熟的寫紅字;否則寫讀背到第幾段;整章背完打勾。還沒開始的留白,目錄才乾淨 */
function navEm(e, c, ng) { e.className = 'tp' + (ng ? ' ng' : c.d >= c.n ? ' ok' : ''); e.textContent = ng ? '不熟 ' + ng : c.d >= c.n ? '✓' : c.d ? c.d + '/' + c.n : ''; }
paintToc = function () {
  for (const ch of chapters) {
    const t = document.querySelector('#toc .t[data-ch="' + CSS.escape(ch.id) + '"]'); if (!t) continue;
    let p = t.querySelector('.tp'); if (!p) { p = document.createElement('span'); t.appendChild(p); }
    const c = lnCnt(ch), ng = allIds(ch).filter(weak).length; navEm(p, c, ng);
    t.title = '讀背 ' + c.d + ' / ' + c.n + ' 段' + (ng ? ' · 不熟 ' + ng + ' 題' : '');
  }
};
{ const o = tPaint; tPaint = function () { o(); TRB.forEach(b => { const a = document.querySelector('#tNav .tnB[data-ch="' + b.id + '"]'); if (!a) return; const c = lnCnt(b), w = tCnt(b).wk; navEm(a.querySelector('em'), c, w); a.title = '讀背 ' + c.d + ' / ' + c.n + ' 段' + (w ? ' · 不熟 ' + w + ' 項' : ''); }); }; }

/* 電腦上搜尋框只有左上角一個:在總覽打字,結果列在右邊大畫面;點進條文後,同一份結果留在左邊,可以一條一條看下去 */
const homeQ = () => PG === 'overview' && !isMobile();
{ const o = doSearch; doSearch = function () {
  if (!homeQ()) { if (box.value.trim()) return o(); lastQ = ''; return o(); }
  const s = box.value; resWrap.innerHTML = ''; resWrap.style.display = 'none'; info.innerHTML = INFO0; lastQ = s.trim(); renderSuggest();
  setFind(s, false);
}; }
box.addEventListener('keydown', e => {
  if (!homeQ() || e.isComposing || e.keyCode === 229 || !/^(Enter|ArrowDown)$/.test(e.key) || !box.value.trim()) return;
  e.preventDefault(); e.stopImmediatePropagation(); clearTimeout(timer); doSearch();
  const q = document.getElementById('ovQ'); if (e.key === 'Enter') q.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
  else { ovHits(box.value.trim()); const b = document.querySelector('#ovHits button'); if (b) b.focus(); }
}, true);
document.getElementById('ovHits').addEventListener('keydown', e => {
  if (!/^Arrow(Down|Up)$/.test(e.key)) return; const l = [...e.currentTarget.querySelectorAll('button')], i = l.indexOf(document.activeElement), b = l[i + (e.key === 'ArrowDown' ? 1 : -1)];
  e.preventDefault(); if (b) b.focus(); else if (i === 0 && !isMobile()) box.focus();
});
{ const o = setFind; setFind = function (s, now) { if (!isMobile() && box.value.trim() !== s.trim()) box.value = s; o(s, now); if (now !== false && !isMobile()) { resWrap.innerHTML = ''; resWrap.style.display = 'none'; info.innerHTML = INFO0; } }; }
{ const o = clearFind; clearFind = function () { const q = document.getElementById('ovQ'), s = q.value.trim(); o(); clrQ = s; }; }
let clrQ = '';
{ const o = jumpTo; jumpTo = function (ch, id, s) { clrQ = ''; o(ch, id, s); if (clrQ && s && !isMobile() && box.value.trim()) { doSearch(); const n = flatIdx.findIndex(f => f.nodeId === id), h = findHits(box.value.trim()).hits.findIndex(x => x.n === n); if (h >= 0) setAct(h); } }; }
{ const o = goSpecial; goSpecial = function (id) { if (box.value) { box.value = ''; o(id); doSearch(); } else o(id); }; }
/* 手機看測試報告書:工具列也有搜尋鈕 */
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-t="find"]'); if (!b) return; e.stopPropagation(); drawer(true); tIn.focus(); }, true);
/* 上次看的條文:回到總覽就更新 */
offerResume();
paintStudy(); if (tb.firstChild) tPaint();
updateBar(true);
tb.addEventListener('click', e => { if (e.target.closest('[data-help]')) { e.stopPropagation(); showHelp(true); } }, true);
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches && e.target.matches('.colK [data-help]')) showHelp(true); });
