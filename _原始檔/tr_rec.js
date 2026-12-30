
/* ════ 第三十九輪:紀錄存成檔案/載入合併;兩個分頁不互相蓋掉;在這一本就看得到另一本今天該複習多少 ════ */
const RQ = ['fi-qz', 'ft-qz', 'fi-sk', 'ft-sk'], RD = ['fi-lnr', 'ft-lnr', 'fi-read'], RY = ['fi-days', 'ft-days'], RP = ['fi-ln', 'ft-ln'], RG = ['fi-goal', 'ft-goal'],
  RC = ['fi-ck', 'fi-cknote', 'fi-ckval', 'fi-ckfix', 'fi-pick'], RALL = RQ.concat(RD, RY, RP, RG, RC, ['fi-exam', 'fi-fav', 'ft-ck']);
const recSeen = {}; RALL.forEach(k => { recSeen[k] = store.get(k, ''); });
{ const o = store.set; store.set = (k, v) => { o(k, v); if (k in recSeen) recSeen[k] = store.get(k, ''); }; }
function recSum(m) { return Object.values(m).reduce((n, r) => n + (r[0] || 0) + (r[1] || 0), 0); }
function recPaint() {
  chapters.forEach(c => { if (c.rendered) paintStBar(c); }); paintStudy(); tPaint();
  document.querySelectorAll('#chapters .kwblock').forEach(paintFav); updateFavCount();
}
/* 別的分頁(或載入檔案)改過紀錄:重新讀進來,才不會拿舊的蓋掉新的 */
function recSync(all) {
  const d = RALL.filter(k => all || store.get(k, '') !== recSeen[k]); if (!d.length) return false;
  d.forEach(k => { recSeen[k] = store.get(k, ''); });
  qz = readJ('fi-qz', {}); tQ = readJ('ft-qz', {}); skK = readJ('fi-sk', {}); skT = readJ('ft-sk', {}); lnR = readJ('fi-lnr', {}); tlR = readJ('ft-lnr', {}); readS = readJ('fi-read', {}); days = readJ('fi-days', {}); tDays = readJ('ft-days', {}); tC = readJ('ft-ck', {});
  lnExam = store.get('fi-exam', ''); lnSet = +store.get('fi-goal', '0') || 0; tlSet = +store.get('ft-goal', '0') || 0;
  { const v = readJ('fi-fav', []); fav = Array.isArray(v) ? v.filter(x => typeof x === 'string') : []; }
  if (all || d.some(k => RC.includes(k))) { const p = readJ('fi-pick', []); applyCk({ ck: readJ('fi-ck', {}), ckNotes: readJ('fi-cknote', {}), ckVals: readJ('fi-ckval', {}), ckFix: readJ('fi-ckfix', {}), picks: Array.isArray(p) ? p : [] }); }
  recPaint(); return true;
}
window.addEventListener('focus', () => recSync()); document.addEventListener('visibilitychange', () => { if (!document.hidden) recSync(); });
window.addEventListener('storage', () => { if (!document.hidden) recSync(); });

/* 存檔:讀背、複習、大綱、查核、收藏、考試日期全部在同一個檔案,不經過任何伺服器 */
function recN() { return recSum(qz) + recSum(tQ) + recSum(skK) + recSum(skT); }
const recKeep = () => { const o = {}; RALL.forEach(k => { o[k] = store.get(k, ''); }); return o; };
exportCk = function () {
  const nq = Object.keys(qz).length + Object.keys(tQ).length + Object.keys(skK).length + Object.keys(skT).length, nr = Object.keys(lnR).length + Object.keys(tlR).length, nc = Object.keys(ck).length + Object.keys(tC).length;
  if (!nq && !nr && !nc && !fav.length) { toast('還沒有紀錄可以存', [], 2500); return; }
  const st = {}; RQ.concat(RD, RY, RP).forEach(k => { const v = readJ(k, null); if (v) st[k] = v; }); RG.concat('fi-exam').forEach(k => { st[k] = store.get(k, ''); }); st['fi-fav'] = fav; st['ft-ck'] = tC;
  const name = '消防易讀版紀錄_' + today() + '.txt', txt = '這是「消防安全設備檢修基準 易讀版」的紀錄檔(背過 ' + nq + ' 題、查核 ' + nc + ' 條)。換一台裝置時,打開易讀版,在設備總覽「讀書」最下面點開「設定與紀錄」,按「載入檔案」,選這個檔。\r\n' +
    JSON.stringify({ app: 'fire-inspection-reader', v: 2, d: today(), ck, ckNotes, ckVals, ckFix, picks, st });
  const done = () => { store.set('fi-saved', JSON.stringify({ d: today(), n: recN() })); recPaint(); };
  const save = () => {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/plain' })); a.download = name;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    done(); toast('已存成「' + name + '」(在「下載」資料夾)。傳到另一台後,在「設定與紀錄」按「載入檔案」', [], 9000);
  };
  let f = null; try { f = new File([txt], name, { type: 'text/plain' }); } catch (_) {}
  if (isMobile() && f && navigator.canShare && navigator.canShare({ files: [f] })) navigator.share({ files: [f] }).then(done).catch(e => { if (e.name !== 'AbortError') save(); });
  else save();
};
/* 合併:同一題兩邊都有,留比較晚背的那一次;這台原有的都不會少 */
function recMerge(S) {
  const out = {}, obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}, dt = s => typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s), key = k => /^[\w.|-]{1,40}$/.test(k), num = v => Number.isInteger(v) && v >= 0 && v < 1e6;
  const late = g => { const l = []; RQ.forEach(k => Object.values(obj(g(k))).forEach(r => { if (Array.isArray(r) && dt(r[3])) l.push(r[3]); })); ['fi-lnr', 'ft-lnr'].forEach(k => Object.values(obj(g(k))).forEach(d => { if (dt(d)) l.push(d); })); return l.sort().pop() || ''; };
  const mine = late(k => readJ(k, {})), his = late(k => S[k]); let n = 0;
  RQ.forEach(k => {
    const a = readJ(k, {}), b = obj(S[k]);
    for (const id in b) {
      const r = b[id]; if (!key(id) || !Array.isArray(r) || !num(r[0]) || !num(r[1])) continue;
      const c = [r[0], r[1], r[2] ? 1 : 0, dt(r[3]) ? r[3] : '']; if (dt(r[5])) c.push(num(r[4]) ? Math.min(r[4], 5) : 0, r[5]);
      const o = a[id]; if (!o || c[3] > (o[3] || '') || c[3] === (o[3] || '') && c[0] + c[1] > o[0] + o[1]) { a[id] = c; n++; }
    }
    out[k] = JSON.stringify(a);
  });
  RD.forEach(k => { const a = readJ(k, {}), b = obj(S[k]); for (const id in b) if (key(id) && dt(b[id]) && !(a[id] && a[id] <= b[id])) { if (!a[id]) n++; a[id] = b[id]; } out[k] = JSON.stringify(a); });
  RY.forEach(k => { const a = readJ(k, {}), b = obj(S[k]); for (const d in b) if (dt(d)) { const o = a[d] || (a[d] = {}); ['n', 'q', 'r', 'c'].forEach(z => { const v = obj(b[d])[z]; if (num(v) && v > (o[z] || 0)) o[z] = v; }); } out[k] = JSON.stringify(a); });
  if (his >= mine) {                        // 檔案比較新:從檔案停下的那一段接著背,考試日期也跟檔案
    RP.forEach((k, i) => { const v = obj(S[k]), c = (i ? TRB : chapters).find(c => c.id === v.ch); if (c && num(v.i)) out[k] = JSON.stringify({ ch: c.id, i: v.i }); });
    if (dt(S['fi-exam'])) out['fi-exam'] = S['fi-exam'];
  } else if (!store.get('fi-exam', '') && dt(S['fi-exam'])) out['fi-exam'] = S['fi-exam'];
  RG.forEach(k => { const v = parseInt(S[k], 10); if (v > 0 && v <= 200 && !+store.get(k, '0')) out[k] = String(v); });
  if (Array.isArray(S['fi-fav'])) out['fi-fav'] = JSON.stringify([...new Set(fav.concat(S['fi-fav'].filter(x => typeof x === 'string' && key(x))))]);
  { const a = Object.assign({}, tC), b = obj(S['ft-ck']); for (const k in b) if (key(k) && (b[k] === 1 || b[k] === 2)) a[k] = b[k]; out['ft-ck'] = JSON.stringify(a); }
  return { out, n };
}
{ const old = importCk; importCk = function (txt) {
  let o = null; try { o = JSON.parse(txt.slice(txt.indexOf('{'))); } catch (_) {}
  if (!o || o.app !== 'fire-inspection-reader') { toast('這不是易讀版的紀錄檔,沒有載入', [], 5000); return; }
  if (!o.st || typeof o.st !== 'object') { old(txt); return; }          // 以前只有查核紀錄的檔案
  const bk = recKeep(), nc = Object.keys(o.ck || {}).length; if (nc) old(txt);
  const { out, n } = recMerge(o.st); for (const k in out) store.set(k, out[k]); recSync(true);
  toast(n || nc ? '已合併:讀書紀錄更新 ' + n + ' 筆' + (nc ? '、查核 ' + nc + ' 條' : '') + ',這台原有的都還在' : '檔案裡的紀錄這台都有了,沒有要更新的', n || nc ? [{ t: '復原', pri: true, fn: () => { for (const k in bk) store.set(k, bk[k]); recSync(true); } }] : [], 12000);
}; }
/* 讀書面板最下面:偶爾才用的收在「設定與紀錄」,標題就寫著現在的狀態 */
var stOpen;
function stRec(box, t) {
  let x = box.querySelector('.stSet'); if (!x) { x = document.createElement('details'); x.className = 'stSet'; x.open = !!stOpen; x.addEventListener('toggle', () => { stOpen = x.open; }); box.appendChild(x); }
  const m = t ? tMask : hideM, n = recN(), s = readJ('fi-saved', null), a = s ? n - s.n : n, d = s && String(s.d).slice(5).replace('-', '/'), late = a >= 50, any = t ? Object.keys(tQ).length || Object.keys(tlR).length : Object.keys(qz).length || Object.keys(lnR).length || Object.keys(readS).length;
  const st = !n ? '' : !s ? '紀錄還沒存過檔' : a > 0 ? d + ' 存過檔,之後又練了 ' + a + ' 題' : d + ' 存過檔';
  x.innerHTML = '<summary><b>設定與紀錄</b><span>讀的時候' + ['不遮答案', '遮數值', '遮判定'][m] + '</span>' + (st ? '<span' + (late ? ' class="no"' : '') + '>' + esc(st) + '</span>' : '') + '</summary>' +
    '<div class="stSr"><b>讀條文時</b><span class="seg" role="group" aria-label="讀條文時遮住答案">' + ['不遮答案', '遮數值', '遮判定'].map((z, i) => '<button type="button" data-mk="' + i + '" aria-pressed="' + (i === m) + '">' + z + '</button>').join('') + '</span></div>' +
    '<div class="stSr"><b>紀錄</b>' + (n ? '<button type="button" data-rec="save"' + (late ? ' class="on"' : '') + '>存成檔案</button>' : '') + '<button type="button" data-rec="load">載入檔案</button><span>' + (n ? '只存在這台裝置的瀏覽器;存成檔案可以備份,也能帶到手機或另一台接著背' : '從另一台帶過來的檔案,在這裡載入') + '</span></div>' +
    (any ? '<div class="stSr"><b>重設</b><button type="button" ' + (t ? 'data-tl' : 'data-st') + '="reset">清除這本的讀書紀錄</button><span>另一本不受影響;按錯可以復原</span></div>' : '');
}
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-mk]'); if (!b) return; e.stopPropagation(); const v = +b.dataset.mk; if (bookT) { setTMask(v); tlPanel(); } else { setNvHide(v); paintStudy(); } }, true);
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-rec]'); if (!b) return; e.stopPropagation(); if (b.dataset.rec === 'save') exportCk(); else pickCkFile(); }, true);

/* ── 切換鈕上寫出另一本今天該複習幾題 ── */
function bkHint() {
  const n = bookT ? uq(chapters.flatMap(allIds)).filter(toReview).length + skDue(false).length : tlRv().length + skDue(true).length;
  document.querySelectorAll('.bkSw button').forEach(b => { const s = b.querySelector('small'), h = (b.dataset.bk === 't') !== bookT && n > 0; if (!s.dataset.o) s.dataset.o = s.textContent; s.textContent = h ? '該複習 ' + n : s.dataset.o; s.classList.toggle('du', h); });
}
{ const o = tPaint; tPaint = function () { o(); bkHint(); }; }
{ const o = lnPanel; lnPanel = function () { o(); bkHint(); }; }
{ const o = setBook; setBook = function () { const r = o.apply(this, arguments); bkHint(); return r; }; }

/* ── 大綱排進「1 複習」;單獨練習多一顆「背大綱」 ── */
{ const o = nextStep; nextStep = function () { const s = o(); if (s && s.k === 'rv') return s; const n = skDue(false).length; return n ? { k: 'sk', n, t: '複習大綱 ' + n + ' 張' } : s; }; }
{ const o = doStep; doStep = function (k) { if (k === 'sk' || k === 'rv' && !uq(chapters.flatMap(allIds)).some(toReview)) skStart(skDue(false)); else o(k); }; }
{ const o = tlStep; tlStep = function () { const s = o(); if (s && s.k === 'rv') return s; const n = skDue(true).length; return n ? { k: 'sk', t: '複習大綱 ' + n + ' 張' } : s; }; }
{ const o = tlGo; tlGo = function (k) { if (k === 'sk' || k === 'rv' && !tlRv().length) skStart(skDue(true)); else o(k); }; }
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-sk]'); if (!b) return; e.stopPropagation(); const k = b.dataset.sk; if (k === 'k' || k === 't') skChip(k === 't'); else { const c = k === 'ch' ? tCur : chOf(b); if (c) skStart(skCards(c)); } }, true);
{ const o = resetStudy; resetStudy = function () { const k = skK; skK = {}; store.set('fi-sk', '{}'); o(); const u = toastEl.querySelector('button.pri'), f = u && u.onclick; if (u) u.onclick = () => { skK = k; store.set('fi-sk', JSON.stringify(k)); f(); }; }; }
{ const o = paintStBar; paintStBar = function (ch) { o(ch); const b = document.querySelector('#ch' + CSS.escape(ch.id) + ' .stBar'), l = b ? skCards(ch) : []; if (!l.length) return; const n = l.filter(c => skTd(c) && skTd(c)[2]).length, t = document.createElement('button'); t.type = 'button'; t.dataset.sk = 'kch'; t.innerHTML = '背大綱 <small>' + (n ? n + '/' : '') + l.length + ' 張</small>'; t.title = '每一大項有哪些項目,遮起來一項一項想'; const a = b.querySelector('[data-a="jz"]'); if (a) a.before(t); else b.append(t); }; }
/* 關掉視窗後更新數字 */
{ const o = dlgShow; dlgShow = function (el, on) { const w = el === skEl && !on && el.classList.contains('show'); o(el, on); if (w && skS) { if (skS.l[0].t) tPaint(); else recPaint(); } }; }
chapters.forEach(c => { if (c.rendered) paintStBar(c); }); paintStudy(); if (tb.firstChild) tPaint(); bkHint();
