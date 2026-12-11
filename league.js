// 성검 리그전 작전실(build_league.py 가 sword.js 에서 만든다 — 직접 고치지 말 것) — ① 군단 명단(참전 20 · 후보 10) → ② 집결장 → 집결원 자동 배치 → ③ 단계별(초반 · 중반 · 후반) 작전 지도 → ④ 브리핑
// 저장: 편성 설정 시트에 ally "SWORD" 줄을 쌓고, 닉네임 칸에 JSON {a: 연맹, L: [군단1, 군단2]} 을 넣는다. 연맹마다 가장 최근 것만 쓴다
// 규칙 · 점수 출처: 게임 안 [성검 쟁탈] 규칙 설명(디시 킹샷 갤 8533 캡처), kingshotguide · kingshothandbook 공략
(() => {
  // 건물 11개. x · y 는 전장 그림(파란 진영 왼쪽, 빨간 진영 오른쪽)에서의 자리. ph = 열리는 단계, f = 첫 점령, m = 분당(연맹 점수)
  const B = [
    {id: "alt", ko: "성검 제단", en: "Swordshrine", ph: 2, f: 9000, m: 1800, x: 450, y: 362, k: "alt"},
    {id: "sa1", ko: "성소 (서)", en: "Sanctum W", ph: 1, f: 6000, m: 1200, x: 240, y: 312, k: "san"},
    {id: "sa2", ko: "성소 (동)", en: "Sanctum E", ph: 1, f: 6000, m: 1200, x: 660, y: 436, k: "san"},
    {id: "ab1", ko: "수도원 (북)", en: "Abbey N", ph: 1, f: 3000, m: 600, x: 565, y: 118, k: "abb"},
    {id: "ab2", ko: "수도원 (동)", en: "Abbey E", ph: 1, f: 3000, m: 600, x: 706, y: 332, k: "abb"},
    {id: "ab3", ko: "수도원 (서)", en: "Abbey W", ph: 1, f: 3000, m: 600, x: 198, y: 428, k: "abb"},
    {id: "ab4", ko: "수도원 (남)", en: "Abbey S", ph: 1, f: 3000, m: 600, x: 330, y: 628, k: "abb"},
    {id: "bel", ko: "시계탑", en: "Bell Tower", ph: 1, f: 1200, m: 240, x: 330, y: 118, k: "bel", fx: {ko: "건물 점령 시간 −50%", en: "Capture time −50%"}},
    {id: "sta", ko: "마구간", en: "Royal Stables", ph: 1, f: 1200, m: 240, x: 562, y: 628, k: "sta", fx: {ko: "고급 이전 충전 −50%", en: "Teleport recharge −50%"}},
    {id: "mer", ko: "용병 주둔지", en: "Mercenary Camp", ph: 2, f: 1200, m: 240, x: 450, y: 198, k: "mer", fx: {ko: "적군 건물 공격용 용병 파견", en: "Mercenaries weaken enemy buildings"}},
    {id: "hal", ko: "교화의 홀", en: "Hall of Reformation", ph: 2, f: 1200, m: 240, x: 450, y: 536, k: "hal", fx: {ko: "부대 공방 +15% / −15%", en: "Troop ATK/DEF +15% / −15%"}},
    // 땅굴 4곳 — 전투 30분에 열린다(이박사님 지도 표시 2026-11-08). 점수는 아직 모름(0 = ?)
    {id: "tu1", ko: "땅굴 1", en: "Undercellar 1", ph: 3, f: 0, m: 0, x: 309, y: 268, k: "tun", fx: {ko: "30분 개방", en: "opens at 30 min"}},
    {id: "tu2", ko: "땅굴 2", en: "Undercellar 2", ph: 3, f: 0, m: 0, x: 577, y: 274, k: "tun", fx: {ko: "30분 개방", en: "opens at 30 min"}},
    {id: "tu3", ko: "땅굴 3", en: "Undercellar 3", ph: 3, f: 0, m: 0, x: 292, y: 506, k: "tun", fx: {ko: "30분 개방", en: "opens at 30 min"}},
    {id: "tu4", ko: "땅굴 4", en: "Undercellar 4", ph: 3, f: 0, m: 0, x: 530, y: 500, k: "tun", fx: {ko: "30분 개방", en: "opens at 30 min"}}
  ];
  const ICON = {alt: "🗡", san: "⛪", abb: "🏰", sta: "🐎", bel: "🔔", mer: "⚔", hal: "🛡", tun: "⛏"};
  // 전장 그림 크기와 테두리(게임 화면 캡처를 따라 잡은 자리)
  const MW = 900, MH = 730, BLUE = [86, 388], RED = [814, 388];
  const FIELD = [[22, 258], [296, 14], [524, 14], [878, 252], [878, 470], [640, 716], [318, 716], [22, 500]];
  const LC = ["#ffd43b", "#ff922b", "#74c0fc", "#b197fc", "#63e6be", "#f783ac", "#ced4da", "#a9e34b"];   // 집결장 색
  const T = {
    ko: {
      h: "🏆 성검 리그전 작전실", sub: "군단 1 · 게임 화면의 참전 · 대체 명단 기준. 군단 명단 → 집결장 → 집결원 자동 배치 → 단계별 작전 지도 → 브리핑. 1시간 전투 · 더 많은 [성스러운 계약 포인트]를 모은 쪽이 승리",
      ally: "연맹", leg: "군단 {0}", rules: "📜 규칙 · 건물 브리핑 (게임 규칙 설명 기준)",
      s1: "① 참전 · 대체 명단 (게임 화면 기준)", s1d: "게임의 「군단 1 참전 인원」 그대로입니다 — 참전 최대 30명 · 대체 최대 20명. 숫자는 부대 전투력. 주지사 ID 는 이름으로 찾아 붙였고, 못 찾은 사람은 ID 없음으로 표시합니다.",
      auto: "↺ 게임 명단대로", clr: "비우기", cnt: "참전 {0}/30 · 대체 {1}/20", inP: "참전", inS: "대체", inN: "—", other: "군단 {0}", absent: "KvK 불참",
      s2: "② 집결장 · 집결원 자동 배치", s2d: "참전 명단에서 집결장을 고르면(이름을 누르기) 나머지가 TG → 전투력 순으로 집결장마다 번갈아(뱀 순서) 들어갑니다. 집결 인원수를 넘으면 개인 부대로 남습니다. 집결원 출정은 버프 OFF 기본값.",
      pickL: "집결장으로 쓸 사람 (참전 명단에서 누르기)", cap: "집결 인원수", own: "본인", sum: "채움 {0} / {1}", solo: "개인 부대 (점령 유지 · 수송차 줍기 · 땅굴)", none: "없음",
      s3: "③ 작전 지도", s3d: "아군 진입이 왼쪽일 때와 오른쪽일 때를 따로 짭니다(대칭 복사 후 고치면 빠릅니다). 단계를 고르고, 아래에서 집결장(또는 개인 부대)을 누른 뒤 지도의 건물이나 원하는 지점을 누르면 공격 좌표가 찍힙니다. 다시 누르면 바뀝니다.",
      ph: ["초반 · 1단계", "중반 · 2단계", "후반 · 3단계"], phd: ["성소 · 수도원 · 시계탑 · 마구간 개방", "성검 제단 · 교화의 홀 · 용병 주둔지 개방", "30분 — 땅굴 4곳 개방"],
      roleNone: "저장된 성검 쟁탈 작전에 내 이름이 없습니다.", roleSub: "후보입니다 — 참전자가 빠지면 들어갑니다.", roleLead: "{0}번 집결장입니다", roleJoin: "{0}번 집결 — {1} 집결에 들어갑니다", roleSolo: "개인 부대 — 점령 유지 · 수송차 줍기 · 땅굴",
      sideL: "◀ 아군 진입 왼쪽", sideR: "아군 진입 오른쪽 ▶", mirR: "↔ 오른쪽에 대칭 복사", mirL: "↔ 왼쪽에 대칭 복사", mirAsk: "지금 작전을 반대쪽에 대칭으로 복사합니다. 반대쪽에 짜 둔 작전은 덮어씁니다. 진행할까요?",
      play: "작전 재생", stop: "✎ 편집으로", pts: "계획 점수", me: "내 부대", playD: "▶ 를 누르면 60분 전투가 60초에 흘러갑니다. 막대를 끌어 원하는 분으로, 단계 단추로 15분 · 30분으로 바로 갑니다. 점수는 짜 둔 목표대로 됐을 때의 연맹 점수(땅굴 점수 제외)입니다.",
      noId: "ID 없음", sq: "부대", gameP: "게임: 참전", gameS: "게임: 대체", gameN: "게임: 미참전", bd: "⑤ 전략 게시판", bdd: "작전 · 역할 · 주의할 점을 글로 남깁니다. 최근 글이 위에 옵니다.", bdT: "제목", bdB: "내용", bdAdd: "✍ 글 올리기", bdDel: "지우기", bdNone: "아직 글이 없습니다.",
      cel: "⛏ 땅굴 표시", del: "✕ 좌표 지우기", soloL: "개인 부대", memo: "이 단계 작전 지시 (자유롭게)", lock: "{0}단계 개방",
      val: "이 단계 목표 건물: 첫 점령 합 {0} · 지속 {1}/분 (연맹 점수)", free: "지정 좌표",
      s4: "④ 작전 브리핑", copy: "📋 복사", copied: "복사했습니다", brief: "🗡 성검 쟁탈 작전 — {0} 군단 {1}", bMem: "집결원 {0}명", bSolo: "개인 부대",
      save: "💾 작전 저장", saving: "저장 중…", saved: "저장했습니다", fail: "저장 확인이 안 됩니다. 잠시 뒤 새로 고침해 보세요.", dirty: "저장하지 않은 변경이 있습니다",
      view: "보기 전용 — 관리자 링크로 열면 고칠 수 있습니다.", at: "저장 {0} · {1}", noSave: "아직 저장된 작전이 없습니다.",
      gl: "채", bTh: ["건물", "개방", "첫 점령", "지속", "효과"]
    },
    en: {
      h: "🏆 Swordland League — War Room", sub: "Legion 1 only · roster from the in-game list. Legion roster → rally leaders → auto-placed joiners → phase-by-phase battle map → briefing. 1-hour battle; the side with more Relic Points wins.",
      ally: "Alliance", leg: "Legion {0}", rules: "📜 Rules & building briefing (in-game rules)",
      s1: "① Combatants & substitutes (in-game list)", s1d: "Exactly the in-game Legion 1 list — up to 30 combatants and 20 substitutes. Numbers are squad power. Governor IDs are matched by name; unmatched players are marked.",
      auto: "↺ Reset to game list", clr: "Clear", cnt: "Combatants {0}/30 · Subs {1}/20", inP: "Fight", inS: "Sub", inN: "—", other: "Legion {0}", absent: "KvK absent",
      s2: "② Rally leaders & auto-placed joiners", s2d: "Tap names in the roster to make them rally leaders. Everyone else is dealt to the leaders in snake order (TG, then power). Anyone over capacity stays as a solo squad. Joiner march = buff-OFF size.",
      pickL: "Rally leaders (tap from the roster)", cap: "Rally capacity", own: "own", sum: "Filled {0} / {1}", solo: "Solo squads (hold · carts · tunnels)", none: "none",
      s3: "③ Battle map", s3d: "Plan both cases — entering on the left and on the right (mirror, then adjust). Pick a phase, tap a leader (or solo squads) below, then tap a building or any spot on the map to set the target. Tap again to change.",
      ph: ["Early · Phase 1", "Mid · Phase 2", "Late · Phase 3"], phd: ["Sanctums · Abbeys · Bell Tower · Stables open", "Swordshrine · Hall of Reformation · Mercenary Camp open", "30 min — four Undercellars open"],
      roleNone: "You are not in the saved Swordland plan.", roleSub: "Substitute — you join if a combatant drops out.", roleLead: "You lead rally #{0}", roleJoin: "Rally #{0} — join {1}'s rally", roleSolo: "Solo squad — hold buildings · pick up carts · tunnels",
      sideL: "◀ We enter LEFT", sideR: "We enter RIGHT ▶", mirR: "↔ Mirror to right", mirL: "↔ Mirror to left", mirAsk: "Copy this plan to the other side, mirrored? The other side's plan will be overwritten.",
      play: "Play plan", stop: "✎ Back to edit", pts: "Plan points", me: "My unit", playD: "▶ plays the 60-minute battle in 60 seconds. Drag the bar to any minute, or jump to 15 / 30 min. Points assume every target is taken as planned (tunnels not counted).",
      noId: "no ID", sq: "squad", gameP: "game: fight", gameS: "game: sub", gameN: "game: out", bd: "⑤ Strategy board", bdd: "Post plans, roles and warnings. Newest first.", bdT: "Title", bdB: "Text", bdAdd: "✍ Post", bdDel: "Delete", bdNone: "No posts yet.",
      cel: "⛏ Mark tunnel", del: "✕ Clear target", soloL: "Solo squads", memo: "Orders for this phase (free text)", lock: "opens in phase {0}",
      val: "Targets this phase: first capture {0} · hold {1}/min (alliance points)", free: "map point",
      s4: "④ Briefing", copy: "📋 Copy", copied: "Copied", brief: "🗡 Swordland plan — {0} Legion {1}", bMem: "{0} joiners", bSolo: "Solo squads",
      save: "💾 Save plan", saving: "Saving…", saved: "Saved", fail: "Could not confirm the save. Reload in a moment.", dirty: "Unsaved changes",
      view: "View only — open with an admin link to edit.", at: "Saved {0} · {1}", noSave: "No saved plan yet.",
      bTh: ["Building", "Opens", "First", "Hold", "Effect"], gl: "G"
    },
    zh: {
      h: "🏆 聖劍聯賽 — 作戰室", sub: "只有軍團 1 · 名單依遊戲畫面。軍團名單 → 集結隊長 → 自動分配集結成員 → 各階段作戰地圖 → 作戰簡報。戰鬥 1 小時，聖物分數高的一方獲勝。",
      ally: "聯盟", leg: "軍團 {0}", rules: "📜 規則 · 建築簡報（依遊戲內規則說明）",
      s1: "① 參戰 · 替補名單（依遊戲畫面）", s1d: "與遊戲內「軍團 1 參戰人員」相同 — 參戰最多 30 人 · 替補最多 20 人。數字是部隊戰力。總督 ID 依名字自動配對，找不到的會標示。",
      auto: "↺ 依遊戲名單", clr: "清空", cnt: "參戰 {0}/30 · 替補 {1}/20", inP: "參戰", inS: "替補", inN: "—", other: "軍團 {0}", absent: "KvK 缺席",
      s2: "② 集結隊長 · 自動分配集結成員", s2d: "在名單中點名字設為集結隊長，其餘的人會依 TG → 戰力順序輪流（蛇形）分給各集結隊長。超過集結人數的人成為個人部隊。集結成員的行軍量 = 未開增益的數量。",
      pickL: "集結隊長（從名單點選）", cap: "集結人數", own: "本人", sum: "已填 {0} / {1}", solo: "個人部隊（守點 · 撿補給車 · 地道）", none: "無",
      s3: "③ 作戰地圖", s3d: "我方從左邊進場和從右邊進場要分開規劃（先對稱複製再修改比較快）。選擇階段，在下方點集結隊長（或個人部隊），再點地圖上的建築或任意位置設定目標。再點一次可以更改。",
      ph: ["前期 · 第 1 階段", "中期 · 第 2 階段", "後期 · 第 3 階段"], phd: ["聖所 · 修道院 · 鐘樓 · 馬廄開放", "聖劍祭壇 · 教化之廳 · 傭兵營地開放", "30 分 — 4 條地道開放"],
      roleNone: "你不在已儲存的作戰中。", roleSub: "替補 — 參戰者離開時進場。", roleLead: "你是第 {0} 號集結隊長", roleJoin: "第 {0} 號集結 — 加入 {1} 的集結", roleSolo: "個人部隊 — 守建築 · 撿補給車 · 地道",
      sideL: "◀ 我方從左邊進場", sideR: "我方從右邊進場 ▶", mirR: "↔ 對稱複製到右邊", mirL: "↔ 對稱複製到左邊", mirAsk: "要把目前的作戰對稱複製到另一邊嗎？另一邊已規劃的作戰會被覆蓋。",
      play: "播放作戰", stop: "✎ 回到編輯", pts: "作戰分數", me: "我的部隊", playD: "▶ 用 60 秒播放 60 分鐘的戰鬥。拖動進度條可跳到任意分鐘，或直接跳到 15 / 30 分。分數假設所有目標都照計畫佔領（不含地道）。",
      noId: "無 ID", sq: "部隊", gameP: "遊戲：參戰", gameS: "遊戲：替補", gameN: "遊戲：未參加", bd: "⑤ 戰略公告欄", bdd: "張貼作戰 · 角色 · 注意事項，最新的在最上面。", bdT: "標題", bdB: "內容", bdAdd: "✍ 張貼", bdDel: "刪除", bdNone: "還沒有貼文。",
      cel: "⛏ 標記地道", del: "✕ 清除目標", soloL: "個人部隊", memo: "本階段指示（自由輸入）", lock: "第 {0} 階段開放",
      val: "本階段目標：首佔 {0} · 每分鐘 {1}（聯盟分數）", free: "地圖位置",
      s4: "④ 作戰簡報", copy: "📋 複製", copied: "已複製", brief: "🗡 聖劍作戰 — {0} 軍團 {1}", bMem: "集結成員 {0} 人", bSolo: "個人部隊",
      save: "💾 儲存作戰", saving: "儲存中…", saved: "已儲存", fail: "無法確認是否已儲存，請稍後重新整理。", dirty: "有未儲存的變更",
      view: "僅供檢視 — 用管理員連結開啟才能編輯。", at: "儲存 {0} · {1}", noSave: "還沒有儲存的作戰。",
      bTh: ["建築", "開放", "首佔", "每分鐘", "效果"], gl: "採"
    }
  };
  const st = (k, ...a) => { const d = T[LANG === "ko" ? "ko" : LANG === "zh" ? "zh" : "en"]; let s = d[k] != null ? d[k] : T.en[k] != null ? T.en[k] : T.ko[k]; if (typeof s === "string") a.forEach((v, i) => { s = s.split("{" + i + "}").join(v); }); return s; };
  const ZHB = {alt: "聖劍祭壇", sa1: "聖所（西）", sa2: "聖所（東）", ab1: "修道院（北）", ab2: "修道院（東）", ab3: "修道院（西）", ab4: "修道院（南）", bel: "鐘樓", sta: "皇家馬廄", mer: "傭兵營地", hal: "教化之廳", tu1: "地道 1", tu2: "地道 2", tu3: "地道 3", tu4: "地道 4"}, ZHFX = {bel: "建築佔領時間 −50%", sta: "高級遷城冷卻 −50%", mer: "派出傭兵攻擊敵方建築", hal: "部隊攻擊 / 防禦 +15% / −15%", tu1: "30 分開放", tu2: "30 分開放", tu3: "30 分開放", tu4: "30 分開放"};
  const bn = b => LANG === "ko" ? b.ko : LANG === "zh" ? ZHB[b.id] || b.en : b.en;
  // ph = 아군 진입이 왼쪽일 때, phR = 오른쪽일 때(어느 쪽에 배치될지 모르니 둘 다 미리 짠다)
  const blankPh = () => [{t: {}, memo: ""}, {t: {}, memo: ""}, {t: {}, memo: ""}];
  const blankLeg = () => ({m: [], s: [], ld: [], ph: blankPh(), phR: blankPh(), cel: [], celR: []});
  const blank = a => ({a, L: [blankLeg(), blankLeg()]});
  let SA = "", SL = 0, SP = 0, SD = 0, SEL = null, BL = "", MSG = "";
  const PH = (L, d) => (d == null ? SD : d) ? L.phR : L.ph, CEL = (L, d) => (d == null ? SD : d) ? L.celR : L.cel;
  const both = (L, f) => { L.ph.forEach(f); L.phR.forEach(f); };
  // 전장은 가운데를 중심으로 점대칭 — 왼쪽 작전을 오른쪽으로 뒤집을 때 쓰는 짝
  const MIR = {tu1: "tu4", tu4: "tu1", tu2: "tu3", tu3: "tu2", alt: "alt", sa1: "sa2", sa2: "sa1", ab1: "ab4", ab4: "ab1", ab2: "ab3", ab3: "ab2", bel: "sta", sta: "bel", mer: "hal", hal: "mer"};
  const mirT = t => !t ? t : t.b ? {b: MIR[t.b] || t.b} : {x: 900 - t.x, y: 724 - t.y};
  const SWD = {}, SDIRTY = {};
  const saved = a => ((CFG.league || {})[a]) || null;
  const plan = a => {
    if (!SWD[a]) { const s = saved(a); SWD[a] = s ? JSON.parse(JSON.stringify(s.P)) : blank(a); }
    const P = SWD[a];
    P.L = (P.L || []).slice(0, 2); while (P.L.length < 2) P.L.push(blankLeg());
    P.L.forEach(L => { ["m", "s", "ld", "cel", "celR"].forEach(k => { if (!Array.isArray(L[k])) L[k] = []; }); ["ph", "phR"].forEach(k => { if (!Array.isArray(L[k])) L[k] = []; while (L[k].length < 3) L[k].push({t: {}, memo: ""}); L[k].forEach(p => { if (!p.t) p.t = {}; }); }); });
    const LR = (window.LEAGUE_ROSTER || {})[a], L0 = P.L[0];
    if (LR && !L0.m.length && !L0.s.length) { const ppl = people(a); L0.m = ppl.filter(q => q.gs === "p").map(q => q.k); L0.s = ppl.filter(q => q.gs === "s").map(q => q.k); }
    if (!Array.isArray(P.posts)) P.posts = [];
    if (LR && !L0.ld.length && window.LEAGUE_STRATEGY) { const tri = k => { const q = who(k), e = q.id && window.EMP_TOP ? (EMP_TOP.rows[700] || EMP_TOP.rows['700'] || []).find(r => String(r[12]) === q.id) : null; return q.mt || (q.id && (LOOKUP[q.id] || {}).m) || (e && e[3]) || (q.d && q.d.mystic) || 0; }; const fx = [].concat(...window.LEAGUE_STRATEGY.roles.slice(1).map(r => r.fix || [])), f0 = window.LEAGUE_STRATEGY.roles[0].fix || [], top = k => f0.indexOf(who(k).n) >= 0 ? 1 : 0; L0.ld = L0.m.slice().filter(k => fx.indexOf(who(k).n) < 0).sort((x, y) => (top(y) - top(x)) || (tri(y) - tri(x))).slice(0, window.LEAGUE_STRATEGY.roles[0].n).map(k => ({k, cap: 0})); }
    // 1단계 동선: 집결장 순서대로 목표(아군 진입 왼쪽 기준 · 오른쪽은 대칭)
    const RT = (window.LEAGUE_STRATEGY || {}).route; if (LR && RT && !Object.keys(L0.ph[0].t).length && !Object.keys(L0.phR[0].t).length) { const put = (p, k, id, same) => { if (!id) return; L0.ph[p].t[k] = {b: id}; L0.phR[p].t[k] = {b: same ? id : MIR[id] || id}; }; L0.ld.forEach((l, i) => { put(0, l.k, RT.left[i]); put(1, l.k, (RT.p2 || [])[i], true); }); roleOf(L0, "gather").forEach((k, i) => put(2, k, (RT.gather || [])[i])); }
    return P;
  };
  const editable = () => IS_ADMIN && typeof can === "function" && can(SA);

  // 연맹 사람: 명단(ROSTER) + 응답자. 게임 ID 를 알면 ID 로, 모르면 "n:닉네임"
  const nameMap = () => {
    const m = {};
    Object.keys(LOOKUP).forEach(id => { if (LOOKUP[id].n) m[norm(LOOKUP[id].n)] = id; });
    Object.keys(SOLD).forEach(id => { if (SOLD[id].n) m[norm(SOLD[id].n)] = id; });
    DATA.forEach(p => { m[norm(p.name)] = p.id; if (p.gname) m[norm(p.gname)] = p.id; });
    return m;
  };
  let PC = {a: "", n: -1, list: []};
  const lkey = t => String(t || "").normalize("NFKC").toLowerCase().replace(/[^0-9a-z\u3131-\uD7A3\u4E00-\u9FFF]/g, "");
  const idByName = (n, a) => {
    const k = lkey(n); if (!k) return "";
    const hit = Object.keys(LOOKUP).filter(id => { const g = lkey(LOOKUP[id].n); return g === k || g.startsWith(k) || g.endsWith(k); });
    const pick = hit.length > 1 ? hit.filter(id => LOOKUP[id].a === a) : hit;
    return pick.length === 1 ? pick[0] : "";
  };
  const people = a => {
    if (PC.a === a && PC.n === DATA.length) return PC.list;
    const LR = (window.LEAGUE_ROSTER || {})[a];
    if (LR) {
      const out = LR.list.map(r => { const id = /^[0-9]{7,12}$/.test(r[4] || "") ? r[4] : idByName(r[0], a); return {k: id || "n:" + r[0], id, n: r[0], r: r[1], sp: r[2], gs: r[3], mt: +r[5] || 0, p: id ? ((LOOKUP[id] || {}).p || 0) : 0, tg: 0, aeh: (id && (LOOKUP[id] || {}).a === "AEH") || /[㐀-鿿]/.test(r[0]) || r[6] === "AEH"}; });
      out.forEach(q => { const d = q.id && DATA.find(x => x.id === q.id); q.d = d || null; const s = d && troops(d); if (s) q.tg = Math.max(s[0][0], s[1][0], s[2][0]); });
      PC = {a, n: DATA.length, list: out};
      return out;
    }
    const nm = nameMap(), out = [], seen = new Set();
    ((ROSTER[a] || {}).members || []).forEach(r => { const id = nm[norm(r[0])] || "", k = id || "n:" + r[0]; if (seen.has(k)) return; seen.add(k); out.push({k, id, n: r[0], p: +r[1] || 0, tg: +String(r[2] || "").replace(/[^0-9]/g, "") || 0}); });
    DATA.filter(p => p.ally === a && !seen.has(p.id)).forEach(p => { seen.add(p.id); out.push({k: p.id, id: p.id, n: p.gname || p.name, p: p.power || (LOOKUP[p.id] || {}).p || 0, tg: 0}); });
    out.forEach(q => { const d = q.id && DATA.find(x => x.id === q.id); q.d = d || null; const s = d && troops(d); if (s && !q.tg) q.tg = Math.max(s[0][0], s[1][0], s[2][0]); });
    out.sort((x, y) => y.p - x.p);
    PC = {a, n: DATA.length, list: out};
    return out;
  };
  const who = k => people(SA).find(q => q.k === k) || {k, id: "", n: k.replace(/^n:/, ""), p: 0, tg: 0};
  const marchK = k => { const q = who(k); return (q.id && offOf(q.id)) || DEF_MARCH; };
  const capOf = l => +l.cap || (who(l.k).id && RALLY[who(l.k).id]) || DEF_RALLY;
  const pw = p => !p ? "·" : LANG === "ko" ? (p / 1e8).toFixed(1) + "억" : Math.round(p / 1e6) + "M";
  const score = k => { const q = who(k), s = q.d && troops(q.d); return (q.sp || 0) * 1e18 + (q.tg || 0) * 1e15 + (s ? TGW(s, 0) + TGW(s, 1) + TGW(s, 2) : 0) * 1e3 + (q.p || 0) / 1e6; };

  // 역할 나누기: 참전자를 시련 순으로 위에서부터, 지정된 사람(fix)은 그 역할에 먼저
  const LSG = () => { const S = window.LEAGUE_STRATEGY, Z = S && LANG !== "ko" && (S[LANG] || S.en); if (!Z) return S; return Object.assign({}, S, {intro: Z.intro, phases: Z.phases, note: Z.note, recover: Object.assign({}, S.recover, Z.recover), teams: S.teams.map((x, i) => Object.assign({}, x, Z.teams[i])), captions: S.captions.map((c, i) => Object.assign({}, c, Z.captions[i])), roles: S.roles.map(r => Object.assign({}, r, Z.roles[r.k])), rvCap: Z.rvCap}); };
  const DIR = i => (LANG === "zh" ? "北東南西" : LANG === "ko" ? "북동남서" : "NESW")[i], DCOL = ["#ff6b6b", "#ffd43b", "#69db7c", "#4dabf7"];   // 북 빨강 · 동 노랑 · 남 초록 · 서 파랑(헷갈리지 않게)
  let MYPICK = ""; window.lgPickMe = v => { MYPICK = v; render(); };
  const triK = k => { const q = who(k), e = q.id && window.EMP_TOP ? (EMP_TOP.rows[700] || EMP_TOP.rows['700'] || []).find(r => String(r[12]) === q.id) : null; return q.mt || (q.id && (LOOKUP[q.id] || {}).m) || (e && e[3]) || (q.d && q.d.mystic) || 0; };
  function roleKs(L) {
    const SG = window.LEAGUE_STRATEGY; if (!SG || !window.LEAGUE_ROSTER) return [];
    const order = L.m.slice().sort((x, y) => triK(y) - triK(x)), fixed = new Set(), byRole = SG.roles.map(r => { const ks = (r.fix || []).map(n => order.find(k => who(k).n === n)).filter(Boolean); ks.forEach(k => fixed.add(k)); return ks; });
    const rest = order.filter(k => !fixed.has(k));
    // aehFirst: 그 역할 안에서 AEH · 한자 이름을 앞으로 모아 조가 되도록 같이 묶는다(시련 순은 그 안에서 유지)
    return SG.roles.map((r, ri) => { const ks = byRole[ri].concat(rest.splice(0, Math.max(0, r.n - byRole[ri].length))); return r.aehFirst ? ks.filter(k => who(k).aeh).concat(ks.filter(k => !who(k).aeh)) : ks; });
  }
  const roleOf = (L, key) => { const SG = window.LEAGUE_STRATEGY, KS = roleKs(L), i = SG ? SG.roles.findIndex(r => r.k === key) : -1; return i < 0 ? [] : KS[i] || []; };
  // 집결원 자동 배치: TG → 전투력 순으로 뱀 순서(1→N, N→1)로 나눠 준다. 집결 인원수를 넘으면 개인 부대
  function assign(L) {
    const R = L.ld.filter(l => L.m.includes(l.k)).map((l, i) => { const cap = capOf(l), own = Math.min(marchK(l.k), cap); return {l, i, cap, own, mem: [], sum: own}; });
    const lk = new Set(R.map(r => r.l.k)), PRE = new Set(), LDK = roleOf(L, "lead"), pool = (roleOf(L, "sub").forEach((k, i) => { const r = R.find(x => x.l.k === LDK[i]), v = marchK(k); if (r && !lk.has(k) && r.sum + v <= r.cap) { r.mem.push({k, v, p: 1}); r.sum += v; PRE.add(k); } }), L.m.filter(k => !lk.has(k) && !PRE.has(k))).sort((x, y) => score(y) - score(x)), solo = [];
    let pos = 0, dir = 1;
    pool.forEach(k => {
      const v = marchK(k);
      let done = false;
      for (let t = 0; t < R.length * 2 && !done; t++) {
        const r = R[pos];
        pos += dir; if (pos >= R.length) { pos = R.length - 1; dir = -1; } else if (pos < 0) { pos = 0; dir = 1; }
        if (!!who(r.l.k).aeh === !!who(k).aeh && r.sum + v <= r.cap) { r.mem.push({k, v}); r.sum += v; done = true; }
      }
      // 같은 무리(AEH · 한자 이름 / 그 밖) 집결장이 다 차면 아무 데나
      for (let t = 0; t < R.length * 2 && !done; t++) {
        const r = R[pos];
        pos += dir; if (pos >= R.length) { pos = R.length - 1; dir = -1; } else if (pos < 0) { pos = 0; dir = 1; }
        if (r.sum + v <= r.cap) { r.mem.push({k, v}); r.sum += v; done = true; }
      }
      if (!done) solo.push(k);
    });
    return {R, solo};
  }

  const css = `
#vLeague .lg{background:#0e1611;color:#d9e7d3;border:1px solid #2c4232;border-radius:14px;padding:14px;margin-bottom:12px;box-shadow:inset 0 0 0 1px rgba(201,162,39,.08)}
#vLeague .lg h2{margin:0 0 6px;font-size:17px;letter-spacing:.04em;color:#e9d48a;border:none;padding:0}
#vLeague .lg .d{font-size:12.5px;color:#9fb59a;margin-bottom:10px;line-height:1.5}
#vLeague .lgtop{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
#vLeague .lgtop select{min-height:38px;background:#16241a;color:#e9f2e4;border:1px solid #3a5641;border-radius:8px;padding:0 10px}
#vLeague .tabs{display:flex;gap:6px;flex-wrap:wrap}
#vLeague .tabs button{min-height:36px;padding:0 14px;border-radius:999px;border:1px solid #3a5641;background:#16241a;color:#cfe0c8;font-weight:700}
#vLeague .tabs button.on{background:#c9a227;border-color:#c9a227;color:#1b1503}
#vLeague .tabs.ph button.on{background:#e8590c;border-color:#e8590c;color:#fff}
#vLeague details.rl summary{cursor:pointer;font-weight:800;color:#e9d48a}
#vLeague .rl ul{margin:8px 0;padding-inline-start:18px;font-size:13px;line-height:1.6}
#vLeague table.bt{width:100%;border-collapse:collapse;font-size:12.5px;margin-top:6px}
#vLeague table.bt th,#vLeague table.bt td{border-bottom:1px solid #24372a;padding:5px 4px;text-align:start}
#vLeague table.bt td.n{text-align:end;font-variant-numeric:tabular-nums;white-space:nowrap}
#vLeague .ros{max-height:380px;overflow:auto;border:1px solid #24372a;border-radius:10px}
#vLeague .rr{display:flex;align-items:center;gap:8px;padding:6px 8px;border-bottom:1px solid #1d2d22;font-size:13px}
#vLeague .rr.p{background:rgba(201,162,39,.10)} #vLeague .rr.s{background:rgba(116,192,252,.08)}
#vLeague .rr .nm{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#vLeague .rr .pw{color:#9fb59a;font-variant-numeric:tabular-nums;white-space:nowrap;font-size:12px}
#vLeague .seg{display:flex;flex:none} #vLeague .seg button{min-height:28px;padding:0 9px;font-size:12px;border:1px solid #3a5641;background:#132017;color:#cfe0c8;border-radius:0}
#vLeague .seg button:first-child{border-radius:6px 0 0 6px} #vLeague .seg button:last-child{border-radius:0 6px 6px 0}
#vLeague .seg button.on.p{background:#c9a227;color:#1b1503;border-color:#c9a227} #vLeague .seg button.on.s{background:#1c7ed6;color:#fff;border-color:#1c7ed6} #vLeague .seg button.on.n{background:#2b3d2f}
#vLeague .tag{font-size:11px;padding:1px 6px;border-radius:4px;background:#2b3d2f;color:#cfe0c8;white-space:nowrap}
#vLeague .chips{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 10px}
#vLeague .chip{min-height:32px;padding:0 10px;border-radius:999px;border:1px solid #3a5641;background:#16241a;color:#e9f2e4;font-size:13px;font-weight:700;display:inline-flex;align-items:center;gap:6px}
#vLeague .chip i{font-style:normal;display:inline-flex;width:20px;height:20px;border-radius:50%;align-items:center;justify-content:center;color:#111;font-size:12px}
#vLeague .chip.on{outline:2px solid #fff;outline-offset:1px}
#vLeague .rc{border:1px solid #2c4232;border-radius:10px;padding:8px 10px;margin-bottom:8px;background:#122017}
#vLeague .rc .hd{display:flex;align-items:center;gap:8px;font-weight:800;flex-wrap:wrap}
#vLeague .rc .hd .sp{flex:1}
#vLeague .rc input{width:110px;min-height:30px;background:#0b130e;color:#fff;border:1px solid #3a5641;border-radius:6px;text-align:end;padding:0 6px}
#vLeague .bar{height:6px;border-radius:3px;background:#24372a;margin:6px 0;overflow:hidden} #vLeague .bar b{display:block;height:100%;background:#c9a227}
#vLeague .ml{display:flex;flex-wrap:wrap;gap:4px 10px;font-size:12.5px;color:#cfe0c8}
#vLeague .map{width:100%;max-width:760px;display:block;margin:0 auto;touch-action:manipulation;border-radius:10px}
#vLeague .map text{font-family:inherit;pointer-events:none}
#vLeague .map .bd{cursor:pointer}
#vLeague textarea{width:100%;min-height:70px;background:#0b130e;color:#e9f2e4;border:1px solid #3a5641;border-radius:8px;padding:8px;font:inherit;font-size:13px;box-sizing:border-box}
#vLeague .val{font-size:12.5px;color:#ffd8a8;margin:6px 0}
#vLeague pre{white-space:pre-wrap;background:#0b130e;border:1px solid #24372a;border-radius:8px;padding:10px;font-size:12.5px;line-height:1.55;margin:8px 0;color:#e9f2e4}
#vLeague .sv{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
#vLeague .sv .pass{max-width:140px}
#vLeague .warn{color:#ffa94d;font-weight:700;font-size:12.5px}
#vLeague .pl{display:flex;align-items:center;gap:10px;margin:10px 0 6px;flex-wrap:wrap}
#vLeague .pl input[type=range]{flex:1;min-width:160px;accent-color:#e8590c}
#vLeague .clk{display:inline-flex;align-items:center;font:800 22px/1 ui-monospace,Consolas,monospace;color:#ffe8a3;background:#0b130e;border:1px solid #3a5641;border-radius:8px;padding:4px 8px}
#vLeague .clk .w{display:inline-block;height:1.15em;overflow:hidden;width:.62em;text-align:center}
#vLeague .clk .w b{display:block;font-weight:800;transition:none}
#vLeague .clk .w u{display:block;height:1.15em;line-height:1.15em;text-decoration:none}
#vLeague .clk .sep{font-style:normal;padding:0 2px}
#vLeague .pts{font-weight:800;color:#ffd8a8;font-variant-numeric:tabular-nums}
#vLeague .pj button{min-height:32px}
#vLeague .pj button.on{background:#e8590c;border-color:#e8590c;color:#fff}
#vLeague #lgCall{display:none}
#vLeague .call{min-height:44px;margin:6px 0;padding:8px 12px;border-radius:12px;background:#f8f1dc;color:#2a1a08;font-size:13px;line-height:1.5;opacity:0;transform:translateY(8px);transition:opacity .35s ease,transform .35s cubic-bezier(.2,1.4,.4,1)}
#vLeague .call b{display:block;color:#c2410c;font-size:12px}
#vLeague .call.on{opacity:1;transform:none}
#vLeague .call.out{transition-duration:.14s;opacity:0;transform:translateY(-6px)}
#vLeague #lgLeg{display:none}
#vLeague .post{border:1px solid #2c4232;border-radius:10px;padding:10px;margin-bottom:8px;background:#122017}
#vLeague .post b{color:#e9d48a} #vLeague .post .by{font-size:11.5px;color:#9fb59a;margin:2px 0 6px}
#vLeague .post p{margin:0;white-space:pre-wrap;font-size:13px;line-height:1.55}
#vLeague input.lgt{width:100%;min-height:36px;background:#0b130e;color:#e9f2e4;border:1px solid #3a5641;border-radius:8px;padding:0 8px;box-sizing:border-box;margin-bottom:6px}
#vLeague .phd{font-size:12px;color:#ffc078;margin:4px 0 8px}
`;
  function ensureCss() { if (!document.getElementById("lgCss")) { const s = document.createElement("style"); s.id = "lgCss"; s.textContent = css; document.head.appendChild(s); } }

  function rulesHtml() {
    const ko = LANG === "ko";
    const li = LANG === "zh" ? [
      "前 20 名聯盟參加 · 兩個軍團（第 2 軍團需聯盟 Lv.6 + 本週累計登入 40 人）· 參戰 + 替補 15 人以上才能配對",
      "盟主 · R4 以上最多選 30 名參戰 + 10 名替補（本頁以軍團 1 的 30 + 20 為準）· 一人只能在一個軍團",
      "配對分數 = 報名者中部隊戰力前 25 名（領主裝備 · 英雄裝備 · 戰鬥科技）。聯盟獎勵依軍團 1 的勝負",
      "士兵不會死亡 — 傷兵送到戰場醫院（無上限），離開戰場立即痊癒。沒有幫助按鈕，請準備治療加速",
      "戰鬥開始時高級遷城免費 1 次（冷卻後恢復）· 離開戰場 12 分鐘後才能再進場",
      "分數：首佔 + 持續佔領 + 擊殺（防守時每擊殺 1 萬戰力個人 40 · 進攻時每 1 萬個人 80，沒有聯盟分數）",
      "超過建築上限的分數會變成「軍需物資」散落 → 撿起來取得。據點被佔領時，累積分數 50% 歸進攻方，50% 歸防守方（防守失敗則失去）",
      "第 1 階段：聖所 · 修道院 · 鐘樓 · 馬廄 / 第 2 階段：聖劍祭壇 · 教化之廳 · 傭兵營地 / 第 3 階段（30 分）：4 條地道"
    ] : ko ? [
      "상위 20위 연맹 참여 · 군단 2개(제2군단은 연맹 Lv.6 + 이번 주 누적 접속 40명) · 참전+후보 15명 이상이어야 매칭",
      "맹주 · R4 이상이 참전 최대 30명 · 후보 10명 선택(본 사이트는 참전 20 · 후보 10 기준) · 한 사람은 한 군단에만",
      "매칭 점수 = 지원자 중 부대 전투력 상위 25명(영주 장비 · 영웅 장비 · 전투 과학). 연맹 보상은 군단 1의 승패 기준",
      "병사는 죽지 않음 — 부상병은 전장 병원(무제한)으로, 전장을 나가면 즉시 완쾌. 도움 버튼은 없으니 치료 가속 준비",
      "전투 시작 시 고급 도시 이전 1회 무료(쿨타임 뒤 회복) · 전장을 떠나면 12분 뒤 복귀 가능",
      "포인트: 첫 점령 + 지속 점령 + 처치(방어 중 처치 전투력 1만당 개인 40 · 공격 중 1만당 개인 80, 연맹 점수는 없음)",
      "건물 상한을 넘은 점수는 [군수 물자]로 흩어짐 → 주워서 획득. 점령당하면 쌓인 점수의 50%는 점령 측, 50%는 방어 측(방어 실패 시 잃음)",
      "1단계: 성소 · 수도원 · 시계탑 · 마구간 / 2단계: 성검 제단 · 교화의 홀 · 용병 주둔지 / 3단계(30분): 땅굴 4곳"
    ] : [
      "Top 20 alliances · two legions (Legion 2 needs alliance Lv.6 + 40 weekly logins) · 15+ combatants and subs to match",
      "R4+ choose up to 30 combatants + 10 substitutes (this page uses 20 + 10) · one legion per person",
      "Matchmaking = squad power of the top 25 registered. Alliance rewards follow Legion 1's result",
      "Troops never die — wounded go to an unlimited field infirmary and heal on leaving. No help button, bring healing speedups",
      "One free advanced teleport at start (recharges) · leaving the field means a 12-minute re-entry cooldown",
      "Points: first capture + holding + kills (10k power killed while defending = 40 personal, while attacking = 80 personal; no alliance points)",
      "Points above a building's cap drop as supply carts to pick up. When a building falls, 50% of stored points go to the attacker, 50% to the defender (lost if defence fails)",
      "Phase 1: Sanctums · Abbeys · Bell Tower · Stables / Phase 2: Swordshrine · Hall · Mercenary Camp / Phase 3 (30 min): four Undercellars"
    ];
    const rows = B.map(b => '<tr><td>' + ICON[b.k] + ' ' + esc(bn(b)) + '</td><td class="n">' + b.ph + '</td><td class="n">' + (b.f ? fmt(b.f) : '?') + '</td><td class="n">' + (b.m ? '+' + fmt(b.m) : '?') + '</td><td>' + esc(b.fx ? (LANG === "zh" ? ZHFX[b.id] || b.fx.en : b.fx[ko ? "ko" : "en"]) : "") + '</td></tr>').join("");
    return '<details class="rl"><summary>' + st("rules") + '</summary><ul>' + li.map(x => '<li>' + esc(x) + '</li>').join("") + '</ul><table class="bt"><tr>' + st("bTh").map(h => '<th>' + esc(h) + '</th>').join("") + '</tr>' + rows + '</table></details>';
  }

  // 지도 이름표: 집결장 이름 + 짝 서브 집결장(파트너) 이름. 너무 길면 줄임
  const shortN = n => { n = String(n || "").replace(/[\u1D00-\u1DBF\u02B0-\u02FF]/g, "").trim(); return n.length > 11 ? n.slice(0, 10) + "…" : n; };
  const pairOf = (L, k) => { const i = roleOf(L, "lead").indexOf(k); return i < 0 ? "" : (roleOf(L, "sub")[i] || ""); };
  const nameTag = (L, k, x, y, color) => {
    const a = shortN(who(k).n), pk = pairOf(L, k), b = pk ? shortN(who(pk).n) : "";
    if (!a) return "";
    // 번호 동그라미(x, y) 오른쪽에 붙인다 — 오른쪽 끝이면 왼쪽으로
    const w = Math.max(a.length * 9.5, b ? (b.length + 2) * 8.2 : 0) + 14, h = b ? 36 : 22, left = x + 20 + w > MW - 4;
    const rx = left ? x - 20 - w : x + 20, ry = y - 11, tx = rx + 7;
    const t = (yy, txt, fs, fill) => '<text x="' + tx + '" y="' + yy + '" font-size="' + fs + '" font-weight="900" fill="' + fill + '">' + esc(txt) + '</text>';
    return '<g class="lgNm" pointer-events="none"><rect x="' + rx + '" y="' + ry + '" width="' + w + '" height="' + h + '" rx="7" fill="rgba(20,12,4,.82)" stroke="' + color + '" stroke-width="2"/>' +
      t(ry + 16, a, 15, color) + (b ? t(ry + 31, "↔ " + b, 13, "#ffe8cc") : "") + '</g>';
  };
  function mapSvg(L, A) {
    const ph = PH(L)[SP], ko = LANG === "ko", US = SD ? RED : BLUE, THEM = SD ? BLUE : RED;
    const lead = A.R.map(r => r.l.k);
    const rh = (x, y, w, h) => [[x - w, y], [x, y - h], [x + w, y], [x, y + h]].map(p => p.join(",")).join(" ");   // 마름모(쿼터뷰 바닥판)
    let s = '<svg class="map" id="lgMap" viewBox="0 0 ' + MW + ' ' + MH + '" xmlns="http://www.w3.org/2000/svg">' +
      '<defs>' +
      '<radialGradient id="lgf" cx="50%" cy="50%" r="62%"><stop offset="0" stop-color="#b8743a"/><stop offset=".7" stop-color="#94592b"/><stop offset="1" stop-color="#6e4120"/></radialGradient>' +
      '<linearGradient id="lgc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e2c79d"/><stop offset="1" stop-color="#a88a62"/></linearGradient>' +
      '<pattern id="lgg" width="46" height="23" patternUnits="userSpaceOnUse"><path d="M0 11.5L23 0L46 11.5L23 23Z" fill="none" stroke="rgba(60,30,10,.22)" stroke-width="1"/></pattern>' +
      '<marker id="lga" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="context-stroke"/></marker>' +
      '<filter id="lgs" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="#000" flood-opacity=".45"/></filter>' +
      '</defs>' +
      '<rect width="' + MW + '" height="' + MH + '" fill="#d9d2c6"/>' +
      // 절벽(바깥 테두리)과 모래 전장 — 게임 화면처럼 모서리가 깎인 마름모
      '<polygon points="' + FIELD.map(p => [p[0] + (p[0] < MW / 2 ? -14 : 14), p[1] + (p[1] < MH / 2 ? -14 : 14)].join(",")).join(" ") + '" fill="url(#lgc)" stroke="#8a6d48" stroke-width="3"/>' +
      '<polygon points="' + FIELD.map(p => p.join(",")).join(" ") + '" fill="url(#lgf)" stroke="#5a3519" stroke-width="3"/>' +
      '<polygon points="' + FIELD.map(p => p.join(",")).join(" ") + '" fill="url(#lgg)"/>' +
      '<path d="M130 300 L240 330 L300 420 M560 140 L620 250 L720 300 M380 560 L470 470 L560 470 M600 560 L700 520" fill="none" stroke="rgba(70,35,10,.28)" stroke-width="2"/>';
    // 진영
    [[US, "#4dabf7", "rgba(51,154,240,.32)", ko ? "아군 진입" : "ALLY"], [THEM, "#ff6b6b", "rgba(240,62,62,.32)", ko ? "적군 진입" : "ENEMY"]].forEach(z => {
      s += '<polygon points="' + rh(z[0][0], z[0][1], 52, 40) + '" fill="' + z[2] + '" stroke="' + z[1] + '" stroke-width="4"/>' +
        '<text x="' + z[0][0] + '" y="' + (z[0][1] + 64) + '" text-anchor="middle" font-size="19" font-weight="800" fill="' + z[1] + '" stroke="#2b1a0c" stroke-width="4" paint-order="stroke">' + z[3] + '</text>';
    });
    // 건물: 주황 바닥판 + 아이콘 + 이름표
    B.forEach(b => {
      const open = b.ph <= SP + 1, big = b.k === "alt" ? 1.8 : b.k === "san" ? 1.35 : 1, w = 46 * big, hh = 25 * big;
      const lab = bn(b) + (open ? "" : " 🔒" + b.ph);
      s += '<g class="bd" data-b="' + b.id + '" opacity="' + (open ? 1 : .45) + '" filter="url(#lgs)">' +
        '<polygon points="' + rh(b.x, b.y + 6 * big, w, hh) + '" fill="' + (b.k === "alt" ? "rgba(255,200,80,.30)" : "rgba(255,170,60,.18)") + '" stroke="' + (open ? "#ffc533" : "#9c8a66") + '" stroke-width="3"/>' +
        '<text x="' + b.x + '" y="' + (b.y + 14 * big) + '" text-anchor="middle" font-size="' + Math.round(34 * big) + '">' + ICON[b.k] + '</text>' +
        '<rect x="' + (b.x - lab.length * 8.2 - 8) + '" y="' + (b.y + hh + 12 * big) + '" width="' + (lab.length * 16.4 + 16) + '" height="26" rx="13" fill="rgba(30,18,8,.78)"/>' +
        '<text x="' + b.x + '" y="' + (b.y + hh + 12 * big + 18.5) + '" text-anchor="middle" font-size="16" font-weight="800" fill="' + (open ? "#ffe8a3" : "#c9bba0") + '">' + esc(lab) + '</text></g>';
    });
    // 땅굴(3단계)
    if (SP === 2) CEL(L).forEach((c, i) => {
      s += '<g filter="url(#lgs)"><polygon points="' + rh(c[0], c[1], 34, 20) + '" fill="rgba(60,40,20,.75)" stroke="#ffa94d" stroke-width="3" stroke-dasharray="7 5"/><text x="' + c[0] + '" y="' + (c[1] + 9) + '" text-anchor="middle" font-size="24">⛏</text>' +
        '<text x="' + c[0] + '" y="' + (c[1] + 44) + '" text-anchor="middle" font-size="16" font-weight="800" fill="#ffc078" stroke="#2b1a0c" stroke-width="4" paint-order="stroke">' + (ko ? "땅굴 " : "Tunnel ") + (i + 1) + '</text></g>';
    });
    // 공격 좌표: 아군 진입 지점에서 목표까지 화살표 + 번호
    const stack = {};
    const tgt = (k, n, color, nm) => {
      const t = ph.t[k];
      if (!t) return;
      const b = t.b && B.find(x => x.id === t.b), x = b ? b.x : +t.x, y = b ? b.y : +t.y;
      if (!isFinite(x) || !isFinite(y)) return;
      const key = Math.round(x) + ":" + Math.round(y), j = stack[key] = (stack[key] || 0) + 1;
      const sx = US[0] + (SD ? -40 : 40), sy = US[1], dx = x - sx, dy = y - sy, len = Math.hypot(dx, dy) || 1, bend = Math.min(40 + j * 22, len * .3);
      const cx = (sx + x) / 2 + dy / len * bend, cy = (sy + y) / 2 - dx / len * bend;
      const ex = x - dx / len * (b ? 34 : 12), ey = y - dy / len * (b ? 22 : 12);
      s += '<path d="M' + sx + ' ' + sy + ' Q ' + cx + ' ' + cy + ' ' + ex + ' ' + ey + '" fill="none" stroke="#1b1208" stroke-width="7" opacity=".45"/>' +
        '<path d="M' + sx + ' ' + sy + ' Q ' + cx + ' ' + cy + ' ' + ex + ' ' + ey + '" fill="none" stroke="' + color + '" stroke-width="4" stroke-dasharray="12 7" marker-end="url(#lga)"/>';
      if (!b) s += '<g stroke="' + color + '" stroke-width="4"><line x1="' + (x - 16) + '" y1="' + y + '" x2="' + (x + 16) + '" y2="' + y + '"/><line x1="' + x + '" y1="' + (y - 16) + '" x2="' + x + '" y2="' + (y + 16) + '"/></g><circle cx="' + x + '" cy="' + y + '" r="10" fill="none" stroke="' + color + '" stroke-width="4"/>';
      const bx = x + 30 + (j - 1) * 30, by = y - 34;
      s += '<circle cx="' + bx + '" cy="' + by + '" r="15" fill="' + color + '" stroke="#1b1208" stroke-width="3"/><text x="' + bx + '" y="' + (by + 6.5) + '" text-anchor="middle" font-size="' + (String(n).length > 1 ? 12 : 18) + '" font-weight="900" fill="#1b1208">' + n + '</text>';
      if (nm) s += nameTag(L, k, bx, by, color);
    };
    if (!PLAY.on) { lead.forEach((k, i) => tgt(k, i + 1, LC[i % LC.length], 1)); tgt("solo", "S", "#dee2e6"); roleOf(L, "gather").forEach((k, i) => tgt(k, st("gl") + (i + 1), "#63e6be")); }
    return s + '<g id="lgOv"></g></svg>';
  }

  const tName = t => { if (!t) return ""; const b = t.b && B.find(x => x.id === t.b); return b ? bn(b) : st("free") + " (" + Math.round(t.x) + ", " + Math.round(t.y) + ")"; };
  function briefText(L, A, lang) {
    const keep = LANG; LANG = lang;   // 브리핑 언어만 잠깐 바꿔 쓴다
    try {
      const nm = k => who(k).n;
      let out = st("brief", SA, SL + 1) + "\n";
      [0, 1].forEach(d => {
      out += "\n■■ " + st(d ? "sideR" : "sideL") + " ■■\n";
      [0, 1, 2].forEach(p => {
        const ph = PH(L, d)[p], lines = [];
        A.R.forEach((r, i) => { const t = ph.t[r.l.k]; lines.push("①②③④⑤⑥⑦⑧".charAt(i) + " " + nm(r.l.k) + (t ? " → " + tName(t) : "") + "  (" + st("bMem", r.mem.length) + (r.mem.length ? ": " + r.mem.map(m => nm(m.k)).join(", ") : "") + ")"); });
        const ts = ph.t.solo;
        if (A.solo.length || ts) lines.push("Ⓢ " + st("bSolo") + (ts ? " → " + tName(ts) : "") + (A.solo.length ? ": " + A.solo.map(nm).join(", ") : ""));
        if (p > 0 && !Object.keys(ph.t).length && !ph.memo) { out += "\n━ " + st("ph")[p] + " ━\n" + (lang === "ko" ? "↳ 앞 단계 그대로" : lang === "zh" ? "↳ 與前一階段相同" : "↳ same as before") + "\n"; return; }
        if (!lines.length && !ph.memo) return;
        out += "\n━ " + st("ph")[p] + " — " + st("phd")[p] + " ━\n" + lines.join("\n") + (ph.memo ? "\n📝 " + ph.memo : "") + "\n";
      });
      });
      return out.trim();
    } finally { LANG = keep; }
  }

  // ── 작전 재생 ────────────────────────────────────────────
  // 화면은 시각 t(분)의 함수다. 단계 시작 시각 PT(2단계 15분 · 땅굴 30분), 이동 속도 MSPD(지도 단위/분)
  const PT = [0, 15, 30], TMAX = 60, MSPD = 70;
  let PLAY = {on: false, run: false, t: 0, spd: 1, last: 0, pi: -1};
  const ease = u => u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
  const qpt = (a, c, b, u) => [(1 - u) * (1 - u) * a[0] + 2 * (1 - u) * u * c[0] + u * u * b[0], (1 - u) * (1 - u) * a[1] + 2 * (1 - u) * u * c[1] + u * u * b[1]];
  const smooth = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
  // 무리(집결장 · 개인 부대)와 단계별 이동 구간
  function playGroups(L, A) {
    const US = SD ? RED : BLUE, home = [US[0] + (SD ? -40 : 40), US[1]];
    const G = A.R.map((r, i) => ({k: r.l.k, n: i + 1, c: LC[i % LC.length], mem: r.mem.map(m => m.k)}));
    if ([0, 1, 2].some(p => PH(L)[p].t.solo)) G.push({k: "solo", n: "S", c: "#dee2e6", mem: A.solo});
    roleOf(L, "gather").forEach((k, i) => G.push({k, n: st("gl") + (i + 1), c: "#63e6be", mem: []}));
    G.forEach(g => {
      let cur = home, prev = null; g.seg = []; g.home = home;
      [0, 1, 2].forEach(p => {
        const t = PH(L)[p].t[g.k]; if (!t) return;
        const key = t.b || (Math.round(t.x) + "," + Math.round(t.y)); if (key === prev) return;
        const b = t.b && B.find(x => x.id === t.b), to = b ? [b.x, b.y] : [+t.x, +t.y];
        const dx = to[0] - cur[0], dy = to[1] - cur[1], len = Math.hypot(dx, dy) || 1, bend = Math.min(60, len * .25);
        const c = [(cur[0] + to[0]) / 2 + dy / len * bend, (cur[1] + to[1]) / 2 - dx / len * bend];
        g.seg.push({t0: PT[p], t1: PT[p] + Math.max(.6, len / MSPD), a: cur, c, b: to, bd: b || null});
        cur = to; prev = key;
      });
    });
    // 건물 점령 구간: 도착(열리기 전이면 열릴 때)부터 그 무리가 다음 목표로 떠날 때까지
    const hold = {};
    G.forEach(g => g.seg.forEach((sg, i) => {
      if (!sg.bd) return;
      const open = PT[sg.bd.ph - 1] || 0, s0 = Math.max(sg.t1, open), e0 = g.seg[i + 1] ? g.seg[i + 1].t0 : TMAX;
      if (e0 > s0) (hold[sg.bd.id] = hold[sg.bd.id] || []).push([s0, e0, g.c]);
    }));
    return {G, hold};
  }
  function posAt(g, t) {
    let p = g.home;
    for (const sg of g.seg) { if (t < sg.t0) break; if (t < sg.t1) return {p: qpt(sg.a, sg.c, sg.b, ease((t - sg.t0) / (sg.t1 - sg.t0))), moving: true}; p = sg.b; }
    return {p, moving: false};
  }
  // 손으로 그은 듯한 동그라미(건물마다 같은 떨림) — 경로 길이 1 로 두고 dashoffset 으로 긋는다
  function roughRing(b, color, q) {
    let seed = 0; for (const ch of b.id) seed = (seed * 31 + ch.charCodeAt(0)) % 997;
    const r = b.k === "alt" ? 1.8 : b.k === "san" ? 1.35 : 1, rx = 62 * r, ry = 38 * r, pts = [];
    for (let i = 0; i <= 40; i++) { const a = -2.2 + i / 40 * Math.PI * 2.25, w = 1 + .06 * Math.sin(a * 3 + seed) + i / 40 * .08; pts.push((b.x + Math.cos(a) * rx * w).toFixed(1) + "," + (b.y + 6 + Math.sin(a) * ry * w).toFixed(1)); }
    return '<polyline points="' + pts.join(" ") + '" pathLength="1" fill="none" stroke="' + color + '" stroke-width="4" stroke-linecap="round" stroke-dasharray="1" stroke-dashoffset="' + (1 - q).toFixed(3) + '" opacity=".9"/>';
  }
  // 오도미터: 자리마다 숫자 띠를 굴린다(아래 자리가 넘어갈 때만 윗자리가 같이 돈다)
  function odo(el, cols) {
    if (!el.firstChild) el.innerHTML = cols.map(c => c === ":" ? '<i class="sep">:</i>' : '<span class="w"><b>' + c.strip.split("").map(n => "<u>" + n + "</u>").join("") + '</b></span>').join("");
    let k = 0;
    cols.forEach(c => { if (c === ":") return; const w = el.querySelectorAll(".w b")[k++]; if (w) w.style.transform = "translateY(" + (-c.v * 1.15).toFixed(3) + "em)"; });
  }
  const REC_OFF = [[0, -60, "북"], [82, 0, "동"], [0, 62, "남"], [-82, 0, "서"]];
  // 회수조 역할 영상: 수도원 하나를 크게 — 싸움이 붙으면 전리품(동전)이 사방으로 튀고, 회수 1조 4명이 동 · 서 · 남 · 북 자기 구역만 주워 제자리로(이박사님 11-08)
  const RV = {run: false, t0: 0, seed: 7, plan: null, nm: []};
  const RV_POST = [[300, 84, "북"], [482, 200, "동"], [300, 316, "남"], [118, 200, "서"]], RV_C = [300, 200], RV_CYC = 9.5;
  const RV_CAP = [[0, 1.5, "① 거점에서 공격 · 수비가 붙으면"], [1.5, 3.3, "② 전리품(동전)이 사방으로 튄다"], [3.3, 6.8, "③ 동 · 서 · 남 · 북 — 자기 구역만 행군(선)으로 회수"], [6.8, 9.5, "④ 제자리를 지키며 행군으로 가져온다"]];
  function rvPlan(seed) {
    let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const coins = [];
    for (let i = 0; i < 16; i++) { const a = rnd() * Math.PI * 2, r = 45 + rnd() * 80; coins.push({x: RV_C[0] + Math.cos(a) * r * 1.55, y: RV_C[1] + Math.sin(a) * r * .95, d: rnd() * .45}); }
    coins.forEach(c => { const dx = (c.x - RV_C[0]) / 182, dy = (c.y - RV_C[1]) / 116; c.q = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0); });
    // 사람은 제자리 — 자기 구역 동전마다 행군(선)을 보내 가져온다. 가까운 순으로 3.4초부터 0.4초 간격, 가는 데 0.35초 · 오는 데 0.35초
    coins.forEach(c => { const p = RV_POST[c.q]; c.dist = Math.hypot(c.x - p[0], c.y - p[1]); });
    RV_POST.forEach((p, q) => coins.filter(c => c.q === q).sort((a, b) => a.dist - b.dist).forEach((c, j) => { c.t0 = 3.4 + j * .4; c.pick = c.t0 + .35; c.home = c.pick + .35; }));
    return {coins};
  }
  function rvFrame(now) {
    const el = $("lgRec"); if (!el || !el.getClientRects().length) { RV.run = false; return; }
    if (!RV.t0 || !RV.plan) { RV.t0 = now; RV.plan = rvPlan(RV.seed); try { RV.nm = roleOf(plan(SA).L[SL], "recover").slice(0, 4).map(k => who(k).n); } catch (e) { RV.nm = []; } }
    const t = (now - RV.t0) / 1000;
    if (t >= RV_CYC) { RV.seed = RV.seed * 31 % 9973 + 1; RV.plan = null; RV.t0 = 0; requestAnimationFrame(rvFrame); return; }
    const C = RV.plan.coins;
    let h = '<g stroke="#f3e3c3" stroke-width="2" stroke-dasharray="4 9" opacity=".3"><line x1="36" y1="32" x2="564" y2="368"/><line x1="564" y1="32" x2="36" y2="368"/></g>';
    // 수도원
    h += '<polygon points="300,152 384,200 300,248 216,200" fill="#d9822b" stroke="#2b1a0c" stroke-width="4"/><text x="300" y="218" text-anchor="middle" font-size="56">🏰</text><text x="300" y="272" text-anchor="middle" font-size="16" font-weight="900" fill="#fff3d6" stroke="#2b1a0c" stroke-width="4" paint-order="stroke">' + (LANG === "zh" ? "修道院" : LANG === "ko" ? "수도원" : "Abbey") + '</text>';
    // 적 공격(붉은 화살이 들어와 부딪힌다)
    if (t < 1.9) { const u = Math.min(1, t / 1.3); h += '<path d="M590 30 Q 470 60 372 168" pathLength="1" fill="none" stroke="#ff6b6b" stroke-width="6" stroke-linecap="round" stroke-dasharray="1" stroke-dashoffset="' + (1 - u).toFixed(3) + '" opacity="' + (t < 1.5 ? 1 : (1.9 - t) / .4).toFixed(2) + '"/>'; }
    if (t >= 1.3 && t < 2.1) { const u = (t - 1.3) / .8; h += '<circle cx="300" cy="200" r="' + (40 + u * 120).toFixed(1) + '" fill="none" stroke="#ffe066" stroke-width="' + (6 * (1 - u)).toFixed(1) + '" opacity="' + (1 - u).toFixed(2) + '"/>'; }
    // 동전: 1.5초부터 사방으로 튀어 떨어진다 · 주우면 사라진다
    C.forEach(c => {
      const s0 = 1.5 + c.d; if (t < s0 || t >= c.pick) return;
      const u = Math.min(1, (t - s0) / .55), x = RV_C[0] + (c.x - RV_C[0]) * u, y = RV_C[1] + (c.y - RV_C[1]) * u - Math.sin(u * Math.PI) * 70;
      h += '<g><circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="9" fill="#ffd43b" stroke="#8a5a00" stroke-width="2.5"/><circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="4.5" fill="none" stroke="#e8a800" stroke-width="1.5"/></g>';
    });
    // 행군 선: 아이디에서 전리품까지 선을 긋고, 닿으면 줍는다(전리품이 사라지고 선이 옅어진다)
    C.forEach(c => {
      if (t < c.t0 || t >= c.home) return;
      const p = RV_POST[c.q], got = t >= c.pick, u = ease(got ? 1 : (t - c.t0) / (c.pick - c.t0)), al = got ? 1 - (t - c.pick) / (c.home - c.pick) : 1;
      const e = [p[0] + (c.x - p[0]) * u, p[1] + (c.y - p[1]) * u];
      h += '<g opacity="' + al.toFixed(2) + '"><line x1="' + p[0] + '" y1="' + p[1] + '" x2="' + e[0].toFixed(1) + '" y2="' + e[1].toFixed(1) + '" stroke="#1b1208" stroke-width="6" stroke-linecap="round" opacity=".5"/><line x1="' + p[0] + '" y1="' + p[1] + '" x2="' + e[0].toFixed(1) + '" y2="' + e[1].toFixed(1) + '" stroke="' + DCOL[c.q] + '" stroke-width="3" stroke-linecap="round"/>' +
        (got ? '<circle cx="' + c.x.toFixed(1) + '" cy="' + c.y.toFixed(1) + '" r="' + (9 + (1 - al) * 12).toFixed(1) + '" fill="none" stroke="#ffd43b" stroke-width="3"/>' : '') + '</g>';
    });
    // 회수 1조 4명(동서남북) — 제자리 고정
    RV_POST.forEach((p, q) => {
      const [x, y] = p, got = C.filter(c => c.q === q && c.home <= t).length;
      h += '<g><circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="16" fill="' + DCOL[q] + '" stroke="#1b1208" stroke-width="3"/><text x="' + x.toFixed(1) + '" y="' + (y + 6).toFixed(1) + '" text-anchor="middle" font-size="15" font-weight="900" fill="#1b1208">' + DIR(q) + '</text>' +
        (RV.nm[q] ? '<text x="' + x.toFixed(1) + '" y="' + (y + 34).toFixed(1) + '" text-anchor="middle" font-size="13" font-weight="800" fill="#f3f0ff" stroke="#1b1208" stroke-width="4" paint-order="stroke">' + esc(RV.nm[q]) + '</text>' : '') +
        (got ? '<text x="' + (x + 20).toFixed(1) + '" y="' + (y - 12).toFixed(1) + '" font-size="14" font-weight="900" fill="#ffd43b" stroke="#1b1208" stroke-width="4" paint-order="stroke">+' + got + '</text>' : '') + '</g>';
    });
    // 자막
    const cp = ((LSG() || {}).rvCap || RV_CAP).find(c => c[0] <= t && t < c[1]);
    if (cp) { const al = Math.max(0, Math.min(1, (t - cp[0]) / .25, (cp[1] - t) / .25)), w = 40 + cp[2].length * 15; h += '<g opacity="' + al.toFixed(2) + '"><rect x="' + (300 - w / 2) + '" y="8" width="' + w + '" height="32" rx="16" fill="#f8f1dc" stroke="#1b1208" stroke-width="3"/><text x="300" y="30" text-anchor="middle" font-size="16" font-weight="900" fill="#2a1a08">' + esc(cp[2]) + '</text></g>'; }
    h += '<text x="592" y="372" text-anchor="end" font-size="12" font-weight="800" fill="#f3e3c3" opacity=".8">' + (LANG === "zh" ? "回收 1 組示範" : LANG === "ko" ? "회수 1조 예시" : "Recovery squad 1") + '</text>';
    el.innerHTML = h;
    requestAnimationFrame(rvFrame);
  }
  function recStart() { if (RV.run || !$("lgRec")) return; RV.run = true; RV.plan = null; RV.t0 = 0; requestAnimationFrame(rvFrame); }
  function playFrame() {
    const V = $("vLeague"), ov = $("lgOv"); if (!ov) return;
    const P = plan(SA), L = P.L[SL], A = assign(L), t = PLAY.t, {G, hold} = playGroups(L, A);
    const meId = typeof myId === "function" ? myId() : "", mine = G.find(g => meId && (g.k === meId || g.mem.includes(meId)));
    const pi = PT.filter(m => m <= t).length - 1;
    // 단계에 따라 건물 열림
    V.querySelectorAll("#lgMap g.bd").forEach(e => { const b = B.find(x => x.id === e.dataset.b); if (b) e.setAttribute("opacity", (PT[b.ph - 1] || 0) <= t ? 1 : .4); });
    let h = "", pts = 0;
    // 점령 표시(손 동그라미)와 계획 점수
    Object.keys(hold).forEach(id => {
      const b = B.find(x => x.id === id), iv = hold[id].slice().sort((x, y) => x[0] - y[0]), first = iv[0][0];
      if (t >= first) { pts += b.f; const now = iv.find(([a0, e0]) => a0 <= t && t < e0); h += '<g opacity="' + (now ? 1 : .3) + '">' + roughRing(b, (now || iv[0])[2], smooth((t - first) / .7)) + '</g>'; }
      let end = -1; iv.forEach(([a, e]) => { const s0 = Math.max(a, end); if (e > s0) pts += b.m * Math.max(0, Math.min(t, e) - s0); end = Math.max(end, e); });
    });
    // 앞으로 갈 길(옅은 선 · 화살표)
    G.forEach(g => g.seg.forEach(sg => { if (t >= sg.t1) return; h += '<path d="M' + sg.a[0] + ' ' + sg.a[1] + ' Q ' + sg.c[0].toFixed(1) + ' ' + sg.c[1].toFixed(1) + ' ' + sg.b[0] + ' ' + sg.b[1] + '" fill="none" stroke="' + g.c + '" stroke-width="2.5" opacity="' + (mine && mine !== g ? .15 : .35) + '" marker-end="url(#lga)"/>'; }));
    // 지나온 길(점선)과 부대 말
    G.forEach(g => {
      g.seg.forEach(sg => {
        if (t < sg.t0) return;
        const u = t >= sg.t1 ? 1 : ease((t - sg.t0) / (sg.t1 - sg.t0)), c2 = [sg.a[0] + (sg.c[0] - sg.a[0]) * u, sg.a[1] + (sg.c[1] - sg.a[1]) * u], e2 = qpt(sg.a, sg.c, sg.b, u);
        h += '<path d="M' + sg.a[0] + ' ' + sg.a[1] + ' Q ' + c2[0].toFixed(1) + ' ' + c2[1].toFixed(1) + ' ' + e2[0].toFixed(1) + ' ' + e2[1].toFixed(1) + '" fill="none" stroke="' + g.c + '" stroke-width="3" stroke-dasharray="3 7" stroke-linecap="round" opacity="' + (mine && mine !== g ? .35 : .8) + '"/>';
      });
    });
    G.forEach((g, i) => {
      const {p, moving} = posAt(g, t), dim = mine && mine !== g, off = (G.filter((x, j) => j < i && Math.hypot(posAt(x, t).p[0] - p[0], posAt(x, t).p[1] - p[1]) < 8).length) * 26;
      const x = p[0] + off, y = p[1] - (moving ? 0 : 30);
      h += '<g opacity="' + (dim ? .55 : 1) + '"><circle cx="' + x + '" cy="' + y + '" r="' + (mine === g ? 19 : 15) + '" fill="' + g.c + '" stroke="#1b1208" stroke-width="3"/><text x="' + x + '" y="' + (y + 6.5) + '" text-anchor="middle" font-size="' + (String(g.n).length > 1 ? 12 : 18) + '" font-weight="900" fill="#1b1208">' + g.n + '</text>' + (typeof g.n === "number" && mine !== g ? nameTag(L, g.k, x, y, g.c) : "") + '</g>';
      if (mine === g) h += '<g><path d="M' + x + ' ' + (y - 22) + ' l-9 -12 h18 z" fill="#fff"/><rect x="' + (x - 44) + '" y="' + (y - 62) + '" width="88" height="28" rx="14" fill="#fff"/><text x="' + x + '" y="' + (y - 42) + '" text-anchor="middle" font-size="16" font-weight="900" fill="#1b1208">' + st("me") + '</text></g>';
    });
    const CP = ((LSG() || {}).captions || []).find(c => c.a <= t && t < c.b);
    if (CP) {
      const al = Math.max(0, Math.min(1, (t - CP.a) / .6, (CP.b - t) / .6)), tx = CP.t.replace(/\{(\d)\}/g, (m, n) => { const l = L.ld[n - 1]; return l ? who(l.k).n : ""; }), w = Math.min(860, 60 + tx.length * 15.5);
      h += '<g opacity="' + al.toFixed(3) + '" transform="translate(0 ' + ((1 - al) * 10).toFixed(1) + ')"><rect x="' + (450 - w / 2) + '" y="16" width="' + w + '" height="40" rx="20" fill="#f8f1dc" stroke="#1b1208" stroke-width="3"/><text x="450" y="43" text-anchor="middle" font-size="19" font-weight="900" fill="#2a1a08">' + esc(tx) + '</text></g>';
    }
    ov.innerHTML = h;
    // 전투 시계(분:초 오도미터) · 계획 점수 · 단계 말풍선
    const sec = t * 60, m = Math.floor(sec / 60), cs = smooth(sec % 10 - 9), cm = smooth(sec % 60 - 59), D = "01234567890";
    odo($("lgClk"), [{v: Math.floor(m / 10) % 6 + (m % 10 === 9 ? cm : 0), strip: "0123456"}, {v: m % 10 + cm, strip: D}, ":", {v: Math.floor(sec / 10) % 6 + cs, strip: "0123450"}, {v: sec % 10, strip: D}]);
    $("lgPts").textContent = st("pts") + " " + fmt(Math.round(pts));
    const call = $("lgCall");
    if (pi !== PLAY.pi) {
      PLAY.pi = pi; const memo = (PH(L)[pi] || {}).memo || (((LSG() || {}).phases || [])[pi] || {}).b || st("phd")[pi] || "";
      call.classList.remove("on"); call.classList.add("out");
      setTimeout(() => { call.innerHTML = '<b>' + esc(st("ph")[pi] + " · " + PT[pi] + "′") + '</b>' + esc(memo); call.classList.remove("out"); call.classList.add("on"); }, 160);
    }
    const r = $("lgT"); if (r && document.activeElement !== r) r.value = t.toFixed(1);
    V.querySelectorAll("[data-pt]").forEach(b => b.classList.toggle("on", +b.dataset.pt === PT[pi]));
  }
  function playLoop(now) {
    if (!PLAY.run) return;
    const dt = PLAY.last ? (now - PLAY.last) / 1000 : 0; PLAY.last = now;
    PLAY.t = Math.min(TMAX, PLAY.t + dt * PLAY.spd);   // 60분을 60초에(×1)
    playFrame();
    if (PLAY.t >= TMAX) { PLAY.run = false; const b = $("lgPlay"); if (b) b.textContent = "▶ " + st("play"); return; }
    requestAnimationFrame(playLoop);
  }
  function playStart() { PLAY.run = true; PLAY.last = 0; if (PLAY.t >= TMAX) PLAY.t = 0; requestAnimationFrame(playLoop); }
  function render() {
    const V = $("vLeague");
    if (!V) return;
    ensureCss();
    if (!SA || ALLIES.indexOf(SA) < 0) SA = Object.keys(window.LEAGUE_ROSTER || {}).find(x => ALLIES.indexOf(x) >= 0) || ALLIES.find(x => DATA.some(p => p.ally === x)) || ALLIES[0];
    const P = plan(SA), L = P.L[SL], O = P.L[1 - SL], E = editable(), ppl = people(SA), A = assign(L), sv = saved(SA);
    const inO = new Set(O.m.concat(O.s));
    let h = '<div class="lg"><h2>' + st("h") + '</h2><div class="d">' + esc(st("sub")) + '</div><div class="lgtop"><select id="lgAlly">' + ALLIES.map(a => '<option' + (a === SA ? ' selected' : '') + '>' + esc(a) + '</option>').join("") + '</select><div class="tabs" id="lgLeg">' + [0, 1].map(i => '<button data-leg="' + i + '"' + (i === SL ? ' class="on"' : '') + '>' + st("leg", i + 1) + '</button>').join("") + '</div></div>' +
      '<div class="d" style="margin:8px 0 0">' + (sv ? esc(st("at", sv.at, sv.by || "")) : st("noSave")) + (SDIRTY[SA] ? ' · <span class="warn">' + st("dirty") + '</span>' : '') + (E ? '' : '<br>' + st("view")) + '</div>' + rulesHtml() + '</div>';
    // 작전 설명 · 역할 배정(참전자를 시련 점수 순으로 위에서부터)
    const SG = LSG();
    if (SG) {
      const tri = triK, KS0 = roleKs(L); setTimeout(recStart, 0);
      // 🎯 내 임무(집결장은 전체 동선 줄 빼고 자기 목표만 — 헷갈리지 않게): 내 게임 ID(또는 이름 고르기)로 — 역할 · 번호 · 팀 · 파트너 · 목표 · 회수 몇 조 · 동서남북 · 들어갈 집결(이박사님 11-08)
      {
        const LX = LANG === "zh" ? "zh" : LANG === "ko" ? "ko" : "en", W = {
          ko: {h: "🎯 내 임무", pick: "이름 고르기", none: "명단에서 이름을 고르세요(내 게임 ID 를 넣으면 저절로 나옵니다).", sub: "대체 인원 — 회수조가 18만이 넘었거나 병사가 다 죽어 전투에 못 나가면 교체합니다. 들어갈 때 나가는 사람에게 역할(메인 집결 · 회수 몇 조 · 방향)을 물어보고 그대로 이어받습니다.", lead: "집결장 {0}번", subL: "서브 집결장 {0}번", part: "파트너", r1: "1단계 목표", r2: "15분", side: "(오른쪽 진입: {0})", sl: "◀ 왼쪽 시작 시", sr: "오른쪽 시작 시 ▶", gat: "채집조 채{0} — 30분 땅굴", rec: "회수 {0}조 — {1}", join: "집결원으로 들어갈 집결", noJ: "없음", j1: "1순위 집결(본인이 맡은 집결장의 집결)", jr: "나머지 행군은 다른 집결 또는 수비에 집중하세요.", mr: "권장 행군", gl: "맡은 집결장", ho: "교체로 나갈 때 대체 인원에게 알려 줄 것: 메인 집결 {0} · 회수 {1}조 · {2}"},
          zh: {h: "🎯 我的任務", pick: "選擇名字", none: "請從名單選擇名字（輸入遊戲 ID 會自動顯示）。", sub: "替補人員 — 回收組超過 18 萬或士兵全部陣亡無法參戰時，與其交換。進場時詢問離場的人他的角色（主集結 · 回收幾組 · 方向），並照樣接手。", lead: "集結隊長 {0} 號", subL: "副集結隊長 {0} 號", part: "搭檔", r1: "第 1 階段目標", r2: "15 分", side: "（右側進場：{0}）", sl: "◀ 左側開始時", sr: "右側開始時 ▶", gat: "採集組 採{0} — 30 分地道", rec: "回收 {0} 組 — {1}", join: "要加入的集結", noJ: "無", j1: "第 1 優先集結（自己負責的集結隊長的集結）", jr: "其餘行軍專心加入其他集結或防守。", mr: "建議行軍", gl: "負責的集結隊長", ho: "交換離場時告訴替補：主集結 {0} · 回收 {1} 組 · {2}"},
          en: {h: "🎯 My mission", pick: "Pick your name", none: "Pick your name from the list (it appears by itself once you enter your game ID).", sub: "Substitute — swap in when a recovery player is over 180,000 or has lost all troops. When you come in, ask the player leaving for their role (main rally · recovery squad · direction) and take it over as is.", lead: "Rally leader #{0}", subL: "Sub-leader #{0}", part: "Partner", r1: "Phase 1 target", r2: "15 min", side: "(right-side entry: {0})", sl: "◀ Left-side start", sr: "Right-side start ▶", gat: "Gatherer G{0} — tunnel at 30 min", rec: "Recovery {0} — {1}", join: "Rallies to join", noJ: "none", j1: "1st-priority rally (your own rally leader's rally)", jr: "Put your other marches into other rallies or defense.", mr: "Recommended marches", gl: "Your rally leader", ho: "When you swap out, tell the substitute: main rally {0} · Recovery {1} · {2}"}
        }[LX], fm = (s, ...a) => a.reduce((x, v, i) => x.replace("{" + i + "}", v), s);
        const all = L.m.concat(L.s), mid = typeof myId === "function" ? myId() : "", auto = all.find(k => mid && (k === mid || who(k).id === mid));
        const mk = MYPICK && all.includes(MYPICK) ? MYPICK : auto || "";
        let mh = '<select onchange="window.lgPickMe(this.value)" style="min-height:36px;background:#16241a;color:#e9f2e4;border:1px solid #3a5641;border-radius:8px;padding:0 8px;margin-bottom:8px"><option value="">' + esc(W.pick) + '</option>' + all.map(k => '<option value="' + esc(k) + '"' + (k === mk ? ' selected' : '') + '>' + esc(who(k).n) + '</option>').join("") + '</select>';
        if (!mk) mh += '<div class="d" style="margin:0">' + esc(W.none) + '</div>';
        else if (L.s.includes(mk)) mh += '<div class="post"><b>' + esc(who(mk).n) + '</b><p>' + esc(W.sub) + '</p></div>';
        else {
          const ri = SG.roles.findIndex((r, i) => (KS0[i] || []).includes(mk)), r = SG.roles[ri] || {}, ix = ri >= 0 ? KS0[ri].indexOf(mk) : -1, lines = [];
          const TM = SG.teams || [], tm = k => { const j = TM.findIndex(x => x.ld.indexOf(who(k).n) >= 0); return j < 0 ? "" : " · " + TM[j].t; };
          const bName = id => { const b = B.find(x => x.id === id); return b ? (LX === "ko" ? b.ko : b.en) : id; }, RT = SG.route || {};
          if (r.k === "lead") {
            lines.push(fm(W.lead, ix + 1) + tm(mk));
            const LR2 = (lab, id) => { if ((MIR[id] || id) === id) { lines.push(lab + ": " + bName(id)); return; } lines.push(lab + " — " + W.sl + ": " + bName(id)); lines.push(lab + " — " + W.sr + ": " + bName(MIR[id] || id)); };
            if (RT.left && RT.left[ix]) LR2(W.r1 + (LX === "ko" && RT.names && RT.names[ix] ? " · " + RT.names[ix] : ""), RT.left[ix]);
            // 15분 목표는 진입 방향과 상관없이 같은 건물(이박사님 11-13: 1번 성검 제단 · 2번 교화의 홀)
            if (RT.p2 && RT.p2[ix]) lines.push(W.r2 + ": " + bName(RT.p2[ix]));
            const pk = (KS0[SG.roles.findIndex(x => x.pair === "lead")] || [])[ix]; if (pk) lines.push(W.part + ": " + who(pk).n);
          } else if (r.pair) {
            const pk = (KS0[SG.roles.findIndex(x => x.k === r.pair)] || [])[ix];
            lines.push(fm(W.subL, ix + 1 + (KS0[0] || []).length) + (pk ? tm(pk) : ""));
            if (pk) lines.push(W.part + ": " + who(pk).n);
          } else if (r.k === "gather") { const id = (RT.gather || [])[ix]; lines.push(fm(W.gat, ix + 1)); if (id) { lines.push(W.sl + ": " + bName(id)); lines.push(W.sr + ": " + bName(MIR[id] || id)); } }
          const A = assign(L), J = A.R.filter(x => x.mem.some(m => m.k === mk)).map(x => (A.R.indexOf(x) + 1) + " " + who(x.l.k).n);
          // 채집조는 맡은 집결장을 수비(집결 아님) — 1순위 집결 대신 맡은 집결장만
          if (r.k === "gather") { if (J.length) lines.push(W.gl + ": " + J[0]); }
          else if (r.k === "recover") { lines.push(J.length ? W.j1 + ": " + J[0] + " — " + W.jr : W.join + ": " + W.noJ); lines.push("★ " + fm(W.ho, J.length ? J[0] : W.noJ, Math.floor(ix / 4) + 1, DIR(ix % 4))); }
          else if (r.k !== "lead") lines.push(J.length ? W.j1 + ": " + J[0] + " — " + W.jr : W.join + ": " + W.noJ);
          const col = r.k === "recover" ? DCOL[ix % 4] : r.c || "#e9d48a";
          mh += '<div class="post" style="border-color:' + col + '"><b style="color:' + col + '">' + esc(who(mk).n) + ' — ' + esc(r.t || "") + '</b>' + (r.k === "recover" ? '<div style="margin:8px 0;padding:8px 12px;border-radius:10px;background:' + col + ';color:#1b1208;font-size:20px;font-weight:900;text-align:center">' + esc(fm(W.rec, Math.floor(ix / 4) + 1, DIR(ix % 4))) + '</div>' : '') + '<p style="line-height:1.8">' + lines.map(esc).join("<br>") + '</p>' + (r.m ? '<div style="margin:6px 0;padding:6px 10px;border-left:4px solid ' + col + ';background:rgba(255,255,255,.05)"><b>' + esc(W.mr) + '</b>: ' + esc(r.m) + '</div>' : '') + (r.d ? '<ol class="d" style="margin:8px 0 0;padding-left:22px;line-height:1.7">' + r.d.filter(x => (r.k !== "lead" || x.indexOf("→") < 0) && (!r.pair || x.indexOf("↔") < 0)).map(x => '<li>' + esc(x) + '</li>').join("") + '</ol>' : '') + '</div>';
        }
        h += '<div class="lg"><h2>' + esc(W.h) + '</h2>' + mh + '</div>';
      }
      h += '<div class="lg"><h2>📜 ' + esc(LANG === "zh" ? "作戰說明" : LANG === "ko" ? "작전 설명" : "Battle plan") + '</h2><div class="d" style="white-space:pre-wrap;color:#e9f2e4">' + esc(SG.intro) + '</div>' +
        SG.phases.map((x, i) => '<div class="post"><b>' + esc(x.t) + '</b><p>' + esc(x.b) + '</p></div>').join("") + (SG.recover ? '<div class="post" style="border-color:#b197fc"><b style="color:#d0bfff">🟣 ' + esc(SG.recover.title) + '</b><p>' + esc(SG.recover.text) + '</p>' + (SG.recover.teams || []).map((T, ti) => { const RK = KS0[SG.roles.findIndex(r => r.k === "recover")] || []; return '<div class="ml" style="margin:4px 0"><b style="color:#d0bfff;margin-right:6px">' + esc(T.t) + '</b>' + REC_OFF.map((o, i) => RK[ti * 4 + i] ? '<span><b style="color:' + DCOL[i] + '">' + DIR(i) + '</b> · ' + esc(who(RK[ti * 4 + i]).n) + '</span>' : '').join("") + '</div>'; }).join("") + '<svg id="lgRec" viewBox="0 0 600 380" style="width:100%;max-width:600px;display:block;margin:10px auto 0;border-radius:10px;background:#6b4626"></svg></div>' : '') + '<div class="d">' + esc(SG.note) + '</div>' +
        '<h2 style="margin-top:12px">🎖 ' + esc(LANG === "zh" ? "角色分配（依參戰者神秘試煉排序）" : LANG === "ko" ? "역할 배정 (참전자 시련 순)" : "Roles (combatants by Mystic Trial)") + '</h2>' +
        KS0.map((ks, ri, KS) => { const r = SG.roles[ri], pk = r.pair ? KS[SG.roles.findIndex(x => x.k === r.pair)] || [] : null, num = r.k === "lead" || r.pair, TM = SG.teams || [], tmOf = k => TM.findIndex(x => x.ld.indexOf(who(k).n) >= 0), tmTag = k => { const j = tmOf(k); return j < 0 ? '' : ' <small style="color:' + TM[j].c + ';font-weight:800">' + esc(TM[j].t) + '</small>'; }; return '<div class="rc"><div class="hd"><span class="chip" style="min-height:26px"><i style="background:' + r.c + '">' + r.n + '</i>' + esc(r.t) + '</span></div><div class="ml" style="margin:6px 0">' + (r.k === "recover" && SG.recover && SG.recover.teams ? SG.recover.teams.map((T, ti) => '<div style="width:100%;margin:2px 0"><b style="color:#d0bfff;margin-right:8px">' + esc(T.t) + '</b>' + ks.slice(ti * 4, ti * 4 + 4).map((k, i) => '<span>' + esc(who(k).n) + ' <small style="color:' + DCOL[i] + ';font-weight:900">(' + DIR(i) + ')</small></span>').join(" ") + '</div>').join("") : ks.map((k, i) => '<span>' + (num ? '<b style="color:' + r.c + '">' + (i + 1 + (pk ? pk.length : 0)) + '</b> ' : '') + esc(who(k).n) + ' <small style="color:#8fa98a">' + (tri(k) ? fmt(tri(k)) : '·') + '</small>' + (pk && pk[i] ? ' <small style="color:#ffd43b">↔ ' + esc(who(pk[i]).n) + '</small>' : '') + (r.k === "gather" ? ' <small style="color:#63e6be;font-weight:800">' + st("gl") + (i + 1) + '</small>' : '') + (r.k === "lead" ? tmTag(k) : pk && pk[i] ? tmTag(pk[i]) : '') + '</span>').join("") || st("none")) + '</div><div class="d" style="margin:0">' + r.d.map(esc).join(" · ") + '</div></div>' + (r.pair && TM.length ? TM.map(x => '<div class="rc" style="border-color:' + x.c + '"><div class="hd"><b style="color:' + x.c + '">' + esc(x.t) + '</b></div><div class="ml" style="margin:6px 0">' + KS[0].map((k, i) => x.ld.indexOf(who(k).n) < 0 ? '' : '<span>' + esc(who(k).n) + (pk === KS[0] && ks[i] ? ' <small style="color:#ffd43b">↔ ' + esc(who(ks[i]).n) + '</small>' : '') + '</span>').join("") + '</div></div>').join("") : ''); }).join("") + '</div>';
    }
    // ① 명단
    h += '<div class="lg"><h2>' + st("s1") + ' <span class="tag">' + st("cnt", L.m.length, L.s.length) + '</span></h2><div class="d">' + esc(st("s1d")) + '</div>' +
      (E ? '<div class="sv" style="margin-bottom:8px"><button class="primary" id="lgAuto">' + st("auto") + '</button><button id="lgClr">' + st("clr") + '</button></div>' : '') + '<div class="ros">';
    const rowOf = q => {
      const isP = L.m.includes(q.k), isS = L.s.includes(q.k), oth = inO.has(q.k);
      if (oth || (!E && !isP && !isS)) return '';   // 다른 군단에 들어간 사람은 이 군단 명단에 안 보인다
      return '<div class="rr' + (isP ? ' p' : isS ? ' s' : '') + '"><span class="nm">' + esc(q.n) + (q.d && q.d.absent ? ' <span class="tag">' + st("absent") + '</span>' : '') + '</span><span class="pw">' + (q.r ? '<span class="tag">R' + q.r + '</span> ' : '') + (q.gs ? '<span class="tag">' + st(q.gs === "p" ? "gameP" : q.gs === "s" ? "gameS" : "gameN") + '</span> ' : '') + (q.id ? '' : '<span class="tag" style="background:#5c2b2b">' + st("noId") + '</span> ') + (q.sp ? st("sq") + ' ' + fmt(q.sp) : (q.tg ? 'TG' + q.tg + ' · ' : '') + pw(q.p)) + '</span>' +
        (oth ? '<span class="tag">' + st("other", 2 - SL) + '</span>' : E ? '<span class="seg" data-k="' + esc(q.k) + '"><button class="p' + (isP ? ' on' : '') + '" data-st="p">' + st("inP") + '</button><button class="s' + (isS ? ' on' : '') + '" data-st="s">' + st("inS") + '</button><button class="n' + (!isP && !isS ? ' on' : '') + '" data-st="n">' + st("inN") + '</button></span>' : '<span class="tag">' + (isP ? st("inP") : st("inS")) + '</span>') + '</div>';
    };
    h += ppl.map(rowOf).join("") + '</div></div>';
    // ② 집결장 · 배치
    h += '<div class="lg"><h2>' + st("s2") + '</h2><div class="d">' + esc(st("s2d")) + '</div>';
    if (E) h += '<div class="d" style="margin:0">' + st("pickL") + '</div><div class="chips">' + L.m.map(k => { const i = L.ld.findIndex(l => l.k === k); return '<button class="chip' + (i >= 0 ? ' on' : '') + '" data-ld="' + esc(k) + '">' + (i >= 0 ? '<i style="background:' + LC[i % LC.length] + '">' + (i + 1) + '</i>' : '') + esc(who(k).n) + '</button>'; }).join("") + '</div>';
    A.R.forEach((r, i) => {
      h += '<div class="rc"><div class="hd"><span class="chip" style="min-height:26px"><i style="background:' + LC[i % LC.length] + '">' + (i + 1) + '</i>★ ' + esc(who(r.l.k).n) + '</span><span class="sp"></span><small>' + st("cap") + '</small>' + (E ? '<input data-cap="' + esc(r.l.k) + '" inputmode="numeric" value="' + r.cap + '">' : '<b>' + fmt(r.cap) + '</b>') + '</div>' +
        '<div class="bar"><b style="width:' + Math.min(100, Math.round(r.sum / r.cap * 100)) + '%"></b></div><div class="d" style="margin:0 0 4px">' + st("sum", fmt(r.sum), fmt(r.cap)) + ' · ' + st("own") + ' ' + fmt(r.own) + '</div>' +
        '<div class="ml">' + (r.mem.map(m => '<span>' + esc(who(m.k).n) + ' <small style="color:#8fa98a">' + fmt(m.v) + '</small></span>').join("") || st("none")) + '</div></div>';
    });
    h += '<div class="rc"><div class="hd"><span class="chip" style="min-height:26px"><i style="background:#adb5bd">S</i>' + st("solo") + '</span></div><div class="ml" style="margin-top:6px">' + (A.solo.map(k => '<span>' + esc(who(k).n) + '</span>').join("") || st("none")) + '</div></div></div>';
    // ③ 작전 지도
    const ph = PH(L)[SP], tg = new Set(Object.values(ph.t).map(t => t && t.b).filter(Boolean)), tb = B.filter(b => tg.has(b.id) && b.ph <= SP + 1);
    h += '<div class="lg"><h2>' + st("s3") + '</h2><div class="d">' + esc(st("s3d")) + '</div><div class="tabs" id="lgSide" style="margin-bottom:8px">' + [0, 1].map(d => '<button data-side="' + d + '"' + (d === SD ? ' class="on"' : '') + '>' + st(d ? "sideR" : "sideL") + '</button>').join("") + (E ? '<button id="lgMir">' + st(SD ? "mirL" : "mirR") + '</button>' : '') + '</div><div class="tabs ph" id="lgPh">' + [0, 1, 2].map(i => '<button data-ph="' + i + '"' + (i === SP ? ' class="on"' : '') + '>' + st("ph")[i] + '</button>').join("") + '</div><div class="phd">' + st("phd")[SP] + '</div>';
    if (E) h += '<div class="chips">' + A.R.map((r, i) => '<button class="chip' + (SEL === r.l.k ? ' on' : '') + '" data-sel="' + esc(r.l.k) + '"><i style="background:' + LC[i % LC.length] + '">' + (i + 1) + '</i>' + esc(who(r.l.k).n) + (ph.t[r.l.k] ? ' → ' + esc(tName(ph.t[r.l.k])) : '') + '</button>').join("") +
      '<button class="chip' + (SEL === "solo" ? ' on' : '') + '" data-sel="solo"><i style="background:#adb5bd">S</i>' + st("soloL") + (ph.t.solo ? ' → ' + esc(tName(ph.t.solo)) : '') + '</button>' +
      '<button class="chip" id="lgDel">' + st("del") + '</button></div>';
    h += '<div class="call" id="lgCall"></div>' + mapSvg(L, A) +
      '<div class="pl"><button class="primary" id="lgPlay">' + (PLAY.run ? "⏸ " : "▶ ") + st("play") + '</button><input type="range" id="lgT" min="0" max="60" step="0.1" value="' + PLAY.t.toFixed(1) + '"><span class="clk" id="lgClk"></span><span class="pts" id="lgPts"></span></div>' +
      '<div class="tabs pj">' + PT.map((m, i) => '<button data-pt="' + m + '">' + st("ph")[i] + ' ' + m + '′</button>').join("") + '<button id="lgSpd">×' + PLAY.spd + '</button>' + (PLAY.on ? '<button id="lgStop">' + st("stop") + '</button>' : '') + '</div>' +
      '<div class="d" style="margin:4px 0 0">' + esc(st("playD")) + '</div><div class="val">' + st("val", fmt(tb.reduce((t, b) => t + b.f, 0)), fmt(tb.reduce((t, b) => t + b.m, 0))) + '</div>' +
      (E ? '<textarea id="lgMemo" placeholder="' + esc(st("memo")) + '">' + esc(ph.memo || "") + '</textarea>' : (ph.memo ? '<pre>📝 ' + esc(ph.memo) + '</pre>' : '')) + '</div>';
    // ④ 브리핑
    h += '<div class="lg"><h2>' + st("s4") + '</h2><div class="tabs" id="lgBl">' + [["ko", "한국어"], ["zh", "中文"], ["en", "English"]].map(x => '<button data-bl="' + x[0] + '"' + ((BL || (LANG === "ko" || LANG === "zh" ? LANG : "en")) === x[0] ? ' class="on"' : '') + '>' + x[1] + '</button>').join("") + '</div><pre id="lgBrief">' + esc(briefText(L, A, BL || (LANG === "ko" || LANG === "zh" ? LANG : "en"))) + '</pre><button id="lgCopy">' + st("copy") + '</button></div>';
    h += '<div class="lg"><h2>' + st("bd") + '</h2><div class="d">' + esc(st("bdd")) + '</div>' +
      (E ? '<input class="lgt" id="lgPt" maxlength="80" placeholder="' + esc(st("bdT")) + '"><textarea id="lgPb" maxlength="2000" placeholder="' + esc(st("bdB")) + '"></textarea><div class="sv" style="margin:6px 0 10px"><button class="primary" id="lgPadd">' + st("bdAdd") + '</button></div>' : '') +
      (P.posts.length ? P.posts.slice().reverse().map((x, i) => '<div class="post"><b>' + esc(x.t || "") + '</b><div class="by">' + esc((x.by || "") + (x.at ? " · " + x.at : "")) + (E ? ' <button class="chip" style="min-height:24px;font-size:11px" data-pdel="' + (P.posts.length - 1 - i) + '">' + st("bdDel") + '</button>' : '') + '</div><p>' + esc(x.b || "") + '</p></div>').join("") : '<div class="d">' + st("bdNone") + '</div>') + '</div>';
    if (E) h += '<div class="lg"><div class="sv">' + passMe("lgPass") + '<button class="primary" id="lgSave">' + st("save") + '</button><span id="lgMsg" class="warn">' + esc(MSG) + '</span></div></div>';
    {
      const RK = roleOf(L, "recover"), RS = LSG() || {}, TT = ((RS.recover || {}).teams || []), A2 = assign(L), LX = LANG === "zh" ? "zh" : LANG === "ko" ? "ko" : "en";
      const WT = {ko: {h: "📢 회수조 공지", b: "📋 한 번에 복사", t: "📢 회수조 배치 — 성검 리그전", m: "메인 집결", n: "※ 18만이 넘었거나 병사가 다 죽으면 대체 인원과 교체 · 나갈 때 메인 집결 · 몇 조 · 방향을 알려 주세요.\n※ 집결장 · 정찰조가 알려 주는 「몇 분 뒤」에 맞춰 출발."},
        zh: {h: "📢 回收組公告", b: "📋 一鍵複製", t: "📢 回收組配置 — 聖劍聯賽", m: "主集結", n: "※ 超過 18 萬或士兵全部陣亡時與替補交換 · 離場時告知主集結 · 幾組 · 方向。\n※ 依集結隊長 · 偵察組告知的「幾分鐘後」出發。"},
        en: {h: "📢 Recovery notice", b: "📋 Copy all", t: "📢 Recovery squads — Swordland League", m: "main rally", n: "※ Over 180,000 or all troops dead: swap with a substitute · when leaving, tell them your main rally · squad · direction.\n※ Leave when the rally leader or scout says (\"in N minutes\")."}}[LX];
      const mainOf = k => { const r = A2.R.find(x => x.mem.some(m => m.k === k)); return r ? (A2.R.indexOf(r) + 1) + " " + who(r.l.k).n : "-"; };
      const txt = WT.t + "\n" + TT.map((T, ti) => "\n[" + T.t + "]\n" + RK.slice(ti * 4, ti * 4 + 4).map((k, i) => DIR(i) + " " + who(k).n + " — " + WT.m + " " + mainOf(k)).join("\n")).join("\n") + "\n\n" + WT.n;
      if (RK.length) h += '<div class="lg"><h2>' + esc(WT.h) + '</h2><div class="sv" style="margin-bottom:8px"><button class="primary" id="lgRcCopy" data-b="' + esc(WT.b) + '">' + esc(WT.b) + '</button></div><pre id="lgRcTxt" style="white-space:pre-wrap;background:#0b120d;border:1px solid #2c4232;border-radius:10px;padding:10px;color:#e9f2e4;font-size:13px;line-height:1.6">' + esc(txt) + '</pre></div>';
    }
    V.innerHTML = h;
    if (PLAY.on) { PLAY.pi = -1; playFrame(); }
  }

  const touch = () => { SDIRTY[SA] = true; MSG = ""; };
  function svgPt(e) {
    const svg = $("lgMap"), r = svg.getBoundingClientRect();
    return [(e.clientX - r.left) / r.width * MW, (e.clientY - r.top) / r.height * MH];
  }
  function onClick(e) {
    const V = $("vLeague"), el = e.target;
    const btn = el.closest("button");
    const P = plan(SA), L = P.L[SL];
    if (el.closest("#lgMap")) {
      if (PLAY.on || !editable() || !SEL) return;
      const [x, y] = svgPt(e), ph = PH(L)[SP], CL = CEL(L);
      if (SEL === "cel") {
        const i = CL.findIndex(c => Math.hypot(c[0] - x, c[1] - y) < 30);
        if (i >= 0) CL.splice(i, 1); else { if (CL.length >= 2) CL.shift(); CL.push([Math.round(x), Math.round(y)]); }
      } else {
        const near = B.filter(b => b.ph <= SP + 1).map(b => ({b, d: Math.hypot(b.x - x, b.y - y)})).sort((p, q) => p.d - q.d)[0];
        const cel = SP === 2 ? CL.find(c => Math.hypot(c[0] - x, c[1] - y) < 34) : null;
        ph.t[SEL] = near && near.d < 48 ? {b: near.b.id} : cel ? {x: cel[0], y: cel[1]} : {x: Math.round(x), y: Math.round(y)};
      }
      touch(); render(); return;
    }
    if (!btn) return;
    if (btn.dataset.leg != null) { SL = +btn.dataset.leg; SEL = null; render(); return; }
    if (btn.dataset.side != null) { SD = +btn.dataset.side; render(); return; }
    if (btn.id === "lgPlay") { if (!PLAY.on) { PLAY.on = true; render(); } if (PLAY.run) { PLAY.run = false; btn.textContent = "▶ " + st("play"); } else { btn.textContent = "⏸ " + st("play"); playStart(); } return; }
    if (btn.dataset.pt != null) { const was = PLAY.on; PLAY.on = true; PLAY.t = +btn.dataset.pt + .01; if (!was) render(); else playFrame(); return; }
    if (btn.id === "lgSpd") { PLAY.spd = PLAY.spd === 1 ? 2 : PLAY.spd === 2 ? .5 : 1; btn.textContent = "×" + PLAY.spd; return; }
    if (btn.id === "lgStop") { PLAY = {on: false, run: false, t: 0, spd: PLAY.spd, last: 0, pi: -1}; render(); return; }
    if (btn.dataset.ph != null) { SP = +btn.dataset.ph; if (SEL === "cel" && SP !== 2) SEL = null; render(); return; }
    if (btn.dataset.bl) { BL = btn.dataset.bl; render(); return; }
    if (btn.id === "lgRcCopy") { const t = $("lgRcTxt").textContent; (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => { btn.textContent = st("copied"); setTimeout(() => { btn.textContent = btn.dataset.b; }, 1500); }, () => {}); return; }
    if (btn.id === "lgCopy") { const t = $("lgBrief").textContent; (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => { btn.textContent = st("copied"); setTimeout(() => { btn.textContent = st("copy"); }, 1500); }, () => {}); return; }
    if (!editable()) return;
    const seg = btn.closest(".seg");
    if (seg) {
      const k = seg.dataset.k, s = btn.dataset.st;
      L.m = L.m.filter(x => x !== k); L.s = L.s.filter(x => x !== k);
      if (s === "p") { if (L.m.length >= 30) { MSG = st("cnt", 30, L.s.length); render(); return; } L.m.push(k); }
      if (s === "s") { if (L.s.length >= 20) { MSG = st("cnt", L.m.length, 20); render(); return; } L.s.push(k); }
      if (s !== "p") { L.ld = L.ld.filter(l => l.k !== k); both(L, p => { delete p.t[k]; }); }
      touch(); render(); return;
    }
    if (btn.id === "lgAuto" || btn.id === "lgClr") {
      const O = P.L[1 - SL], used = new Set(O.m.concat(O.s));
      L.m = []; L.s = []; L.ld = []; both(L, p => { p.t = {}; });
      if (btn.id === "lgAuto") {
        const free = people(SA).filter(q => !used.has(q.k) && !(q.d && q.d.absent));
        L.m = free.filter(q => q.gs ? q.gs === "p" : true).slice(0, 30).map(q => q.k); L.s = free.filter(q => q.gs === "s").slice(0, 20).map(q => q.k);
      }
      touch(); render(); return;
    }
    if (btn.dataset.ld) {
      const k = btn.dataset.ld, i = L.ld.findIndex(l => l.k === k);
      if (i >= 0) { L.ld.splice(i, 1); both(L, p => { delete p.t[k]; }); } else if (L.ld.length < 8) L.ld.push({k, cap: 0});
      touch(); render(); return;
    }
    if (btn.dataset.sel) { SEL = SEL === btn.dataset.sel ? null : btn.dataset.sel; render(); return; }
    if (btn.id === "lgDel") { if (SEL && SEL !== "cel") { delete PH(L)[SP].t[SEL]; touch(); } render(); return; }
    if (btn.id === "lgMir") {
      // 지금 보는 쪽 작전을 반대쪽에 점대칭으로 옮겨 적는다(반대쪽 내용은 덮어씀)
      if (!confirm(st("mirAsk"))) return;
      const src = PH(L), dst = PH(L, 1 - SD);
      src.forEach((p, i) => { const t = {}; Object.keys(p.t).forEach(k => { t[k] = mirT(p.t[k]); }); dst[i].t = t; dst[i].memo = p.memo; });
      SD = 1 - SD; touch(); render(); return;
    }
    if (btn.id === "lgSave") { save(); return; }
    if (btn.id === "lgPadd") {
      const t = ($("lgPt").value || "").trim(), b = ($("lgPb").value || "").trim();
      if (!t && !b) return;
      P.posts.push({t, b, by: savedBy() || "", at: new Date().toLocaleString("sv-SE").slice(0, 16)}); touch(); render(); return;
    }
    if (btn.dataset.pdel != null) { P.posts.splice(+btn.dataset.pdel, 1); touch(); render(); return; }
  }
  function onChange(e) {
    const el = e.target, P = plan(SA), L = P.L[SL];
    if (el.id === "lgAlly") { SA = el.value; SEL = null; MSG = ""; render(); return; }
    if (!editable()) return;
    if (el.dataset.cap) { const l = L.ld.find(x => x.k === el.dataset.cap); if (l) { l.cap = +String(el.value).replace(/[^0-9]/g, "") || 0; touch(); render(); } return; }
    if (el.id === "lgMemo") { PH(L)[SP].memo = el.value.slice(0, 1500); touch(); const b = $("lgBrief"); if (b) b.textContent = briefText(L, assign(L), BL || (LANG === "ko" || LANG === "zh" ? LANG : "en")); }
  }

  async function save() {
    if (SAVING) return;
    const a = SA, msg = () => $("lgMsg");
    const ok = await checkPass("lgPass", a);
    if (ok.err) { MSG = tx(ok.err); render(); return; }
    SAVING = true; savBusy(true, LANG);
    try {
      const P = plan(a), stamp = Date.now(), at = new Date().toLocaleString("sv-SE").slice(0, 16);
      P.a = a;
      const body = new URLSearchParams();
      body.append(CF.batch, String(stamp)); body.append(CF.at, at); body.append(CF.by, ok.who.n || savedBy()); body.append(CF.ally, "LEAGUE");
      body.append(CF.lname, JSON.stringify(P)); body.append(CF.admin, ok.who.h);
      if (msg()) msg().textContent = st("saving");
      try { await fetch(CFG_POST, {method: "POST", mode: "no-cors", body}); } catch (e) {}
      for (let n = 0; n < 8; n++) {
        await new Promise(r => setTimeout(r, 2500));
        try {
          const c = await loadConfig();
          if (c.league && c.league[a] && c.league[a].batch === stamp) {
            CFG.league = c.league; SDIRTY[a] = false; delete SWD[a]; MSG = st("saved"); render(); return;
          }
        } catch (e) {}
      }
      MSG = st("fail"); render();
    } finally { savBusy(false); SAVING = false; }
  }

  // 헤더 「🗡 성검 임무」: 저장된 작전에서 이 사람의 군단 · 역할 · 단계별 목표(아군 진입 왼쪽 / 오른쪽)
  window.leagueRoleHtml = id => {
    const keep = SA, nmOf = (LOOKUP[id] || {}).n || ((DATA.find(x => x.id === id) || {}).gname || (DATA.find(x => x.id === id) || {}).name || "");
    try {
      for (const a of ALLIES) {
        const sv = saved(a);
        if (!sv) continue;
        SA = a;
        const ks = people(a).filter(q => q.id === id || (nmOf && norm(q.n) === norm(nmOf))).map(q => q.k).concat([id]);
        for (let li = 0; li < 2; li++) {
          const L = JSON.parse(JSON.stringify(sv.P.L[li] || blankLeg()));
          ["ph", "phR"].forEach(k => { if (!Array.isArray(L[k])) L[k] = blankPh(); });
          const k = ks.find(x => (L.m || []).includes(x) || (L.s || []).includes(x));
          if (!k) continue;
          let h = '<div class="msg" style="font-weight:800">' + esc(a) + ' · ' + st("leg", li + 1) + ' · ' + ((L.s || []).includes(k) ? st("inS") : st("inP")) + '</div>';
          if ((L.s || []).includes(k)) return h + '<div class="msg">' + st("roleSub") + '</div>';
          const A = assign(L), ri = A.R.findIndex(r => r.l.k === k), rj = A.R.findIndex(r => r.mem.some(m => m.k === k));
          const grp = ri >= 0 ? ri : rj, gk = grp >= 0 ? A.R[grp].l.k : "solo";
          h += '<div class="msg">' + (ri >= 0 ? '★ ' + st("roleLead", ri + 1) + '<br><small>' + st("bMem", A.R[ri].mem.length) + ': ' + esc(A.R[ri].mem.map(m => who(m.k).n).join(", ")) + '</small>' : rj >= 0 ? st("roleJoin", rj + 1, esc(who(A.R[rj].l.k).n)) : st("roleSolo")) + '</div>';
          [0, 1].forEach(d => {
            h += '<div style="margin-top:8px;font-weight:800">' + st(d ? "sideR" : "sideL") + '</div>';
            let last = null;
            [0, 1, 2].forEach(p => { const ph = PH(L, d)[p], t = ph.t[gk] || last; last = t; h += '<div class="sub" style="margin:2px 0">' + st("ph")[p] + ': <b>' + (t ? esc(tName(t)) : '·') + '</b>' + (ph.memo ? '<br>📝 ' + esc(ph.memo) : '') + '</div>'; });
          });
          return h;
        }
      }
      return '<div class="msg">' + st("roleNone") + '</div>';
    } finally { SA = keep; }
  };

  let bound = false;
  window.renderLeague = () => {
    const V = $("vLeague");
    if (!V) return;
    if (!bound) {
      bound = true; V.addEventListener("click", onClick); V.addEventListener("change", onChange);
      V.addEventListener("input", e => { if (e.target.id !== "lgT") return; const was = PLAY.on; PLAY.on = true; PLAY.run = false; PLAY.t = +e.target.value; if (!was) render(); else playFrame(); const b = $("lgPlay"); if (b) b.textContent = "▶ " + st("play"); });
    }
    // 고치는 중에는 새로 받은 설정으로 덮지 않는다
    Object.keys(SWD).forEach(a => { if (!SDIRTY[a]) delete SWD[a]; });
    if (V.contains(document.activeElement) && document.activeElement.tagName === "TEXTAREA") return;
    render();
  };
  // 주소(#sword)로 바로 열었을 때: 메뉴가 이 파일보다 먼저 정해지므로 여기서 한 번 그린다
  if (typeof VIEW !== "undefined" && VIEW === "league") window.renderLeague();
})();
