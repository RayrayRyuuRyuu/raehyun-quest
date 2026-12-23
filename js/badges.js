"use strict";
/* ═══════════════════════════════════════════════════════════════════
   🏅 래현 퀘스트 — js/badges.js (v3.6.50 · 2026-12-19 → v3.6.103)
   용사의 뱃지 110종 도감 + 🖨️ A4 용사의 상장
   · 110종 = 티어 뱃지 85 + 무기 20 (v3.6.103 창 20단계 · 🛡️ v3.6.107 11~20단계 방패 10종) + 1회성/히든 5 = 정확히 110종
   · 모든 뱃지는 실제 S(저장된 진도) · 누적 기록(포인트 내역·단어 진도·hp·새 한자)에서 자동 판정
     — 뱃지 전용 저장값 없음(새로 생긴 타자 누적 ts·tw·pf 는 S.typing 안에 쌓임)
   · 카테고리 6가지: word(📘 영어) · hanja(🀄 한자) · typing(⌨️ 타자) · quest(⚔️ 퀘스트) · life(🌿 생활) · legend(🏆 전설/히든)
   · 해금 = 컬러 발광 + `해금!`, 미해금 = 어두운 실루엣 + `🔒 조건`, 히든 미해금 = `🤫 비밀 조건`
   ═══════════════════════════════════════════════════════════════════ */

/* ── 등급(1~6) 팔레트 — 카테고리·등급마다 다른 테두리·발광·그라디언트 ── */
var BDG_GRADES = [
  null,
  {k:"bronze",   c1:"#e0a566", c2:"#7a4318", ring:"#ffd6a6", glow:"rgba(230,150,70,.5)",  label:"브론즈"},
  {k:"iron",     c1:"#aebdd6", c2:"#3f4c69", ring:"#dfe9ff", glow:"rgba(150,180,230,.5)", label:"아이언"},
  {k:"silver",   c1:"#f0f5ff", c2:"#7d8ba6", ring:"#ffffff", glow:"rgba(205,228,255,.6)", label:"실버"},
  {k:"gold",     c1:"#ffe58a", c2:"#b3720c", ring:"#fff6c9", glow:"rgba(255,205,70,.7)",  label:"골드"},
  {k:"platinum", c1:"#b8f4ff", c2:"#2c7bb6", ring:"#e6fbff", glow:"rgba(90,210,255,.7)",  label:"플래티넘"},
  {k:"mythic",   c1:"#ff8ae2", c2:"#6a3df5", ring:"#ffe58a", glow:"rgba(200,110,255,.8)", label:"신화"}
];
var BDG_CATS = [
  {k:"word",   t:"영어",      ic:"📘"},
  {k:"hanja",  t:"한자",      ic:"🀄"},
  {k:"typing", t:"타자",      ic:"⌨️"},
  {k:"quest",  t:"퀘스트",    ic:"⚔️"},
  {k:"life",   t:"생활",      ic:"🌿"},
  {k:"legend", t:"전설/히든", ic:"🏆"}
];
var BDG_CAT_LABEL = {word:"📘 영어", hanja:"🀄 한자", typing:"⌨️ 타자", quest:"⚔️ 퀘스트", life:"🌿 생활", legend:"🏆 전설/히든"};

/* ── 카테고리별 커스텀 SVG 엠블럼 프레임 모양 ── */
var BDG_PATHS = {
  word:   "M32 3 L57 11 V30 C57 45 46 55 32 61 C18 55 7 45 7 30 V11 Z",                 /* 방패 */
  hanja:  "M14 4 H50 Q60 4 60 14 V50 Q60 60 50 60 H14 Q4 60 4 50 V14 Q4 4 14 4 Z",       /* 낙관 도장 */
  typing: "M32 2 L58 17 V47 L32 62 L6 47 V17 Z",                                          /* 육각형 */
  quest:  "M32 2 L54 9 L58 32 C56 48 45 57 32 62 C19 57 8 48 6 32 L10 9 Z",               /* 크레스트 */
  life:   "M32 2 C48 2 62 15 62 32 C62 49 48 62 32 62 C16 62 2 49 2 32 C2 15 16 2 32 2 Z",/* 원 */
  legend: "M32 1 L41 12 L56 8 L54 24 L63 32 L54 40 L56 56 L41 52 L32 63 L23 52 L8 56 L10 40 L1 32 L10 24 L8 8 L23 12 Z" /* 8각 별 */
};

/* ── 티어 뱃지 85종 (시리즈 15개) ──
   names = 단계마다 서로 다른 RPG 칭호 · needs = 조건 숫자 · metric = bdgStats() 의 값 */
var BDG_SERIES = [
  /* 📘 영단어 — 8 + 6 + 4 + 4 = 22 */
  {id:"word-pass", cat:"word", metric:"wordPass", em:"🗡️",
   desc:function(n){ return "누적 통과 단어 " + n + "개"; },
   names:["루키 헌터","워드 스카우트","스톰 트래커","실버 슬레이어","골드 슬레이어","플래티넘 헌터","그랜드 워로드","신화의 레전드"],
   needs:[10,30,50,80,120,200,350,500]},
  {id:"rp-write", cat:"word", metric:"rpWrite", em:"✍️",
   desc:function(n){ return "Reading Planet 쓰기 " + n + "개"; },
   names:["잉크 견습생","룬 스크라이브","문장의 마법사","현자의 필경사","대현자의 서기","전설의 기록자"],
   needs:[10,25,50,100,150,250]},
  {id:"speak", cat:"word", metric:"speak", em:"🎤",
   desc:function(n){ return "영어 말하기 통과 " + n + "개"; },
   names:["첫 목소리","에코 토커","드래곤 브레스","천상의 목소리"],
   needs:[10,30,60,100]},
  {id:"path-set", cat:"word", metric:"pathSets", em:"🧭",
   desc:function(n){ return "Pathways 세트 완주 " + n + "번"; },
   names:["첫 완주자","길잡이 탐험가","세트 정복자","패스웨이 마스터"],
   needs:[1,3,5,10]},

  /* 🀄 한자 & 수정 — 8 + 4 + 5 = 17 */
  {id:"hanja-ok", cat:"hanja", metric:"hanjaOk", em:"🀄",
   desc:function(n){ return "한자 맞힘 누적 " + n + "회"; },
   names:["첫 획","글자 수련생","한자 헌터","문자의 수호자","동방의 학도","현자의 제자","문자의 대현자","천자문 마스터"],
   needs:[10,30,50,100,150,250,400,600]},
  {id:"hanja-wq", cat:"hanja", metric:"hanjaWQ", em:"🖌️",
   desc:function(n){ return "7급 한자 쓰기·퀴즈 " + n + "번"; },
   names:["붓 견습생","먹물 전사","필법 달인","서예 대장군"],
   needs:[10,30,60,100]},
  {id:"crystal", cat:"hanja", metric:"crystals", em:"💎",
   desc:function(n){ return "새 한자 수정 💎 " + n + "자 수집"; },
   names:["수정 수집가","사파이어 컬렉터","루비 컬렉터","골드 컬렉터","다이아몬드 마스터"],
   needs:[10,25,45,60,75]},

  /* ⌨️ 타자 — 7 + 6 + 4 = 17 */
  {id:"type-set", cat:"typing", metric:"typeSets", em:"⌨️",
   desc:function(n){ return "타자 10문제 세트 완주 " + n + "번"; },
   names:["첫 타건","타건 견습생","손가락 기사","키보드 레인저","타자의 달인","폭풍 타자","키보드 신화"],
   needs:[1,3,5,10,20,35,50]},
  {id:"type-word", cat:"typing", metric:"typeWords", em:"🔤",
   desc:function(n){ return "누적 타자 단어 " + n + "개"; },
   names:["타닥 타닥","자판 탐험가","속공 타자","백발백중 타자","타자 마스터","천공의 타자"],
   needs:[10,30,60,100,200,350]},
  {id:"type-perfect", cat:"typing", metric:"typePerfect", em:"🏆",
   desc:function(n){ return "노스킵 퍼펙트 " + n + "세트"; },
   names:["퍼펙트 스타터","무결점 기사","퍼펙트 헌터","완벽의 지배자"],
   needs:[1,3,5,10]},

  /* ⚔️ 퀘스트 & 전령함 — 8 + 5 + 4 = 17 */
  {id:"mission", cat:"quest", metric:"missionDone", em:"📋",
   desc:function(n){ return "미션 완료 누적 " + n + "번"; },
   names:["첫 임무","신입 용사","임무 해결사","퀘스트 헌터","퀘스트 마스터","전장의 지휘관","퀘스트 제왕","전설의 지휘관"],
   needs:[1,5,10,20,35,50,75,100]},
  {id:"allclear", cat:"quest", metric:"allClear", em:"👑",
   desc:function(n){ return "하루 올클리어 " + n + "번"; },
   names:["첫 올클리어","완벽한 하루","칠일의 용사","무결점 주간","한 달의 영웅"],
   needs:[1,3,7,15,30]},
  {id:"letter", cat:"quest", metric:"letters", em:"📜",
   desc:function(n){ return "전령함 서신·공적 " + n + "번"; },
   names:["첫 전령","전령대원","전령대장","전령함의 주인"],
   needs:[1,5,15,30]},

  /* 🌿 생활 루틴 — 7 + 3 + 2 = 12 */
  {id:"life-total", cat:"life", metric:"lifeTotal", em:"🌿",
   desc:function(n){ return "생활 루틴 누적 " + n + "회"; },
   names:["루틴 새싹","습관 견습생","루틴 탐험가","생활의 달인","습관 기사","루틴 수호자","생활의 현자"],
   needs:[5,15,30,60,100,150,250]},
  {id:"life10", cat:"life", metric:"life10", em:"🌟",
   desc:function(n){ return "생활 루틴 10칸 달성 " + n + "번"; },
   names:["10칸 첫 돌파","데일리 버프 마스터","완벽한 일주일"],
   needs:[1,3,7]},
  {id:"sleep", cat:"life", metric:"sleepEarly", em:"🌙",
   desc:function(n){ return n >= 3 ? "9시 칼취침 " + n + "번 (21시 전)" : "9시 칼취침 1번 (21시 전)"; },
   names:["9시 칼취침","칼취침 달인"],
   needs:[1,3]}
];

/* 🏆 무기 20단계 해금 뱃지 20종 (나무 막대 ~ ★ 초월의 방패 ★ · v3.6.103 10종 추가 · 🛡️ v3.6.107 11~20단계 방패 뱃지명) */
var BDG_WEAPON_NAMES = ["나무 막대 전사","돌창 수련생","철 장창 기사","할버드 대장","룬 창 마도사",
                        "화염의 창 용사","번개의 창 군주","드래곤 슬레이어","천상의 성기사","전설의 계승자",
                        "용암의 방패 투사","뇌전의 방패 군주","흑염의 방패 각성자","마왕의 방패 계승자","전쟁신의 방패 화신",
                        "심연의 방패 탐험가","용신의 방패 성기사","신왕의 방패 주인","태초의 방패 개척자","초월의 방패 수호자"];
var BDG_WEAPON_EMS   = ["🪵","🪨","🔱","⚔️","✨","🔥","⚡","🐉","🌟","👑",
                        "🌋","⚡","🌑","👹","🛡️","🌊","🐲","👑","🌌","♾️"];

/* 1회성 · 히든 5종 */
var BDG_SPECIAL = [
  {id:"first-out",     cat:"legend", metric:"firstOut",  need:1,    name:"첫 출정",        em:"🚩", grade:2, hidden:false,
   desc:"첫 학습 통과 (단어·한자·타자·퀘스트 중 하나)"},
  {id:"first-treasure",cat:"legend", metric:"treasure",  need:1,    name:"보물상자 개척자", em:"🪙", grade:3, hidden:false,
   desc:"첫 10,000 EXP 보물상자 열기"},
  {id:"first-pipi",    cat:"legend", metric:"pipi",      need:1,    name:"피피의 총애",     em:"🤖", grade:3, hidden:false,
   desc:"첫 참모 피피의 긴급 보급품 받기"},
  {id:"exp-50k",       cat:"legend", metric:"exp",       need:50000,name:"5만 EXP 제왕",   em:"👑", grade:6, hidden:true,
   desc:"⚡ EXP 50,000 달성"},
  {id:"appeal-win",    cat:"legend", metric:"appealWin", need:1,    name:"이의제기 성공!",  em:"🙋", grade:4, hidden:true,
   desc:"이의제기 1번 승인받기"}
];

function bdgGrade(idx, n){ return 1 + Math.min(5, Math.floor(idx * 6 / n)); }

/* ── 110종 뱃지 정의 (정의 순서 = 도감 순서) ── */
var BDG_DEFS = [];
(function(){
  BDG_SERIES.forEach(function(s){
    var n = s.needs.length;
    for(var i = 0; i < n; i++){
      BDG_DEFS.push({
        id: s.id + "-" + (i + 1), cat: s.cat, grp: s.id, tier: i + 1, tiers: n,
        grade: bdgGrade(i, n), name: s.names[i], em: s.em, need: s.needs[i], metric: s.metric,
        desc: typeof s.desc === "function" ? s.desc(s.needs[i], i) : String(s.desc || ""),
        hidden: false
      });
    }
  });
  var WT = (typeof WEAPON_TIERS !== "undefined") ? WEAPON_TIERS : 20;   /* ⚔️ v3.6.103 — 무기 20단계 */
  for(var w = 0; w < WT; w++){
    var W = (typeof WEAPONS !== "undefined" && WEAPONS[w]) ? WEAPONS[w] : {name:"무기" + (w + 1)};
    var WEVO = (typeof WEAPON_EVO_LV !== "undefined") ? WEAPON_EVO_LV : 5;   /* ⚔️ v3.6.60 — 5레벨(5,000 EXP)마다 무기 해금 */
    BDG_DEFS.push({
      id: "weapon-" + (w + 1), cat: "legend", grp: "weapon", tier: w + 1, tiers: WT,
      grade: bdgGrade(w, WT), name: BDG_WEAPON_NAMES[w] || (W.name + " 주인"), em: BDG_WEAPON_EMS[w] || "⚔️",
      need: Math.max(1, w * WEVO), metric: "lv",
      desc: "Lv." + Math.max(1, w * WEVO) + " · " + W.name + " 해금", hidden: false
    });
  }
  BDG_SPECIAL.forEach(function(sp){
    BDG_DEFS.push({id: sp.id, cat: sp.cat, grp: "special", tier: 1, tiers: 1,
      grade: sp.grade, name: sp.name, em: sp.em, need: sp.need, metric: sp.metric,
      desc: sp.desc, hidden: !!sp.hidden});
  });
  BDG_DEFS.forEach(function(b, i){ b.idx = i; });
})();

/* ══════════ 실제 S 데이터로 뱃지 조건 계산 ══════════ */
function bdgStats(){
  var zero = {wordPass:0, rpWrite:0, speak:0, pathSets:0, hanjaOk:0, hanjaWQ:0, crystals:0,
              typeSets:0, typeWords:0, typePerfect:0, missionDone:0, allClear:0, letters:0,
              lifeTotal:0, life10:0, sleepEarly:0, lv:1, firstOut:0, treasure:0, pipi:0, exp:0, appealWin:0};
  try{
    if(typeof S !== "object" || !S) return zero;
    var st = {};
    var words = Array.isArray(S.words) ? S.words : [];
    var hist = Array.isArray(S.history) ? S.history : [];
    var reqs = Array.isArray(S.pointRequests) ? S.pointRequests : [];

    /* 포인트 내역 라벨 세기 (라벨 앞 이모지 + 띄어쓰기 기준) */
    function hpos(re){
      var n = 0;
      for(var i = 0; i < hist.length; i++){
        var h = hist[i];
        if(h && Number(h.delta) > 0 && re.test(String(h.label || ""))) n++;
      }
      return n;
    }

    /* ① 📘 영단어 — 누적 통과 단어 · Reading Planet 쓰기 · 말하기 */
    var wCount = 0, rpW = 0, spk = 0;
    words.forEach(function(w){
      if(!w) return;
      var sc = Math.max(0, Number(w.speakCount) || 0), wc = Math.max(0, Number(w.writeCount) || 0);
      var c = sc + wc;
      if(c === 0 && w.doneAt) c = 1;              /* 💥 처치로 통과한 단어 */
      wCount += c;
      if(w.book === "reading_planet") rpW += wc;
      spk += sc;
    });
    st.wordPass = Math.max(wCount, hpos(/^(?:🎤|✍️|💥)\s/));
    st.rpWrite  = Math.max(rpW, hpos(/^✍️\s+Reading Planet\b/));
    st.speak    = Math.max(spk, hpos(/^🎤\s/));

    /* Pathways 세트 완주 — 🎉 Pathways … 완료 보너스(+30P) 기록과 setBonus 키 */
    var sb = 0;
    try{
      if(S.setBonus && typeof S.setBonus === "object")
        sb = Object.keys(S.setBonus).filter(function(k){ return k.indexOf("pathways|") === 0; }).length;
    }catch(e){}
    st.pathSets = Math.max(hpos(/^🎉\s*Pathways/), sb);

    /* ② 🀄 한자 & 수정 — 누적 한자 맞힘 · 7급 쓰기·퀴즈 · 새 한자 수정(💎) */
    var hok = 0;
    try{
      if(S.hp && typeof S.hp === "object")
        Object.keys(S.hp).forEach(function(c){ hok += Math.max(0, Number((S.hp[c] || {}).ok) || 0); });
    }catch(e){}
    st.crystals = (typeof crystalCount === "function") ? crystalCount() : 0;
    st.hanjaOk = Math.max(hok + st.crystals, hpos(/^(?:🀄\s*한자\s|✍️\s*한자 쓰기|🎯\s*새 한자 퀴즈)/));
    var wqKeys = 0;
    try{
      var hr = S.hanjaRound || {};
      if(hr.done && typeof hr.done === "object") wqKeys += Object.keys(hr.done).length;
      if(hr.write && hr.write.done && typeof hr.write.done === "object") wqKeys += Object.keys(hr.write.done).length;
    }catch(e){}
    st.hanjaWQ = Math.max(hpos(/^(?:🀄\s*한자\s|✍️\s*한자 쓰기)/), wqKeys);

    /* ③ ⌨️ 타자 — 세트 완주(ts) · 누적 타자 단어(tw) · 노스킵 퍼펙트(pf) */
    var ty = (S.typing && typeof S.typing === "object") ? S.typing : {};
    var hPerf = hpos(/^⌨️\s*타자 연습 .*10문제 완주 축하/);
    st.typeSets    = Math.max(Number(ty.ts) || 0, hPerf);
    st.typePerfect = Math.max(Number(ty.pf) || 0, hPerf);
    st.typeWords   = Math.max(Number(ty.tw) || 0, hpos(/^⌨️\s*타자 연습 · /));

    /* ④ ⚔️ 퀘스트 & 전령함 — 미션 완료 · 하루 올클리어 · 서신/공적 */
    st.missionDone = hpos(/^✅\s*미션 완료/);
    st.allClear    = hpos(/^👑\s*오늘의 퀘스트 올클리어 선물상자/);
    var letterN = 0;
    try{
      if(typeof momGiveLogs === "function") letterN += momGiveLogs().length;     /* 👑 여왕의 격려 서신·승인 */
      if(typeof pipiGiveLogs === "function") letterN += pipiGiveLogs().length;   /* 🤖 참모 피피의 긴급 보급품 */
    }catch(e){}
    reqs.forEach(function(r){ if(r && !r.auto && !(typeof isPipiReq === "function" && isPipiReq(r))) letterN++; });   /* 📜 공적 보고서 */
    st.letters = letterN;

    /* ⑤ 🌿 생활 루틴 — 누적 · 10칸 달성 · 9시 칼취침(21시 전 +200P) */
    var lifeNet = 0;
    hist.forEach(function(h){
      if(!h) return;
      var lb = String(h.label || "");
      if(Number(h.delta) > 0 && /^🌿\s*생활 루틴 · /.test(lb)) lifeNet++;
      else if(/^↩️\s*생활 루틴 취소/.test(lb)) lifeNet--;
    });
    var lifeReq = 0;
    reqs.forEach(function(r){ if(r && r.auto && r.life && r.status === "ok") lifeReq++; });
    st.lifeTotal = Math.max(0, Math.max(lifeNet, lifeReq));
    st.life10 = hpos(/^🌟\s*생활 루틴 10칸 달성 선물상자/);
    var sleepN = 0;
    hist.forEach(function(h){
      if(h && Number(h.delta) > 0 && /^🌿\s*생활 루틴 · 🌙\s*자러가요.*\+200\s*(?:P|EXP)/.test(String(h.label || ""))) sleepN++;
    });
    st.sleepEarly = sleepN;

    /* ⑥ 🏆 전설/히든 — 무기 레벨(lv) · 첫 출정 · 첫 보물상자 · 첫 피피 보급품 · 5만 EXP · 이의제기 성공 */
    var pts = (typeof walletPoints === "function") ? walletPoints() : (Number(S.points) || 0);
    st.exp = pts;
    st.lv = (typeof weaponLvFor === "function") ? weaponLvFor(pts) : Math.max(1, Math.floor(pts / 1000));
    st.firstOut = (st.wordPass > 0 || st.hanjaOk > 0 || st.typeWords > 0 || st.missionDone > 0) ? 1 : 0;
    var treas = 0;
    try{
      if(Array.isArray(S.walletGifts) && S.walletGifts.some(function(g){ return !!(g && typeof chestKindOf === "function" && chestKindOf(g.m) === "treasure"); })) treas = 1;
    }catch(e){}
    if(!treas && hist.some(function(h){ return h && /(?:P|EXP) 보물상자/.test(String(h.label || "")); })) treas = 1;
    if(!treas && pts >= CHEST_TREASURE_UNIT) treas = 1;
    st.treasure = treas;
    st.pipi = (typeof pipiItems === "function" && pipiItems().length > 0) ? 1 : 0;
    var aplWin = 0;
    if(Array.isArray(S.appeals) && S.appeals.some(function(a){ return a && String(a.status) === "ok"; })) aplWin = 1;
    if(!aplWin && reqs.some(function(r){ return r && r.status === "ok" && /^\[이의제기/.test(String(r.memo || "")); })) aplWin = 1;
    st.appealWin = aplWin;

    Object.keys(zero).forEach(function(k){ if(typeof st[k] === "undefined") st[k] = zero[k]; });
    return st;
  }catch(e){
    return zero;
  }
}

function bdgGot(b, st){
  if(!b) return false;
  var v = Number(st[b.metric]) || 0;
  return v >= (Number(b.need) || 1);
}
function bdgList(st){
  st = st || bdgStats();
  return BDG_DEFS.map(function(b){
    var o = {};
    for(var k in b) if(Object.prototype.hasOwnProperty.call(b, k)) o[k] = b[k];
    o.got = bdgGot(b, st);
    o.val = Number(st[b.metric]) || 0;
    return o;
  });
}
function bdgUnlockedCount(){
  var st = bdgStats(), n = 0;
  for(var i = 0; i < BDG_DEFS.length; i++){ if(bdgGot(BDG_DEFS[i], st)) n++; }
  return n;
}

/* ══════════ 커스텀 SVG 엠블럼 ══════════ */
function bdgCrestSVG(b, got){
  var g = BDG_GRADES[b.grade] || BDG_GRADES[1];
  var uid = "bg" + b.idx + "x" + b.grade;
  var path = BDG_PATHS[b.cat] || BDG_PATHS.word;
  var glyph = (b.hidden && !got) ? "?" : b.em;
  var pips = "";
  for(var i = 0; i < b.grade; i++){
    pips += '<circle cx="' + (32 - (b.grade - 1) * 2.6 + i * 5.2) + '" cy="56.5" r="1.7" fill="' + g.ring + '" opacity=".95"/>';
  }
  return '<svg class="bdg-svg" viewBox="0 0 64 64" aria-hidden="true" focusable="false">'
    + '<defs>'
    +   '<linearGradient id="' + uid + 'r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + g.ring + '"/><stop offset="1" stop-color="' + g.c2 + '"/></linearGradient>'
    +   '<linearGradient id="' + uid + 'f" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + g.c1 + '"/><stop offset="1" stop-color="' + g.c2 + '"/></linearGradient>'
    +   '<radialGradient id="' + uid + 'h" cx=".34" cy=".26" r=".8"><stop offset="0" stop-color="#ffffff" stop-opacity=".55"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></radialGradient>'
    + '</defs>'
    + '<path d="' + path + '" fill="url(#' + uid + 'r)" stroke="' + g.ring + '" stroke-width="2.2" stroke-linejoin="round"/>'
    + '<path d="' + path + '" fill="url(#' + uid + 'f)" transform="translate(32 32) scale(.84) translate(-32 -32)"/>'
    + '<path d="' + path + '" fill="url(#' + uid + 'h)" transform="translate(32 32) scale(.84) translate(-32 -32)"/>'
    + '<text x="32" y="30.5" text-anchor="middle" dominant-baseline="central" font-size="22">' + glyph + '</text>'
    + pips
    + '</svg>';
}

/* ══════════ 도감 모달 ══════════ */
var BDG = {open:false, filter:"all", sel:""};

function bdgFilterChips(list, gotN){
  var cnt = {all:list.length, unlock:gotN};
  list.forEach(function(x){ cnt[x.cat] = (cnt[x.cat] || 0) + 1; });
  var out = '<button class="bdg-fchip' + (BDG.filter === "all" ? " on" : "") + '" type="button" data-act="badgeFilter" data-k="all" role="tab" aria-selected="' + (BDG.filter === "all") + '">전체 <i>' + cnt.all + '</i></button>'
    + '<button class="bdg-fchip unlock' + (BDG.filter === "unlock" ? " on" : "") + '" type="button" data-act="badgeFilter" data-k="unlock" role="tab" aria-selected="' + (BDG.filter === "unlock") + '">✨ 해금 <i>' + gotN + '</i></button>';
  BDG_CATS.forEach(function(c){
    out += '<button class="bdg-fchip' + (BDG.filter === c.k ? " on" : "") + '" type="button" data-act="badgeFilter" data-k="' + c.k + '" role="tab" aria-selected="' + (BDG.filter === c.k) + '">' + c.ic + ' ' + c.t + ' <i>' + (cnt[c.k] || 0) + '</i></button>';
  });
  return out;
}

function bdgCellHTML(b){
  var g = BDG_GRADES[b.grade] || BDG_GRADES[1];
  var isNew = !!(b.got && badgeIsNew24(b.id));   /* 🎉 v3.6.73 — 24시간 안에 딴 뱃지는 반짝임 */
  var cls = "bdg " + (b.got ? "got " : "lock ") + "cat-" + b.cat + " g" + b.grade + (BDG.sel === b.id ? " sel" : "") + (isNew ? " bdg-new24" : "");
  var style = b.got ? ' style="--c:' + g.ring + ';--gl:' + g.glow + '"' : "";
  var nm = (b.hidden && !b.got) ? "비밀의 뱃지" : b.name;
  var cond = b.got ? b.desc : (b.hidden ? "🤫 비밀 조건" : "🔒 " + b.desc);
  return '<button class="' + cls + '"' + style + ' type="button" data-act="badgeSel" data-id="' + esc(b.id) + '"'
    + ' data-got="' + (b.got ? "1" : "0") + '" data-cat="' + b.cat + '" data-new24="' + (isNew ? "1" : "0") + '" aria-label="' + esc(nm + " · " + (b.got ? "해금! " + b.desc : cond) + (isNew ? " · 24시간 반짝임" : "")) + '">'
    + '<span class="bdg-crest">' + bdgCrestSVG(b, b.got) + '</span>'
    + '<span class="bdg-name">' + esc(nm) + '</span>'
    + '<span class="bdg-cond">' + esc(cond) + '</span>'
    + (b.got ? (isNew ? '<span class="bdg-flag new24">✨ NEW</span>' : '<span class="bdg-flag">해금!</span>') : '')
    + '</button>';
}

function bdgDetailHTML(b){
  if(!b) return "";
  var g = BDG_GRADES[b.grade] || BDG_GRADES[1];
  var isNew = !!(b.got && badgeIsNew24(b.id));   /* 🎉 v3.6.73 — 상세 칸에도 24시간 반짝임 */
  var need = Number(b.need) || 1, v = Math.min(b.val, need);
  var pctv = Math.min(100, Math.round((Number(b.val) || 0) / need * 100));
  var nm = (b.hidden && !b.got) ? "비밀의 뱃지" : b.name;
  var desc = (b.hidden && !b.got) ? "🤫 비밀 조건 — 해금하면 공개!" : b.desc;
  var prog = (b.hidden && !b.got) ? "??? / ???"
    : (b.got ? "달성! " + fmtP(b.val) + " / " + fmtP(need) + (b.metric === "exp" || b.metric === "lv" ? "" : " · 해금!")
             : "진행 " + fmtP(b.val) + " / " + fmtP(need));
  return '<span class="bdg-dcrest' + (b.got ? " got" : "") + (isNew ? " bdg-new24" : "") + '" style="--c:' + g.ring + ';--gl:' + g.glow + '">' + bdgCrestSVG(b, b.got) + '</span>'
    + '<span class="bdg-dtx">'
    +   '<b class="bdg-dname">' + esc(nm) + ' <i class="bdg-dgrade g' + b.grade + '">' + g.label + ' · ' + BDG_CAT_LABEL[b.cat] + '</i></b>'
    +   '<i class="bdg-ddesc">' + esc(desc) + '</i>'
    +   '<span class="bdg-dbar"><span class="bdg-dfill" style="width:' + (b.got ? 100 : pctv) + '%;background:linear-gradient(90deg,' + g.c1 + ',' + g.c2 + ')"></span></span>'
    +   '<em class="bdg-dprog">' + esc(prog) + (isNew ? ' <b class="bdg-dnew24">✨ NEW · 24시간 반짝임</b>' : '') + '</em>'
    + '</span>';
}

function bdgFiltered(list){
  if(BDG.filter === "unlock") return list.filter(function(x){ return x.got; });
  if(!BDG.filter || BDG.filter === "all") return list;
  return list.filter(function(x){ return x.cat === BDG.filter; });
}

/* ══════════ 🎉 v3.6.73 — 새 뱃지 축하 팝업 + 24시간 반짝임 ══════════
   류류님: "새로운 뱃지 따면 뱃지딴거 팝업으로 띄워주라 축하하면서" · "오늘 새로딴 뱃지는 24시간동안 빛나게 해줘"
   · S.badgeEarnedAt = {뱃지id: 딴 시각(ms)} · 서버 미러 S.hanjaRound.bea (다른 폰·태블릿과 맞춤)
   · v3.6.73 이전부터 갖고 있던 뱃지는 기록이 없음 → 기준 시각(BDG_LEGACY_TS = 1)으로 채워
     팝업·반짝임 없이 지나갑니다. 24시간 안에 딴 뱃지만 .bdg-new24 반짝임 + 로비 NEW 배지!
   · save()·renderHome()·renderBadges() 에서 badgeCheckUnlocks() 가 새로 해금된 뱃지를 찾아
     시각을 적고 #badgeCelebPop 축하 팝업에 차례로 보여 줍니다. */
var BDG_NEW24_MS = 24 * 3600 * 1000;
var BDG_LEGACY_TS = 1;
var BDG_QUIET = false;   /* 🎉 v3.6.73 — 서버 사본 병합(applyServer) 중에는 새 뱃지 팝업을 잠시 막음 */
var BDG_CELE_Q = [], BDG_CELE_LIST = [], BDG_CELE_IDX = 0;
var BDG_ID_MAP = null;

function badgeIdKnown(id){ if(!BDG_ID_MAP){ BDG_ID_MAP = {}; BDG_DEFS.forEach(function(b){ BDG_ID_MAP[b.id] = b; }); } return !!BDG_ID_MAP[String(id || "")]; }
function badgeDefOf(id){ badgeIdKnown(id); return BDG_ID_MAP[String(id || "")] || null; }
function badgeEarnedBox(){
  if(!S || typeof S !== "object") return {};
  if(!S.badgeEarnedAt || typeof S.badgeEarnedAt !== "object" || Array.isArray(S.badgeEarnedAt)) S.badgeEarnedAt = {};
  return S.badgeEarnedAt;
}
function badgeEarnedCopy(){
  var out = {}, box = (S && S.badgeEarnedAt && typeof S.badgeEarnedAt === "object" && !Array.isArray(S.badgeEarnedAt)) ? S.badgeEarnedAt : {};
  Object.keys(box).forEach(function(id){
    var t = Number(box[id]);
    if(badgeIdKnown(id) && isFinite(t) && t > 0) out[id] = Math.floor(t);
  });
  return out;
}
function badgeMergeEarned(a, b){
  var out = {};
  [a, b].forEach(function(src){
    if(!src || typeof src !== "object" || Array.isArray(src)) return;
    Object.keys(src).forEach(function(id){
      if(!badgeIdKnown(id)) return;
      var t = Number(src[id]);
      if(!isFinite(t) || t <= 0) return;
      t = Math.floor(t);
      if(typeof out[id] === "undefined" || t < out[id]) out[id] = t;   /* 처음 딴 시각(가장 이른 값)이 이김 */
    });
  });
  return out;
}
/* 서버 사본(정식 키·hanjaRound.bea)·이 폰 미러와 합치기 — 없는 뱃지의 시각은 서버 값을 이어받음 */
function badgeAdoptServer(st){
  if(!S) return;
  var m = badgeMergeEarned(S.badgeEarnedAt, st && st.badgeEarnedAt);
  m = badgeMergeEarned(m, st && st.hanjaRound && st.hanjaRound.bea);
  m = badgeMergeEarned(m, S.hanjaRound && S.hanjaRound.bea);
  S.badgeEarnedAt = m;
  /* 🎉 v3.6.83 — 뱃지 NEW 확인 시각(badgeSeenCut · 서버 미러 hanjaRound.bsn): 더 늦게 확인한 시각이 이깁니다 */
  var cut = Number(S.badgeSeenCut) || 0;
  [st && st.badgeSeenCut, st && st.hanjaRound && st.hanjaRound.bsn, S.hanjaRound && S.hanjaRound.bsn].forEach(function(v){
    v = Number(v) || 0;
    if(v > cut) cut = v;
  });
  if(cut > 0) S.badgeSeenCut = cut;
}
/* 기준 채우기 — 기록이 없는 '이미 갖고 있던' 뱃지는 옛 기준 시각으로. 새로 해금된 뱃지는 건드리지 않음 */
function badgeBaseline(){
  if(!S || typeof BDG_DEFS === "undefined") return 0;
  var box = badgeEarnedBox(), st = null;
  try{ st = bdgStats(); }catch(e){ return 0; }
  var n = 0;
  BDG_DEFS.forEach(function(b){
    if(!bdgGot(b, st)) return;
    var t = Number(box[b.id]);
    if(!(isFinite(t) && t > 0)){ box[b.id] = BDG_LEGACY_TS; n++; }
  });
  return n;
}
function badgeIsNew24(id, box){
  try{
    box = box || (S && S.badgeEarnedAt);
    if(!box || typeof box !== "object") return false;
    var t = Number(box[id]);
    if(!isFinite(t) || t <= 0) return false;
    /* 🎉 v3.6.83 — 용사의 뱃지 도감을 열어 확인하고 닫으면 그때까지 딴 뱃지의 NEW 반짝임은 바로 사라집니다 */
    var cut = Number(S && S.badgeSeenCut) || 0;
    if(cut > 0 && t <= cut) return false;
    var d = Date.now() - t;
    return d < BDG_NEW24_MS && d > -BDG_NEW24_MS;
  }catch(e){ return false; }
}
function badgeHasNew24(){
  if(!S || typeof BDG_DEFS === "undefined") return false;
  try{
    var box = badgeEarnedBox(), st = bdgStats();
    for(var i = 0; i < BDG_DEFS.length; i++){
      if(bdgGot(BDG_DEFS[i], st) && badgeIsNew24(BDG_DEFS[i].id, box)) return true;
    }
  }catch(e){}
  return false;
}
/* 새로 해금된 뱃지 찾기 — 시각 기록이 없으면 방금 딴 것! 시각을 적고 축하 팝업 줄에 넣습니다 */
function badgeCheckUnlocks(){
  if(!S || typeof BDG_DEFS === "undefined") return [];
  if(BDG_QUIET) return [];   /* 서버 사본 병합 중 — 끝에서 badgeBaseline 이 처리 */
  var box = badgeEarnedBox(), st = null, fresh = [];
  try{ st = bdgStats(); }catch(e){ return []; }
  var now = Date.now();
  BDG_DEFS.forEach(function(b){
    if(!bdgGot(b, st)) return;
    var t = Number(box[b.id]);
    if(isFinite(t) && t > 0) return;
    box[b.id] = now;
    fresh.push(b.id);
  });
  if(fresh.length){
    fresh.forEach(function(id){ if(BDG_CELE_Q.indexOf(id) < 0) BDG_CELE_Q.push(id); });
    try{ badgeCelebFlush(); }catch(e){}
  }
  return fresh;
}
function badgeCelebFlush(){
  if(!BDG_CELE_Q.length) return;
  var pop = document.getElementById("badgeCelebPop");
  if(pop && !pop.hidden){
    BDG_CELE_Q.forEach(function(id){ if(BDG_CELE_LIST.indexOf(id) < 0) BDG_CELE_LIST.push(id); });
    BDG_CELE_Q = [];
    badgeCelebRender();
    return;
  }
  BDG_CELE_LIST = BDG_CELE_Q.splice(0);
  BDG_CELE_IDX = 0;
  badgeCelebShow();
}
function badgeCelebShow(){
  var pop = document.getElementById("badgeCelebPop");
  if(!pop) return;
  /* 💎 v3.6.75 — 요일 이벤트 팝업이 먼저 떠 있으면 뱃지 축하가 겹치지 않게 잠시 닫아 두고, 뱃지 축하를 닫을 때 다시 띄웁니다 */
  try{
    var wev = document.getElementById("weekEvPop");
    if(wev && !wev.hidden && typeof weekEventPopClose === "function"){
      weekEventPopClose();
      if(typeof WEEK_EV_SHOWN !== "undefined") WEEK_EV_SHOWN = false;
    }
  }catch(e){}
  pop.hidden = false; pop.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
  badgeCelebRender();
  try{ pushModal(); }catch(e){}
  try{ if(typeof burst === "function") burst(24, ["🎉","✨","⭐","🏅","🌟"]); }catch(e){}
  try{ if(typeof chime === "function") chime(true); }catch(e){}
}
function badgeCelebRender(){
  var body = document.getElementById("bdgCelebBody");
  if(!body) return;
  var id = BDG_CELE_LIST[BDG_CELE_IDX] || "";
  var b = badgeDefOf(id);
  if(!b){ body.innerHTML = ""; return; }
  var g = BDG_GRADES[b.grade] || BDG_GRADES[1];
  body.innerHTML = '<div class="bdgcele-glow" aria-hidden="true" style="--c1:' + g.c1 + ';--c2:' + g.c2 + '"></div>'
    + '<span class="bdgcele-crest" style="--c:' + g.ring + ';--gl:' + g.glow + '">' + bdgCrestSVG(b, true) + '</span>'
    + '<span class="bdgcele-pill" style="--c1:' + g.c1 + ';--c2:' + g.c2 + '">' + esc(g.label) + ' · ' + esc(BDG_CAT_LABEL[b.cat] || "") + '</span>'
    + '<b class="bdgcele-name" id="bdgCelebName">' + esc(b.em + " " + b.name) + '</b>'
    + '<span class="bdgcele-desc">' + esc(b.desc || "") + '</span>';
  var total = BDG_CELE_LIST.length;
  var cnt = document.getElementById("bdgCelebCount");
  if(cnt){ cnt.hidden = total <= 1; cnt.textContent = (BDG_CELE_IDX + 1) + " / " + total; }
  var next = document.getElementById("bdgCelebNext");
  if(next){ next.hidden = BDG_CELE_IDX >= total - 1; }
  var ok = document.getElementById("bdgCelebOk");
  if(ok){ ok.classList.toggle("primary", BDG_CELE_IDX >= total - 1); }
  var book = document.getElementById("bdgCelebBook");
  if(book){ book.dataset.id = b.id; }
}
function badgeCelebNext(){
  if(BDG_CELE_IDX >= BDG_CELE_LIST.length - 1) return;
  BDG_CELE_IDX += 1;
  var card = document.querySelector("#badgeCelebPop .bdgcele-card");
  if(card){ card.classList.remove("swap"); void card.offsetWidth; card.classList.add("swap"); }
  badgeCelebRender();
  try{ if(typeof burst === "function") burst(14, ["✨","⭐","🌟","🎉"]); }catch(e){}
  try{ if(typeof chime === "function") chime(true); }catch(e){}
}
function badgeCelebClose(skipWeekEv){
  var pop = document.getElementById("badgeCelebPop");
  BDG_CELE_Q = []; BDG_CELE_LIST = []; BDG_CELE_IDX = 0;
  if(!pop || pop.hidden) return;
  pop.hidden = true; pop.setAttribute("aria-hidden", "true");
  document.body.style.overflow = (($("#quiz") && $("#quiz").hidden) && ($("#speak") && $("#speak").hidden) && ($("#typer") && $("#typer").hidden)
    && (!$("#sheet") || $("#sheet").hidden)
    && (!$("#armoryPop") || $("#armoryPop").hidden)
    && (!$("#shopPop") || $("#shopPop").hidden)
    && (!$("#fusionPop") || $("#fusionPop").hidden)
    && (!$("#badgePop") || $("#badgePop").hidden)
    && (!$("#badgeCert") || $("#badgeCert").hidden)) ? "" : "hidden";
  try{ modalConsume(); }catch(e){}
  try{ renderHome(); }catch(e){}
  /* 💎 v3.6.75 — 뱃지 축하가 닫힌 뒤 오늘의 요일 이벤트 팝업을 이어서 (이미 봤거나 오늘 다시 보지 않기면 안 뜸) */
  if(!skipWeekEv){ try{ if(typeof weekEventPopMaybe === "function") weekEventPopMaybe(); }catch(e){} }
}
function badgeCelebBook(){
  var id = BDG_CELE_LIST[BDG_CELE_IDX] || "";
  badgeCelebClose(true);
  if(id){ BDG.sel = id; BDG.filter = "all"; }
  try{ openBadges(); }catch(e){}
}

function renderBadges(){
  var pop = document.getElementById("badgePop");
  if(!pop) return;
  try{ if(typeof badgeCheckUnlocks === "function") badgeCheckUnlocks(); }catch(e){}   /* 🎉 v3.6.73 — 도감을 열 때도 새 뱃지 확인 */
  var st = bdgStats();
  var list = bdgList(st);
  var gotN = list.filter(function(x){ return x.got; }).length;
  var pts = walletPoints(), lv = weaponLvFor(pts), eq = equippedWeaponTier(lv), w = (typeof equippedWeaponObj === "function") ? equippedWeaponObj(lv) : (WEAPONS[eq] || WEAPONS[0]), enh = weaponEnhForLv(lv);
  var sub = document.getElementById("bdgSub");
  if(sub) sub.innerHTML = '해금 <b>' + gotN + '</b> / ' + list.length + ' · Lv.' + lv + ' ' + esc(w ? w.name : "") + ' +' + enh + '강 · ⚡ ' + fmtP(pts) + ' EXP';
  var fl = document.getElementById("bdgFilters");
  if(fl) fl.innerHTML = bdgFilterChips(list, gotN);
  var grid = document.getElementById("bdgGrid");
  var shown = bdgFiltered(list);
  if(grid){
    grid.innerHTML = shown.length ? shown.map(bdgCellHTML).join("")
      : '<div class="bdg-empty">아직 해금한 뱃지가 없어요!<br>모험을 시작하면 하나씩 빛나기 시작해요 ✨</div>';
  }
  var det = document.getElementById("bdgDetail");
  if(det){
    var sel = BDG.sel ? list.filter(function(x){ return x.id === BDG.sel; })[0] : null;
    if(sel){ det.hidden = false; det.classList.toggle("bdg-new24", !!(sel.got && badgeIsNew24(sel.id))); det.innerHTML = bdgDetailHTML(sel); }
    else { det.hidden = true; det.classList.remove("bdg-new24"); det.innerHTML = ""; }
  }
}

function openBadges(){
  renderBadges();
  var pop = document.getElementById("badgePop");
  if(!pop) return;
  BDG.open = true;
  pop.hidden = false; pop.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
  pushModal();
}
function closeBadges(){
  var pop = document.getElementById("badgePop");
  if(!pop || pop.hidden) return;
  pop.hidden = true; pop.setAttribute("aria-hidden", "true");
  var cert = document.getElementById("badgeCert");
  if(cert && !cert.hidden){ cert.hidden = true; cert.setAttribute("aria-hidden", "true"); }
  BDG.open = false;
  /* 🎉 v3.6.83 — 도감에서 뱃지를 확인하고 닫은 순간, 그때까지 딴 뱃지의 NEW 반짝임을 바로 지웁니다
     (도감 안에서는 ✨ NEW 를 보고 닫으면 로비 NEW · 다음 도감 진입의 NEW 가 깔끔히 사라짐) */
  try{
    var cutNow = Date.now();
    if(!(Number(S.badgeSeenCut) > 0) || cutNow > Number(S.badgeSeenCut)) S.badgeSeenCut = cutNow;
    save();
  }catch(e){}
  document.body.style.overflow = ($("#quiz").hidden && $("#speak").hidden && $("#typer").hidden && $("#sheet").hidden && $("#armoryPop").hidden
    && (!$("#badgeCelebPop") || $("#badgeCelebPop").hidden)
    && (!$("#weekEvPop") || $("#weekEvPop").hidden)) ? "" : "hidden";
  modalConsume();
  renderHome();
  try{ if(typeof weekEventPopMaybe === "function") weekEventPopMaybe(); }catch(e){}   /* 💎 v3.6.75 — 뱃지 도감을 덮으며 닫았으면 이벤트 팝업 이어서 */
}
function setBadgeFilter(k){
  BDG.filter = String(k || "all");
  renderBadges();
}
function selectBadge(id){
  BDG.sel = String(id || "");
  renderBadges();
}

/* ══════════ 🖨️ A4 용사의 상장 — 👑 v3.6.94 왕실 금박 상장 ══════════ */
function bdgCertCrownSVG(){
  return '<svg class="bdg-ccrown" viewBox="0 0 80 52" aria-hidden="true" focusable="false">'
    + '<defs>'
    +   '<linearGradient id="bdgCrG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0b0"/><stop offset=".45" stop-color="#e6b64e"/><stop offset=".78" stop-color="#b27a1c"/><stop offset="1" stop-color="#f3cd6a"/></linearGradient>'
    +   '<linearGradient id="bdgCrG2" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9c6412"/><stop offset=".5" stop-color="#f8dc80"/><stop offset="1" stop-color="#9c6412"/></linearGradient>'
    + '</defs>'
    + '<path d="M11 40 L5 13 L24 28 L40 6 L56 28 L75 13 L69 40 Z" fill="url(#bdgCrG)" stroke="#7d4f12" stroke-width="2.4" stroke-linejoin="round"/>'
    + '<rect x="9" y="39" width="62" height="9" rx="3.2" fill="url(#bdgCrG2)" stroke="#7d4f12" stroke-width="2"/>'
    + '<circle cx="5" cy="12" r="4" fill="#ffe07a" stroke="#7d4f12" stroke-width="1.8"/>'
    + '<circle cx="40" cy="5.5" r="4.4" fill="#ffe07a" stroke="#7d4f12" stroke-width="1.8"/>'
    + '<circle cx="75" cy="12" r="4" fill="#ffe07a" stroke="#7d4f12" stroke-width="1.8"/>'
    + '<circle cx="40" cy="32.5" r="3.1" fill="#b81c2a" stroke="#7d4f12" stroke-width="1.3"/>'
    + '<circle cx="25" cy="35" r="2.2" fill="#215fa8" stroke="#7d4f12" stroke-width="1.1"/>'
    + '<circle cx="55" cy="35" r="2.2" fill="#215fa8" stroke="#7d4f12" stroke-width="1.1"/>'
    + '</svg>';
}

function bdgCertHTML(){
  var st = bdgStats();
  var pts = walletPoints(), lv = weaponLvFor(pts), eq = equippedWeaponTier(lv), w = (typeof equippedWeaponObj === "function") ? equippedWeaponObj(lv) : (WEAPONS[eq] || WEAPONS[0]), enh = weaponEnhForLv(lv);
  var list = bdgList(st);
  var got = list.filter(function(x){ return x.got; });
  var gotN = got.length;
  var top = got.slice().sort(function(a, b){ return (b.grade - a.grade) || (a.idx - b.idx); }).slice(0, 6);
  var titles = top.length
    ? top.map(function(b){ return '<span class="bdg-ctitle">' + esc(b.name) + '</span>'; }).join("")
    : '<span class="bdg-ctitle none">아직 칭호를 향해 출정 준비 중!</span>';
  var now = new Date();
  var dateTxt = now.getFullYear() + "년 " + (now.getMonth() + 1) + "월 " + now.getDate() + "일";
  var certNo = "NO. RQ-" + now.getFullYear() + "-" + ("0000" + Math.max(1, lv)).slice(-4);
  var heroLine = gotN >= 90 ? "온 세상이 우러러보는 전설의 대용사"
    : gotN >= 60 ? "용감한 모험가들의 대장"
    : gotN >= 30 ? "씩씩한 용사의 반열에 오른 자"
    : gotN >= 10 ? "첫 뱃지를 빛낸 새싹 용사"
    : "모험을 막 시작한 예비 용사";
  var ver = (typeof window !== "undefined" && window.__questVersion) || "3.6.111";
  return ''
    + '<div class="bdg-certinner">'
    +   '<img class="bdg-cframe" src="assets/cert/frame.webp?v=' + ver + '" alt="" aria-hidden="true">'
    +   '<div class="bdg-cpanel">'
    +     '<div class="bdg-cin">'
    +       '<div class="bdg-cno">' + certNo + '</div>'
    +       '<div class="bdg-ccrownwrap">' + bdgCertCrownSVG() + '</div>'
    +       '<div class="bdg-ckick">RAEHYUN QUEST · HALL OF HEROES</div>'
    +       '<h2 id="bdgCertTitle" class="bdg-cttl">용사의 상장</h2>'
    +       '<div class="bdg-csub">CERTIFICATE OF THE HERO</div>'
    +       '<div class="bdg-crule" aria-hidden="true"><i></i><b></b><i></i></div>'
    +       '<div class="bdg-cto">래현 용사님께</div>'
    +       '<p class="bdg-cbody">그동안 래현 퀘스트의 모험을 꾸준히 이어가며<br>'
    +         '단어 · 한자 · 타자 · 퀘스트 · 생활 루틴을<br>'
    +         '하나씩 정복해 왔습니다.<br>'
    +         '그 놀라운 용기와 끈기를 기리며<br>'
    +         '이 상장을 드립니다.</p>'
    +       '<div class="bdg-crank">— ' + esc(heroLine) + ' —</div>'
    +       '<div class="bdg-cstats">'
    +         '<div class="bdg-cstat"><i>레벨</i><b>Lv.' + lv + '</b></div>'
    +         '<div class="bdg-cstat"><i>무기</i><b>' + esc(w ? w.name : "") + ' +' + enh + '강</b></div>'
    +         '<div class="bdg-cstat"><i>총 경험치</i><b>' + fmtP(pts) + ' EXP</b></div>'
    +         '<div class="bdg-cstat"><i>해금 뱃지</i><b>' + gotN + ' / ' + list.length + '</b></div>'
    +       '</div>'
    +       '<div class="bdg-ctitles-h">대표 칭호</div>'
    +       '<div class="bdg-ctitles">' + titles + '</div>'
    +       '<div class="bdg-cbottom">'
    +         '<div class="bdg-cissue">'
    +           '<div class="bdg-cdate">' + dateTxt + '</div>'
    +           '<div class="bdg-chall">래현 퀘스트 · 명예의 전당</div>'
    +           '<div class="bdg-cby">여왕 폐하의 이름으로 발급</div>'
    +         '</div>'
    +         '<img class="bdg-cseal" src="assets/cert/seal.webp?v=' + ver + '" alt="" aria-hidden="true">'
    +       '</div>'
    +     '</div>'
    +   '</div>'
    + '</div>';
}

function openBadgeCert(){
  var sheet = document.getElementById("bdgCertSheet");
  var pop = document.getElementById("badgeCert");
  if(!sheet || !pop) return;
  sheet.innerHTML = bdgCertHTML();
  pop.hidden = false; pop.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
  pushModal();
}
function closeBadgeCert(){
  var pop = document.getElementById("badgeCert");
  if(!pop || pop.hidden) return;
  pop.hidden = true; pop.setAttribute("aria-hidden", "true");
  modalConsume();   /* ♻️ v3.6.69 — 겹친 팝업마다 기록 칸을 하나씩 정리(도감 위에 뜬 상장이면 상장 칸만 되돌림) */
}
function printBadgeCert(){
  try{ window.print(); }catch(e){}
}
