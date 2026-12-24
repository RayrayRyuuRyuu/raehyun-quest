"use strict";
/* 래현 퀘스트 — js/app.js · 상태 초기화(S·migrate) · 로드/저장 · 화면 전환·뒤로가기 가드 · 포인트 · 칭찬/응원 */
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
/* 🎄 v3.6.125 — 다이어리 `🔄 오늘 기록 리셋`(goal.todayResetAt) — 타자 탄 번호(tyRun)도 이 리셋에 맞춰 1탄부터 */
function todayResetMs(){ var ms = Date.parse(String((S && S.goal && S.goal.todayResetAt) || "")); return isFinite(ms) ? ms : 0; }
/* 🎄 v3.6.125 — 다이어리 `🔄 오늘 기록 리셋`(goal.todayResetAt) — 타자 탄 번호(tyRun)도 이 리셋에 맞춰 1탄부터 */
function todayResetMs(){ var ms = Date.parse(String((S && S.goal && S.goal.todayResetAt) || "")); return isFinite(ms) ? ms : 0; }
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
    /* ✨ v3.6.131 — 추가 장착 오라 슬롯(이펙트와 따로 · 기본 없음 = "") · 오라 id 도 ownedFx 에 함께 쌓임 */
    fxAura: "",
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
  /* ✨ v3.6.66 → v3.6.131 — 상점 이펙트 + 추가 장착 오라: 산 목록(항상 star 포함 · 아는 id 만) · 장착 이펙트 · 장착 오라 */
  if(!Array.isArray(st.ownedFx)) st.ownedFx = ["star"];
  st.ownedFx = (function(a){
    var out = ["star"];
    a.forEach(function(x){ x = String(x == null ? "" : x); if(out.indexOf(x) < 0 && (LOBBY_FX.some(function(f){ return f.id === x; }) || LOBBY_FX_AURAS.some(function(f){ return f.id === x; }))) out.push(x); });
    return out;
  })(st.ownedFx);
  if(typeof st.equippedFx !== "string" || st.ownedFx.indexOf(st.equippedFx) < 0 || !LOBBY_FX.some(function(f){ return f.id === st.equippedFx; })) st.equippedFx = "star";
  if(typeof st.fxAura !== "string" || (st.fxAura && (st.ownedFx.indexOf(st.fxAura) < 0 || !LOBBY_FX_AURAS.some(function(a){ return a.id === st.fxAura; })))) st.fxAura = "";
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
      if(!LOBBY_FX.some(function(f){ return f.id === id; }) && !LOBBY_FX_AURAS.some(function(a){ return a.id === id; })) return;   /* ✨ v3.6.131 — 오라 가격도 보존 */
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
  st.ownedFx = LOBBY_FX.concat(LOBBY_FX_AURAS).map(function(f){ return f.id; });   /* ✨ v3.6.131 — 이펙트 + 추가 장착 오라 전부 보유 */
  st.ownedVoices = VOICE_PACKS.map(function(v){ return v.id; });   /* 🗣️ v3.6.81 — 목소리 3종도 전부 보유 */
  st.ownedShips = SHIP_SKINS.map(function(s){ return s.id; });     /* 🚀 v3.6.88 — 우주선 스킨 4종도 전부 보유 */
  st.ownedFusions = WEAPON_FUSIONS.map(function(f){ return f.id; });
  st.savedFusions = WEAPON_FUSIONS.map(function(f){ return f.id; });   /* ✨ v3.6.113 — 영구 소장 합성 무기도 전부 보유 */
  var now = Date.now(), floor = 0, log = {};
  WEAPON_FUSIONS.forEach(function(f){
    log[f.id] = {o:1, t:now};                 /* ♻️ mergeFusState 와 같은 형식 — 보유(o:1) */
    floor += Number(f.price) || 0;
  });
  st.fusLog = log;
  st.fusSpent = Math.max(Math.max(0, Math.round(Number(st.fusSpent) || 0)), floor);
  if(typeof st.equippedBg !== "string" || st.ownedBgs.indexOf(st.equippedBg) < 0) st.equippedBg = "altar";
  if(typeof st.equippedFx !== "string" || st.ownedFx.indexOf(st.equippedFx) < 0 || !LOBBY_FX.some(function(f){ return f.id === st.equippedFx; })) st.equippedFx = "star";
  if(typeof st.fxAura !== "string" || (st.fxAura && (st.ownedFx.indexOf(st.fxAura) < 0 || !LOBBY_FX_AURAS.some(function(a){ return a.id === st.fxAura; })))) st.fxAura = "";   /* ✨ v3.6.131 — 오라 슬롯(기본 없음) */
  if(typeof st.equippedFusion !== "string" || st.ownedFusions.indexOf(st.equippedFusion) < 0) st.equippedFusion = null;
  if(typeof st.voiceId !== "string" || st.ownedVoices.indexOf(st.voiceId) < 0) st.voiceId = "default";
  if(typeof st.shipId !== "string" || st.ownedShips.indexOf(st.shipId) < 0) st.shipId = "default";
  /* 🚀 v3.6.103 — 우주선 격납고(넣기/꺼내기): 기본 false(보임) */
  if(typeof st.shipsHidden !== "boolean") st.shipsHidden = false;   /* 🚀 v3.6.88 */
  if(!st.hanjaRound || typeof st.hanjaRound !== "object") st.hanjaRound = {round:1, done:{}};
  var old = (st.hanjaRound.shop && typeof st.hanjaRound.shop === "object") ? st.hanjaRound.shop : {};
  /* 서버 사본의 상점 미러에 있던 장착 상태(배경 · 이펙트 · 합성 무기 · 목소리)가 아직 안 채워졌으면 이어받습니다 */
  if(st.equippedBg === "altar" && old.eqBg && old.eqBg !== "altar" && st.ownedBgs.indexOf(old.eqBg) >= 0) st.equippedBg = old.eqBg;
  if(st.equippedFx === "star" && old.eqFx && old.eqFx !== "star" && st.ownedFx.indexOf(old.eqFx) >= 0 && LOBBY_FX.some(function(f){ return f.id === old.eqFx; })) st.equippedFx = old.eqFx;
  if(!st.fxAura && old.eqFxAura && st.ownedFx.indexOf(old.eqFxAura) >= 0 && LOBBY_FX_AURAS.some(function(a){ return a.id === old.eqFxAura; })) st.fxAura = old.eqFxAura;
  if(!st.equippedFusion && old.eqFus && st.ownedFusions.indexOf(old.eqFus) >= 0) st.equippedFusion = old.eqFus;
  if(st.voiceId === "default" && old.eqVoice && old.eqVoice !== "default" && st.ownedVoices.indexOf(old.eqVoice) >= 0) st.voiceId = old.eqVoice;
  if(st.shipId === "default" && old.eqShip && old.eqShip !== "default" && st.ownedShips.indexOf(old.eqShip) >= 0) st.shipId = old.eqShip;   /* 🚀 v3.6.88 */
  st.hanjaRound.shop = {bgs: st.ownedBgs.slice(), eqBg: st.equippedBg, fxs: st.ownedFx.slice(), eqFx: st.equippedFx, eqFxAura: st.fxAura || "",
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
}/* 🧪 v3.6.113 — 테스트 모드(?test=1) '모든 아이템 오픈': 상점 배경 9 · 이펙트 8 · 우주선 7 · 목소리 6 · 합성 무기 7(+영구 소장)
   · 실계정·실DB 1도 안 건드림(테스트 저장소 raehyunQuestTestV1 · rqtest: 접두어만 · quest_kid_push 0건)
   · 처음 한 번만(st.testFullDemo) 채우고, 그 뒤에는 테스트 검증 스크립트가 특정 항목을 "미보유"로 덮어쓸 수 있습니다. */
function testFullOpen(st){
  if(typeof TEST_MODE === "undefined" || !TEST_MODE) return false;
  if(!st || typeof st !== "object" || st.testFullDemo) return false;
  st.ownedBgs = LOBBY_BGS.map(function(b){ return b.id; });
  st.ownedFx = LOBBY_FX.concat(LOBBY_FX_AURAS).map(function(f){ return f.id; });   /* ✨ v3.6.131 — 이펙트 + 추가 장착 오라 전부 보유 */
  st.ownedVoices = VOICE_PACKS.map(function(v){ return v.id; });
  st.ownedShips = SHIP_SKINS.map(function(s){ return s.id; });
  st.ownedFusions = WEAPON_FUSIONS.map(function(f){ return f.id; });
  st.savedFusions = WEAPON_FUSIONS.map(function(f){ return f.id; });
  var now = Date.now(), floor = 0, log = {};
  WEAPON_FUSIONS.forEach(function(f){ log[f.id] = {o:1, t:now}; floor += Number(f.price) || 0; });
  st.fusLog = log;
  st.fusSpent = Math.max(Math.max(0, Math.round(Number(st.fusSpent) || 0)), floor);
  if(typeof st.equippedBg !== "string" || st.ownedBgs.indexOf(st.equippedBg) < 0) st.equippedBg = "altar";
  if(typeof st.equippedFx !== "string" || st.ownedFx.indexOf(st.equippedFx) < 0 || !LOBBY_FX.some(function(f){ return f.id === st.equippedFx; })) st.equippedFx = "star";
  if(typeof st.fxAura !== "string" || (st.fxAura && (st.ownedFx.indexOf(st.fxAura) < 0 || !LOBBY_FX_AURAS.some(function(a){ return a.id === st.fxAura; })))) st.fxAura = "";
  if(typeof st.equippedFusion !== "string" || st.ownedFusions.indexOf(st.equippedFusion) < 0) st.equippedFusion = null;
  if(typeof st.voiceId !== "string" || st.ownedVoices.indexOf(st.voiceId) < 0) st.voiceId = "default";
  if(typeof st.shipId !== "string" || st.ownedShips.indexOf(st.shipId) < 0) st.shipId = "default";
  if(typeof st.shipsHidden !== "boolean") st.shipsHidden = false;
  st.testFullDemo = true;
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
  /* 🧪 v3.6.113 — 테스트 모드: 모든 아이템 오픈(한 번만 · 서버 사본을 받아 온 뒤 저장소에 적어 둡니다) */
  if((typeof TEST_MODE !== "undefined" && TEST_MODE) && testFullOpen(S) && raw){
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
    S.hanjaRound.shop = {bgs: ownedBgList().slice(), eqBg: equippedBgId(), fxs: ownedFxList().slice(), eqFx: equippedFxId(), eqFxAura: (typeof equippedFxAuraId === "function" ? (equippedFxAuraId() || "") : ""), voices: ownedVoiceList().slice(), eqVoice: equippedVoiceId(), ships: ownedShipList().slice(), eqShip: equippedShipId(), fus: ownedFusionList().slice(), eqFus: equippedFusionId() || "", fusSpent: fusionSpentCrystals(), fusLog: fusionLogCopy(), fxPaid: fxPaidCopy(), savedFusions: savedFusionList().slice()};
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
    /* ✍️ v3.6.123 — 기록을 쌓는 pushState 는 **사용자 제스처(활성화) 안에서만** 합니다.
       크롬의 History Manipulation Intervention 은 제스처 없이 pushState 한 문서의 기록 칸을
       (맨 처음 칸까지) '뒤로가기에서 건너뛸 칸'으로 표시해서, 폰 뒤로가기가 앱을 통째로 닫아 버립니다.
       제스처가 확인되지 않으면 기록을 늘리지 않고 지금 칸만 바꿉니다(replaceState — 표시가 붙지 않음). */
    var _act = (typeof navigator !== "undefined" && navigator.userActivation) ? !!navigator.userActivation.isActive : true;
    if(push && view !== "home" && _act && !(_prev && _prev.view === view && !_prev.modal)){
      keep.g = 1;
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
  if($("#xmasPop") && !$("#xmasPop").hidden){ xmasPopClose(); return true; }   /* 🎄 v3.6.124 크리스마스 2배 첫 팝업 */
  if($("#weekEvPop") && !$("#weekEvPop").hidden){ weekEventPopClose(); return true; }   /* 💎 v3.6.75 요일 이벤트 팝업 */
  if($("#badgeCelebPop") && !$("#badgeCelebPop").hidden){ badgeCelebClose(); return true; }   /* 🎉 v3.6.73 새 뱃지 축하 팝업 */
  if($("#badgeCert") && !$("#badgeCert").hidden){ closeBadgeCert(); return true; }   /* 🖨️ v3.6.50 상장 */
  if($("#badgePop") && !$("#badgePop").hidden){ closeBadges(); return true; }   /* 🏅 v3.6.50 뱃지 도감 */
  if($("#fusionPop") && !$("#fusionPop").hidden){ closeFusion(); return true; }   /* ⚔️ v3.6.67 무기 합성 (무기고 위에 뜸) */
  if($("#itemZoom") && !$("#itemZoom").hidden){ closeItemZoom(); return true; }   /* 🔍 v3.6.109 상점 크게 보기 라이트박스 (상점 위) */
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
    /* ✍️ v3.6.123 — 제스처(활성화)가 확인된 순간에만 기록을 건드립니다. 제스처 없이 pushState 하면
       크롬이 이 문서의 기록 칸을 전부 '건너뛸 칸'으로 표시해(History Manipulation Intervention)
       오히려 다음 뒤로가기가 앱 밖으로 나가 버립니다. */
    if(typeof navigator !== "undefined" && navigator.userActivation && !navigator.userActivation.isActive) return;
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
    document.addEventListener("click", ensureBackGuard, true);   /* ✍️ v3.6.123 — 터치 탭의 활성화는 click 에서 확정된다 */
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
