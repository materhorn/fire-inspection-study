
/* ── 顏色只標重點,不改字:綠字=怎樣才算合格、橘字=例外(但書)。數值的黃底另外由 .nv / .tn 處理 ── */
function exRanges(s) {
  const o = [];
  for (const m of s.matchAll(/(^|[。；，、）)（(\s])(但[^。]*。?)/g)) {
    const a = m.index + m[1].length; let b = a + m[2].length;
    if (/[（(]/.test(m[1])) { const c = s.slice(a, b).search(/[）)]/); if (c > 0) b = a + c; }
    if (b - a > 5 && !/^但是?，?(?:仍|亦|也)?(?:不得|應|須)/.test(s.slice(a, b))) o.push([a, b]);      // 「但不得…」「但應…」是規定,不是例外
  }
  return o;
}
function stdRanges(s, base) {          // 合格的標準:挖空題的答案,往前帶上「無、不得」,並把用頓號並列的連起來
  const ex = exRanges(s), out = [];
  base(s).forEach(([a, b]) => {
    if (ex.some(r => a < r[1] && b > r[0])) return;
    const m = s.slice(Math.max(0, a - 7), a).match(/(?:不得有?|不應有?|不可|不能|未有?|沒有|(?<!有)無)(?:明顯之?|顯著之?)?(?:造成|因)?$/);
    if (m) a -= m[0].length;
    if (/^[之的]/.test(s.slice(a, b)) && b - a > 2) a++;
    if (!s.slice(a, b).trim() || /^[一二]次側?$/.test(s.slice(a, b))) return;
    const l = out[out.length - 1];
    if (l && a <= l[1]) l[1] = Math.max(l[1], b);
    else if (l && /^(?:等?(?:、|以及|及|或|與|和|而|並)|等|之|的)$/.test(s.slice(l[1], a))) l[1] = b;
    else out.push([a, b]);
  });
  return out;
}
function kPaint(body) {
  body.querySelectorAll('.tx').forEach(x => {
    if (x.closest('.rtwrap')) return;
    const s = x.textContent, hd = x.parentElement;
    if (hd.classList.contains('n') && s.length <= 26 && !/[。，；]/.test(s) && hd.nextElementSibling && hd.nextElementSibling.matches('.lvl,.uhead,.kwblock,.pairs')) { hd.classList.add('hn'); return; }
    const R = exRanges(s).map(r => [r[0], r[1], 'ex']);
    if (x.closest('.kwj') && !x.closest('.kwn')) stdRanges(s, czRanges).forEach(r => R.push([r[0], r[1], 'ks']));
    if (!R.length) return;
    x.querySelectorAll('.nv').forEach(v => {          // 數字就是標準的(不得超過「一公尺」)用綠字;條件裡的數字(「十八公斤以上」者)維持墨色
      const g = document.createRange(); g.setStart(x, 0); g.setEndBefore(v); const a = g.toString().length;
      if (R.some(r => r[2] === 'ks' && a < r[1] && a + v.textContent.length > r[0])) v.classList.add('kn');
      else if (x.closest('.kwj') && (/以[上下]$/.test(v.textContent) ? /^[者時]/ : /^者/).test(s.slice(a + v.textContent.length))) v.classList.add('cd');      // 條件,不是要記的標準
    });
    R.sort((p, q) => q[0] - p[0]);
    const w = document.createTreeWalker(x, 4), L = []; let p = 0, n;
    while ((n = w.nextNode())) { L.push([n, p]); p += n.data.length; }
    L.reverse().forEach(([n, p]) => {
      if (n.parentElement.closest('.nv,.shd,a,button')) return;
      const e = p + n.data.length;
      R.forEach(r => {
        if (r[0] >= e || r[1] <= p) return;
        const a = Math.max(r[0], p) - p, b = Math.min(r[1], e) - p; let t = n;
        if (b < t.data.length) t.splitText(b);
        if (a > 0) t = t.splitText(a);
        if (/^\s*(?:或|及|與|和|、|至|以及)?\s*$/.test(t.data)) return;
        const g = document.createElement('span'); g.className = r[2]; t.replaceWith(g); g.append(t);
      });
    });
  });
}
/* 重點數值:一行一件事(在「;」「。」換行,括號裡的不拆;文字不變) */
function kvLines(el) {
  const L = [[]]; let d = 0;
  [...el.childNodes].forEach(n => {
    if (n.nodeType !== 3) { L[L.length - 1].push(n); return; }
    let t = '';
    for (const c of n.data) {
      if (/[(（]/.test(c)) d++; else if (/[)）]/.test(c)) d--;
      if (d === 0 && /[;；。]/.test(c)) { const p = document.createElement('span'); p.className = 'sep'; p.textContent = c; L[L.length - 1].push(t, p); L.push([]); t = ''; } else t += c;
    }
    if (t) L[L.length - 1].push(t);
  });
  el.replaceChildren(...L.filter(l => l.length).map(l => { const s = document.createElement('span'); s.className = 'kv'; s.append(...l); return s; }));
}
document.querySelectorAll('#quick table.qt tr').forEach(r => r.querySelector('td') && kvLines(r.lastElementChild));
document.querySelectorAll('.keyBox .kbB').forEach(e => { if (!e.querySelector('.kv')) kvLines(e); });      // 開啟時就已經排好的章
/* 「顏色代表什麼」:兩本的總覽都放 */
function colKey(t) {
  return '<div class="colK" aria-label="顏色代表什麼"><span class="c1"><b>灰字</b>' + (t ? '測試方法' : '檢查方法') + '</span><span class="c2"><b class="ks">綠字</b>合格的標準</span><span class="c3"><b class="nv">黃底</b>要記的數字</span><span class="c4"><b class="ex">橘字</b>注意事項、例外</span><span class="c5"><b class="bd">紅字</b>不合格、不熟、兩本不一樣</span><a role="button" tabindex="0" data-help>操作說明</a></div>';
}
