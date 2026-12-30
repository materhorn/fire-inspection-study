
/* ════════════════════════════════════════════════════════════════
   第二本:消防安全設備測試報告書測試方法及判定要領
   條文、進度、背誦、查核都和檢修基準分開(紀錄鍵一律 ft- 開頭);
   拿掉本區塊與 TRB、TR_FIG 資料,檢修基準不受影響。
   ════════════════════════════════════════════════════════════════ */
const T_NAME = '消防安全設備測試報告書測試方法及判定要領';
const tN = b => '第' + b.zh + '章' + (/-1$/.test(b.id) ? '之一' : '');
const T_NO = [];
const tStr = ([l, s]) => l === '%' ? '' : Array.isArray(s) ? s.flat().map(c => c.t).join(' ') : s;
const tRows = TRB.flatMap(b => b.parts.flatMap((q, pi) => q.rows.map((r, ri) => ({ b, q, r, key: b.id + '.' + pi + '.' + ri }))));
const tBy = new Map(tRows.map(x => [x.key, x]));
const tOf = b => tRows.filter(x => x.b === b);
const tDom = k => 't' + k.replace(/\./g, '-');
/* 判定要領拆成條:細項、公式、小表格、圖都跟著上一條,不單獨算一條(第十章維持原本的算法,舊紀錄才對得上) */
const tTy = l => l.replace(/[＊*]/g, '').replace(/[a-z]/, 'a').replace(/\d+/, '1').replace(/[①-⑳]/, '①').replace(/[甲乙丙丁戊己庚]/, '甲');
const T_DEF = /^(註|備註|（單位|[A-Za-zＱ△Δ]{1,3} ?[：＝])/;
tRows.forEach(x => {
  const cl = x.cl = [], j = x.r.j;
  if (x.b.id === '10') j.forEach(([l, s]) => { if (/[甲乙丙丁戊己庚]/.test(l) && cl.length) cl[cl.length - 1].sub.push([l, s]); else cl.push({ l, s, sub: [] }); });
  else {
    const isL = e => e && e[0] && !/^[#%]$/.test(e[0]), f = j.find(isL), ty = f ? tTy(f[0]) : '';
    j.forEach(([l, s], i) => {
      const p = cl[cl.length - 1];
      if (p && (/^[#%]$/.test(l) || (l ? tTy(l) !== ty : !p.hd && (p.l || T_DEF.test(s) || p.sub.length && !/：$/.test(s))))) p.sub.push([l, s]);
      else cl.push({ l, s, sub: [], hd: !l && /：$/.test(s) && isL(j[i + 1]) && tTy(j[i + 1][0]) === ty });
    });
  }
  x.nb = cl.every(c => c.s === '—' && !c.sub.length);      // 原文判定要領只畫一條橫線:不考、不查
});
/* 測試項目、方法、判定都一樣的條文:別章已經出現過就認得出來,記過一次就算 */
const tTw = new Map();
tRows.forEach(x => {
  const s = [x.q.k, x.r.p.concat(x.r.also || []).join('>').replace(/試驗(?=>|$)/g, ''), x.r.m.map(tStr).join('|'), x.r.j.map(tStr).join('|')].join('#').replace(/[‧．、。，\s＊]/g, '') + (x.nb && x.r.m.every(e => e[1] === '—') ? x.key : '');
  x.tw = tTw.get(s) || []; x.tw.push(x); tTw.set(s, x.tw); x.rep = x.tw[0].b !== x.b;
});
let tQ = readJ('ft-qz', {}), tC = readJ('ft-ck', {}), tMask = (+store.get('ft-mask', '0') || 0) % 3, tCkOn = store.get('ft-ckm', '') === '1', tNew = false;
let tCur = null, tPgN = false;         // 目前的章;null = 總覽;tPgN = 全部章節的數字對照
const pos = { k: 0, t: 0 };
const T_NUM = /(?<=管號)S[Cc][Hh]\d+(?:以上)?|[±]?(?<![A-Za-z\d]|CNS ?)\d[\d,]*(?:\.\d+)?(?:[~～]\d+(?:\.\d+)?)? ?(?:kgf\/cm²|MJ\/kW‧h|ℓ\/min(?:\/m²)?|J\/ℓ|kcal|MPa|MΩ|m³|m²|cm|mm|kW|Kw|dB|ℓ|kg|m|秒|回路|小時|分鐘|分鍾|勒克斯\(lux\)|公分|公厘|公尺|平方公尺|平方公分|倍|度|層|個|℃|°C|%|％|A|V)(?![a-zA-Z])(?:以上|以下|以內)?|(?<![A-Za-z\d]|CNS ?)\d[\d,]*(?:\.\d+)?(?:\/\d+)?以[上下內]|(?<![\d\/])\d\/\d{1,2}(?![\d\/])前?|[一二三四五六七八九十百]+(?:平方公尺|平方公分|公尺|公分|公厘|分貝|分鐘|分鍾|小時|勒克斯\(lux\)|回路|倍)(?:以上|以下|以內)?|[一二三四五六]分之[一二三四五]|[二三四]個(?:以上|以下)?/g;
const tFr = h => h.replace(/＝(Ls[Cc])／(60Δt)/, '＝<span class="tfr"><i>$1</i><u>／</u><i>$2</i></span>').replace(/√([A-Z])/, '√<span class="tsq">$1</span>').replace(/\n/g, '<br>');
const tNum = (s, j) => {               // j = 判定要領:多標「合格的標準」
  if (s === '—') return '<span class="tda">— <small>原文只畫一條橫線</small></span>';
  const mk = (f, K) => { let o = '', p = 0; for (const m of s.matchAll(T_NUM)) { const a = m.index, b = a + m[0].length; o += f(p, a) + '<span class="tn' + (K && K.some(r => a < r[1] && b > r[0]) ? ' kn' : '') + '">' + esc(m[0]) + '</span>'; p = b; } return o + f(p, s.length); };
  const h = mk((a, b) => esc(s.slice(a, b))), fr = tFr(h);
  if (fr !== h) return fr;             // 有分數、根號的算式照原樣
  const R = exRanges(s).map(r => [r[0], r[1], 'ex']).concat(j ? stdRanges(s, tRanges).map(r => [r[0], r[1], 'ks']) : []);
  if (!R.length) return h;
  const K = j ? czRanges(s) : [];      // 數字就是標準的用綠字,條件裡的數字維持墨色
  return mk((a, b) => {
    let o = '';
    while (a < b) {
      const r = R.find(q => a >= q[0] && a < q[1]);
      const e = r ? Math.min(b, r[1]) : Math.min(b, ...R.filter(q => q[0] > a).map(q => q[0]));
      o += r && !/^\s*(?:或|及|與|和|、|至|以及)?\s*$/.test(s.slice(a, e)) ? '<span class="' + r[2] + '">' + esc(s.slice(a, e)) + '</span>' : esc(s.slice(a, e)); a = e;
    }
    return o;
  }, K);
};
const tLeaf = r => [r.p[r.p.length - 1]].concat(r.also || []).map(n => { const m = n.match(/^([^（【]+)([（【].+[）】])$/); return '<b>' + esc(m ? m[1] : n) + '</b>' + (m ? '<em>' + esc(m[2]) + '</em>' : ''); }).join('');
const tPath = r => r.p.join(' › ') + (r.also ? '、' + r.also.join('、') : '');
/* 條文裡的小表格。c(字, 是不是答案) 決定每格怎麼畫,背誦時答案會換成空格 */
const tCell = (t, a) => a && /^[^，。]{1,8}$/.test(t) && /\d/.test(t) ? '<span class="tn">' + esc(t) + '</span>' : tNum(t);
const T_VAL = t => /\d/.test(t) && t.length < 9;
function tTbl(rows, c = tCell) {
  const hn = rows[0].some(x => /應/.test(x.t) && !x.r) ? 0 : Math.max(...rows[0].map(x => x.r || 1));
  if (hn > 2) return tMx(rows, hn, c);
  return '<div class="ttw"><table class="tt">' + rows.map((r, i) => '<tr>' + r.map((x, k) => { const h = i < hn, a = ' ' + (x.r ? 'rowspan="' + x.r + '" ' : '') + (x.c ? 'colspan="' + x.c + '"' : ''); return h ? '<th' + a + '>' + esc(x.t) + '</th>' : '<td' + a + '>' + c(x.t, k > 0) + '</td>'; }).join('') + '</tr>').join('') + '</table></div>';
}
/* 保有距離那種十幾欄的大表:每種機器一張卡、一行一個距離;原表收在下面 */
function tMx(rows, hn, c) {
  const g = rows.map(() => []); rows.forEach((r, i) => { let k = 0; r.forEach(x => { while (g[i][k]) k++; for (let a = 0; a < (x.r || 1); a++) for (let b = 0; b < (x.c || 1); b++) if (g[i + a]) g[i + a][k + b] = x; }); });
  const hc = rows[0][0].c || 1, uq = l => l.filter((v, i) => v && l.indexOf(v) === i);
  const card = g.slice(hn).map(r => { const by = []; r.slice(hc).forEach((x, i) => { if (!x || !x.t || x.t === '／') return; const h = uq(g.slice(0, hn).map(z => z[i + hc])), t = h[0].t, u = h.slice(1).map(z => z.t).join(' '); const l = by[by.length - 1]; if (l && l.t === t && u) l.v.push([u, x.t]); else by.push({ t, v: [[u, x.t]] }); });
    return '<div class="mxC"><b>' + uq(r.slice(0, hc)).map(x => esc(x.t)).join(' › ') + '</b>' + by.map(l => '<div><span>' + esc(l.t) + '</span><p>' + l.v.map(([u, v]) => '<i>' + (u ? '<small>' + esc(u) + '</small>' : '') + c(v, true) + '</i>').join('') + '</p></div>').join('') + '</div>'; }).join('');
  return '<div class="mx">' + card + '</div>' + (c === tCell ? '<details class="mxO"><summary>看原表格</summary><div class="ttw"><table class="tt sm">' + rows.map((r, i) => '<tr>' + r.map(x => { const a = ' ' + (x.r ? 'rowspan="' + x.r + '" ' : '') + (x.c ? 'colspan="' + x.c + '"' : ''), h = i < hn || g[i].indexOf(x) < hc; return (h ? '<th' : '<td') + a + '>' + esc(x.t) + (h ? '</th>' : '</td>'); }).join('') + '</tr>').join('') + '</table></div></details>' : '');
}
const tFig = n => '<figure class="tfg"><img src="' + TR_FIG[n].u + '" width="' + TR_FIG[n].w + '" height="' + TR_FIG[n].h + '" alt="' + esc(n) + '(原 PDF 的圖)" loading="lazy"><figcaption>' + esc(n) + '</figcaption></figure>';
const tPara = ([l, s]) => l === '#' ? tTbl(s) : l === '%' ? tFig(s) : '<p>' + (l ? '<i class="lab">' + esc(l) + '</i>' : '') + tNum(s) + '</p>';
const tMeth = x => x.r.m.map(tPara).join('');
const tSub = e => /^[#%]$/.test(e[0]) ? tPara(e) : '<div class="ts">' + (e[0] ? '<i class="lab">' + esc(e[0]) + '</i>' : '') + '<span>' + tNum(e[1], 1) + '</span></div>';
const tClause = (x, i) => { const c = x.cl[i], ck = !c.hd && !x.nb; return '<li' + (ck ? ' data-c="' + i + '"' : ' class="hd"') + '>' + (ck ? '<span class="tck"><button type="button" data-v="1" aria-label="合格">✓</button><button type="button" data-v="2" aria-label="不合格">✗</button></span>' : '') +
  (c.l ? '<i class="lab">' + esc(c.l) + '</i>' : '') + '<div class="tx">' + tNum(c.s, 1) + c.sub.map(tSub).join('') + '</div></li>'; };
/* ── 兩本的數字對照(資料在 T_CMP):數字一律照兩本原文,只有「記法」是整理時加的 ── */
const tcDf = r => /^不同/.test(r[4]);
const T_DFN = Object.values(T_CMP).flatMap(g => g[0][0] === '兩本都有' ? g[0][1].filter(tcDf) : []).length;
const tcBtn = (c, w, id, x) => '<button type="button" class="tcC ' + w + '" ' + (w === 't' ? 'data-go="' + c[2] + '"' : 'data-b="' + id + '" ' + (c[2].peek ? 'data-peek="' + c[2].peek + '"' : 'data-k15="' + esc(c[2]) + '"')) + '>' + (x || '<i>' + (w === 't' ? '測試' : '檢修') + '</i>') + '<b>' + esc(c[0]).replace(/(?=[(（])/g, '<wbr>').replace(/(以上|以下)(?=[\d ])/g, '$1<wbr>') + '</b>' + (c[1] ? '<small>' + esc(c[1]) + '</small>' : '') + '</button>';
const tcRow = (r, id) => '<div class="tcR' + (tcDf(r) ? ' df' : '') + '"><div class="tcN"><b>' + esc(r[0]) + '</b>' + (r[1] ? '<small>' + esc(r[1]) + '</small>' : '') + (r[4] ? '<em class="' + (tcDf(r) ? 'df' : /^記法/.test(r[4]) ? 'tip' : 'eq') + '">' + esc(r[4]) + '</em>' : '') + '</div>' + tcBtn(r[2], 't', id) + tcBtn(r[3], 'k', id) + '</div>';
const tcOne = (r, id) => tcBtn(r[2] || r[3], r[2] ? 't' : 'k', id, '<span>' + esc(r[0]) + (r[1] ? '<em>' + esc(r[1]) + '</em>' : '') + '</span>');
/* 兩本都有的排成一行一件事(不一樣的放最上面);只有一本寫到的排成小卡,先收著 */
function tcGrp([t, rs], id, open) {
  if (t === '兩本都有') { const d = rs.filter(tcDf); return '<h4>兩本都有 <small>' + rs.length + ' 項' + (d.length ? ',<b>' + d.length + ' 項不一樣</b>' : ',都一樣') + '</small></h4><div class="tcG">' + d.concat(rs.filter(r => !tcDf(r))).map(r => tcRow(r, id)).join('') + '</div>'; }
  return '<details class="tcF"' + (open ? ' open' : '') + '><summary>' + t + ' <small>' + rs.length + ' 項</small></summary><div class="tcL">' + rs.map(r => tcOne(r, id)).join('') + '</div></details>';
}
function tCmpHtml(b) {
  const g = T_CMP[b.id]; if (!g) return '';
  const two = g[0][0] === '兩本都有';
  return '<details class="tcmp" open><summary><b>' + (two ? '兩本的數字對照' : '這章的數字') + '</b><small>點數字看原文</small></summary>' + g.map((x, i) => tcGrp(x, b.id, !i)).join('') + '</details>';
}
/* 全部章節的數字放在同一頁:先看兩本不一樣的 */
let tNm = 0;
const T_NMS = ['兩本不一樣的', '兩本都有的', '全部的數字'];
function tCmpAll() {
  let sum = 0;
  const h = TRB.map(b => {
    const g = T_CMP[b.id]; if (!g) return '';
    let l = g.filter(x => tNm > 1 || x[0] === '兩本都有').map(([t, rs]) => [t, tNm ? rs : rs.filter(tcDf)]).filter(x => x[1].length && !(/^加壓/.test(x[0]) && b.id !== '2'));
    if (!l.length) return ''; l.forEach(x => { sum += x[1].length; });
    return '<section class="tcS"><h3>' + tN(b) + ' ' + esc(b.title) + '<button type="button" class="tX" data-ch="' + b.id + '">看這章</button></h3>' + l.map(x => x[0] === '兩本都有' ? '<div class="tcG">' + x[1].filter(tcDf).concat(x[1].filter(r => !tcDf(r))).map(r => tcRow(r, b.id)).join('') + '</div>' : tcGrp([/^加壓/.test(x[0]) ? '加壓送水裝置(其他有消防幫浦的章也是這些數字)' : x[0], x[1]], b.id, true)).join('') + '</section>';
  }).join('');
  return { h, sum };
}
function tRenderCmp() {
  const a = tCmpAll(); tb.dataset.nm = tNm;
  tb.innerHTML = tBar() + '<div class="tBody"><header class="tHd"><span class="tSrc">測試報告書</span> <span class="tSrc k">檢修基準</span><h2>兩本的數字對照</h2></header><div class="tcSw" role="group" aria-label="要看哪些數字">' +
    T_NMS.map((t, i) => '<button type="button" data-nm="' + i + '" aria-pressed="' + (i === tNm) + '">' + t + '</button>').join('') + '</div><p class="tcT">' + a.sum + ' 項。點數字可以看那本的原文' + (tNm > 1 ? ';國家標準(CNS)的編號沒有列進來' : '') + '。</p>' + a.h +
    '<footer class="tFt"><p>數字照兩本原文,對照的方式是整理時加的。緊急電源的兩章(第二十章、第二十一章)檢修基準沒有對應的章,沒有列。</p></footer></div>';
}
/* 兩本寫得不一樣的,條文旁邊直接寫出另一本怎麼寫 */
const tX2 = (c, w, id, n) => '<button type="button" class="x2n ' + w + '" ' + (w === 't' ? 'data-go="' + c[2] + '"' : 'data-b="' + id + '" ' + (c[2].peek ? 'data-peek="' + c[2].peek + '"' : 'data-k15="' + esc(c[2]) + '"')) + '>⇄ <span>' + esc(n) + '</span> ' + (w === 't' ? '測試報告書' : '檢修基準') + '寫 <b>' + esc(c[0]) + '</b>' + (c[1] ? ' <small>' + esc(c[1]) + '</small>' : '') + '</button>';
const tDf = id => { const g = T_CMP[id]; return g && g[0][0] === '兩本都有' ? g[0][1].filter(tcDf) : []; };

/* ── 畫面 ── */
const tb = document.createElement('section'); tb.id = 'tb'; document.getElementById('main').appendChild(tb);
const swHtml = () => '<div class="bkSw" role="group" aria-label="選擇哪一本"><button type="button" data-bk="k">檢修基準<small>定期檢修</small></button><button type="button" data-bk="t">測試報告書<small>竣工測試</small></button></div>';
side.insertAdjacentHTML('afterbegin', swHtml());
side.querySelector('.brand').insertAdjacentHTML('afterend', '<div id="tSide"><div class="tsQ"><input id="tQ" type="search" autocomplete="off" placeholder="搜尋全部 ' + TRB.length + ' 章,如:60秒、揚聲器" aria-label="搜尋測試報告書"><div id="tQn"></div></div><div id="tNav"></div></div>');
document.getElementById('overview').insertAdjacentHTML('beforebegin', '<div class="bkTop">' + swHtml() + '</div>');
const kCh = b => b.k && chapters.find(c => c.id === b.k);
const groupsOf = q => { const o = []; q.rows.forEach((r, i) => { const l = o[o.length - 1]; if (l && l.n === r.p[0]) l.i.push(i); else o.push({ n: r.p[0], i: [i] }); }); return o; };
const tGn = n => esc(n.length > 15 ? n.replace(/[（【].+$/, '') : n);
/* 背誦紀錄:自己沒背過,就看別章一模一樣的那一項有沒有記得 */
const tRec = k => { if (tQ[k]) return tQ[k]; const t = tBy.get(k).tw.find(x => tQ[x.key] && tQ[x.key][2]); return t ? tQ[t.key] : null; };
const tGood = k => { const r = tRec(k); return !!(r && r[2]); };
const tCnt = b => { const l = tOf(b).filter(x => !x.nb); return { n: l.length, ok: l.filter(x => tGood(x.key)).length, wk: l.filter(x => tQ[x.key] && !tQ[x.key][2]).length, rep: l.filter(x => x.rep).length }; };
const tBar = () => '<div id="tbBar"><button type="button" class="ib" data-t="menu" aria-label="開啟目錄">☰</button><button type="button" class="ib" data-t="find" aria-label="搜尋測試報告書">⌕</button><div id="tCr"></div>' + (tCur ?
  '<div class="barA"><button type="button" class="ib tb" data-tl="here" title="背畫面上這一段,背完自動接下一段(快捷鍵 Q)"><span class="lb">背這段</span></button><button type="button" class="ib tb" data-t="mask"><span class="lb">遮答案</span></button><button type="button" class="ib tb" data-t="ck"><span class="lb">查核</span></button></div>' : tPgN ? '<button type="button" class="ib tb" data-t="mask"><span class="lb">遮答案</span></button>' : '') + '</div><div class="bkTop">' + swHtml() + '</div><div id="tRes" hidden></div>';
function tRender() {
  document.body.classList.toggle('tHome', !tCur);
  if (tCur) tRenderCh(tCur); else if (tPgN) tRenderCmp(); else tRenderHome();
  tNavR(); tPaint(); tMode(); markBk();
}
/* 總覽:每章一張卡,看得到背了多少;掃描圖的兩章老實寫沒收錄 */
function tRenderHome() {
  const last = TRB.find(b => b.id === store.get('ft-cur', ''));
  tb.innerHTML = tBar() + '<div class="tBody"><div id="tStudy"></div>' +
    (last ? '<button type="button" class="rsm" data-ch="' + last.id + '"><b>上次看的條文</b><span class="lb">' + tN(last) + ' ' + esc(last.title) + '</span></button>' : '') + '<div class="ovGroup"><h3>各章 <small>' + TRB.length + ' 章' + (T_NO.length ? ',另有 ' + T_NO.length + ' 章原檔是掃描圖,還沒收錄' : '') + '</small></h3><div class="rwG">' +
    TRB.map(b => { const no = T_NO.filter(z => z.after === b.id); return '<div class="chRow thRw" data-ch="' + b.id + '"><button type="button" class="rwN" data-ch="' + b.id + '"><small>' + tN(b) + '</small><b>' + esc(b.title) + '</b></button><span class="ovSt"></span><button type="button" class="ovLn" data-tl="ln" title="一段一段來:讀一段、背一段,自動接下一段"></button><div class="ovAct"><button type="button" class="ovGo" data-tl="ck" title="逐條按合格、不合格">查核</button></div></div>' +
      no.map(z => '<div class="chRow no"><div class="rwN"><small>' + z.n + '</small><b>' + z.t + '</b></div><span class="ovSt">還沒收錄</span></div>').join(''); }).join('') + '</div></div>' + colKey(true) +
    '<footer class="tFt"><p>出處:' + T_NAME + '(內政部消防署法令查詢系統,109/06/05 修正),條文照錄。</p><p>「和前面的章相同」是比對出來的:測試項目、方法、判定要領三樣都一樣才算,標點不同不計。相同的項目在哪一章背過都算數。</p></footer></div>';
}
const tMk = r => JSON.stringify(r.m);
const tFull = el => { const m = el && el.querySelector('.tM.same'); if (m) m.classList.remove('same'); };
function tRenderCh(b) {
  const k = kCh(b), c = tCnt(b), i = TRB.indexOf(b), pv = TRB[i - 1], nx = TRB[i + 1], cmp = tCmpHtml(b);
  tb.innerHTML = tBar() + '<div class="tBody"><header class="tHd"><span class="tSrc">測試報告書</span><h2>' + tN(b) + ' ' + esc(b.title) + '</h2><div class="tSt"></div><div class="tLnB"></div>' +
    (k ? '<button type="button" class="tX" data-t="other">⇄ 看檢修基準的同一種設備(第' + esc(k.zh) + '章)</button>' : '') +
    (c.rep > 2 ? '<button type="button" class="tX tNw" data-t="new" aria-pressed="false">只看前面沒出現過的 ' + (c.n - c.rep) + ' 項<small>其他 ' + c.rep + ' 項和前面的章相同</small></button>' : '') + '</header>' +
    (b.nt ? '<div class="tNt">' + b.nt.map(s => '<p>' + esc(s) + '</p>').join('') + '</div>' : '') + '<div class="tCkBar"></div>' + cmp +
    b.parts.map((q, pi) => '<section class="tP" id="tp' + pi + '"><h3>' + (q.k ? '<i>' + esc(q.k) + '</i>' + esc(q.name) : '測試項目') + '</h3><div class="tCols" aria-hidden="true"><span>測試項目</span><span>測試方法</span><span>判定要領</span></div>' +
      groupsOf(q).map((g, gi) => { const f = g.n.match(/^([^（【]+)([（【].+)$/);
        return '<div class="tG" id="tg' + pi + '-' + gi + '"><div class="tGh"><b>' + esc(f ? f[1] : g.n) + (f && g.i.some(i => q.rows[i].p.length > 1) ? '<small>' + esc(f[2]) + '</small>' : '') + '</b><span class="tGn"></span><button type="button" data-t="qzg">背這組</button></div>' +
        g.i.map((i, gn) => { const key = b.id + '.' + pi + '.' + i, x = tBy.get(key), r = x.r, mid = r.p.slice(1, -1), md = mid.join('›');
          /* 同一個小項連續好幾列:小標題只寫一次;測試方法和上一列一樣的不重複顯示(點一下可以展開) */
          const at = n => g.i[n] === undefined ? null : q.rows[g.i[n]], sm = z => z && z.p.slice(1, -1).join('›') === md, pr = at(gn - 1), fst = md && !sm(pr) && sm(at(gn + 1)), lst = md && sm(pr) && !sm(at(gn + 1)), inG = md && (sm(pr) || sm(at(gn + 1)));
          const same = pr && !fst && tMk(pr) === tMk(r), df = tDf(b.id).filter(z => z[2][2] === key);
          return (fst ? '<div class="tSg"><div class="tSh">' + mid.map(esc).join('<i>›</i>') + '</div>' : '') + '<div class="tR' + (x.rep ? ' rep' : '') + '" id="' + tDom(key) + '" data-k="' + key + '"><div class="tN">' + (mid.length && !inG ? '<small>' + mid.map(esc).join(' › ') + ' ›</small>' : '') + tLeaf(r) + '<span class="tMk"></span>' + (x.rep ? '<button type="button" class="tSm" data-go2="' + x.tw[0].key + '">同' + tN(x.tw[0].b) + '</button>' : '') + '</div>' +
            '<div class="tM' + (same ? ' same' : '') + '"><i class="tc">測試方法</i>' + (same ? '<button type="button" class="tSa" data-t="same" title="點一下看全文">〃 同上一項</button>' : '') + tMeth(x) + '</div><div class="tJ"><i class="tc">判定要領</i><ul>' + x.cl.map((c, i) => tClause(x, i)).join('') + '</ul>' + df.map(z => tX2(z[3], 'k', b.id, z[0])).join('') + '</div></div>' + (lst ? '</div>' : ''); }).join('') + '</div>'; }).join('') + '</section>').join('') +
    '<nav class="tPg' + (nx ? '' : ' end') + '">' + (pv ? '<button type="button" data-ch="' + pv.id + '"><small>‹ 上一章</small>' + tN(pv) + ' ' + esc(pv.title) + '</button>' : '<span></span>') + (nx ? '<button type="button" data-ch="' + nx.id + '"><small>下一章 ›</small>' + tN(nx) + ' ' + esc(nx.title) + '</button>' : '') + '</nav>' +
    '<footer class="tFt"><p>出處:' + T_NAME + '(內政部消防署法令查詢系統,109/06/05 修正)' + tN(b) + ',條文照錄。' + (cmp ? '上方「兩本的數字對照」與「記法」是整理時加的。' : '') + '</p>' +
    (b.id === '10' ? '<p>原文就是這樣寫,照錄沒有改:「1.5以下之高度」沒有單位、「檢知之瓦對空氣比重」、「使用繼器者」、「拆下品」。</p>' : b.ow ? '<p>原文就是這樣寫,照錄沒有改:' + b.ow.map(s => '「' + esc(s) + '」').join('、') + '。</p>' : '') + (b.fx || []).map(s => '<p>' + esc(s) + '</p>').join('') + (/ℓ/.test(JSON.stringify(b.parts)) ? '<p>公升的符號一律寫成「ℓ」,免得和數字 1 看錯。</p>' : '') + '</footer></div>';
}
function tNavR() {
  document.getElementById('tNav').innerHTML = '<a class="tnH' + (tCur || tPgN ? '' : ' on') + '" data-ch="">設備總覽</a><a class="tnH' + (tPgN ? ' on' : '') + '" data-ch="n">兩本的數字對照<em>' + T_DFN + ' 項不一樣</em></a>' + TRB.map(b => '<a class="tnB' + (b === tCur ? ' cur' : '') + '" data-ch="' + b.id + '"><span><small>' + tN(b) + '</small>' + esc(b.title) + '</span><em></em></a>' + (b !== tCur ? '' : '<div class="tnS">' + (T_CMP[b.id] ? '<a data-to="cmp"><span>' + (T_CMP[b.id][0][0] === '兩本都有' ? '兩本的數字對照' : '這章的數字') + '</span></a>' : '') +
    b.parts.map((q, pi) => (q.k ? '<div class="tnP">' + esc(q.k) + '、' + esc(q.name) + '</div>' : '') + groupsOf(q).map((g, gi) => '<a data-to="tg' + pi + '-' + gi + '"><span>' + tGn(g.n) + '</span><em></em></a>').join('')).join('') + '</div>') +
    T_NO.filter(z => z.after === b.id).map(z => '<div class="tnB no"><span><small>' + z.n + '</small>' + z.t + '</span><em>未收錄</em></div>').join('')).join('');
  tNavS();
}
function tNavS() { const nv = document.getElementById('tNav'), c = nv.querySelector('.cur'); nv.scrollTop = c ? c.offsetTop - nv.offsetTop - 6 : 0; }
/* 換章。id 空白 = 總覽 */
function tShow(id, keep) {
  tCur = TRB.find(b => b.id === id) || null; tPgN = id === 'n'; tNew = false; if (tCur) store.set('ft-cur', tCur.id);
  tb.classList.remove('finding', 'onlyNew'); tIn.value = ''; document.getElementById('tQn').textContent = ''; tRender(); tHash(); if (!keep) window.scrollTo({ top: 0, behavior: 'instant' }); tSpy();
}
function tOpenRow(k, fl) {
  const x = tBy.get(k); if (tCur !== x.b) tShow(x.b.id, true); if (tNew && x.rep) tOnlyNew(false);
  const el = document.getElementById(tDom(k)); el.scrollIntoView({ block: el.offsetHeight > innerHeight * .7 ? 'start' : 'center', behavior: 'instant' }); tFull(el); if (fl !== false) flash(el); return el;
}
function tOnlyNew(v) {
  tNew = v; tb.classList.toggle('onlyNew', v); const b = tb.querySelector('[data-t="new"]'); if (b) { b.setAttribute('aria-pressed', v); b.firstChild.textContent = v ? '顯示全部 ' + tCnt(tCur).n + ' 項' : '只看前面沒出現過的 ' + (tCnt(tCur).n - tCnt(tCur).rep) + ' 項'; }
  tb.querySelectorAll('.tG,.tP,.tSg').forEach(g => { g.hidden = v && !g.querySelector('.tR:not(.rep)'); });
}
function tPaint() {
  const tot = { n: 0, ok: 0, wk: 0 };
  TRB.forEach(b => { const c = tCnt(b); tot.n += c.n; tot.ok += c.ok; tot.wk += c.wk;

    const h = tb.querySelector('.thRw[data-ch="' + b.id + '"]'); if (h) { h.querySelector('.ovSt').textContent = c.wk ? '不熟 ' + c.wk : ''; h.querySelector('.rwN').title = '看' + tN(b) + '的條文\n記得 ' + c.ok + '/' + c.n + ' 項' + (c.rep > 2 ? '\n' + c.rep + ' 項和前面的章相同' : ''); }
  });
  const st = c => '<span>記得 <b>' + c.ok + '</b> / ' + c.n + ' 項' + (c.wk ? ',<b class="n">' + c.wk + '</b> 項不熟' : '') + '</span>', sEl = tb.querySelector('.tSt'); if (!sEl) return;
  if (!tCur) return;
  sEl.innerHTML = st(tCnt(tCur));
  const all = tOf(tCur).filter(x => !x.nb).flatMap(x => x.cl.flatMap((c, i) => c.hd ? [] : [x.key + '.' + i])), y = all.filter(k => tC[k] === 1).length, n = all.filter(k => tC[k] === 2).length;
  tb.querySelector('.tCkBar').innerHTML = '<b>查核</b><span>✓ ' + y + ' · <span class="n">✗ ' + n + '</span> · 還有 ' + (all.length - y - n) + ' 條</span>' + (n ? '<button type="button" data-t="ngs">看下一個 ✗</button>' : '') + (y + n ? '<button type="button" data-t="ckc">清除本章查核</button>' : '<small>每一條前面按 ✓ 或 ✗,再按一次取消</small>');
  tb.querySelectorAll('.tR').forEach(el => {
    const k = el.dataset.k, r = tRec(k), m = el.querySelector('.tMk'); m.textContent = r ? (r[2] ? '記得' : '不熟') : ''; m.className = 'tMk' + (r ? (r[2] ? ' o' : ' n') : '');
    el.querySelectorAll('li[data-c]').forEach(li => { const v = tC[k + '.' + li.dataset.c] || 0; li.classList.toggle('ok', v === 1); li.classList.toggle('ng', v === 2); li.querySelectorAll('.tck button').forEach(z => z.setAttribute('aria-pressed', +z.dataset.v === v)); });
  });
  tb.querySelectorAll('.tG').forEach(g => { const l = [...g.querySelectorAll('.tR')].filter(e => !tBy.get(e.dataset.k).nb), o = l.filter(e => tGood(e.dataset.k)).length; g.querySelector('.tGn').textContent = l.length ? o + ' / ' + l.length : ''; g.querySelector('[data-t="qzg"]').hidden = !l.length; const a = document.querySelector('#tNav a[data-to="' + g.id + '"] em'); if (a) { a.textContent = l.length ? o + '/' + l.length : ''; a.classList.toggle('all', l.length && o === l.length); } });
}
const T_MASK = ['遮答案', '遮:數值', '遮:判定'];
function tMode() {
  document.body.classList.toggle('tM1', tMask === 1); document.body.classList.toggle('tM2', tMask === 2); document.body.classList.toggle('tCk', tCkOn);
  tb.querySelectorAll('.tR .on,.tcC.on').forEach(e => e.classList.remove('on'));
  const m = tb.querySelector('[data-t="mask"]'), c = tb.querySelector('[data-t="ck"]'); if (!m) return;
  m.querySelector('.lb').textContent = T_MASK[tMask]; m.setAttribute('aria-pressed', tMask > 0); if (c) c.setAttribute('aria-pressed', tCkOn);
}
function setTMask(v) { tMask = v % 3; store.set('ft-mask', String(tMask)); tMode(); toast(['已全部顯示', '數值先遮住:想好再點一下看答案', '判定要領先遮住:看測試項目和方法想一想,再點一下看答案'][tMask], [], 3500); }

/* ── 換書:各自記住讀到哪裡 ── */
const markBk = () => document.querySelectorAll('.bkSw button').forEach(b => b.setAttribute('aria-pressed', (b.dataset.bk === 't') === bookT));
function setBook(t, keep) {
  t = !!t;
  if (t !== bookT) {
    pos[bookT ? 't' : 'k'] = window.scrollY; bookT = t;
    if (t && !tb.firstChild) tRender();
    document.body.classList.toggle('bookT', t); hideToast(); moreShow(false);
    document.title = t ? T_NAME + '|易讀版' : '消防安全設備及必要檢修項目檢修基準|易讀版';
    const op = document.querySelector('#chapters > .chap.open'); if (t) tHash(); else setHash(op ? op.id.slice(2) : '');
    if (!keep) window.scrollTo({ top: pos[t ? 't' : 'k'], behavior: 'instant' });
    if (t) { tNavS(); tSpy(); } else updateBar();
  }
  markBk();
}
const tId = () => tPgN ? 'n' : tCur ? tCur.id : '';
const tHash = () => { try { history.replaceState(history.state, '', '#tr' + tId()); } catch (_) {} };
function tGo(id, fl) {
  const el = document.getElementById(id); if (!el) return; if (el.hidden) tOnlyNew(false);
  el.scrollIntoView({ block: 'start' }); if (fl) flash(el);
}
const T_UP = '<button type="button" class="crH" data-ch="" title="回設備總覽">總覽</button>';
function tSpy() {
  tb.style.setProperty('--tbh', document.getElementById('tbBar').offsetHeight + 'px');
  if (!tCur) { document.getElementById('tCr').innerHTML = tPgN ? T_UP + '<b>兩本的數字對照</b><span>' + T_NMS[tNm] + '</span>' : '<b>設備總覽</b><span>' + TRB.length + ' 章</span>'; return; }
  let cur = null; tb.querySelectorAll('.tG').forEach(g => { if (!g.hidden && g.getBoundingClientRect().top < innerHeight * .35) cur = g; });
  const q = cur ? cur.closest('.tP').querySelector('h3').textContent.replace(/^[甲乙丙]/, '') : '';
  document.getElementById('tCr').innerHTML = T_UP + '<b>' + tN(tCur) + '</b><span>' + esc(tCur.title) + (cur ? ' › ' + (/^測試項目$/.test(q) ? '' : esc(q) + ' › ') + esc(cur.querySelector('.tGh b').firstChild.textContent) : '') + '</span>';
  document.querySelectorAll('#tNav a[data-to]').forEach(a => a.classList.toggle('on', !!cur && a.dataset.to === cur.id));
}
let tSp = 0; window.addEventListener('scroll', () => { if (bookT && !tSp) tSp = setTimeout(() => { tSp = 0; if (bookT) tSpy(); }, 120); }, { passive: true });
/* 從測試報告書跳到檢修基準某一條,可一鍵回來 */
const kFind = (id, s) => { const k = kCh(TRB.find(b => b.id === id)); if (!k.rendered) renderChapter(k); const l = flatIdx.filter(f => f.chId === k.id && f.text.indexOf(s) >= 0); return [k, l.find(f => /^表/.test(s) && f.text.indexOf(s) === 0) || l[0]]; };
function toK2(id, s) { const [k, f] = kFind(id, s); if (f) toK(() => jumpTo(k, f.nodeId)); }
function toK(fn) { setBook(false, true); fn(); toast('這裡是「檢修基準」', [{ t: '⇄ 回測試報告書剛才的位置', pri: true, fn: () => setBook(true) }], 15000); }

document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('.bkSw button'); if (!b) return; const t = b.dataset.bk === 't'; if (t && bookT && tCur) tShow(''); else setBook(t); if (isMobile()) drawer(false); });
document.getElementById('tNav').addEventListener('click', e => {
  const a = e.target.closest('a'); if (!a) return; tClear();
  if (a.dataset.to === 'cmp') { const d = tb.querySelector('.tcmp'); d.open = true; d.scrollIntoView({ block: 'start' }); } else if (a.dataset.to) tGo(a.dataset.to, true); else tShow(a.dataset.ch);
  if (isMobile()) drawer(false);
});
tb.addEventListener('click', e => {
  const im = e.target.closest('.tfg'); if (im) { im.classList.toggle('big'); return; }
  const tl = e.target.closest('[data-tl]'); if (tl) { tlClick(tl); return; }
  const ch = e.target.closest('[data-ch]'); if (ch) { tShow(ch.dataset.ch); return; }
  const g2 = e.target.closest('[data-go2]');
  if (g2) { const from = g2.closest('.tR') && g2.closest('.tR').dataset.k, s = tIn.value, y = window.scrollY; if (s) tClear(); tOpenRow(g2.dataset.go2);
    toast('這裡是' + tN(tBy.get(g2.dataset.go2).b), [from ? { t: '回' + tN(tBy.get(from).b) + '剛才的位置', pri: true, fn: () => tOpenRow(from) } : { t: '回搜尋結果', pri: true, fn: () => { tIn.value = s; tFilter(); window.scrollTo({ top: y, behavior: 'instant' }); } }], 12000); return; }
  const c = e.target.closest('.tcC,.x2n');
  if (c) {
    if (tMask && !c.classList.contains('on')) { c.classList.add('on'); return; }
    if (c.dataset.go) { const id = tId(), y = window.scrollY; tOpenRow(c.dataset.go); toast('這裡是測試報告書' + tN(tCur) + '的條文', [{ t: '回數字對照', pri: true, fn: () => { if (tId() !== id) tShow(id, true); window.scrollTo({ top: y, behavior: 'instant' }); } }], 12000); }
    else if (c.dataset.k15 || !openPeek(c.dataset.peek)) toK2(c.dataset.b, c.dataset.k15 || c.dataset.peek);
    return;
  }
  const nm = e.target.closest('[data-nm]'); if (nm) { tNm = +nm.dataset.nm; tRender(); tSpy(); return; }
  const v = e.target.closest('.tck button');
  if (v) { const k = v.closest('.tR').dataset.k + '.' + v.closest('li').dataset.c, n = +v.dataset.v; if (tC[k] === n) delete tC[k]; else tC[k] = n; store.set('ft-ck', JSON.stringify(tC)); tPaint(); return; }
  const b = e.target.closest('[data-t]');
  if (b) {
    const a = b.dataset.t;
    if (a === 'menu') drawer(true);
    else if (a === 'same') tFull(b.closest('.tR'));
    else if (a === 'qz') tzStart((tNew ? tOf(tCur).filter(x => !x.rep) : tOf(tCur)).map(x => x.key), tN(tCur) + ' ' + tCur.title);
    else if (a === 'qzg') { const g = b.closest('.tG'); tzStart([...g.querySelectorAll('.tR')].map(r => r.dataset.k).filter(k => !tNew || !tBy.get(k).rep), g.querySelector('.tGh b').firstChild.textContent, true); }

    else if (a === 'new') { tOnlyNew(!tNew); tSpy(); }
    else if (a === 'mask') setTMask(tMask + 1);
    else if (a === 'more') { tMore += 60; tFilter(); }
    else if (a === 'ck') { tCkOn = !tCkOn; store.set('ft-ckm', tCkOn ? '1' : '0'); tMode(); toast(tCkOn ? '每一條前面都可以按 ✓ 合格 或 ✗ 不合格' : '查核按鈕已收起,紀錄還在', [], 3000); }
    else if (a === 'ckc') { const o = tC; tC = Object.fromEntries(Object.entries(tC).filter(([k]) => !k.startsWith(tCur.id + '.'))); const sv = () => { store.set('ft-ck', JSON.stringify(tC)); tPaint(); }; sv(); toast('已清除本章的查核紀錄(只清測試報告書)', [{ t: '復原', fn: () => { tC = o; sv(); } }], 9000); }
    else if (a === 'ngs') { const l = [...tb.querySelectorAll('li.ng')], y = innerHeight * .5 + 4, n = l.find(x => x.getBoundingClientRect().top > y) || l[0]; if (n) { if (tNew) tOnlyNew(false); n.scrollIntoView({ block: 'center' }); flash(n); } }
    else if (a === 'other') toK(() => focusChapter(kCh(tCur), { instant: true }));
    return;
  }
  if (tMask === 1) { const n = e.target.closest('.tR .tn'); if (n) n.classList.toggle('on'); }
  else if (tMask === 2) { const j = e.target.closest('.tR .tJ'); if (j) j.classList.toggle('on'); }
});
/* 搜尋:一次找全部的章;各章一模一樣的條文只列一次,後面標出還在哪幾章 */
const tIn = document.getElementById('tQ'); let tMore = 60;
const T_SAME = { 'ℓ': 'l', '昇': '升', '臺': '台', '銹': '鏽', '汙': '污', '²': '2', '³': '3' }, tFold = s => fold(s.replace(/[ℓ昇臺銹汙²³]/g, c => T_SAME[c]));
const tHay = x => x.hay || (x.hay = [tPath(x.r)].concat(x.r.m.map(tStr), x.r.j.map(tStr)).map(s => tFold(s)));
const tHi = (s, q) => { const f = tFold(s); let o = '', p = 0, i = 0; while ((i = f.t.indexOf(q, i)) >= 0) { const a = f.map[i], b = f.map[i + q.length - 1] + 1; if (a >= p) { o += esc(s.slice(p, a)) + '<mark>' + esc(s.slice(a, b)) + '</mark>'; p = b; } i += q.length; } return o + esc(s.slice(p)); };
function tFilter() {
  const raw = tIn.value.trim(), q = tFold(raw).t, box = tb.querySelector('#tRes'); if (!box) return;
  tb.classList.toggle('finding', !!q); box.hidden = !q; document.getElementById('tQn').textContent = '';
  if (!q) { box.innerHTML = ''; return; }
  const hit = tRows.filter(x => tHay(x).some(f => f.t.indexOf(q) >= 0)), uni = hit.filter(x => x.tw[0] === x), ch = TRB.filter(b => tFold(b.title).t.indexOf(q) >= 0);
  const snip = x => { const l = x.r.m.concat(x.r.j).map(tStr).filter(s => tFold(s).t.indexOf(q) >= 0); const s = l.length ? l : [tStr(x.r.j[0])]; return s.slice(0, 2).map(s => { const i = tFold(s).map[tFold(s).t.indexOf(q)] || 0, a = i > 60 ? i - 40 : 0; return '<p>' + (a ? '…' : '') + tHi(s.slice(a, a + 150), q) + (s.length > a + 150 ? '…' : '') + '</p>'; }).join(''); };
  let last = null, h = '';
  uni.slice(0, tMore).forEach(x => { if (x.b !== last) { h += '<h3>' + tN(x.b) + ' ' + esc(x.b.title) + '</h3>'; last = x.b; }
    const o = x.tw.filter(y => y.b !== x.b); h += '<div class="tRs"><button type="button" data-go2="' + x.key + '"><b>' + tHi(x.r.p.join(' › ') + (x.r.also ? '、' + x.r.also.join('、') : ''), q) + '</b>' + snip(x) + '</button>' + (o.length ? '<div class="tRo">一樣的條文也在:' + o.map(y => '<button type="button" data-go2="' + y.key + '">' + tN(y.b) + '</button>').join('') + '</div>' : '') + '</div>'; });
  const m = hit.length ? '找到 ' + uni.length + ' 項' + (hit.length > uni.length ? '(各章重複的算一項)' : '') : '';
  box.innerHTML = '<div class="tRh"><b>「' + esc(raw) + '」</b>' + (m || (ch.length ? '' : '這本找不到')) + '</div>' + (ch.length ? '<div class="tRc">' + ch.map(b => '<button type="button" data-ch="' + b.id + '">' + tN(b) + ' ' + tHi(b.title, q) + '</button>').join('') + '</div>' : '') + h + (uni.length > tMore ? '<button type="button" class="tX" data-t="more">再顯示 60 項(還有 ' + (uni.length - tMore) + ' 項)</button>' : '');
  document.getElementById('tQn').textContent = m || (ch.length ? '' : '這本找不到「' + raw + '」');
}
const tClear = () => { if (tIn.value) { tIn.value = ''; tFilter(); } };
let tTm = 0; tIn.addEventListener('input', () => { clearTimeout(tTm); tTm = setTimeout(() => { tMore = 60; tFilter(); window.scrollTo({ top: 0, behavior: 'instant' }); }, 120); });
tIn.addEventListener('keydown', e => { if (e.key === 'Enter' && isMobile()) drawer(false); });

/* ── 背誦:題目 = 測試項目 + 測試方法原文;答案 = 判定要領原文挖空,一條一條翻 ── */
const tz = document.createElement('div'); tz.id = 'trz'; tz.className = 'dlg'; tz.setAttribute('role', 'dialog'); tz.setAttribute('aria-modal', 'true'); tz.setAttribute('aria-label', '背測試報告書');
tz.innerHTML = '<div class="box"><div class="qzTop"><b class="qzT"></b><span class="qzN"></span><button type="button" data-a="close">關閉</button></div><div class="qzBar"><i></i></div><div class="qzBody"></div><div class="qzAct"></div><div class="qzKey">鍵盤:空白鍵 看答案 · 1 記得 · 2 不熟 · ← 上一題 · → 跳過 · Esc 關閉</div></div>';
document.body.appendChild(tz); tz.addEventListener('click', e => { if (e.target === tz) tzClose(); });
let Z = null;
function tzStart(ids, title, all) {
  ids = ids.filter(k => !tBy.get(k).nb); if (!ids.length) return;
  const left = ids.filter(k => !tGood(k)), l = all || !left.length ? ids : left;
  Z = { ids: l, i: 0, title, res: {} }; dlgShow(tz, true); tzPaint();
  if (!all && left.length && left.length < ids.length) toast('記得的 ' + (ids.length - left.length) + ' 項先跳過', [], 2500);
}
function tzClose() { dlgShow(tz, false); tPaint(); }
/* 這本的挖空:數字(含括號裡的 65秒、0.6m)一律要背;「無因 A、B、C 等而…」只挖 A、B、C;其餘沿用檢修基準的規則 */
const T_REF = /下表|下列|^以下操作/;
function tRanges(s) {
  const out = [], zone = [], hit = (a, b, l) => l.some(r => a < r[1] && b > r[0]);
  if (s === '—') return out;
  const fm = s.match(/^([A-Za-zＱ]{1,2}＝)(.*[KL].*)$/); if (fm) return [[fm[1].length, s.length]];
  for (const m of s.matchAll(T_NUM)) if (!/^[二三四]個$/.test(m[0])) out.push([m.index, m.index + m[0].length]);
  if (T_DEF.test(s)) return out;
  for (const m of s.matchAll(/(無因|不會因)([^，。]+?)等而[^，。]*/g)) { zone.push([m.index, m.index + m[0].length]); let p = m.index + m[1].length; m[2].split('、').forEach(w => { out.push([p, p + w.length]); p += w.length + 1; }); }
  for (const m of s.matchAll(/([^，、。在]+上)或([^，、。]+上)不會造成(妨礙)(?:之位置，且保有(.+?)。)?/g)) {
    zone.push([m.index, m.index + m[0].length]); [1, 2, 3, 4].forEach(i => { if (m[i]) { const a = m.index + m[0].indexOf(m[i], i > 2 ? m[1].length + m[2].length : 0); out.push([a, a + m[i].length]); } });
  }
  czRanges(s).forEach(([a, b]) => {
    let t = s.slice(a, b); if (/^以下其中|^一個$/.test(t)) return;
    if (/^區別./.test(t)) { a += 2; t = s.slice(a, b); }
    const f = t.match(/時得免設$/); if (f) b -= 3;
    if (t === '其' || T_REF.test(t)) return;
    if (t === '品' && s.slice(a - 2, a) === '認可') a -= 2;
    if (/^(礙|誤$|人駐守)/.test(t) && s[a - 1] === '無') { a--; if (/對象外$/.test(t)) b--; }
    const v = t.match(/^(變形)(等?[而並])(.+)$/);
    if (v && !hit(a, b, out) && !hit(a, b, zone)) { out.push([a, a + 2], [a + 2 + v[2].length, b]); return; }
    if (!hit(a, b, out) && !hit(a, b, zone)) out.push([a, b]);
  });
  return out.sort((x, y) => x[0] - y[0]);
}
const tBtn = t => '<button type="button" class="qzB" data-a="' + esc(t) + '" style="min-width:' + Math.max(2.6, Math.min(12, t.length * .95)) + 'em">?</button>';
const tBlank = s => { const rs = tRanges(s); let o = '', p = 0; rs.forEach(([a, b]) => { o += esc(s.slice(p, a)) + tBtn(s.slice(a, b)); p = b; }); return { h: (o + esc(s.slice(p))).replace(/\n/g, '<br>'), n: rs.length }; };
const tzCell = (t, a) => !a ? esc(t) : T_VAL(t) ? tBtn(t) : tBlank(t).h;
/* 沒有可以挖的字就整行先模糊;「…如下:」和公式符號說明是線索,直接看得到 */
const tzLine = ([l, s], i) => { if (l === '#') return tTbl(s, tzCell); if (l === '%') return tFig(s); const k = tBlank(s); return '<div class="' + (k.n || /[：:]$/.test(s) || T_DEF.test(s) || T_REF.test(s) ? '' : 'wh') + (i ? ' sb' : '') + '">' + (l ? '<i class="lab">' + esc(l) + '</i>' : '') + '<span>' + k.h + '</span></div>'; };
function tzPaint() {
  const body = tz.querySelector('.qzBody'), n = Z.ids.length;
  tz.querySelector('.qzT').textContent = '測試報告書 · ' + Z.title; tz.querySelector('.qzBar i').style.width = Math.min(Z.i, n) / n * 100 + '%';
  tz.querySelector('.qzKey').hidden = Z.i >= n;
  if (Z.i >= n) {
    const ng = Z.ids.filter(k => Z.res[k] === 0), ok = Z.ids.filter(k => Z.res[k] === 1).length;
    tz.querySelector('.qzN').textContent = '背完了';
    body.innerHTML = '<div class="qzEnd"><div class="qzSum"><div class="o"><b>' + ok + '</b><span>記得</span></div><div class="n"><b>' + ng.length + '</b><span>不熟</span></div></div>' + (ng.length ? '<h4>不熟的項目</h4><ol>' + ng.map(k => { const x = tBy.get(k); return '<li><small>' + tN(x.b) + ' ' + esc(tPath(x.r)) + '</small><div>' + x.r.j.map(tPara).join('') + '</div></li>'; }).join('') + '</ol>' : ok ? '<p class="qzAll">全部都記得,很好!</p>' : '') + '</div>';
    tz.querySelector('.qzAct').innerHTML = (ng.length ? '<button type="button" class="show" data-a="again">再練這 ' + ng.length + ' 項</button>' : '') + tlNext(ng.length) + '<button type="button" class="sub" data-a="close">關閉</button>';
    return;
  }
  const x = tBy.get(Z.ids[Z.i]), r = tRec(x.key);
  tz.querySelector('.qzN').textContent = '第 ' + (Z.i + 1) + ' / ' + n + ' 項';
  body.innerHTML = '<div class="qzP"><span class="tSrc">測試報告書</span> ' + tN(x.b) + (x.q.name ? ' · ' + esc(x.q.name) : '') + '</div><div class="qzJQ">測試「<b>' + esc(tPath(x.r)) + '</b>」,怎樣才算合格?</div>' +
    '<div class="qzCk tzM"><b>測試方法</b>' + tMeth(x) + '</div><div class="qzTl"><span>把空格裡的合格標準想出來</span><button type="button" data-a="hint">給首字</button></div><ul class="tzJ">' +
    x.cl.map((c, i) => '<li' + (c.hd ? ' class="hd"' : ' class="qh" data-i="' + i + '"') + '>' + [[c.l, c.s]].concat(c.sub).map(tzLine).join('') + '</li>').join('') + '</ul>' +
    '<div class="qzLast">' + (r ? '上次:' + (r[2] ? '記得' : '<b>不熟</b>') + '(記得 ' + r[0] + ' 次、不熟 ' + r[1] + ' 次)' + (tQ[x.key] ? '' : ',在一樣的條文背的') : '第一次背這項') + '</div>';
  body.scrollTop = 0; tzAct();
}
function tzAct() {
  const l = [...tz.querySelectorAll('.tzJ li[data-i]')], h = l.filter(x => x.classList.contains('qh')); l.forEach(x => x.classList.toggle('now', l.length > 1 && x === h[0]));
  tz.querySelector('.qzAct').innerHTML = (Z.i ? '<button type="button" class="sub" data-a="prev" aria-label="上一題">←</button>' : '') + (h.length
    ? '<button type="button" class="show" data-a="show">' + (l.length > 1 ? '看這一條答案 <small>' + (l.length - h.length) + ' / ' + l.length + '</small>' : '看答案') + '</button>' + (l.length > 1 ? '<button type="button" class="sub" data-a="all">全部翻開</button>' : '') + '<button type="button" class="sub" data-a="skip">跳過</button>'
    : '<button type="button" class="ng" data-a="ng">✗ 不熟</button><button type="button" class="ok" data-a="ok">✓ 記得</button><button type="button" class="sub" data-a="src">看條文</button>');
}
const tzOpen = li => { li.classList.remove('qh', 'now'); li.querySelectorAll('.qzB').forEach(openB); };
/* 記一次作答,間隔和檢修基準一樣(1→3→7→14→30 天,不熟的明天再出);紀錄 = [記得次數, 不熟次數, 最近一次, 日期, 盒號, 下次複習日] */
const tDueR = r => r[5] || (r[3] ? addDays(r[3], 1) : today());      // 以前的紀錄沒有日期,當作今天該複習
function tSet(k, v) {
  const r = tQ[k] || (tRec(k) || [0, 0, 0]).slice(), early = v && r[2] && r[3] && tDueR(r) > today();
  if (early && !r[5]) r[5] = tDueR(r);
  r[v ? 0 : 1]++; r[2] = v ? 1 : 0; r[3] = today();
  if (!early) { r[4] = v ? Math.min((r[4] || 0) + 1, 5) : 0; r[5] = addDays(today(), GAP[r[4]]); }
  tQ[k] = r; store.set('ft-qz', JSON.stringify(tQ)); return r;
}
function tzMark(v) { const k = Z.ids[Z.i]; tSet(k, v); tDay('q'); Z.res[k] = v ? 1 : 0; Z.i++; tzPaint(); }
function tzDo(a) {
  if (a === 'close') tzClose();
  else if (a === 'step') { tzClose(); tlGo(tlStep().k); }
  else if (a === 'show') { const li = tz.querySelector('.tzJ .qh'); if (li) { tzOpen(li); tzAct(); const nx = tz.querySelector('.tzJ .qh'); if (nx) nx.scrollIntoView({ block: 'nearest' }); } }
  else if (a === 'all') { tz.querySelectorAll('.tzJ .qh').forEach(tzOpen); tzAct(); }
  else if (a === 'hint') tz.querySelectorAll('.qzB:not(.on)').forEach(b => { b.textContent = b.dataset.a.trim().charAt(0) + '…'; b.classList.add('hn'); });
  else if (a === 'ok' || a === 'ng') tzMark(a === 'ok');
  else if (a === 'skip') { Z.i++; tzPaint(); }
  else if (a === 'prev') { Z.i--; tzPaint(); }
  else if (a === 'again') tzStart(Z.ids.filter(k => Z.res[k] === 0), Z.title, true);
  else if (a === 'src') { const k = Z.ids[Z.i]; tzClose(); tClear(); tOpenRow(k); toast('這是該題的條文', [{ t: '回到題目', pri: true, fn: () => { dlgShow(tz, true); tzDo('all'); } }], 12000); }
}
tz.addEventListener('click', e => {
  const b = e.target.closest('.qzB'), a = e.target.closest('button[data-a]:not(.qzB)');
  if (b) { if (b.classList.contains('on')) return; openB(b); const li = b.closest('li'); if (!li.querySelector('.qzB:not(.on)')) { tzOpen(li); tzAct(); } return; }
  if (a) { tzDo(a.dataset.a); return; }
  const li = e.target.closest('.tzJ li.qh'); if (li) { tzOpen(li); tzAct(); }
});
/* 在這一本時,檢修基準的快捷鍵不作用;同樣的鍵對應這本的同一種功能 */
window.addEventListener('keydown', e => {
  if (!bookT) return;
  const k = e.key, ty = /^(INPUT|TEXTAREA)$/.test(e.target.tagName), stop = () => { e.preventDefault(); e.stopImmediatePropagation(); };
  if ((e.ctrlKey || e.metaKey) && /^k$/i.test(k)) { stop(); if (isMobile()) drawer(true); tIn.focus(); return; }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (tz.classList.contains('show')) {
    const on = a => tz.querySelector('.qzAct [data-a="' + a + '"]');
    if (k === 'Escape') { stop(); tzClose(); }
    else if ((k === ' ' || k === 'Enter') && on('step')) { stop(); tzDo(on('again') ? 'again' : 'step'); }
    else if ((k === ' ' || k === 'Enter') && on('show')) { stop(); tzDo('show'); }
    else if (k === '1' && on('ok')) { stop(); tzDo('ok'); } else if (k === '2' && on('ng')) { stop(); tzDo('ng'); }
    else if (k === 'ArrowLeft' && on('prev')) { stop(); tzDo('prev'); } else if (k === 'ArrowRight' && on('skip')) { stop(); tzDo('skip'); }
    else if (k !== 'Tab' && k !== 'Enter' && k !== ' ') e.stopImmediatePropagation();
    return;
  }
  const bg = tb.querySelector('.tfg.big'); if (bg && k === 'Escape') { stop(); bg.classList.remove('big'); return; }
  if (document.querySelector('.dlg.show') || (k === 'Escape' && !ty) || k === 'Tab') return;
  if (ty) { if (k === 'Escape') { stop(); tClear(); e.target.blur(); } else e.stopImmediatePropagation(); return; }
  if (k === '/') { stop(); if (isMobile()) drawer(true); tIn.focus(); }
  else if (/^h$/i.test(k)) { stop(); if (tCur || tPgN) setTMask(tMask + 1); }
  else if (/^q$/i.test(k)) { stop(); tlHere(); }
  else if (k !== '?') e.stopImmediatePropagation();
}, true);
/* 檢修基準的同設備章:章首放一顆回到測試報告書的按鈕 */
const openChapter0 = openChapter;
openChapter = function (ch) {
  openChapter0(ch);
  const b = TRB.find(b => b.k === ch.id), bd = b && document.querySelector('#ch' + CSS.escape(ch.id) + ' .chapBody');
  if (!bd || bd.querySelector('.xbk')) return;
  const a = document.createElement('button'); a.type = 'button'; a.className = 'xbk'; a.innerHTML = '⇄ 看<b>測試報告書</b>的同一種設備(' + tN(b) + ')' + (T_CMP[b.id] ? '與兩本的數字對照' : '');
  a.onclick = () => { tShow(b.id, true); setBook(true, true); window.scrollTo({ top: 0, behavior: 'instant' }); tSpy(); };
  { const nv = bd.querySelector(".chapNav"); if (nv) nv.append(a); else bd.prepend(a); }
  tDf(b.id).slice().reverse().forEach(z => { if (z[3][2].peek) return; const f = kFind(b.id, z[3][2])[1], el = f && document.getElementById(f.nodeId); if (!el) return; const w = document.createElement('div'); w.className = 'x2w'; w.innerHTML = tX2(z[2], 't', b.id, z[0]); w.firstChild.onclick = e => { e.stopPropagation(); const t = e.currentTarget; if (hideM && !t.classList.contains('on')) { t.classList.add('on'); return; } setBook(true, true); tOpenRow(z[2][2]); toast('這裡是「測試報告書」', [{ t: '⇄ 回檢修基準剛才的位置', pri: true, fn: () => setBook(false) }], 15000); }; el.after(w); });
};
{ const u = document.getElementById('ovUse'); if (u) u.insertAdjacentHTML('beforebegin', colKey(false)); }
const btnP = document.getElementById('btnPrint'), btnP0 = btnP.onclick;
btnP.onclick = () => { if (!bookT) return btnP0(); if (isMobile()) drawer(false); setTimeout(() => window.print(), 120); };
const tRoute = () => { const m = location.hash.match(/^#tr(\d+(?:-1)?|n)?$/); if (m) { if (tId() !== (m[1] || '') || !tb.firstChild) tShow(m[1] || ''); setBook(true); } else if (/^#ch/.test(location.hash)) setBook(false, true); };
window.addEventListener('hashchange', tRoute);
setBook(false); tRoute();
if (!bookT) { const c = document.querySelector('#chapters > .chap.open'); if (c) openChapter(chapters.find(x => 'ch' + x.id === c.id)); }
