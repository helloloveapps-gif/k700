// 성검 리그 → 성검 예측(이박사님 12-09): 두 연맹 투력 비교. 자료는 league_predict.js(league_predict.py 가 MightPulse 에서 만든다)
(function () {
  const css = `
#vLPredict .le{background:#0e1611;color:#d9e7d3;border:1px solid #2c4232;border-radius:14px;padding:14px;margin-bottom:12px}
#vLPredict h2{margin:0 0 6px;font-size:17px;color:#e9d48a;border:none;padding:0}
#vLPredict h3{margin:4px 0 8px;font-size:15px;color:#e9d48a}
#vLPredict .d{font-size:12.5px;color:#9fb59a;margin-bottom:10px;line-height:1.5}
#vLPredict .lescroll{overflow-x:auto;-webkit-overflow-scrolling:touch}
#vLPredict table{border-collapse:collapse;width:100%;font-size:13px;font-variant-numeric:tabular-nums}
#vLPredict th,#vLPredict td{padding:6px 8px;border-bottom:1px solid #22352a;text-align:right;white-space:nowrap}
#vLPredict th{color:#9fb59a;font-weight:600;font-size:12px}
#vLPredict td.nm,#vLPredict th.nm{text-align:left;white-space:normal;word-break:break-all}
#vLPredict .w{color:#7ee08a;font-weight:800}
#vLPredict .l{color:#ff8a80}
#vLPredict .bar{display:flex;height:26px;border-radius:13px;overflow:hidden;margin:8px 0 4px;font-size:12px;font-weight:800}
#vLPredict .bar i{display:flex;align-items:center;justify-content:center;font-style:normal;color:#fff;min-width:40px}
#vLPredict .verdict{font-size:18px;font-weight:800;color:#e9d48a;margin:6px 0}
#vLPredict .tabs{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 8px}
#vLPredict .tabs button{font:inherit;font-size:13px;padding:4px 12px;border-radius:14px;border:1px solid #2c4232;background:#0e1611;color:#9fb79a;cursor:pointer}
#vLPredict .tabs button.on{background:#2f6b3d;color:#fff;border-color:#2f6b3d}`;
  const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
  const T = {
    ko: {title: "🔮 성검 예측", d: "두 연맹의 투력 비교입니다. 리그는 30명이 나가므로 투력 위 30명 기준으로 예상합니다. 투력만 본 예상이라 영웅 · 전략 · 참여에 따라 바뀝니다.", at: "자료 {0} · MightPulse", ver: "{0} 우세 (위 30명 투력 {1}% 많음)", even: "거의 같음", sum: "비교표", item: "항목", diff: "차이", t10: "위 10명 투력", t20: "위 20명 투력", t30: "위 30명 투력", all: "연맹 전체 투력", avg30: "위 30명 평균", top1: "1위 투력", mt30: "위 30명 시련 점수", tc70: "TG8(70레벨) 인원", pet30: "위 30명 펫 투력", mas30: "위 30명 거장 투력", pet: "펫", mas: "거장", miss: "펫 · 거장 — = 게임 순위표가 서버 100위까지만 공개돼서 받을 수 없음(100위 밖 = 그보다 낮음 · 합계에서 빠짐)", mem: "인원", h2h: "순위별 맞대결", ord: "순", rank: "#", list: "{0} 명단", nick: "닉네임", pw: "투력", mt: "시련", tc: "본진", wins: "순위별 맞대결 {0} : {1}", ov: "{0} 서버 연맹 한눈에 (각 연맹 위 30명 · 비교 대상 {1})", pick: "비교할 연맹 고르기", sq: "예상 부대", sq20: "위 20명 예상 부대 전투력", sqn: "예상 부대 = 게임 「부대 전투력」 추정(장비 · 장식 · 펫 · 거장 · 연구로 계산, 평균 오차 약 1%). ↓ = 재료 일부가 서버 100위 밖이라 실제보다 낮게 나옴. 리그 연맹 점수 = 참전 + 대체 중 위 20명 합", hi: "초록 = {0} 보다 높은 칸", none: "자료가 없습니다."},
    en: {title: "🔮 Swordland prediction", d: "Power comparison of the two alliances. The league fields 30 players, so the forecast uses the top 30 by power. Power only — heroes, tactics and turnout can change it.", at: "Data {0} · MightPulse", ver: "{0} favored (top-30 power +{1}%)", even: "Nearly even", sum: "Comparison", item: "Item", diff: "Diff", t10: "Top 10 power", t20: "Top 20 power", t30: "Top 30 power", all: "Alliance total power", avg30: "Top 30 average", top1: "#1 power", mt30: "Top 30 trial score", tc70: "TG8 (Lv70) players", pet30: "Top 30 pet power", mas30: "Top 30 master power", pet: "Pet", mas: "Master", miss: "— = outside server top 100, no data (left out of sums)", mem: "Members", h2h: "Rank vs rank", ord: "order", rank: "#", list: "{0} roster", nick: "Name", pw: "Power", mt: "Trial", tc: "TC", wins: "Rank matchups {0} : {1}", ov: "Server {0} alliances at a glance (top 30 each · vs {1})", pick: "Pick an alliance", sq: "Est. squad", sq20: "Top 20 est. squad power", sqn: "Est. squad = estimate of in-game Squad Power (from gear, charms, pet, master, research; ~1% avg error). ↓ = some inputs outside server top 100, so it reads low. League score = top 20 of combatants + subs", hi: "Green = higher than {0}", none: "No data."},
    zh: {title: "🔮 聖劍預測", d: "兩個聯盟的戰力比較。聯賽出戰 30 人，以戰力前 30 名預測。僅看戰力，英雄 · 戰術 · 出席會改變結果。", at: "資料 {0} · MightPulse", ver: "{0} 佔優（前 30 名戰力多 {1}%）", even: "幾乎相同", sum: "比較表", item: "項目", diff: "差距", t10: "前 10 名戰力", t20: "前 20 名戰力", t30: "前 30 名戰力", all: "聯盟總戰力", avg30: "前 30 名平均", top1: "第 1 名戰力", mt30: "前 30 名試煉分數", tc70: "TG8（70 級）人數", pet30: "前 30 名寵物戰力", mas30: "前 30 名大師戰力", pet: "寵物", mas: "大師", miss: "— = 不在伺服器前 100 名，沒有資料（不計入合計）", mem: "人數", h2h: "名次對決", ord: "順", rank: "#", list: "{0} 名單", nick: "暱稱", pw: "戰力", mt: "試煉", tc: "主城", wins: "名次對決 {0} : {1}", ov: "{0} 伺服器聯盟總覽（各聯盟前 30 名 · 對比 {1}）", pick: "選擇比較聯盟", sq: "預估部隊", sq20: "前 20 名預估部隊戰力", sqn: "預估部隊 = 遊戲「部隊戰力」估算（由裝備 · 飾品 · 寵物 · 大師 · 研究計算，平均誤差約 1%）。↓ = 部分資料在伺服器前 100 名外，數值偏低。聯賽分數 = 出戰 + 替補中前 20 名合計", hi: "綠色 = 高於 {0}", none: "沒有資料。"}
  };
  let LIST = 0, SK = "mt", AI = 0;   // AI: 왼쪽에 놓을 상대 연맹(626 서버 연맹들 중) · 오른쪽은 늘 마지막(우리 700 NeX)   // 12-09 이박사님 「시련 순서대로」: 맞대결 · 명단 정렬 기본은 시련
  const kv = (x, k) => k === "pet" || k === "mas" ? (x[k] ? x[k][0] : 0) : (x[k] || 0);
  const box = () => document.getElementById("vLPredict");
  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"})[c]);
  const f = (s, ...a) => a.reduce((x, v, i) => x.replace("{" + i + "}", v), s);
  const big = n => n >= 1e9 ? (n / 1e9).toFixed(2) + "B" : n >= 1e6 ? (n / 1e6).toFixed(1) + "M" : (n || 0).toLocaleString();
  const num = n => (n || 0).toLocaleString();
  const tg = v => { if (!v) return "—"; if (v <= 30) return "TC" + v; const t = Math.floor((v - 30) / 5), s = (v - 30) % 5; return t ? "TG" + t + (s ? "-" + s : "") : "TC30-" + s; };
  const cell = v => v ? big(v[0]) + '<span style="color:#6f8a6b;font-size:11px">#' + v[1] + '</span>' : "—";
  const sqc = x => x.sq ? '<b style="color:#e9d48a">' + num(x.sq) + "</b>" + (x.sqp ? '<span style="color:#6f8a6b;font-size:11px">↓</span>' : "") : "—";
  const sum = (m, k, n) => m.slice(0, n).reduce((a, x) => a + (x[k] || 0), 0);
  window.renderLPredict = function () {
    const b = box(); if (!b) return;
    const t = T[typeof LANG !== "undefined" && T[LANG] ? LANG : (LANG === "ko" ? "ko" : "en")] || T.ko;
    const D = window.LEAGUE_PREDICT;
    if (!D || !D.sides || D.sides.length < 2) { b.innerHTML = '<div class="le">' + t.none + '</div>'; return; }
    const B = D.sides[D.sides.length - 1], OPP = D.sides.slice(0, -1); if (AI >= OPP.length) AI = 0; const A = OPP[AI], nm = s => s.k + " " + s.tag;
    const s30 = (s, k) => s.m.slice().sort((p, q) => kv(q, k) - kv(p, k)).slice(0, 30).reduce((a, x) => a + kv(x, k), 0);
    const byMt = m => m.slice().sort((x, y) => y.mt - x.mt);
    const rows = [
      [t.mem, s => s.m.length, num],
      [t.t10, s => sum(s.m, "pw", 10), big], [t.t20, s => sum(s.m, "pw", 20), big], [t.t30, s => sum(s.m, "pw", 30), big],
      [t.avg30, s => Math.round(sum(s.m, "pw", 30) / Math.min(30, s.m.length || 1)), big],
      [t.top1, s => (s.m[0] || {}).pw || 0, big], [t.all, s => sum(s.m, "pw", 999), big],
      [t.mt30, s => sum(byMt(s.m), "mt", 30), num], [t.tc70, s => s.m.filter(x => x.tc >= 70).length, num],
      [t.pet30, s => s.m.slice(0, 30).reduce((a, x) => a + (x.pet ? x.pet[0] : 0), 0), big],
      [t.mas30, s => s.m.slice(0, 30).reduce((a, x) => a + (x.mas ? x.mas[0] : 0), 0), big],
      [t.sq20, s => s.m.slice().sort((p, q) => (q.sq || 0) - (p.sq || 0)).slice(0, 20).reduce((a, x) => a + (x.sq || 0), 0), num]
    ];
    const a30 = sum(A.m, "pw", 30), b30 = sum(B.m, "pw", 30), win = a30 >= b30 ? A : B, pct = Math.abs(a30 - b30) / Math.min(a30, b30) * 100;
    const aw = Math.round(a30 / (a30 + b30) * 100);
    const srt = m => m.slice().sort((p, q) => kv(q, SK) - kv(p, SK) || q.pw - p.pw), As = srt(A.m), Bs = srt(B.m), fk = SK === "mt" ? num : big;
    const sb = '<div class="tabs">' + [["mt", t.mt], ["pw", t.pw], ["pet", t.pet], ["mas", t.mas], ["sq", t.sq]].map(([k, v]) => '<button data-sk="' + k + '"' + (SK === k ? ' class="on"' : "") + ">" + v + " " + t.ord + "</button>").join("") + "</div>";
    let wa = 0, wb = 0; for (let i = 0; i < 30; i++) { const x = A.m[i], y = B.m[i]; if (!x || !y) continue; if (x.pw >= y.pw) wa++; else wb++; }
    {   // 12-09 이박사님 「626 서버 다른 연맹도 따로」: 연맹 고르기 + 한눈에 표
      const all = OPP.concat([B]), col = [[t.t30, x => sum(x.m, "pw", 30), big], [t.mt30, x => s30(x, "mt"), num], [t.pet30, x => s30(x, "pet"), big], [t.mas30, x => s30(x, "mas"), big], [t.sq20, x => x.m.slice().sort((p, q) => (q.sq || 0) - (p.sq || 0)).slice(0, 20).reduce((a, y) => a + (y.sq || 0), 0), num], [t.tc70, x => x.m.filter(y => y.tc >= 70).length, num], [t.mem, x => x.m.length, num]];
      var pre = '<div class="le"><h3>' + f(t.ov, esc(A.k), esc(nm(B))) + '</h3><div class="tabs"><span class="d" style="margin:4px 6px 0 0">' + t.pick + '</span>' + OPP.map((x, i) => '<button data-ai="' + i + '"' + (i === AI ? ' class="on"' : '') + '>' + esc(x.tag) + '</button>').join("") + '</div><div class="lescroll"><table><tr><th class="nm">' + t.item + '</th>' + col.map(c => '<th>' + c[0] + '</th>').join("") + '</tr>' +
        all.map(x => '<tr' + (x === B ? ' style="border-top:2px solid #2c4232"' : '') + '><td class="nm"' + (x === A || x === B ? ' style="color:#e9d48a;font-weight:800"' : '') + '>' + esc(nm(x)) + ' <span style="color:#6f8a6b;font-size:11px">' + esc(x.name || "") + '</span></td>' + col.map(c => { const v = c[1](x), bv = c[1](B); return '<td' + (x !== B && v > bv ? ' class="w"' : '') + '>' + c[2](v) + '</td>'; }).join("") + '</tr>').join("") + '</table></div><div class="d">' + f(t.hi, esc(nm(B))) + '</div></div>';
    }
    let h = pre + '<div class="le"><h2>' + t.title + ' — ' + esc(nm(A)) + ' vs ' + esc(nm(B)) + '</h2><div class="d">' + t.d + '<br>' + f(t.at, esc(D.at)) + '</div>';
    h += '<div class="verdict">' + (pct < 1 ? t.even : f(t.ver, esc(nm(win)), pct.toFixed(1))) + '</div>';
    h += '<div class="bar"><i style="width:' + aw + '%;background:#2f6b8f">' + esc(A.tag) + ' ' + aw + '%</i><i style="width:' + (100 - aw) + '%;background:#8f3b2f">' + esc(B.tag) + ' ' + (100 - aw) + '%</i></div>';
    h += '<div class="d">' + f(t.wins, esc(A.tag) + ' ' + wa, wb + ' ' + esc(B.tag)) + '</div></div>';
    h += '<div class="le"><h3>' + t.sum + '</h3><div class="lescroll"><table><tr><th class="nm">' + t.item + '</th><th>' + esc(nm(A)) + '</th><th>' + esc(nm(B)) + '</th><th>' + t.diff + '</th></tr>' +
      rows.map(([lb, g, fm]) => { const x = g(A), y = g(B); return '<tr><td class="nm">' + lb + '</td><td' + (x > y ? ' class="w"' : '') + '>' + fm(x) + '</td><td' + (y > x ? ' class="w"' : '') + '>' + fm(y) + '</td><td>' + (x === y ? "0" : (x > y ? esc(A.tag) + " +" : esc(B.tag) + " +") + fm(Math.abs(x - y))) + '</td></tr>'; }).join("") + '</table></div></div>';
    h += '<div class="le"><h3>' + t.h2h + '</h3>' + sb + '<div class="d">' + t.miss + '<br>' + t.sqn + '</div><div class="lescroll"><table><tr><th>' + t.rank + '</th><th class="nm">' + esc(A.tag) + '</th><th>' + t.pw + '</th><th>' + t.mt + '</th><th>' + t.pet + '</th><th>' + t.mas + '</th><th>' + t.sq + '</th><th style="border-left:2px solid #2c4232">' + t.pw + '</th><th>' + t.mt + '</th><th>' + t.pet + '</th><th>' + t.mas + '</th><th>' + t.sq + '</th><th class="nm">' + esc(B.tag) + '</th><th>' + t.diff + '</th></tr>';
    const W = (p, q) => p > q ? ' class="w"' : '';
    for (let i = 0; i < 30; i++) { const x = As[i] || {}, y = Bs[i] || {}, d = kv(x, SK) - kv(y, SK), xp = x.pet ? x.pet[0] : 0, yp = y.pet ? y.pet[0] : 0, xm = x.mas ? x.mas[0] : 0, ym = y.mas ? y.mas[0] : 0;
      h += '<tr><td>' + (i + 1) + '</td><td class="nm">' + esc(x.n || "—") + '</td><td' + W(x.pw, y.pw) + '>' + big(x.pw) + '</td><td' + W(x.mt, y.mt) + '>' + num(x.mt) + '</td><td' + W(xp, yp) + '>' + cell(x.pet) + '</td><td' + W(xm, ym) + '>' + cell(x.mas) + '</td><td' + W(x.sq || 0, y.sq || 0) + '>' + sqc(x) + '</td>' +
        '<td style="border-left:2px solid #2c4232"' + (y.pw > x.pw ? ' class="w"' : '') + '>' + big(y.pw) + '</td><td' + W(y.mt, x.mt) + '>' + num(y.mt) + '</td><td' + W(yp, xp) + '>' + cell(y.pet) + '</td><td' + W(ym, xm) + '>' + cell(y.mas) + '</td><td' + W(y.sq || 0, x.sq || 0) + '>' + sqc(y) + '</td><td class="nm">' + esc(y.n || "—") + '</td><td class="' + (d >= 0 ? "w" : "l") + '">' + (d >= 0 ? esc(A.tag) : esc(B.tag)) + ' +' + fk(Math.abs(d)) + '</td></tr>'; }
    h += '</table></div></div>';
    const S = D.sides[LIST] || A;
    h += '<div class="le"><h3>' + f(t.list, esc(nm(S))) + ' (' + S.m.length + ')</h3>' + sb + '<div class="tabs">' + D.sides.map((s, i) => '<button data-lp="' + i + '"' + (i === LIST ? ' class="on"' : '') + '>' + esc(nm(s)) + '</button>').join("") + '</div><div class="lescroll"><table><tr><th>#</th><th class="nm">' + t.nick + '</th><th>' + t.pw + '</th><th>' + t.mt + '</th><th>' + t.pet + '</th><th>' + t.mas + '</th><th>' + t.sq + '</th><th>' + t.tc + '</th></tr>' +
      srt(S.m).map((x, i) => '<tr><td>' + (i + 1) + '</td><td class="nm">' + esc(x.n) + '</td><td class="w">' + big(x.pw) + '</td><td>' + num(x.mt) + '</td><td>' + cell(x.pet) + '</td><td>' + cell(x.mas) + '</td><td>' + sqc(x) + '</td><td>' + tg(x.tc) + '</td></tr>').join("") + '</table></div></div>';
    b.innerHTML = h;
    b.querySelectorAll("[data-ai]").forEach(x => x.onclick = () => { AI = +x.dataset.ai; window.renderLPredict(); });
    b.querySelectorAll("[data-sk]").forEach(x => x.onclick = () => { SK = x.dataset.sk; window.renderLPredict(); });
    b.querySelectorAll("[data-lp]").forEach(x => x.onclick = () => { LIST = +x.dataset.lp; window.renderLPredict(); });
  };
})();
if (typeof VIEW !== "undefined" && VIEW === "lpredict") window.renderLPredict();
