"use strict";
/* 래현 퀘스트 — js/app.js · 상태 초기화(S·migrate) · 홈 화면 · 라우팅 · 이벤트 위임 · 부트스트랩 */
const $  = (s, r) => (r||document).querySelector(s);const $$ = (s, r) => Array.from((r||document).querySelectorAll(s));
/* 오늘 날짜 — 한국 시간(KST, UTC+9) 기준이었으나 v3.6.23 부터 **새벽 2시(02:00 KST)** 에 날짜가 바뀝니다.
   류류님(2026-12-13): “기록 리셋 새벽 2시로 바꿔주라 ㅜㅜ 오늘꺼 아직못보냈어 ㅜㅜ”
   → +7시간(= KST +9h 에서 2시간 뺀 값) 해서 구합니다. 엄마 다이어리(qIsoDay)와 같은 하루 경계! */
function todayStr(){ const d=new Date(Date.now() + 7*3600000); return d.getUTCFullYear()+"-"+String(d.getUTCMonth()+1).padStart(2,"0")+"-"+String(d.getUTCDate()).padStart(2,"0"); }/* v3.6.42 — 미션 clearedAt 은 이제 아이가 누른 시각(ISO)으로 들어옵니다(즉시 완료).
   날짜만 있는 옛 값('2026-12-18')은 그대로, ISO 시각은 하루 경계(+7h · 새벽 2시 KST)로 날짜를 맞춥니다. */
function dayOfTs(s){
  const v = String(s == null ? "" : s);
  if(!v) return "";
  if(/^\d{4}-\d{2}-\d{2}$/.test(v)) return v;
  const ms = Date.parse(v);
  if(!isFinite(ms)) return v.slice(0, 10);
  const d = new Date(ms + 7 * 3600 * 1000);
  return d.getUTCFullYear() + "-" + String(d.getUTCMonth() + 1).padStart(2, "0") + "-" + String(d.getUTCDate()).padStart(2, "0");
}/* ══════════ 🔄 v3.6.51 (#71262·#71301·#71328·#71377) — 엄마 다이어리 `🔄 완료 리셋` 기준 ══════════
   새벽 2시(02:00 KST) 자동 리셋 삭제: 생활 루틴 10칸 · Pathways/Reading Planet 오늘 N개 · 오늘의 한 마디는
   날짜가 바뀌어도 저절로 풀리지 않고, 엄마가 다이어리에서 `🔄 완료 리셋`을 누른 시각(goal.manualResetAt)만 기준으로 합니다.
   · goal.manualResetAt = 리셋 시각(ISO) · goal.manualResetSeq = 리셋 횟수(오늘의 한 마디 다음 문구 회전)
   · 아직 리셋 기록이 없으면(v3.6.51 배포 전 마지막 날 경계) 2026-12-19 02:00 KST 부터 셉니다.
   · 이미 받은 S.points · S.history 포인트 내역 · 누적 뱃지/도감 수치는 건드리지 않습니다. */
var MANUAL_RESET_EPOCH_MS = Date.parse("2026-12-19T02:00:00+09:00");
var MANUAL_RESET_EPOCH_DAY = "2026-12-19";
function manualResetGoal(){ return (S && S.goal && typeof S.goal === "object") ? S.goal : {}; }
function manualResetMs(){ var ms = Date.parse(String(manualResetGoal().manualResetAt || "")); return isFinite(ms) ? ms : 0; }
function manualResetSeq(){ var n = Number(manualResetGoal().manualResetSeq); return (isFinite(n) && n > 0) ? Math.floor(n) : 0; }
function manualResetCutoffMs(){ return Math.max(MANUAL_RESET_EPOCH_MS, manualResetMs()); }
function afterManualReset(at){
  if(at === null || at === undefined || at === "") return false;
  var ms = (typeof at === "number") ? at : Date.parse(String(at));
  return isFinite(ms) && ms >= manualResetCutoffMs();
}function uid(){ return Math.random().toString(36).slice(2,9); }function esc(s){ return String(s==null?"":s).replace(/[&<>"']/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }function shuffle(a){ a=a.slice(); for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]];} return a; }function pick(a){ return a[Math.floor(Math.random()*a.length)]; }function whenStr(ms){ const d=new Date(ms); return (d.getMonth()+1)+"/"+d.getDate()+" "+String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0"); }function normWord(s){ return String(s||"").toLowerCase().replace(/[^a-z0-9]/g,""); }function pct(a,b){ return b>0 ? Math.round(a/b*100) : 0; }
/* v3.6.56 — 옛 기록 라벨의 "+30P" 도 화면에서는 "+30 EXP" 로 보이게 */
function expUnit(s){ return String(s == null ? "" : s).replace(/(\d[\d,]*)\s*P(?![A-Za-z])/g, "$1 EXP"); }
/* ── 상태 ────────────────────────────── */
let S = null;const revealed = new Set();const filters = {pathways:"all", reading_planet:"all", pathwaysSet:"all", pathwaysShowDone:false,
                 pathwaysSingle:true, rpSingle:true};/* 한 장씩 보기: 단어 순서 큐 (패스하면 맨 뒤로, 순서 섞기로 다시 섞기) */
const wq = {pathways:null, reading_planet:null};/* ══════════ v3.6.13 (류류님) — 고른 유닛·풀던 자리를 이 폰에 기억 ══════════
   화면(#rp·#path)은 해시로 복원됐지만 고른 유닛은 메모리에만 있어서, 유닛을 골라 풀다가
   새로고침하면 '전체(1 / 48)'로 돌아갔습니다. 이제 ① 고른 유닛/범위와 ② 그 범위의 남은 단어
   순서(큐)를 기기에 저장해, 새로고침해도 'Unit 04-1 · 3 / 12'처럼 그 자리에서 이어집니다.
   · 저장 키는 tkey(...) 로 감싸 테스트 모드(?test=1) 저장소와 섞이지 않습니다.
   · 저장된 유닛이 숨겨지거나 지워져 목록에 없으면 그때만 안전하게 '전체'로 돌아갑니다. */
var UNIT_LS = {pathways:"rq_unit_pathways", reading_planet:"rq_unit_reading_planet", pathwaysSet:"rq_unit_pathways_set"};var QUEUE_LS = {pathways:"rq_queue_pathways", reading_planet:"rq_queue_reading_planet"};function unitScopeSave(){
  try{
    localStorage.setItem(tkey(UNIT_LS.pathways), String(filters.pathways || "all"));
    localStorage.setItem(tkey(UNIT_LS.reading_planet), String(filters.reading_planet || "all"));
    localStorage.setItem(tkey(UNIT_LS.pathwaysSet), String(filters.pathwaysSet || "all"));
  }catch(e){}
}function unitScopeLoad(){
  try{
    var a = localStorage.getItem(tkey(UNIT_LS.pathways));
    var b = localStorage.getItem(tkey(UNIT_LS.reading_planet));
    var c = localStorage.getItem(tkey(UNIT_LS.pathwaysSet));
    if(a) filters.pathways = String(a);
    if(b) filters.reading_planet = String(b);
    if(c) filters.pathwaysSet = String(c);
  }catch(e){}
  /* 숨겨지거나 지워진 유닛이면 '전체'로 (목록에 있을 때만 되살린다) */
  if(filters.pathways !== "all" && unitsOf("pathways").indexOf(filters.pathways) < 0) filters.pathways = "all";
  if(filters.reading_planet !== "all" && unitsOf("reading_planet").indexOf(filters.reading_planet) < 0) filters.reading_planet = "all";
  if(["all","A","B"].indexOf(filters.pathwaysSet) < 0) filters.pathwaysSet = "all";
  if(filters.pathwaysSet !== "all"){
    var base = filters.pathways === "all" ? bookWords("pathways")
             : bookWords("pathways").filter(function(w){ return (w.unit || "") === filters.pathways; });
    if(base.length <= 10) filters.pathwaysSet = "all";      /* A/B세트는 10단어가 넘을 때만 */
  }
}function queueSave(book){
  try{
    var q = wq[book];
    if(!q || !q.key) return;
    localStorage.setItem(tkey(QUEUE_LS[book] || ("rq_queue_" + book)), JSON.stringify({key:q.key, ids:q.ids}));
  }catch(e){}
}function queueLoad(book){
  try{
    var raw = localStorage.getItem(tkey(QUEUE_LS[book] || ("rq_queue_" + book)));
    if(!raw) return;
    var o = JSON.parse(raw);
    if(o && typeof o.key === "string" && Array.isArray(o.ids)){
      wq[book] = {key:o.key, ids:o.ids.filter(function(id){ return typeof id === "string"; })};
    }
  }catch(e){}
}let hanjaFilter = "all";let hanjaCount = 10;let SOUND = true;let VIEW = "home";let pendingConfirm = null;
function mkWord(src, book){
  const o = {id:uid(), w:src.w, p:src.p||"", d:src.d||"", e:src.e||"",
          src:src.src||"", book:book, unit:src.unit||"",
          doneAt:null, boss:false, spokeAt:null, speakCount:0, wroteAt:null, writeCount:0};
  if(src.hint) o.hint = src.hint;          /* 💡 v3.6.44 — Reading Planet 한글 힌트 */
  if(src.hidden) o.hidden = true;          /* v3.6.44 — 처음엔 숨김(Race) — 서버 사본이 있으면 그 hidden 을 따름 */
  return o;
}function defaultState(){
  return {
    v:2,
    goal:{ title:"🏝️ 오키나와 포인트", target:300 },
    wordPts:10,                       /* 단어 1개 보상 — Pathways 말하기 10P (v3.6.16부터 Reading Planet 쓰기는 RP_WRITE_PTS 20P) */
    momNote:"오늘도 끝까지 해내는 멋진 래현이!",
    points:0, earned:0, redeemed:0,
    history:[],
    missions: [],                       /* 미션은 엄마 다이어리에서 넣습니다(기본 지령 세트 없음, v3.4) */
    /* 🔧 v3.6.48 — 2026-12-19 류류님 "그냥 그 자료는 삭제해줭"(#70742):
       RP_UNIT04_2 · RP_UNIT03_1 · RP_UNIT03_2 (Unit 03-1 · 03-2 · 04-2)는 기본 단어 목록에서 제거.
       Pathways UNIT 7 · Reading Planet Unit 04-1 · Alaska · Race 만 남깁니다. */
    words: UNIT7.map(w=>mkWord(w,"pathways"))
             .concat(RP_UNIT04.map(w=>mkWord(w,"reading_planet")))
             .concat(RP_UNIT05_1.map(w=>mkWord(w,"reading_planet")))
             .concat(RP_UNIT05_2.map(w=>mkWord(w,"reading_planet"))),
    hp: {},
    /* Pathways 말하기 바퀴 — 이번 바퀴에 통과한 단어를 표시하고, 완주하면 다음 바퀴(20단어)로 돌립니다 */
    rounds: {pathways:{round:1, done:{}}},
    hanjaRound: {round:1, done:{}},
    /* v3.5 — 🌱 준6급 새 한자 75자 진도: 봄(seen)·통과(master)·틀림(wrong)·세트 보상(cardRewarded) */
    newHanja: {seen:{}, master:{}, wrong:{}, cardRewarded:{}},
    day: todayStr(), dayOk:0, dayNo:0, dayReview:0,
    sound:true,
    bgm:false,                        /* 🎵 v3.6.103 — 배경음(BGM)만 따로 켜기/끄기 · 기본 꺼짐 */
    pointRequests:[],                 /* 💌 포인트 신청 (아이가 보내고 엄마가 승인) */
    appeals:[],                       /* 🛡️ 항의 (녹음은 이 기기에만, 목록만 엄마와 공유) */
    /* v3.4.5 — 아이가 누른 💖 확인과 스와이프로 숨긴 편지를 서버에도 (다른 폰과 합집합) */
    kidSeen: {mom:[], req:[]},        /* mom: 확인한 엄마 포인트 id · req: "신청id\u0001status:award:say" */
    kidHide: {req:[], hist:[]},        /* req: 숨긴 편지(신청) id · hist: 숨긴 엄마 포인트 id */
    walletGifts: [],                   /* 👛 v3.6.17 — 1,000P마다(+100P)·10,000P마다(+500P) 축하 선물 (아이가 수령) */
    afRead: {day:"", at:"", txt:""},   /* 💬 v3.6.25 — 오늘의 한 마디를 읽은 날(하루 1회 +10P) */
    reqCancel: [],                     /* 🌿 v3.6.25 — 아이가 취소한 생활 루틴 신청 id (서버 합집합은 삭제를 몰라서 따로 기억) */
    /* 🛡️ v3.6.42 — 미션 즉시 완료: 서버가 마지막으로 확인해 준 미션 clearedAt (id → 값).
       이 값과 달라진 미션만 quest_kid_push 의 missions[].clearedAt 으로 올려, 엄마의 취소·리셋을 되돌리지 않습니다 */
    misAck: {},
    /* 👑🌟 v3.6.47 — 하루 한 번 보너스 선물상자를 받은 날(YYYY-MM-DD, 새벽 2시 경계 todayStr 기준) */
    questAllClearDate: "",             /* 👑 오늘의 퀘스트 올클리어 선물상자 (+50P)를 받은 날 */
    life10Date: "",                    /* 🌟 생활 루틴 10칸 달성 선물상자 (+30P)를 받은 날 */
    /* ⚔️ v3.6.49 — 장착 무기(0~9 단계 인덱스 · null 이면 현재 레벨 무기) · 한자 수정 오라 */
    equippedWeapon: null,
    crystalAura: "basic",
    /* 💎 v3.6.57 — 보너스 상자로 받은 수정(올클리어 +1 · 생활 10칸 +1) — "YYYY-MM-DD:종류" 키 모음 */
    crystalGifts: [],
    /* 🖼️ v3.6.65 — 💎 상점 로비 배경: 산 배경 목록(기본 altar 는 항상 포함) · 지금 장착한 배경 */
    ownedBgs: ["altar"],
    equippedBg: "altar",
    /* ✨ v3.6.66 — 💎 상점 회전 이펙트: 산 이펙트 목록(기본 star 는 항상 포함) · 지금 장착한 이펙트 */
    ownedFx: ["star"],
    equippedFx: "star",
    /* 🗣️ v3.6.81 — 💎 상점 목소리: 산 목소리 목록(기본 default 는 항상 포함) · 지금 장착한 목소리 */
    ownedVoices: ["default"],
    voiceId: "default",
    /* 🚀 v3.6.88 — 💎 상점 우주선 스킨: 산 우주선 목록(기본 default 래현 호 는 항상 포함) · 지금 장착한 우주선 */
    ownedShips: ["default"],
    shipId: "default",
    /* ⚔️ v3.6.67 — 무기 합성: 만든 합성 무기 목록(f1~f7) · 지금 장착한 합성 무기(id 또는 null) */
    ownedFusions: [],
    equippedFusion: null,
    /* ♻️ v3.6.69 — 합성으로 소모한 누적 수정(분해해도 환불 없음) · 합성 무기별 마지막 변경 로그 {id:{o:0|1,t:ms}} */
    fusSpent: 0,
    fusLog: {},
    /* ✨ v3.6.106 — 영구 소장(💎10): 합성해서 만든 무기(f1~f7)만 대상 · 분해해도 계속 장착할 수 있는 합성 무기 id 목록 */
    savedFusions: [],
    /* 💎 v3.6.73 — 회전 이펙트 실제 지불 수정 {id:가격} · 🎉 v3.6.73 뱃지 해금 시각 {뱃지id:ms} */
    fxPaid: {},
    badgeEarnedAt: {}
  };
}function hid(){ return "h" + Date.now().toString(36) + Math.random().toString(36).slice(2,7); }function migrate(st){
  st.v = 3;
  if(!Array.isArray(st.history)) st.history = [];
  st.history.forEach(h=>{ if(!h.id) h.id = hid(); });
  if(!Array.isArray(st.pointRequests)) st.pointRequests = [];
  if(!Array.isArray(st.appeals)) st.appeals = [];
  if(!Array.isArray(st.walletGifts)) st.walletGifts = [];   /* 👛 v3.6.17 축하 선물 */
  if(!Array.isArray(st.reqCancel)) st.reqCancel = [];      /* 🌿 v3.6.25 아이가 취소한 생활 신청 id */
  st.reqCancel = kidUniq(st.reqCancel).slice(-400);
  /* 🎁 v3.6.45 — 상자 기준점(chestLastK): 최초 1회 현재 천 단위로 잡아 지나간 과거 천 단위는 소급하지 않습니다.
     (포인트가 아직 0인 새 기기는 서버 사본·첫 포인트를 받을 때 checkWalletMilestones 가 기준점을 잡습니다) */
  if(!st.chestShown || typeof st.chestShown !== "object" || Array.isArray(st.chestShown)) st.chestShown = {};
  if(typeof st.chestLastK !== "number" || !isFinite(st.chestLastK) || st.chestLastK < 0){
    if((Number(st.points) || 0) >= CHEST_UNIT || (Array.isArray(st.history) && st.history.length > 0) || Number(st.earned) > 0){
      var _baseK = Math.floor(Math.max(0, Number(st.points) || 0) / CHEST_UNIT) * CHEST_UNIT;
      st.chestLastK = _baseK;
      /* v3.6.44 까지 소급 생성된 옛 미수령 선물은 정리(이미 받은 기록·기준점 위 기록만 남김) */
      if(Array.isArray(st.walletGifts)) st.walletGifts = st.walletGifts.filter(function(g){ return !!(g && (g.claimedAt || (Number(g.m) || 0) > _baseK)); });
    }
  }
  /* 🛡️ v3.6.42 — 미션 즉시 완료 확인값(서버가 마지막으로 준 clearedAt). 옛 저장값은 지금 값으로 채워 둡니다 */
  if(!st.misAck || typeof st.misAck !== "object" || Array.isArray(st.misAck)){
    st.misAck = {};
    (Array.isArray(st.missions) ? st.missions : []).forEach(function(m){ if(m && m.id) st.misAck[String(m.id)] = String(m.clearedAt || ""); });
  }
  /* 👑🌟 v3.6.47 — 보너스 선물상자를 받은 날(문자열 YYYY-MM-DD) — 옛 저장값에는 빈 문자열로 채움 */
  if(typeof st.questAllClearDate !== "string") st.questAllClearDate = "";
  if(typeof st.life10Date !== "string") st.life10Date = "";
  /* ⚔️ v3.6.49 → v3.6.103 — 장착 무기(0~19 또는 null) · 수정 오라(기본 오라) */
  if(!(typeof st.equippedWeapon === "number" && isFinite(st.equippedWeapon) && st.equippedWeapon >= 0 && st.equippedWeapon < WEAPON_TIERS && Math.floor(st.equippedWeapon) === st.equippedWeapon)) st.equippedWeapon = null;
  if(!st.crystalAura || !WEAPON_AURAS.some(function(a){ return a.id === st.crystalAura; })) st.crystalAura = "basic";
  /* 💎 v3.6.57 — 보너스 상자 수정 키("YYYY-MM-DD:allclear|life10") — 옛 저장값에는 빈 목록 */
  if(!Array.isArray(st.crystalGifts)) st.crystalGifts = [];
  st.crystalGifts = kidUniq(st.crystalGifts).slice(-4000);
  /* 🖼️ v3.6.65 — 상점 로비 배경: 산 배경 목록(항상 altar 포함 · 아는 id 만) · 장착 배경 */
  if(!Array.isArray(st.ownedBgs)) st.ownedBgs = ["altar"];
  st.ownedBgs = (function(a){
    var out = ["altar"];
    a.forEach(function(x){ x = String(x == null ? "" : x); if(out.indexOf(x) < 0 && LOBBY_BGS.some(function(b){ return b.id === x; })) out.push(x); });
    return out;
  })(st.ownedBgs);
  if(typeof st.equippedBg !== "string" || st.ownedBgs.indexOf(st.equippedBg) < 0) st.equippedBg = "altar";
  /* ✨ v3.6.66 — 상점 회전 이펙트: 산 이펙트 목록(항상 star 포함 · 아는 id 만) · 장착 이펙트 */
  if(!Array.isArray(st.ownedFx)) st.ownedFx = ["star"];
  st.ownedFx = (function(a){
    var out = ["star"];
    a.forEach(function(x){ x = String(x == null ? "" : x); if(out.indexOf(x) < 0 && LOBBY_FX.some(function(f){ return f.id === x; })) out.push(x); });
    return out;
  })(st.ownedFx);
  if(typeof st.equippedFx !== "string" || st.ownedFx.indexOf(st.equippedFx) < 0) st.equippedFx = "star";
  /* 🗣️ v3.6.81 — 상점 목소리: 산 목소리 목록(항상 default 포함 · 아는 id 만) · 장착 목소리 */
  if(!Array.isArray(st.ownedVoices)) st.ownedVoices = ["default"];
  st.ownedVoices = (function(a){
    var out = ["default"];
    a.forEach(function(x){ x = String(x == null ? "" : x); if(out.indexOf(x) < 0 && VOICE_PACKS.some(function(v){ return v.id === x; })) out.push(x); });
    return out;
  })(st.ownedVoices);
  if(typeof st.voiceId !== "string" || st.ownedVoices.indexOf(st.voiceId) < 0) st.voiceId = "default";
  /* 🚀 v3.6.88 — 상점 우주선 스킨: 산 우주선 목록(항상 default 포함 · 아는 id 만) · 장착 우주선 */
  if(!Array.isArray(st.ownedShips)) st.ownedShips = ["default"];
  st.ownedShips = (function(a){
    var out = ["default"];
    a.forEach(function(x){ x = String(x == null ? "" : x); if(out.indexOf(x) < 0 && SHIP_SKINS.some(function(s){ return s.id === x; })) out.push(x); });
    return out;
  })(st.ownedShips);
  if(typeof st.shipId !== "string" || st.ownedShips.indexOf(st.shipId) < 0) st.shipId = "default";
  /* 🚀 v3.6.103 — 우주선 격납고(넣기/꺼내기): 기본 false(보임) */
  if(typeof st.shipsHidden !== "boolean") st.shipsHidden = false;
  /* 🎵 v3.6.103 — 배경음만 따로 켜기/끄기: 기본 꺼짐(false) */
  if(typeof st.bgm !== "boolean") st.bgm = false;
  /* ⚔️ v3.6.67 — 무기 합성: 만든 합성 무기 목록(아는 id 만) · 장착 합성 무기(보유한 것만, 아니면 null) */
  if(!Array.isArray(st.ownedFusions)) st.ownedFusions = [];
  st.ownedFusions = (function(a){
    var out = [];
    a.forEach(function(x){ x = String(x == null ? "" : x); if(out.indexOf(x) < 0 && WEAPON_FUSIONS.some(function(f){ return f.id === x; })) out.push(x); });
    return out;
  })(st.ownedFusions);
  /* ✨ v3.6.106 — 영구 소장한 합성 무기 목록(아는 id 만 · 옛 저장값에는 빈 목록). v3.6.105 가 잠깐 넣었던
     기본 무기 소장(savedWeapons)은 더 이상 쓰지 않으므로 지웁니다 — 결제 차감은 savedFusions 기준만. */
  if(Array.isArray(st.savedFusions)) st.savedFusions = normSavedFusions(st.savedFusions); else st.savedFusions = [];
  try{ delete st.savedWeapons; }catch(e){}
  /* 장착 합성 무기는 보유하거나 영구 소장한 것만 유지 */
  if(typeof st.equippedFusion !== "string" || (st.ownedFusions.indexOf(st.equippedFusion) < 0 && st.savedFusions.indexOf(st.equippedFusion) < 0)) st.equippedFusion = null;
  /* ♻️ v3.6.69 — 합성 소모 수정 누적(fusSpent) · 합성 무기 로그(fusLog)
     옛 저장값(v3.6.67/68)은 fusSpent 가 없으니 보유 합성 무기 가격 합(보통 10 × 개수)으로 시작합니다. */
  if(typeof st.fusSpent !== "number" || !isFinite(st.fusSpent) || st.fusSpent < 0 || Math.floor(st.fusSpent) !== st.fusSpent) st.fusSpent = 0;
  (function(){
    var floor = 0;
    st.ownedFusions.forEach(function(id){ var f = weaponFusionOf(id); floor += Number(f && f.price) || 0; });
    if(st.fusSpent < floor) st.fusSpent = floor;
  })();
  if(!st.fusLog || typeof st.fusLog !== "object" || Array.isArray(st.fusLog)) st.fusLog = {};
  st.fusLog = (function(o){
    var out = {};
    Object.keys(o).forEach(function(id){
      var v = o[id];
      if(!weaponFusionOf(id) || !v || typeof v !== "object") return;
      var t = Number(v.t); if(!isFinite(t) || t < 0) t = 0;
      out[id] = {o: v.o ? 1 : 0, t: Math.floor(t)};
    });
    return out;
  })(st.fusLog);
  if(!st.afRead || typeof st.afRead !== "object") st.afRead = {day:"", at:"", txt:""};   /* 💬 v3.6.25 */
  /* 💎 v3.6.73 — 회전 이펙트 실제 지불 수정 {id:가격} — 아는 이펙트 · 0 이상의 숫자만 */
  if(!st.fxPaid || typeof st.fxPaid !== "object" || Array.isArray(st.fxPaid)) st.fxPaid = {};
  st.fxPaid = (function(o){
    var out = {};
    Object.keys(o).forEach(function(id){
      if(!LOBBY_FX.some(function(f){ return f.id === id; })) return;
      var n = fxPaidValid(o[id]);
      if(n !== null) out[id] = n;
    });
    return out;
  })(st.fxPaid);
  /* 🎉 v3.6.73 — 뱃지 해금 시각 {뱃지id:ms} — 아는 뱃지 id · 양수 시각만 */
  if(!st.badgeEarnedAt || typeof st.badgeEarnedAt !== "object" || Array.isArray(st.badgeEarnedAt)) st.badgeEarnedAt = {};
  st.badgeEarnedAt = (function(o){
    var out = {};
    Object.keys(o).forEach(function(id){
      if(typeof badgeIdKnown === "function" && !badgeIdKnown(id)) return;
      var t = Number(o[id]);
      if(isFinite(t) && t > 0) out[id] = Math.floor(t);
    });
    return out;
  })(st.badgeEarnedAt);
  if(!st.goal || typeof st.goal !== "object") st.goal = {title:"🏝️ 오키나와 포인트", target:300};
  /* 🔧 v3.6.48 — 엄마가 다이어리 단어장에서 지운 묶음·단어 톰스톤(goal.delUnits · goal.delWords)을 정리해 두고,
     삭제한 옛 자료(Unit 03-1 · 03-2 · 04-2)와 톰스톤 단어는 이 기기 저장소에서도 바로 지웁니다. */
  st.goal.delUnits = Array.isArray(st.goal.delUnits) ? st.goal.delUnits.map(function(x){ return String(x == null ? "" : x).trim(); }).filter(Boolean) : [];
  st.goal.delWords = Array.isArray(st.goal.delWords) ? st.goal.delWords.map(function(x){ return String(x == null ? "" : x).trim(); }).filter(Boolean) : [];
  if(!Array.isArray(st.words)) st.words = [];
  st.words.forEach(w=>{
    if(!w.id) w.id = uid();
    if(!w.book) w.book = "pathways";
    if(!w.unit){
      const src = String(w.src||"");
      const m = src.match(/unit\s*(\d+)/i);
      w.unit = m ? ("UNIT " + m[1]) : "";
    }
    if(w.spokeAt && !w.doneAt) w.doneAt = w.spokeAt;
  });
  /* v3.1 — 묶음 숨김(hiddenUnits)이 있으면 단어별 hidden 플래그로 옮깁니다 */
  if(Array.isArray(st.hiddenUnits) && st.hiddenUnits.length){
    st.words.forEach(function(w){
      if(st.hiddenUnits.indexOf(w.unit || "") >= 0) w.hidden = true;
    });
    delete st.hiddenUnits;
  }
  /* 🔧 v3.6.48 — 기존 기기 캐시에도 Unit 03-1 · 03-2 · 04-2(삭제한 자료) · 엄마가 지운 단어가 남아 있으면 지웁니다 */
  {
    const _tomb = deckTomb(st);
    st.words = st.words.filter(function(w){ return !deckUnitRetired(w) && !deckDeleted(w, _tomb); });
    st.words.forEach(w=>{ if(w.book === "reading_planet" && w.unit === "Unit 04 (Wonder Ears)") w.unit = "Unit 04-1 (Wonder Ears)"; });
    /* 이번에 받은 이 기기 단어 목록에 이미 있던 유닛만 기본 단어를 채웁니다(UNIT 7 · Unit 04-1).
       서버에 없는 유닛은 엄마가 지운 것 — 로컬 기본값으로 되살리지 않습니다.
       (새 기기·빈 저장소에서만 기본값 그대로 — 아래 preHadWords=false) */
    const _preHadWords = st.words.length > 0;
    const _preUnits = {};
    st.words.forEach(function(w){ _preUnits[deckKeyUnit(w)] = true; });
    function _canBuiltin(list, book){
      if(!list || !list.length) return false;
      const _u = list[0].unit || "";
      if(deckUnitDeleted(book, _u, _tomb)) return false;
      if(!_preHadWords) return true;
      return !!_preUnits[(book || "pathways") + "|" + String(_u).trim()];
    }
    if(_canBuiltin(UNIT7, "pathways")) mergeDeck(st, UNIT7, "pathways");
    if(_canBuiltin(RP_UNIT04, "reading_planet")) mergeDeck(st, RP_UNIT04, "reading_planet");
    /* v3.6.44 — Reading Planet Lesson 5 Unit 1(Alaska) · Unit 2(Race, 처음엔 숨김) 24단어.
       이미 서버 사본에 있는 단어는 mergeDeck 이 건너뛰므로 그 hidden 상태를 덮어쓰지 않습니다.
       v3.6.48 — 엄마가 지운 유닛·단어(톰스톤)면 mergeDeck 이 넣지 않습니다. */
    mergeDeck(st, RP_UNIT05_1, "reading_planet", "3.6.44");
    mergeDeck(st, RP_UNIT05_2, "reading_planet", "3.6.44");
  }
  tagDeck(st);
  return st;
}
/* ══════════ 👀 v3.6.77 — 구경(테스트) 모드 전용: 상점 전체 보유 + 구경용 미션 3개 ══════════
   · GUEST_MODE(test@raehyun.quest)에서만 동작합니다(실제 엄마 계정 · ?test=1 테스트 모드와 무관 · 서버 쓰기 0건).
   · 처음 구경 저장소를 채울 때(서버 사본을 받은 직후 · 🔄 초기화 뒤) 한 번만 세팅하고 S.guestFullDemo 표식을 남겨,
     그 뒤에는 지인이 바꾼 장착·미션 완료 상태를 그대로 이어갑니다.
   · 상점: 로비 배경 4종 · 회전 이펙트 8종 · 합성 무기 7종 전부 보유(fusLog o:1) · 장착 상태는 서버 사본(래현이 최근 장착) 그대로
   · 미션: 류류님 확정 3가지 — 리딩플래닛 숙제(⚔️ 영어 teal) · 받아쓰기 4급(🗡️ 학교 blue) · 영어학원 가기(🐦‍🔥 원정대 pink) · 모두 100 EXP 미완료 */
var GUEST_MISSIONS = [
  {id:"gmis1", title:"리딩플래닛 숙제", pts:100, color:"teal"},
  {id:"gmis2", title:"받아쓰기 4급",   pts:100, color:"blue"},
  {id:"gmis3", title:"영어학원 가기",   pts:100, color:"pink"}
];
function guestMissionSeed(){
  return GUEST_MISSIONS.map(function(m){
    return {id:m.id, title:m.title, pts:m.pts, color:m.color,
            openAt:null, cancelTs:null, clearedAt:null, pendingAt:null, pendingTs:null};
  });
}function guestFullSetup(st){
  if(typeof GUEST_MODE === "undefined" || !GUEST_MODE || TEST_MODE) return false;
  if(!st || typeof st !== "object" || st.guestFullDemo) return false;
  /* ① 상점 전체 보유 — 배경 · 회전 이펙트 · 합성 무기 */
  st.ownedBgs = LOBBY_BGS.map(function(b){ return b.id; });
  st.ownedFx = LOBBY_FX.map(function(f){ return f.id; });
  st.ownedVoices = VOICE_PACKS.map(function(v){ return v.id; });   /* 🗣️ v3.6.81 — 목소리 3종도 전부 보유 */
  st.ownedShips = SHIP_SKINS.map(function(s){ return s.id; });     /* 🚀 v3.6.88 — 우주선 스킨 4종도 전부 보유 */
  st.ownedFusions = WEAPON_FUSIONS.map(function(f){ return f.id; });
  var now = Date.now(), floor = 0, log = {};
  WEAPON_FUSIONS.forEach(function(f){
    log[f.id] = {o:1, t:now};                 /* ♻️ mergeFusState 와 같은 형식 — 보유(o:1) */
    floor += Number(f.price) || 0;
  });
  st.fusLog = log;
  st.fusSpent = Math.max(Math.max(0, Math.round(Number(st.fusSpent) || 0)), floor);
  if(typeof st.equippedBg !== "string" || st.ownedBgs.indexOf(st.equippedBg) < 0) st.equippedBg = "altar";
  if(typeof st.equippedFx !== "string" || st.ownedFx.indexOf(st.equippedFx) < 0) st.equippedFx = "star";
  if(typeof st.equippedFusion !== "string" || st.ownedFusions.indexOf(st.equippedFusion) < 0) st.equippedFusion = null;
  if(typeof st.voiceId !== "string" || st.ownedVoices.indexOf(st.voiceId) < 0) st.voiceId = "default";
  if(typeof st.shipId !== "string" || st.ownedShips.indexOf(st.shipId) < 0) st.shipId = "default";
  /* 🚀 v3.6.103 — 우주선 격납고(넣기/꺼내기): 기본 false(보임) */
  if(typeof st.shipsHidden !== "boolean") st.shipsHidden = false;   /* 🚀 v3.6.88 */
  if(!st.hanjaRound || typeof st.hanjaRound !== "object") st.hanjaRound = {round:1, done:{}};
  var old = (st.hanjaRound.shop && typeof st.hanjaRound.shop === "object") ? st.hanjaRound.shop : {};
  /* 서버 사본의 상점 미러에 있던 장착 상태(배경 · 이펙트 · 합성 무기 · 목소리)가 아직 안 채워졌으면 이어받습니다 */
  if(st.equippedBg === "altar" && old.eqBg && old.eqBg !== "altar" && st.ownedBgs.indexOf(old.eqBg) >= 0) st.equippedBg = old.eqBg;
  if(st.equippedFx === "star" && old.eqFx && old.eqFx !== "star" && st.ownedFx.indexOf(old.eqFx) >= 0) st.equippedFx = old.eqFx;
  if(!st.equippedFusion && old.eqFus && st.ownedFusions.indexOf(old.eqFus) >= 0) st.equippedFusion = old.eqFus;
  if(st.voiceId === "default" && old.eqVoice && old.eqVoice !== "default" && st.ownedVoices.indexOf(old.eqVoice) >= 0) st.voiceId = old.eqVoice;
  if(st.shipId === "default" && old.eqShip && old.eqShip !== "default" && st.ownedShips.indexOf(old.eqShip) >= 0) st.shipId = old.eqShip;   /* 🚀 v3.6.88 */
  st.hanjaRound.shop = {bgs: st.ownedBgs.slice(), eqBg: st.equippedBg, fxs: st.ownedFx.slice(), eqFx: st.equippedFx,
                        voices: st.ownedVoices.slice(), eqVoice: st.voiceId, ships: st.ownedShips.slice(), eqShip: st.shipId,
                        fus: st.ownedFusions.slice(), eqFus: st.equippedFusion || "", fusSpent: st.fusSpent,
                        fusLog: (function(){ var o = {}; Object.keys(log).forEach(function(k){ o[k] = {o:1, t:now}; }); return o; })(),
                        fxPaid: (old.fxPaid && typeof old.fxPaid === "object" && !Array.isArray(old.fxPaid)) ? old.fxPaid : {},
                        savedFusions: Array.isArray(st.savedFusions) ? st.savedFusions.slice() : []};   /* ✨ v3.6.106 영구 소장 합성 무기 목록 유지 */
  /* ② 구경용 미션 3개 — 종류별(영어 · 학교 · 원정대) 하나씩 · 모두 미완료 100 EXP */
  st.missions = guestMissionSeed();
  if(!st.goal || typeof st.goal !== "object") st.goal = {};
  var mc = {};
  GUEST_MISSIONS.forEach(function(m){ mc[m.id] = m.color; });
  st.goal.misColors = mc;
  /* 구경용 미션 3개를 다 완료했을 때 👑 올클리어 선물상자까지 체험할 수 있게 오늘 받은 날짜를 비웁니다(구경 저장소에만) */
  st.questAllClearDate = "";
  st.life10Date = "";
  st.guestFullDemo = 1;                      /* v3.6.77 구경 모드 세팅 완료 표식(서버로는 가지 않음) */
  return true;
}
function load(){
  let raw = null;
  try{ raw = localStorage.getItem(LS_KEY); }catch(e){}
  let st = null;
  if(raw){ try{ st = JSON.parse(raw); }catch(e){ st = null; } }
  if(!st || typeof st !== "object") st = defaultState();
  st.goal = Object.assign({title:"🏝️ 오키나와 포인트", target:300}, st.goal||{});
  st.wordPts = normWordPts(st.wordPts);
  if(typeof st.rpPts !== "undefined") delete st.rpPts;   /* v3.1.3: RP도 wordPts 하나로 (옛 5P 값은 지움) */
  if(typeof st.momNote !== "string") st.momNote = "오늘도 끝까지 해내는 멋진 래현이!";
  st.momNote = String(st.momNote||"").replace(/^💬\s*엄마의 한마디\s*:\s*/,"").trim();   /* v3: 접두어 없이 글만 */
  if(!st.goal.title || st.goal.title === "건담") st.goal.title = "🏝️ 오키나와 포인트";   // v1의 건담 목표는 오키나와로
  if(typeof st.points !== "number" || isNaN(st.points)) st.points = 0;
  if(!Array.isArray(st.history)) st.history = [];
  /* missions 는 빈 목록([])도 그대로 둡니다 — 엄마가 다이어리에서 다 지운 상태를 이 기기에서 되살리지 않도록 */
  if(!Array.isArray(st.missions)) st.missions = defaultState().missions;
  if(!st.hp || typeof st.hp !== "object") st.hp = {};
  if(!st.rounds || typeof st.rounds !== "object") st.rounds = {};
  if(!st.rounds.pathways || typeof st.rounds.pathways !== "object") st.rounds.pathways = {round:1, done:{}};
  if(typeof st.rounds.pathways.round !== "number" || st.rounds.pathways.round < 1) st.rounds.pathways.round = 1;
  if(!st.rounds.pathways.done || typeof st.rounds.pathways.done !== "object") st.rounds.pathways.done = {};
  if(!st.hanjaRound || typeof st.hanjaRound !== "object") st.hanjaRound = {round:1, done:{}};
  if(typeof st.hanjaRound.round !== "number" || st.hanjaRound.round < 1) st.hanjaRound.round = 1;
  if(!st.hanjaRound.done || typeof st.hanjaRound.done !== "object") st.hanjaRound.done = {};
  if(!st.newHanja || typeof st.newHanja !== "object") st.newHanja = {seen:{}, master:{}, wrong:{}, cardRewarded:{}};
  ["seen","master","wrong","cardRewarded","read","paid","quiz","lock","dia"].forEach(function(k){
    if(!st.newHanja[k] || typeof st.newHanja[k] !== "object") st.newHanja[k] = {};
  });
  /* v3.5/v3.6 — 서버가 hanjaRound.nh 로 실어 준 새 한자 진도도 이어받습니다
     (불리언은 합집합, 읽은 횟수·완주 횟수·잠금 시각은 큰 값) */
  if(st.hanjaRound.nh && typeof st.hanjaRound.nh === "object"){
    var _nhk = ["seen","master","wrong","cardRewarded","paid"];
    _nhk.forEach(function(k){
      var src = st.hanjaRound.nh[k];
      if(src && typeof src === "object") Object.keys(src).forEach(function(ch){ if(src[ch]) st.newHanja[k][ch] = true; });
    });
    ["read","quiz","lock","dia"].forEach(function(k){
      var src = st.hanjaRound.nh[k];
      if(src && typeof src === "object") Object.keys(src).forEach(function(ch){
        var v = Number(src[ch]) || 0, cur = Number(st.newHanja[k][ch]) || 0;
        if(v > cur) st.newHanja[k][ch] = v;
      });
    });
    Object.keys(st.newHanja.master).forEach(function(ch){ delete st.newHanja.wrong[ch]; });
  }
  if(st.day !== todayStr()){ st.day = todayStr(); st.dayOk = 0; st.dayNo = 0; st.dayReview = 0; }
  if(typeof st.earned !== "number") st.earned = st.history.reduce((a,h)=>h.delta>0?a+h.delta:a,0);
  SOUND = st.sound !== false;
  S = migrate(st);
  /* 🎉 v3.6.73 — 뱃지 해금 시각: 이 폰 미러(hanjaRound.bea)를 합친 뒤, 기록 없는 '이미 갖고 있던' 뱃지는
     옛 기준 시각으로 채워 팝업·24시간 반짝임이 지난 뱃지들에 튀지 않게 합니다 */
  try{ if(typeof badgeAdoptServer === "function") badgeAdoptServer(null); }catch(e){}
  try{ if(typeof badgeBaseline === "function") badgeBaseline(); }catch(e){}
  /* 👛 v3.6.17 — 이 폰에 남아 있던 축하 선물 상태(서버에 미러링해 둔 hanjaRound.wg 포함)를 합칩니다 */
  if(S.hanjaRound && Array.isArray(S.hanjaRound.wg)) walletMergeServer(S.hanjaRound.wg);
  equipAdoptLocal();                   /* ⚔️ v3.6.49 — 서버 미러(hanjaRound.eq)에서 장착 무기·오라 이어받기 */
  if(S.hanjaRound && S.hanjaRound.shop) shopAdoptServer({hanjaRound: S.hanjaRound});   /* 🖼️ v3.6.65 — 로컬 미러(hanjaRound.shop)에서 상점 배경 이어받기 */
  /* 👀 v3.6.77 — 구경 모드: 상점 전체 보유 + 구경용 미션 3개로 채웁니다. 저장소에 이미 있던 사본(서버 사본 · 이전 구경 저장소)에만
     바로 적어 두고, 저장소가 비어 첫 부팅 중일 때는 testInitFromServer 가 서버 사본을 받아 온 뒤의 load() 에서 적습니다. */
  if((typeof GUEST_MODE !== "undefined" && GUEST_MODE && !TEST_MODE) && guestFullSetup(S) && raw){
    try{ localStorage.setItem(LS_KEY, JSON.stringify(S)); }catch(e){}
  }
}/* 👛 v3.6.17 — 축하 선물 상태(S.walletGifts)를 서버가 그대로 저장하는 hanjaRound 에 미러링합니다.
   (quest_kid_push 는 hanjaRound 를 아이 값 그대로 저장하므로, DB 함수를 고치지 않아도
    다른 폰·새 폰에서 수령 기록이 살아납니다. newHanja → hanjaRound.nh 와 같은 방식) */
function walletMirror(){
  try{
    if(!S || !Array.isArray(S.walletGifts)) return;
    if(!S.hanjaRound || typeof S.hanjaRound !== "object") S.hanjaRound = {round:1, done:{}};
    S.hanjaRound.wg = S.walletGifts.map(function(g){
      return {id:g.id, m:g.m, amount:g.amount, at:g.at || null, claimedAt:g.claimedAt || null,
              dismissedAt:g.dismissedAt || null};
    });
  }catch(e){}
}/* v3.6.29 — 서버(quest_kid_push)가 정식 키로 받지 않는 값들을, 통째로 받아 주는 hanjaRound 에 실어 둡니다.
   nh(새 한자 진도) · wg(축하 선물) · af(오늘의 한 마디 읽음) · rc(아이 취소 목록) 네 가지.
   save() 와 부팅(nhBootPull) 끝에서 불러, 첫 push 부터 이 값들이 함께 올라가게 합니다. */
function mirrorExtras(){
  try{
    if(!S) return;
    if(!S.hanjaRound || typeof S.hanjaRound !== "object") S.hanjaRound = {round:1, done:{}};
    if(S.newHanja) S.hanjaRound.nh = S.newHanja;
    walletMirror();   /* 👛 v3.6.17 — 축하 선물 수령 기록도 서버로 */
    if(S.afRead && S.afRead.day) S.hanjaRound.af = {day:S.afRead.day, at:S.afRead.at||"", txt:String(S.afRead.txt||"").slice(0,120)};
    S.hanjaRound.rc = kidUniq(S.reqCancel || []).slice(-400);
    /* ⌨️ v3.6.38 — 타자 연습 기록(오늘 세트 수·최고 타수 · v3.6.50 누적 세트·단어·퍼펙트)도 hanjaRound 에 실어 다른 폰에서 이어받습니다 */
    if(S.typing && typeof S.typing === "object")
      S.hanjaRound.ty = {day:S.typing.day || "", sets:Number(S.typing.sets) || 0, best:Number(S.typing.best) || 0,
                         mode:(S.typing.mode === "en" ? "en" : "ko"),
                         ts:Number(S.typing.ts) || 0, tw:Number(S.typing.tw) || 0, pf:Number(S.typing.pf) || 0};
    /* 👑🌟 v3.6.47 — 보너스 선물상자 받은 날도 hanjaRound 에 실어 다른 폰에서 이어받습니다 */
    S.hanjaRound.qa = String(S.questAllClearDate || "");
    S.hanjaRound.l10 = String(S.life10Date || "");
    /* 🚀 v3.6.103 — 우주선 격납고 상태(넣기=true)도 다른 폰에서 이어받도록 hanjaRound.sh 로 미러 */
    S.hanjaRound.sh = !!(S && S.shipsHidden === true);
    /* ⚔️ v3.6.49 — 장착 무기·수정 오라도 hanjaRound 에 실어 다른 폰에서 이어받습니다 */
    S.hanjaRound.eq = {w:(typeof S.equippedWeapon === "number" ? S.equippedWeapon : null), a:String(S.crystalAura || "basic")};
    /* 💎 v3.6.57 — 상자 보너스 수정 기록도 hanjaRound 에 실어 다른 폰에서 이어받습니다 */
    S.hanjaRound.cg = crystalGiftKeys().slice(-4000);
    /* 🖼️ v3.6.65 — 상점에서 산 로비 배경 목록·장착 배경도 hanjaRound 에 실어 다른 폰·태블릿에서 이어받습니다
       ✨ v3.6.66 — 회전 이펙트 목록(fxs)·장착 이펙트(eqFx)도 함께 미러링
       ⚔️ v3.6.67 — 합성 무기 목록(fus)·장착 합성 무기(eqFus)도 함께 미러링
       ♻️ v3.6.69 — 합성 소모 누적 수정(fusSpent) · 합성 무기별 마지막 변경 로그(fusLog: 최신 변경이 이김 — 분해가 되살아나지 않음)
       ✨ v3.6.106 — 영구 소장 합성 무기 목록(savedFusions)도 함께 미러링(최상위 S.savedFusions 와 같은 목록) */
    S.savedFusions = savedFusionList().slice();
    S.hanjaRound.shop = {bgs: ownedBgList().slice(), eqBg: equippedBgId(), fxs: ownedFxList().slice(), eqFx: equippedFxId(), voices: ownedVoiceList().slice(), eqVoice: equippedVoiceId(), ships: ownedShipList().slice(), eqShip: equippedShipId(), fus: ownedFusionList().slice(), eqFus: equippedFusionId() || "", fusSpent: fusionSpentCrystals(), fusLog: fusionLogCopy(), fxPaid: fxPaidCopy(), savedFusions: savedFusionList().slice()};
    /* 🎉 v3.6.73 — 뱃지 해금 시각도 hanjaRound.bea 로 미러링해 다른 폰·태블릿에서 이어받습니다 */
    if(typeof badgeEarnedCopy === "function") S.hanjaRound.bea = badgeEarnedCopy();
    /* 🎉 v3.6.83 — 뱃지 NEW 확인 시각(badgeSeenCut)도 hanjaRound.bsn 으로 미러링 */
    S.hanjaRound.bsn = Number(S.badgeSeenCut) || 0;
  }catch(e){}
}function save(){
  /* 🎉 v3.6.73 — 상태가 바뀔 때마다 새로 해금된 뱃지를 확인해 시각을 적고 축하 팝업을 띄웁니다(저장 전에!)
     → 한 번의 save() 로 badgeEarnedAt·hanjaRound.bea 가 함께 저장·동기화됩니다 */
  try{ if(typeof badgeCheckUnlocks === "function") badgeCheckUnlocks(); }catch(e){}
  /* v3.5 — 🌱 새 한자 진도는 S.newHanja 에 저장하고, 서버가 그대로 받아 주는 hanjaRound 에도 같은 값을 실어 둡니다.
     (quest_kid_push 는 hanjaRound 를 아이 값 그대로 저장하므로, 아직 newHanja 병합 SQL 을 넣지 않은 DB 에서도
      다른 폰에서 도감이 그대로 살아납니다. setup.sql 에 newHanja 합집합을 넣으면 그쪽이 정식 경로입니다.)
     💬 v3.6.25 — 오늘의 한 마디 읽음·생활 취소 기록도 같은 자리에. (v3.6.29 — mirrorExtras 로 모음) */
  mirrorExtras();
  try{ localStorage.setItem(LS_KEY, JSON.stringify(S)); }catch(e){ console.warn("저장 실패", e); }
  SYNC.saves = (SYNC.saves || 0) + 1;    /* v3.6.22 — push 가 이 값을 확인해 dirty 를 내립니다 */
  SYNC.dirty = true;
  syncSoon(); }
/* ── 화면 전환 + 뒤로가기 ───────────────── */
function showView(view, push){
  if(view !== "request") rqMicAbort();     /* v3.6.16 — 편지함을 떠나면 듣던 말을 끊습니다 */
  /* v3.6.26 — 화면 사이 이동은 **기록을 쌓지 않고 지금 칸을 바꿉니다**(replaceState).
     그래서 기록은 늘 [홈 바닥][지금 화면] 두 칸이고, ←·✕ 를 여러 번 눌러도 칸이 쌓이지 않습니다.
     (v3.6.25 까지는 화면마다 한 칸씩 쌓아, ← 가 history.back() 으로 그 칸을 되돌렸습니다.) */
  if(push && view !== VIEW && (MODAL_PUSH || MODAL_TIMER)){
    /* 팝업을 닫고 바로 화면을 옮기는 길 — 팝업 칸 정리를 그만두고 지금 칸을 이 화면 칸으로 쓴다 */
    modalFlush();
  }
  const themed = (view === "path" || view === "rp" || view === "hanja" || view === "typing");
  VIEW = view;
  document.body.classList.toggle("lobby-mode", view === "home");   /* 🎮 v3.6.49 — 홈은 트로피 로드 로비(다크)로 */
  document.body.classList.toggle("mail-mode", view === "request");   /* 📜 v3.6.50 — 전령함은 다크 판타지 양피지 테마 */
  document.body.classList.toggle("missions-mode", view === "missions");   /* 🌌 v3.6.56 — 오늘의 미션은 다크 네온 RPG 테마 */
  /* 보던 화면을 이 폰에 적어 두고 주소에도 남긴다 — 새로고침해도 그 화면 그대로 (v3.4.4) */
  rqSaveView(view);
  try{
    var _prev = history.state || null;
    var keep = {view:view, rq:1};
    if(_prev && _prev.view === view && _prev.hj) keep.hj = _prev.hj;
    if(push && view !== "home" && !(_prev && _prev.view === view && !_prev.modal)){
      /* 🧭 v3.6.90 — 화면을 열 때는 기록을 한 칸 **쌓는다**(pushState). 이 pushState 는 탭(사용자 제스처) 안에서
         일어나므로 안드로이드 크롬이 뒤로가기에서 이 칸을 건너뛰지 않습니다(History Manipulation Intervention).
         v3.6.26 은 replaceState 만 써서, 부팅 때 제스처 없이 쌓인 칸이 그대로 미션 화면이 되어
         폰 뒤로가기가 앱을 닫았습니다. 같은 화면이 이미 적혀 있으면 겹쳐 쌓지 않습니다.
         ✍️ v3.6.106 — 이 칸이 '사용자 제스처 안에서 쌓인 칸' 임을 g:1 로 적어 둡니다(ensureBackGuard 가 봄). */
      keep.g = (typeof navigator !== "undefined" && navigator.userActivation) ? (navigator.userActivation.isActive ? 1 : 0) : 1;
      history.pushState(keep, "", "#" + view);
    }else if(_prev && _prev.rq && _prev.view === view && !_prev.modal && !_prev.hj && (_prev.g || _prev.base)){
      /* ✍️ v3.6.106 — popstate 안에서 replaceState 를 다시 하면 제스처 표시(g:1)·바닥 표시가 사라져
         다음 탭의 ensureBackGuard 가 기록을 한 칸 더 만들게 됩니다. 이미 같은 모양의 칸이면 그대로 둡니다. */
    }else{
      if(_prev && _prev.base) keep.base = 1;      /* v3.6.26 — 앱의 바닥 칸은 바닥으로 남긴다 */
      if(_prev && _prev.g && _prev.view === view) keep.g = 1;
      history.replaceState(keep, "", "#" + view);
    }
  }catch(e){}
  $("#brandname").textContent = "래현 퀘스트";
  $$(".pane").forEach(p=>{ p.hidden = p.id !== "pane-" + view; });
  $("#backBtn").hidden = (view === "home") || themed;
  if(themed) openStudy(view); else closeStudy();
  window.scrollTo(0,0);
  if(view === "home") renderHome();
  if(view === "missions") renderMissions();
  if(view === "request") renderRequestPane();
  updateBadge();
  updateHeaderSub();
  /* 💎 v3.6.86 — 앱 시작·로비 진입 시 💎×3 요일 이벤트 안내 팝업 자동 표시를 끔 (포탈·학습 화면의 💎×3 배지만 유지) */
}function go(view){ showView(view, true); }/* 팝업 닫기 — 기록에 팝업 상태가 쌓여 있으면 함께 정리한다(뒤로가기와 같은 길) */
function modalBackOr(fn){
  /* v3.6.19 — 예전에는 history.back() 만 하고 popstate 에서 닫아, 팝업을 열고 닫을 때마다
     기록이 한 칸씩 쌓였습니다. 이제는 **바로 닫고**(close 함수가 기록 한 칸을 정리) 즉시 반응합니다. */
  fn();
}/* 학습 화면 ✕ — **한 번에** 빠져나갑니다 (v3.6.19)
   · 새 한자 카드·20문제 퀴즈 → 새 한자 홈, 그다음 ✕ 한 번이면 메인 홈
   · 한자 고르기/쓰기 → 입장 화면, 그다음 ✕ 한 번이면 메인 홈
   · 그 밖(Pathways·RP·편지함 등) → 바로 홈 */
function studyBack(){
  const open = $("#study") && !$("#study").hidden;
  if(!open){ backHome(); return; }
  if(VIEW === "hanja" && HJ.tab === "new" && (HJ.mode === "newcard" || HJ.mode === "newquiz")){
    HJ.mode = "gate"; HJ.tab = "new"; HJ.peek = false;
    HJ.c = null; HJ.picked = null; HJ.inp = "";
    ST.q++;
    renderStudy();
    return;
  }
  if(VIEW === "hanja" && (HJ.mode === "pick" || HJ.mode === "write")
     && history.state && history.state.hj){ try{ history.back(); return; }catch(e){} }
  backHome();   /* 🧭 v3.6.90 — 화면을 열며 쌓은 칸이면 그 한 칸을 되돌려 홈으로(기록이 쌓이지 않는다) */
}/* 앱 안 ← 버튼 · 학습 화면 밖으로 — **기록을 되돌리지 않고 바로 홈** (v3.6.26)
   v3.6.25 까지는 history.state.view 가 홈이 아니면 history.back() 으로 돌아갔는데,
   안드로이드 크롬은 **손대기 전에 쌓인 칸을 뒤로가기에서 건너뛰기** 때문에(History Manipulation
   Intervention) 그 한 번이 앱을 닫아 버렸습니다(류류님 "여기에서 뒤로 가면 자꾸 꺼져", #58505).
   🧭 v3.6.90 — 이제 화면은 열 때 탭 제스처 안에서 pushState 로 한 칸 쌓고(showView),
   ← 는 그 쌓은 칸이 있으면 history.back() 으로 **그 한 칸만** 되돌립니다(겹침 방지 플래그 HOME_CLOSING).
   쌓은 칸이 없으면 그대로 화면만 홈으로 바꿉니다. */
var HOME_CLOSING = false;               /* ← 로 history.back() 한 칸을 되돌리는 중 — 연달아 눌러도 한 번만 */
function backHome(){
  if(closeTopOverlay()) return;             /* 팝업이 있었으면 팝업만 닫는다 */
  if(HOME_CLOSING) return;                  /* 두 번 눌러도 두 칸이 빠지지 않게 */
  try{
    var st = history.state;
    if(st && st.rq && st.view === VIEW && !st.base && !st.modal && !st.hj){
      HOME_CLOSING = true;
      history.back();
      return;
    }
  }catch(e){}
  showView("home", false);
}/* 열려 있는 팝업이 있으면 뒤로가기로 닫는다 */
function closeTopOverlay(){
  if($("#sheet") && !$("#sheet").hidden){ closeSheet(); return true; }
  if($("#nhCryPop") && !$("#nhCryPop").hidden){ if(typeof nhCryPopClose === "function") nhCryPopClose(); return true; }   /* 🌱 v3.6.86 한자 수정 보상 안내 팝업 */
  if($("#weekEvPop") && !$("#weekEvPop").hidden){ weekEventPopClose(); return true; }   /* 💎 v3.6.75 요일 이벤트 팝업 */
  if($("#badgeCelebPop") && !$("#badgeCelebPop").hidden){ badgeCelebClose(); return true; }   /* 🎉 v3.6.73 새 뱃지 축하 팝업 */
  if($("#badgeCert") && !$("#badgeCert").hidden){ closeBadgeCert(); return true; }   /* 🖨️ v3.6.50 상장 */
  if($("#badgePop") && !$("#badgePop").hidden){ closeBadges(); return true; }   /* 🏅 v3.6.50 뱃지 도감 */
  if($("#fusionPop") && !$("#fusionPop").hidden){ closeFusion(); return true; }   /* ⚔️ v3.6.67 무기 합성 (무기고 위에 뜸) */
  if($("#shopPop") && !$("#shopPop").hidden){ closeShop(); return true; }   /* 🖼️ v3.6.65 상점 */
  if($("#armoryPop") && !$("#armoryPop").hidden){ closeArmory(); return true; }   /* ⚔️ v3.6.49 무기고 */
  if($("#quiz") && !$("#quiz").hidden){ closeQuiz(); return true; }
  if($("#speak") && !$("#speak").hidden){ closeSpeak(); return true; }
  if($("#typer") && !$("#typer").hidden){ closeTyping(); return true; }   /* v3.6.22 — ✍️ 쓰기 팝업도 */
  return false;
}var BACKNOOP = 0;          /* 첫 칸에서 뒤로가기를 누른 시각 — 2.5초 안에 또 누르면 나간다 */
/* ✍️ v3.6.106 — 상시 제스처 가드(ensureBackGuard). 류류님 "아직도 퀘스트 화면에서 뒤로가기하면 꺼져"(4번째)
   안드로이드 크롬은 **사용자 제스처 없이** 만들어진 기록 칸을 뒤로가기에서 통째로 건너뛰고(History
   Manipulation Intervention), 건너뛸 칸밖에 없으면 앱 밖으로 나가 버립니다. v3.6.26 의 navSeedHome 은
   첫 손짓에 한 번만 돌았고, popstate 안의 navPushHome() 은 제스처가 없어 또 건너뛰어졌습니다.
   → 이제는 문서 어디를 누르든(pointerdown·touchstart·keydown 캡처) 그 **제스처 안에서**
     기록 꼭대기를 "바닥 칸(base:1) 바로 위 + 지금 화면 칸(g:1)" 모양으로 맞춰 둡니다.
     그래야 폰 뒤로가기가 항상 앱 안의 바닥 칸에 닿고(→ 홈 또는 "한 번 더" 안내), 앱이 꺼지지 않습니다. */
function ensureBackGuard(){
  try{
    if(typeof history === "undefined" || !history.pushState) return;
    if(overlayOpen() || MODAL_PUSH || MODAL_TIMER) return;   /* 팝업이 떠 있으면 팝업 칸을 건드리지 않는다 */
    var st = history.state;
    if(st && (st.modal || st.hj)) return;                    /* 팝업 칸·한자 하위 칸도 그대로 */
    if(st && st.rq && !st.base && st.view === VIEW && st.g) return;   /* 이미 제스처로 쌓은 지금 화면 칸 */
    if(st && st.rq && st.base){
      /* 바닥 칸 위 — 지금 화면 칸을 이 제스처 안에서 새로 쌓는다 */
      history.pushState({view: VIEW, rq:1, g:1}, "", "#" + VIEW);
      return;
    }
    /* 지금 칸이 제스처 없이 적힌 칸(부팅 직후 등)이거나 화면과 어긋났을 때:
       이 칸을 바닥 칸으로 바꾸고, 그 위에 지금 화면 칸을 제스처 안에서 새로 쌓는다 */
    history.replaceState({view:"home", base:1, rq:1}, "", "#home");
    history.pushState({view: VIEW, rq:1, g:1}, "", "#" + VIEW);
  }catch(e){}
}
(function(){
  try{
    if(typeof document === "undefined" || typeof history === "undefined" || !history.pushState) return;
    document.addEventListener("pointerdown", ensureBackGuard, true);
    document.addEventListener("touchstart", ensureBackGuard, true);
    document.addEventListener("keydown", ensureBackGuard, true);
  }catch(e){}
})();
window.addEventListener("popstate", function(e){
  /* v3.6.26 — 뒤로가기 한 번 = 한 칸.
     ① 우리가 정리한 칸이면 아무 것도 하지 않음 ② 팝업이 떠 있으면 팝업만 닫기(화면 그대로)
     ③ 학습 하위 화면이면 그 위 화면 ④ 바닥 칸·모르는 칸이면 **홈**으로(앱은 꺼지지 않는다)
     ⑤ 그 밖에는 화면 하나 뒤로. */
  if(POP_SELF){ POP_SELF = false; return; }
  HOME_CLOSING = false;                      /* 🧭 v3.6.90 — ← 로 되돌린 칸에 도착(또는 어떤 뒤로가기든) 잠금 해제 */
  if(overlayOpen()){                         /* 이 칸은 방금 뒤로가기로 사라졌다 — 겹친 팝업은 하나씩만 닫는다 */
    if(MODAL_PUSH > 0) MODAL_PUSH -= 1;
    MODAL_POP_CLOSING = true;
    try{ closeTopOverlay(); } finally { MODAL_POP_CLOSING = false; }
    return;
  }
  var st = e.state || null;
  var v = (st && st.view) || "home";
  if(st && st.base){
    /* 앱의 바닥 칸 — 어떤 화면이 적혀 있든 홈으로.
       ✍️ v3.6.106 — 여기서 pushState(navPushHome) 하지 않습니다: popstate 안의 pushState 는 제스처가 없어
       안드로이드 크롬이 다음 뒤로가기에서 그대로 건너뛰고 앱이 꺼졌습니다.
       가드 칸 다시 깔기는 다음 탭 때 ensureBackGuard 가 제스처 안에서 맡습니다. */
    if(VIEW !== "home"){ BACKNOOP = 0; showView("home", false); return; }
    var nowT = Date.now();
    if(BACKNOOP && nowT - BACKNOOP < 2500){ BACKNOOP = 0; try{ history.back(); }catch(x){} return; }
    BACKNOOP = nowT;
    toast("한 번 더 누르면 앱을 닫아요");
    return;
  }
  if(!st){
    /* 우리 칸이 아닌 자리로 돌아왔을 때 — 화면은 살아 있으니 홈으로 둔다(가드는 다음 탭에서) */
    BACKNOOP = 0; showView("home", false); return;
  }
  if(v === "hanja"){
    /* 입장 화면 → 고르기/쓰기 사이의 뒤로가기 (v3.2) */
    var m = (e.state && e.state.hj) || "gate";
    if(VIEW === "hanja" && HJ.mode === m && HJ.c === null && HJ.picked === null) return;
    showView("hanja", false);
    HJ.mode = m; HJ.c = null; HJ.picked = null; HJ.inp = "";
    renderStudy();
    return;
  }
  if(v === VIEW) return;    /* 같은 화면 — 그대로 */
  BACKNOOP = 0;
  showView(v, false);
});/* ✍️ 훈음 쓰기 — 엔터로 확인 */
document.addEventListener("keydown", function(e){
  if(e.key !== "Enter") return;
  var t = e.target;
  if(t && t.id === "hjwIn"){ e.preventDefault(); hjwCheck(); }
  if(t && t.id === "nhwIn"){ e.preventDefault(); nhwCheck(); }   /* v3.6.15 — 새 한자 카드 글자로 쓰기 */
});
/* ── 포인트 ─────────────────────────── */
/* 단어 1개당 보상 — 엄마 모드 🎯 설정에서 1~100P로 바꿀 수 있습니다 */
function normWordPts(v){
  const n = Math.round(Number(v));
  return (isFinite(n) && n >= 1 && n <= 100) ? n : 10;
}function wordPts(){ return normWordPts(S && S.wordPts); }function hintPts(){ return Math.max(1, Math.round(wordPts()/2)); }   /* 힌트를 보면 절반 *//* 화목 Reading Planet(단어 쓰기) — v3.6.16 (류류님 사진: 10P→20P) — Pathways 말하기는 그대로 wordPts() 10P
   (v3.1.3 · 2026-12-08 류류님: "단어쓰기구나 10p로 하자" · 말로 맞히면 3P)
   v3.6.14 (류류님 "힌트안나와도 될거같어..") — 자동 힌트를 없애고 **힌트·감점 없이** 기본 점수 그대로
   v3.6.16 (류류님) — 쓰기 10P→**20P** · 말로 맞히기 3P→**5P** (Pathways 10P 는 그대로) */
const RP_WRITE_PTS = 20;function rpPts(){ return RP_WRITE_PTS; }function rpHintPts(){ return Math.max(1, Math.round(RP_WRITE_PTS*0.8)); }   /* 힌트를 보면 80% (20P→16P) */function fmtP(n){ return Math.round(Number(n) || 0).toLocaleString("ko-KR"); }   /* 100,000P 처럼 *//* 포인트 내역에 어느 책·묶음·세트에서 받았는지 남깁니다 — 🎤 Pathways (UNIT 7 · A세트) · Be Called */
function wordScopeLabel(w){
  if(!w) return "";
  const book = w.book || "pathways";
  const name = book === "pathways" ? "Pathways" : "Reading Planet";
  const unit = String(w.unit || "").replace(/\s*\(.*\)\s*$/, "").trim();
  let set = "";
  if(book === "pathways"){
    const base = unit ? bookWords("pathways").filter(x=>(x.unit || "") === (w.unit || "")) : bookWords("pathways");
    const idx = base.findIndex(x=>x.id === w.id);
    if(base.length > 10 && idx >= 0) set = (idx < 10 ? " · A세트" : " · B세트");
  }
  const inner = unit ? (unit + set) : (set ? set.replace(/^ · /, "") : "묶음 없음");
  return name + " (" + inner + ")";
}function addPoints(delta, label, opts){
  if(!delta) return;
  S.points = Math.max(0, Math.round(S.points + delta));
  if(delta > 0) S.earned = (S.earned||0) + delta;
  S.history.unshift({id:(opts && opts.id) ? String(opts.id) : hid(), at:new Date().toISOString(), delta:Math.round(delta), label:label});
  if(S.history.length > 400) S.history.length = 400;
  save();
  renderGauge();
  if(opts && opts.fly) flyPoints(delta, opts.fly);
  checkWalletMilestones();   /* 👛 v3.6.17 — 1,000P·10,000P를 넘으면 편지함에 축하 선물 */
}
/* ══════════ 🎉 한 세트/유닛 완주 보너스 +30P (v3.6.14 · 류류님)
   "a세트나 b세트 완료하면 축하포인트 30p주랑. 그럼 그 포인트기록으로 세트 완료도 알 수 있겠어"
   · Pathways(A/B/전체·유닛) · Reading Planet(유닛/전체) — 한 바퀴를 다 채운 그 순간에 지급합니다.
   · 같은 세트는 **하루 한 번**만: 화면을 다시 그리거나(새로고침·재입장) 세트 리셋 뒤 다시 돌려도
     같은 날 또 나가지 않습니다(포인트 내역으로 세트 완료를 알 수 있게 남기는 것이 목적).
   · 포인트 내역 라벨 예: `🎉 Pathways A세트 완료 보너스 +30P` · `🎉 Reading Unit 04-1 완료 보너스 +30P` */
const SET_BONUS_PTS = 30;function bonusDay(){
  const d = new Date(Date.now() + 7 * 3600 * 1000);            /* 퀘스트 하루 날짜(새벽 2시 경계) */
  return d.toISOString().slice(0, 10);
}function setBonusDone(key){
  const b = (S.setBonus && typeof S.setBonus === "object") ? S.setBonus[key] : null;
  return !!(b && b.day === bonusDay());
}function setBonusAward(key, name, cry){
  if(!key || !name || setBonusDone(key)) return 0;
  if(!S.setBonus || typeof S.setBonus !== "object") S.setBonus = {};
  S.setBonus[key] = {day:bonusDay(), at:new Date().toISOString()};
  addPoints(SET_BONUS_PTS, "🎉 " + name + " 완료 보너스 +" + SET_BONUS_PTS + " EXP");
  /* 💎 v3.6.64 — 이번 완주로 받은 수정 개수를 축하 배너 부제에도 보여 줍니다 (v3.6.75 — 요일 이벤트 +3개) */
  bigCelebrate("🎉 " + name + " 완료!", "축하 보너스 +" + SET_BONUS_PTS + " EXP" + (cry ? " · 💎 수정 +" + crystalAwardN(cry) + "개" : "") + " · 포인트 내역에 남았어", null, false, "en");
  burst(22, ["🎉","🎊","⭐","✨"]);
  praisePop(praiseNext("big"), name + " 완주!");   /* 🌟 v3.6.17 — 세트 완주 칭찬 팝업 */
  return SET_BONUS_PTS;
}function pathSetName(sc){
  if(!sc) return "Pathways";
  if(sc.set === "A") return "Pathways A세트";
  if(sc.set === "B") return "Pathways B세트";
  if(sc.f && sc.f !== "all") return "Pathways " + fcShort(sc.f);
  return "Pathways 전체";
}function rpSetName(sc){
  if(!sc) return "Reading";
  return "Reading " + (sc.unit === "all" ? "전체" : fcShort(sc.unit));
}
/* 🌟 칭찬 말 팝업 (v3.6.17 · 류류님 "뭐 하고 나면 잘했다고 칭찬하는 말도 팝업으로 띄워 줘")
   · 토스트보다 크고 반짝이지만 화면 조작을 막지 않습니다(2.4초 뒤 저절로 닫힘 · 팝업을 톡 누르면 바로 닫힘) */
var PRAISE_WORDS = [
  "우와, 끝까지 해낸 래현이 최고!",
  "스스로 해내니까 더 멋지다!",
  "오늘도 해냈어! 엄마가 다 봤어 👀",
  "끈기 대장 래현이! 멋져!",
  "이렇게 하나씩 크는 거야 🌱",
  "와! 진짜 멋있다! 계속 가 보자!",
  "래현이의 노력이 반짝반짝 빛나!",
  "집중해서 해내는 모습, 정말 좋아!",
  "엄지 척! 👍 오늘의 래현이!",
  "해내는 기분, 최고지? 😆",
  "스스로 해낸 게 진짜 멋져!",
  "집중하는 모습 최고였어!",
  "꾸준히 하는 래현이, 정말 대견해!",
  "한 걸음씩 실력이 쑥쑥 크고 있어!",
  "포기하지 않고 끝까지 해냈네!",
  "어려운 것도 척척! 정말 장해!",
  "래현이 덕분에 엄마도 기뻐 💖",
  "오늘의 래현이, 정말 자랑스러워!",
  "스스로 생각해서 해내다니 대단해!",
  "집중력이 반짝! 오늘 최고의 순간이야!",
  "쉬지 않고 해내는 힘이 있어 💪",
  "래현이는 할 수 있는 아이야! 엄마는 믿어!",
  "하나 더 해낼 때마다 더 멋져져!",
  "천천히 해도 괜찮아, 지금 잘 가고 있어!",
  "스스로 칭찬할 줄 아는 래현이, 최고!",
  "래현이의 하루가 빛나고 있어 ✨",
  "이 노력은 절대로 사라지지 않아!"
];var PRAISE_BIG = [
  "우와! 한 세트를 다 끝냈어! 최고! 🎉",
  "끝까지 포기하지 않은 래현이, 정말 대단해!",
  "이만큼 해냈어! 스스로도 뿌듯하지? ✨",
  "완주! 래현이 진짜 장하다! 👏",
  "노력이 반짝! 다음 세트도 할 수 있어! 💪",
  "와! 이걸 다 해내다니 자랑스러워!",
  "꾸준함이 이렇게 큰 힘이 되는구나!",
  "오늘의 완주, 엄마가 꼭 기억할게 💖",
  "실력이 눈에 보여! 다음엔 더 잘할 거야 🚀",
  "한 세트 완주! 스스로 박수 짝짝짝 👏",
  "이 기세로 쭉 가 보자! 응원해! 🌟",
  "끝까지 해내는 래현이, 정말 믿음직스러워!"
];/* 🌟 v3.6.21 — 학습·미션을 해냈을 때 짧게 건네는 칭찬·응원 한 마디(토스트) */
var CHEER_WORDS = [
  "잘했어! 오늘도 반짝 ✨",
  "정확해! 최고야! 👍",
  "스스로 해냈네! 멋져!",
  "집중력 최고! 👏",
  "한 걸음 더! 💪",
  "포기하지 않는 게 제일 멋져!",
  "이 실력이면 다음도 문제없어!",
  "꾸준히 하는 래현이가 진짜 대단해!",
  "와! 소리 지를 만큼 잘했어 😆",
  "엄마가 다 봤어! 👀",
  "오늘의 래현이 최고!",
  "쑥쑥 크고 있어 🌱",
  "하나씩 쌓이는 중! ✨",
  "이건 진짜 멋진 걸! 💖",
  "실력이 반짝반짝!",
  "끝까지 해내는 힘, 대단해!",
  "래현이라서 할 수 있었어!",
  "정말 장해! 계속 가자!",
  "어려운 것도 해냈네! 👏",
  "스스로 칭찬받을 만했어!",
  "오늘도 최선을 다했구나 💛",
  "이 기세로 쭉! 🚀",
  "믿음직스러운 래현이!",
  "멋진 하루를 만들고 있어 ✨"
];/* 홈 화면(#brandsub)의 다정한 응원 문구 — 날짜·시각으로 고르므로 화면을 다시 그려도 같은 줄 */
var ENCOURAGE = {
  none: ["오늘도 반가워, 래현이! 🌱", "오늘은 뭐 하고 놀까? 😄", "천천히 해도 괜찮아 💛",
         "오늘도 미션 클리어!", "래현이의 하루를 응원해! 🌟"],
  todo: ["오늘도 미션 클리어!", "래현이라면 할 수 있어! 💪", "한 걸음씩 가 보자 🌟",
         "엄마가 응원하고 있어! 💖", "오늘도 멋진 하루 만들자!"],
  done: ["정말 대견해!", "오늘 최고였어! 👏", "엄마가 다 봤어! 💖", "스스로 해냈네! 멋져!"]
};function pickByDay(pool, salt){
  if(!pool || !pool.length) return "";
  var d = lifeKstNow();
  var s = d.getUTCFullYear() + "-" + d.getUTCMonth() + "-" + d.getUTCDate() + "-" + d.getUTCHours() + "|" + (salt || "");
  var h = 0;
  for(var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 100000;
  return pool[h % pool.length];
}var praiseTimer = null, praiseLast = "", cheerLast = "";function praiseNext(kind){
  var pool = (kind === "big") ? PRAISE_BIG : PRAISE_WORDS;
  var list = pool.filter(function(x){ return x !== praiseLast; });
  var t = pick(list.length ? list : pool);
  praiseLast = t;
  return t;
}/* v3.6.21 — 방금과 다른 짧은 칭찬·응원 한 마디 */
function cheerLine(){
  var list = CHEER_WORDS.filter(function(x){ return x !== cheerLast; });
  var t = pick(list.length ? list : CHEER_WORDS);
  cheerLast = t;
  return t;
}/* 생활 타일 칭찬 — 타일마다 방금 문구와 다른 것으로 */
var LIFE_CHEER_LAST = {};function lifeCheer(t){
  var pool = (t && t.cheers && t.cheers.length) ? t.cheers : CHEER_WORDS;
  var list = pool.filter(function(x){ return x !== LIFE_CHEER_LAST[t.k]; });
  var v = pick(list.length ? list : pool);
  LIFE_CHEER_LAST[t.k] = v;
  return v;
}/* 학습을 통과했을 때 너무 자주 깨지 않도록 살짝 건네는 칭찬 토스트(4초에 한 번 이내) */
var cheerAt = 0;function maybeCheer(prob){
  var p = (prob == null) ? 0.45 : prob;
  if(Date.now() - cheerAt < 4000) return;
  if(Math.random() > p) return;
  cheerAt = Date.now();
  toast(cheerLine());
}function praisePop(msg, sub){
  var el = $("#praise"); if(!el) return;
  var text = msg || praiseNext();
  el.innerHTML = '<div class="praise-box"><div class="em">' + pick(["🌟","💖","🎉","👏","✨","🥳"]) + '</div>'
    + '<b>' + esc(text) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</div>';
  el.classList.add("on");
  clearTimeout(praiseTimer);
  praiseTimer = setTimeout(function(){ el.classList.remove("on"); }, 2400);
}function praiseClose(){
  clearTimeout(praiseTimer);
  var el = $("#praise"); if(el) el.classList.remove("on");
}
/* ══════════ ⚔️ v3.6.49 레벨·무기 100단계 · 수정 오라 · ⚡ EXP 로드 ══════════
   · 1,000 EXP = 1레벨 (lv = max(1, floor(points/1000)))
   · ⚔️ v3.6.60 steering — 무기 진화는 5,000 EXP마다(WEAPON_EVO_LV = 5레벨) · 강화(enh) = 구간 안 1,000 EXP마다 +1강 → +0~+4강(lv % 5, Lv.100 이상 +4강)
   · ⚔️ v3.6.103 — 무기 진화 20단계(Lv.51~100 확장) · WEAPON_TIERS = 20 · 티어 = floor(lv / 5) (0~19)
   · 🛡️ v3.6.107 — Lv.51~100(10~19단계)을 방패 10종으로 교체(용암의 방패 … ★ 초월의 방패 ★) · Lv.101+ 는 다시 창 계열로 확장 예정
   · 한자 수정(🔮) = 기존 새 한자 데이터에서 통과(master)한 글자 수 (최대 75자) */
function weaponLvFor(pts){ return Math.max(1, Math.floor((Number(pts) || 0) / WEAPON_LV_UNIT)); }
function weaponTierForLv(lv){ return Math.max(0, Math.min(WEAPON_TIERS - 1, Math.floor((Number(lv) || 1) / WEAPON_EVO_LV))); }
function weaponEnhForLv(lv){ lv = Number(lv) || 1; return lv >= WEAPON_TIERS * WEAPON_EVO_LV ? WEAPON_MAX_ENH : (lv % WEAPON_EVO_LV); }
function equippedWeaponTier(lv){
  var t = (S && typeof S.equippedWeapon === "number" && isFinite(S.equippedWeapon)) ? Math.round(S.equippedWeapon) : null;
  var cur = weaponTierForLv(lv);
  /* ♻️ v3.6.69 — 합성에 쓰여 사라진(소모된) 단계면 그 아래(≤ 그 단계) 값 중 소모되지 않은 가장 높은 단계로 내려갑니다(없으면 0) */
  var freeAtOrBelow = function(x){
    x = Math.max(0, Math.min(WEAPON_TIERS - 1, Math.round(Number(x) || 0)));
    var used = fusionUsedTiers();
    for(var i = x; i >= 0; i--){ if(used.indexOf(i) < 0) return i; }
    return 0;
  };
  if(t == null || t < 0 || t >= WEAPON_TIERS) return freeAtOrBelow(cur);
  if(lv < t * WEAPON_EVO_LV) return freeAtOrBelow(cur);   /* 잠긴 무기는 장착 해제(현재 레벨 무기로) */
  if(fusionUsedTier(t)) return freeAtOrBelow(t);          /* 소모된 무기는 장착할 수 없음 → 아래 단계로 */
  return t;
}
/* ✨ v3.6.60 — 오라 색(hex) → rgba 문자열 (오라 코어·광륜·마법진 그라데이션용) */
function hexRgba(hex, a){
  var h = String(hex || "").replace("#", "");
  if(h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  var n = parseInt(h, 16);
  if(h.length !== 6 || !isFinite(n)) return "rgba(143,216,255," + a + ")";
  return "rgba(" + ((n >> 16) & 255) + "," + ((n >> 8) & 255) + "," + (n & 255) + "," + a + ")";
}
function crystalCount(){
  try{
    var n = newHanjaObj();
    return NEW_HANJA.filter(function(x){ return !!n.master[x.ch]; }).length + crystalGiftCount();
  }catch(e){ return 0; }
}
/* 💎 v3.6.57 — 보너스 상자 수정: 오늘의 퀘스트 올클리어(+50 EXP)·생활 루틴 10칸(+30 EXP) 상자를
   열 때마다 💎 수정 +1개. "YYYY-MM-DD:allclear|life10" 키를 모아 두고(하루 한 번이라 겹치지 않음),
   서버 hanjaRound.cg 와 합집합으로 맞춰 다른 폰·새 폰에서도 이어지고 중복 지급되지 않습니다. */
function crystalGiftKeys(){
  if(!Array.isArray(S.crystalGifts)) S.crystalGifts = [];
  return S.crystalGifts;
}
function crystalGiftCount(){ return crystalGiftKeys().length; }
function crystalGiftAdd(day, kind){
  var k = String(day || todayStr()) + ":" + String(kind || "");
  if(k === ":") return false;
  var a = crystalGiftKeys();
  if(a.indexOf(k) >= 0) return false;
  a.push(k);
  if(a.length > 4000) S.crystalGifts = a.slice(-4000);
  return true;
}
function crystalGiftAdoptServer(st){
  var add = [];
  if(st && Array.isArray(st.crystalGifts)) add = add.concat(st.crystalGifts);
  if(st && st.hanjaRound && Array.isArray(st.hanjaRound.cg)) add = add.concat(st.hanjaRound.cg);
  var a = crystalGiftKeys();
  add.forEach(function(x){
    x = String(x == null ? "" : x).trim();
    if(x && a.indexOf(x) < 0) a.push(x);
  });
  if(a.length > 4000) S.crystalGifts = a.slice(-4000);
  try{ if(S.hanjaRound && typeof S.hanjaRound === "object") S.hanjaRound.cg = crystalGiftKeys().slice(-4000); }catch(e){}
}
/* ══════════ 🖼️ v3.6.65 — 💎 상점 로비 배경 4종 · ✨ v3.6.66 회전 이펙트 8종 · 사용 가능한 수정(잔여) ══════════
   · crystalCount() = 지금까지 모은 누적 수정(한자 master + 보너스 상자 키) — 오라 해금(10/30/50)·뱃지 판정은 그대로 누적 기준!
   · crystalSpent() = 상점에서 산 배경 가격 합 + 회전 이펙트 가격 합(보유 목록 기준 계산 → 중복 차감 없음 · 서버 합집합만으로 잔액 일치)
   · availableCrystals() = crystalCount() - crystalSpent() → HUD 💎 · 무기고 · 상점의 "보유 수정" 표시 */
function lobbyBgOf(id){ return LOBBY_BGS.filter(function(b){ return b.id === id; })[0] || LOBBY_BGS[0]; }
function lobbyFxOf(id){ return LOBBY_FX.filter(function(f){ return f.id === id; })[0] || LOBBY_FX[0]; }
/* 🗣️ v3.6.81 — 💎 상점 목소리: 보유 목록(항상 default 포함 · 아는 id 만) · 장착 목소리 · 사용 수정 합 */
function lobbyVoiceOf(id){ return VOICE_PACKS.filter(function(v){ return v.id === id; })[0] || VOICE_PACKS[0]; }
function ownedVoiceList(){
  if(!S) return ["default"];
  if(!Array.isArray(S.ownedVoices)) S.ownedVoices = ["default"];
  var out = ["default"];
  S.ownedVoices.forEach(function(x){ x = String(x == null ? "" : x); if(out.indexOf(x) < 0 && VOICE_PACKS.some(function(v){ return v.id === x; })) out.push(x); });
  S.ownedVoices = out;
  return out;
}
function ownedVoice(id){ return ownedVoiceList().indexOf(String(id || "")) >= 0; }
function equippedVoiceId(){
  var id = (S && typeof S.voiceId === "string") ? S.voiceId : "default";
  if(ownedVoiceList().indexOf(id) < 0) id = "default";
  return id;
}
function voiceSpentCrystals(){ var n = 0; ownedVoiceList().forEach(function(id){ n += Number(lobbyVoiceOf(id).price) || 0; }); return n; }
/* 🚀 v3.6.88 — 💎 상점 우주선 스킨: 보유 목록(항상 default 포함 · 아는 id 만) · 장착 id · 사용 수정 합 */
function lobbyShipOf(id){ return SHIP_SKINS.filter(function(s){ return s.id === id; })[0] || SHIP_SKINS[0]; }
function ownedShipList(){
  if(!S) return ["default"];
  if(!Array.isArray(S.ownedShips)) S.ownedShips = ["default"];
  var out = ["default"];
  S.ownedShips.forEach(function(x){ x = String(x == null ? "" : x); if(out.indexOf(x) < 0 && SHIP_SKINS.some(function(s){ return s.id === x; })) out.push(x); });
  S.ownedShips = out;
  return out;
}
function ownedShip(id){ return ownedShipList().indexOf(String(id || "")) >= 0; }
function equippedShipId(){
  var id = (S && typeof S.shipId === "string") ? S.shipId : "default";
  if(ownedShipList().indexOf(id) < 0) id = "default";
  return id;
}
function equippedShipObj(){ return lobbyShipOf(equippedShipId()); }
function shipFileURL(id){
  var s = lobbyShipOf(id);
  return "assets/space/" + s.file + "?v=" + (window.__questVersion || "3.6.107");
}
function shipSpentCrystals(){ var n = 0; ownedShipList().forEach(function(id){ n += Number(lobbyShipOf(id).price) || 0; }); return n; }
function shipParkedURL(id){
  var s = lobbyShipOf(id);
  return "assets/space/" + (s.parked || s.file) + "?v=" + (window.__questVersion || "3.6.107");
}
/* 🚀 v3.6.103 — 로비 주차장: 보유 우주선 전부(최대 4대) 주차 · 우주선마다 독립 버튼 · id별 곡선 궤적 4종 · 비행 크기 1.5배 · 격납고 넣기/꺼내기 */
var LB_SHIP_TRAJ = {
  default: {ms:3200, a:0.10, sb:300, wmax:560},   /* 래현 호 — 큰 반시계 루프 */
  plasma:  {ms:2700, a:0.06, sb:240, wmax:620},   /* 플라즈마 팔콘 — 번개 지그재그 */
  phoenix: {ms:3500, a:0.10, sb:300, wmax:580},   /* 피닉스 파이터 — 상승 루프(스파이럴) */
  gold:    {ms:3700, a:0.10, sb:320, wmax:560}    /* 골드 크라운쉽 — 시계 방향 대원 궤도 */
};
var LB_SHIP_T0 = 350, LB_SHIP_TAIL = 60;   /* 점화(웅크림·이륙) 0.35s · 착지 눌림 0.06s */
/* 궤적 설계표 — 390×844 로비(주차 중심 329,510 · 여백 반지름 65) 기준. 실제 로비·주차 자리에 맞춰 균일 배율·좌우 반전[왼쪽 주차] */
var LB_SHIP_DESIGN = {
  default: {
    v: [[329,510],[315.6,472.3],[249.3,306.2],[176.9,208.3],[114.6,131.7],[80.4,101.9],[63.1,131.7],[61,195.5],[78.4,285],[114.6,378.6],[203,446.8],[275.4,469.7],[311.9,459.8],[327.9,422.2],[329,390.3],[329,510]],
    r: [0,20.4,61.2,71.4,71.4,40.8,40.8,61.2,61.2,61.2,61.2,61.2,40.8,32.6,0,0]
  },
  plasma: {
    v: [[329,510],[315.6,480.8],[102.5,412.7],[307.6,327.5],[102.5,242.4],[114.6,106.1],[62.3,174.2],[61,267.9],[78.4,361.6],[130.7,438.2],[215.1,468],[311.9,459.8],[327.9,422.2],[329,390.3],[329,510]],
    r: [0,14.3,59.1,59.1,50,45,38.8,40.8,51,56.1,61.2,36.7,32.6,0,0]
  },
  phoenix: {
    v: [[329,510],[315.6,472.3],[267.4,361.6],[239.2,276.4],[225.1,204.1],[170.9,148.7],[114.6,225.3],[142.7,327.5],[195,323.3],[239.2,250.9],[249.3,199.8],[259.3,123.2],[203,80.6],[130.7,84.8],[78.4,148.7],[62.3,250.9],[70.4,353.1],[110.6,421.2],[178.9,455.3],[259.3,468],[311.9,459.8],[327.9,422.2],[329,390.3],[329,510]],
    r: [0,20.4,61.2,61.2,56.1,56.1,51,42.8,40.8,44.9,34.7,34.7,44.9,51,51,56.1,56.1,56.1,56.1,61.2,40.8,32.6,0,0]
  },
  gold: {
    v: [[329,510],[283.4,527.7],[187,553.2],[98.5,506.4],[61,387.1],[61,250.9],[90.5,140.2],[170.9,89.1],[251.3,101.9],[319.6,191.3],[329,319],[327.7,412.7],[283.4,493.6],[227.2,506.4],[219.1,421.2],[259.3,382.9],[299.5,387.1],[329,390.3],[329,510]],
    r: [0,24.5,71.4,61.2,56.1,56.1,56.1,61.2,61.2,56.1,51,40.8,36.7,34.7,34.7,30.6,28.6,0,0]
  }
};
function lobbyShipTraj(id){ return LB_SHIP_TRAJ[id] || LB_SHIP_TRAJ["default"]; }
function lbShipSmooth(t){ t = t < 0 ? 0 : (t > 1 ? 1 : t); return t * t * (3 - 2 * t); }
function lbShipClamp(v, a, b){ return Math.max(a, Math.min(b, v)); }
/* 주차 순서: 1번 자리(대표·오른쪽 아래)=장착 우주선, 나머지는 SHIP_SKINS 순서로 보조 자리에 (최대 4대) */
function lobbyShipSlots(){
  var eq = equippedShipId(), out = [eq];
  ownedShipList().forEach(function(x){ if(out.indexOf(x) < 0) out.push(x); });
  return out.slice(0, 4);
}
function lobbyShipsHidden(){ return !!(S && S.shipsHidden === true); }
function lobbyShipHTML(id, slot){
  var s = lobbyShipOf(id);
  return '<button class="lb-ship" type="button" data-act="lobbyShipTap" data-ship-id="' + s.id + '" data-slot="' + slot + '"'
    + (slot === 1 ? ' id="lobbyShip"' : '')
    + ' aria-label="우주선 ' + s.name + ' · 탭하면 이륙!" style="--sglow:' + (s.glow || "#8fd8ff") + '">'
    + '<span class="lb-ship-pad" aria-hidden="true"></span>'
    + '<span class="lb-ship-glow" aria-hidden="true"></span>'
    + '<span class="lb-ship-body"><span class="lb-ship-models" aria-hidden="true">'
    + '<img class="lb-ship-img lb-ship-parked-img" src="' + shipParkedURL(s.id) + '" alt="' + s.name + '" draggable="false">'
    + '<img class="lb-ship-img lb-ship-fly-img" src="' + shipFileURL(s.id) + '" alt="" draggable="false">'
    + '</span><span class="lb-ship-jets" aria-hidden="true"><i></i><i></i></span>'
    + '<span class="lb-ship-trail" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></span></span>'
    + '<span class="lb-ship-spks" aria-hidden="true"><i>✦</i><i>✧</i><i>✦</i><i>✨</i></span></button>';
}
function lobbyShipPaint(){
  var box = $("#lobbyShips"), lobby = $("#lobby"); if(!box || !lobby) return;
  var ids = lobbyShipSlots();
  var sig = ids.join(",");
  if(box.getAttribute("data-sig") !== sig){
    box.innerHTML = ids.map(function(id, i){ return lobbyShipHTML(id, i + 1); }).join("");
    box.setAttribute("data-sig", sig);
    box.setAttribute("data-n", String(ids.length));
    lobby.classList.remove("ship-flying");
  }
  var hid = lobbyShipsHidden();
  lobby.classList.toggle("ships-hidden", hid);
  var tg = $("#lobbyShipToggle");
  if(tg){
    var lab = hid ? "우주선 꺼내기" : "우주선 넣기";
    tg.setAttribute("aria-label", lab); tg.title = lab;
    tg.setAttribute("aria-pressed", hid ? "true" : "false");
    tg.classList.toggle("on", hid);
    var tx = $("#lobbyShipToggleTx"); if(tx) tx.textContent = hid ? "꺼내기" : "넣기";
  }
}
/* 🔒🚀 v3.6.103 — 우주선 격납고에 넣기 / 다시 꺼내기 (S.shipsHidden · save() 로 서버 동기화 · 비행 중이면 정리) */
function lobbyShipStopAll(){
  var els = document.querySelectorAll("#lobbyShips .lb-ship");
  for(var i = 0; i < els.length; i++){
    var el = els[i];
    try{ clearTimeout(el._flyT); }catch(e){}
    try{ if(el._flyAnim){ el._flyAnim.cancel(); el._flyAnim = null; } }catch(e){}
    try{ el.classList.remove("flying", "boost"); }catch(e){}
  }
  var lobby = $("#lobby"); if(lobby) lobby.classList.remove("ship-flying");
}
function lobbyShipToggle(){
  if(!S) return;
  var hide = !lobbyShipsHidden();
  S.shipsHidden = hide;
  if(hide) lobbyShipStopAll();
  try{ save(); }catch(e){}
  lobbyShipPaint();
  try{ toast(hide ? "🔒 우주선을 격납고에 넣었어요" : "🚀 우주선을 꺼냈어요!"); }catch(e){}
}
/* 꼭짓점 둥글리기(2차 베지어) → 촘촘한 폴리라인 */
function lbShipRoundPath(verts, radii, step){
  var dense = [[verts[0][0], verts[0][1]]];
  var n = verts.length;
  function pushSeg(to){
    var fx = dense[dense.length - 1][0], fy = dense[dense.length - 1][1];
    var dx = to[0] - fx, dy = to[1] - fy, L = Math.sqrt(dx * dx + dy * dy);
    var k = Math.max(1, Math.floor(L / step));
    for(var j = 1; j <= k; j++) dense.push([fx + dx * j / k, fy + dy * j / k]);
  }
  for(var i = 1; i < n - 1; i++){
    var P = verts[i], A = verts[i - 1], B = verts[i + 1];
    var d1x = P[0] - A[0], d1y = P[1] - A[1], l1 = Math.sqrt(d1x * d1x + d1y * d1y) || 1e-9;
    var d2x = B[0] - P[0], d2y = B[1] - P[1], l2 = Math.sqrt(d2x * d2x + d2y * d2y) || 1e-9;
    var u1x = d1x / l1, u1y = d1y / l1, u2x = d2x / l2, u2y = d2y / l2;
    var r = Math.min(radii[i] || 0, l1 * 0.48, l2 * 0.48);
    var C1 = [P[0] - u1x * r, P[1] - u1y * r], C2 = [P[0] + u2x * r, P[1] + u2y * r];
    pushSeg(C1);
    var qL = Math.sqrt((C2[0] - C1[0]) * (C2[0] - C1[0]) + (C2[1] - C1[1]) * (C2[1] - C1[1])) * 1.15;
    var kq = Math.max(4, Math.floor(qL / step));
    for(var j = 1; j <= kq; j++){
      var t = j / kq, it = 1 - t;
      dense.push([it * it * C1[0] + 2 * t * it * P[0] + t * t * C2[0], it * it * C1[1] + 2 * t * it * P[1] + t * t * C2[1]]);
    }
  }
  pushSeg(verts[n - 1]);
  return dense;
}
/* 이 우주선의 주차 위치 기준 로비 좌표 궤적 꼭짓점 */
function lobbyShipVerts(id, px, py, W, H, fs){
  var des = LB_SHIP_DESIGN[id] || LB_SHIP_DESIGN["default"];
  var R = fs / 2 + 4;
  var lft = R, rgt = W - R, top = R, bot = H - R;
  var mirror = px < W / 2;
  var dpx = mirror ? (W - px) : px;
  var k = lbShipClamp(Math.min((rgt - lft) / 264, (py - top) / 445), 0.30, 1.60);
  var dv = des.v, out = [], n = dv.length;
  for(var i = 0; i < n; i++){
    var X, Y;
    if(i === 0 || i === n - 1){ X = dpx; Y = py; }
    else {
      X = lbShipClamp(dpx + (dv[i][0] - 329) * k, lft, rgt);
      Y = lbShipClamp(py + (dv[i][1] - 510) * k, top, bot);
    }
    out.push([mirror ? (W - X) : X, Y]);
  }
  return {verts: out, radii: des.r.map(function(r0){ return r0 * k; })};
}
/* 🚀 이륙→비행→착륙 키프레임 생성: 곡률 비례 감속(빠른 회전 구간에서 천천히) · 기수=진행 접선(연속 unwrap) · 착지 직전 수직 하강 */
function lobbyShipFlyBuild(el){
  var lobby = $("#lobby"); if(!lobby) return null;
  var box = el.getBoundingClientRect(), L = lobby.getBoundingClientRect();
  if(!box.width || !L.width) return null;
  var id = el.getAttribute("data-ship-id") || "default";
  var cfg = lobbyShipTraj(id), T = cfg.ms;
  var px = box.left + box.width / 2 - L.left, py = box.top + box.height / 2 - L.top;
  var W = L.width, H = L.height;
  var sz = Math.max(24, box.width);
  var flysize = parseFloat(getComputedStyle(el).getPropertyValue("--flysize")) || (sz * 1.5);
  if(!(flysize > 0)) flysize = sz * 1.5;
  var flyScale = flysize / sz;
  var geo = lobbyShipVerts(id, px, py, W, H, flysize);
  var verts = geo.verts, radii = geo.radii;
  var n = verts.length;
  var curve = lbShipRoundPath(verts.slice(0, n - 1), radii.slice(0, n - 1), 2);
  var Lp = curve[curve.length - 1], pad = verts[n - 1];
  var dense = curve.slice();
  (function(){
    var dx = pad[0] - Lp[0], dy = pad[1] - Lp[1], LL = Math.sqrt(dx * dx + dy * dy);
    var nl = Math.max(4, Math.floor(LL / 2));
    for(var j = 1; j <= nl; j++) dense.push([Lp[0] + dx * j / nl, Lp[1] + dy * j / nl]);
  })();
  var N = dense.length, iLp = curve.length - 1, nC = curve.length;
  var cum = [0], i;
  for(i = 1; i < N; i++) cum.push(cum[i - 1] + Math.sqrt(Math.pow(dense[i][0] - dense[i - 1][0], 2) + Math.pow(dense[i][1] - dense[i - 1][1], 2)));
  var tot = cum[N - 1] || 1;
  /* 곡선부(착륙 수직 하강 제외) 접선 각도 — 연속 unwrap */
  var ang = [], prevA = null;
  for(i = 0; i < nC; i++){
    var a = dense[i === nC - 1 ? i - 2 : Math.max(0, i - 1)], b = dense[i === nC - 1 ? i : i + 1];
    var r0 = Math.atan2(b[0] - a[0], -(b[1] - a[1])) * 180 / Math.PI;
    if(prevA !== null) r0 += 360 * Math.round((prevA - r0) / 360);
    ang.push(r0); prevA = r0;
  }
  /* 곡률(°/px) — 곡선 구간은 각속도 상한(700°/s), 곧은 구간은 속도 상한(1900px/s px·s)으로 시간 배분 → 전체 시간 P 에 맞춰 균등 스케일 */
  var kap = [0], i;
  for(i = 1; i < nC; i++){
    var ds = cum[i] - cum[i - 1];
    kap.push(ds > 1e-6 ? Math.abs(ang[i] - ang[i - 1]) / ds : 0);
  }
  var P = (T - LB_SHIP_T0 - LB_SHIP_TAIL) / 1000;      /* 비행(궤적) 시간 s */
  var Lc = cum[iLp] || 1;
  var WMAX = 700 * Math.PI / 180, VMAX = 1900, LANDMIN = 0.08;
  var nl2 = N - nC;
  var dt = [0], q, Ttot = 0;
  for(q = 1; q < nC; q++){
    var kr = kap[q] * Math.PI / 180;
    var al = kr <= 1e-9 ? VMAX : Math.min(VMAX, WMAX / kr);
    var ramp = 0.10 + 0.90 * lbShipSmooth((cum[q] / Lc) / cfg.a);
    dt.push((cum[q] - cum[q - 1]) / Math.max(al * ramp, 1e-6));
  }
  for(q = 1; q <= nl2; q++){
    var f = 1 - (q - 0.5) / nl2;
    var rl = LANDMIN + (1 - LANDMIN) * lbShipSmooth(f);
    dt.push((cum[nC - 1 + q] - cum[nC - 2 + q]) / (VMAX * rl));
  }
  for(q = 0; q < dt.length; q++) Ttot += dt[q];
  var lam = Ttot / P;                       /* >1 이면 상한을 넘어 빨라짐(궤적이 긴 경우), <1 이면 여유 */
  var tt = [0];
  for(q = 1; q < dt.length; q++) tt.push(tt[q - 1] + dt[q] / lam);
  function uAt(t){
    if(t <= LB_SHIP_T0) return 0;
    if(t >= T - LB_SHIP_TAIL) return 1;
    var tg = (t - LB_SHIP_T0) / 1000, lo2 = 0, hi2 = tt.length - 1;
    while(hi2 - lo2 > 1){ var md = (lo2 + hi2) >> 1; if(tt[md] <= tg) lo2 = md; else hi2 = md; }
    var seg = (tt[hi2] - tt[lo2]) || 1e-12, f = (tg - tt[lo2]) / seg;
    return (cum[lo2] + (cum[hi2] - cum[lo2]) * f) / tot;
  }
  function posAt(u){
    var tg = lbShipClamp(u, 0, 1) * tot, lo2 = 0, hi2 = N - 1;
    while(hi2 - lo2 > 1){ var md = (lo2 + hi2) >> 1; if(cum[md] <= tg) lo2 = md; else hi2 = md; }
    var seg = (cum[hi2] - cum[lo2]) || 1e-12, f = (tg - cum[lo2]) / seg;
    return [dense[lo2][0] + (dense[hi2][0] - dense[lo2][0]) * f, dense[lo2][1] + (dense[hi2][1] - dense[lo2][1]) * f];
  }
  var uLp = cum[iLp] / tot, aLp = ang[iLp];
  var target = Math.round(aLp / 360) * 360;
  function angAtU(u){
    var tg = Math.min(lbShipClamp(u, 0, 1) * tot, cum[iLp]), lo2 = 0, hi2 = iLp;
    while(hi2 - lo2 > 1){ var md = (lo2 + hi2) >> 1; if(cum[md] <= tg) lo2 = md; else hi2 = md; }
    var seg = (cum[hi2] - cum[lo2]) || 1e-12, f = lbShipClamp((tg - cum[lo2]) / seg, 0, 1);
    return ang[lo2] + (ang[hi2] - ang[lo2]) * f;
  }
  var a0 = angAtU(0.002);
  var tLp = LB_SHIP_T0 + tt[iLp] * 1000, tLand = (T - LB_SHIP_TAIL) - tLp;
  /* 크기 타임라인: 웅크림(.955) → 살짝 솟음 → 비행 크기 flyScale → 착지 직전 원래 크기 → 착지 눌림(.94) → 1 */
  var sKeys = [[0, 1], [120, 0.955], [240, 1.0], [LB_SHIP_T0, 1.05], [LB_SHIP_T0 + 180, flyScale], [T - LB_SHIP_TAIL - 300, flyScale], [T - LB_SHIP_TAIL, 1.0], [T - LB_SHIP_TAIL + 45, 0.94], [T, 1.0]];
  function scaleAt(t){
    if(t <= 0) return sKeys[0][1];
    for(var q = 1; q < sKeys.length; q++){
      if(t <= sKeys[q][0]){
        var A = sKeys[q - 1], B = sKeys[q], f = (t - A[0]) / Math.max(1, B[0] - A[0]);
        return A[1] + (B[1] - A[1]) * lbShipSmooth(f);
      }
    }
    return 1;
  }
  var iKeys = [[0, 0], [120, 0.05 * sz], [240, -0.06 * sz], [LB_SHIP_T0, 0]];
  function ignDy(t){
    for(var q = 1; q < iKeys.length; q++){
      if(t <= iKeys[q][0]){
        var A = iKeys[q - 1], B = iKeys[q], f = (t - A[0]) / Math.max(1, B[0] - A[0]);
        return A[1] + (B[1] - A[1]) * lbShipSmooth(f);
      }
    }
    return 0;
  }
  var frames = [], prev = null;
  var step = 1000 / 60, nf = Math.round(T / step);
  for(var kf = 0; kf <= nf; kf++){
    var t = kf * step, x, y, a3;
    if(t <= LB_SHIP_T0){
      x = 0; y = ignDy(t); a3 = 0;
    } else if(t >= T - LB_SHIP_TAIL){
      x = pad[0] - px; y = pad[1] - py; a3 = target;
    } else {
      var u = uAt(t), p2 = posAt(u);
      x = p2[0] - px; y = p2[1] - py;
      a3 = (t <= tLp) ? angAtU(u) : (aLp + (target - aLp) * lbShipSmooth((t - tLp) / Math.max(tLand, 1e-9)));
      if(prev !== null) a3 += 360 * Math.round((prev - a3) / 360);
      if(t - LB_SHIP_T0 < cfg.sb) a3 = a3 + (0 - a0) * (1 - lbShipSmooth((t - LB_SHIP_T0) / cfg.sb));
    }
    prev = a3;
    var sc = scaleAt(t);
    frames.push({offset: lbShipClamp(t / T, 0, 1), transform: "translate(" + x.toFixed(2) + "px, " + y.toFixed(2) + "px) rotate(" + a3.toFixed(2) + "deg) scale(" + sc.toFixed(4) + ")"});
  }
  if(frames[frames.length - 1].offset < 1) frames.push({offset: 1, transform: frames[frames.length - 1].transform});
  return {T: T, frames: frames, flyScale: flyScale, flysize: flysize, id: id, target: target, aLp: aLp, tLp: tLp, tLand: tLand, lam: lam, uLp: uLp};
}
/* 🚀 우주선 탭 → 이륙! (누른 우주선만 · 비행 중 재탭 무시 · reduced-motion 은 이동 없이 반짝임만) */
function lobbyShipTakeoff(el){
  el = el || document.querySelector("#lobbyShips .lb-ship");
  if(!el || el.classList.contains("flying")) return;
  if(lobbyShipsHidden()) return;
  var reduced = false;
  try{ reduced = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches); }catch(e){}
  if(reduced){
    el.classList.remove("boost"); void el.offsetWidth; el.classList.add("boost");
    try{ if(typeof bsSndTakeoff === "function" && typeof SOUND !== "undefined" && SOUND) bsSndTakeoff(true); }catch(e){}
    clearTimeout(el._bt);
    el._bt = setTimeout(function(){ try{ el.classList.remove("boost"); }catch(e){} }, 760);
    return;
  }
  var built = null;
  try{ built = lobbyShipFlyBuild(el); }catch(e){ built = null; }
  if(!built) return;
  var body = el.querySelector(".lb-ship-body"); if(!body || !body.animate) return;
  el._flyInfo = built;   /* 검증용: tLp(착륙 하강 시작 ms)·target(끝 각도)·flyScale 등 */
  clearTimeout(el._flyT);
  try{ if(el._flyAnim){ el._flyAnim.cancel(); el._flyAnim = null; } }catch(e){}
  el.style.setProperty("--flyT", built.T + "ms");
  el.classList.remove("flying", "boost"); void el.offsetWidth; el.classList.add("flying");
  var lobby = $("#lobby"); if(lobby) lobby.classList.add("ship-flying");
  try{
    var an = body.animate(built.frames, {duration: built.T, easing: "linear", fill: "both"});
    try{ an.id = "lbShipFly"; }catch(e){}
    el._flyAnim = an;
  }catch(e){}
  try{ if(typeof bsSndTakeoff === "function" && typeof SOUND !== "undefined" && SOUND) bsSndTakeoff(false); }catch(e){}
  el._flyT = setTimeout(function(){
    try{ if(el._flyAnim){ el._flyAnim.cancel(); el._flyAnim = null; } }catch(e){}
    try{ el.classList.remove("flying"); }catch(e){}
    try{ var lb = $("#lobby"); if(lb && !document.querySelector("#lobbyShips .lb-ship.flying")) lb.classList.remove("ship-flying"); }catch(e){}
  }, built.T + 80);
}
/* 예전 부스트(반짝) — reduced-motion·호환용으로 이름 유지 */
function lobbyShipBoost(el){ lobbyShipTakeoff(el); }
/* 💎 v3.6.73 — 회전 이펙트를 실제로 낸 수정 기록(S.fxPaid = {id: 가격})
   v3.6.71 에서 7종 가격을 모두 10으로 올렸는데, 보유 이펙트 가격 합으로 소모량을 다시 계산하다 보니
   v3.6.71 이전에 3~8개로 산 이펙트까지 10개로 소급 과금돼 잔여 수정이 0(음수 clamp)으로 굳었습니다!
   → 실제 낸 가격(S.fxPaid[id])을 쓰고, 기록이 없는 옛 이펙트는 v3.6.66 원래 가격으로 계산합니다. */
var LOBBY_FX_OLD_PRICE = {fire:3, ice:4, bolt:5, moon:6, rainbow:7, royal:8, galaxy:10};
function fxPaidValid(v){
  if(v === null || typeof v === "undefined" || v === "" || typeof v === "boolean") return null;
  var n = Number(v);
  return (isFinite(n) && n >= 0) ? Math.floor(n) : null;
}
function fxPaidCopy(){
  var out = {}, box = (S && S.fxPaid && typeof S.fxPaid === "object" && !Array.isArray(S.fxPaid)) ? S.fxPaid : {};
  Object.keys(box).forEach(function(id){
    if(!LOBBY_FX.some(function(f){ return f.id === id; })) return;
    var n = fxPaidValid(box[id]);
    if(n !== null) out[id] = n;
  });
  return out;
}
function fxPaidMerge(sources){
  var out = {};
  (Array.isArray(sources) ? sources : [sources]).forEach(function(src){
    if(!src || typeof src !== "object" || Array.isArray(src)) return;
    Object.keys(src).forEach(function(id){
      if(!LOBBY_FX.some(function(f){ return f.id === id; })) return;
      var n = fxPaidValid(src[id]);
      if(n === null) return;
      if(typeof out[id] === "undefined" || n < out[id]) out[id] = n;   /* 여러 기기 값 중 작은 쪽(아이에게 유리하게) */
    });
  });
  return out;
}
function ownedBgList(){
  if(!S) return ["altar"];
  if(!Array.isArray(S.ownedBgs)) S.ownedBgs = ["altar"];
  var out = ["altar"];
  S.ownedBgs.forEach(function(x){ x = String(x == null ? "" : x); if(out.indexOf(x) < 0 && LOBBY_BGS.some(function(b){ return b.id === x; })) out.push(x); });
  S.ownedBgs = out;
  return out;
}
function ownedBg(id){ return ownedBgList().indexOf(String(id || "")) >= 0; }
function equippedBgId(){
  var id = (S && typeof S.equippedBg === "string") ? S.equippedBg : "altar";
  if(ownedBgList().indexOf(id) < 0) id = "altar";
  return id;
}
function ownedFxList(){
  if(!S) return ["star"];
  if(!Array.isArray(S.ownedFx)) S.ownedFx = ["star"];
  var out = ["star"];
  S.ownedFx.forEach(function(x){ x = String(x == null ? "" : x); if(out.indexOf(x) < 0 && LOBBY_FX.some(function(f){ return f.id === x; })) out.push(x); });
  S.ownedFx = out;
  return out;
}
function ownedFx(id){ return ownedFxList().indexOf(String(id || "")) >= 0; }
function equippedFxId(){
  var id = (S && typeof S.equippedFx === "string") ? S.equippedFx : "star";
  if(ownedFxList().indexOf(id) < 0) id = "star";
  return id;
}
function bgSpentCrystals(){ var n = 0; ownedBgList().forEach(function(id){ n += Number(lobbyBgOf(id).price) || 0; }); return n; }
function fxSpentCrystals(){
  /* 💎 v3.6.73 — 실제 낸 가격(S.fxPaid[id]) 우선 · 기록이 없는 옛 이펙트는 v3.6.66 가격(3~8)으로 */
  var n = 0;
  var paid = (S && S.fxPaid && typeof S.fxPaid === "object" && !Array.isArray(S.fxPaid)) ? S.fxPaid : {};
  ownedFxList().forEach(function(id){
    if(id === "star") return;                                  /* 기본 별빛 궤도는 무료(0) */
    var f = lobbyFxOf(id);
    var p = fxPaidValid(paid[id]);
    if(p === null) p = (typeof LOBBY_FX_OLD_PRICE[id] === "number") ? LOBBY_FX_OLD_PRICE[id] : (Number(f.price) || 0);
    n += p;
  });
  return n;
}
/* ⚔️ v3.6.67 — 무기 합성: 보유 합성 무기 목록(f1~f7, 아는 id 만) · 장착 합성 무기 · 소모 수정 합 */
function weaponFusionOf(id){ id = String(id == null ? "" : id); return WEAPON_FUSIONS.filter(function(f){ return f.id === id; })[0] || null; }
function ownedFusionList(){
  if(!S) return [];
  if(!Array.isArray(S.ownedFusions)) S.ownedFusions = [];
  var out = [];
  S.ownedFusions.forEach(function(x){ x = String(x == null ? "" : x); if(out.indexOf(x) < 0 && weaponFusionOf(x)) out.push(x); });
  S.ownedFusions = out;
  return out;
}
function ownedFusion(id){ return ownedFusionList().indexOf(String(id || "")) >= 0; }
/* ✨ v3.6.106 — 영구 소장한 합성 무기 목록(f1~f7 · 아는 id 만 · WEAPON_FUSIONS 순) */
function equippedFusionId(){
  var id = (S && typeof S.equippedFusion === "string") ? S.equippedFusion : null;
  if(!id || fusionAvailList().indexOf(id) < 0) return null;
  return id;
}
function fusionMinLv(f){ return Math.max(f.a, f.b) * WEAPON_EVO_LV; }
/* ♻️ v3.6.69 — 합성에 쓰여 사라진(소모된) 기본 무기 단계 — 따로 저장하지 않고 보유 합성 무기의 재료(a·b)에서 파생 */
function fusionUsedTiers(){
  /* 👀 v3.6.77 — 구경 모드: 합성 무기 7종을 '전부 보유'로 채워 둔 선물 상태라 재료 무기를 소모하지 않은 것으로 봅니다.
     (래현이 현재 장착 중인 기본 무기와 같은 모습 그대로 유지 · 무기고에서 모든 기본 무기·합성 무기를 바꿔 볼 수 있음) */
  if(typeof GUEST_MODE !== "undefined" && GUEST_MODE) return [];
  var out = [];
  ownedFusionList().forEach(function(id){
    var f = weaponFusionOf(id);
    if(!f) return;
    if(out.indexOf(f.a) < 0) out.push(f.a);
    if(out.indexOf(f.b) < 0) out.push(f.b);
  });
  return out;
}
function fusionUsedTier(tier){ return fusionUsedTiers().indexOf(Math.round(Number(tier))) >= 0; }
/* ══════════ ✨ v3.6.106 — 영구 소장 (합성 무기 1자루당 💎 수정 10개) ══════════
   · 합성해서 만든 무기(f1~f7)만 대상입니다. 분해(해체)해서 원래 무기 2개로 돌려놔도
     영구 소장한 합성 무기는 사라지지 않고 합성 탭에서 계속 표시·장착할 수 있습니다.
   · 소장 목록 S.savedFusions 에는 아는 합성 무기 id 만(WEAPON_FUSIONS 순).
   · 소모 수정 합은 소장 목록 개수 × 10 — 보유 목록 자체가 지불 내역이라 서버 합집합만으로 어느 기기에서도 잔액이 같습니다(BG·FX·우주선과 같은 방식). */
var FUSION_KEEP_COST = 10;
function normSavedFusions(arr){
  var seen = {}, out = [];
  (Array.isArray(arr) ? arr : []).forEach(function(x){ x = String(x == null ? "" : x); if(!seen[x] && weaponFusionOf(x)){ seen[x] = 1; } });
  WEAPON_FUSIONS.forEach(function(f){ if(seen[f.id]) out.push(f.id); });
  return out;
}
function savedFusionList(){
  if(!S) return [];
  S.savedFusions = normSavedFusions(S.savedFusions);
  return S.savedFusions;
}
function isFusionSaved(id){ id = String(id == null ? "" : id); return !!id && savedFusionList().indexOf(id) >= 0; }
function savedSpentCrystals(){ return savedFusionList().length * FUSION_KEEP_COST; }
/* 지금 쓸 수 있는 합성 무기 — 보유 중(ownedFusions) + 분해했지만 영구 소장한 것(savedFusions) */
function fusionAvailList(){
  var out = ownedFusionList().slice();
  savedFusionList().forEach(function(id){ if(out.indexOf(id) < 0) out.push(id); });
  return out;
}
function fusionAvailable(id){ id = String(id == null ? "" : id); return !!id && fusionAvailList().indexOf(id) >= 0; }
/* ♻️ v3.6.69 — 합성 소모 누적 수정: S.fusSpent(한 번 쓴 수정은 분해해도 환불되지 않음). 보유 합성 무기 가격 합을 하한으로 둡니다 */
function fusionSpentCrystals(){
  var n = (S && typeof S.fusSpent === "number" && isFinite(S.fusSpent)) ? Math.round(S.fusSpent) : 0;
  var floor = 0;
  ownedFusionList().forEach(function(id){ var f = weaponFusionOf(id); floor += Number(f && f.price) || 0; });
  return Math.max(0, Math.max(n, floor));
}
/* ♻️ v3.6.69 — 합성 무기 로그 복사(아는 id 만 · {o:0|1, t:ms}) — 서버 미러(hanjaRound.shop.fusLog)용 */
function fusionLogCopy(){
  var out = {};
  if(!S || !S.fusLog || typeof S.fusLog !== "object" || Array.isArray(S.fusLog)) return out;
  Object.keys(S.fusLog).forEach(function(id){
    var v = S.fusLog[id];
    if(!weaponFusionOf(id) || !v || typeof v !== "object") return;
    var t = Number(v.t); if(!isFinite(t) || t < 0) t = 0;
    out[id] = {o: v.o ? 1 : 0, t: Math.floor(t)};
  });
  return out;
}
function fusionLogSet(id, o){
  if(!weaponFusionOf(id)) return;
  if(!S.fusLog || typeof S.fusLog !== "object" || Array.isArray(S.fusLog)) S.fusLog = {};
  var t = Date.now();
  var prev = S.fusLog[id];
  if(prev && typeof prev.t === "number" && t <= prev.t) t = prev.t + 1;   /* 같은 밀리초에도 순서 보장 */
  S.fusLog[id] = {o: o ? 1 : 0, t: t};
}
/* 화면 표시용 — 합성 무기를 장착 중이면 합성 무기, 아니면 기존 단계 무기 */
function equippedWeaponObj(lv){
  var fid = equippedFusionId();
  if(fid){ var f = weaponFusionOf(fid); if(f) return f; }
  return WEAPONS[equippedWeaponTier(lv)] || WEAPONS[0];
}
function crystalSpent(){ return bgSpentCrystals() + fxSpentCrystals() + fusionSpentCrystals() + voiceSpentCrystals() + shipSpentCrystals() + savedSpentCrystals(); }
function availableCrystals(){ return Math.max(0, crystalCount() - crystalSpent()); }
/* 서버 사본의 상점(배경 · 회전 이펙트 · 정식 키 또는 hanjaRound.shop)을 합칩니다 — 산 것은 합집합(절대 사라지지 않음),
   장착값은 이 폰이 기본(배경 altar · 이펙트 star)일 때만 서버 값을 이어받습니다(이 폰에서 고른 값이 우선 · 다음 push 로 서버에 반영).
   ✨ v3.6.66 — 서버 사본에 fxs·eqFx 가 없는 기존 데이터(v3.6.65 이전)도 그대로 동작합니다. */
function shopAdoptServer(st){
  if(!S) return;
  var shopSrv = (st && st.hanjaRound && st.hanjaRound.shop && typeof st.hanjaRound.shop === "object") ? st.hanjaRound.shop : null;
  var shopLoc = (S.hanjaRound && S.hanjaRound.shop && typeof S.hanjaRound.shop === "object") ? S.hanjaRound.shop : null;
  /* ① 로비 배경 — 산 배경 합집합 */
  var addB = [];
  if(st && Array.isArray(st.ownedBgs)) addB = addB.concat(st.ownedBgs);
  if(shopSrv && Array.isArray(shopSrv.bgs)) addB = addB.concat(shopSrv.bgs);
  if(shopLoc && Array.isArray(shopLoc.bgs)) addB = addB.concat(shopLoc.bgs);
  var a = ownedBgList();
  addB.forEach(function(x){ x = String(x == null ? "" : x); if(a.indexOf(x) < 0 && LOBBY_BGS.some(function(b){ return b.id === x; })) a.push(x); });
  S.ownedBgs = a;
  var srvEq = "";
  if(st && typeof st.equippedBg === "string" && st.equippedBg) srvEq = st.equippedBg;
  if(!srvEq && shopSrv && typeof shopSrv.eqBg === "string") srvEq = shopSrv.eqBg;
  var cur = (typeof S.equippedBg === "string") ? S.equippedBg : "";
  if((!cur || cur === "altar" || a.indexOf(cur) < 0) && srvEq && a.indexOf(srvEq) >= 0) S.equippedBg = srvEq;
  if(a.indexOf(S.equippedBg) < 0) S.equippedBg = "altar";
  /* ② ✨ v3.6.66 회전 이펙트 — 산 이펙트 합집합 · 장착 이펙트는 이 폰이 기본(star)일 때만 서버 값 이어받기 */
  var addF = [];
  if(st && Array.isArray(st.ownedFx)) addF = addF.concat(st.ownedFx);
  if(shopSrv && Array.isArray(shopSrv.fxs)) addF = addF.concat(shopSrv.fxs);
  if(shopLoc && Array.isArray(shopLoc.fxs)) addF = addF.concat(shopLoc.fxs);
  var f = ownedFxList();
  addF.forEach(function(x){ x = String(x == null ? "" : x); if(f.indexOf(x) < 0 && LOBBY_FX.some(function(q){ return q.id === x; })) f.push(x); });
  S.ownedFx = f;
  var srvFx = "";
  if(st && typeof st.equippedFx === "string" && st.equippedFx) srvFx = st.equippedFx;
  if(!srvFx && shopSrv && typeof shopSrv.eqFx === "string") srvFx = shopSrv.eqFx;
  var curF = (typeof S.equippedFx === "string") ? S.equippedFx : "";
  if((!curF || curF === "star" || f.indexOf(curF) < 0) && srvFx && f.indexOf(srvFx) >= 0) S.equippedFx = srvFx;
  if(f.indexOf(S.equippedFx) < 0) S.equippedFx = "star";
  /* 💎 v3.6.73 — 회전 이펙트 실제 지불 수정(fxPaid) 합치기: 보유 이펙트만 · 여러 기기 값 중 작은 쪽(유리) */
  var paidM = fxPaidMerge([S.fxPaid, shopLoc && shopLoc.fxPaid, shopSrv && shopSrv.fxPaid, st && st.fxPaid]);
  var fpOut = {};
  f.forEach(function(id){ if(id !== "star" && fxPaidValid(paidM[id]) !== null) fpOut[id] = fxPaidValid(paidM[id]); });
  S.fxPaid = fpOut;
  /* ③ ⚔️ v3.6.69 무기 합성 — fusLog(합성 무기별 마지막 변경 시각·보유 여부)로 병합: id 별로 더 최근 변경이 이깁니다.
     (한 기기에서 분해한 것이 다른 기기의 옛 fus 목록 때문에 되살아나지 않음 · fusLog 없는 옛 사본은 fus 배열을 보유로 인정)
     장착 합성 무기는 병합 뒤 보유 목록에 남아 있을 때만 유지/채택 */
  var fusLoc = {fus: ownedFusionList().slice(), fusLog: fusionLogCopy(), fusSpent: fusionSpentCrystals()};
  var fusM = (typeof mergeFusState === "function") ? mergeFusState([fusLoc, shopLoc, shopSrv, st]) : null;
  var fu = fusM ? fusM.owned.slice() : ownedFusionList();
  S.ownedFusions = fu;
  if(fusM && fusM.log) S.fusLog = fusM.log;
  /* ✨ v3.6.106 — 영구 소장 합성 무기 목록(savedFusions) 합집합: 최상위(st.savedFusions) · hanjaRound.shop · 이 폰 미러 모두 합칩니다 */
  var addK = [];
  if(st && Array.isArray(st.savedFusions)) addK = addK.concat(st.savedFusions);
  if(shopSrv && Array.isArray(shopSrv.savedFusions)) addK = addK.concat(shopSrv.savedFusions);
  if(shopLoc && Array.isArray(shopLoc.savedFusions)) addK = addK.concat(shopLoc.savedFusions);
  var kOut = savedFusionList().slice();
  addK.forEach(function(x){ x = String(x == null ? "" : x); if(kOut.indexOf(x) < 0 && weaponFusionOf(x)) kOut.push(x); });
  S.savedFusions = normSavedFusions(kOut);
  var fuAll = fu.concat(S.savedFusions.filter(function(x){ return fu.indexOf(x) < 0; }));   /* 보유 + 영구 소장(분해됨) */
  var spent = Math.max(fusionSpentCrystals(),
                       Number(st && st.fusSpent) || 0,
                       Number(shopSrv && shopSrv.fusSpent) || 0,
                       Number(shopLoc && shopLoc.fusSpent) || 0);
  var fuFloor = 0;
  fu.forEach(function(id){ var ff = weaponFusionOf(id); fuFloor += Number(ff && ff.price) || 0; });
  S.fusSpent = Math.max(0, Math.round(Math.max(spent, fuFloor)));
  var srvFus = "";
  if(st && typeof st.equippedFusion === "string" && st.equippedFusion) srvFus = st.equippedFusion;
  if(!srvFus && shopSrv && typeof shopSrv.eqFus === "string") srvFus = shopSrv.eqFus;
  var curFu = (typeof S.equippedFusion === "string") ? S.equippedFusion : "";
  if((!curFu || fuAll.indexOf(curFu) < 0) && srvFus && fuAll.indexOf(srvFus) >= 0) S.equippedFusion = srvFus;
  if(fuAll.indexOf(S.equippedFusion) < 0) S.equippedFusion = null;
  /* ④ 🗣️ v3.6.81 목소리 — 산 목소리 합집합 · 장착 목소리는 이 폰이 기본(default)일 때만 서버 값 이어받기 */
  var addV = [];
  if(st && Array.isArray(st.ownedVoices)) addV = addV.concat(st.ownedVoices);
  if(shopSrv && Array.isArray(shopSrv.voices)) addV = addV.concat(shopSrv.voices);
  if(shopLoc && Array.isArray(shopLoc.voices)) addV = addV.concat(shopLoc.voices);
  var vo = ownedVoiceList();
  addV.forEach(function(x){ x = String(x == null ? "" : x); if(vo.indexOf(x) < 0 && VOICE_PACKS.some(function(q){ return q.id === x; })) vo.push(x); });
  S.ownedVoices = vo;
  var srvV = "";
  if(st && typeof st.voiceId === "string" && st.voiceId) srvV = st.voiceId;
  if(!srvV && shopSrv && typeof shopSrv.eqVoice === "string") srvV = shopSrv.eqVoice;
  var curV = (typeof S.voiceId === "string") ? S.voiceId : "";
  if((!curV || curV === "default" || vo.indexOf(curV) < 0) && srvV && vo.indexOf(srvV) >= 0) S.voiceId = srvV;
  if(vo.indexOf(S.voiceId) < 0) S.voiceId = "default";
  /* ⑤ 🚀 v3.6.88 우주선 스킨 — 산 우주선 합집합 · 장착 우주선은 이 폰이 기본(default)일 때만 서버 값 이어받기 */
  var addS = [];
  if(st && Array.isArray(st.ownedShips)) addS = addS.concat(st.ownedShips);
  if(shopSrv && Array.isArray(shopSrv.ships)) addS = addS.concat(shopSrv.ships);
  if(shopLoc && Array.isArray(shopLoc.ships)) addS = addS.concat(shopLoc.ships);
  var shp = ownedShipList();
  addS.forEach(function(x){ x = String(x == null ? "" : x); if(shp.indexOf(x) < 0 && SHIP_SKINS.some(function(q){ return q.id === x; })) shp.push(x); });
  S.ownedShips = shp;
  var srvS = "";
  if(st && typeof st.shipId === "string" && st.shipId) srvS = st.shipId;
  if(!srvS && shopSrv && typeof shopSrv.eqShip === "string") srvS = shopSrv.eqShip;
  var curS = (typeof S.shipId === "string") ? S.shipId : "";
  if((!curS || curS === "default" || shp.indexOf(curS) < 0) && srvS && shp.indexOf(srvS) >= 0) S.shipId = srvS;
  if(shp.indexOf(S.shipId) < 0) S.shipId = "default";
  if(!S.hanjaRound || typeof S.hanjaRound !== "object") S.hanjaRound = {round:1, done:{}};
  S.hanjaRound.shop = {bgs: a.slice(), eqBg: S.equippedBg, fxs: f.slice(), eqFx: S.equippedFx, voices: vo.slice(), eqVoice: S.voiceId, ships: shp.slice(), eqShip: S.shipId, fus: fu.slice(), eqFus: S.equippedFusion || "", fusSpent: S.fusSpent, fusLog: fusionLogCopy(), fxPaid: fxPaidCopy(), savedFusions: S.savedFusions.slice()};
}
function equipLobbyBg(id){
  id = String(id || "");
  if(!ownedBg(id)) return false;
  S.equippedBg = id;
  save();
  try{ renderShop(); renderHome(); renderGauge(); }catch(e){}
  var b = lobbyBgOf(id);
  toast(b.icon + " " + b.name + " 장착!");
  return true;
}
function buyLobbyBg(id){
  id = String(id || "");
  var b = LOBBY_BGS.filter(function(x){ return x.id === id; })[0];
  if(!b) return false;
  if(ownedBg(id)) return equipLobbyBg(id);            /* 이미 산 배경은 다시 사지 않고 무료 장착 */
  var avail = availableCrystals();
  if(avail < b.price){
    toast("💎 수정이 부족해! " + b.icon + " " + b.name + " · 수정 " + b.price + "개 필요 (지금 " + avail + "개)");
    try{ var it = document.querySelector('.shop-item[data-bg="' + id + '"]'); if(it){ it.classList.remove("shake"); void it.offsetWidth; it.classList.add("shake"); } }catch(e){}
    return false;
  }
  var a = ownedBgList().slice();
  if(a.indexOf(id) < 0) a.push(id);
  S.ownedBgs = a;
  S.equippedBg = id;                                   /* 구매 완료 → 바로 장착 */
  save();
  try{ renderShop(); renderHome(); renderGauge(); burst(14, ["💎","✨","🎉","🌟"]); }catch(e){}
  toast("🎉 " + b.icon + " " + b.name + " 구매 완료! 바로 장착했어!");
  return true;
}
/* ✨ v3.6.66 — 회전 이펙트 레이어(.lb-fx) · 상점 썸네일 미리보기(.fx-mini) 공용 마크업
   ✨ v3.6.70 — 그림 마법진(file) 7종은 은은한 발광(.fx-halo) + 천천히 도는 그림 링(.fx-ringimg img) + 반짝임 점(.fx-spark ×4)
   · 그림이 없는 star(기본 별빛 궤도)는 기존 CSS 궤도(.fx-glow / .fx-ring r1~r3 / .fx-orb o1~o6) 그대로 */
function fxLayerInnerHTML(fx){
  if(fx && fx.file){
    var fsrc = "assets/fx/" + fx.file + "?v=" + (window.__questVersion || "3.6.107");
    return '<span class="fx-halo"></span>'
      + '<span class="fx-ringimg"><img src="' + esc(fsrc) + '" alt="" draggable="false"></span>'
      + '<span class="fx-spark s1"></span><span class="fx-spark s2"></span><span class="fx-spark s3"></span><span class="fx-spark s4"></span>';
  }
  var parts = (fx && Array.isArray(fx.parts) && fx.parts.length) ? fx.parts : ["✦","✧","✦","✧","✦","✧"];
  var s = '<span class="fx-glow"></span><span class="fx-ring r1"></span><span class="fx-ring r2"></span><span class="fx-ring r3"></span>';
  for(var i = 0; i < 6; i++) s += '<span class="fx-orb o' + (i + 1) + '"><i>' + esc(parts[i % parts.length]) + '</i></span>';
  return s;
}
function fxLayerHTML(id, mini){
  var fx = lobbyFxOf(id);
  return '<div class="lb-fx fd-' + fx.id + (mini ? " fx-mini" : "") + '" aria-hidden="true">' + fxLayerInnerHTML(fx) + '</div>';
}
function equipLobbyFx(id){
  id = String(id || "");
  if(!ownedFx(id)) return false;
  S.equippedFx = id;
  save();
  try{ renderShop(); renderHome(); renderGauge(); }catch(e){}
  var f = lobbyFxOf(id);
  toast(f.icon + " " + f.name + " 장착!");
  return true;
}
function buyLobbyFx(id){
  id = String(id || "");
  var f = LOBBY_FX.filter(function(x){ return x.id === id; })[0];
  if(!f) return false;
  if(ownedFx(id)) return equipLobbyFx(id);            /* 이미 산 이펙트는 다시 사지 않고 무료 장착 */
  var avail = availableCrystals();
  if(avail < f.price){
    toast("💎 수정이 부족해! " + f.icon + " " + f.name + " · 수정 " + f.price + "개 필요 (지금 " + avail + "개)");
    try{ var it = document.querySelector('.shop-item.fx-item[data-fx="' + id + '"]'); if(it){ it.classList.remove("shake"); void it.offsetWidth; it.classList.add("shake"); } }catch(e){}
    return false;
  }
  var a = ownedFxList().slice();
  if(a.indexOf(id) < 0) a.push(id);
  S.ownedFx = a;
  S.equippedFx = id;                                   /* 구매 완료 → 바로 장착 */
  if(!S.fxPaid || typeof S.fxPaid !== "object" || Array.isArray(S.fxPaid)) S.fxPaid = {};
  S.fxPaid[id] = Number(f.price) || 0;                 /* 💎 v3.6.73 — 실제로 낸 수정 기록(이후 가격이 바뀌어도 이 금액으로) */
  save();
  try{ renderShop(); renderHome(); renderGauge(); burst(14, ["💎","✨","🎉","🌟"]); }catch(e){}
  toast("🎉 " + f.icon + " " + f.name + " 구매 완료! 바로 장착했어!");
  return true;
}
/* 🗣️ v3.6.81 — 💎 상점 목소리: 구매 · 장착 · 미리 듣기 */
function equipLobbyVoice(id){
  id = String(id || "");
  if(!ownedVoice(id)) return false;
  S.voiceId = id;
  save();
  try{ renderShop(); renderHome(); renderGauge(); }catch(e){}
  var v = lobbyVoiceOf(id);
  toast(v.icon + " " + v.name + " 장착! 이제 이 목소리로 들려줄게!");
  return true;
}
function buyLobbyVoice(id){
  id = String(id || "");
  var v = VOICE_PACKS.filter(function(x){ return x.id === id; })[0];
  if(!v) return false;
  if(ownedVoice(id)) return equipLobbyVoice(id);            /* 이미 산 목소리는 다시 사지 않고 무료 장착 */
  var avail = availableCrystals();
  if(avail < v.price){
    toast("💎 수정이 부족해! " + v.icon + " " + v.name + " · 수정 " + v.price + "개 필요 (지금 " + avail + "개)");
    try{ var it = document.querySelector('.shop-item.voice-item[data-voice="' + id + '"]'); if(it){ it.classList.remove("shake"); void it.offsetWidth; it.classList.add("shake"); } }catch(e){}
    return false;
  }
  var a = ownedVoiceList().slice();
  if(a.indexOf(id) < 0) a.push(id);
  S.ownedVoices = a;
  S.voiceId = id;                                     /* 구매 완료 → 바로 장착 */
  save();
  try{ renderShop(); renderHome(); renderGauge(); burst(14, ["💎","✨","🎉","🌟","🗣️"]); }catch(e){}
  toast("🎉 " + v.icon + " " + v.name + " 구매 완료! 바로 장착했어!");
  return true;
}
function previewLobbyVoice(id){
  id = String(id || "");
  if(!VOICE_PACKS.some(function(v){ return v.id === id; })) id = "default";
  var v = lobbyVoiceOf(id);
  /* 🎙️ v3.6.103 — 미리 듣기는 녹음 단어 treasure 가 아니라 영어 문장 샘플(VOICE_SAMPLE_SENTENCE)
     · 녹음 팩(pack1/2/3) → assets/voices/{dir}/sample.mp3 (실패 시 speakTts 문장 폴백) · 기본 목소리 → speakTts 문장
     · 장착 상태(S.voiceId)는 바꾸지 않음 */
  try{
    if(typeof speakVoiceSample === "function") speakVoiceSample(v, v.lang || "en-US");
    else speakTts(voiceSampleSentence(), v.lang || "en-US", v.id);
  }catch(e){}
  toast("🔊 " + v.icon + " " + v.name + " 미리 듣기");
  return true;
}
/* 🚀 v3.6.88 — 💎 상점 우주선 스킨: 구매 · 장착 */
function equipLobbyShip(id){
  id = String(id || "");
  if(!ownedShip(id)) return false;
  S.shipId = id;
  save();
  try{ renderShop(); renderHome(); }catch(e){}
  var s = lobbyShipOf(id);
  toast(s.icon + " " + s.name + " 장착! 이제 타자 우주에서 이 우주선으로 출격해!");
  return true;
}
function buyLobbyShip(id){
  id = String(id || "");
  var s = SHIP_SKINS.filter(function(x){ return x.id === id; })[0];
  if(!s) return false;
  if(ownedShip(id)) return equipLobbyShip(id);            /* 이미 산 스킨은 다시 사지 않고 무료 장착 */
  var avail = availableCrystals();
  if(avail < s.price){
    toast("💎 수정이 부족해! " + s.icon + " " + s.name + " · 수정 " + s.price + "개 필요 (지금 " + avail + "개)");
    try{ var it = document.querySelector('.shop-item.ship-item[data-ship="' + id + '"]'); if(it){ it.classList.remove("shake"); void it.offsetWidth; it.classList.add("shake"); } }catch(e){}
    return false;
  }
  var a = ownedShipList().slice();
  if(a.indexOf(id) < 0) a.push(id);
  S.ownedShips = a;
  S.shipId = id;                                       /* 구매 완료 → 바로 장착 */
  save();
  try{ renderShop(); renderHome(); burst(14, ["💎","🚀","✨","🎉","⭐"]); }catch(e){}
  toast("🎉 " + s.icon + " " + s.name + " 구매 완료! 바로 장착했어!");
  return true;
}
/* ══════════ 💎 v3.6.64 — 메인화면 던전 독의 영어(Pathways·Reading Planet)·타자 도전 완료 시마다 💎 수정 +1개
   · 류류님: "모든퀘스트 완료할때마다 (한자제외. 한자는 지금 그대로) 수정 1개씩 주고 ㅎ" → "메인화면에서 영어랑 타자"
   · 한자 도전(새 한자 통과 +1)·올클리어·생활 10칸 상자(+1)는 그대로 두고, 아래 세 완주에 각각 +1 을 더합니다.
     - Pathways: 한 세트(범위) 한 바퀴 완주 → 키 "YYYY-MM-DD:pw:<세트 키>:r<바퀴>"
     - Reading Planet: 한 유닛 한 바퀴 완주 → 키 "YYYY-MM-DD:rp:<유닛 키>:r<바퀴>"
     - 타자 도전: 10문제 한 세트 완주(tpFinish) → 키 "YYYY-MM-DD:ty:<언어>:<시각>"
   · 키가 바퀴·판마다 달라 여러 세트/여러 판을 완주하면 그만큼 쌓이고, 같은 완주(화면 재열람·뒤로가기)는
     두 번 세지 않습니다. S.crystalGifts · hanjaRound.cg 합집합으로 다른 폰·새 폰에도 이어집니다. */
function crystalStudyKey(kind, scopeKey, round){
  return String(kind || "st") + ":" + String(scopeKey || "ALL") + ":r" + Math.max(1, Math.round(Number(round) || 1));
}
/* 💎 v3.6.103 — 완주 키 접두 매칭: tail(":pw:ALL|A:r1") 끝이거나, tail 뒤에 ':ev2'(옛 이벤트 키) · ':x1'(완주 회차)
   · ':x1:ev2' · ':bonus1' 같은 접미사가 붙은 키를 같은 바퀴로 봅니다. 접미사는 ':' 로 시작해야만 인정해
   ':r10' 이 ':r1' 로 잘못 잡히지 않습니다. 옛 키(접미사 없음 · :evN)도 그대로 호환됩니다. */
function crystalRoundKeyRest(k, tail){
  k = String(k);
  if(k.length >= tail.length && k.slice(-tail.length) === tail) return "";
  var pos = k.indexOf(tail);
  if(pos < 0) return null;
  var rest = k.slice(pos + tail.length);
  if(!/^:(?:[a-z]+\d*)(?::[a-z]+\d*)*$/i.test(rest)) return null;
  return rest;
}
/* 같은 바퀴 안에서 완주 회차 묶음 id — ':evN' 은 이벤트 보너스라 옛 형식("") 묶음, ':xN' 은 N회차 묶음 */
function crystalRoundGroupOf(rest){
  rest = String(rest || "");
  if(!rest) return "";
  var t = rest.slice(1).split(":")[0] || "";
  if(/^ev\d+$/i.test(t)) return "";
  return t.toLowerCase();
}
function crystalRoundGroupRank(g){
  if(!g) return 0;
  var m = /(\d+)$/.exec(String(g));
  return m ? (Number(m[1]) || 0) : 1;
}
function crystalRoundDone(kind, scopeKey, round){
  var tail = ":" + crystalStudyKey(kind, scopeKey, round);
  return crystalGiftKeys().some(function(k){ return crystalRoundKeyRest(k, tail) !== null; });
}
/* 💎 v3.6.75 — 그 바퀴의 수정 키 개수(기본 + 이벤트 :ev2 · :ev3) — 완주 화면에 "+3개" 를 정확히 보여 줄 때 씁니다
   💎 v3.6.103 — 같은 바퀴를 여러 번 완주했으면(:x1 · :x2 …) **가장 마지막 완주 회차**에서 받은 개수를 셉니다
   (완주 화면에 그 회차에 받은 "+N개" 그대로 · 옛 키만 있으면 옛 방식 그대로) */
function crystalRoundCryN(kind, scopeKey, round){
  var tail = ":" + crystalStudyKey(kind, scopeKey, round);
  var counts = {}, order = [];
  crystalGiftKeys().forEach(function(k){
    var rest = crystalRoundKeyRest(k, tail);
    if(rest === null) return;
    var g = crystalRoundGroupOf(rest);
    if(!counts[g]){ counts[g] = 0; order.push(g); }
    counts[g]++;
  });
  if(!order.length) return 0;
  /* 가장 높은 회차 묶음(:x2 > :x1 > 옛 형식 0) — 단계가 같으면 나중에 쌓인 묶음 */
  var best = order[0], bestRank = crystalRoundGroupRank(best);
  order.forEach(function(g){
    var r = crystalRoundGroupRank(g);
    if(r > bestRank || (r === bestRank && order.indexOf(g) > order.indexOf(best))){ best = g; bestRank = r; }
  });
  return counts[best] || 0;
}
function crystalAwardN(v){
  if(v === true) return 1;
  var n = Math.round(Number(v) || 0);
  return n > 0 ? n : 0;
}
/* ══════════ 💎 v3.6.75 · v3.6.79 — 요일별 💎 수정 이벤트 (기준 시각 오후 3시) ══════════
   · 기준 시각 15:00 — 14:59 까지는 오늘 요일, 15:00 부터는 다음 날 요일의 이벤트 (빈 시간 없음 · 연속)
     예) 월요일 이벤트 = 일요일 15:00 ~ 월요일 15:00
   · 월·수·금: Pathways — A세트 완주 +3 / B세트 완주 +3 / 전체 완주 +6 (단어 10개 이하라 세트가 없는 범위는 전체 +3)
   · 화·목: Reading Planet — 유닛 한 바퀴 완주 +3
   · 토·일: 둘 다 — Pathways(A +3 / B +3 / 전체 +6) + Reading Planet(+3)
   · 그 밖(타자·한자·상자 보상)은 늘 +1개 그대로
   · 저장은 기존 S.crystalGifts 배열에 기본 키(YYYY-MM-DD:...) + 이벤트 보너스 키(:ev2 … :evN)를 함께 넣어
     배열 길이로 세는 crystalCount() · 서버 hanjaRound.cg 합집합 동기화가 구조 변경 없이 그대로 동작합니다. */
function weekEventDate(d){
  /* 이벤트 날짜 — 로컬 15:00 이상이면 하루 뒤 날짜로 본다 */
  d = (d instanceof Date) ? d : new Date();
  var ev = new Date(d.getTime());
  if(ev.getHours() >= 15) ev.setDate(ev.getDate() + 1);
  return ev;
}
function weekEventKindNow(d){
  var w = weekEventDate(d).getDay();
  if(w === 1 || w === 3 || w === 5) return "pw";
  if(w === 2 || w === 4) return "rp";
  return "both";                              /* 토·일 — Pathways·Reading Planet 둘 다 ×3 */
}
function weekEventSubject(kind){
  if(kind === "pw") return "Pathways";
  if(kind === "rp") return "Reading Planet";
  if(kind === "both") return "Pathways·Reading Planet";
  return "";
}
/* Pathways 완주 키 "pw:<필터>|<세트>:r<바퀴>" 에서 세트(A · B · all)만 꺼냅니다 */
function weekEventPwSetOf(kind){
  var s = String(kind || "");
  if(s.indexOf("pw:") !== 0) return "";
  var body = s.slice(3), bar = body.lastIndexOf("|");
  if(bar < 0) return "";
  var rest = body.slice(bar + 1), colon = rest.indexOf(":");
  return colon >= 0 ? rest.slice(0, colon) : rest;
}
/* 그 완주 키의 Pathways 범위(필터)에 든 단어 수 — A/B세트가 생기는지(>10) 판단할 때 */
function weekEventPwScopeCount(kind){
  try{
    var body = String(kind || "").slice(3), bar = body.lastIndexOf("|");
    var f = bar >= 0 ? body.slice(0, bar) : "ALL";
    if(typeof bookWords !== "function") return 0;
    var ws = bookWords("pathways");
    if(f !== "ALL") ws = ws.filter(function(w){ return (w.unit || "") === f; });
    return ws.length;
  }catch(e){ return 0; }
}
function weekEventAwardN(kind){
  kind = String(kind || "");
  /* 🌱 v3.6.86 — 새 한자 세트 완주: 1회차 +5 · 2~4회차 +3 · 5회차 이상(다이아몬드) +5 */
  if(kind.indexOf("nh:") === 0){
    var nhM = /^nh:(\d+):r(\d+)$/.exec(kind);
    if(nhM){ var nhRound = Number(nhM[2]) || 1; return (nhRound === 1 || nhRound >= 5) ? 5 : 3; }
    return 5;
  }
  /* 🀄 v3.6.90 — 한자 복습(복습 150자) 수정 보상: 고르기 10개마다 +2 · 훈음 쓰기 5개마다 +2 (키 hjr:pick|write:r<바퀴>:<개수>) */
  if(kind.indexOf("hjr:") === 0) return 2;
  var ev = weekEventKindNow();
  var pwOn = (ev === "pw" || ev === "both");
  var rpOn = (ev === "rp" || ev === "both");
  if(kind.indexOf("pw:") === 0 && pwOn){
    var set = weekEventPwSetOf(kind);
    if(set === "A" || set === "B") return 3;
    if(set === "all") return weekEventPwScopeCount(kind) > 10 ? 6 : 3;   /* 전체 +6개 (단어 10개 이하라 세트가 없으면 +3개) */
    return 3;
  }
  if(kind.indexOf("rp:") === 0 && rpOn) return 3;
  return 1;
}
function crystalGiftAward(kind, label){
  var day = todayStr();
  var baseKey = day + ":" + String(kind || "");
  if(crystalGiftKeys().indexOf(baseKey) >= 0) return false;   /* 같은 완주는 한 번만 */
  var n = weekEventAwardN(kind);
  crystalGiftAdd(day, kind);
  for(var ei = 2; ei <= n; ei++) crystalGiftAdd(day, String(kind || "") + ":ev" + ei);
  try{
    S.history.unshift({id:hid(), at:new Date().toISOString(), delta:0, cry:n,
                       label:String(label || "퀘스트 완료") + " · 💎 수정 +" + n + "개"});
    if(S.history.length > 400) S.history.length = 400;
  }catch(e){}
  save();
  try{ renderHome(); updatePtsBadge(); }catch(e){}
  return n;
}
/* ══════════ 💎 v3.6.103 — Pathways 완주 보상 반복 지급 (류류님 #81848 · #81859)
   "같은 바퀴여도 나는 줘야한다고 생각해" · "a세트 10번해도 10번 다 3개 줘 ㅎㅎ"
   · 같은 라운드·같은 날에 같은 세트를 다시 완주해도 완주할 때마다 💎 수정을 매번 지급합니다.
   · 완주 회차 키 = 기존 바퀴 키 "YYYY-MM-DD:pw:<세트>:r<바퀴>" + ":x1" · ":x2" … (그 바퀴에서 이미 받은 최대 회차 +1)
     — 회차마다 새 키라 crystalGiftKeys 합집합 · crystalCount() 가 그대로 쌓입니다.
   · 금액은 기존 weekEventAwardN 그대로(A/B +3 · 전체(>10) +6 · 이벤트 아닌 날 +1) — 이벤트 키는 ":x1:ev2" 처럼 회차 키 뒤에 붙습니다.
   · 완주 1회당 1회: 호출은 실제 완주 순간(passSpeak 마지막 단어 통과 · kill 마지막 단어 처치) 한 번이고,
     passSpeak 는 이미 통과 화면이면 다시 지급하지 않습니다. Reading Planet · 타자 · 한자는 이 함수를 쓰지 않아 그대로 1회 보상입니다. */
function crystalPathwaysAward(kind, label){
  kind = String(kind || "");
  var day = todayStr();
  var pre = day + ":" + kind + ":x";
  var maxN = 0;
  crystalGiftKeys().forEach(function(k){
    k = String(k);
    if(k.indexOf(pre) !== 0) return;
    var m = /^(\d+)/.exec(k.slice(pre.length));
    if(m){ var n = Number(m[1]) || 0; if(n > maxN) maxN = n; }
  });
  return crystalGiftAward(kind + ":x" + (maxN + 1), label);
}
/* 🎉 v3.6.75 — 평일 첫 화면 요일 이벤트 팝업 · 로비 던전 독/오늘의 미션 이벤트 표시 */
var WEEK_EV_SKIP_KEY = "rq_week_event_skip";
var WEEK_EV_SHOWN = false;
var weekEventPopKind = "";
function weekEventLocalDay(d){
  /* 💎 v3.6.79 — 다시 보지 않기는 달력 날짜가 아니라 이벤트 날짜(15시에 다음 날로 넘어간 날짜) 키로 저장 */
  d = weekEventDate(d);
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}
function weekEventSkippedToday(){
  try{ return localStorage.getItem(tkey(WEEK_EV_SKIP_KEY)) === weekEventLocalDay(); }catch(e){ return false; }
}
function weekEventMarkSkippedToday(){ try{ localStorage.setItem(tkey(WEEK_EV_SKIP_KEY), weekEventLocalDay()); }catch(e){} }
function weekEventPopFill(kind){
  var isPw = kind === "pw", isRp = kind === "rp", isBoth = kind === "both";
  var card = $("#weekEvCard"), title = $("#weekEvTitle"), sub = $("#weekEvSub");
  if(card){
    card.classList.toggle("pw", isPw);
    card.classList.toggle("rp", isRp);
    card.classList.toggle("both", isBoth);
  }
  if(title) title.textContent = "🎉 오늘은 " + (isBoth ? "Pathways·Reading Planet" : (isPw ? "Pathways" : "Reading Planet")) + " 날!";
  if(sub){
    sub.classList.toggle("both", isBoth);
    if(isBoth) sub.innerHTML = "Pathways A·B세트 💎 <b>3개</b> · 전체 💎 <b>6개</b><br>Reading Planet 완주 💎 <b>3개</b>!";
    else if(isPw) sub.innerHTML = "A·B세트 완주 💎 수정 <b>3개</b> · 전체 완주 <b>6개</b>!";
    else sub.innerHTML = "완주하면 💎 수정 <b>3개</b>!";
  }
}
function weekEventPopOpen(kind){
  var pop = $("#weekEvPop"); if(!pop) return false;
  weekEventPopKind = kind;
  weekEventPopFill(kind);
  pop.hidden = false; pop.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
  WEEK_EV_SHOWN = true;
  try{ pushModal(); }catch(e){}
  return true;
}
function weekEventPopMaybe(){
  if(WEEK_EV_SHOWN) return false;
  if(!S) return false;
  if(VIEW !== "home") return false;
  var app = $("#app"); if(!app || app.hidden || document.body.classList.contains("gated")) return false;
  var kind = weekEventKindNow(); if(!kind) return false;        /* v3.6.79 — 매일 이벤트(토·일은 both) */
  if(weekEventSkippedToday()) return false;
  if(overlayOpen()) return false;                              /* 뱃지 축하 팝업 등이 먼저 닫힌 뒤에 */
  return weekEventPopOpen(kind);
}
function weekEventPopClose(){
  var pop = $("#weekEvPop"); if(!pop || pop.hidden) return;
  pop.hidden = true; pop.setAttribute("aria-hidden", "true");
  weekEventPopKind = "";
  var open = false;
  try{ open = overlayOpen(); }catch(e){}
  document.body.style.overflow = open ? "hidden" : "";
  try{ modalConsume(); }catch(e){}
}
/* Pathways 이벤트 배지에 쓸 숫자 — 지금 고른 Pathways 범위가 A/B세트가 있는 10단어 초과 전체면 6, 아니면 3 */
function weekEventPwDockN(){
  try{
    if(typeof pathScope === "function"){
      var sc = pathScope();
      if(sc && sc.set === "all" && sc.base && sc.base.length > 10) return 6;
    }
  }catch(e){}
  return 3;
}
function renderWeekEventUI(){
  /* 🧹 v3.6.90 — 오늘의 미션 화면 요일 이벤트 띠(#missionEvStrip) 삭제 · 로비 던전 독 배지(.evday·#pathEv·#rpEv)와 요일별 💎 수정 ×3 보상 로직은 그대로 */
  var ev = weekEventKindNow();
  var hasPw = (ev === "pw" || ev === "both"), hasRp = (ev === "rp" || ev === "both");
  var pb = document.querySelector(".lb-dt.path"), rb = document.querySelector(".lb-dt.rp");
  var pe = $("#pathEv"), re = $("#rpEv");
  if(pb) pb.classList.toggle("evday", hasPw);
  if(rb) rb.classList.toggle("evday", hasRp);
  /* 💎 v3.6.103 — 배지 표시를 ×3/×6 대신 수정 아이콘 3개 나란히(💎💎💎)로 직관적으로 (보상 수치·로직은 그대로) */
  if(pe){
    pe.hidden = !hasPw;
    if(hasPw){
      pe.textContent = "💎💎💎";
      pe.setAttribute("aria-label", "오늘 Pathways 완주 보상 · 수정 " + weekEventPwDockN() + "개");
      pe.title = "완주하면 💎 수정 " + weekEventPwDockN() + "개!";
    }
  }
  if(re){
    re.hidden = !hasRp;
    if(hasRp){
      re.textContent = "💎💎💎";
      re.setAttribute("aria-label", "오늘 Reading Planet 완주 보상 · 수정 3개");
      re.title = "완주하면 💎 수정 3개!";
    }
  }
}
function auraOf(id){ return WEAPON_AURAS.filter(function(a){ return a.id === id; })[0] || WEAPON_AURAS[0]; }
function activeAura(){ var a = auraOf(S && S.crystalAura); return crystalCount() >= a.need ? a : WEAPON_AURAS[0]; }
function equipAdoptLocal(){
  try{
    var eq = S && S.hanjaRound && S.hanjaRound.eq;
    if(eq && typeof eq === "object") equipAdopt(eq);
  }catch(e){}
}
function equipAdopt(eq){
  if(!eq || typeof eq !== "object" || !S) return;
  if(S.equippedWeapon == null && eq.w != null && eq.w !== ""){
    var w = Number(eq.w);
    if(isFinite(w) && w >= 0 && w < WEAPON_TIERS) S.equippedWeapon = Math.floor(w);
  }
  if((!S.crystalAura || S.crystalAura === "basic") && typeof eq.a === "string" && WEAPON_AURAS.some(function(x){ return x.id === eq.a; })) S.crystalAura = eq.a;
}
function renderLobbyHud(sp){
  var pts = Math.max(0, Math.round(Number(sp) || 0));
  var lv = weaponLvFor(pts);
  var curTier = weaponTierForLv(lv);
  var eqTier = equippedWeaponTier(lv);
  var enh = weaponEnhForLv(lv);
  var eqFusId = equippedFusionId();   /* ⚔️ v3.6.67 — 합성 무기를 장착 중이면 그 무기가 로비 주인공 */
  var eqFus = eqFusId ? weaponFusionOf(eqFusId) : null;
  var w = eqFus || WEAPONS[eqTier] || WEAPONS[0];
  var aura = activeAura();
  var cycle = (typeof WEAPON_EVO_EXP !== "undefined" ? WEAPON_EVO_EXP : 5000);   /* ⚔️ v3.6.60 — 5,000 EXP마다 무기 진화 */
  var cur = pts % cycle;
  var p = Math.min(100, Math.round(cur / cycle * 1000) / 10);
  var lvEl = $("#lvBadge"); if(lvEl) lvEl.textContent = "Lv." + lv;
  countTo($("#hudPts"), pts);
  var cr = availableCrystals();   /* 🖼️ v3.6.65 — HUD 💎 는 상점에서 쓴 만큼을 뺀 사용 가능한 잔여 수정 */
  var crEl = $("#hudCrys"); if(crEl) crEl.textContent = fmtP(cr);
  var crPill = $("#hudCrysPill"); if(crPill) crPill.setAttribute("aria-label", "사용 가능한 수정 " + cr + "개");
  var lobEl = $("#lobby"); if(lobEl){ var bgId = equippedBgId(); if(lobEl.getAttribute("data-bg") !== bgId) lobEl.setAttribute("data-bg", bgId); }   /* 🖼️ v3.6.65 — 로비 배경 테마 */
  /* ✨ v3.6.66 — 회전 이펙트: #lobby[data-fx] 로 궤도/마법진 레이어를 바꿔 끼우고, 레이어 내용(.lb-fx.fd-<id>)도 맞춤 (star 는 기존 .lb-orbit 그대로) */
  var fxId = equippedFxId();
  if(lobEl && lobEl.getAttribute("data-fx") !== fxId) lobEl.setAttribute("data-fx", fxId);
  var fxEl = $("#lobbyFx");
  if(fxEl && fxEl.getAttribute("data-fx") !== fxId){
    fxEl.setAttribute("data-fx", fxId);
    fxEl.className = "lb-fx fd-" + fxId;
    fxEl.innerHTML = fxLayerInnerHTML(lobbyFxOf(fxId));
  }
  var expPill = $("#hudExpPill"); if(expPill) expPill.setAttribute("aria-label", "총 경험치 " + fmtP(pts) + " EXP");
  /* 🏅 v3.6.50 — 우측 퀵 `용사의 뱃지` 부제 = 해금 N/100 · 🎉 v3.6.73 — 24시간 안에 딴 뱃지가 있으면 NEW 반짝임 */
  var bqs = $("#badgeQuickSub");
  if(bqs && typeof bdgUnlockedCount === "function"){
    var bn = bdgUnlockedCount();
    bqs.textContent = bn + "/" + (typeof BDG_DEFS !== "undefined" ? BDG_DEFS.length : 110);
    var bqb = document.querySelector(".lb-qb.badge");
    var bNew24 = (typeof badgeHasNew24 === "function") && badgeHasNew24();
    if(bqb){
      bqb.setAttribute("aria-label", "용사의 뱃지 도감 " + bn + "/" + (typeof BDG_DEFS !== "undefined" ? BDG_DEFS.length : 110) + (bNew24 ? " · 새 뱃지 24시간 반짝임" : ""));
      bqb.classList.toggle("glow24", !!bNew24);
    }
    var bnb = $("#bdgNew"); if(bnb) bnb.hidden = !bNew24;
  }
  var ec = $("#expCur"); if(ec) ec.textContent = fmtP(cur);
  var em = $("#expMax"); if(em) em.textContent = fmtP(cycle) + " EXP";   /* ⚔️ v3.6.60 — 5,000 EXP */
  var fill = $("#expFill"); if(fill) fill.style.width = p + "%";
  var knob = $("#expKnob"); if(knob) knob.style.left = p + "%";
  var giftPct = Math.min(100, ((Math.floor(cur / 1000) + 1) * 1000) / cycle * 100);
  var giftEl = $("#expGift"); if(giftEl) giftEl.style.left = giftPct + "%";
  var track = $("#expTrack"); if(track) track.setAttribute("aria-label", "⚡ EXP " + fmtP(cur) + " / " + fmtP(cycle) + " EXP");
  var img = $("#lobbyWeapon");
  if(img){
    var wKey = eqFus ? eqFus.id : String(eqTier);
    var src = "assets/weapons/" + w.file + "?v=" + (window.__questVersion || "3.6.107");   /* ⚔️ v3.6.59 — 무기 일러스트 교체분이 캐시에 묶이지 않게 버전 쿼리 */
    if(img.getAttribute("data-w") !== wKey){ img.setAttribute("src", src); img.setAttribute("data-w", wKey); }
    img.alt = w.name;
  }
  var hero = $("#lobbyHero");
  if(hero){
    hero.dataset.enh = String(enh);
    hero.dataset.egrp = String(enh <= 1 ? 0 : (enh <= 3 ? 1 : 2));   /* ⚔️ v3.6.60 — +0~+4강 기준(0~1 / 2~3 / 4) */
    hero.dataset.aura = aura.id;
    hero.dataset.tier = eqFus ? eqFus.id : String(eqTier);
    hero.style.setProperty("--wcol", w.color);
    hero.style.setProperty("--acol", aura.color);
    /* ✨ v3.6.60 — 움직이는 오라·마법진·파티클이 쓰는 오라 2색(rgba) */
    var a2 = aura.color2 || aura.color;
    hero.style.setProperty("--acol2", a2);
    hero.style.setProperty("--acolA", hexRgba(aura.color, .72));
    hero.style.setProperty("--acolB", hexRgba(aura.color, .30));
    hero.style.setProperty("--acol2A", hexRgba(a2, .55));
  }
  var tag = $("#lobbyWtag");
  if(tag) tag.textContent = "Lv." + lv + " " + w.name + " +" + enh + "강";
  lobbyArmFit();   /* 🌌 v3.6.56 — 왼쪽 위로 옮긴 무기고 ▶ 배지가 넓은 무기(예: w09) 몸통을 가리지 않게 왼쪽으로 더 밀고 --armdx 로 넘겨준다 */
  return {pts:pts, lv:lv, tier:(eqFus ? eqFus.id : eqTier), curTier:curTier, enh:enh, weapon:w, aura:aura, crystals:cr, cur:cur, percent:p, giftPct:giftPct};
}
/* 🌌 v3.6.56 #71952 — 무기고 ▶ 를 단상 왼쪽 위로: 배지 오른쪽 끝이 무기 왼쪽 끝보다 4px 이상 왼쪽에 오도록
   실제 사각형으로 --armdx(기본 0)를 계산한다(380 이하 −92 · 600+ −104 오프셋도 그대로 맞음).
   ⚔️ v3.6.59 — 새 무기 v2 일러스트는 캔버스 좌우가 투명 여백이라, 판정을 캔버스 사각형이 아니라
   WEAPONS[tier].body(하단 78~98% 구간에서 실제 보이는 몸통의 좌우 비율)로 한다. 배지가 화면(무대) 밖으로
   밀려 잘리지 않도록 --armdx 상한은 무대 왼쪽 +6px 까지. */
function lobbyArmFit(){
  var img = $("#lobbyWeapon"), hero = $("#lobbyHero"), ah = $("#lobbyArmHint");
  if(!img || !hero) return;
  var fit = function(){
    try{
      var wr = img.getBoundingClientRect();
      if(!wr.width) return;
      if(!ah) return;
      hero.style.setProperty("--armdx", "0px");
      var ar = ah.getBoundingClientRect();
      var nw = img.naturalWidth || 0, nh = img.naturalHeight || 0;
      var dw = wr.width, dx = wr.left;
      if(nw && nh){   /* object-fit:contain(아래 기준) 로 실제 그려지는 그림 영역 */
        var sc = Math.min(wr.width / nw, wr.height / nh);
        dw = nw * sc; dx = wr.left + (wr.width - dw) / 2;
      }
      var wdKey = String(img.getAttribute("data-w") || "");
      var wd = null;
      if(typeof WEAPON_FUSIONS !== "undefined" && wdKey) wd = WEAPON_FUSIONS.filter(function(f){ return f.id === wdKey; })[0] || null;   /* ⚔️ v3.6.67 합성 무기 몸통 */
      if(!wd){ var tier = Number(wdKey); wd = (typeof WEAPONS !== "undefined" && isFinite(tier) && tier >= 0) ? WEAPONS[tier] : null; }
      var bl = (wd && wd.body && isFinite(wd.body[0])) ? wd.body[0] : 0;   /* 몸통 왼쪽 비율(투명 여백 제외) */
      var bodyL = dx + dw * bl;
      var push = Math.ceil((ar.right + 4) - bodyL);
      var hr = hero.getBoundingClientRect();
      var room = Math.max(0, Math.floor(ar.left - hr.left - 6));
      hero.style.setProperty("--armdx", Math.min(Math.max(0, push), room) + "px");
      lobbyStageFit();   /* 📱 v3.6.58 — 태블릿 궤도를 무기 몸통·단상 한가운데 맞춤 */
    }catch(e){}
  };
  if(img.complete && img.naturalWidth) fit();
  else { img.onload = fit; }
}
/* 📱 v3.6.58 — 태블릿(600px 이상)에서만 궤도(.lb-orbit) 크기·세로 위치를 무기·단상 묶음에 맞춘다.
   무기 위쪽 끝 ~ 단상 아래쪽 끝을 한 상자로 보고 그 가운데에 궤도를 두며,
   무대 밖으로 넘치지 않게 --orb-s(지름) · --orb-t(hero 안 top)를 계산합니다. 폰에서는 지운다.
   ✨ v3.6.60 — 모든 화면에서 무기 그림 실제 영역(--fx-x/--fx-y/--fx-w/--fx-h, .lb-show 기준 px)과
   무기 그림 주소(--wsrc)를 실측해 오라 이펙트(.lb-aura2 · .lb-wglow · .lb-motes)가 무기에 딱 붙게 한다. */
function lobbyStageFit(){
  var hero = $("#lobbyHero"), show = $(".lb-show"), img = $("#lobbyWeapon"), pod = $(".lb-podium");
  if(!hero || !show || !img || !pod) return;
  try{
    var sr = show.getBoundingClientRect(), wr = img.getBoundingClientRect(), pr = pod.getBoundingClientRect();
    if(!sr.width || !sr.height || !wr.height || !wr.width) return;
    var nw = img.naturalWidth || 0, nh = img.naturalHeight || 0;
    var dw = wr.width, dh = wr.height, dx = wr.left, dy = wr.bottom - dh;
    if(nw && nh){   /* object-fit:contain + object-position:center bottom → 실제 그려지는 그림 영역 */
      var sc = Math.min(wr.width / nw, wr.height / nh);
      dw = nw * sc; dh = nh * sc; dx = wr.left + (wr.width - dw) / 2; dy = wr.bottom - dh;
    }
    show.style.setProperty("--fx-x", (dx - sr.left + dw / 2).toFixed(1) + "px");
    show.style.setProperty("--fx-y", (dy - sr.top + dh / 2).toFixed(1) + "px");
    show.style.setProperty("--fx-w", dw.toFixed(1) + "px");
    show.style.setProperty("--fx-h", dh.toFixed(1) + "px");
    var wsrc = img.getAttribute("src") || "";
    if(wsrc) show.style.setProperty("--wsrc", 'url("' + wsrc + '")');

    var tablet = !window.matchMedia || window.matchMedia("(min-width:600px)").matches;
    if(!tablet){
      hero.style.removeProperty("--orb-s"); hero.style.removeProperty("--orb-t"); return;
    }
    var hr = hero.getBoundingClientRect();
    if(!hr.height || !hr.width) return;
    var top = wr.top - hr.top, bot = pr.bottom - hr.top;
    var cx = (top + bot) / 2, gh = bot - top;
    var room = Math.min(hr.width - 16, hr.height - 12);
    var size = Math.max(300, Math.min(600, gh + 76, room));
    var t = Math.max(2, Math.min(hr.height - size - 2, cx - size / 2));
    hero.style.setProperty("--orb-s", Math.round(size) + "px");
    hero.style.setProperty("--orb-t", Math.round(t) + "px");
  }catch(e){}
}
if(typeof window !== "undefined" && window.addEventListener){
  window.addEventListener("resize", function(){ try{ lobbyArmFit(); }catch(e){} });
}
function renderGauge(){
  const wp = wordPts();
  const pbs = $("#pathBigSub"), rbs = $("#rpBigSub");
  if(pbs) pbs.textContent = "음성인식 · 통과하면 +" + wp + " EXP";
  if(rbs) rbs.textContent = "쓰면 +" + rpPts() + " EXP · 말하면 +" + RP_SAY_PTS + " EXP";
  const sp = walletPoints();                    /* 💖 확인 전 포인트는 보류 — 보이는 포인트 */
  renderLobbyHud(sp);                           /* ⚡ EXP · Lv · 무기 명패 · 수정 */
  updatePtsBadge();      /* ⚡ 화면 우측 상단에 늘 보이는 EXP (v3.3 · v3.6.56 EXP 통일) */
  /* 👛 지갑은 '모으는 곳'입니다. 10,000P를 자동으로 빼 쓰는 교환 버튼은 숨깁니다 (v3.6.17) */
  const rb = $("#btnRedeem");
  if(rb) rb.hidden = true;
}let countRaf = null;function updatePtsBadge(){
  const n = $("#ptsBadgeN");
  if(n) n.textContent = fmtP(shownPoints());
}function countTo(el, to){
  if(!el) return;
  const from = Number(el.textContent.replace(/[^0-9-]/g,"")) || 0;
  if(from === to){ el.textContent = fmtP(to); return; }
  cancelAnimationFrame(countRaf);
  const t0 = performance.now();
  const step = now => {
    const k = Math.min(1, (now - t0)/420);
    el.textContent = fmtP(from + (to-from) * (1-Math.pow(1-k,3)));
    if(k < 1) countRaf = requestAnimationFrame(step);
  };
  countRaf = requestAnimationFrame(step);
}function burst(n, emojis){
  if(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const layer = $("#fx");
  const list = emojis || ["⭐","✨","🎉","💥","🌟"];
  for(let i=0;i<(n||14);i++){
    const s = document.createElement("i");
    s.textContent = pick(list);
    s.style.left = (18 + Math.random()*64) + "vw";
    s.style.top  = (34 + Math.random()*18) + "vh";
    s.style.setProperty("--dx", (Math.random()*220-110) + "px");
    s.style.setProperty("--dy", (-90 - Math.random()*180) + "px");
    s.style.setProperty("--rot", (Math.random()*300-150) + "deg");
    s.style.animationDelay = (Math.random()*0.12) + "s";
    layer.appendChild(s);
    setTimeout(()=>s.remove(), 1200);
  }
}function flyPoints(delta, at){
  const el = document.createElement("div");
  el.className = "fly";
  el.textContent = (delta>0?"+":"") + delta + " EXP";
  const x = at && at.x ? at.x : window.innerWidth/2;
  const y = at && at.y ? at.y : window.innerHeight*0.42;
  el.style.left = x + "px"; el.style.top = y + "px";
  document.body.appendChild(el);
  setTimeout(()=>el.remove(), 1000);
}let toastTimer = null;/* v3.6.25 — anchor(누른 타일·카드)를 주면 그 **바로 아래**에 뜹니다(생활 타일 칭찬 — 저학년 시선 높이).
   화면 밖으로 나가면 칸 위쪽으로 올리고, 그래도 안 되면 화면 가운데로 둡니다. */
function toast(msg, anchor){
  const t = $("#toast");
  if(!t) return;
  t.textContent = msg;
  var near = null;
  if(anchor && anchor.getBoundingClientRect){
    var r = anchor.getBoundingClientRect();
    if(r && (r.width || r.height)) near = r;
  }
  if(near){
    var top = near.bottom + 10;
    if(top > window.innerHeight - 120) top = near.top - 56;
    top = Math.max(62, Math.min(window.innerHeight - 96, top));
    t.style.top = Math.round(top) + "px";
    t.classList.add("near");
  }else{
    t.classList.remove("near");
    t.style.top = "";
  }
  t.classList.add("on");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(()=>t.classList.remove("on"), 2100);
}
/* 🎵 v3.6.103 — 배경음(BGM): 잔잔하고 몽환적인 신비 분위기 루프(assets/audio/bgm.mp3 · 약 90초 · 112kbps)
   · 🎵 v3.6.103 — 배경음만 따로 켜고 끄기(#btnBgm · S.bgm + localStorage tkey("rq_bgm") · 기본 꺼짐 false) · 🔊 마스터(SOUND) 아래에서만 재생
   · 자동재생 정책 → 로드 직후·꺼짐 상태에서는 재생 금지, 첫 사용자 제스처(pointerdown·touchstart·keydown, once)에서 SOUND && bgmOn() 일 때만 play
   · 탭 숨김(visibilitychange hidden)=pause / 다시 보이면(SOUND && bgmOn() & 이미 열림) resume · 말소리(TTS·녹음 mp3) 중에는 볼륨을 살짝 낮췄다가(bgmDuck) 돌아옴 */
var RQ_BGM = null, RQ_BGM_VOL = 0.30, RQ_BGM_DUCK = 1, RQ_BGM_PLAYING = false, RQ_BGM_GESTURED = false, RQ_BGM_FADE = null, RQ_BGM_FADE_TO = 0;
function bgmURL(){ return "assets/audio/bgm.mp3?v=" + ((typeof window !== "undefined" && window.__questVersion) || "3.6.107"); }
function bgmEnsure(){
  if(RQ_BGM) return RQ_BGM;
  try{
    if(typeof Audio !== "function") return null;
    var a = new Audio(bgmURL());
    a.loop = true;
    a.preload = "auto";
    a.volume = 0;
    RQ_BGM = a;
  }catch(e){ RQ_BGM = null; }
  return RQ_BGM;
}
function bgmCancelFade(){ if(RQ_BGM_FADE){ try{ clearInterval(RQ_BGM_FADE); }catch(e){} RQ_BGM_FADE = null; } }
function bgmFadeTo(target, ms){
  var a = RQ_BGM; if(!a) return;
  bgmCancelFade();
  target = Math.max(0, Math.min(1, Number(target) || 0));
  var from = Math.max(0, Math.min(1, Number(a.volume) || 0));
  if(!(ms > 0)){ try{ a.volume = target; }catch(e){} return; }
  var steps = Math.max(1, Math.round(ms / 40)), i = 0;
  RQ_BGM_FADE_TO = target;
  RQ_BGM_FADE = setInterval(function(){
    i++;
    try{ a.volume = Math.max(0, Math.min(1, from + (target - from) * (i / steps))); }catch(e){}
    if(i >= steps) bgmCancelFade();
  }, 40);
}
function bgmTargetVol(){ return Math.max(0, Math.min(1, RQ_BGM_VOL * RQ_BGM_DUCK)); }
function bgmStart(fade){
  if(!SOUND || !bgmOn()) return false;
  if(typeof document !== "undefined" && document.hidden) return false;
  if(RQ_BGM_PLAYING) return true;
  var a = bgmEnsure(); if(!a) return false;
  try{
    if(fade){ try{ a.volume = 0; }catch(e){} bgmFadeTo(bgmTargetVol(), 600); }
    else { bgmCancelFade(); try{ a.volume = bgmTargetVol(); }catch(e){} }
    RQ_BGM_PLAYING = true;
    var pr = a.play();
    if(pr && typeof pr.catch === "function") pr.catch(function(){ RQ_BGM_PLAYING = false; });
    return true;
  }catch(e){ RQ_BGM_PLAYING = false; return false; }
}
function bgmStop(){
  bgmCancelFade();
  if(RQ_BGM_PLAYING && RQ_BGM){ try{ RQ_BGM.pause(); }catch(e){} }
  RQ_BGM_PLAYING = false;
  try{ if(RQ_BGM) RQ_BGM.volume = 0; }catch(e){}
}
function bgmSync(){
  if(SOUND && bgmOn() && RQ_BGM_GESTURED && !(typeof document !== "undefined" && document.hidden)) bgmStart(true);
  else bgmStop();
}
function bgmDuck(on){
  RQ_BGM_DUCK = on ? 0.35 : 1;
  try{ if(RQ_BGM && RQ_BGM_PLAYING && !RQ_BGM_FADE) RQ_BGM.volume = bgmTargetVol(); }catch(e){}
}
function bgmUserGesture(){
  if(RQ_BGM_GESTURED) return;
  RQ_BGM_GESTURED = true;
  bgmSync();
}
function bgmInit(){
  if(SOUND && bgmOn()){ try{ bgmEnsure(); }catch(e){} }   /* 🎵 v3.6.103 — 꺼져 있으면 소리 파일도 미리 받지 않고, 켤 때(또는 켜 둔 채 부팅할 때) 만듦 */
  ["pointerdown","touchstart","keydown"].forEach(function(ev){
    try{ document.addEventListener(ev, bgmUserGesture, {once:true, passive:true}); }catch(e){}
  });
  try{
    document.addEventListener("visibilitychange", function(){
      if(document.hidden) bgmStop();
      else if(SOUND && bgmOn() && RQ_BGM_GESTURED) bgmStart(false);
    });
  }catch(e){}
  return !!RQ_BGM;
}
/* 🎵 v3.6.103 — 배경음만 따로 켜기/끄기: S.bgm(기본 false) + localStorage(tkey("rq_bgm")) · 🔊 마스터(SOUND)와 별개 */
function bgmPrefKey(){ return tkey("rq_bgm"); }
function bgmOn(){
  try{
    if(typeof S !== "undefined" && S && typeof S.bgm === "boolean") return S.bgm;
    var v = localStorage.getItem(bgmPrefKey());
    if(v === "1") return true;
    if(v === "0") return false;
  }catch(e){}
  return false;
}
function bgmSet(on, opts){
  on = !!on;
  if(typeof S !== "undefined" && S){ S.bgm = on; try{ save(); }catch(e){} }
  try{ localStorage.setItem(bgmPrefKey(), on ? "1" : "0"); }catch(e){}
  if(on) RQ_BGM_GESTURED = true;                   /* 🎵 버튼 클릭 자체가 사용자 제스처 → 바로 재생 */
  renderBgmBtn();
  try{ bgmSync(); }catch(e){}
  if(!(opts && opts.silent)) toast(on ? "🎵 배경음 켜짐" : "🎵 배경음 꺼짐");
  return on;
}
function bgmToggle(){ bgmSet(!bgmOn()); }
function renderBgmBtn(){
  var b = $("#btnBgm"); if(!b) return;
  var on = bgmOn();
  b.classList.toggle("off", !on);
  b.setAttribute("aria-pressed", on ? "true" : "false");
  b.setAttribute("aria-label", on ? "배경음 끄기" : "배경음 켜기");
  b.title = on ? "배경음 끄기" : "배경음 켜기";
}
/* 🔊 v3.6.95 — 소리 ON/OFF 토글(효과음+배경음 함께 · v3.6.103) · 기존 S.sound 설정 연동 + localStorage(tkey) 저장 · 첫 클릭에서 AudioContext resume */
function soundPrefKey(){ return tkey("rq_sfx"); }
function soundSet(on, opts){
  on = !!on;
  SOUND = on;
  if(S){ S.sound = on; try{ save(); }catch(e){} }
  try{ localStorage.setItem(soundPrefKey(), on ? "1" : "0"); }catch(e){}
  renderSndBtn();
  try{ if(typeof bgmSync === "function") bgmSync(); }catch(e){}
  if(!(opts && opts.silent)) toast(on ? "🔊 소리 켜짐" : "🔇 소리 꺼짐");
  if(on){ try{ sfxUnlock(); }catch(e){} }
}
function soundToggle(){
  soundSet(!SOUND);
  if(SOUND){ try{ bsSndHit(false, 1); }catch(e){} }    /* 켤 때 한 번 "슉-탁" 확인음 */
}
function renderSndBtn(){
  var b = $("#btnSnd"); if(!b) return;
  b.classList.toggle("off", !SOUND);
  b.textContent = SOUND ? "🔊" : "🔇";
  b.setAttribute("aria-pressed", SOUND ? "true" : "false");
  b.setAttribute("aria-label", SOUND ? "소리 끄기 (효과음·배경음 전체)" : "소리 켜기");
  b.title = SOUND ? "소리 끄기 (효과음·배경음 전체)" : "소리 켜기";
}
/* ── 홈 ─────────────────────────────── */
/* 📊 v3.6.45 — 홈 카드 하단 '오늘 N개'
   v3.6.51 (#71328·#71301) — 새벽 2시 자동 리셋 삭제: 날짜가 아니라 **엄마 🔄 완료 리셋(goal.manualResetAt) 이후**만 센다.
   v3.6.52 (#71628·#71631·#71639) — 한자 도전 · 타자 도전에도 같은 '오늘 N개'를 표시한다.
   · Pathways / Reading Planet: 완료 리셋 이후 완료된 단어 수 (단어의 완료 시각 + 포인트 내역의 🎤/✍️ 줄, 같은 단어는 한 번)
   · 한자 도전: 완료 리셋 이후 한자 도전/성공 줄 수 (리셋이 있으면 이 값만 · 리셋 전에는 dayOk 와 큰 값)
   · 타자 도전: 완료 리셋 이후 맞힌 타자 단어 수 (`⌨️ 타자 연습 · …` 줄 · 세트 완주 보너스 줄은 제외) */
function todayWordCount(book){
  var seen = {}, name = book === "pathways" ? "Pathways" : "Reading Planet";
  (S.words || []).forEach(function(w){
    if(!w || (w.book || "pathways") !== book) return;
    var on = (book === "pathways")
      ? (afterManualReset(w.doneAt) || afterManualReset(w.spokeAt) || afterManualReset(w.wroteAt))
      : (afterManualReset(w.doneAt) || afterManualReset(w.wroteAt) || afterManualReset(w.rpSpokeAt) || afterManualReset(w.spokeAt));
    if(on) seen[normWord(w.w)] = 1;
  });
  (S.history || []).forEach(function(h){
    if(!h || !afterManualReset(h.at)) return;
    var lb = String(h.label || "");
    if(lb.indexOf("🎤 " + name + " ") !== 0 && lb.indexOf("✍️ " + name + " ") !== 0) return;
    var seg = lb.split(" · ");
    var w = seg.length > 1 ? seg[seg.length - 1] : "";
    w = w.replace(/\s*\((?:반복|말하기|정답 본 뒤|정답 본 뒤 반복)\)\s*$/, "").trim();
    if(w) seen[normWord(w)] = 1;
  });
  return Object.keys(seen).length;
}function todayHanjaCount(){
  var n = 0;
  (S.history || []).forEach(function(h){
    if(!h || !afterManualReset(h.at)) return;
    var lb = String(h.label || "");
    if(lb.indexOf("🌱 새 한자 읽기") === 0 || lb.indexOf("🌱 새 한자 쓰기") === 0 || lb.indexOf("🎯 새 한자 퀴즈") === 0
       || lb.indexOf("✍️ 한자 쓰기") === 0 || lb.indexOf("⚡ 한자 복습") === 0 || lb.indexOf("🀄 한자") === 0) n++;
  });
  /* v3.6.52 — 엄마 🔄 완료 리셋(goal.manualResetAt)이 있으면 리셋 이후 내역만 센다.
     S.dayOk 는 새벽 2시 기준(하루가 지나야 0)이라 리셋 직후에도 남을 수 있어 함께 쓰지 않는다. */
  if(manualResetMs() > 0) return n;
  var t = todayStr();
  var okApp = (String(S.day || "") === t) ? Math.round(Number(S.dayOk) || 0) : 0;
  return Math.max(n, okApp);
}/* ⌨️ v3.6.52 (#71628·#71631·#71639) — 타자 도전 '오늘 N개'
   타자 연습은 단어 하나 맞힐 때마다 `⌨️ 타자 연습 · 한글/영단어 <단어> +NP` 줄이 남습니다(js/study.js tpPass).
   세트 완주 보너스 줄(`⌨️ 타자 연습 ... 10문제 완주 축하 +30P`)은 단어가 아니라서 빼고, 리셋 이후 맞힌 단어 수를 셉니다. */
function todayTypingCount(){
  var n = 0;
  (S.history || []).forEach(function(h){
    if(!h || !afterManualReset(h.at)) return;
    if(String(h.label || "").indexOf("⌨️ 타자 연습 · ") === 0) n++;
  });
  return n;
}
/* v3.4.5 (류류님) — 홈 카드 진행률도 **이번 바퀴** 기준입니다.
   예전엔 누적(spokeAt·wroteAt)이라 2바퀴째에 들어가도 홈은 20 / 20(100%)로 보였습니다.
   학습 화면과 같은 바퀴 표시를 쓰되, 상태를 새로 만들지 않는 읽기 전용(peek)으로 봅니다. */
function roundProgText(done, total, round){
  if(!total) return "단어 넣기 필요";
  return (round > 1 ? round + "바퀴 · " : "이번 바퀴 ") + done + " / " + total + " 단어";
}function pathRoundPeek(){
  const sc = pathScope();
  const R = (S.rounds && S.rounds.pathways) ? S.rounds.pathways[sc.key] : null;
  const done = (R && R.done) ? R.done : {};
  const round = (R && typeof R.round === "number" && R.round >= 1) ? R.round : 1;
  const n = (sc.list || []).filter(function(w){ return !!done[w.id]; }).length;
  return {round:round, done:n, total:(sc.list || []).length, key:sc.key};
}function rpRoundPeek(){
  const sc = rpScope();
  const R = (S.rounds && S.rounds.reading_planet) ? S.rounds.reading_planet[sc.key] : null;
  let done = (R && R.done) ? R.done : null;
  const round = (R && typeof R.round === "number" && R.round >= 1) ? R.round : 1;
  if(!done){                             /* 아직 이 범위의 바퀴가 없으면 예전 기록(wroteAt)으로 채워 봅니다 */
    done = {};
    (sc.base || []).forEach(function(w){ if(w.wroteAt) done[w.id] = true; });
  }
  const n = (sc.base || []).filter(function(w){ return !!done[w.id]; }).length;
  return {round:round, done:n, total:(sc.base || []).length, key:sc.key};
}/* 📘 v3.6.44 — 새 유닛 판정: 그 책의 '보이는' 유닛 중 아직 한 단어도 풀지 않은(0개) 유닛이 있는지.
   1단어라도 풀면(말하기·쓰기·처치 어느 쪽이든 doneAt/spokeAt/wroteAt/rpSpokeAt) NEW 가 사라집니다. */
function hasNewUnit(book){
  const seen = {};
  bookWords(book).forEach(function(w){
    const u = String(w.unit || "");
    if(!u) return;
    if(!(u in seen)) seen[u] = false;
    if(w.doneAt || w.spokeAt || w.wroteAt || w.rpSpokeAt) seen[u] = true;
  });
  return Object.keys(seen).some(function(u){ return !seen[u]; });
}function renderHome(){
  try{ renderSndBtn(); }catch(e){}     /* 🔊 v3.6.95 — 효과음 토글 상태(🔊/🔇) 반영 */
  try{ renderBgmBtn(); }catch(e){}     /* 🎵 v3.6.103 — 배경음 토글 상태(🎵 on/off) 반영 */
  /* 🎉 v3.6.73 — 홈을 그릴 때마다 새로 해금된 뱃지가 있는지 확인(저장을 거치지 않은 변화까지) */
  try{ if(typeof badgeCheckUnlocks === "function") badgeCheckUnlocks(); }catch(e){}
  try{ renderWeekEventUI(); }catch(e){}      /* 💎 v3.6.75 — 오늘 요일 이벤트 배지 */
  const path = bookWords("pathways");
  const rp = bookWords("reading_planet");
  const ps = pathRoundPeek(), rs = rpRoundPeek();
  renderLobbyHud(walletPoints());       /* ⚔️ v3.6.49 — 포인트 변동 뒤 홈 히어로·HUD 는 언제나 최신 */
  /* 🚀 v3.6.88 — 로비 타자 도전 수정구에도 지금 장착한 우주선 스킨 */
  try{
    var tyOrb = $("#tyOrbImg");
    if(tyOrb && typeof equippedShipObj === "function"){
      var shOrb = equippedShipObj();
      if(shOrb && tyOrb.getAttribute("src") !== shipFileURL(shOrb.id)) tyOrb.setAttribute("src", shipFileURL(shOrb.id));
      if(shOrb) tyOrb.setAttribute("alt", shOrb.name);
    }
  }catch(e){}
  try{ lobbyShipPaint(); }catch(e){}   /* 🚀 v3.6.103 — 로비 하늘에 장착 우주선 스킨 */
  /* 📊 v3.6.45 — 홈 카드 하단 '오늘 N개' (0이면 '오늘 0개') */
  const pathProg = $("#pathProg"); if(pathProg) pathProg.textContent = "오늘 " + todayWordCount("pathways") + "개";
  const pathBar = $("#pathBar"); if(pathBar) pathBar.style.width = pct(ps.done, ps.total) + "%";
  const rpProg = $("#rpProg"); if(rpProg) rpProg.textContent = "오늘 " + todayWordCount("reading_planet") + "개";
  const rpBar = $("#rpBar"); if(rpBar) rpBar.style.width = pct(rs.done, rs.total) + "%";

  const today = todayStr();
  const mAll = missionList();
  const mDone = mAll.filter(misCleared).length;
  const mWait = mAll.filter(misWaiting).length;
  const mProg = Math.min(mAll.length, mDone + mWait);
  const mLeft = Math.max(0, mAll.length - mProg);
  const msMini = $("#msMini");
  if(msMini) msMini.textContent = mProg + "/" + mAll.length;
  /* 🎮 v3.6.49 — 챌린지 카드·PLAY! 버튼의 퀘스트 칸(pips) */
  let pipsHtml = "";
  for(let i = 0; i < Math.min(12, mAll.length); i++){
    pipsHtml += '<i class="' + (i < mDone ? "on" : (i < mDone + mWait ? "wt" : "off")) + '"></i>';
  }
  const playPips = $("#playPips");
  if(playPips) playPips.innerHTML = pipsHtml;

  /* 🎮 v3.6.49 (#71012) — 챌린지 카드와 PLAY! 버튼을 하나로: 버튼 안 한 줄에 진행 문구 */
  const chalSub = $("#chalSub");
  let capText = "";
  if(!mAll.length) capText = "오늘의 퀘스트가 아직 없어요";
  else if(mProg >= mAll.length) capText = "오늘 퀘스트 모두 완료! 정말 멋져!";
  else if(mWait > 0 && mLeft === 0) capText = mDone + "개 클리어 · " + mWait + "개 확인 중";
  else capText = mDone + "개 클리어 · " + Math.max(0, mAll.length - mDone) + "개 남았어!";
  if(chalSub) chalSub.textContent = capText;
  const playCap = $("#playCap");
  if(playCap){
    if(!mAll.length) playCap.innerHTML = "<span>⚔️</span>" + capText;
    else if(mProg >= mAll.length) playCap.innerHTML = "<span>🎉</span>" + capText;
    else playCap.innerHTML = "<span>🔥</span>" + capText;
  }
  const playBtn = $("#btnMissionHome");
  if(playBtn){
    playBtn.setAttribute("aria-label", "오늘의 퀘스트 PLAY! " + mProg + "/" + mAll.length + (mAll.length ? " · " + capText : ""));
    playBtn.classList.toggle("allclear", mAll.length > 0 && mProg >= mAll.length);
  }

  /* 💬 말풍선 = 엄마의 한마디 (S.momNote) */
  const noteEl = $("#lobbyNote");
  if(noteEl) noteEl.textContent = String(S.momNote || "").trim() || "오늘도 끝까지 해내는 멋진 래현이!";

  /* 📘 v3.6.44 — Pathways·Reading Planet 홈 카드: 보이는 유닛 중 아직 0개만 푼 새 유닛이 있으면 반짝이는 NEW */
  const pathNewEl = $("#pathNew"), rpNewEl = $("#rpNew");
  if(pathNewEl) pathNewEl.hidden = !hasNewUnit("pathways");
  if(rpNewEl) rpNewEl.hidden = !hasNewUnit("reading_planet");
  const msChip = $("#msChip");
  if(msChip){
    const allDone = mAll.length > 0 && mDone >= mAll.length;
    const allWait = mAll.length > 0 && mProg >= mAll.length && mWait > 0;
    msChip.textContent = !mAll.length ? "아직 없어" : (allDone ? "🎉 다 했어!"
      : (allWait ? "⏳ 모두 확인 중!" : (mWait ? "⏳ 확인 중 " + mWait : "지금 하자!")));
  }

  const hs = hanjaStat();
  const hnP = $("#hnProg"), hnB = $("#hnBar");
  if(hnP) hnP.textContent = "오늘 " + todayHanjaCount() + "개";
  if(hnB) hnB.style.width = pct(hs.done, hs.total) + "%";

  const reqs = Array.isArray(S.pointRequests) ? S.pointRequests : [];
  const reqsOnly = reqs.filter(r=>!isPipiReq(r));
  const rqOk = reqsOnly.filter(r=>r.status === "ok" && !r.auto).length;   /* 🛡️ v3.6.42 — 생활 루틴 즉시 완료(auto)는 편지가 아니다 */
  const momNew = momNewLogs();
  const pipiNew = pipiNewItems().length;     /* 🌟 v3.6.45 — 피피 칭찬 포인트 새 것 */
  const rqReplyNew = reqsOnly.filter(isReqNew).length;
  const rqNew = momNew.length > 0 || rqReplyNew > 0 || pipiNew > 0;
  const rqProg = $("#rqProg"), rqBarEl = $("#rqBar");
  const giftUn = walletUnclaimed().length;   /* 👛 v3.6.17 — 아직 안 받은 상자 */
  const rqText = momNew.length
      ? ("🌟 엄마가 포인트 보냈어!" + (momNew.length > 1 ? " " + momNew.length + "개" : ""))
    : pipiNew ? ("🌟 피피가 포인트 보냈어!" + (pipiNew > 1 ? " " + pipiNew + "개" : ""))
    : rqReplyNew ? ("💌 엄마 답장 왔어!" + (rqReplyNew > 1 ? " " + rqReplyNew + "개" : ""))
    : (giftUn ? ("🎁 선물 " + giftUn + "개 도착!") : (rqOk ? "" : "아직 신청 없음"));
  if(rqProg) rqProg.textContent = rqText;
  if(rqBarEl) rqBarEl.style.width = (rqNew || rqOk || giftUn ? 100 : 0) + "%";
  const rqBadge = $("#rqNew");
  if(rqBadge){ rqBadge.hidden = !rqNew; }
  const rqGiftBadge = $("#rqGift");
  if(rqGiftBadge){ rqGiftBadge.hidden = !giftUn; if(giftUn) rqGiftBadge.textContent = "🎁" + giftUn; }
  const rqCard = document.querySelector(".lb-qb.mail");
  if(rqCard){
    rqCard.classList.toggle("hasnew", rqNew);
    rqCard.classList.toggle("hasgift", !!giftUn);
    rqCard.setAttribute("aria-label", "전령함" + (rqNew ? " · 새 소식" : "") + (giftUn ? " · 선물 " + giftUn + "개" : ""));
  }

  /* ⌨️ v3.6.38~39 — 타자 연습: 오늘 몇 개 맞혔는지 (v3.6.52 — 홈 독 '오늘 N개' · 엄마 완료 리셋 이후 기준) */
  const tyEl = $("#tyProg"), tyBarEl = $("#tyGoBar");
  if(tyEl || tyBarEl){
    const tys = (S.typing && typeof S.typing === "object") ? S.typing : null;
    const tyToday = (tys && tys.day === bonusDay()) ? (Number(tys.sets) || 0) : 0;
    if(tyEl) tyEl.textContent = "오늘 " + todayTypingCount() + "개";
    if(tyBarEl) tyBarEl.style.width = (tyToday ? Math.min(100, tyToday * 20) : 0) + "%";
  }
  const rpn = $("#rpNotice"); if(rpn) rpn.hidden = bookWords("reading_planet").length > 0;
  renderAffirm();      /* 💬 v3.6.25 오늘의 한 마디 (미션 화면 맨 위) */
  updateHeaderSub();   /* 서버 상태를 받은 뒤(applyServer) 머리글도 바로 맞춘다 */
}
/* ══════════ ⚔️ v3.6.49 무기고 — 모은 무기 보관·장착 · 💎 한자 수정 오라 ══════════ */
function armoryCardHTML(w, i, lv, eqTier, cry){
  var unlocked = lv >= i * WEAPON_EVO_LV;                      /* ⚔️ v3.6.60 — 5레벨(5,000 EXP)마다 진화 */
  var used = fusionUsedTier(i);                               /* ♻️ v3.6.69 — 합성에 쓰여 무기고에서 사라진(소모된) 기본 무기 */
  var on = unlocked && !used && i === eqTier;
  var lockTxt = "🔒 Lv." + (i * WEAPON_EVO_LV) + " (" + fmtP(i * WEAPON_EVO_LV * WEAPON_LV_UNIT) + " EXP) 해금";
  var lvTxt = i === 0 ? ("Lv.1~" + (WEAPON_EVO_LV - 1)) : ("Lv." + (i * WEAPON_EVO_LV) + "~" + (i === WEAPON_TIERS - 1 ? (WEAPON_TIERS * WEAPON_EVO_LV) : (i * WEAPON_EVO_LV + WEAPON_EVO_LV - 1)));
  var foot = used
    ? '<span class="arm-used" aria-disabled="true">♻️ 합성에 사용됨</span>'
    : (unlocked
      ? (on ? '<span class="arm-btn on" aria-current="true">장착 중</span>'
            : '<button class="arm-btn" type="button" data-act="armoryEquip" data-tier="' + i + '" aria-label="' + esc(w.name) + ' 장착하기">장착하기</button>')
      : '<span class="arm-lock">' + lockTxt + '</span>');
  return '<div class="arm-w' + (unlocked ? " on" : " lock") + (used ? " used" : "") + (on ? " equipped" : "") + '" data-tier="' + i + '" data-unlocked="' + (unlocked ? "1" : "0") + '" data-used="' + (used ? "1" : "0") + '">'
    + '<div class="arm-imgwrap"><img src="assets/weapons/' + w.file + '?v=' + (window.__questVersion || "3.6.107") + '" alt="' + esc(w.name) + '"></div>'
    + '<div class="arm-name">' + esc(w.name) + '</div>'
    + '<div class="arm-lv">' + lvTxt + '</div>'
    + foot
    + '</div>';
}
function armoryAuraHTML(a, cry, cur){
  var ok = cry >= a.need;
  var on = ok && cur === a.id;
  var need = a.need > 0 ? (ok ? "수정 " + a.need + "개" : "🔒 수정 " + a.need + "개 필요") : "기본";
  return '<button class="arm-aura' + (ok ? " ok" : " lock") + (on ? " on" : "") + '" type="button" data-act="armoryAura" data-aura="' + a.id + '"'
    + (ok ? '' : ' disabled') + ' aria-pressed="' + (on ? "true" : "false") + '">'
    + '<span class="aa-ic">' + a.icon + '</span><span class="aa-tx"><b>' + esc(a.name) + '</b><i>' + need + '</i></span>'
    + (on ? '<span class="aa-on">장착 중</span>' : '') + '</button>';
}
/* ⚔️ v3.6.103 — 무기고 20칸을 Lv.1~50 · Lv.51~100 두 구역으로 나눠 보여 준다 */
function armorySectionsHTML(lv, eq, avail){
  var mid = Math.ceil(WEAPON_TIERS / 2);            /* 10 — 앞 10단계(Lv.1~49) / 뒤 10단계(Lv.50~100) */
  var half = mid * WEAPON_EVO_LV;                    /* 50 */
  var maxLv = WEAPON_TIERS * WEAPON_EVO_LV;          /* 100 */
  var low = WEAPONS.slice(0, mid).map(function(x, i){ return armoryCardHTML(x, i, lv, eq, avail); }).join("");
  var high = WEAPONS.slice(mid).map(function(x, k){ return armoryCardHTML(x, mid + k, lv, eq, avail); }).join("");
  return '<section class="arm-sec arm-sec-low" data-sec="low">'
    + '<div class="arm-sechead"><b>⚔️ Lv.1~' + half + '</b><i>1~' + mid + '단계 · 수련의 창</i></div>'
    + '<div class="arm-grid">' + low + '</div></section>'
    + '<section class="arm-sec arm-sec-high" data-sec="high">'
    + '<div class="arm-sechead"><b>🔥 Lv.' + (half + 1) + '~' + maxLv + '</b><i>' + (mid + 1) + '~' + WEAPON_TIERS + '단계 · 방패 10종 · 전설을 넘어 초월까지</i></div>'
    + '<div class="arm-grid">' + high + '</div></section>';
}
function renderArmory(){
  var grid = $("#armGrid"); if(!grid) return;
  var pts = walletPoints(), lv = weaponLvFor(pts), eq = equippedWeaponTier(lv), cry = crystalCount();
  var avail = availableCrystals();   /* 🖼️ v3.6.65 — 무기고 표시도 잔여 수정 · 오라 해금 판정(armoryAuraHTML)은 누적 수정 유지 */
  var eqFusId = equippedFusionId(), eqFus = eqFusId ? weaponFusionOf(eqFusId) : null;   /* ⚔️ v3.6.67 합성 무기 장착 중이면 기본 무기 카드엔 '장착 중' 없음 */
  var w = eqFus || WEAPONS[eq] || WEAPONS[0], enh = weaponEnhForLv(lv);
  var sub = $("#armSub");
  if(sub) sub.textContent = "Lv." + lv + " · " + (eqFus ? (eqFus.icon + " " + eqFus.name) : w.name) + " +" + enh + "강 · 💎 보유 수정 " + avail + "개";
  grid.innerHTML = armorySectionsHTML(lv, eqFus ? -1 : eq, avail);
  var fcnt = $("#armFusCnt"); if(fcnt) fcnt.textContent = fusionAvailList().length + "/" + WEAPON_FUSIONS.length;
  var auras = $("#armAuras");
  if(auras){
    var curA = activeAura().id;
    auras.innerHTML = WEAPON_AURAS.map(function(a){ return armoryAuraHTML(a, cry, curA); }).join("");
  }
}
function openArmory(){
  renderArmory();
  var pop = $("#armoryPop"); if(!pop) return;
  pop.hidden = false; pop.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
  pushModal();
}
function closeArmory(){
  var pop = $("#armoryPop"); if(!pop || pop.hidden) return;
  pop.hidden = true; pop.setAttribute("aria-hidden", "true");
  document.body.style.overflow = ($("#quiz").hidden && $("#speak").hidden && $("#typer").hidden && $("#sheet").hidden && $("#armoryPop").hidden && $("#shopPop").hidden && $("#fusionPop").hidden && $("#badgePop").hidden && (!$("#badgeCelebPop") || $("#badgeCelebPop").hidden)) ? "" : "hidden";
  modalConsume();
  renderHome();
}
/* ══════════ 🖼️ v3.6.65 — 💎 상점 모달 (로비 배경 4종 미리보기 · 구매 · 장착) + ✨ v3.6.66 회전 이펙트 8종 ══════════ */
function shopItemHTML(b, avail, eq){
  var own = ownedBg(b.id), on = own && eq === b.id;
  var thumb = 'assets/bg/' + b.file + '?v=' + (window.__questVersion || "3.6.107");
  var foot;
  if(on) foot = '<span class="shop-btn on" aria-current="true">장착 중</span>';
  else if(own) foot = '<button class="shop-btn equip" type="button" data-act="shopEquip" data-bg="' + b.id + '" aria-label="' + esc(b.name) + ' 장착하기">장착하기</button>';
  else foot = '<button class="shop-btn buy' + (avail < b.price ? " lack" : "") + '" type="button" data-act="shopBuy" data-bg="' + b.id + '" aria-label="' + esc(b.name) + ' 수정 ' + b.price + '개로 구매">💎 ' + b.price + '개로 구매</button>';
  var tag = on ? '<span class="shop-eq">장착 중</span>' : (own ? '<span class="shop-own">보유</span>' : '<span class="shop-lock">🔒</span>');
  return '<div class="shop-item' + (on ? " equipped" : "") + (own ? " owned" : "") + '" data-bg="' + b.id + '" data-owned="' + (own ? "1" : "0") + '">'
    + '<div class="shop-thumb" style="background-image:url(&quot;' + thumb + '&quot;)">' + tag + '</div>'
    + '<div class="shop-info">'
    +   '<b class="shop-name"><span class="si">' + b.icon + '</span>' + esc(b.name) + '</b>'
    +   '<span class="shop-desc">' + esc(b.desc) + '</span>'
    +   '<span class="shop-price">' + (b.price ? ("💎 수정 " + b.price + "개") : "무료 · 기본") + '</span>'
    +   foot
    + '</div></div>';
}
function shopFxItemHTML(f, avail, eq){
  var own = ownedFx(f.id), on = own && eq === f.id;
  var foot;
  if(on) foot = '<span class="shop-btn on" aria-current="true">장착 중</span>';
  else if(own) foot = '<button class="shop-btn equip" type="button" data-act="shopFxEquip" data-fx="' + f.id + '" aria-label="' + esc(f.name) + ' 장착하기">장착하기</button>';
  else foot = '<button class="shop-btn buy' + (avail < f.price ? " lack" : "") + '" type="button" data-act="shopFxBuy" data-fx="' + f.id + '" aria-label="' + esc(f.name) + ' 수정 ' + f.price + '개로 구매">💎 ' + f.price + '개로 구매</button>';
  var tag = on ? '<span class="shop-eq">장착 중</span>' : (own ? '<span class="shop-own">보유</span>' : '<span class="shop-lock">🔒</span>');
  return '<div class="shop-item fx-item' + (on ? " equipped" : "") + (own ? " owned" : "") + '" data-fx="' + f.id + '" data-owned="' + (own ? "1" : "0") + '">'
    + '<div class="shop-thumb fx-thumb">' + fxLayerHTML(f.id, true) + tag + '</div>'
    + '<div class="shop-info">'
    +   '<b class="shop-name"><span class="si">' + f.icon + '</span>' + esc(f.name) + '</b>'
    +   '<span class="shop-desc">' + esc(f.desc) + '</span>'
    +   '<span class="shop-price">' + (f.price ? ("💎 수정 " + f.price + "개") : "무료 · 기본") + '</span>'
    +   foot
    + '</div></div>';
}
/* 🗣️ v3.6.81 — 💎 상점 목소리 카드 (기본 1 + 유료 3종 · 🔊 미리 듣기 버튼은 구매 전에도) */
function shopVoiceItemHTML(v, avail, eq){
  var own = ownedVoice(v.id), on = own && eq === v.id;
  var listen = '<button class="shop-btn listen" type="button" data-act="shopVoiceListen" data-voice="' + v.id + '" aria-label="' + esc(v.name) + ' 미리 듣기">🔊 미리 듣기</button>';
  var foot;
  if(on) foot = '<span class="shop-btn on" aria-current="true">장착 중</span>';
  else if(own) foot = '<button class="shop-btn equip" type="button" data-act="shopVoiceEquip" data-voice="' + v.id + '" aria-label="' + esc(v.name) + ' 장착하기">장착하기</button>';
  else foot = '<button class="shop-btn buy' + (avail < v.price ? " lack" : "") + '" type="button" data-act="shopVoiceBuy" data-voice="' + v.id + '" aria-label="' + esc(v.name) + ' 수정 ' + v.price + '개로 구매">💎 ' + v.price + '개로 구매</button>';
  var tag = on ? '<span class="shop-eq">장착 중</span>' : (own ? '<span class="shop-own">보유</span>' : '<span class="shop-lock">🔒</span>');
  return '<div class="shop-item voice-item' + (on ? " equipped" : "") + (own ? " owned" : "") + '" data-voice="' + v.id + '" data-owned="' + (own ? "1" : "0") + '">'
    + '<div class="shop-thumb voice-thumb vt-' + v.id + '"><span class="vt-ic">' + v.icon + '</span>' + tag + '</div>'
    + '<div class="shop-info">'
    +   '<b class="shop-name"><span class="si">' + v.icon + '</span>' + esc(v.name) + '</b>'
    +   '<span class="shop-desc">' + esc(v.desc) + '</span>'
    +   '<span class="shop-price">' + (v.price ? ("💎 수정 " + v.price + "개") : "무료 · 기본") + '</span>'
    +   '<div class="shop-btns">' + listen + foot + '</div>'
    + '</div></div>';
}
/* 🚀 v3.6.88 — 💎 상점 우주선 스킨 카드 (기본 래현 호 무료 + 유료 3종 · 구매 · 장착) */
function shopShipItemHTML(s, avail, eq){
  var own = ownedShip(s.id), on = own && eq === s.id;
  var foot;
  if(on) foot = '<span class="shop-btn on" aria-current="true">장착 중</span>';
  else if(own) foot = '<button class="shop-btn equip" type="button" data-act="shopShipEquip" data-ship="' + s.id + '" aria-label="' + esc(s.name) + ' 장착하기">장착하기</button>';
  else foot = '<button class="shop-btn buy' + (avail < s.price ? " lack" : "") + '" type="button" data-act="shopShipBuy" data-ship="' + s.id + '" aria-label="' + esc(s.name) + ' 수정 ' + s.price + '개로 구매">💎 ' + s.price + '개로 구매</button>';
  var tag = on ? '<span class="shop-eq">장착 중</span>' : (own ? '<span class="shop-own">보유</span>' : '<span class="shop-lock">🔒</span>');
  var src = shipFileURL(s.id);
  return '<div class="shop-item ship-item' + (on ? " equipped" : "") + (own ? " owned" : "") + '" data-ship="' + s.id + '" data-owned="' + (own ? "1" : "0") + '">'
    + '<div class="shop-thumb ship-thumb" style="--sglow:' + s.glow + '"><img src="' + esc(src) + '" alt="" draggable="false">' + tag + '</div>'
    + '<div class="shop-info">'
    +   '<b class="shop-name"><span class="si">' + s.icon + '</span>' + esc(s.name) + '</b>'
    +   '<span class="shop-desc">' + esc(s.desc) + '</span>'
    +   '<span class="shop-price">' + (s.price ? ("💎 수정 " + s.price + "개") : "무료 · 기본") + '</span>'
    +   foot
    + '</div></div>';
}
function renderShop(){
  var grid = $("#shopGrid"); if(!grid || !S) return;
  var avail = availableCrystals(), total = crystalCount(), spent = crystalSpent();
  var c = $("#shopCrys"); if(c) c.textContent = fmtP(avail);
  var cs = $("#shopCrysSub"); if(cs) cs.textContent = "사용 가능한 수정 · 누적 " + fmtP(total) + "개 · 배경 " + fmtP(bgSpentCrystals()) + " · 이펙트 " + fmtP(fxSpentCrystals()) + " · 합성 " + fmtP(fusionSpentCrystals()) + " · 목소리 " + fmtP(voiceSpentCrystals()) + " · 우주선 " + fmtP(shipSpentCrystals()) + " · 영구소장 " + fmtP(savedSpentCrystals());
  var eq = equippedBgId();
  grid.innerHTML = LOBBY_BGS.map(function(b){ return shopItemHTML(b, avail, eq); }).join("");
  var fxg = $("#fxGrid");
  if(fxg){ var eqFx = equippedFxId(); fxg.innerHTML = LOBBY_FX.map(function(f){ return shopFxItemHTML(f, avail, eqFx); }).join(""); }
  var sg = $("#shipGrid");
  if(sg){ var eqShip = equippedShipId(); sg.innerHTML = SHIP_SKINS.map(function(s){ return shopShipItemHTML(s, avail, eqShip); }).join(""); }
  var vg = $("#voiceGrid");
  if(vg){ var eqV = equippedVoiceId(); vg.innerHTML = VOICE_PACKS.map(function(v){ return shopVoiceItemHTML(v, avail, eqV); }).join(""); }
}
function openShop(){
  renderShop();
  var pop = $("#shopPop"); if(!pop) return;
  pop.hidden = false; pop.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
  pushModal();
}
function closeShop(){
  var pop = $("#shopPop"); if(!pop || pop.hidden) return;
  pop.hidden = true; pop.setAttribute("aria-hidden", "true");
  document.body.style.overflow = ($("#quiz").hidden && $("#speak").hidden && $("#typer").hidden && $("#sheet").hidden && $("#armoryPop").hidden && $("#shopPop").hidden && $("#fusionPop").hidden && $("#badgePop").hidden && (!$("#badgeCelebPop") || $("#badgeCelebPop").hidden)) ? "" : "hidden";
  modalConsume();
  renderHome();
}
/* ══════════ ⚔️ v3.6.67 — 무기 합성 모달 (해금한 무기 2개 + 💎 수정 10개 → 합성 무기) ══════════ */
function fusionMatHTML(w, unlocked, used){
  var src = 'assets/weapons/' + w.file + '?v=' + (window.__questVersion || "3.6.107");
  var locked = !unlocked && !used;   /* 소모된 재료는 🔒 대신 '사용됨' 표시 */
  return '<span class="fus-mat' + (locked ? " lock" : "") + (used ? " used" : "") + '"><img src="' + src + '" alt=""><i>' + (locked ? "🔒 " : "") + esc(w.name) + '</i>' + (used ? '<em class="fus-mat-used">사용됨</em>' : '') + '</span>';
}
function fusionCardHTML(f, lv, avail, eqFus){
  var minLv = fusionMinLv(f);
  var lvOk = lv >= minLv;
  var own = ownedFusion(f.id), kept = isFusionSaved(f.id), canUse = own || kept, on = canUse && eqFus === f.id;
  var aW = WEAPONS[f.a] || WEAPONS[0], bW = WEAPONS[f.b] || WEAPONS[0];
  /* ♻️ v3.6.69 — 합성에 쓰인 재료 무기는 소모됨: 재료 칩 흐림+'사용됨', 그 재료가 끼인 다른 레시피는 잠김 */
  var aUsed = fusionUsedTier(f.a), bUsed = fusionUsedTier(f.b);
  var aLv = lv >= f.a * WEAPON_EVO_LV, bLv = lv >= f.b * WEAPON_EVO_LV;
  var usedNames = [];
  if(aUsed) usedNames.push(aW.name);
  if(bUsed) usedNames.push(bW.name);
  var blockedByUse = !own && !kept && usedNames.length > 0;
  var craftable = lvOk && !aUsed && !bUsed;
  var unlocked = own || kept || craftable;
  var img = 'assets/weapons/' + f.file + '?v=' + (window.__questVersion || "3.6.107");
  var foot, keepRow = "";
  var eqBtn = on ? '<span class="fus-btn on" aria-current="true">장착 중</span>'
                 : '<button class="fus-btn equip" type="button" data-act="fusionEquip" data-fus="' + f.id + '" aria-label="' + esc(f.name) + ' 장착하기">장착하기</button>';
  /* ✨ v3.6.106 — 영구 소장(💎10): 합성 무기(f1~f7)에만! 보유 중인 합성 무기 카드에 버튼 · 소장하면 "✨ 영구 소장됨"(비활성) */
  if(kept) keepRow = '<span class="fus-btn fus-keep done" aria-disabled="true">✨ 영구 소장됨</span>';
  else if(own) keepRow = '<button class="fus-btn fus-keep" type="button" data-act="fusionKeep" data-fus="' + f.id + '" aria-label="' + esc(f.name) + ' 영구 소장 (수정 10개)">✨ 영구 소장 (💎10)</button>';
  /* 만든 합성 무기는 영구 보유 — 지금 레벨과 관계없이 언제든 장착/재장착(무료) · ♻️ 분해로 재료 무기 2개 되돌리기
     ✨ v3.6.106 — 영구 소장한 합성 무기는 분해돼도 사라지지 않아 장착하기만 남깁니다(재분해·중복 재료 복원 방지!) */
  if(own){
    foot = '<div class="fus-acts">' + eqBtn
      + '<button class="fus-btn dis" type="button" data-act="fusionDismantle" data-fus="' + f.id + '" aria-label="' + esc(f.name) + ' 분해하기">♻️ 분해</button></div>';
  }
  else if(kept) foot = '<div class="fus-acts">' + eqBtn + '</div>';
  else if(blockedByUse) foot = '<span class="fus-btn lock used" aria-disabled="true">♻️ ' + esc(usedNames.join(" · ")) + ' 사용됨 · 분해하면 열려</span>';
  else if(!lvOk) foot = '<span class="fus-btn lock" aria-disabled="true">🔒 Lv.' + minLv + ' 해금 후 합성</span>';
  else foot = '<button class="fus-btn buy' + (avail < f.price ? " lack" : "") + '" type="button" data-act="fusionBuy" data-fus="' + f.id + '" aria-label="' + esc(f.name) + ' 수정 ' + f.price + '개로 합성">💎 ' + f.price + '개로 합성</button>';
  var tag = on ? '<span class="fus-eq">장착 중</span>'
            : (own ? '<span class="fus-own">보유</span>' : '');
  var keptBadge = kept ? '<span class="fus-kept-tag">✨ 영구 소장</span>' : '';   /* ✨ v3.6.106 — 영구 소장 배지(보유·분해됨 모두) */
  return '<div class="fus-item' + (on ? " equipped" : "") + (own ? " owned" : "") + (kept ? " kept" : "") + (unlocked ? "" : " lock") + (blockedByUse ? " matused" : "") + '" data-fus="' + f.id + '" data-owned="' + (own ? "1" : "0") + '" data-kept="' + (kept ? "1" : "0") + '" data-unlocked="' + (unlocked ? "1" : "0") + '" data-used="' + ((aUsed || bUsed) ? "1" : "0") + '">'
    + '<div class="fus-stage" style="--fcol:' + f.color + '">' + keptBadge + tag + '<img src="' + img + '" alt="' + esc(f.name) + '"></div>'
    + '<div class="fus-body">'
    +   '<b class="fus-name"><span class="si">' + f.icon + '</span>' + esc(f.name) + '</b>'
    +   '<span class="fus-desc">' + esc(f.desc) + '</span>'
    +   '<div class="fus-mats">' + fusionMatHTML(aW, aLv, aUsed) + '<span class="fus-plus">+</span>' + fusionMatHTML(bW, bLv, bUsed) + '</div>'
    +   (!(kept && !own) ? '<span class="fus-price">💎 수정 ' + f.price + '개</span>' : '')
    +   keepRow
    +   foot
    + '</div></div>';
}
function renderFusion(){
  var grid = $("#fusGrid"); if(!grid || !S) return;
  var lv = weaponLvFor(walletPoints()), avail = availableCrystals(), total = crystalCount();
  var c = $("#fusCrys"); if(c) c.textContent = fmtP(avail);
  var cs = $("#fusCrysSub"); if(cs) cs.textContent = "사용 가능한 수정 · 누적 " + fmtP(total) + "개 · 배경 " + fmtP(bgSpentCrystals()) + " · 이펙트 " + fmtP(fxSpentCrystals()) + " · 합성 " + fmtP(fusionSpentCrystals()) + " · 영구소장 " + fmtP(savedSpentCrystals());
  var eq = equippedFusionId();
  grid.innerHTML = WEAPON_FUSIONS.map(function(f){ return fusionCardHTML(f, lv, avail, eq); }).join("");
}
function openFusion(){
  renderFusion();
  var pop = $("#fusionPop"); if(!pop) return;
  pop.hidden = false; pop.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
  pushModal();
}
function closeFusion(){
  var pop = $("#fusionPop"); if(!pop || pop.hidden) return;
  pop.hidden = true; pop.setAttribute("aria-hidden", "true");
  document.body.style.overflow = ($("#quiz").hidden && $("#speak").hidden && $("#typer").hidden && $("#sheet").hidden && $("#armoryPop").hidden && $("#shopPop").hidden && $("#fusionPop").hidden && $("#badgePop").hidden && (!$("#badgeCelebPop") || $("#badgeCelebPop").hidden)) ? "" : "hidden";
  modalConsume();
  try{ renderArmory(); renderHome(); renderGauge(); }catch(e){}
}
function equipFusion(id){
  id = String(id || "");
  if(!fusionAvailable(id)) return false;
  var f = weaponFusionOf(id);
  S.equippedFusion = id;
  save();
  try{ renderFusion(); renderArmory(); renderShop(); renderHome(); renderGauge(); }catch(e){}
  toast("⚔️ " + f.icon + " " + f.name + " 장착!");
  return true;
}
function craftFusion(id){
  id = String(id || "");
  var f = weaponFusionOf(id);
  if(!f) return false;
  if(ownedFusion(id)) return equipFusion(id);            /* 이미 만든 합성 무기는 다시 사지 않고 무료 장착 */
  if(isFusionSaved(id)) return false;                    /* ✨ v3.6.106 — 분해된 영구 소장 합성 무기는 장착 전용(다시 합성 안 함) */
  var lv = weaponLvFor(walletPoints());
  if(lv < fusionMinLv(f)) return false;                   /* 아직 잠긴 레시피 — 두 재료 무기 해금 필요 */
  var avail = availableCrystals();
  if(avail < f.price){
    toast("💎 수정이 부족해! " + f.icon + " " + f.name + " · 수정 " + f.price + "개 필요 (지금 " + avail + "개)");
    try{ var it = document.querySelector('.fus-item[data-fus="' + id + '"]'); if(it){ it.classList.remove("shake"); void it.offsetWidth; it.classList.add("shake"); } }catch(e){}
    return false;
  }
  var a = ownedFusionList().slice();
  if(a.indexOf(id) < 0) a.push(id);
  S.ownedFusions = a;
  S.fusSpent = Math.max(0, Math.round(Number(S.fusSpent) || 0)) + (Number(f.price) || 0);   /* ♻️ v3.6.69 — 누적 합성 소모 수정(분해해도 환불 없음) */
  fusionLogSet(id, 1);                                   /* ♻️ v3.6.69 — 서버 동기화용 합성 로그(o:1) */
  S.equippedFusion = id;                                 /* 합성 완료 → 바로 장착 */
  save();
  try{ renderFusion(); renderArmory(); renderShop(); renderHome(); renderGauge(); burst(14, ["💎","✨","🎉","⚔️","🌟"]); }catch(e){}
  toast("🎉 " + f.icon + " " + f.name + " 합성 완료! 바로 장착했어!");
  return true;
}
/* ♻️ v3.6.69 — 합성 확인 단계: 바로 합성하지 않고 needConfirm 으로 한 번 확인 */
function confirmCraftFusion(id){
  id = String(id || "");
  var f = weaponFusionOf(id);
  if(!f) return false;
  if(ownedFusion(id)) return equipFusion(id);
  if(isFusionSaved(id)) return false;                    /* ✨ v3.6.106 — 분해된 영구 소장 합성 무기는 장착 전용 */
  var lv = weaponLvFor(walletPoints());
  if(lv < fusionMinLv(f)) return false;
  var avail = availableCrystals();
  if(avail < f.price){
    toast("💎 수정이 부족해! " + f.icon + " " + f.name + " · 수정 " + f.price + "개 필요 (지금 " + avail + "개)");
    try{ var it = document.querySelector('.fus-item[data-fus="' + id + '"]'); if(it){ it.classList.remove("shake"); void it.offsetWidth; it.classList.add("shake"); } }catch(e){}
    return false;
  }
  var aW = WEAPONS[f.a] || WEAPONS[0], bW = WEAPONS[f.b] || WEAPONS[0];
  needConfirm(f.icon + " " + f.name + korP(f.name, "을", "를") + " 합성할까요?\n" + aW.name + " · " + bW.name + " 두 무기가 사라지고 💎 수정 " + f.price + "개가 들어요.", "합성!", function(){
    closeSheet();
    craftFusion(id);
  });
  return true;
}
/* ♻️ v3.6.69 — 분해 확인 단계 · ✨ v3.6.106 — 영구 소장 안내(안 하면 분해 후 사라짐 · 소장했으면 안심) */
function confirmDismantleFusion(id){
  id = String(id || "");
  var f = weaponFusionOf(id);
  if(!f || !ownedFusion(id)) return false;
  var aW = WEAPONS[f.a] || WEAPONS[0], bW = WEAPONS[f.b] || WEAPONS[0];
  var keepNote = isFusionSaved(id)
    ? "✨ 영구 소장됨 — 분해해도 계속 장착할 수 있어요!"
    : "✨ 영구 소장 안 하면 분해 후 이 무기는 사라져요 (💎10으로 먼저 영구 소장 가능)";
  needConfirm(f.icon + " " + f.name + korP(f.name, "을", "를") + " 분해할까요?\n재료 무기 2개(" + aW.name + " · " + bW.name + ")가 돌아와요.\n💎 수정 " + f.price + "개는 돌려받지 못해요.\n" + keepNote, "분해", function(){
    closeSheet();
    dismantleFusion(id);
  });
  return true;
}
/* ♻️ v3.6.69 — 합성 무기 분해: 보유 목록에서 빼면(파생) 재료 무기 2개가 무기고에 되살아납니다. 💎 수정은 환불 없음(fusSpent 그대로)
   ✨ v3.6.106 — 영구 소장한 합성 무기는 분해해도 S.savedFusions 에 남아 계속 표시·장착되며, 장착 중이었으면 장착 유지 */
function dismantleFusion(id){
  id = String(id || "");
  var f = weaponFusionOf(id);
  if(!f || !ownedFusion(id)) return false;
  var kept = isFusionSaved(id);
  S.ownedFusions = ownedFusionList().filter(function(x){ return x !== id; });
  if(S.equippedFusion === id && !kept) S.equippedFusion = null;   /* 소장 안 한 합성 무기만 해제 · 소장본은 장착 유지 */
  fusionLogSet(id, 0);                                   /* 서버 동기화: 분해(o:0)가 가장 최근 변경 */
  save();
  try{ renderFusion(); renderArmory(); renderShop(); renderHome(); renderGauge(); }catch(e){}
  var aW = WEAPONS[f.a] || WEAPONS[0], bW = WEAPONS[f.b] || WEAPONS[0];
  toast("♻️ " + f.name + " 분해 완료! " + aW.name + " · " + bW.name + korP(bW.name, "이", "가") + " 돌아왔어!" + (kept ? " ✨ 영구 소장은 그대로야!" : ""));
  return true;
}
/* 한국어 조사 고르기 — 받침 있으면 a, 없으면 b (예: korP("룬 화염창","을","를") → "을") */
function korP(word, a, b){
  var s = String(word || "").replace(/\s+$/, "");
  if(!s) return a;
  var c = s.charCodeAt(s.length - 1);
  if(c < 0xAC00 || c > 0xD7A3) return a;
  return ((c - 0xAC00) % 28) ? a : b;
}
function equipWeapon(tier){
  tier = Math.round(Number(tier));
  if(!isFinite(tier) || tier < 0 || tier >= WEAPON_TIERS) return;
  var lv = weaponLvFor(walletPoints());
  if(lv < tier * WEAPON_EVO_LV) return;             /* 아직 잠긴 무기 (⚔️ v3.6.60: 5레벨마다 해금) */
  if(fusionUsedTier(tier)) return;                  /* ♻️ v3.6.69 — 합성에 쓰여 사라진(소모된) 무기는 장착 불가 */
  S.equippedWeapon = tier;
  S.equippedFusion = null;                          /* ⚔️ v3.6.67 — 기본 무기를 장착하면 합성 무기 장착 해제 */
  save();
  renderArmory(); renderGauge(); renderHome();
  try{ renderFusion(); }catch(e){}
  toast("⚔️ " + WEAPONS[tier].name + " 장착!");
}
/* ══════════ ✨ v3.6.106 — 영구 소장(💎10): 합성 무기(f1~f7) 전용 ══════════
   · 확인 시트 → 💎 수정 10개 차감 → S.savedFusions 에 기록.
   · 분해(해체)해서 원래 무기 2개로 돌려놔도 영구 소장한 합성 무기는 사라지지 않고 계속 장착할 수 있습니다.
   · 수정 내역에는 delta:0 · cry:-10 줄로 "✨ 영구 소장 · {합성무기명} · 💎 수정 -10" 이 남습니다. */
function confirmKeepFusion(id){
  id = String(id || "");
  var f = weaponFusionOf(id);
  if(!f) return false;
  if(isFusionSaved(id)){ toast("✨ " + f.name + korP(f.name, "은", "는") + " 이미 영구 소장됐어!"); return false; }
  if(!ownedFusion(id)){ toast("♻️ " + f.name + korP(f.name, "은", "는") + " 지금 보유 중인 합성 무기만 영구 소장할 수 있어"); return false; }
  var avail = availableCrystals();
  if(avail < FUSION_KEEP_COST){
    toast("💎 수정이 부족해! ✨ " + f.name + " 영구 소장 · 수정 " + FUSION_KEEP_COST + "개 필요 (지금 " + avail + "개)");
    try{ var it = document.querySelector('.fus-item[data-fus="' + id + '"]'); if(it){ it.classList.remove("shake"); void it.offsetWidth; it.classList.add("shake"); } }catch(e){}
    return false;
  }
  needConfirm("✨ " + f.name + " — 이 합성 무기를 영구 소장할까요?\n분해(해체)해서 원래 무기 2개로 돌려놔도 계속 장착할 수 있어요. (💎 수정 " + FUSION_KEEP_COST + "개)", "영구 소장!", function(){
    closeSheet();
    keepFusion(id);
  });
  return true;
}
function keepFusion(id){
  id = String(id || "");
  var f = weaponFusionOf(id);
  if(!f) return false;
  if(isFusionSaved(id)) return false;
  if(!ownedFusion(id)) return false;
  var avail = availableCrystals();
  if(avail < FUSION_KEEP_COST){
    toast("💎 수정이 부족해! ✨ " + f.name + " 영구 소장 · 수정 " + FUSION_KEEP_COST + "개 필요 (지금 " + avail + "개)");
    return false;
  }
  var list = savedFusionList().slice();
  list.push(id);
  S.savedFusions = normSavedFusions(list);
  try{
    S.history.unshift({id:hid(), at:new Date().toISOString(), delta:0, cry:-FUSION_KEEP_COST, label:"✨ 영구 소장 · " + f.name + " · 💎 수정 -" + FUSION_KEEP_COST});
    if(S.history.length > 400) S.history.length = 400;
  }catch(e){}
  save();
  try{ renderFusion(); renderArmory(); renderShop(); renderHome(); renderGauge(); burst(12, ["✨","💎","⚔️","🌟"]); }catch(e){}
  toast("✨ " + f.name + " 영구 소장 완료! 💎 수정 -" + FUSION_KEEP_COST + "개");
  return true;
}
function setWeaponAura(id){
  var a = auraOf(id); if(!a || a.id !== id) return;
  if(crystalCount() < a.need) return;
  S.crystalAura = a.id;
  save();
  renderArmory(); renderGauge(); renderHome();
  toast(a.icon + " " + a.name + " 장착!");
}
/* ── 엄마 모드 ─────────────────────── */
/* ── 시트 ───────────────────────────── */
/* 🧭 v3.6.22 — 팝업(말하기·퀴즈·시트·쓰기)을 열면 기록 한 칸을 **쌓고**(팝업 위에),
   닫으면 그 한 칸만 되돌립니다. 그래서 폰의 뒤로가기를 누르면 **팝업만 닫히고 앱은 꺼지지 않아요.**
   (v3.6.19 는 기록을 아예 쌓지 않았는데, 그때는 팝업이 열린 채 뒤로가기를 누르면 앱이 종료됐습니다.
    이번에는 닫는 길을 modalConsume() 한 곳으로 모아 열고 닫아도 기록 깊이가 늘 그대로입니다.) */
var MODAL_PUSH = 0;      /* ♻️ v3.6.69 — 우리가 쌓아 둔 팝업 칸 수(겹친 팝업마다 1칸: 무기고→합성→확인 시트 = 3) */var POP_SELF = false;    /* 우리가 history.back() 으로 정리한 칸 — popstate 에서 한 번 무시 */var MODAL_TIMER = null;  /* 닫은 팝업의 칸을 되돌리는 예약 (곧바로 다음 팝업을 열면 그 칸을 그대로 씀) */var MODAL_POP_CLOSING = false;  /* 뒤로가기(popstate)로 팝업을 닫는 중 — 그 칸은 이미 사라졌으니 modalConsume 이 또 되돌리지 않게 */function overlayOpen(){
  return !!($("#sheet")  && !$("#sheet").hidden)
      || !!($("#quiz")   && !$("#quiz").hidden)
      || !!($("#speak")  && !$("#speak").hidden)
      || !!($("#typer")  && !$("#typer").hidden)
      || !!($("#armoryPop") && !$("#armoryPop").hidden)
      || !!($("#shopPop") && !$("#shopPop").hidden)
      || !!($("#fusionPop") && !$("#fusionPop").hidden)
      || !!($("#badgePop") && !$("#badgePop").hidden)
      || !!($("#badgeCert") && !$("#badgeCert").hidden)
      || !!($("#weekEvPop") && !$("#weekEvPop").hidden)
      || !!($("#nhCryPop") && !$("#nhCryPop").hidden)
      || !!($("#badgeCelebPop") && !$("#badgeCelebPop").hidden);
}function modalFlush(){
  /* 예약된 '칸 되돌리기'를 취소하고 그 칸을 지금 화면의 칸으로 넘겨받는다 */
  if(MODAL_TIMER){ clearTimeout(MODAL_TIMER); MODAL_TIMER = null; }
  MODAL_PUSH = 0;
}function pushModal(){
  /* ♻️ v3.6.69 — 겹쳐 뜨는 팝업(무기고 → 합성 → 확인 시트)마다 기록 칸을 하나씩 쌓는다.
     그래야 뒤로가기가 확인 시트 → 합성 모달 → 무기고 순서로 하나씩 닫힌다. */
  if(MODAL_TIMER){                           /* 방금 닫은 팝업의 칸을 그대로 이어 쓴다 (기록 그대로) */
    clearTimeout(MODAL_TIMER); MODAL_TIMER = null;
    MODAL_PUSH = 1;
    return;
  }
  try{
    history.pushState({view:VIEW, modal:1}, "", "#" + VIEW);
    MODAL_PUSH = (MODAL_PUSH || 0) + 1;
  }catch(e){}
}/* 팝업을 닫으면 그 한 칸을 되돌립니다 (뒤로가기와 같은 길).
   다만 닫자마자 다음 팝업을 여는 길(📋 목록 → ⚡ 복습, 퀴즈 → 다시 풀기 …)이 있어,
   되돌리기는 120ms 뒤로 미루고 그 사이에 새 팝업이 열리면 그 칸을 그대로 씁니다. */
function modalConsume(){
  if(MODAL_POP_CLOSING) return;              /* 뒤로가기로 닫히는 중 — 그 칸은 popstate 가 이미 되돌렸다 */
  if(!MODAL_PUSH) return;
  MODAL_PUSH -= 1;
  if(MODAL_PUSH < 0) MODAL_PUSH = 0;
  if(MODAL_TIMER){ clearTimeout(MODAL_TIMER); MODAL_TIMER = null; }
  if(overlayOpen()){
    /* ♻️ v3.6.69 — 다른 팝업이 아직 떠 있으면(겹친 팝업 중 하나만 닫힘) 그 팝업의 칸 하나만 바로 정리 */
    modalBackOne();
    return;
  }
  MODAL_TIMER = setTimeout(function(){
    MODAL_TIMER = null;
    if(overlayOpen() || MODAL_PUSH) return;  /* 그 사이에 새 팝업이 열렸다 */
    modalBackOne();
  }, 120);
}
/* ✍️ v3.6.106 — history.back() 안전장치: 지금 칸이 정말 '팝업 칸'(state.modal)일 때만 되돌립니다.
   팝업 칸이 아닌데 history.back() 을 부르면 화면 칸이나 앱 자체를 밀어내 앱이 꺼질 수 있습니다. */
function modalBackOne(){
  try{
    var st = history.state;
    if(!st || !st.modal){ MODAL_PUSH = 0; return; }
    POP_SELF = true;
    try{ history.back(); }catch(e){ POP_SELF = false; }
  }catch(e){}
}function openSheet(title, html){
  $("#sheetTitle").textContent = title;
  $("#sheetBody").innerHTML = html;
  $("#sheet").hidden = false;
  pushModal();
  document.body.style.overflow = "hidden";
}function closeSheet(){
  var _sh = $("#sheet"); if(!_sh || _sh.hidden) return;   /* ♻️ v3.6.69 — 이미 닫힌 시트를 또 닫아 기록 칸을 두 번 소모하지 않게 */
  _sh.hidden = true;
  /* ♻️ v3.6.69 — 합성 모달 위에 확인 시트를 띄우므로, 다른 팝업(무기고·상점·합성·뱃지)이 떠 있으면 본문 스크롤 잠금 유지 */
  document.body.style.overflow = (($("#quiz").hidden && $("#speak").hidden && $("#typer").hidden)
    && (!$("#armoryPop") || $("#armoryPop").hidden)
    && (!$("#shopPop") || $("#shopPop").hidden)
    && (!$("#fusionPop") || $("#fusionPop").hidden)
    && (!$("#badgePop") || $("#badgePop").hidden)
    && (!$("#badgeCert") || $("#badgeCert").hidden)
    && (!$("#badgeCelebPop") || $("#badgeCelebPop").hidden)) ? "" : "hidden";
  modalConsume();                     /* v3.6.19 — 열 때 쌓은 기록 한 칸 정리 */
}function historySheetHTML(){
  const earned = S.history.filter(h=>h.delta>0).reduce((a,h)=>a+h.delta,0);
  const spent = S.history.filter(h=>h.delta<0).reduce((a,h)=>a-Math.abs(h.delta),0);
  /* v3.4.4 (류류님) — 전체 포인트 내역은 **읽기 전용 기록**: 스와이프·삭제 버튼 없음.
     이 폰에서 숨기기(스와이프)는 💌 편지함의 편지 카드에만 적용됩니다. */
  const vis = S.history.slice();
  const rows = vis.length ? vis.slice(0,200).map(h=>{
    const d = new Date(h.at);
    const when = (d.getMonth()+1) + "/" + d.getDate() + " " + String(d.getHours()).padStart(2,"0") + ":" + String(d.getMinutes()).padStart(2,"0");
    const nw = isMomGive(h) && !isApproveGive(h) && isMomNew(h);
    /* 💎 v3.6.64 — 수정만 받은 줄(delta 0 · cry N): "−0 EXP" 대신 "💎 +N개" 칩으로
       ✨ v3.6.106 — 수정을 쓴 줄(delta 0 · label "💎 수정 -10"): "💎 −10개" 칩으로 */
    const dnum = Math.round(Number(h.delta) || 0);
    const cryN = Math.max(0, Math.round(Number(h.cry) || 0));
    const labelTxt = String(h.label || "");
    /* 서버 사본에 cry 값이 빠져도 라벨(💎 수정 +N개)만으로 수정 줄을 알아봅니다 */
    const cryOnly = !dnum && (cryN > 0 || /💎 수정 \+\d+개/.test(labelTxt));
    const crySpend = !dnum && /💎 수정 -\d+/.test(labelTxt);
    const crySpendN = crySpend ? (Math.abs(Math.round(Number(h.cry) || 0)) || Number((labelTxt.match(/💎 수정 -(\d+)/) || [])[1] || 0)) : 0;
    return '<div class="histrow' + (nw ? " isnew" : "") + ((cryOnly || crySpend) ? " cryrow" : "") + (crySpend ? " cryspend" : "") + '"><b class="' + ((crySpend || (!cryOnly && dnum <= 0)) ? "minus" : "plus") + '">'
      + (crySpend ? ('💎 −' + crySpendN + '개') : cryOnly ? ('💎 +' + (cryN || 1) + '개') : ((dnum>0?"+":"−") + fmtP(Math.abs(dnum)) + ' EXP')) + '</b>'
      + '<span class="lb">' + esc(expUnit(h.label)) + '</span>' + (nw ? '<span class="rqnewb">NEW</span>' : '')
      + '<span class="when">' + when + '</span></div>';
  }).join("") : '<div class="empty">아직 내역이 없어요. 미션을 클리어해 보세요!</div>';
  return `
    <div class="momnote">지금 <b>${fmtP(shownPoints())} EXP</b> · 모은 <b class="plus">${fmtP(earned)} EXP</b> · 쓴 <b class="minus">${fmtP(Math.abs(spent))} EXP</b> · ${walletCompleted() ? fmtP(walletStep()) + ' EXP <b>' + walletCompleted() + '회</b> 달성 · ' : ''}목표 <b>${fmtP(walletStep())} EXP</b></div>
    <div style="margin-top:10px">${rows}</div>
  `;
}function refreshHistorySheet(){ const b = $("#sheetBody"); if(b && !$("#sheet").hidden) b.innerHTML = historySheetHTML(); }function openHistory(){
  openSheet("📜 포인트 내역", historySheetHTML());
}function openHanjaList(){
  const pool = hanjaPool();
  const items = pool.map(h=>{
    const p = hp(h.c);
    const cls = p.need ? " need" : (p.ok>0 ? " ok" : "");
    return '<div class="hj' + cls + '"><b>' + esc(h.c) + '</b><span>' + esc(h.h) + '</span></div>';
  }).join("");
  const st = hanjaStat();
  const mastered = pool.filter(h=>hp(h.c).ok > 0).length;
  openSheet("📚 한자 7급 " + st.total + "자 · " + st.done + " / " + st.total,
    '<div class="hintline">노란 칸 = 복습 필요 · 초록 칸 = 한 번 이상 맞힘</div>'
    + '<button class="review-banner" data-act="hanjaReview" style="margin:10px 0 12px"' + (mastered ? "" : " disabled") + '><span class="rb-i">⚡</span><span><b>틈틈이 복습 보너스</b><span>' + (mastered ? "외운 한자 " + mastered + "자로 5문제 → 문제마다 +3 EXP" : "한자를 맞히면 복습 보너스가 열려요") + '</span></span></button>'
    + '<div class="hanja-list">' + items + '</div>');
}function needConfirm(msg, yesLabel, fn){
  openSheet("확인", '<div class="fb no" style="margin-bottom:12px;white-space:pre-line">' + esc(msg) + '</div>'
    + '<div class="grid2"><button class="btn ghost" data-close="1">취소</button>'
    + '<button class="btn primary" data-act="confirmYes">' + esc(yesLabel) + '</button></div>');
  pendingConfirm = fn;
}
/* ── 동작 ───────────────────────────── */
async function handleAct(act, el){
  const id = el.dataset.id;
  switch(act){
    case "go": {
      var gv = el.dataset.view || "home";
      go(gv);
      /* ⌨️ v3.6.103 — 타자 도전은 중간 시작 카드를 건너뛰고 같은 클릭 제스처 안에서 바로 출격 + #tyin 즉시 포커스 */
      if(gv === "typing"){ try{ if(typeof typingEnterDirect === "function") typingEnterDirect(); }catch(e){} }
      break;
    }
    /* 💌 포인트 신청 — +10P 같은 버튼은 누를 때마다 더해집니다(최대 999P) */
    case "rqWant": {
      const v = Number(el.dataset.v);
      if(v > 0){
        RQ.want = Math.min(999, (Number(RQ.want) || 0) + v);
        RQ.parts = RQ.parts || {};
        RQ.parts[v] = (Number(RQ.parts[v]) || 0) + 1;
        renderRequestPane();
        const c = $("#rqCustom"); if(c) c.value = String(RQ.want);
      }
      break;
    }
    case "rqSend": sendRequest(); break;
    case "rqReset": rqReset(); break;
    case "rqMic": rqMicToggle(); break;      /* v3.6.16 — 🎤 말로 쓰기(한국어 음성인식) */
    case "rqTab": RQ.tab = String(el.dataset.k || "all"); rqSaveTab(); renderRequestPane(); break;
    case "rqMomOk": rqMomConfirm(el.dataset.hid); break;
    case "rqReqOk": rqReqConfirm(el.dataset.id); break;
    case "rqAllOk": rqAllConfirm(); break;
    case "rqHide": swHide(el.closest(".swrow")); break;
    case "rqFold": rqComposeToggle(); break;                    /* ✏️ v3.6.45 작성 칸 접기/펼치기 */
    /* 💎 v3.6.75 — 요일 이벤트 팝업 */
    case "weekEvClose": weekEventPopClose(); break;
    case "weekEvSkip": weekEventMarkSkippedToday(); weekEventPopClose(); break;
    /* 🌱 v3.6.86 — 새 한자 수정 보상 안내 팝업 */
    case "nhCryClose": if(typeof nhCryPopClose === "function") nhCryPopClose(); break;
    case "nhCryOff": if(typeof nhCryPopSetOff === "function") nhCryPopSetOff(); if(typeof nhCryPopClose === "function") nhCryPopClose(); toast("🌱 한자 수정 규칙 안내는 다시 안 띄울게!"); break;
    case "weekEvGo": {
      var evk = weekEventPopKind || weekEventKindNow();
      if($("#weekEvPop") && !$("#weekEvPop").hidden) weekEventPopClose();
      if(evk) go(evk === "rp" ? "rp" : "path");   /* v3.6.79 — both 날은 Pathways 로 */
      break;
    }
    case "chestOpen": chestTap(); break;                        /* 🎁 v3.6.45 상자 열기 / [확인!] 닫기 */
    case "chestClose": chestClose(); break;
    case "chestOpenCard": chestOpenFromCard("chest", el.dataset.id); break;
    case "chestOpenPipi": chestOpenFromCard("pipi", el.dataset.key); break;
    /* ⚔️ v3.6.49 — 무기고 · 뱃지 안내 */
    case "armoryOpen": openArmory(); break;
    case "armoryClose": closeArmory(); break;
    case "shopOpen": openShop(); break;
    case "shopClose": closeShop(); break;
    case "fusionOpen": openFusion(); break;
    case "fusionClose": closeFusion(); break;
    case "fusionBuy": confirmCraftFusion(el.dataset.fus); break;
    case "fusionDismantle": confirmDismantleFusion(el.dataset.fus); break;
    case "fusionEquip": equipFusion(el.dataset.fus); break;
    case "shopBuy": buyLobbyBg(el.dataset.bg); break;
    case "shopEquip": equipLobbyBg(el.dataset.bg); break;
    case "shopFxBuy": buyLobbyFx(el.dataset.fx); break;
    case "shopFxEquip": equipLobbyFx(el.dataset.fx); break;
    /* 🗣️ v3.6.81 — 💎 상점 목소리 구매 · 장착 · 미리 듣기 */
    case "shopVoiceBuy": buyLobbyVoice(el.dataset.voice); break;
    case "shopVoiceEquip": equipLobbyVoice(el.dataset.voice); break;
    case "shopVoiceListen": previewLobbyVoice(el.dataset.voice); break;
    /* 🚀 v3.6.88 — 💎 상점 우주선 스킨 구매 · 장착 */
    case "shopShipBuy": buyLobbyShip(el.dataset.ship); break;
    case "shopShipEquip": equipLobbyShip(el.dataset.ship); break;
    case "soundToggle": soundToggle(); break;   /* 🔊 v3.6.95 — 효과음 ON/OFF 토글 */
    case "bgmToggle": bgmToggle(); break;       /* 🎵 v3.6.103 — 배경음만 따로 ON/OFF 토글 (기본 꺼짐) */
    case "lobbyShipTap": lobbyShipTakeoff(el); break;   /* 🚀 v3.6.103 — 누른 우주선(el)만 자기 궤적으로 이륙 */
    case "lobbyShipToggle": lobbyShipToggle(); break;   /* 🔒🚀 v3.6.103 — 우주선 격납고에 넣기 / 꺼내기 */
    case "armoryEquip": equipWeapon(el.dataset.tier); break;
    case "armoryAura": setWeaponAura(el.dataset.aura); break;
    case "fusionKeep": confirmKeepFusion(el.dataset.fus); break;   /* ✨ v3.6.106 — 합성 무기 영구 소장 (💎10) */
    /* 🏅 v3.6.50 — 용사의 뱃지 100종 도감 · 🖨️ A4 상장 */
    case "badgeOpen": openBadges(); break;
    case "badgeClose": closeBadges(); break;
    case "badgeFilter": setBadgeFilter(el.dataset.k || "all"); break;
    case "badgeSel": selectBadge(el.dataset.id || ""); break;
    case "badgeCert": openBadgeCert(); break;
    case "badgeCertClose": closeBadgeCert(); break;
    case "badgePrint": printBadgeCert(); break;
    /* 🎉 v3.6.73 — 새 뱃지 축하 팝업 */
    case "badgeCelebClose": badgeCelebClose(); break;
    case "badgeCelebNext": badgeCelebNext(); break;
    case "badgeCelebBook": badgeCelebBook(); break;
    /* ⌨️ v3.6.38 — 타자 연습 */
    case "tpStart": tpStart(TP.mode); break;
    case "tpMode": tpModeChange(String(el.dataset.k || "ko")); break;
    case "tpSubmit": tpSubmit(); break;
    case "tpSkip": tpSkip(); break;
    case "tpRestart": tpStart(TP.mode); break;
    case "rpCheck": rpCheck(id); break;
    case "rpHint": rpHint(id); break;
    case "rpHintKr": {                     /* 💡 v3.6.44 — Reading Planet 한글 힌트 펼치기/접기 (무한 · 감점 0) · ✍️ v3.6.85 🔮 힌트 마법 칩 */
      const hw = S.words.find(x=>x.id===id); if(!hw) break;
      if(!rpHintKrOn(hw)) break;
      if(RPV.phase === "rec") rpVoiceAbort();
      const prevVal = (document.getElementById("rpin-" + id) || {}).value || "";
      /* ✍️ v3.6.106 — 키보드가 이미 열려 있을 때(kb-open · 입력칸 포커스)만 다시 포커스 유지 · 아니면 키보드를 열지 않음 */
      const studyEl = document.getElementById("study");
      const actEl = document.activeElement;
      const kbWas = !!(studyEl && studyEl.classList.contains("kb-open")) || !!(actEl && actEl.classList && actEl.classList.contains("rpwrite"));
      const was = (RPKR.id === id && RPKR.open);
      RPKR.id = id; RPKR.open = !was;
      if(RPKR.open && RPKR.used) RPKR.used[id] = true;   /* ✍️ v3.6.85 — 한 번이라도 열면 이 단어는 노힌트 크리티컬 대상에서 빠짐 */
      renderWordPane("reading_planet");
      const inp = document.getElementById("rpin-" + id);
      if(inp){ if(prevVal) inp.value = prevVal; rpBubbleSync(inp); if(kbWas) kbFocus(inp); }
      break;
    }
    case "rpvStart": rpVoiceStart(id); break;
    case "rpvStop": rpVoiceStop(); break;
    case "hanjaAnswer": hanjaAnswer(el.dataset.o); break;
    /* 🙋 이의제기 — 오답 화면에서 엄마 편지함으로 (v3.4.5) */
    case "appeal": aplSend(String(el.dataset.kind || "")); break;
    case "hanjaNextWrong": hanjaNextWrong(); break;
    case "hjwNextWrong": hjwNextWrong(); break;
    case "rpGiveupNext": rpGiveupNext(); break;
    case "hanjaAgain": hanjaAgain(); break;
    case "hjGo": hjGo(el.dataset.mode); break;
    case "hjGate": hjGate(); break;
    case "hjwCheck": hjwCheck(); break;
    /* 🌱 새 한자 (준6급 75자) — v3.5 */
    case "hjTab": {
      HJ.tab = (el.dataset.tab === "new") ? "new" : "rev";
      HJ.mode = "gate"; HJ.c = null; HJ.picked = null; HJ.inp = ""; HJ.peek = false;
      ST.q++;
      renderStudy();
      if(HJ.tab === "new" && typeof nhCryPopMaybe === "function") setTimeout(nhCryPopMaybe, 80);   /* 🌱 v3.6.86 */
      break;
    }
    case "nhSet": nhEnterSet(parseInt(el.dataset.set, 10) || 1); break;
    case "nhPeek": {
      const i = nhIdx(String(el.dataset.ch || ""));
      if(i < 0) break;
      nhShowCard(Math.floor(i/5) + 1, i % 5, true);
      break;
    }
    case "nhNext": nhShowCard(HJ.set, (HJ.ci || 0) + 1, false); break;
    case "nhPrev": nhShowCard(HJ.set, (HJ.ci || 0) - 1, false); break;
    case "nhHome": {
      HJ.mode = "gate"; HJ.tab = "new"; HJ.peek = false;
      HJ.c = null; HJ.picked = null; HJ.inp = "";
      ST.q++;
      renderStudy();
      break;
    }
    case "nhSay": {
      const x = nhEntry(String(el.dataset.ch || ""));
      if(x) speak(nhHun(x), "ko-KR");
      break;
    }
    case "nhListen": nhListenStart(); break;
    case "nhwOpen": nhwOpen(); break;     /* 🐉 v3.6.89 — 여의주 자리에 훈음 쓰기 입력칸 */
    case "nhwClose": nhwClose(); break;   /* 🐉 v3.6.89 — 여의주로 돌아가기 */
    case "nhwCheck": nhwCheck(); break;   /* v3.6.15 — ✍️ 훈음 직접 쓰기 */
    case "nhAppeal": aplSend("nhcard"); break;
    case "nhPass": nhPassCard(); break;
    case "nhQuizStart": nhStartQuiz("set", HJ.set); break;
    case "nhWrongQuiz": nhStartQuiz("wrong"); break;
    case "nhAnswer": nhAnswer(el.dataset.o); break;
    case "nhNextWrong": nhNextWrong(); break;
    /* 칭찬포인트 */
    /* 미션 */
    case "lifeTap": lifeTap(el.dataset.k || "", el); break;   /* #175 🌿 생활 루틴 타일 */
    case "lifeMealPick": lifeMealPick(el.dataset.v, el); break;   /* 🍚 v3.6.72 밥 체크박스 토글 (항목마다 +50 EXP) */
    case "lifeMealConfirm": lifeMealConfirm(el); break;           /* 🍚 v3.6.72 체크한 만큼(50·100·150 EXP) 밥 받기 */
    case "affirmRead": affirmTapRead(el); break;                /* 💬 v3.6.25 오늘의 한 마디 읽었어요 +10P */
    case "openMission": {
      const m = S.missions.find(x=>x.id===id); if(!m) return;
      m.openAt = todayStr(); save(); renderMissions(); break;
    }
    case "closeMission": {
      const m = S.missions.find(x=>x.id===id); if(!m) return;
      m.openAt = null; save(); renderMissions(); break;
    }
    /* ✅ 완료 누름 → **바로 완료(CLEAR!) + 바로 포인트 지급**(v3.6.42).
       clearedAt 을 지금 시각(ISO)으로 적고 addPoints(+NP) → quest_kid_push 로 함께 올립니다.
       잘못 눌렀으면 완료 카드를 0.5초 길게 눌러 취소(포인트도 회수)하거나, 엄마가 다이어리에서 ↩ 취소해요.
       옛 '엄마 확인 대기(pendingAt)' 흐름은 남아 있지만 새로 만들지 않습니다(옛 기록 호환용). */
    case "clearMission": {
      const m = S.missions.find(x=>x.id===id); if(!m) return;
      const t = todayStr();
      if(misCleared(m)) return;          /* v3.6.33 — 이미 클리어(엄마가 🔄 완료 리셋해야 풀림) */
      if(misWaiting(m)){ break; }        /* 옛 확인 대기 기록은 그대로 ↩️ 취소로만 풀려요 */
      const pts = Math.max(0, Math.round(Number(m.pts) || 0));
      const nowIso = new Date().toISOString();
      m.clearedAt = nowIso;
      m.openAt = t;
      m.pendingAt = null; m.pendingTs = null;
      if(pts > 0){
        addPoints(pts, "✅ 미션 완료 · " + (m.title || "미션"),
          {id:"mokk" + String(m.id||"") + Date.now().toString(36) + Math.random().toString(36).slice(2,4),
           fly:{x:innerWidth/2, y:innerHeight*0.42}});
      }
      save(); renderMissions(); renderHome();
      chime(true); burst(16, ["🎉","⭐","✨","⚡"]);
      praisePop(praiseNext(), "미션 클리어! +" + fmtP(pts) + " EXP 바로 받았어!");
      if(SYNC.timer){ clearTimeout(SYNC.timer); SYNC.timer = null; }
      syncPush();
      questAllClearCheck();     /* 👑 v3.6.47 — 오늘의 퀘스트를 모두 끝낸 직후 한 번만 올클리어 상자 도착 */
      break;
    }
    /* ↩️ 미션 완료 취소(옛 확인 대기용) — v3.6.42 부터 새 '완료!'는 바로 클리어되므로
       클리어된 미션은 misUndoDone(완료 카드 0.5초 길게 누르기)으로 취소합니다. */
    case "cancelMission": {
      const m = S.missions.find(x=>x.id===id); if(!m) return;
      if(misCleared(m)) return;
      if(!m.pendingAt && !m.pendingTs){
        /* v3.6.30 — 화면만 옛 초록(⏳ 확인 중)으로 남아 있을 때: 취소할 게 없다고 알리고,
           화면도 지금 메모리 상태로 다시 그려 초록이 그대로 굳어 있지 않게 합니다. */
        toast("취소할 확인 신청이 없어!");
        renderMissions(); renderHome();
        break;
      }
      m.pendingAt = null; m.pendingTs = null;
      m.cancelTs = Date.now();
      save(); renderMissions(); renderHome();
      syncPush();
      break;
    }
    case "wordFilter": rpVoiceAbort(); filters[el.dataset.book] = el.dataset.k; unitScopeSave(); renderWordPane(el.dataset.book); break;
    case "pathUnit": {
      filters.pathways = el.dataset.k || "all";
      const base = ((filters.pathways === "all") ? bookWords("pathways") : bookWords("pathways").filter(w=>(w.unit||"") === filters.pathways));
      if(base.length <= 10) filters.pathwaysSet = "all";
      unitScopeSave();                          /* v3.6.13 — 고른 유닛을 기기에 기억 */
      renderWordPane("pathways");
      break;
    }
    case "pathSet": filters.pathwaysSet = el.dataset.k || "all"; unitScopeSave(); renderWordPane("pathways"); break;
    case "shuffleWord": {
      const book = el.dataset.book || "pathways";
      const q = wq[book];
      if(!q || q.ids.length < 2){ toast("남은 단어가 하나뿐이야"); break; }
      const i = 1 + Math.floor(Math.random() * (q.ids.length - 1));   /* 지금 단어 말고 다른 것 */
      const t = q.ids[0]; q.ids[0] = q.ids[i]; q.ids[i] = t;
      renderWordPane(book);
      break;
    }
    case "passWord": {
      /* v3.6.5 — 맨 아래 ⏩ 패스는 바로 다음 단어가 아니라 '정답 확인 화면'을 열어 준다(0P) */
      const book = el.dataset.book || "pathways";
      if(RPV.phase === "rec") rpVoiceAbort();
      const q = wq[book];
      const curId = (q && q.ids.length) ? q.ids[0] : null;
      if(!curId) break;
      revealed.add(curId);
      if(book === "reading_planet"){ ST.pin = null; rpVoiceReset(); }
      renderWordPane(book);
      break;
    }
    case "shuffleQueue": {
      const book = el.dataset.book || "pathways";
      if(RPV.phase === "rec") rpVoiceAbort();
      const q = wq[book];
      if(q) q.ids = shuffle(q.ids);
      renderWordPane(book);
      break;
    }
    case "listMode": case "studyList": openStudyList(); break;
    case "wordReview": closeSheet(); startWordReview(); break;
    case "hanjaReview": closeSheet(); startHanjaReview(); break;
    case "rpNextRound": rpNextRound(); break;
    case "setReset": askSetReset(el.dataset.book || ""); break;   /* v3.6.14 — 🔄 세트 리셋 */
    case "pathShowDone": filters.pathwaysShowDone = !filters.pathwaysShowDone; renderWordPane("pathways"); break;
    case "pathNextRound": {
      const sc = pathScope();
      const R = pathRound(sc.key);
      R.round = (R.round || 1) + 1;
      R.done = {};
      filters.pathwaysShowDone = false;
      swNewRound();                                            /* ⏱️ 새 바퀴는 0분 00초부터 */
      save(); renderWordPane("pathways"); renderHome();
      break;
    }
    case "reveal": {
      const w = S.words.find(x=>x.id===id); if(!w) return;
      if(w.book === "reading_planet"){
        /* v3.6.6 — 듣던 말·오답 안내가 정답 확인 화면에 남지 않게 정리 */
        rpVoiceAbort();
        ST.pin = null;
      }
      revealed.add(id);                     /* 정답을 봤으니 이번 단어는 패스(0P) */
      speak(w.w, "en-US");
      renderWordPane(w.book);          /* v3.6.2 류류님: "👀 정답 확인 — 이번 단어는 패스(0P)" 토스트도 띄우지 않기 */
      break;
    }
    case "revealPass": {                    /* ➡️ 정답 본 단어는 포인트 없이 큐 맨 뒤로 */
      const book = el.dataset.book || "pathways";
      const q = wq[book];
      revealed.delete(id);
      if(q && q.ids.length > 1){
        const i = q.ids.indexOf(id);
        if(i > 0) q.ids.push(q.ids.splice(i, 1)[0]);   /* 이번 단어를 맨 뒤로 */
        else q.ids.push(q.ids.shift());
      }
      if(book === "reading_planet"){
        ST.pin = null; RPTRY.id = null; RPTRY.n = 0;
        rpVoiceAbort(); RPV.phase = "idle"; RPV.id = null;
      }
      renderWordPane(book);
      if(q && q.ids.length <= 1) toast("이 단어가 마지막이야! 정답은 다시 가렸어 💪");
      break;
    }
    case "sayWord": { const w = S.words.find(x=>x.id===id); if(w) speak(w.w, "en-US"); break; }
    case "sayDef":  { const w = S.words.find(x=>x.id===id); if(w) speak(w.d, "en-US"); break; }
    case "sayEx":   { const w = S.words.find(x=>x.id===id); if(w) speak(w.e, "en-US"); break; }
    case "boss": {
      const w = S.words.find(x=>x.id===id); if(!w) return;
      w.boss = !w.boss; save(); renderWordPane(w.book);
      break;
    }
    case "kill": {
      const w = S.words.find(x=>x.id===id); if(!w) return;
      if(w.doneAt){
        w.doneAt = null; w.boss = false; save(); renderWordPane(w.book); renderHome();
        break;
      }
      w.doneAt = new Date().toISOString(); w.boss = false; revealed.add(id);
      if(w.book === "pathways"){
        roundMark(w.id);
        const stK = roundStat();
        if(stK.all){
          /* 💎 v3.6.64 — 처치로 한 세트를 다 채운 순간에도 💎 수정 지급 (v3.6.75 — 요일 이벤트 +3개 · v3.6.103 같은 바퀴도 완주할 때마다 매번) */
          const cryK = crystalPathwaysAward(crystalStudyKey("pw", stK.key, stK.round), "🎉 " + pathSetName(stK.sc) + " 한 바퀴 완주");
          const bK = setBonusAward("pathways|" + stK.key, pathSetName(stK.sc), cryK);   /* v3.6.14 */
          if(cryK && !bK){
            /* 🎉 v3.6.83 — 두 번째 이후 완주라도 💎 수정 +3개 이상이면 큰 축하 팝업 */
            if(crystalAwardN(cryK) >= 3){
              bigCelebrate("🎉 " + pathSetName(stK.sc) + " 완주!", "💎 수정 +" + crystalAwardN(cryK) + "개 받았어! · 내역에 남았어", "💎", true, "en");
              burst(26, ["💎","✨","⭐","🎉"]); enSndGood();
            }else{
              toast("🎉 " + pathSetName(stK.sc) + " 완주! 💎 수정 +" + crystalAwardN(cryK) + "개 받았어!");
            }
          }
        }
      }
      save();
      renderWordPane(w.book); renderHome();
      addPoints(wordPts(), "💥 " + wordScopeLabel(w) + " · " + w.w + " 처치", {fly:{x:innerWidth/2, y:innerHeight*0.5}});
      enSndGood(); burst(16, ["💥","⭐","✨","🎉"]); speak(w.w, "en-US");
      maybeCheer(0.5);   /* v3.6.21 — 통과할 때 짧은 칭찬·응원 */
      break;
    }
    case "saySpeak": {
      if(revealed.has(id)){ break; }
      openSpeak(id, true, el.dataset.mode);
      break;
    }
    case "speakStart": openSpeak(); break;
    case "tyOne": {
      const w = S.words.find(x=>x.id===id); if(!w) return;
      startTyping([w], {});
      break;
    }
    case "rpStart": startTypeSession("reading_planet"); break;
    case "rpSample": closeSheet(); startTyping(RP_SAMPLES.map(x=>Object.assign({id:"sample-"+normWord(x.w)}, x)), {sample:true}); break;
    /* 말하기 */
    case "spkStart": clearSpkOut(); await startSpeak(); break;
    case "spkReveal": {                     /* v3.6.7 — 👀 정답 보기: 정답 공개 뒤로는 무한 재도전 · 맞히면 +5P */
      clearSpkOut();
      if(!SPK.word || SPK.shown) break;
      SPK.shown = true;
      SPK.phase = "seen";
      renderSpeak();
      break;
    }
    case "spkPassBtn": {                     /* v3.6.7 — ⏭️ 패스: 정답을 보여 주고 0P */
      clearSpkOut();
      if(!SPK.word) break;
      SPK.shown = true;
      SPK.phase = "passview";
      renderSpeak();
      break;
    }
    case "spkPassNext": {                    /* ➡️ 다음 단어로 — 0P · 이번 단어는 큐 맨 뒤로 */
      clearSpkOut();
      const pid = SPK.word && SPK.word.id;
      const pq = wq.pathways;
      if(pq && pid && pq.ids.length > 1){
        const pi = pq.ids.indexOf(pid);
        if(pi > 0) pq.ids.push(pq.ids.splice(pi, 1)[0]);
        else pq.ids.push(pq.ids.shift());
      }
      closeSpeak();
      break;
    }
    case "spkStop": stopSpeak(); break;
    case "spkListen": if(SPK.word) speak(SPK.word.w, "en-US"); break;
    case "spkHint": {
      SPK.hinted = true;
      openSheet("💡 힌트", '<div class="defbox" style="font-size:15px">' + esc(SPK.word.d) + '</div>'
        + '<div class="hintline">이제 영어로 말해 봐! (힌트 사용 시 +' + hintPts() + ' EXP)</div>'
        + '<button class="btn primary wide" data-close="1">알겠어!</button>');
      break;
    }
    case "spkAppeal": clearSpkOut(); await saveAppeal(); break;
    case "spkAgain": {
      clearSpkOut();
      SPK.hinted = SPK.hinted; SPK.phase = "ready"; SPK.heard = ""; SPK.grade = null; renderSpeak();
      break;
    }
    case "spkNext": {
      clearSpkOut();
      closeSpeak();
      if(VIEW === "path") renderWordPane("pathways");
      break;
    }
    case "spkClose": clearSpkOut(); modalBackOr(closeSpeak); break;
    /* ⏱️ 말하기 스탑워치 */
    case "swOn": {
      SW.on = true; swSave();
      if($("#speak") && !$("#speak").hidden) swStart(SPK.roundKey || pathScope().key);
      /* v3.6.12 — Pathways는 말하기 팝업이 아니라 #study 인라인 카드(v3.6.5) — 카드에서 켜도 바로 흐르게 */
      else if(ST.book === "pathways" && $("#study") && !$("#study").hidden) swStart(pathScope().key);
      else swKey(pathScope().key);
      swPaint();
      break;
    }
    case "swOff": { SW.on = false; swSave(); swStop(); swPaint(); break; }
    case "swReset": swReset(); break;
    /* 쓰기 */
    case "tyCheck": checkType(); break;
    case "tyNext": tyNext(); break;
    case "tyRetry": TY.phase = "ask"; renderTyping(); break;
    case "tySay": { const it = TY.items[TY.i]; if(it) speak(it.d, "en-US"); break; }
    case "tyHint": {
      const it = TY.items[TY.i];
      if(!it) break;
      TY.hinted = true;
      TY.phase = "ask"; renderTyping();
      break;
    }
    case "tyAgain": {
      const items = TY.items.slice();
      startTyping(shuffle(items), {sample: TY.sample});
      break;
    }
    case "tyClose": modalBackOr(closeTyping); break;
    /* 한자 */
    case "hanjaFilter": hanjaFilter = el.dataset.k; renderHanja(); break;
    case "hanjaPass": {
      if(hq.ids.length < 2){ toast("이 한자가 마지막이야! 지금 풀어 보자 💪"); break; }
      hq.ids.push(hq.ids.shift());
      HJ.c = null; HJ.picked = null;                 /* 보던 오답 화면은 지우고 다음 글자로 */
      renderHanja();
      break;
    }
    case "hanjaShuffle": hq.ids = shuffle(hq.ids); renderHanja(); break;
    case "hanjaNextRound": {
      const r = hanjaRoundObj();
      r.round = (r.round || 1) + 1; r.done = {};
      hq.ids = shuffle(hanjaPool().map(h=>h.c));
      HJ.c = null; HJ.picked = null;
      save(); renderHanja(); renderHome();
      break;
    }
    case "hjwPass": {
      const ids = hanjaWriteQueue();
      if(ids.length < 2){ toast("이 한자가 마지막이야! 지금 써 보자 💪"); break; }
      ids.push(ids.shift());
      HJ.c = null; HJ.picked = null; HJ.inp = "";
      renderHanja();
      break;
    }
    case "hjwNextRound": {
      const w = hanjaWriteObj();
      w.round = (w.round || 1) + 1; w.done = {};
      hwq.ids = shuffle(hanjaPool().map(h=>h.c));
      HJ.c = null; HJ.picked = null; HJ.inp = "";
      save(); renderHanja(); renderHome();
      break;
    }
    case "answer": if(Q){ answer(el.dataset.o); } break;
    case "next": nextQuestion(); break;
    case "again": if(Q){ const cfg = Q.cfg; closeQuiz(); startQuiz(cfg); } break;
    case "closeQuiz": modalBackOr(closeQuiz); break;
    /* 항의함 */
    /* 설정 */
    case "history": openHistory(); break;
    /* 🔐 v3.6.31 로그아웃 — 실수로 눌리지 않게 한 번 더 물어봅니다 */
    case "logout": needConfirm("이 기기에서 로그아웃할까요?\n다시 쓰려면 이메일과 비밀번호가 필요해요.", "로그아웃", doLogout); break;
    case "hanjaList": openHanjaList(); break;
    case "confirmYes": {
      const fn = pendingConfirm; pendingConfirm = null;
      if(typeof fn === "function") fn();
      break;
    }
    case "walletClaim": {
      /* 🎁 v3.6.17 — 편지함의 축하 선물을 아이가 원할 때 지갑에 넣습니다 (한 번만) */
      const g = walletGifts().filter(x=>x && String(x.id) === String(id))[0];
      if(!g || g.claimedAt) break;
      g.claimedAt = new Date().toISOString();
      walletMirror();
      addPoints(Number(g.amount) || 0, "🎁 " + fmtP(g.m) + " EXP 달성 축하 선물 +" + fmtP(g.amount) + " EXP");
      try{ syncPush(); }catch(e){}          /* v3.6.22 — 선물 수령은 미루지 않고 바로 서버로 */
      chime(true);
      burst(20, ["🎁","🎉","⭐","✨","💖"]);
      flyPoints(Number(g.amount) || 0, {x: innerWidth/2, y: innerHeight*0.38});
      praisePop(pick([
        "선물까지 받았어! 지갑이 두둑해졌네 💰",
        "모은 만큼 선물이 와! 래현이 최고!",
        "와! 또 하나 모았네! 계속 가 보자 🎁"
      ]));
      renderRequestPane(); renderHome();
      break;
    }
    case "walletDismiss": {
      /* 🎁 v3.6.19 — 다 받은 선물 카드를 편지함에서 정리(숨기기). 객체는 남겨 두고 화면에서만 감춥니다.
         (객체를 지우면 checkWalletMilestones 가 같은 마일스톤을 다시 만들어 냅니다) 포인트는 그대로입니다. */
      giftDismiss(id);
      break;
    }
    case "redeem": {
      const t = walletStep();
      if(S.points < t) return;
      needConfirm("🎁 " + walletTitle() + "에서 " + fmtP(t) + "P를 꺼낼까요?", "꺼내기", ()=>{
        S.points -= t; S.redeemed = (S.redeemed||0)+1;
        S.history.unshift({at:new Date().toISOString(), delta:-t, label:"🎁 " + walletTitle() + " " + fmtP(t) + "P 꺼내기"});
        save(); renderGauge(); closeSheet();
        openSheet("🎉 " + fmtP(t) + "P 달성!", '<div class="quz-sum"><div class="em">👛</div><h3>' + esc(walletTitle()) + '에서 꺼냈어!</h3>'
          + '<p>엄마에게 이 화면을 보여 줘!<br>다음 ' + fmtP(t) + 'P를 향해 다시 모아 보자.</p>'
          + '<button class="btn blue wide" data-close="1">좋아!</button></div>');
        burst(34, ["👛","🎁","⭐","🎉","✨"]); chime(true);
      });
      break;
    }
  }
}
function closeSpeak(){
  clearSpkOut();
  clearTimeout(SPK.stopTimer); clearTimeout(SPK.androidTimer);
  try{ if(SPK.stream) SPK.stream.getTracks().forEach(t=>t.stop()); }catch(e){}
  try{ if(SPK.sr) SPK.sr.abort(); }catch(e){}
  try{ if(SPK.rec && SPK.rec.state !== "inactive") SPK.rec.stop(); }catch(e){}
  SPK.sr = null;
  $("#speak").hidden = true;
  swStop();                                   /* ⏱️ 팝업을 닫으면 재던 시간은 멈춤(누적은 이어짐) */
  if(VIEW === "path") renderWordPane("pathways");
  document.body.style.overflow = ($("#quiz").hidden && $("#typer").hidden && $("#sheet").hidden) ? "" : "hidden";
  modalConsume();                     /* v3.6.19 */
}
document.addEventListener("click", (e)=>{
  const close = e.target.closest("[data-close]");
  if(close && close.closest("#sheet")){ modalBackOr(closeSheet); return; }
  const el = e.target.closest("[data-act]");
  if(el){ handleAct(el.dataset.act, el); return; }
});
/* ⌨️ v3.6.94 — 키보드로 입력하는 화면(Reading Planet 단어 쓰기 · 훈음 쓰기 · 새 한자 수련장 쓰기 · 타자 도전 · 쓰기 팝업)의
   버튼/칩을 눌러도 입력칸 포커스(가상 키보드)가 닫히지 않게: 누르는 순간(pointerdown·mousedown)의 기본 동작(포커스 이동)을 막습니다.
   click 은 그대로 발생해서 기존 동작은 하나도 바뀌지 않습니다. */
(function(){
  function kbCtrl(e){
    if(!e || e.defaultPrevented) return;
    var t = e.target && e.target.closest ? e.target.closest("button, .spkmini, [data-act]") : null;
    if(!t || t.disabled) return;
    if(!t.closest(".rp-cockpit, .rp-answer, #stBody .rp-inputrow, #stBody .rp-skills, #stBody .hjw, #stBody .hjc.hjw, .dj-write, .dj-menu, .dj-ctrl, .tp-cockpit, .tp-gate .tp-start, #typer .tybtns, #typer .quz-fb, #stTools")) return;
    try{ e.preventDefault(); }catch(x){}
  }
  document.addEventListener("pointerdown", kbCtrl, true);
  document.addEventListener("mousedown", kbCtrl, true);
})();
$("#btnHist").addEventListener("click", openHistory);/* 💌 신청 포인트 직접 입력 — 입력칸에 쓴 숫자가 RQ.want 와 늘 같은 값을 가리킵니다 */
document.addEventListener("input", (e)=>{
  const el = e.target;
  if(!el) return;
  /* v3.6.16 — 이유 칸 글자 수(0 / 60) */
  if(el.id === "rqMemo"){ rqMemoCntPaint(); return; }
  /* ✍️ v3.6.85 — Reading Planet 글자 수 슬롯: 입력칸(#rpin-*)에 글자를 칠 때마다 .rpslot 을 채움 */
  if(el.id && el.id.indexOf("rpin-") === 0){ rpBubbleSync(el); return; }   /* ✍️ v3.6.87 — 무기 말풍선 실시간 대답 */
  if(el.id !== "rqCustom") return;
  RQ.want = rqClamp(el.value);
  if(!RQ.want) RQ.parts = {};
  rqWantSumUI();
});/* v3.6.16 — 앱을 벗어나면 마이크를 놓아 줍니다(백그라운드에서 계속 듣지 않게) */
document.addEventListener("visibilitychange", ()=>{
  if(document.hidden && RQMIC.on) rqMicEnd("ok", true);
});/* v3.6.19 — 뒤로가기(←)는 기록을 되돌립니다. go("home") 은 기록을 또 쌓아 뒤로가기가 막혔습니다. */
$("#backBtn").addEventListener("click", backHome);/* 💎 포인트 배지 — 누르면 전체 포인트 내역(단어·독서·한자·미션·엄마 포인트 전부)이 📜 시트로 열립니다 (v3.4.4) */
(function(){
  const pg = $("#ptsBadge");
  if(!pg) return;
  pg.addEventListener("click", ()=>{ openHistory(); });
  pg.addEventListener("keydown", (e)=>{ if(e.key === "Enter" || e.key === " "){ e.preventDefault(); openHistory(); } });
})();$("#btnMissionHome").addEventListener("click", ()=>go("missions"));/* 🔐 v3.6.31 홈 맨 아래 로그인 정보 시트 */
$("#acctBtn").addEventListener("click", openAccountSheet);$("#rpNotice").addEventListener("click", ()=>go("rp"));document.addEventListener("keydown", (e)=>{
  const el = e.target;
  if(e.key === "Enter" && el && el.id && el.id.indexOf("rpin-") === 0){
    e.preventDefault(); rpCheck(el.id.slice(5));
  }
});/* ⌨️ v3.6.38 — 타자 연습 입력 (한글 IME 조합 중에는 채점하지 않음 · 캡처 단계에서 먼저 받습니다) */
document.addEventListener("compositionstart", function(e){
  if(e.target && e.target.id === "tyin") TP.composing = true;
}, true);/* v3.6.40 — 모바일 한글 자판: 자모 하나 칠 때마다 "타닥" (compositionupdate · 30ms 디바운스) */
document.addEventListener("compositionupdate", function(e){
  if(!e.target || e.target.id !== "tyin") return;
  if(!TP.started || TP.done || TP.locked) return;
  var v = String(e.target.value || "");
  var it = tpItem();
  if(it && it.w && tpSame(v, it.w)){                  /* 🚀 v3.6.86 — 한글 IME 조합 중에도 정답과 일치하면 즉시 자동 발사 */
    TP.inLen = v.length;
    tpPaintTyping(e.target);
    tpOnInput(v);
    return;
  }
  tpKeySnd();
  tpInpTap(e.target);
  TP.inLen = v.length;
  tpPaintTyping(e.target);
}, true);document.addEventListener("compositionend", function(e){
  if(!e.target || e.target.id !== "tyin") return;
  TP.composing = false;
  if(TP.pendingSubmit){                          /* 조합 중 Enter·스페이스로 확인을 기다린 경우 → 확정 값을 바로 채점 */
    TP.pendingSubmit = false;
    var val = e.target.value;
    setTimeout(function(){ if($("#tyin")){ $("#tyin").value = String(val == null ? "" : val).trim(); tpCheck(); } }, 0);
    return;
  }
  TP.inLen = String(e.target.value || "").length;
  tpOnInput(e.target.value);
}, true);document.addEventListener("input", function(e){
  if(!e.target || e.target.id !== "tyin") return;
  var val = String(e.target.value || "");
  if(TP.composing){                              /* 🚀 v3.6.86 — 조합 중에도 정답이면 확인 없이 바로 발사 (잔상은 tpPass·tpNext 가 초기화) */
    if(TP.started && !TP.done && !TP.locked){
      var itc = tpItem();
      if(itc && itc.w && tpSame(val, itc.w)){ TP.inLen = val.length; tpOnInput(val); }
    }
    return;
  }
  if(/\s$/.test(val)){                           /* 스페이스바 = 확인! 끝 공백은 지우고 .trim() 으로 바로 채점 (타자음 없음) */
    e.target.value = val.replace(/\s+$/, "");
    if(e.target.value) tpCheck();
    return;
  }
  if(TP.started && !TP.done && !TP.locked){
    var it = tpItem();
    var grew = val.length > (Number(TP.inLen) || 0);     /* 지우기(백스페이스)·자동 비우기는 소리 없음 */
    TP.inLen = val.length;
    if(val && grew && Date.now() >= (Number(TP.muteUntil) || 0) && !(it && it.w && tpSame(val, it.w))){
      tpKeySnd();
      tpInpTap(e.target);
    }
    tpPaintTyping(e.target);
  }
  tpOnInput(val);
}, true);document.addEventListener("keydown", function(e){
  if(!e.target || e.target.id !== "tyin") return;
  if(e.key === "Backspace" || e.key === "Delete"){
    TP.muteUntil = Date.now() + 80;              /* 지우는 키에는 타자음 없음 */
    return;
  }
  if(e.key === " " || e.code === "Space"){
    if(e.isComposing || TP.composing){ TP.pendingSubmit = true; return; }   /* 조합 중 스페이스 → 조합 확정 뒤 확인 */
    e.preventDefault();                          /* 커서에 공백을 넣지 않고 바로 확인 */
    e.target.value = String(e.target.value || "").replace(/\s+$/, "");
    tpCheck();
    return;
  }
  if(e.key !== "Enter") return;
  if(e.isComposing || TP.composing){             /* 모바일 IME 조합 중 Enter(완료) → 조합 확정 뒤 바로 확인 */
    TP.pendingSubmit = true;
    return;
  }
  e.preventDefault();
  tpCheck();
}, true);$("#stClose").addEventListener("click", studyBack);$("#quzClose").addEventListener("click", function(){ modalBackOr(closeQuiz); });$("#spkClose").addEventListener("click", function(){ modalBackOr(closeSpeak); });$("#tyClose").addEventListener("click", function(){ modalBackOr(closeTyping); });$("#typer").addEventListener("keydown", (e)=>{
  if(e.key === "Enter"){ e.preventDefault(); checkType(); }
});(function(){ var _br = $("#btnRedeem"); if(_br) _br.addEventListener("click", ()=>handleAct("redeem", _br)); })();/* 🌟 v3.6.17 — 칭찬 팝업을 톡 누르면 바로 닫힘 */
(function(){ const pr = $("#praise"); if(pr) pr.addEventListener("click", praiseClose); })();$("#sheet").addEventListener("click", (e)=>{ if(e.target.dataset.close) closeSheet(); });document.addEventListener("keydown", (e)=>{
  if(e.key !== "Escape") return;
  if($("#sheet") && !$("#sheet").hidden) modalBackOr(closeSheet);   /* ♻️ v3.6.69 — 확인 시트가 다른 모달 위에 떠 있으면 시트부터 닫는다 */
  else if($("#nhCryPop") && !$("#nhCryPop").hidden && typeof nhCryPopClose === "function") modalBackOr(nhCryPopClose);   /* 🌱 v3.6.86 한자 수정 보상 안내 */
  else if($("#weekEvPop") && !$("#weekEvPop").hidden) modalBackOr(weekEventPopClose);   /* 💎 v3.6.75 요일 이벤트 팝업 */
  else if($("#badgeCelebPop") && !$("#badgeCelebPop").hidden) modalBackOr(badgeCelebClose);   /* 🎉 v3.6.73 새 뱃지 축하 팝업 */
  else if($("#quiz") && !$("#quiz").hidden) modalBackOr(closeQuiz);
  else if(!$("#speak").hidden) modalBackOr(closeSpeak);
  else if(!$("#typer").hidden) modalBackOr(closeTyping);
  else if($("#badgeCert") && !$("#badgeCert").hidden) modalBackOr(closeBadgeCert);
  else if($("#badgePop") && !$("#badgePop").hidden) modalBackOr(closeBadges);
  else if($("#fusionPop") && !$("#fusionPop").hidden) modalBackOr(closeFusion);
  else if($("#shopPop") && !$("#shopPop").hidden) modalBackOr(closeShop);
  else if($("#armoryPop") && !$("#armoryPop").hidden) modalBackOr(closeArmory);
});$("#importFile").addEventListener("change", (e)=>{
  const f = e.target.files && e.target.files[0]; if(!f) return;
  const r = new FileReader();
  r.onload = ()=>{
    try{
      const data = JSON.parse(String(r.result));
      if(!data || typeof data !== "object" || !Array.isArray(data.words) || !Array.isArray(data.missions)) throw new Error("형식이 달라요");
      S = migrate(Object.assign(defaultState(), data));
      try{ if(typeof badgeBaseline === "function") badgeBaseline(); }catch(e){}   /* 🎉 v3.6.73 — 불러온 파일의 옛 뱃지는 팝업 없이 기준 시각으로 */
      save(); renderAll(); syncPush(); closeSheet();
    }catch(err){ toast("불러오지 못했어요: " + err.message); }
  };
  r.readAsText(f);
  e.target.value = "";
});
/* ── 시작 ───────────────────────────── */
function renderAll(){ renderGauge(); renderHome(); renderMissions(); renderHanja(); }
/* 로그인한 뒤에 한 번만 — 예전 '시작' 블록 그대로 */
var BOOTED = false;function bootQuest(){
if(BOOTED) return;
BOOTED = true;
swLoad();
load();
rqSeenMigrate();                     /* v3.3 ‘본 답장’ 기록을 신청별 기록으로 이어받기 */
kidSeenMergeLocal();                 /* v3.4.5 — 이 폰에만 있던 확인·숨김 기록을 S(서버)로 한 번 올리기 */
unitScopeLoad();                     /* v3.6.13 — 지난번에 고른 유닛/범위를 그대로 (숨긴 유닛이면 '전체') */
queueLoad("pathways"); queueLoad("reading_planet");   /* v3.6.13 — 그 범위에서 풀던 차례도 그대로 */
renderAll();
checkWalletMilestones();             /* 👛 v3.6.17 — 1,000P·10,000P 마일스톤 선물을 편지함에 */
loadAppeals();
var bootView = "home";
try{
  bootView = rqSavedView();
  /* 첫 칸은 **홈 바닥**으로 적어 두고, 보던 화면이 홈이 아니면 그 위에 한 칸 쌓습니다.
     v3.6.26 — 칸마다 rq:1(우리 칸)·base:1(앱 바닥)을 붙여, 뒤로가기가 무엇을 건너뛰었는지 알아보게. */
  history.replaceState({view:"home", base:1, rq:1}, "", "#home");
  /* v3.6.26 — 그 위에 **지금 화면 한 칸**만 깔아 둔다(보던 화면이 홈이어도 같다).
     기록은 늘 [홈 바닥][지금 화면] 두 칸 — 뒤로가기 한 번이면 바닥에 닿고, 한 번 더 누르면 나간다. */
  history.pushState({view:bootView, rq:1}, "", "#" + bootView);
}catch(e){ bootView = "home"; }
showView(bootView, false);
/* ✍️ v3.6.106 — navSeedHome(bootView) 는 없앴습니다: 이제 ensureBackGuard 가 손짓마다 제스처 가드를 맞춥니다 */
swPaint();
syncBoot();
window.__questVersion = "3.6.107";
try{ bgmInit(); }catch(e){}          /* 🎵 v3.6.103 — 배경음(BGM) 준비 · 기본 꺼짐 · 🎵 켠 상태에서만 첫 제스처 뒤 SOUND && bgmOn() 일 때 재생 */
/* 🧪 테스트 모드 · 👀 v3.6.76~77 구경 모드 — 상단 바를 띄우고, 첫 진입이면 서버 사본으로 한 번 채웁니다(읽기 1회·쓰기 0회) */
if(TEST_MODE || GUEST_MODE){
  document.body.classList.add("tm");
  if(GUEST_MODE) document.body.classList.add("gm");
  var _tb = $("#tbar"); if(_tb) _tb.hidden = false;
  if(GUEST_MODE){
    var _tbT = $("#tbText"); if(_tbT) _tbT.textContent = "👀 구경 모드 · 실제 기록에 저장 안 됨";
    var _tbL = $("#tbLogout"); if(_tbL){ _tbL.hidden = false; _tbL.addEventListener("click", function(){ doLogout(); }); }
  }
  var _tbR = $("#tbReset"); if(_tbR) _tbR.addEventListener("click", function(){ testResetAll(); });
  testInitFromServer().then(function(got){
    if(!got) return;
    load(); renderAll();
    checkWalletMilestones();
    if(bootView !== "home") showView(bootView, false);
    swPaint(); updateSyncLine();
    try{ console.log(GUEST_MODE ? "[구경 모드] 서버 사본으로 초기화했어요" : "[테스트 모드] 서버 사본으로 초기화했어요"); }catch(e){}
  });
  updateSyncLine();
}
}   /* bootQuest 끝 */
/* 🔒 로그인 상태면 바로 앱, 아니면 게이트 — v3.6.31 */
if(window.Promise && Promise.resolve) rqAuthInit();
