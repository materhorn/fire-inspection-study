#!/bin/bash
# 把版面、條文、程式接成一個 HTML。
# 用法:bash build.sh        → 產生正式檔
#       bash build.sh test   → 產生 _preview.html(多一個 window.__t(字串) 可以從外面呼叫程式,測試用,不進 Git)
cd "$(dirname "$0")" || exit 1
out="../消防安全設備檢修基準_易讀版.html"
[ "$1" = test ] && out="../_preview.html"
{
 cat shell1.html style.css shell2.html book1.txt app0.js fig_data.js same_data.js app1.js app2.js || exit 1
 cat tr_data.js tr_cmp.js tr_col.js tr_part.js tr_same.js tr_out.js tr_learn.js tr_learn2.js tr_rec.js tr_home.js || exit 1
 [ "$1" = test ] && printf '\nwindow.__t=s=>eval(s);\n'
 cat end.html
} > "$out"
ls -la "$out"
