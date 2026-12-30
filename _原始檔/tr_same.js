
/* ════ 第三十六輪:① 和前面的章重複的條文(標示、收起、對照、背一次就算) ② 重點數值「同類比一比」。資料在檔首 SAME / ROOT ════ */
var smOn, smHL, smHP, smHD;
function smIs() { if (smOn === undefined) { smOn = store.get('fi-same') === '1'; document.body.classList.toggle('smOn', smOn); } return smOn; }
function smCh(id) { return chapters.find(c => c.id === chNo(id)); }
function smWho(src, id) { return chNo(src) === chNo(id) ? '本章前面' : '第' + smCh(src).zh + '章'; }
const smKb = id => { const e = document.getElementById(id); return e && e.closest('.kwblock'); };
/* 章首與每一段的標示(渲染該章時呼叫) */
function smPaint(ch, body) {
  const c = [0, 0, 0, 0];
  body.querySelectorAll('.kwblock').forEach(kb => {
    const l = kb.querySelector(':scope>.kwline[id]'); if (!l) return;
    const s = SAME[l.id]; if (kb.classList.contains('kwj')) c[s ? s.k : 3]++;
    if (!s) return;
    kb.classList.add(s.k < 2 ? 'sm0' : 'sm2');
    const b = document.createElement('button'), w = smWho(s.src, l.id);
    b.type = 'button'; b.className = 'smT'; b.innerHTML = '<span>' + (s.k < 2 ? '同' + w : '和' + w + '差幾個字') + '</span><i></i>';
    b.title = s.k < 2 ? '這一段和' + w + (s.k ? '只差「之、的、等」這類虛字' : '一字不差(標點不計)') : '點一下,兩章並排看差在哪裡';
    l.insertBefore(b, l.querySelector(':scope>.tx'));
  });
  const n = c[0] + c[1] + c[2] + c[3], top = body.querySelector('.topRow');
  ch._sm = { n, same: c[0] + c[1], near: c[2], neu: c[3] };
  if (!n || (n - c[3]) / n < .15 || !top) return;
  const d = document.createElement('div'); d.className = 'smBar'; top.after(d); smBar(ch, d);
}
function smBar(ch, d) {
  const s = ch._sm, on = smIs(), it = (n, c, t) => n ? '<em class="' + c + '"><b>' + n + '</b> 段' + t + '</em>' : '';
  d.innerHTML = '<span class="smS"><strong>本章判定 ' + s.n + ' 段</strong>' + it(s.same, 'a', '前面的章出現過') + it(s.near, 'b', '只差幾個字') + it(s.neu, 'c', '是新的') + '</span>' +
    '<button type="button" aria-pressed="' + on + '">' + (on ? '✓ 只看不一樣的 <small>按一下全部顯示</small>' : '只看不一樣的') + '</button>';
}
function smSet(on, quiet) {
  smOn = !!on; store.set('fi-same', on ? '1' : ''); document.body.classList.toggle('smOn', smOn);
  document.querySelectorAll('#chapters .smOpen').forEach(x => x.classList.remove('smOpen'));
  document.querySelectorAll('#chapters .smBar').forEach(d => smBar(chOf(d), d));
  const m = document.getElementById('smBtn'); if (m) m.setAttribute('aria-pressed', smOn);
  document.querySelectorAll('#chapters>.chap.open').forEach(x => smMarks(chapters.find(c => 'ch' + c.id === x.id)));
  if (!quiet) toast(smOn ? '和前面一樣的收成一行;紅線是不一樣的字,點線是這裡少了字' : '已全部顯示', [], 3500);
}
/* 文字對應:回傳去掉空白標點後的字,以及每個字在畫面上的位置 */
function smMap(kb) {
  const c = [], at = [], skip = '.lab,.kwchip,.cp,.fv,.fgB,.fgW,.fgL,.tag,.mode,.jdMk,.smT,.smD,.ck,.ngNote,.x2w,button';
  const w = document.createTreeWalker(kb, 5, { acceptNode: n => n.nodeType === 1 ? (n.matches(skip) ? 2 : 3) : 1 });
  for (let n; (n = w.nextNode());) for (let i = 0; i < n.data.length; i++) for (const u of n.data[i].normalize('NFKC')) { c.push(u); at.push([n, i]); }
  let s = c.join(''); const rm = new Uint8Array(s.length), re = /([圖表])\s*\d+\s*-\s*\d+(?:-\d+)?/g;
  for (let m; (m = re.exec(s));) for (let i = m.index + 1; i < m.index + m[0].length; i++) rm[i] = 1;      // 圖號、表號每章本來就不同,不算差別
  const t = [], p = [];
  c.forEach((u, i) => { if (!rm[i] && !/[\s,。、;:.()「」『』\-~]/.test(u)) { t.push(u); p.push(at[i]); } });
  s = t.join('').replace(/L×Cq=s60×∆t/g, 'q=Ls×C60×∆t');
  return { s, p };
}
const SM_VAR = { '銹': '鏽', '昇': '升', '迴': '回', 'C': 'c' }, smFix = s => s.replace(/[銹昇迴C]/g, c => SM_VAR[c]);
function smTriv(a, h, b) {
  const x = smFix(a.slice(h[0], h[1])), y = smFix(b.slice(h[2], h[3])), z = /^[之的等其上地均應於在]*$/;
  return x === y || z.test(x) && z.test(y) && !(/上/.test(x + y) && a[h[0] - 1] === '以');
}
function smDiff(A, B) {                    // 最長共同子序列 → 不一樣的片段 [前面起,訖,這裡起,訖]
  const a = A.s, b = B.s, m = a.length, n = b.length, D = Array.from({ length: m + 1 }, () => new Uint16Array(n + 1)), H = [];
  for (let i = m - 1; i >= 0; i--) for (let j = n - 1; j >= 0; j--) D[i][j] = a[i] === b[j] ? D[i + 1][j + 1] + 1 : Math.max(D[i + 1][j], D[i][j + 1]);
  let i = 0, j = 0, h = null;
  while (i < m || j < n) {
    if (i < m && j < n && a[i] === b[j]) { if (h) H.push(h); h = null; i++; j++; continue; }
    if (!h) h = [i, i, j, j];
    if (j >= n || (i < m && D[i + 1][j] >= D[i][j + 1])) h[1] = ++i; else h[3] = ++j;
  }
  if (h) H.push(h);
  const M = [];
  H.forEach(x => { const p = M[M.length - 1]; if (p && x[0] - p[1] <= 1) { p[1] = x[1]; p[3] = x[3]; } else M.push(x); });
  return M;
}
function smRanges(M, s, e) {               // 同一行內連續的字合成一段
  const out = []; let r = null, ln = null;
  for (let i = s; i < e; i++) { const [n, o] = M.p[i]; if (n !== ln) { r = document.createRange(); r.setStart(n, o); out.push(r); ln = n; } r.setEnd(n, o + 1); }
  return out;
}
const smTxt = (M, s, e) => clip(smRanges(M, s, e).map(r => r.toString().trim()).join(e - s > 12 ? ' ' : ''), 26);
function smSay(A, B, h) {                  // 一處差別說成一句話
  let [a, b, c, d] = h;
  if (b - a === 1 && d - c === 1 && a && c) { a--; c--; }      // 只換一個字時帶上前一個字,才看得懂(鬆動→鬆弛)
  const x = smTxt(A, a, b), y = smTxt(B, c, d);
  return x && y ? '「' + esc(x) + '」→<b>「' + esc(y) + '」</b>' : y ? '多了<b>「' + esc(y) + '」</b>' : '少了<b>「' + esc(x) + '」</b>';
}
const smHi = (k, h) => { if (h && window.CSS && CSS.highlights) CSS.highlights.set(k, h); };
const smNew = () => window.Highlight ? new Highlight() : null;
/* 開著「只看不一樣的」時,才在這一章畫紅線、寫出差在哪裡 */
function smMarks(ch) {
  if (!ch || !smIs() || ch._smM) return;
  ch._smM = true; smHL = smHL || smNew(); smHD = smHD || smNew();
  document.querySelectorAll('#ch' + CSS.escape(ch.id) + ' .kwblock.sm2').forEach(kb => {
    const l = kb.querySelector(':scope>.kwline'), s = SAME[l.id], A = smMap(smKb(s.src)), B = smMap(kb), H = smDiff(A, B).filter(h => !smTriv(A.s, h, B.s));
    if (smHL) H.forEach(h => { if (h[3] > h[2]) smRanges(B, h[2], h[3]).forEach(r => smHL.add(r)); else smRanges(B, Math.max(0, h[2] - 1), Math.min(B.s.length, h[2] + 1)).forEach(r => smHD.add(r)); });      // 少了字的地方,在前後兩個字下面畫點線
    /* 段落裡沒有差別的那幾條也收起來,只留不一樣的和它的上一層標題 */
    const ln = i => { const e = B.p[i] && B.p[i][0].parentElement.closest('.rtwrap,.cap,.n,.para,.kwline'); return e && kb.contains(e) ? e : null; }, keep = new Set();
    H.forEach(h => { if (h[2] === h[3]) keep.add(ln(h[2] ? h[2] - 1 : 0)); else for (let i = h[2]; i < h[3]; i++) keep.add(ln(i)); });
    const all = [...kb.querySelectorAll('.lvl :is(.n,.para,.cap,.rtwrap)')].filter(e => !e.parentElement.closest('.rtwrap'));
    const hid = all.filter(e => { const k = e.nextElementSibling, b = k && k.classList.contains('lvl') ? k : null; return !keep.has(e) && !(b && [...keep].some(x => x && b.contains(x))); });
    if (hid.length < all.length) hid.forEach(e => e.classList.add('smX')); else hid.length = 0;
    kb.querySelectorAll('.pt').forEach(p => { if (p.children.length && [...p.children].every(e => e.classList.contains('smX') || e.classList.contains('lvl') && !e.querySelector('.n:not(.smX),.para:not(.smX),.cap:not(.smX),.rtwrap:not(.smX)'))) p.classList.add('smX'); });
    const d = document.createElement('div'); d.className = 'smD';
    d.innerHTML = H.slice(0, 3).map(h => '<span>' + smSay(A, B, h) + '</span>').join('') + (H.length > 3 ? '<span>…共 ' + H.length + ' 處</span>' : '') + (hid.length ? '<button type="button" class="smA"></button>' : '');
    l.appendChild(d);
  });
  /* 左右對齊的段落:一邊留著的那一列,另一邊同一列也留著 */
  document.querySelectorAll('#ch' + CSS.escape(ch.id) + ' .kwj.al.sm2').forEach(j => {
    const c = j.previousElementSibling; if (!c || !c.matches('.kwc.al.sm2')) return;
    const pt = k => [...k.querySelectorAll(':scope>.lvl>.pt')], open = p => { p.classList.remove('smX'); p.querySelectorAll('.smX').forEach(x => x.classList.remove('smX')); };
    [[j, c], [c, j]].map(([a, b]) => pt(a).filter(p => !p.classList.contains('smX')).map(p => pt(b).find(q => q.style.gridRow === p.style.gridRow && q.classList.contains('smX')))).flat().forEach(q => q && open(q));
  });
  document.querySelectorAll('#ch' + CSS.escape(ch.id) + ' .smA').forEach(b => { const n = b.closest('.kwblock').querySelectorAll('.lvl .smX:not(.pt)').length; if (n) b.dataset.n = n; else b.remove(); });
  smHi('smd', smHL); smHi('sml', smHD);
}
/* 兩章並排對照 */
function smPeek(id) {
  const s = SAME[id], a = smKb(s.src), b = smKb(id); if (!a || !b) return;
  const w = smWho(s.src, id), head = (e, me) => '<h4>第' + esc(smCh(e).zh) + '章 ' + esc(jWhere(document.getElementById(e)).map(x => clip(x, 16)).join(' › ')) + (me ? '<small>現在這一段</small>' : '') + '</h4>';
  peekCap = document.getElementById(s.src);
  peekEl.querySelector('h3').textContent = s.k < 2 ? '和' + w + '一樣' : '和' + w + '差在哪裡';
  peekEl.querySelector('.pkWhere').textContent = s.k === 0 ? '一字不差(標點、圖表編號不計),背過一次就好。' : s.k === 1 ? '只差「之、的、等」這類虛字,背過一次就好。' : '紅線是不一樣的字;「之、的、等」這類虛字的差別沒有畫線。';
  peekEl.querySelector('[data-a="go"]').textContent = '前往' + w + '那一段';
  const box = peekEl.querySelector('.pkBody'); box.innerHTML = '<div class="smP"><section>' + head(s.src) + '</section><section>' + head(id, 1) + '</section></div>';
  const [x, y] = box.querySelectorAll('section'), ca = cleanClone(a), cb = cleanClone(b);
  x.append(ca); y.append(cb);
  const A = smMap(ca), B = smMap(cb); smHP = smNew();
  smDiff(A, B).forEach(h => { if (!smHP || s.k === 2 && smTriv(A.s, h, B.s)) return; smRanges(A, h[0], h[1]).concat(smRanges(B, h[2], h[3])).forEach(r => smHP.add(r)); });
  smHi('smp', smHP);
  box.scrollTop = 0; dlgShow(peekEl, true); peekEl.querySelector('[data-a="close"]').focus({ preventScroll: true });
}
document.getElementById('chapters').addEventListener('click', e => {
  if (!e.target.closest) return;
  if (e.target.closest('.smBar button')) { smSet(!smIs()); return; }
  if (!e.target.closest('.smT,.smD')) return;
  e.preventDefault(); e.stopPropagation();
  const kb = e.target.closest('.kwblock'), id = kb.querySelector(':scope>.kwline').id;
  if (e.target.closest('.smA') || kb.classList.contains('sm0') && smIs() && !document.body.classList.contains('ckmode')) kb.classList.toggle('smOpen'); else smPeek(id);
}, true);
/* 背誦卡:同一段在別章也出現 */
function smKin(id) {
  const k = [rk(id)].concat(KIN[rk(id)] || []).filter(x => x !== id), me = chNo(id.replace(/^j/, ''));
  const cs = [...new Set(k.map(x => chNo(x.replace(/^j/, ''))))].filter(c => c !== me).map(c => chapters.find(x => x.id === c)).sort((a, b) => chapters.indexOf(a) - chapters.indexOf(b));
  return cs.length ? '<div class="qzSm">第' + cs.map(c => c.zh).join('、') + '章也是同一段,背這一次就算</div>' : '';
}
{ const o = openChapter; openChapter = function (ch) { o(ch); smMarks(ch); }; }
{ const fb = document.getElementById('figBtn'), b = document.createElement('button');
  b.type = 'button'; b.id = 'smBtn'; b.className = 'mI figSw'; b.innerHTML = '只看和前面不一樣的<i></i>'; b.title = '和前面的章一樣的條文收成一行'; b.setAttribute('aria-pressed', smIs());
  b.onclick = () => smSet(!smIs()); fb.after(b); }
smIs(); document.querySelectorAll('#chapters>.chap.open').forEach(x => smMarks(chapters.find(c => 'ch' + c.id === x.id)));

/* ── 重點數值:同一類放一起比。每列 [名稱, 數字, 旁註(例外), 出處節點…];數字都由 topchk 核對過出處原文 ── */
const TOPIC = [
['放水壓力', 'kgf/cm²', [
  ['室內消防栓', '1.7~7', '顯著滅火困難場所 3.5~7', ['2_290']],
  ['室外消防栓', '2.5~6', '顯著滅火困難、爆竹煙火場所 3.5 以上', ['3_262']],
  ['撒水頭(末端查驗管)', '1~10', '', ['4_392']],
  ['補助撒水栓', '2.5~10', '', ['4_429']],
  ['水道連結型撒水', '0.5~10', '', ['5_84']],
  ['射水設備', '3.5 以上', '', ['26_272']]
]],
['放水量', 'L/min', [
  ['室內消防栓 第一種', '130 以上', '顯著滅火困難場所 260 以上', ['2_291']],
  ['室內消防栓 第二種', '80 以上', '', ['2_291']],
  ['室外消防栓', '350 以上', '顯著滅火困難、爆竹煙火場所 450 以上', ['3_263']],
  ['補助撒水栓', '60 以上', '', ['4_430']],
  ['射水設備 每具', '450 以上', '', ['26_273']],
  ['冷卻撒水 室外儲槽側壁', '每 m² 2 以上', '', ['25_287']],
  ['冷卻撒水 可燃性高壓氣體、加氣站等', '每 m² 5 以上', '有規定的隔熱被覆 2.5 以上', ['25_287']]
]],
['放水試驗同時開幾支', '', [
  ['室內消防栓', '2 支', '顯著滅火困難場所超過 5 支時,開 5 支', ['2_281']],
  ['室外消防栓', '2 具', '顯著滅火困難、爆竹煙火場所超過 4 具時,開 4 具', ['3_253']],
  ['射水設備', '2 具', '不超過 2 具就全部開', ['26_263']]
]],
['水帶水壓試驗', '製造超過 10 年或看不出年份才要做;5 分鐘;合格未滿 3 年免做', [
  ['室內消防栓、泡沫、連結送水管', '7 kgf/cm²', '', ['2_263','7_360','20_131']],
  ['室外消防栓、射水設備', '6 kgf/cm²', '', ['3_237','26_244']]
]],
['藥劑量、氣體量可以差多少', '', [
  ['簡易自動 藥劑量', '3% 以下', '', ['9_188']],
  ['海龍、惰性氣體、鹵化烴 藥劑量', '10% 以下', '惰性氣體這一條不含低壓式二氧化碳', ['10_296','11_176','12_281']],
  ['啟動用氣體', '10% 以下', '', ['8_388','10_380','11_243','12_365']],
  ['簡易自動 加壓用氣體', '14.2 公克', '原文:總重量應比標示重量不少於 14.2 公克', ['9_210']],
  ['二氧化碳、海龍滅火器失重', '超過 10%', '要更新;壓力表不在綠色範圍也是', ['1_163']]
]],
['放射試驗要用多少氣體', '', [
  ['乾粉、簡易自動', '10% 以上', '加壓式算加壓用氣體,蓄壓式算蓄壓用氣體', ['8_598','8_615','9_332','9_318']],
  ['乾粉 移動式', '每 5 支 1 具', '每 5 支瞄子用 1 具加壓用或清洗用氣體容器', ['8_647']],
  ['海龍', '藥劑量的 10%', '', ['10_596']],
  ['惰性氣體(高壓式)、鹵化烴', '藥劑量的 10%', '每次最多放 5 支', ['11_426','12_561']],
  ['惰性氣體(低壓式)', '藥劑量的 10% 以上', '或用 40 公升氮氣 5 瓶以上代替', ['11_443']]
]],
['每 1 公斤藥劑換算幾公升試驗氣體', '公升', [
  ['海龍 2402', '9', '', ['10_596']],
  ['海龍 1211', '15', '', ['10_596']],
  ['海龍 1301', '16', '', ['10_596']],
  ['二氧化碳', '55', '', ['11_426']],
  ['氮氣、IG-55、IG-541', '100', '', ['11_426']],
  ['HFC-23', '34', '', ['12_561']],
  ['HFC-227ea', '14', '', ['12_561']],
  ['乾粉的加壓用氮氣', '40 以上', '35℃、0 kgf/cm² 時;用二氧化碳則是 20 公克以上', ['8_327','8_328']]
]],
['時間:幾秒「以內」還是「以上」', '', [
  ['遲延裝置', '20 秒以上', '', ['8_498','10_496','11_341','12_481']],
  ['火焰式探測器', '30 秒內', '', ['13_255']],
  ['偵煙式 分離型', '30 秒內', '蓄積型再加標稱蓄積時間和 5 秒', ['13_246','13_247']],
  ['偵煙式 局限型', '30/60/90 秒', '依序是 1、2、3 種', ['13_235']],
  ['瓦斯漏氣 受信總機遲延', '60 秒以內', '', ['15_126']],
  ['瓦斯漏氣 檢知器', '60 秒內', '先扣掉:中繼器 5 秒;用檢查方法(3)測的 20 秒', ['15_152','15_153','15_154']],
  ['冷卻撒水 啟動到有效撒水', '5 分鐘內', '第四類公共危險物品的顯著滅火困難場所', ['25_296']],
  ['緊急照明的電源', '30 分鐘以上', '', ['19_43']]
]],
['音量', '距離 1 公尺,分貝', [
  ['乾粉、海龍、惰性氣體、鹵化烴', '90 以上', '音響警報、語音警告都一樣', ['8_484','10_482','11_331','12_467']],
  ['火警 地區音響裝置', '90 以上', '85/6/30 前取得建造執照的 85', ['13_319']],
  ['緊急廣播 揚聲器', '92/87/84 以上', '依序是 L、M、S 級', ['14_165']],
  ['瓦斯漏氣 檢知區域警報裝置', '70 以上', '', ['15_177']]
]],
['幾年', '', [
  ['化學泡沫滅火器', '每年 1 次', '性能檢查', ['1_132']],
  ['其他滅火器', '每 3 年 1 次', '性能檢查', ['1_132']],
  ['水、機械泡沫、乾粉滅火器', '超過 10 年', '沒通過水壓測試就報廢(表 1-2 備註)', ['1_132']],
  ['消防水帶', '超過 10 年', '要做水壓試驗;合格未滿 3 年免做', ['2_263','3_237','7_360','20_131','26_244']],
  ['鈷 60 液面計', '約 3 年', '超過就找專業單位處理或更換', ['10_300','11_179','12_285']]
]],
['距離與高度', '', [
  ['滅火器上端離地 18 公斤以上', '1 公尺以下', '', ['1_21']],
  ['滅火器上端離地 未滿 18 公斤', '1.5 公尺以下', '', ['1_21']],
  ['走到滅火器', '20 公尺以下', '', ['1_27']],
  ['走到大型滅火器', '30 公尺以下', '顯著、一般滅火困難的公共危險物品等場所', ['1_28']],
  ['走到滅火器 可燃性高壓氣體儲存場所', '15 公尺以下', '', ['1_29']],
  ['受信機、一一九通報裝置前面', '1 公尺以上', '', ['13_25','16_24']],
  ['消防車到採水口', '2 公尺以內', '', ['21_17']]
]],
['避難器具的尺寸', '', [
  ['開口部下端離地板', '150 公分以下', '', ['18_26']],
  ['下降空間離電線', '1.2 公尺以上', '', ['18_38']],
  ['下降空地的通路寬', '1 公尺以上', '', ['18_45']],
  ['避難梯橫桿離牆', '10 公分以上', '', ['18_283']],
  ['緩降機下降速度', '每秒 80~100 公分', '最快每秒 150 公分以內', ['18_306']],
  ['滑台斜度', '25~35 度', '', ['18_237']],
  ['斜降式救助袋下部出口離地', '50~100 公分', '', ['18_329']],
  ['避難繩下端離地', '50 公分以內', '', ['18_385']]
]]
];
const TP_B = [
['遲延裝置', '20 秒以上', '', ['8_498','10_496','11_341','12_481']],
['警報音量(距 1 公尺)', '90 分貝以上', '', ['8_484','10_482','11_331','12_467']],
['藥劑、氣體容器的周圍溫度', '40℃以下', '乾粉、海龍、惰性氣體、鹵化烴還要求濕度不能過高', ['8_20','9_20','10_22','11_18','12_22']],
['開口部要有自動關閉裝置', '高度 2/3 以下', '第十一章是使用二氧化碳時', ['8_246','10_243','11_131']],
['移動式的皮管', '20 公尺以上', '', ['8_574','10_572','11_405']],
['標示燈看得清楚', '15 度角、10 公尺', '', ['4_176','13_80','14_59']],
['呼水槽減水警報', '剩一半', '', ['2_243','3_219','4_306','6_264','7_319','20_205','21_208','25_223','26_226']],
['排放管排放水量的公式', 'C=860、Δt=30℃', 'q=Ls×C÷(60×Δt);C 的單位 kcal', ['2_256','3_232','4_320','6_277','7_332','20_225','21_221','25_236','26_239']]
];
{
  const q = document.getElementById('quick'), bd = q.querySelector('.chapBody'), tb = bd.querySelector('table.qt');
  q.querySelector('h2').textContent = '重點數值速查';
  const zh = id => chapters.find(c => c.id === id.split('_')[0]).zh;
  const go = (ids, t) => '<button type="button" class="tpG" data-id="' + ids[0] + '" title="看條文">' + t + '</button>';
  const row = r => { const cs = [...new Set(r[3].map(zh))]; return '<li>' + go(r[3], r[0] + ' <small>第' + cs.join('、') + '章</small>') + '<span class="tpN"><b class="tpB">' + r[1] + '</b></span>' + (r[2] ? '<span class="tpX">' + r[2] + '</span>' : '') + '</li>'; };
  const w = document.createElement('div'); w.className = 'tpW';
  w.innerHTML = '<div class="tpSw" role="group" aria-label="數值怎麼排"><button type="button" data-v="t">同類比一比</button><button type="button" data-v="c">依章次</button><button type="button" class="tpH" aria-pressed="false">遮住數字</button></div>' +
    '<div class="tpT"><h3>容易搞混:同一類,各章數字不同</h3><nav class="tpNav">' + TOPIC.map((t, i) => '<button type="button" data-t="' + i + '">' + t[0] + '</button>').join('') + '</nav>' +
    TOPIC.map((t, i) => '<section class="tpC" id="tp' + i + '"><h4>' + t[0] + (t[1] ? '<small>' + t[1] + '</small>' : '') + '</h4><ul>' + t[2].map(row).join('') + '</ul></section>').join('') +
    '<h3>不會搞混:好幾章都是同一個數字</h3><section class="tpC tpS"><ul>' + TP_B.map(row).join('') + '</ul></section></div>';
  bd.prepend(w);
  const view = (v, save) => { q.classList.toggle('byT', v === 't'); w.querySelectorAll('[data-v]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v)); if (save) store.set('fi-qv', v); };
  view(store.get('fi-qv', 't'));
  q.addEventListener('click', e => {
    const b = e.target.closest('button'), n = q.classList.contains('tpHide') && e.target.closest('.tpB,.tpX,td b');
    if (n && !b) { n.classList.toggle('on'); return; }
    if (!b) return;
    if (b.dataset.v) { view(b.dataset.v, true); return; }
    if (b.classList.contains('tpH')) { const on = !q.classList.contains('tpHide'); q.classList.toggle('tpHide', on); b.setAttribute('aria-pressed', on); b.textContent = on ? '顯示數字' : '遮住數字'; q.querySelectorAll('.on').forEach(x => x.classList.remove('on')); return; }
    if (b.dataset.t) { document.getElementById('tp' + b.dataset.t).scrollIntoView({ block: 'start' }); return; }
    if (b.dataset.id) { const id = 'x' + b.dataset.id; jumpTo(smCh(id), id); }
  });
}
document.getElementById('overview').addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-st="tp"]')) { const b = document.querySelector('#quick [data-v="t"]'); if (b) b.click(); goSpecial('quick'); } }, true);
