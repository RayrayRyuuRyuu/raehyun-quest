"use strict";
/* 래현 퀘스트 — js/study-hanja.js · 한자 7급 복습 · 🌱 새 한자(준6급 75자) 카드/퀴즈 · 한자 입장/고르기/훈음 쓰기 · 객관식 퀴즈 */
/* ── 한자 ───────────────────────────── */
function hp(c){ return S.hp[c] || {ok:0,no:0,need:false}; }
/* ── 한자 7급 복습: 랜덤 1자씩 · 바퀴(round) ─────────────── */
function hanjaRoundObj(){
  if(!S.hanjaRound || typeof S.hanjaRound !== "object") S.hanjaRound = {round:1, done:{}};
  if(typeof S.hanjaRound.round !== "number" || S.hanjaRound.round < 1) S.hanjaRound.round = 1;
  if(!S.hanjaRound.done || typeof S.hanjaRound.done !== "object") S.hanjaRound.done = {};
  return S.hanjaRound;
}function hanjaDone(c){ return !!hanjaRoundObj().done[c]; }function hanjaMarkDone(c){ hanjaRoundObj().done[c] = true; }
/* v3.2 — 엄마가 다이어리 🀄 한자 목록에서 고친 훈음·급수, 지운 한자, 추가한 한자를 그대로 씁니다.
   엄마가 정하는 값이라 서버 상태의 goal.hanja 에 담겨 오고(아이 앱은 읽기만), 아이 기록은 건드리지 않습니다. */
function hanjaCustom(){
  var g = (S && S.goal) || {};
  var c = (g.hanja && typeof g.hanja === "object") ? g.hanja : {};
  return {
    over: (c.over && typeof c.over === "object") ? c.over : {},
    del:  Array.isArray(c.del) ? c.del.map(String) : [],
    add:  Array.isArray(c.add) ? c.add : []
  };
}function hanjaPool(){
  var cu = hanjaCustom(), out = [], have = {};
  HANJA_DATA.forEach(function(h){
    if(cu.del.indexOf(h.c) >= 0) return;                 /* 엄마가 지운 한자 */
    var o = cu.over[h.c], r = h;
    if(o && typeof o === "object"){                      /* 엄마가 고친 훈음·급수 */
      r = {c:h.c, h:(o.h || h.h), u:(typeof o.u === "string" ? o.u : h.u), e:(o.e || h.e), g:(o.g || h.g)};
      if(h.alt) r.alt = h.alt;
    }
    have[r.c] = 1; out.push(r);
  });
  cu.add.forEach(function(a){                            /* 엄마가 추가한 한자 */
    if(!a || !a.c) return;
    var c = String(a.c);
    if(have[c]) return;
    have[c] = 1;
    out.push({c:c, h:a.h || "", u:a.u || "", e:a.e || "", g:a.g || "추가"});
  });
  return out;
}function hanjaStat(){
  const all = hanjaPool();
  const done = all.filter(h=>hanjaDone(h.c)).length;
  return {total:all.length, done, left:Math.max(0, all.length - done), round:hanjaRoundObj().round,
          all: all.length > 0 && done >= all.length};
}/* ✍️ 훈음 쓰기 바퀴는 🎯 고르기 바퀴와 따로 셉니다 — hanjaRound.write */
function hanjaWriteObj(){
  var r = hanjaRoundObj();
  if(!r.write || typeof r.write !== "object") r.write = {round:1, done:{}};
  if(typeof r.write.round !== "number" || r.write.round < 1) r.write.round = 1;
  if(!r.write.done || typeof r.write.done !== "object") r.write.done = {};
  return r.write;
}function hanjaWriteDone(c){ return !!hanjaWriteObj().done[c]; }function hanjaWStat(){
  const all = hanjaPool();
  const done = all.filter(h=>hanjaWriteDone(h.c)).length;
  return {total:all.length, done, left:Math.max(0, all.length - done), round:hanjaWriteObj().round,
          all: all.length > 0 && done >= all.length};
}const hq = {ids:[], key:"all"};function hanjaQueue(){
  const poolIds = hanjaPool().filter(h=>!hanjaDone(h.c)).map(h=>h.c);
  if(hq.key !== "all"){ hq.key = "all"; hq.ids = shuffle(poolIds); }
  else {
    hq.ids = hq.ids.filter(c=>poolIds.indexOf(c) >= 0);
    poolIds.forEach(c=>{ if(hq.ids.indexOf(c) < 0) hq.ids.push(c); });
    if(!hq.ids.length && poolIds.length) hq.ids = shuffle(poolIds);
  }
  if(!hq.ids.length && !poolIds.length && !hanjaDone.length) hq.ids = shuffle(hanjaPool().map(h=>h.c));
  return hq.ids;
}const hwq = {ids:[], key:"all"};function hanjaWriteQueue(){
  const poolIds = hanjaPool().filter(h=>!hanjaWriteDone(h.c)).map(h=>h.c);
  if(hwq.key !== "all"){ hwq.key = "all"; hwq.ids = shuffle(poolIds); }
  else {
    hwq.ids = hwq.ids.filter(c=>poolIds.indexOf(c) >= 0);
    poolIds.forEach(c=>{ if(hwq.ids.indexOf(c) < 0) hwq.ids.push(c); });
    if(!hwq.ids.length && poolIds.length) hwq.ids = shuffle(poolIds);
  }
  if(!hwq.ids.length && !poolIds.length && !hanjaWriteDone.length) hwq.ids = shuffle(hanjaPool().map(h=>h.c));
  return hwq.ids;
}const HJ = {mode:"gate", tab:"new", set:1, ci:0, peek:false, c:null, opts:[], picked:null, inp:""};
/* 띄어쓰기를 무시하고 비교 — 아이가 "목숨명"이라고 써도 "목숨 명"과 같이 봅니다 */
function hanjaNorm(s){ return String(s == null ? "" : s).replace(/\s+/g, "").replace(/[·.,]/g, ""); }/* v3.4.5 — 두음법칙: 같은 글자인데 첫소리가 달라지는 음(녀/여 · 륙/육 · 립/입 · 래/내 · 로/노 · 리/이 · 림/임)을
   둘 다 정답으로 봅니다. 女를 "여자 녀"·"여자 여"로 써도, 六을 "여섯 육", 立을 "설 입"으로 써도 맞아요. */
const DUEUM = {"녀":"여","뇨":"요","뉴":"유","니":"이","랴":"야","려":"여","례":"예","료":"요","류":"유","리":"이",
  "린":"인","림":"임","립":"입","릴":"일","릭":"익","릉":"능","름":"늠","륙":"육","률":"율","륜":"윤","륭":"융",
  "라":"나","래":"내","로":"노","뢰":"뇌","루":"누","랑":"낭","람":"남","란":"난","량":"냥","러":"너","록":"녹",
  "론":"논","롱":"농"};function dueumForms(s){
  const t = String(s == null ? "" : s);
  const out = [t];
  if(t && DUEUM[t.charAt(0)]) out.push(DUEUM[t.charAt(0)] + t.slice(1));
  return out;
}function hanjaWriteOK(entry, val){
  const t = hanjaNorm(val);
  if(!t) return false;
  const u = String(entry.u || ""), e = String(entry.e || "");
  const cands = [entry.h].concat(entry.alt || []).concat([u + e]);
  const es = dueumForms(e);
  if(es.length > 1){
    [entry.h].concat(entry.alt || []).forEach(function(h){
      const s = String(h || "");
      if(e && s.slice(-e.length) === e) es.forEach(function(ev){ if(ev !== e) cands.push(s.slice(0, s.length - e.length) + ev); });
    });
    es.forEach(function(ev){ if(ev !== e) cands.push(u + ev); });
  }
  return cands.some(function(x){ return hanjaNorm(x) === t; });
}function hanjaCurrent(){ return HJ.c ? (hanjaPool().find(function(h){ return h.c === HJ.c; }) || null) : null; }
/* ══════════ 🌱 새 한자 (준6급 75자) — v3.6 (2026-12-10) ══════════
   ① 🃏 카드: 쓰기 없이 🎤 훈음을 **3번 읽어야** 통과 (0/3 → 1/3 → 2/3 → 3/3) · 한 자당 +3P (최초 1회)
   ② 세트 5자를 다 읽으면 **+30P 완주 보너스 + 화려한 축하** (세트당 1회 · v3.6.14에서 10P→30P)
   ③ 🎯 20문제 퀴즈 (5자 × 4바퀴 · 첫 시도 정답 +3P · 오답은 카운트 0P 후 뒤쪽 랜덤 위치에 다시)
   ④ 세트마다 20문제 완주 5회까지 · 5회를 채우면 5일(120시간) 쿨링타임 → 지나면 자동 해제
      v3.6.24 — 쿨링타임이 끝나면 완주 횟수는 0으로 돌아가지만 다이아(dia)는 그대로 남습니다.
      dia 가 1 이상인 세트는 잠금이 풀린 뒤 **20문제를 1회 완주할 때마다 dia +1** (6차 무지개 💎💎 →
      7차 💎💎💎 → 8차 💎×4 …) 하고 곧바로 다시 5일 잠금에 들어갑니다.
   진도: S.newHanja = {seen·master·wrong·cardRewarded·read·paid·quiz·lock·dia}
        dia = 세트 번호 → 다이아 개수(정수). 5회 완주에서 1이 되고 그 뒤 1회 완주마다 +1.
        서버에는 hanjaRound.nh 로 그대로 실려 가고, 읽어 올 때 합집합(카운트는 큰 값)으로 합칩니다. */
var NH_READ_NEED = 3, NH_SET_MAX = 5, NH_COOLDOWN_MS = 5*24*60*60*1000, NH_COOLDOWN_DAYS = 5;function freshNewHanja(){
  return {seen:{}, master:{}, wrong:{}, cardRewarded:{}, read:{}, paid:{}, quiz:{}, lock:{}, appealed:{}, dia:{}};
}function newHanjaObj(){
  if(!S.newHanja || typeof S.newHanja !== "object") S.newHanja = freshNewHanja();
  var n = S.newHanja;
  ["seen","master","wrong","cardRewarded","read","paid","quiz","lock","appealed","dia"].forEach(function(k){
    if(!n[k] || typeof n[k] !== "object") n[k] = {};
  });
  return n;
}function nhIdx(ch){ for(var i=0;i<NEW_HANJA.length;i++){ if(NEW_HANJA[i].ch === ch) return i; } return -1; }function nhEntry(ch){ var i = nhIdx(ch); return i >= 0 ? NEW_HANJA[i] : null; }function nhHun(x){ return x ? (x.hun + " " + x.eum) : ""; }function nhMasterCount(){ var n = newHanjaObj(); return NEW_HANJA.filter(function(x){ return !!n.master[x.ch]; }).length; }function nhReadCount(ch){ return Math.max(0, Math.min(NH_READ_NEED, Number(newHanjaObj().read[ch] || 0) || 0)); }/* v3.6.4 — 3번 읽었거나(3/3) 이의제기를 보낸 카드는 통과로 보고 다음 카드·20문제로 넘어갈 수 있게 합니다
   (이의제기 카드는 읽기 +3P 를 주지 않고 진도만 통과) */
function nhCardAppealed(ch){ return !!newHanjaObj().appealed[ch]; }function nhCardDone(ch){ return nhReadCount(ch) >= NH_READ_NEED || nhCardAppealed(ch); }function nhSetCardDone(no){
  var s = NEW_HANJA_SETS[no-1];
  return s ? s.cards.filter(function(x){ return nhCardDone(x.ch); }).length : 0;
}/* 세트 퀴즈 완주 횟수 + 쿨링타임 — 저장값이 5회면 잠금, 5일이 지나면 그때부터 0/5 로 다시 셉니다(v3.6.24)
   dia = 다이아 개수. 5회 완주에서 1이 되고, 잠금이 풀린 뒤 1회 완주마다 +1 (6차부터 무지개) */
function nhDiaFix(n, no){
  var d = Number(n.dia[no] || 0) || 0;
  if(d < 1){
    var raw = Number(n.quiz[no] || 0) || 0;
    /* 기존 호환 — 이미 5회를 마쳤거나 잠금 중이던 세트는 dia 1(5차 다이아)로 보정 */
    if(raw >= NH_SET_MAX || Number(n.lock[no] || 0) > 0){ d = 1; n.dia[no] = 1; }
  }
  return Math.max(0, d);
}function nhSetQuizInfo(no){
  var n = newHanjaObj();
  var cnt = Number(n.quiz[no] || 0) || 0;
  var at = Number(n.lock[no] || 0) || 0;
  var dia = Number(n.dia[no] || 0) || 0;
  var locked = false, leftMs = 0;
  if(cnt >= NH_SET_MAX){
    if(!at){ cnt = 0; }
    else{
      leftMs = (at + NH_COOLDOWN_MS) - Date.now();
      if(leftMs > 0) locked = true;
      else { cnt = 0; leftMs = 0; }
    }
  }
  /* dia 가 없는 예전 기록도 5차 다이아로 보이게 (판정 단계에서 한 번 더 보정) */
  if(dia < 1 && (Number(n.quiz[no] || 0) >= NH_SET_MAX || at)) dia = 1;
  return {count:Math.max(0, Math.min(NH_SET_MAX, cnt)), locked:locked, leftMs:leftMs, dia:Math.max(0, dia)};
}/* 등급 — 1차 노랑 · 2차 은 · 3차 금 · 4차 진주 · 5차 다이아 · 6차~ 무지개(다이아 2개~) */
function nhTierOf(q){
  if(!q) return 0;
  var dia = Number(q.dia || 0) || 0;
  if(dia >= 2) return 6;
  if(dia >= 1) return 5;
  return Math.max(1, Math.min(4, Number(q.count || 0) || 0));
}/* 다이아 배지 글자 — 2·3개는 💎💎 · 💎💎💎, 4개부터는 공간 절약을 위해 💎×4 */
function nhDiaText(k){
  k = Math.max(1, Number(k) || 1);
  if(k >= 4) return "💎×" + k;
  return new Array(k + 1).join("💎");
}function nhTierColor(k){
  return ["", "노란", "은색", "금색", "진주"][Math.max(0, Math.min(4, Number(k) || 0))] || "노란";
}function nhLockText(q){ var d = Math.max(1, Math.ceil((q && q.leftMs || 0)/86400000)); return "🔒 " + d + "일 후"; }function nhCoolSweep(){
  var n = newHanjaObj(), changed = false;
  NEW_HANJA_SETS.forEach(function(s){
    var had = Number(n.dia[s.no] || 0) || 0;
    var d = nhDiaFix(n, s.no);
    if(d !== had) changed = true;      /* 예전 5차 세트 → dia 1 로 남겨 둡니다 */
    var q = nhSetQuizInfo(s.no);
    if(!q.locked && (Number(n.quiz[s.no] || 0) >= NH_SET_MAX || n.lock[s.no])){
      n.quiz[s.no] = 0;
      try{ delete n.lock[s.no]; }catch(e){ n.lock[s.no] = 0; }
      changed = true;
    }
  });
  if(changed) try{ localStorage.setItem(LS_KEY, JSON.stringify(S)); }catch(e){}
}function nhWrongList(){
  var n = newHanjaObj();
  return NEW_HANJA.filter(function(x){ return !!n.wrong[x.ch] && !n.master[x.ch]; });
}/* ══════════ 🌱 v3.6.86 — 새 한자 수정 보상 규칙 + 처음 안내 팝업 ══════════
   · 세트 20문제 완주 횟수(doneCnt)에 따라 수정 지급: 1회차 +5 · 2~4회차 +3 · 5회차 이상 +5
   · 한자 도전 화면에 처음 들어갈 때 안내 팝업(#nhCryPop)을 띄우고, '다시 보지 않기'를 누르면
     localStorage(tkey) + S.hanjaRound.nhCryPopOff = true 로 저장해 이후 절대 다시 뜨지 않습니다. */
function nhCryPopKey(){ return tkey("rq_nh_cry_pop_off"); }
function nhCryPopOff(){
  try{
    if(S && S.hanjaRound && S.hanjaRound.nhCryPopOff) return true;
    if(localStorage.getItem(nhCryPopKey()) === "1") return true;
  }catch(e){}
  return false;
}
function nhCryPopSetOff(){
  try{ localStorage.setItem(nhCryPopKey(), "1"); }catch(e){}
  try{
    if(!S.hanjaRound || typeof S.hanjaRound !== "object") S.hanjaRound = {round:1, done:{}};
    S.hanjaRound.nhCryPopOff = true;
    save();
    localStorage.setItem(LS_KEY, JSON.stringify(S));
  }catch(e){}
  return true;
}
function nhCryPopClose(){
  var p = $("#nhCryPop"); if(!p || p.hidden) return false;
  p.hidden = true; p.setAttribute("aria-hidden", "true");
  var open = false; try{ open = (typeof overlayOpen === "function") ? overlayOpen() : false; }catch(e){}
  document.body.style.overflow = open ? "hidden" : "";
  try{ modalConsume(); }catch(e){}
  return true;
}
function nhCryPopMaybe(){
  try{
    if(nhCryPopOff()) return false;
    if(!(S && ST && ST.book === "hanja")) return false;
    var stEl = $("#study"); if(!stEl || stEl.hidden) return false;
    var p = $("#nhCryPop"); if(!p || !p.hidden) return false;
    p.hidden = false; p.setAttribute("aria-hidden", "false");
    try{ pushModal(); }catch(e){}
    return true;
  }catch(e){ return false; }
}function nhSpeakText(x){
  if(!x) return "";
  var ws = (x.words || []).map(function(w){ return String(w).replace(/\(.*?\)/g, "").trim(); });
  return nhHun(x) + ", " + ws.join(", ");
}/* 서버가 보낸 newHanja / hanjaRound.nh 를 이 폰 기록과 합칩니다 (불리언은 합집합, 카운트는 큰 값) */
function nhMergeServer(remote){
  if(!remote || typeof remote !== "object") return;
  if(NH_RESET8) nhReset8Strip(remote);      /* v3.6.22 — 비운 8세트는 이번 부팅에서 되살리지 않음 */
  var n = newHanjaObj();
  ["seen","master","cardRewarded","wrong","appealed"].forEach(function(k){
    var r = (remote[k] && typeof remote[k] === "object") ? remote[k] : {};
    Object.keys(r).forEach(function(ch){ if(r[ch]) n[k][ch] = true; });
  });
  ["read","paid","quiz","lock","dia"].forEach(function(k){
    var r = (remote[k] && typeof remote[k] === "object") ? remote[k] : {};
    Object.keys(r).forEach(function(ch){
      if(k === "paid"){ if(r[ch]) n.paid[ch] = true; return; }
      var v = Number(r[ch]) || 0;
      var cur = Number(n[k][ch]) || 0;
      if(v > cur) n[k][ch] = v;
    });
  });
  Object.keys(n.master).forEach(function(ch){ delete n.wrong[ch]; });
  try{ localStorage.setItem(LS_KEY, JSON.stringify(S)); }catch(e){}
}/* ══════════ v3.6.22 (류류님 2026-12-12) — 🌱 새 한자 8세트 진도만 이 기기에서 딱 한 번 비우기
   "어제 테스트 페이지인 줄 알고 풀었던 새 한자 8세트(勇 用 運 音 飲) 진도만 초기화해 줘.
    포인트와 포인트 내역은 절대 건드리지 마." → 그 글자들의 진도(봄·외움·틀림·읽기·받은 포인트·이의제기)와
   8세트 완주 보상(cardRewarded·quiz)만 지웁니다. points·history 는 손대지 않습니다.
   nhMergeServer 가 옛 진도를 서버에서 되살리지 않도록 load() 직후·첫 서버 요청 전에 돌립니다. */
var NH_RESET8 = false;var NH_RESET8_CH = ["勇","用","運","音","飲","飮"];function nhReset8Strip(obj){
  if(!obj || typeof obj !== "object") return obj;
  ["seen","master","wrong","read","paid","appealed"].forEach(function(k){
    if(obj[k] && typeof obj[k] === "object"){
      NH_RESET8_CH.forEach(function(ch){ try{ delete obj[k][ch]; }catch(e){} });
    }
  });
  ["8", 8].forEach(function(k){
    if(obj.cardRewarded && typeof obj.cardRewarded === "object"){ try{ delete obj.cardRewarded[k]; }catch(e){} }
    if(obj.quiz && typeof obj.quiz === "object"){ try{ delete obj.quiz[k]; }catch(e){} }
  });
  return obj;
}function nhLocalResetSet8(){
  try{
    if(TEST_MODE || GUEST_MODE) return false;                                  /* 🧪 테스트·👀 구경 모드에서는 건드리지 않음 */
    if(localStorage.getItem(tkey("rq_nh_reset8_v1")) === "1") return false;
    nhReset8Strip(newHanjaObj());                                /* 이 기기 S.newHanja */
    if(S.hanjaRound && S.hanjaRound.nh && typeof S.hanjaRound.nh === "object") nhReset8Strip(S.hanjaRound.nh);
    try{ localStorage.setItem(LS_KEY, JSON.stringify(S)); }catch(e){}
    localStorage.setItem(tkey("rq_nh_reset8_v1"), "1");
    SYNC.dirty = true;                                           /* 서버에도 이 상태로 올라가게 */
    NH_RESET8 = true;
    return true;
  }catch(e){ return false; }
}/* v3.6.0 — 2026-12-09 테스트로 이 폰에 남은 1세트 잔재를 딱 한 번 비웁니다.
   (서버도 같은 시점에 비워 두었고, 초기화 뒤 nhBootPull 이 서버 사본을 다시 받아 옵니다.
    3.6.0 이후에 새로 쌓은 진도는 이 초기화가 건드리지 않아요 — 기기마다 한 번만) */
var NH_RESET360 = false;      /* 이번 부팅에서 1회 초기화가 돌았는지 — 그 부팅에서는 서버의 옛 nh 를 합치지 않습니다 */function nhLocalReset360(){
  try{
    if(TEST_MODE || GUEST_MODE) return false;      /* 🧪 테스트·👀 구경 모드 — 기기 1회 초기화 로직은 돌리지 않습니다 */
    if(localStorage.getItem(tkey("rq_nh_reset")) === "360") return false;
    S.newHanja = freshNewHanja();
    if(!S.hanjaRound || typeof S.hanjaRound !== "object") S.hanjaRound = {round:1, done:{}};
    S.hanjaRound.nh = freshNewHanja();
    /* 2026-12-09 23:57~23:58 테스트로 들어간 6건(+35P)은 서버에서 지웠습니다.
       이 폰 기록에 남아 있으면 다음 push 때 서버에 다시 더해지므로, 같은 1회 초기화에서 함께 뺍니다.
       (포인트는 서버 3,000P 로 내려오고, 새로 더할 내역이 없으므로 그대로 3,000P 가 됩니다) */
    var DEAD360 = ["hmxg95n7ltjep6","hmxg95rjza2ln4","hmxg95t739rq0n","hmxg95vh32cdrn","hmxg95xl3e28hi","hmxg95zmwcc7gm"];
    if(Array.isArray(S.history)){
      var _keep = [], _cut = 0, _cutPlus = 0;
      S.history.forEach(function(x){
        if(x && DEAD360.indexOf(String(x.id || "")) >= 0){
          var d = Math.round(Number(x.delta) || 0);
          _cut += d;
          if(d > 0) _cutPlus += d;
        }else{
          _keep.push(x);
        }
      });
      if(_keep.length !== S.history.length){
        S.history = _keep;
        S.points = Math.max(0, Math.round((Number(S.points) || 0) - _cut));
        if(typeof S.earned === "number") S.earned = Math.max(0, S.earned - _cutPlus);
      }
    }
    localStorage.setItem(tkey("rq_nh_reset"), "360");
    NH_RESET360 = true;
    try{ localStorage.setItem(LS_KEY, JSON.stringify(S)); }catch(e){}
    return true;
  }catch(e){ return false; }
}
/* ── 읽기(음성인식) 상태 ── */
/* v3.6.4 — parts: 확정(final)된 결과마다의 후보들(최대 maxAlternatives개), inter: 아직 확정 전인 말 */
var NHV = {on:false, heard:"", inter:"", parts:[], err:"", sent:false, startAt:0, sr:null, restarts:0, fatal:false,
           timer:null, android:null, pass:false, writeVal:"", wrOpen:false, aw:null, awT:null};   /* ✍️ v3.6.89 — wrOpen: 여의주 자리에 훈음 쓰기 입력칸 펼침 · 🐉 v3.6.94 — aw: 기운 각성 연출 {step, ch} */
/* 🐉 v3.6.94 — 기운 각성 연출(0→1 비취 · 1→2 청록+금빛 · 2→3 봉인 해제 대폭발) 표시 예약.
   renderNewCard 가 .dj.aw1~3 · .dj-fx · .dj-rise 를 그리고, 1.5초 뒤 조용히 정리합니다. */
function nhAwClear(){
  if(NHV.awT){ clearTimeout(NHV.awT); NHV.awT = null; }
  NHV.aw = null;
  try{
    var d = document.querySelector("#stBody .dj");
    if(d) d.classList.remove("aw", "aw1", "aw2", "aw3");
    var fx = document.querySelector("#stBody .dj-fx"); if(fx && fx.parentNode) fx.parentNode.removeChild(fx);
    var rs = document.querySelector("#stBody .dj-rise"); if(rs && rs.parentNode) rs.parentNode.removeChild(rs);
  }catch(e){}
}function nhAwFx(step, ch){
  var x = nhCardEntry();
  NHV.aw = {step: Math.max(1, Math.min(3, Number(step) || 1)), ch: ch || (x ? x.ch : "")};
  try{ bsSndAwaken(NHV.aw.step); }catch(e){}    /* ⚔️🔊 v3.6.95 — 기운 1→2→3 각성 상승 화음/종소리 (3단계 피날레 차임) */
  if(NHV.awT) clearTimeout(NHV.awT);
  NHV.awT = setTimeout(function(){ NHV.awT = null; if(NHV.aw) nhAwClear(); }, 1400);
}/* v3.6.4 — 안드로이드 STT가 "공 공"을 숫자 "00"으로 적어 보내기도 해서, 숫자를 한자음으로 바꿔 놓고 봅니다
   "00" → "공공"(공 공 한 번) · "000000" → "공공공공공공"(공 공 세 번) */
var NH_DIGIT = {"0":"공","1":"일","2":"이","3":"삼","4":"사","5":"오","6":"육","7":"칠","8":"팔","9":"구"};function nhSayNorm(s){
  return String(s == null ? "" : s).toLowerCase()
    .replace(/[0-9]/g, function(d){ return NH_DIGIT[d] || ""; })
    .replace(/[^가-힣a-z]/g, "");
}function nhLev(a, b){
  var m = a.length, n = b.length, prev = [], cur = [], i, j;
  for(j=0;j<=n;j++) prev[j] = j;
  for(i=1;i<=m;i++){
    cur = [i];
    for(j=1;j<=n;j++){
      cur[j] = Math.min(prev[j] + 1, cur[j-1] + 1, prev[j-1] + (a.charAt(i-1) === b.charAt(j-1) ? 0 : 1));
    }
    prev = cur;
  }
  return prev[n];
}/* ── v3.6.4 · 한국어 자모(초성·중성·종성) 유사 발음 ──
   STT는 "공평할 공"을 "공평할 꿈"·"궁평항 알콩"처럼 비슷한 소리로 적어 보냅니다.
   띄어쓰기를 지운 뒤 한글 음절을 자모로 나눠, 소리가 비슷한 덩어리도 그 횟수만큼 인정합니다. */
var NH_CHO_LIST  = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ";var NH_JUNG_LIST = "ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ";var NH_JONG_LIST = ["","ㄱ","ㄲ","ㄳ","ㄴ","ㄵ","ㄶ","ㄷ","ㄹ","ㄺ","ㄻ","ㄼ","ㄽ","ㄾ","ㄿ","ㅀ","ㅁ","ㅂ","ㅄ","ㅅ","ㅆ","ㅇ","ㅈ","ㅊ","ㅋ","ㅌ","ㅍ","ㅎ"];/* 소리가 비슷해 자주 바뀌어 들리는 자모 묶음 (ㅇ·ㅎ, ㄱ·ㄲ·ㅋ, ㅗ·ㅜ …)
   v3.6.9 — 종성(받침)은 한국어 끝소리 규칙(7종성)대로 대표음이 같은 받침끼리 묶습니다.
   "겉"과 "것"·"걷"은 발음이 똑같아 아이가 분명히 말해도 STT가 다른 글자로 적어 보냅니다. */
var NH_SIM = {
  cho:  [["ㄱ","ㄲ","ㅋ"],["ㄷ","ㄸ","ㅌ"],["ㅂ","ㅃ","ㅍ"],["ㅈ","ㅉ","ㅊ"],["ㅅ","ㅆ"],["ㅇ","ㅎ"]],
  /* ⚡ v3.6.109 — 흔한 모음 오인식(ㅏ/ㅓ · ㅐ/ㅔ · ㅛ/ㅠ · ㅡ/ㅓ · ㅘ/ㅝ …)도 비슷한 소리로 넉넉히 허용 */
  jung: [["ㅗ","ㅜ"],["ㅛ","ㅠ"],["ㅏ","ㅓ"],["ㅐ","ㅔ","ㅕ","ㅓ"],["ㅡ","ㅓ"],["ㅘ","ㅝ"],["ㅙ","ㅞ","ㅚ","ㅟ"]],
  jong: [
    ["ㅇ","ㅁ","ㄴ","ㄵ","ㄶ","ㄻ"],              /* ㄴ·ㅁ·ㅇ 대표음 (받↔반, 삶↔삼) */
    ["ㄹ","ㄴ","ㄽ","ㄾ","ㅀ","ㄼ"],              /* ㄹ 대표음 (핥↔할, 짧↔잘) */
    ["ㄷ","ㅌ","ㅅ","ㅆ","ㅈ","ㅊ","ㅎ"],          /* ㄷ 대표음 (겉↔것↔걷 · 꽃↔꼳 · 밭↔받) */
    ["ㄱ","ㄲ","ㅋ","ㄳ","ㄺ"],                    /* ㄱ 대표음 (밖↔박 · 부엌↔부억 · 닭↔닥) */
    ["ㅂ","ㅍ","ㅄ","ㄼ","ㄿ"]                     /* ㅂ 대표음 (앞↔압 · 잎↔입 · 값↔갑 · 읊↔읍) */
  ]
};function nhJamoe(ch){
  var c = String(ch || "").charCodeAt(0);
  if(!(c >= 0xAC00 && c <= 0xD7A3)) return null;         /* 한글 음절이 아니면 null */
  var i = c - 0xAC00;
  return [Math.floor(i / 588), Math.floor((i % 588) / 28), i % 28];
}function nhSim(a, b, groups){
  if(a === b) return 1;
  if(!a || !b) return 0;
  for(var i=0;i<groups.length;i++){ if(groups[i].indexOf(a) >= 0 && groups[i].indexOf(b) >= 0) return 0.85; }
  return 0;
}/* 음절 하나가 얼마나 비슷하게 들렸는지 — 초성 34% · 중성 36% · 종성 30% */
function nhSylScore(a, b){
  if(a === b) return 1;
  var x = nhJamoe(a), y = nhJamoe(b);
  if(!x || !y) return 0;                                  /* 한글이 아닌 글자는 똑같을 때만 */
  var cho  = nhSim(NH_CHO_LIST.charAt(x[0]),  NH_CHO_LIST.charAt(y[0]),  NH_SIM.cho);
  var jung = nhSim(NH_JUNG_LIST.charAt(x[1]), NH_JUNG_LIST.charAt(y[1]), NH_SIM.jung);
  var ja = NH_JONG_LIST[x[2]], jb = NH_JONG_LIST[y[2]];
  var jong = nhSim(ja, jb, NH_SIM.jong);
  /* v3.6.15 — 받침을 아예 안 적거나(각→가·카·까) 다른 받침으로 적은 경우
     (류류님 "받침 글자들 대부분 인식을 못 하는 것 같아. '각각각'도 '카카카'로 돼")
     초성·중성이 같거나 비슷할 때만(ㅅ·ㅆ·ㅈ·ㅉ·ㅊ …) 받침 하나가 빠지거나 붙은 것을 같은 소리로 봅니다.
     초성·중성이 다른 말까지 받쳐 주지 않아 엉뚱한 말은 그대로 불통과입니다. */
  if(!jong && (!ja || !jb) && cho >= 0.85 && jung >= 0.85) jong = 1;
  return cho * 0.34 + jung * 0.36 + jong * 0.30;
}/* 음(마지막 글자)은 초성·중성만 봅니다 — "공" vs "꿈"·"콩"·"궁" */
function nhEumOK(a, b){
  if(a === b) return true;
  var x = nhJamoe(a), y = nhJamoe(b);
  if(!x || !y) return false;
  return nhSim(NH_CHO_LIST.charAt(x[0]),  NH_CHO_LIST.charAt(y[0]),  NH_SIM.cho)  >= 0.85
      && nhSim(NH_JUNG_LIST.charAt(x[1]), NH_JUNG_LIST.charAt(y[1]), NH_SIM.jung) >= 0.85;
}/* 정답으로 인정하는 읽기 — 띄어쓰기 무시 · alt(다른 훈음) · 두음법칙을 [훈, 음] 쌍으로 나눠 둡니다 */
function nhSayPairs(x){
  if(!x) return [];
  var forms = [String(x.hun || "") + " " + String(x.eum || "")];
  (x.alt || []).forEach(function(f){ forms.push(String(f || "")); });
  var out = [], seen = {};
  function add(hun, eum){
    if(!eum) return;
    var key = hun + "|" + eum;
    if(seen[key]) return;
    seen[key] = 1;
    out.push({hun:hun, eum:eum});
  }
  forms.forEach(function(f){
    var raw = String(f || "").trim();
    if(!raw) return;
    var parts = raw.split(/\s+/);
    var eumRaw = parts[parts.length-1], hunRaw = parts.slice(0, -1).join("");
    /* 두음법칙 — "여자 녀" → "여자 여" · "계집 녀" → "계집 여" */
    dueumForms(eumRaw).forEach(function(e){ add(nhSayNorm(hunRaw), nhSayNorm(e)); });
  });
  return out;
}/* 들은 말(h, 정규화됨) 속에 그 훈음이 몇 번 나왔는지 — 겹치지 않게 가장 많이 세기
   한 번 = [훈(비슷해도 OK)] + [사이 0~3글자] + [음(초성·중성이 비슷하면 OK)]
   ⚡ v3.6.109 — "훈·음 중 핵심 글자 포함" 허용:
     ① 훈 전체(비슷한 정도 70%→62% · 한 글자 85%→75%) + 사이 0~3글자 + 음
     ② 훈이 두 글자 이상이면 **첫 핵심 글자**가 또렷하게(≥0.8) 들리고 바로 뒤(0~3글자)에 음이 들려도 OK */
function nhSayHit(h, pair){
  var hun = pair.hun || "", eum = pair.eum || "";
  var n = h.length, hl = hun.length;
  if(!n || !eum || n < 2) return 0;
  function matchEnd(i){                      /* i에서 시작해 가장 빨리 끝나는 한 번의 끝 위치 */
    for(var g=0; g<=3; g++){
      var e = i + hl + g;                    /* 음 글자 위치 */
      if(e >= n) break;
      var ok = true;
      if(hl){
        var sc = 0;
        for(var k=0;k<hl;k++){
          var one = nhSylScore(h.charAt(i + k), hun.charAt(k));
          sc += one;
          if(!one){ ok = false; break; }
        }
        if(ok){
          sc = sc / hl;
          /* 훈 전체가 62% 이상 비슷해야 · 훈이 한 글자면 조금 더 또렷해야 (75%) */
          ok = sc >= (hl === 1 ? 0.75 : 0.62);
        }
      }
      if(ok && nhEumOK(h.charAt(e), eum)) return e + 1;
    }
    /* ② ⚡ v3.6.109 — 훈의 첫 핵심 글자만 또렷하게 들려도 OK + 바로 뒤 0~3글자 안에 음이 들리면 통과 */
    if(hl >= 2){
      var head = nhSylScore(h.charAt(i), hun.charAt(0));
      if(head >= 0.8){
        for(var g2=0; g2<=3; g2++){
          var e2 = i + 1 + g2;
          if(e2 >= n) break;
          if(nhEumOK(h.charAt(e2), eum)) return e2 + 1;
        }
      }
      /* ③ ⚡ v3.6.109 — 두 글자 이상 훈 전체를 또렷하게(≥75%) 말했으면 음을 빠뜨려도 OK (예: "하늘 공" → "하늘") */
      if(i + hl <= n){
        var sc3 = 0, ok3 = true;
        for(var k3=0;k3<hl;k3++){
          var one3 = nhSylScore(h.charAt(i + k3), hun.charAt(k3));
          sc3 += one3;
          if(!one3){ ok3 = false; break; }
        }
        if(ok3 && (sc3 / hl) >= 0.75) return i + hl;
      }
    }
    return 0;
  }
  var memo = {};
  function best(i){
    if(i >= n) return 0;
    if(memo[i] != null) return memo[i];
    var end = matchEnd(i);
    var take = end ? 1 + best(end) : 0;
    var skip = best(i + 1);
    memo[i] = take > skip ? take : skip;
    return memo[i];
  }
  return best(0);
}/* 한 번에 말한 말 속에 훈음이 몇 번 나왔는지 (0이면 통과 아님) */
function nhSayTimes(x, heard){
  var h = nhSayNorm(heard);
  if(!h) return 0;
  var best = 0, pairs = nhSayPairs(x);
  for(var i=0;i<pairs.length;i++){
    var n = nhSayHit(h, pairs[i]);
    if(n > best) best = n;
  }
  return best;
}function nhSayOK(x, heard){ return nhSayTimes(x, heard) > 0; }/* 마지막 결과들의 1·2·3순위 후보를 각각 이어 붙인 '문장 후보들' */
function nhHeardHyps(){
  var parts = NHV.parts || [], out = [], max = 1;
  parts.forEach(function(a){ if(a.length > max) max = a.length; });
  for(var k=0;k<max;k++){
    var s = parts.map(function(a){ return a[k] != null ? a[k] : a[0]; }).join(" ").replace(/\s+/g, " ").trim();
    if(s && out.indexOf(s) < 0) out.push(s);
  }
  if(NHV.inter){
    var s2 = ((out[0] || "") + " " + NHV.inter).replace(/\s+/g, " ").trim();
    if(s2 && out.indexOf(s2) < 0) out.push(s2);
  }
  return out;
}function nhHeardPrimary(){
  return (NHV.parts || []).map(function(a){ return a[0] || ""; }).join(" ").replace(/\s+/g, " ").trim();
}/* 후보 중 그 훈음이 가장 많이 들린 것 — 화면 표시와 채점에 함께 씁니다 */
function nhHeardBest(x){
  var hyps = nhHeardHyps();
  var best = {text:(hyps[0] || NHV.heard || ""), n:0};
  for(var i=0;i<hyps.length;i++){
    var n = nhSayTimes(x, hyps[i]);
    if(n > best.n) best = {text:hyps[i], n:n};
  }
  return best;
}function nhCardEntry(){
  var s = NEW_HANJA_SETS[HJ.set-1];
  return s ? s.cards[Math.max(0, Math.min(4, HJ.ci || 0))] : null;
}function nhListenStop(){
  if(!NHV.on) return;
  NHV.on = false;
  clearTimeout(NHV.timer);
  try{ if(NHV.sr) NHV.sr.stop(); }catch(e){}
  try{ if(NHV.sr) NHV.sr.abort(); }catch(e){}
  NHV.sr = null;
  var x = nhCardEntry();
  if(!x) return;
  /* v3.6.4 — 1·2·3순위 후보 중 그 훈음이 가장 잘 맞는 후보로 채점하고, 화면에도 그 후보를 보여 줍니다 */
  var pick = nhHeardBest(x);
  if(pick.text) NHV.heard = pick.text;
  if(!NHV.heard){ NHV.err = NHV.err || "none"; renderStudy(); return; }
  if(pick.n > 0){ NHV.pass = true; nhReadPass(x.ch, pick.n); return; }
  hanjaSndBad();
  renderStudy();
  /* v3.6.5 — 들은 말은 화면에 보이니 토스트는 띄지 않음 */
}function nhListenStart(){
  var x = nhCardEntry();
  if(!x || HJ.peek || NHV.wrOpen) return;      /* 🐉 v3.6.89 — 쓰기 입력칸이 열려 있으면 여의주는 숨김 */
  nhAwClear();                                 /* 🐉 v3.6.94 — 다시 여의주를 누르면 지난 각성 연출은 정리 */
  var wIn = $("#nhwIn"); if(wIn) NHV.writeVal = wIn.value;   /* v3.6.15 — 다시 그려도 쓰던 글자는 남김 */
  var SR = srCtor();
  NHV.heard = ""; NHV.inter = ""; NHV.parts = []; NHV.err = ""; NHV.pass = false; NHV.restarts = 0; NHV.fatal = false;
  if(!SR){
    NHV.err = "unsupported";
    renderStudy();
    toast("이 브라우저엔 음성인식이 없어. 한자를 눌러 소리를 듣고 ✍️ 쓰기나 🙋 이의제기로 알려 줘!");
    return;
  }
  try{ if(NHV.sr){ NHV.sr.abort(); } }catch(e){}
  var sr;
  try{ sr = new SR(); }catch(e){ NHV.err = "start-failed"; renderStudy(); toast("마이크를 켤 수 없어 😢"); return; }
  var android = (NHV.android == null) ? isAndroidUA() : NHV.android;
  NHV.android = android;
  sr.lang = "ko-KR";
  sr.interimResults = true;
  sr.continuous = !android;           /* 안드로이드 크롬은 false 가 안정적 */
  sr.maxAlternatives = 3;             /* v3.6.4 — 안드로이드는 2·3순위 후보에 정확한 훈음이 들어오기도 합니다 */
  sr.onstart = function(){ NHV.on = true; };
  sr.onresult = function(ev){
    var gotFinal = false, inter = "";
    for(var i=ev.resultIndex; i<ev.results.length; i++){
      var r = ev.results[i];
      if(r.isFinal){
        var alts = [];
        for(var k=0;k<r.length;k++){
          var t = (r[k] && r[k].transcript != null) ? String(r[k].transcript).trim() : "";
          if(t) alts.push(t);
        }
        if(!alts.length) alts.push("");
        NHV.parts.push(alts);
        gotFinal = true;
      }else{
        inter += " " + ((r[0] && r[0].transcript) || "");
      }
    }
    if(gotFinal) NHV.heard = nhHeardPrimary();
    NHV.inter = inter.replace(/\s+/g, " ").trim();
    /* 1·2·3순위 중 그 훈음이 가장 잘 맞는 후보를 화면에 보여 줍니다 */
    var pick = nhHeardBest(x);
    var show = (pick.n > 0 ? pick.text : (NHV.heard + " " + NHV.inter)).replace(/\s+/g, " ").trim();
    var hl = $("#nhHeard");
    if(hl) hl.textContent = show || "듣고 있어…";
    clearTimeout(NHV.timer); NHV.timer = setTimeout(nhListenStop, 6000);
    if(android && gotFinal){ clearTimeout(NHV.timer); NHV.timer = setTimeout(nhListenStop, 750); }
  };
  sr.onerror = function(ev){
    var code = (ev && ev.error) || "error";
    NHV.err = code;
    if(srFatalErr(code)){ NHV.fatal = true; NHV.on = false; clearTimeout(NHV.timer); try{ sr.abort(); }catch(e){} renderStudy(); }
  };
  sr.onend = function(){
    if(!NHV.on) return;
    var have = (NHV.heard || "").trim();
    if(have){ nhListenStop(); return; }
    if(!NHV.fatal && (Date.now() - NHV.startAt) < 12000 && (NHV.restarts || 0) < 2){
      NHV.restarts = (NHV.restarts || 0) + 1;
      try{ sr.start(); return; }catch(e){}
    }
    nhListenStop();
  };
  NHV.startAt = Date.now();
  NHV.on = true;
  try{ sr.start(); NHV.sr = sr; }catch(e){ NHV.on = false; NHV.err = "start-failed"; renderStudy(); toast("마이크를 켤 수 없어 😢"); return; }
  clearTimeout(NHV.timer);
  NHV.timer = setTimeout(nhListenStop, 12000);
  renderStudy();
}
/* ── 도감 & 세트 선택 (🌱 탭 첫 화면) ── */
function renderNewHanjaHome(){
  battleStagePaint($("#battleStage"), null);          /* ⚔️ v3.6.82 — 도감 홈엔 무대 없음 */
  const body = $("#stBody"), tools = $("#stTools");
  const study = $("#study"); if(study){ study.classList.remove("gate"); study.classList.add("nh"); }
  nhCoolSweep();
  const n = newHanjaObj();
  const got = nhMasterCount(), seen = NEW_HANJA.filter(function(x){ return !!n.seen[x.ch] || nhReadCount(x.ch) > 0; }).length;
  stHead(pct(got, NEW_HANJA.length), got + " / " + NEW_HANJA.length);
  stPills(hjTabsHTML(), "");
  if(body) body.classList.add("scroll");
  /* v3.6.23 (류류님·래현이) — 세트 20문제 완주 횟수(1차·2차…)로 도감 카드 색 등급
     v3.6.24 — 5회 완주 = 다이아(💎) · 5일 잠금이 풀린 뒤 1회 완주마다 다이아 +1 → 6차부터 무지개(💎💎·💎💎💎·💎×N)
     master 를 못한 글자는 그대로 파랑(봄)/회색. 잠금 중에도 지금 등급 색(5차 다이아·6차 무지개) 유지. */
  const qinfo = {};
  NEW_HANJA_SETS.forEach(function(s){ qinfo[s.no] = nhSetQuizInfo(s.no); });
  const dok = NEW_HANJA.map(function(x, idx){
    const no = Math.floor(idx / 5) + 1;
    const q = qinfo[no];
    const tier = n.master[x.ch] ? nhTierOf(q) : 0;
    const dia = q.dia;
    const cls = tier ? (" got" + (tier >= 2 ? " tier" + tier : ""))
      : ((n.seen[x.ch] || nhReadCount(x.ch) > 0) ? " seen" : "");
    const lbl = nhHun(x) + (dia >= 1 ? " · 다이아 " + dia + "개" : "");
    return '<button class="ncard' + cls + '" data-act="nhPeek" data-ch="' + esc(x.ch) + '"'
      + ' data-tier="' + tier + '" data-dia="' + dia + '" aria-label="' + esc(lbl) + '">'
      + '<span class="nch">' + esc(x.ch) + '</span>'
      + (dia >= 2 ? '<i class="nbadge">' + nhDiaText(dia) + '</i>' : '')
      + '</button>';
  }).join("");
  const sets = NEW_HANJA_SETS.map(function(s){
    const d = nhSetCardDone(s.no);
    const q = qinfo[s.no];
    const dia = q.dia;
    const cls = "nset" + (d >= 5 ? " done" : "")
      + (d >= 5 && dia >= 2 ? " t6" : (d >= 5 && dia >= 1 ? " t5" : (d >= 5 && q.count >= 2 ? " t" + Math.min(4, q.count) : "")))
      + (q.locked ? " lock" : "");
    const right = dia >= 2
      ? '<em class="dia' + (q.locked ? ' lk' : '') + '">' + nhDiaText(dia) + (q.locked ? ' 🔒' + Math.ceil(q.leftMs/86400000) + '일' : '') + '</em>'
      : (q.locked ? '<em class="lk">' + nhLockText(q) + '</em>' : '<em class="qz">🎯 ' + q.count + ' / 5</em>');
    return '<button class="' + cls + '" data-act="nhSet" data-set="' + s.no + '" data-dia="' + dia + '">'
      + '<b>' + s.no + '세트</b>'
      + '<i class="rd">🎤 ' + d + ' / 5</i>'
      + right
      + '</button>';
  }).join("");
  const wrong = nhWrongList();
  body.innerHTML = '<div class="nhhome">'
    + (wrong.length ? '<button class="nhwrong" data-act="nhWrongQuiz">🔁 다시 볼 한자 ' + wrong.length + '자 — 지금 풀기</button>' : '')
    + '<div class="nhbook"><div class="nhbook-top"><b>🃏 5자씩 배우기</b><span>카드 5자를 3번씩 읽거나 글로 써서 → 20문제</span></div>'
    +   '<div class="nhsets">' + sets + '</div></div>'
    + '<div class="nhbook"><div class="nhbook-top"><b>🌱 내 한자 도감</b><span>봄 ' + seen + '자 · 2차부터 색이 바뀌어요 ✨</span></div>'
    +   '<div class="nhlegend">'
    +     '<span><i class="lg seen"></i>봄</span>'
    +     '<span><i class="lg t1"></i>1차</span>'
    +     '<span><i class="lg t2"></i>2차 은</span>'
    +     '<span><i class="lg t3"></i>3차 금</span>'
    +     '<span><i class="lg t4"></i>4차 진주</span>'
    +     '<span><i class="lg t5"></i>5차 다이아</span>'
    +     '<span><i class="lg t6"></i>6차+ 무지개</span>'
    +   '</div>'
    +   '<div class="nhdok">' + dok + '</div></div>'
    + '</div>';
  tools.innerHTML = "";
}
/* ── 세트 누르기: 5자를 다 읽었으면 곧바로 20문제, 아니면 카드부터 ── */
function nhEnterSet(no){
  no = Math.max(1, Math.min(NEW_HANJA_SETS.length, parseInt(no, 10) || 1));
  var q = nhSetQuizInfo(no);
  if(q.locked){ renderStudy(); return; }
  var s = NEW_HANJA_SETS[no-1];
  if(!s) return;
  if(nhSetCardDone(no) >= 5){ nhStartQuiz("set", no); return; }
  var ci = 0;
  for(var i=0;i<5;i++){ if(!nhCardDone(s.cards[i].ch)){ ci = i; break; } }
  nhShowCard(no, ci, false);
}
/* ── 1단계 · 🃏 카드 (🎤 3번 읽기) ── */
function nhShowCard(setNo, ci, peek){
  const s = NEW_HANJA_SETS[setNo-1];
  if(!s) return;
  ST.q++;
  try{ if(NHV.on) nhListenStop(); }catch(e){}
  NHV.on = false; NHV.heard = ""; NHV.inter = ""; NHV.parts = []; NHV.err = ""; NHV.pass = false; NHV.sent = false;
  NHV.writeVal = ""; NHV.wrOpen = false;
  if(NHV.awT){ clearTimeout(NHV.awT); NHV.awT = null; } NHV.aw = null;   /* 🐉 v3.6.94 — 새 카드에서는 각성 연출 지움 */
  ci = Math.max(0, Math.min(4, ci));
  HJ.mode = "newcard"; HJ.set = setNo; HJ.ci = ci; HJ.peek = !!peek;
  HJ.c = null; HJ.picked = null; HJ.inp = "";
  const n = newHanjaObj();
  const card = s.cards[ci];
  if(!peek && !n.seen[card.ch]){ n.seen[card.ch] = true; save(); }
  renderStudy();
}/* 🐉 v3.6.89 — 한자 봉인 해제 수련장 (새 한자 카드 1~5/5)
   달빛 동양 신전(bg_dojo.webp) 위에 비취 마법진 원판(한자·훈음·각성 상태 + 봉인 구슬 1·2·3)
   + 아래 큼직한 3D 여의주(누르면 훈음 3번 읽기 · 마이크 아이콘 없음) + 얇은 1줄 텍스트 메뉴
   `✍️ 쓰기 +10 | 🙋 이의제기 | ⏭️ 패스` (◀ 새 한자·🔊 듣기 버튼 없음 · 한자 원판/훈음을 누르면 발음 재생)
   · ✍️ 쓰기 → 여의주 자리에 슬림 입력칸(#nhwIn) + 확인 + 여의주로 돌아가기 (키보드 kb-open 대응)
   · 읽기 3/3 → 봉인 해제 반짝임(.seal-open) 뒤 기존 nhAfterCard 로 다음 한자 */
function nhRewardNext(no){                  /* 이 세트의 다음 20문제 완주 회차에 받을 💎 수 — 1회차 +5 · 2~4회차 +3 · 5회차+ +5 */
  var q = nhSetQuizInfo(no || HJ.set);
  var r = (q.dia >= 1) ? (5 + q.dia) : (q.count + 1);
  return (r === 1 || r >= 5) ? 5 : 3;
}function nhwOpen(){                         /* ✍️ 쓰기 +10 → 여의주 자리에 입력칸 */
  if(HJ.mode !== "newcard" || HJ.peek) return;
  var x = nhCardEntry();
  if(!x || nhCardDone(x.ch)) return;
  try{ if(NHV.on) nhListenStop(); }catch(e){}
  NHV.on = false; NHV.err = ""; NHV.wrOpen = true;
  if(NHV.awT){ clearTimeout(NHV.awT); NHV.awT = null; } NHV.aw = null;
  renderStudy();
  kbFocus($("#nhwIn"));                      /* ⌨️ v3.6.94 — 60ms 지연 대신 같은 탭 제스처 안에서 동기 포커스 → 키보드 바로 올라옴 */
}function nhwClose(){                        /* 여의주로 돌아가기 */
  if(HJ.mode !== "newcard") return;
  NHV.wrOpen = false; NHV.writeVal = ""; NHV.err = "";
  renderStudy();
}function renderNewCard(){
  const body = $("#stBody"), tools = $("#stTools");
  const study = $("#study"); if(study){ study.classList.remove("gate"); study.classList.remove("nh"); study.classList.add("dojo"); }
  const s = NEW_HANJA_SETS[HJ.set-1] || NEW_HANJA_SETS[0];
  const ci = Math.max(0, Math.min(4, HJ.ci || 0));
  const card = s.cards[ci];
  const got = nhReadCount(card.ch);
  const done = got >= NH_READ_NEED;
  const appealed = nhCardAppealed(card.ch);
  const setDone = nhSetCardDone(s.no) >= 5;
  const peel = !!HJ.peek;
  const aplSent = NHV.sent || appealed;
  const wrOpen = !peel && !done && !aplSent && !!NHV.wrOpen;      /* ✍️ 훈음 쓰기 입력칸 (여의주 자리) */
  const sealOn = done && !appealed && !peel;                        /* 3/3 — 봉인 해제 반짝임 */
  const ver = window.__questVersion || "3.6.115";
  /* 🐉 v3.6.94 — 기운 각성 연출: 새로 읽은 단계(0→1 · 1→2 · 2→3)가 이 카드에 걸려 있으면 화려한 빛·링·파티클 */
  const aw = (NHV.aw && NHV.aw.ch === card.ch) ? Math.max(0, Math.min(3, Number(NHV.aw.step) || 0)) : 0;
  /* 상단 바 아래 서브 바: N세트 · K번째 수련 | 💎 봉인 풀면 +5/+3 (현재 세트 회차 보상 동적 표시) */
  stPills('<div class="dj-subbar"><span class="dj-sub-l">' + (peel ? "도감에서 본 카드" : s.no + "세트 · " + (ci + 1) + "번째 수련") + '</span>'
    + '<span class="dj-sub-r">💎 봉인 풀면 +' + nhRewardNext(s.no) + '</span></div>', "");
  stHead(pct(ci + 1, 5), (ci + 1) + " / 5");     /* [ ✕ ] [ 진행바 ] [ N / 5 ] [ ⚡ 총 EXP ] */
  battleStagePaint($("#battleStage"), null);     /* 아레나·몬스터 없음 — 동양 봉인 해제 수련장 */
  if(study){ study.classList.toggle("wr-open", wrOpen); study.classList.toggle("seal-open", sealOn); }
  /* 봉인 구슬 1(12시) · 2(4시) · 3(8시) — 읽은 횟수만큼 (.on) 황금빛 점등 */
  let orbs = "";
  for(let i=0;i<NH_READ_NEED;i++) orbs += '<span class="dj-orb o' + (i+1) + (i < got ? " on" : "") + '" aria-hidden="true">' + (i+1) + '</span>';
  /* 🐉 v3.6.94 — 원 테두리 1/3 아크 3조각(12시 → 4시 → 8시 → 12시) · 읽은 단계만큼 켜짐 */
  const arcs = '<svg class="dj-arcs" viewBox="0 0 100 100" aria-hidden="true">'
    + '<circle class="dj-arc a1' + (got > 0 ? " on" : "") + '" cx="50" cy="50" r="49" pathLength="100" stroke-dasharray="30 70" stroke-dashoffset="0"/>'
    + '<circle class="dj-arc a2' + (got > 1 ? " on" : "") + '" cx="50" cy="50" r="49" pathLength="100" stroke-dasharray="30 70" stroke-dashoffset="66.67"/>'
    + '<circle class="dj-arc a3' + (got > 2 ? " on" : "") + '" cx="50" cy="50" r="49" pathLength="100" stroke-dasharray="30 70" stroke-dashoffset="33.33"/>'
    + '</svg>';
  /* 🐉 v3.6.94 — 각성 단계별 폭발 레이어: 충격파 링 · 플래시 · 회전 오라 · 금빛/비취빛 스파크 */
  let fxHtml = "";
  if(aw){
    const awCols = aw >= 3 ? ["#FFE066","#5CE2B8","#FFF3B0","#78F2CB","#FFD24A"]
                 : (aw === 2 ? ["#5CE2B8","#FFD24A","#A8FFEE"] : ["#5CE2B8","#A8FFEE","#78F2CB"]);
    const nSp = aw >= 3 ? 18 : (aw === 2 ? 11 : 6);
    let sp = "";
    for(let i=0;i<nSp;i++){
      const ang = Math.round((360 / nSp) * i + (i % 2 ? 9 : -4));
      const dist = 122 + ((i * 37) % 64) + aw * 14;
      sp += '<i class="dj-spark" style="--a:' + ang + 'deg;--d:' + dist + 'px;--c:' + awCols[i % awCols.length] + ';--dl:' + ((i % 5) * 0.04).toFixed(2) + 's"></i>';
    }
    fxHtml = '<div class="dj-fx f' + aw + '" aria-hidden="true">'
      + '<i class="dj-ripple r1"></i>'
      + (aw >= 2 ? '<i class="dj-ripple r2"></i>' : '')
      + (aw >= 3 ? '<i class="dj-ripple r3"></i><i class="dj-ripple r4"></i>' : '')
      + (aw >= 2 ? '<i class="dj-aura"></i>' : '')
      + (aw >= 3 ? '<i class="dj-rays"></i>' : '')
      + '<i class="dj-flash"></i>'
      + sp
      + '</div>';
  }
  const tip = '💡 ' + esc(card.tip || "");
  const words = (card.words || []).map(function(w){ return '<span>' + esc(w) + '</span>'; }).join('<i aria-hidden="true">·</i>');
  const heardLine = (NHV.on || NHV.heard)
    ? '<div class="dj-heard" id="nhHeard">' + esc(NHV.heard || "듣고 있어…") + '</div>' : "";
  const errLine = (!NHV.on && NHV.err) ? '<div class="dj-heard err">' + esc(nhErrText(NHV.err, NHV.heard)) + '</div>' : "";
  /* 맨 아래 얇은 1줄 텍스트 메뉴 (박스·알약 없음) */
  const menu = '<div class="dj-menu">'
    + '<button type="button" class="dj-m wr' + (done || appealed ? " off" : "") + '" data-act="nhwOpen"' + (done || appealed ? " disabled" : "") + '>✍️ 쓰기 +' + NH_WRITE_PTS + '</button>'
    + '<i class="dj-sep" aria-hidden="true">|</i>'
    + '<button type="button" class="dj-m ap' + (aplSent ? " done" : "") + '" data-act="nhAppeal"' + (aplSent ? " disabled" : "") + '>' + (aplSent ? "✓ 보냈어" : "🙋 이의제기") + '</button>'
    + '<i class="dj-sep" aria-hidden="true">|</i>'
    + '<button type="button" class="dj-m pass" data-act="nhPass">⏭️ 패스</button>'
    + '</div>';
  let ctrl = "";
  if(peel){
    ctrl = '<div class="dj-menu"><button type="button" class="dj-m" data-act="nhHome">◀ 도감으로</button></div>';
  }else if(wrOpen){
    ctrl = '<div class="dj-write" id="djWrite">'
      + '<div class="dj-wline nhw-row" id="nhwRow">'
      +   '<input id="nhwIn" class="dj-win nhw-in" type="text" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"'
      +     ' placeholder="훈음 직접 쓰기 (예: 나라 국)" value="' + esc(NHV.writeVal || "") + '">'
      +   '<button type="button" class="dj-wgo" data-act="nhwCheck">확인</button>'
      + '</div>'
      + '<div class="dj-wmsg nhw-msg" id="nhwMsg"></div>'
      + '<button type="button" class="dj-back" data-act="nhwClose">여의주로 돌아가기</button>'
      + '</div>' + menu;
  }else{
    const cap = NHV.on ? "✨ 주문 외우는 중… (다 읽으면 끝나요)"
      : (done ? (setDone ? "✨ 봉인 해제! 5자 모두 외웠어" : "✨ 봉인 해제!") : "여의주를 눌러 주문 외우기");
    ctrl = '<div class="dj-pearlwrap">'
      + '<button type="button" class="dj-pearl' + (NHV.on ? " rec" : "") + (done ? " done" : "") + '" data-act="nhListen"'
      +   ' aria-label="여의주를 눌러 주문 외우기 (' + got + ' / ' + NH_READ_NEED + ')">'
      +   '<span class="dj-halo" aria-hidden="true"></span>'
      +   '<img class="dj-pearl-img" src="assets/hanja/pearl.webp?v=' + esc(ver) + '" alt="" draggable="false">'
      +   '<span class="dj-pcnt">' + got + ' / ' + NH_READ_NEED + '</span>'
      + '</button>'
      + '<div class="dj-cap">' + cap + '</div>'
      + heardLine + errLine
      + (setDone ? '<button type="button" class="dj-quiz" data-act="nhQuizStart">🎯 20문제 퀴즈 풀기</button>'
          : ((done || appealed) && ci < 4 ? '<button type="button" class="dj-next" data-act="nhNext">다음 카드 ➡️</button>' : ''))   /* 마지막 카드(5/5)엔 다음 카드 없음 */
      + (appealed && !done ? '<div class="dj-note">🙋 이의제기 보냄 · 이 카드는 넘어갈 수 있어 (0 EXP)</div>' : '')
      + '</div>' + menu;
  }
  body.innerHTML = '<div class="dj' + (sealOn ? " seal" : "") + (aw ? " aw aw" + aw : "") + '">'
    + '<div class="dj-stage">'
    +   '<div class="dj-circle">'
    +     '<div class="dj-ring" aria-hidden="true"></div>'
    +     arcs
    +     orbs
    +     '<button type="button" class="dj-disc" data-act="nhSay" data-ch="' + esc(card.ch) + '" aria-label="' + esc(card.ch + " " + nhHun(card) + " 듣기") + '">'
    +       '<span class="dj-hanja">' + esc(card.ch) + '</span>'
    +       '<span class="dj-hun">' + esc(nhHun(card)) + '</span>'
    +       '<span class="dj-seal">✨ 기운 ' + got + ' / ' + NH_READ_NEED + ' 각성 중</span>'
    +     '</button>'
    +     fxHtml
    +   '</div>'
    +   '<div class="dj-lore">'
    +     '<div class="dj-tip">' + tip + '</div>'
    +     '<div class="dj-words">' + words + '</div>'
    +   '</div>'
    + '</div>'
    + '<div class="dj-ctrl' + (wrOpen ? " wr" : "") + '">' + ctrl + '</div>'
    + (aw ? '<div class="dj-rise f' + aw + '" aria-hidden="true"></div>' : '')
    + '</div>';
  tools.innerHTML = "";
  body.classList.remove("scroll");
  /* ✍️ 쓰기 입력칸 — 쓰던 글자는 그대로 두고, 다시 치기 시작하면 빨간 표시·안내를 지웁니다 */
  const wIn = $("#nhwIn");
  if(wIn){
    wIn.addEventListener("input", function(){
      NHV.writeVal = wIn.value;
      const r = $("#nhwRow"); if(r) r.classList.remove("bad", "shake", "ok");
      const m = $("#nhwMsg"); if(m){ m.className = "dj-wmsg nhw-msg"; m.textContent = ""; }
    });
    kbFocus(wIn);                         /* ⌨️ v3.6.94 — 쓰기 모드로 그려지면 입력칸으로 동기 포커스 */
  }
}function nhErrText(code, heard){
  if(code === "unsupported") return "이 브라우저엔 음성인식이 없어요 · 한자를 눌러 소리를 들어 보세요!";
  if(code === "not-allowed" || code === "service-not-allowed") return "마이크를 허락해 주세요 (브라우저 주소창 옆 🔒 → 마이크)";
  if(code === "no-speech") return "아무 소리도 못 들었어 · 다시 눌러 볼까?";
  if(code === "network") return "인터넷이 잠깐 끊겼어 · 다시 해 보자";
  if(code === "none") return "못 들었어 · 조금 크게 다시!";
  if(code === "start-failed") return "마이크를 켤 수 없어요";
  return "다시 한 번 읽어 볼까?";
}/* ══════════ ✍️ 훈음 직접 쓰기 (v3.6.15 · 류류님)
   "한자 음성 인식이 진짜 안 될 때가 많거든? 그거 글자로 써도 되게 바꿔줘" · "글자쓴건 포인트5 p로 해줭"
   v3.6.16 (류류님) — "한자 글로 직접 쓰기도 10포인트로 바꿔 줘" → 5P → **+10P**
   · 정답: 그 글자의 훈음("나라 국") 과 alt 훈음 모두 · 띄어쓰기는 무시("나라국" = "나라 국")
   · 맞히면 카드를 바로 통과(3/3) + **+10P** — 그 글자에 읽기 3P·쓰기 10P 중 **먼저 받은 하나만**(n.paid)
   · 틀리면 빨간 칸·흔들림에 가벼운 안내만, 카드는 그대로 */
var NH_WRITE_PTS = 10;function nhwNorm(s){
  return String(s == null ? "" : s)
    .replace(/[\s\u00a0]+/g, "")
    .replace(/[.,!?·、。~'"”“‘’()\[\]{}<>:;\/\\-]/g, "");
}function nhwForms(x){
  if(!x) return [];
  var out = [];
  function add(k){ if(k && out.indexOf(k) < 0) out.push(k); }
  add(nhwNorm(nhHun(x)));
  (x.alt || []).forEach(function(f){ add(nhwNorm(f)); });
  /* 두음법칙까지 — 女 "계집 녀" 를 "계집 여" 로 써도 정답(음성인식과 같은 기준) */
  nhSayPairs(x).forEach(function(p){ add(nhwNorm(p.hun + p.eum)); });
  return out;
}function nhwOK(x, val){
  var k = nhwNorm(val);
  if(!k || !x) return false;
  return nhwForms(x).indexOf(k) >= 0;
}function nhwMsg(text, ok){
  var m = $("#nhwMsg");
  if(!m) return;
  m.className = "dj-wmsg nhw-msg" + (ok ? " ok" : "");
  m.textContent = text || "";
}function nhwBad(){
  var row = $("#nhwRow");
  if(row){
    row.classList.remove("shake", "ok");
    row.classList.add("bad");
    void row.offsetWidth;               /* 같은 흔들림이 다시 돌게 */
    row.classList.add("shake");
  }
  var inp = $("#nhwIn");
  kbFocus(inp);
}/* 확인 / 엔터 */
function nhwCheck(){
  if(HJ.mode !== "newcard" || HJ.peek) return;
  var x = nhCardEntry();
  if(!x) return;
  var inp = $("#nhwIn");
  NHV.writeVal = inp ? inp.value : (NHV.writeVal || "");
  if(!nhwNorm(NHV.writeVal)){ nhwMsg("✍️ 훈음을 써 봐!"); nhwBad(); return; }
  if(nhwOK(x, NHV.writeVal)){
    if(nhReadCount(x.ch) >= NH_READ_NEED){      /* 이미 통과한 카드 — 포인트·진도 그대로, 칭찬만 */
      var row0 = $("#nhwRow"); if(row0){ row0.classList.remove("bad", "shake"); row0.classList.add("ok"); }
      nhwMsg("정답! 이 카드는 이미 통과했어 😊", true);
      return;
    }
    nhWritePass(x.ch); return;
  }
  hanjaSndBad();
  battleLiveHurt();                                  /* ⚔️ v3.6.82 — 글자 쓰기 오답 → 몬스터 반격 (카드·입력칸은 그대로) */
  nhwMsg("다시 써 볼까? 훈과 음을 함께 써 봐 · 예) " + nhHun(x));
  nhwBad();
}/* 글자로 맞히면 바로 3/3 통과 + 10P (그 글자에 포인트를 아직 안 받았을 때만) */
function nhWritePass(ch){
  var x = nhEntry(ch), n = newHanjaObj();
  if(!x) return;
  var wasDone = nhCardDone(ch);
  var curWr = nhReadCount(ch);
  var first = !n.paid[ch];
  n.seen[ch] = true;
  n.read[ch] = NH_READ_NEED;
  n.paid[ch] = true;
  NHV.writeVal = ""; NHV.wrOpen = false;
  if(curWr < NH_READ_NEED) nhAwFx(NH_READ_NEED, ch);      /* 🐉 v3.6.94 — 글로 통과 = 기운 3/3 봉인 해제 연출 */
  save();
  if(first) addPoints(NH_WRITE_PTS, "🌱 새 한자 쓰기 · " + x.ch + " (" + nhHun(x) + ") 통과");
  hanjaSndGood(); burst(first ? 14 : 8, ["🌱","✍️","⭐","✨"]);
  battleHit(NH_WRITE_PTS);                           /* ⚔️ v3.6.82 — 새 한자 카드 쓰기 통과 타격! */
  renderStudy(); renderHome(); updatePtsBadge();
  if(!wasDone) nhAfterCard(ch);
}/* 한 번에 1·2·3번 말한만큼 올린다 (남은 횟수 한도). 3/3 이 되면 +3P (그 글자 최초 1회만) */
function nhReadPass(ch, times){
  const n = newHanjaObj(), x = nhEntry(ch);
  if(!x) return;
  const cur = nhReadCount(ch);
  let add = Math.max(1, Math.round(Number(times) || 1));
  add = Math.min(add, Math.max(0, NH_READ_NEED - cur));     /* 남은 횟수(3 - cur) 한도 */
  if(add > 0) n.read[ch] = Math.min(NH_READ_NEED, cur + add);
  const got = nhReadCount(ch);
  n.seen[ch] = true;
  if(got > cur) nhAwFx(got, ch);                     /* 🐉 v3.6.94 — 기운이 오른 단계만큼 화려한 각성 연출 (0→1 비취 · 1→2 청록+금빛 · 2→3 봉인 해제) */
  if(got >= NH_READ_NEED){ NHV.wrOpen = false; NHV.on = false; }     /* 🐉 v3.6.89 — 봉인 해제 → 여의주로 (쓰기 칸 닫기) */
  if(got >= NH_READ_NEED && !n.paid[ch]){
    n.paid[ch] = true;
    save();
    addPoints(3, "🌱 새 한자 읽기 · " + x.ch + " (" + nhHun(x) + ") 3번 통과");
    hanjaSndGood(); burst(12, ["🌱","⭐","✨"]);
    battleHit(3);                                    /* ⚔️ v3.6.82 — 3번 읽기 통과 타격! */
    maybeCheer(0.5);
  }else{
    save();
    hanjaSndGood(); burst(6, ["🌱","✨"]);
  }
  renderStudy(); renderHome(); updatePtsBadge();
  if(got >= NH_READ_NEED) nhAfterCard(ch);
}/* 세트 5자를 다 읽었으면 +30P 완주 보너스(1회) + 화려한 축하, 아니면 다음 카드로
   v3.6.4 — 이의제기로 넘긴 카드는 '읽기'가 아니므로 세트 보너스(+10P)는 5자를 모두 실제로 읽었을 때만 */
function nhAfterCard(ch){
  const s = NEW_HANJA_SETS[HJ.set-1];
  if(!s || HJ.peek) return;
  const n = newHanjaObj();
  const allDone = s.cards.every(function(x){ return nhCardDone(x.ch); });
  const allRead = s.cards.every(function(x){ return nhReadCount(x.ch) >= NH_READ_NEED; });
  if(allDone && allRead && !n.cardRewarded[s.no]){
    n.cardRewarded[s.no] = true;
    save();
    addPoints(SET_BONUS_PTS, "🎉 한자 " + s.no + "세트 완료 보너스 +" + SET_BONUS_PTS + " EXP");
    bigCelebrate("🎉 한자 " + s.no + "세트 완료!", "5자를 다 읽었어 · +" + SET_BONUS_PTS + " EXP 보너스! 이제 20문제 퀴즈", null, false, "hanja");
    praisePop(praiseNext("big"), "한자 " + s.no + "세트 완주!");   /* 🌟 v3.6.17 */
    renderStudy(); renderHome(); updatePtsBadge();
    return;
  }
  if((HJ.ci || 0) < 4){
    const tok = ++ST.q;
    setTimeout(function(){
      if(ST.q !== tok || HJ.mode !== "newcard") return;
      nhShowCard(HJ.set, Math.min(4, (HJ.ci || 0) + 1), false);
    }, 850);
  }
}/* v3.6.4 — 🙋 이의제기를 보내면 이 카드는 통과로 쳐 주고(읽기 +3P 는 주지 않음) 0.8초 뒤 다음으로 */
function nhAppealDone(){
  const s = NEW_HANJA_SETS[HJ.set-1], x = nhCardEntry();
  if(!s || !x || HJ.peek) return;
  const n = newHanjaObj();
  n.appealed[x.ch] = true;
  n.seen[x.ch] = true;
  NHV.wrOpen = false;
  save();
  NHV.sent = true;
  renderStudy(); renderHome(); updatePtsBadge();
  nhNextSoon(800);
}/* ⏭️ 패스(0P) — 읽기를 못 채웠어도 다음 카드로. 마지막 카드면 세트가 다 찼을 때 20문제, 아니면 새 한자 홈 */
function nhPassCard(){
  if(HJ.mode !== "newcard" || HJ.peek) return;
  try{ if(NHV.on) nhListenStop(); }catch(e){}
  NHV.on = false; NHV.heard = ""; NHV.err = ""; NHV.pass = false; NHV.writeVal = ""; NHV.wrOpen = false;
  nhAwClear();
  nhNextSoon(160);
}function nhPassOrHome(){
  const s = NEW_HANJA_SETS[HJ.set-1];
  if(s && nhSetCardDone(s.no) >= 5){ nhStartQuiz("set", HJ.set); return; }
  HJ.mode = "gate"; HJ.tab = "new"; HJ.peek = false;
  HJ.c = null; HJ.picked = null; HJ.inp = "";
  ST.q++;
  renderStudy();
}/* ms 뒤에 다음 카드로 (마지막 카드면 nhPassOrHome) */
function nhNextSoon(ms){
  const tok = ++ST.q;
  setTimeout(function(){
    if(ST.q !== tok || HJ.mode !== "newcard" || HJ.peek) return;
    if((HJ.ci || 0) < 4){ nhShowCard(HJ.set, Math.min(4, (HJ.ci || 0) + 1), false); return; }
    nhPassOrHome();
  }, Math.max(0, Number(ms) || 0));
}/* 화려한 축하 — 반짝 배너 + 폭죽(컨페티) + 종소리
   v3.6.27 — emoji·dia 인자를 받아 다이아를 얻었을 때(5차 💎 · 6차+ 💎💎💎)는 💎 를 크게 보여 줍니다.
   v3.6.39 — sndKind("hanja" | "en") 로 모드별 완주 효과음을 고릅니다(한자 풍경종 · 영어 팝 징글). */
function bigCelebrate(title, sub, emoji, dia, sndKind){
  try{
    const old = document.getElementById("nhCele");
    if(old && old.parentNode) old.parentNode.removeChild(old);
  }catch(e){}
  const el = document.createElement("div");
  el.id = "nhCele";
  el.className = "nhcele";
  const icon = String(emoji || "🎊");
  el.innerHTML = '<div class="nhcele-box"><div class="em' + (dia ? " dia" : "") + '">' + esc(icon) + '</div><b>' + esc(title) + '</b><span>' + esc(sub) + '</span></div>';
  document.body.appendChild(el);
  if(sndKind === "hanja") hanjaSndWin();
  else if(sndKind === "en") enSndWin();
  else chime(true);
  burst(26, ["🎉","🎊","✨","⭐","🌱"]);
  setTimeout(function(){ if(!sndKind) chime(true); burst(26, ["🎉","🎊","✨","⭐","🍬"]); }, 280);
  setTimeout(function(){ burst(22, ["🎉","🎊","✨","🌟"]); }, 560);
  try{ if(navigator.vibrate) navigator.vibrate([40,70,40,70,140]); }catch(e){}
  setTimeout(function(){ if(el && el.parentNode) el.parentNode.removeChild(el); }, dia ? 3000 : 2500);
}
/* ── 2단계 · 🎯 20문제 퀴즈 (5자 × 4바퀴 · 세트 / 다시 볼 한자) ── */
var NHQ = {items:[], i:0, prog:0, goal:0, opts:[], picked:null, kind:"set", set:0, saved:false};function nhBuildItems(cards){
  /* 5자 × 4번 = 20문제, 같은 글자가 연달아 나오지 않게 섞습니다.
     v3.6.14 — 마지막에 같은 글자만 남아 연달아 붙는 경우가 있어(20문제 중 1/3 확률 정도),
     한 번 더 섞어 보고, 그래도 안 되면 뒤쪽 자리를 바꿔 붙입니다. */
  function build(){
    var pool = [];
    cards.forEach(function(c){ for(var k=0;k<4;k++) pool.push(c.ch); });
    var out = [];
    var last = null;
    while(pool.length){
      var idxs = [];
      for(var i=0;i<pool.length;i++){ if(pool[i] !== last) idxs.push(i); }
      if(!idxs.length) return null;                 /* 이번 섞기는 막힘 → 다시 */
      var pickAt = idxs[Math.floor(Math.random() * idxs.length)];
      var ch = pool.splice(pickAt, 1)[0];
      out.push({ch:ch, first:true});
      last = ch;
    }
    return out;
  }
  var out = null;
  for(var t=0; t<40 && !out; t++) out = build();
  if(!out){
    out = [];
    var p2 = [];
    cards.forEach(function(c){ for(var k=0;k<4;k++) p2.push(c.ch); });
    p2.forEach(function(ch){
      if(out.length && out[out.length-1].ch === ch){
        var at = -1;
        for(var j=out.length-2; j>=0; j--){ if(out[j].ch !== ch && (j===0 || out[j-1].ch !== ch)){ at = j; break; } }
        if(at >= 0){ var sw = out[at]; out[at] = {ch:ch, first:true}; ch = sw.ch; }
      }
      out.push({ch:ch, first:true});
    });
  }
  return out;
}function nhStartQuiz(kind, setNo){
  if(kind === "wrong"){
    const list = nhWrongList();
    if(!list.length){ toast("다시 볼 한자가 없어!"); return; }
    NHQ.items = list.map(function(x){ return {ch:x.ch, first:true}; });
    NHQ.kind = "wrong"; NHQ.set = 0;
    NHQ.goal = NHQ.items.length;
  }else{
    const no = Math.max(1, Math.min(NEW_HANJA_SETS.length, parseInt(setNo, 10) || HJ.set || 1));
    const q = nhSetQuizInfo(no);
    if(q.locked){ return; }
    const s = NEW_HANJA_SETS[no-1] || NEW_HANJA_SETS[0];
    NHQ.items = nhBuildItems(s.cards);
    NHQ.kind = "set"; NHQ.set = s.no;
    NHQ.goal = 20;
  }
  NHQ.i = 0; NHQ.prog = 0; NHQ.picked = null; NHQ.opts = []; NHQ.saved = false; NHQ.cry = 0; NHQ.doneCnt = 0;
  try{ if(NHV.on) nhListenStop(); }catch(e){}
  NHV.on = false;
  HJ.mode = "newquiz"; HJ.c = null; HJ.picked = null; HJ.inp = ""; HJ.peek = false;
  renderStudy();
}function nhCur(){ const it = NHQ.items[NHQ.i]; return it ? nhEntry(it.ch) : null; }function nhOptions(entry){
  const right = nhHun(entry);
  const opts = [right];
  const pool = shuffle(NEW_HANJA.filter(function(x){ return x.ch !== entry.ch && nhHun(x) !== right; }));
  pool.filter(function(x){ return x.eum === entry.eum; }).forEach(function(x){
    if(opts.length < 4 && opts.indexOf(nhHun(x)) < 0) opts.push(nhHun(x));
  });
  pool.forEach(function(x){
    if(opts.length < 4 && opts.indexOf(nhHun(x)) < 0) opts.push(nhHun(x));
  });
  return shuffle(opts.slice(0, 4));
}function renderNewQuiz(){
  const body = $("#stBody"), tools = $("#stTools");
  const study = $("#study"); if(study){ study.classList.remove("gate"); study.classList.remove("nh"); }
  stPills("", "");
  battleStagePaint($("#battleStage"), null);          /* ⚔️ v3.6.82 — 완주 화면이면 무대 없음 */
  const cur = nhCur();
  if(!cur){
    if(!NHQ.saved){ NHQ.saved = true; nhQuizDone(); }
    const nextSet = (NHQ.kind === "set" && NHQ.set < NEW_HANJA_SETS.length) ? NHQ.set + 1 : 0;
    const q = (NHQ.kind === "set") ? nhSetQuizInfo(NHQ.set) : null;
    const dia = q ? q.dia : 0;
    stHead(100, NHQ.goal + " / " + NHQ.goal);
    /* v3.6.27 — 다이아를 얻은 완주면 🎉 대신 💎 를 큼직하게 */
    body.innerHTML = '<div class="stcard"><div class="stdone"><div class="em' + ((NHQ.kind === "set" && dia >= 1) ? ' dia' : '') + '">'
      + ((NHQ.kind === "set" && dia >= 1) ? nhDiaText(dia) : '🎉')
      + '</div>'
      + '<h3>' + (NHQ.kind === "wrong" ? "다시 볼 한자 끝!"
          : (dia >= 2 ? "🌈 " + NHQ.set + "세트 다이아 " + dia + "개!"
            : (q && q.locked ? "💎 " + NHQ.set + "세트 5회 완주!" : NHQ.set + "세트 완주!"))) + '</h3>'
      + '<p>' + (NHQ.kind === "wrong" ? "틀렸던 한자를 다 풀었어! 도감이 더 환해졌어 🌱"
        : (dia >= 2 ? "20문제 한 번 더 통과! " + nhDiaText(dia) + " · 🔒 " + Math.ceil(q.leftMs/86400000) + "일 뒤에 다시 열려요"
          : (q && q.locked ? "20문제를 5번이나! 💎 다이아몬드 · 🔒 " + Math.ceil(q.leftMs/86400000) + "일 뒤에 다시 열려요"
            : "20문제 통과! 이번 회 " + q.count + " / " + NH_SET_MAX + "회 · 도감에 " + nhTierColor(q.count) + " ★"))) + '</p>'
      + (NHQ.kind === "set" && NHQ.cry ? '<div class="nhcrydone">💎 수정 +' + NHQ.cry + '개 받았어! 내역에 남았어</div>' : '')
      + (nextSet ? '<button class="btn primary wide" data-act="nhSet" data-set="' + nextSet + '">➡️ ' + nextSet + '세트 시작</button>' : '')
      + '<button class="btn ghost wide" data-act="nhHome"' + (nextSet ? ' style="margin-top:8px"' : '') + '>◀ 새 한자</button>'
      + '</div></div>';
    tools.innerHTML = "";
    return;
  }
  if(!NHQ.opts.length) NHQ.opts = nhOptions(cur);
  stHead(pct(NHQ.prog, NHQ.goal), NHQ.prog + " / " + NHQ.goal);
  battleStagePaint($("#battleStage"), {scene:"newhanja", total:NHQ.goal, done:NHQ.prog, idx:NHQ.i, boss:(NHQ.goal - NHQ.prog) === 1});   /* ⚔️ v3.6.82 */
  const item = NHQ.items[NHQ.i];
  const right = nhHun(cur);
  const opts = NHQ.opts.map(function(o){
    let cls = "";
    if(NHQ.picked) cls = (o === right) ? " correct" : (o === NHQ.picked.opt ? " wrong" : "");
    return '<button class="qopt2' + cls + '" data-act="nhAnswer" data-o="' + esc(o) + '"' + (NHQ.picked ? " disabled" : "") + '>' + esc(o) + '</button>';
  }).join("");
  body.innerHTML = '<div class="stcard hjc nhq">'
    + '<div class="sthint">🌱 새 한자 · ' + (NHQ.kind === "wrong" ? "다시 보기" : NHQ.set + "세트") + (item && !item.first ? " · 다시 도전" : '') + '</div>'
    + '<div class="hjchar2">' + esc(cur.ch) + '</div>'
    + '<div class="hjask2">이 한자의 훈음은?</div>'
    + '<div class="hjopt2">' + opts + '</div>'
    + (NHQ.picked && !NHQ.picked.ok
        ? '<div class="stfb no">아쉽다! 정답은 <b>' + esc(right) + '</b></div>'
          + '<div class="nhtip q">💡 ' + esc(cur.tip) + '</div>'
          + aplBtn("nh", !!(NHQ.picked && NHQ.picked.sent))
          + '<button class="btn primary wide aplnext" data-act="nhNextWrong">➡️ 다음 문제</button>'
        : '')
    + '</div>';
  tools.innerHTML = '<button class="sttool" data-act="nhHome">◀ 새 한자</button>';
}function nhAnswer(opt){
  const item = NHQ.items[NHQ.i];
  const cur = item ? nhEntry(item.ch) : null;
  if(!cur || NHQ.picked) return;
  const n = newHanjaObj();
  const right = nhHun(cur);
  const ok = (String(opt) === right);
  NHQ.picked = {opt:String(opt), ok:ok};
  if(ok){
    const firstTry = !!item.first;
    n.master[cur.ch] = true;
    delete n.wrong[cur.ch];
    S.dayOk = (S.dayOk || 0) + 1;
    NHQ.prog = Math.min(NHQ.goal, NHQ.prog + 1);
    save();
    /* v3.6.22 (류류님 2026-12-12) — 한 번 틀렸다 다시 나와 맞힌 문제도 첫 정답과 똑같이 +3P */
    addPoints(3, "🎯 새 한자 퀴즈 · " + cur.ch + " (" + right + ")" + (firstTry ? "" : " (재도전)"));
    if(firstTry){ hanjaSndGood(); burst(10, ["🎯","⭐","✨"]); }
    else { hanjaSndGood(); burst(7, ["🎯","✨"]); }
    battleHit(3);                                      /* ⚔️ v3.6.82 — 새 한자 20문제 정답 타격! */
    renderStudy(); renderHome(); updatePtsBadge();
    const tok = ++ST.q;
    setTimeout(function(){
      if(ST.q !== tok || HJ.mode !== "newquiz") return;
      NHQ.i++; NHQ.picked = null; NHQ.opts = [];
      renderStudy();
    }, 900);
  }else{
    n.wrong[cur.ch] = true;
    S.dayNo = (S.dayNo || 0) + 1;
    save();
    hanjaSndBad();
    battleHurt();                                      /* ⚔️ v3.6.82 — 새 한자 오답 → 몬스터 반격 + 콤보 리셋 */
    renderStudy(); renderHome();
  }
}/* 오답 문제는 맨 마지막도, 바로 다음도 아닌 뒤쪽 랜덤 위치에 다시 넣습니다 */
function nhReinsertPos(i){
  const rest = NHQ.items.length - 1;          /* 지금 문제를 뺀 뒤 남는 문제 수 */
  let from = i + 2;
  let last = rest - 1;                        /* 맨 마지막 자리는 피함 */
  if(last < from) return Math.min(rest, Math.max(i + 1, rest));
  return from + Math.floor(Math.random() * (last - from + 1));
}function nhNextWrong(){
  const item = NHQ.items[NHQ.i];
  if(!item) return;
  const pos = nhReinsertPos(NHQ.i);
  NHQ.items.splice(NHQ.i, 1);
  NHQ.items.splice(Math.max(0, Math.min(NHQ.items.length, pos)), 0, {ch:item.ch, first:false});
  NHQ.picked = null; NHQ.opts = [];
  ST.q++;
  renderStudy();
}/* 세트 완주 횟수 +1 · 5회를 채우면 그 시점부터 5일 잠금 (v3.6.24)
   dia 가 1 이상(5차 다이아)인 세트는 잠금이 풀린 뒤 1회 완주할 때마다 다이아 +1 → 6차부터 무지개, 그리고 다시 5일 잠금 */
function nhQuizDone(){
  const n = newHanjaObj();
  let doneCnt = 0;
  NHQ.cry = 0; NHQ.doneCnt = 0;
  if(NHQ.kind === "set"){
    const no = NHQ.set;
    const dia = nhDiaFix(n, no);
    let head = "", sub = "", done = false;   /* done = 이미 다이아 축하를 띄웠다 */
    if(dia >= 1){
      n.dia[no] = dia + 1;
      n.quiz[no] = NH_SET_MAX;          /* 잠금 판정(5회)을 그대로 쓰기 위해 5로 채움 */
      n.lock[no] = Date.now();
      doneCnt = 5 + dia;                  /* 5회에서 dia 1 → 6회에서 dia 2 → 완료 횟수 6 */
      save();
      const q = nhSetQuizInfo(no);
      head = "🌈 " + no + "세트 다이아 " + q.dia + "개!";
      sub = "잠금 폴린 뒤 20문제 한 번 더 → " + nhDiaText(q.dia) + " · " + NH_COOLDOWN_DAYS + "일 뒤에 다시 열려요";
      const cryGot = crystalGiftAward("nh:" + no + ":r" + doneCnt, "🌱 새 한자 " + no + "세트 " + doneCnt + "회차 완주");
      const cryN = crystalAwardN(cryGot);
      NHQ.cry = cryN; NHQ.doneCnt = doneCnt;
      if(cryN) sub += " · 💎 수정 +" + cryN + "개!";
      bigCelebrate(head, sub, nhDiaText(q.dia), true, "hanja");   /* v3.6.27 — 💎 를 크게 */
      done = true;
    }else{
      const cur = Math.max(0, Math.min(NH_SET_MAX, Number(n.quiz[no] || 0) || 0));
      const next = Math.min(NH_SET_MAX, cur + 1);
      n.quiz[no] = next;
      doneCnt = next;                     /* 이번 완주 포함 누적 완료 횟수 (1~5) */
      if(next >= NH_SET_MAX){ n.dia[no] = 1; n.lock[no] = Date.now(); }
      save();
      const q = nhSetQuizInfo(no);
      const cryGot = crystalGiftAward("nh:" + no + ":r" + doneCnt, "🌱 새 한자 " + no + "세트 " + doneCnt + "회차 완주");
      const cryN = crystalAwardN(cryGot);
      NHQ.cry = cryN; NHQ.doneCnt = doneCnt;
      const cryTxt = cryN ? " · 💎 수정 +" + cryN + "개!" : "";
      if(q.locked){
        head = "💎 " + no + "세트 5회 완주!";
        sub = "다이아몬드 획득! " + nhDiaText(1) + " · " + NH_COOLDOWN_DAYS + "일 뒤에 다시 열려요" + cryTxt;
        bigCelebrate(head, sub, nhDiaText(1), true, "hanja");   /* v3.6.27 — 첫 다이아도 크게 💎 */
        done = true;
      }else{
        head = "🎉 " + no + "세트 완주!";
        sub = "🎯 20문제 통과 · " + q.count + " / " + NH_SET_MAX + "회 · 도감에 " + nhTierColor(q.count) + " ★" + cryTxt;
      }
    }
    if(!done) bigCelebrate(head, sub, null, false, "hanja");
  }else{
    bigCelebrate("🎉 다시 볼 한자 끝!", "틀렸던 한자를 다 풀었어 🌱", null, false, "hanja");
  }
  renderHome();
  updatePtsBadge();
}
/* ══════════ 🙋 이의제기 (v3.4.5) — 오답 화면에서 엄마 💌 편지함으로 바로 보냅니다 ══════════
   · 문제 하나(한 번의 도전)당 한 번만: 누르면 버튼이 "✓ 엄마에게 보냈어!" 로 바뀌고 다시 못 눌러요.
   · S.pointRequests 에 status:"pending" 으로 들어가 save() → syncPush() 로 바로 올라가고,
     엄마 다이어리 💌 편지함에서 확인·승인(+NP)하면 아이 편지함에 답장으로 떠요.
   · memo 예: [이의제기·한자] 女 · 내 답: "여자 녀" (기준: 계집 녀) */
function aplCut(s, len){
  var t = String(s == null ? "" : s).replace(/\s+/g, " ").trim();
  return t.length > len ? t.slice(0, len) + "…" : t;
}function aplBtn(kind, sent){
  if(sent) return '<button class="aplbtn done" disabled>✓ 엄마에게 보냈어!</button>';
  return '<button class="aplbtn" data-act="appeal" data-kind="' + esc(kind) + '">🙋 이의제기</button>';
}/* v3.6.14 — Reading Planet 들은 말 칸 안에 들어가는 작은 [항의] 버튼 */
function aplMini(kind, sent){
  if(sent) return '<span class="aplmini done">✓ 항의함</span>';
  return '<button class="aplmini" data-act="appeal" data-kind="' + esc(kind) + '">항의</button>';
}function aplAlready(kind){
  if(kind === "nhcard"){ const e = nhCardEntry(); return !!NHV.sent || !!(e && nhCardAppealed(e.ch)); }
  if(kind === "hj-pick" || kind === "hj-write") return !!(HJ.picked && HJ.picked.sent);
  if(kind === "nh") return !!(NHQ.picked && NHQ.picked.sent);
  if(kind === "spk") return !!SPK.aplSent;
  if(kind === "rp-pin") return !!(ST.pin && ST.pin.aplSent);
  if(kind === "rp-voice") return !!RPV.aplSent;
  return false;
}function aplMarkSent(kind){
  if(kind === "nhcard"){ NHV.sent = true; }
  else if(kind === "hj-pick" || kind === "hj-write"){ if(HJ.picked) HJ.picked.sent = true; }
  else if(kind === "nh"){ if(NHQ.picked) NHQ.picked.sent = true; }
  else if(kind === "spk"){ SPK.aplSent = true; }
  else if(kind === "rp-pin"){ if(ST.pin) ST.pin.aplSent = true; }
  else if(kind === "rp-voice"){ RPV.aplSent = true; }
}function aplSend(kind){
  if(aplAlready(kind)){ return; }
  var memo = "", want = 0, ok = false;
  if(kind === "hj-pick" || kind === "hj-write"){
    var cur = hanjaCurrent();
    if(cur && HJ.picked && !HJ.picked.ok){
      var mine = (kind === "hj-write") ? (HJ.inp || "") : (HJ.picked.opt || "");
      memo = "[이의제기·한자] " + cur.c + " · 내 답: \"" + aplCut(mine, 14) + "\" (기준: " + cur.h + ")";
      want = (kind === "hj-write") ? 10 : 3;   /* v3.6.22 — 복습도 3P 라 이의제기도 3P */
      ok = true;
    }
  }else if(kind === "nhcard"){
    var nv = nhCardEntry();
    if(nv && HJ.mode === "newcard" && !HJ.peek){
      memo = "[이의제기·새한자읽기] " + nv.ch + " · 들린 말: \"" + aplCut(NHV.heard || "…", 16) + "\" (기준: " + nhHun(nv) + ")";
      want = 3;
      ok = true;
    }
  }else if(kind === "nh"){
    var nc = nhCur();
    if(nc && NHQ.picked && !NHQ.picked.ok){
      memo = "[이의제기·새한자] " + nc.ch + " · 내 답: \"" + aplCut(NHQ.picked.opt || "", 14) + "\" (기준: " + nhHun(nc) + ")";
      want = 3;
      ok = true;
    }
  }else if(kind === "spk"){
    var w = SPK.word;
    if(w && (SPK.phase === "fail" || SPK.phase === "out" || SPK.phase === "seen")){
      var base = spkMode().pts;
      memo = "[이의제기·Pathways] " + w.w + " · 내 답: \"" + aplCut(SPK.heard || "…", 22) + "\" (기준 뜻: " + aplCut(w.d, 18) + ")";
      want = SPK.shown ? spkRevealPts() : (SPK.hinted ? Math.max(1, Math.round(base / 2)) : base);
      ok = true;
    }
  }else if(kind === "rp-pin" || kind === "rp-voice"){
    var ww = null;
    if(kind === "rp-pin" && ST.pin && ST.pin.id) ww = S.words.find(function(x){ return x.id === ST.pin.id; });
    if(kind === "rp-voice" && RPV.id) ww = S.words.find(function(x){ return x.id === RPV.id; });
    if(ww){
      var said = (kind === "rp-voice") ? (RPV.heard || "") : ((ST.pin && ST.pin.wrote) || "");
      memo = "[이의제기·Reading] " + ww.w + " · 내 답: \"" + aplCut(said, 20) + "\" (기준: " + ww.w + ")";
      want = (kind === "rp-voice") ? rpSayPts(ww.id) : rpPts();   /* v3.6.14 — 힌트 감점 없음 */
      ok = true;
    }
  }
  if(!ok){ toast("이의제기할 문제를 찾지 못했어"); return; }
  var rec = {id:"r" + Date.now().toString(36) + uid(), at:new Date().toISOString(), ts:Date.now(),
             memo:String(memo).slice(0, 80), want:Math.max(0, Math.min(999, Math.round(want || 0))), status:"pending"};
  S.pointRequests = [rec].concat(S.pointRequests || []);
  if(S.pointRequests.length > 60) S.pointRequests.length = 60;
  aplMarkSent(kind);
  save();
  syncPush();
  chime(true); burst(10, ["🙋","💌","✨"]);
  if(kind === "nhcard") nhAppealDone();      /* v3.6.4 — 이의제기 뒤에도 다음 카드로 넘어갈 수 있게 */
  if($("#speak") && !$("#speak").hidden) renderSpeak();
  else if(ST.book) renderStudy();
  /* v3.6.5 — 보낸 것은 화면(✓ 보냈어)으로 바로 보이니 토스트 생략 */
}function renderHanja(){ if(ST.book === "hanja") renderStudy(); }function renderStudyHanja(){
  if(HJ.mode === "pick") return renderStudyHanjaPick();
  if(HJ.mode === "write") return renderStudyHanjaWrite();
  if(HJ.mode === "newcard") return renderNewCard();
  if(HJ.mode === "newquiz") return renderNewQuiz();
  return renderHanjaGate();
}
/* ── 🀄 입장 화면: 위 탭(🎯 복습 / 🌱 새 한자) · 아래 🎯 고르기 · ✍️ 훈음 쓰기 ── */
/* v3.5 — 상단 탭으로 7급 150자 복습과 준6급 새 한자 75자를 나눕니다. 탭은 #stPills(스크롤 밖)에 있어
   도감을 내려도 계속 보입니다. */
function hjTabsHTML(){
  return '<button class="stpill hjtab' + (HJ.tab === "new" ? " on" : "") + '" data-act="hjTab" data-tab="new">🌱 새 한자 <em>75자</em></button>'
       + '<button class="stpill hjtab' + (HJ.tab === "new" ? "" : " on") + '" data-act="hjTab" data-tab="rev">🎯 복습 <em>150자</em></button>';
}function renderHanjaGate(){
  battleStagePaint($("#battleStage"), null);          /* ⚔️ v3.6.82 — 입장 화면엔 무대 없음 */
  const st = hanjaStat(), w = hanjaWStat();
  if(HJ.tab === "new") return renderNewHanjaHome();
  const studyNh = $("#study"); if(studyNh) studyNh.classList.remove("nh");
  stHead(0, "");
  stPills(hjTabsHTML(), "");
  const study = $("#study"); if(study) study.classList.add("gate");
  const body = $("#stBody"), tools = $("#stTools");
  body.innerHTML = '<div class="hgate">'
    + '<button class="hbig pick" data-act="hjGo" data-mode="pick">'
    +   '<span class="hbig-em">🎯</span>'
    +   '<span class="hbig-tx"><b>한자 고르기 <em>+3 EXP</em><span class="hbig-cry">10개당 💎💎</span></b>'
    +     '<span>네 개 중에 골라요</span>'
    +     '<span>이번 바퀴 ' + st.done + ' / ' + st.total + '</span></span>'
    +   '<span class="hbig-arr">→</span>'
    + '</button>'
    + '<button class="hbig write" data-act="hjGo" data-mode="write">'
    +   '<span class="hbig-em">✍️</span>'
    +   '<span class="hbig-tx"><b>훈음 직접 쓰기 <em>+10 EXP</em><span class="hbig-cry">5개당 💎💎</span></b>'
    +     '<span>한글로 써 봐요 (띄어쓰기 괜찮아요)</span>'
    +     '<span>이번 바퀴 ' + w.done + ' / ' + w.total + '</span></span>'
    +   '<span class="hbig-arr">→</span>'
    + '</button>'
    + '</div>';
  tools.innerHTML = stTool("hanjaList", "", "📚 한자 " + st.total + "자");
}
/* ── 🎯 고르기 (4지선다 · 한 번에) ── */
function renderStudyHanjaPick(){
  const st = hanjaStat();
  const stNh = $("#study"); if(stNh) stNh.classList.remove("nh");
  stHead(pct(st.done, st.total), st.done + " / " + st.total);
  battleStagePaint($("#battleStage"), null);          /* ⚔️ v3.6.82 — 기본 숨김 */
  stPills("", "");
  const study = $("#study"); if(study) study.classList.remove("gate");
  const body = $("#stBody"), tools = $("#stTools");
  if(st.all){
    body.innerHTML = stDoneCard("🎉", "한자 " + st.total + "자 한 바퀴 완주!",
      st.total + "자를 다 맞혔어! 엄마한테 자랑해 봐 💪", "hanjaNextRound", "🔄 다시 시작");
    tools.innerHTML = stTool("hjGate", "", "◀ 입장 화면") + stTool("hanjaList", "", "📚 한자 " + st.total + "자");
    return;
  }
  let cur = hanjaCurrent();
  if(!cur){
    const ids = hanjaQueue();
    cur = ids.length ? hanjaPool().find(function(h){ return h.c === ids[0]; }) : null;
    if(cur){ HJ.c = cur.c; HJ.opts = makeHanjaOptions(cur); HJ.picked = null; }
  }
  if(!cur){
    body.innerHTML = stDoneCard("🎉", "한자 " + st.total + "자 한 바퀴 완주!", st.total + "자를 다 맞혔어!", "hanjaNextRound", "🔄 다시 시작");
    tools.innerHTML = stTool("hjGate", "", "◀ 입장 화면") + stTool("hanjaList", "", "📚 한자 " + st.total + "자");
    return;
  }
  const opts = HJ.opts.map(function(o){
    let cls = "";
    if(HJ.picked) cls = (o === cur.h) ? " correct" : (o === HJ.picked.opt ? " wrong" : "");
    return '<button class="qopt2' + cls + '" data-act="hanjaAnswer" data-o="' + esc(o) + '"' + (HJ.picked ? " disabled" : "") + '>' + esc(o) + '</button>';
  }).join("");
  battleStagePaint($("#battleStage"), {scene:"hanja", total:st.total, done:st.done, idx:st.done});   /* ⚔️ v3.6.82 불사조 기사 */
  body.innerHTML = '<div class="stcard hjc">'
    + '<div class="sthint">한자 ' + esc(cur.g) + '</div>'
    + '<div class="hjchar2">' + esc(cur.c) + '</div>'
    + '<div class="hjask2">이 한자의 훈음은?</div>'
    + '<div class="hjopt2">' + opts + '</div>'
    + (HJ.picked && !HJ.picked.ok
        ? '<div class="stfb no">아쉽다! 정답은 <b>' + esc(cur.h) + '</b></div>'
          + aplBtn("hj-pick", !!(HJ.picked && HJ.picked.sent))
          + '<button class="btn primary wide aplnext" data-act="hanjaNextWrong">➡️ 다음 문제</button>'
        : '')
    + '</div>';
  tools.innerHTML = stTool("hjGate", "", "◀ 입장 화면")
    + stTool("hanjaPass", "", "⏭️ 패스")
    + stTool("hanjaList", "", "📚 " + st.total + "자")
    + stResetBtn("hanja_pick");
}
/* ── ✍️ 훈음 직접 쓰기 (한글 타이핑 · 맞히면 +10P) ── */
function renderStudyHanjaWrite(){
  const st = hanjaWStat();
  const stNh = $("#study"); if(stNh) stNh.classList.remove("nh");
  stHead(pct(st.done, st.total), st.done + " / " + st.total);
  battleStagePaint($("#battleStage"), null);          /* ⚔️ v3.6.82 — 기본 숨김 */
  stPills("", "");
  const study = $("#study"); if(study) study.classList.remove("gate");
  const body = $("#stBody"), tools = $("#stTools");
  if(st.all){
    body.innerHTML = stDoneCard("🎉", "훈음 쓰기 " + st.total + "자 완주!",
      st.total + "자를 다 썼어! 엄마한테 자랑해 봐 💪", "hjwNextRound", "🔄 다시 시작");
    tools.innerHTML = stTool("hjGate", "", "◀ 입장 화면") + stTool("hanjaList", "", "📚 한자 " + st.total + "자");
    return;
  }
  let cur = hanjaCurrent();
  if(!cur){
    const ids = hanjaWriteQueue();
    cur = ids.length ? hanjaPool().find(function(h){ return h.c === ids[0]; }) : null;
    if(cur){ HJ.c = cur.c; HJ.picked = null; HJ.inp = ""; }
  }
  if(!cur){
    body.innerHTML = stDoneCard("🎉", "훈음 쓰기 " + st.total + "자 완주!", st.total + "자를 다 썼어!", "hjwNextRound", "🔄 다시 시작");
    tools.innerHTML = stTool("hjGate", "", "◀ 입장 화면") + stTool("hanjaList", "", "📚 한자 " + st.total + "자");
    return;
  }
  const okfb = (HJ.picked && HJ.picked.ok) ? '<div class="hjw-ans">정답! +10 EXP 🎉</div>' : "";
  const nofb = (HJ.picked && !HJ.picked.ok)
    ? '<div class="stfb no">아쉽다! 정답은 <b>' + esc(cur.h) + '</b></div>'
      + aplBtn("hj-write", !!(HJ.picked && HJ.picked.sent))
      + '<button class="btn primary wide aplnext" data-act="hjwNextWrong">➡️ 다음 문제</button>'
    : "";
  battleStagePaint($("#battleStage"), {scene:"hanja", total:st.total, done:st.done, idx:st.done});   /* ⚔️ v3.6.82 불사조 기사 */
  body.innerHTML = '<div class="stcard hjc hjw">'
    + '<div class="sthint">한자 ' + esc(cur.g) + '</div>'
    + '<div class="hjchar2">' + esc(cur.c) + '</div>'
    + '<div class="hjask2">이 한자의 훈음을 써 봐!</div>'
    + '<input id="hjwIn" class="hjw-in" type="text" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"'
    +   ' placeholder="훈음을 써 봐 (예: 목숨명)" value="' + esc(HJ.inp || "") + '"' + (HJ.picked ? " disabled" : "") + '>'
    + '<button class="hjw-go" data-act="hjwCheck"' + (HJ.picked ? " disabled" : "") + '>확인</button>'
    + okfb + nofb
    + '<div class="hjw-note">띄어쓰기 없이 써도 돼요 · 한 번에 맞히면 +10 EXP</div>'
    + '</div>';
  tools.innerHTML = stTool("hjGate", "", "◀ 입장 화면")
    + stTool("hjwPass", "", "⏭️ 패스")
    + stTool("hanjaList", "", "📚 " + st.total + "자")
    + stResetBtn("hanja_write");
  /* ⌨️ v3.6.94 — 입력칸이 있으면 같은 탭 제스처 안에서 동기 포커스 · 정답/오답 표시 동안엔 보관 입력칸(#kbKeeper)으로 키보드 유지 */
  const inp = $("#hjwIn");
  if(!HJ.picked){ kbFocus(inp); }
  else kbHold();
}/* 입장 화면 → 고르기/쓰기 (뒤로가기로 입장 화면에 돌아옵니다) */
function hjGo(mode){
  if(mode !== "pick" && mode !== "write") return;
  HJ.mode = mode; HJ.c = null; HJ.picked = null; HJ.inp = "";
  try{ history.pushState({view:"hanja", hj:mode}, ""); }catch(e){}
  renderStudy();
}function hjGate(){
  HJ.picked = null; HJ.inp = "";
  if(history.state && history.state.hj){ try{ history.back(); return; }catch(e){} }
  HJ.mode = "gate"; HJ.c = null;
  renderStudy();
}
/* 🀄 v3.6.90 — 한자 복습(🎯 복습 150자) 수정 보상: 고르기 10개마다 💎 수정 +2 · 훈음 쓰기 5개마다 💎 수정 +2
   · 이번 바퀴(round)에서 맞힌 개수가 10/5의 배수가 되는 순간 한 번만 지급 · 키 "hjr:pick:r<바퀴>:<개수>" / "hjr:write:r<바퀴>:<개수>"
   · 같은 바퀴의 같은 개수는 crystalGiftKeys 로 한 번만(다시 시작·재열람으로 중복되지 않음) · 새 한자 규칙(nh:...)은 그대로 */
var HJ_REVIEW_STEP = {pick:10, write:5};
function hanjaReviewCry(mode){
  var isW = (mode === "write"), step = isW ? HJ_REVIEW_STEP.write : HJ_REVIEW_STEP.pick;
  var done = isW ? hanjaWStat().done : hanjaStat().done;
  var round = isW ? hanjaWriteObj().round : hanjaRoundObj().round;
  if(!done || (done % step) !== 0) return 0;
  if(typeof crystalGiftAward !== "function") return 0;
  var got = crystalGiftAward("hjr:" + (isW ? "write" : "pick") + ":r" + round + ":" + done,
    "🀄 한자 복습 " + (isW ? "훈음 쓰기" : "고르기") + " " + done + "자 (" + step + "개마다)");
  var n = crystalAwardN(got);
  if(!n) return 0;
  toast("💎 수정 +" + n + "개! 한자 복습 " + done + "자 달성 🎉");
  burst(22, ["💎","🀄","✨","⭐"]);
  return n;
}function hanjaAnswer(opt){
  /* 채점은 화면에 보이는 한자(HJ.c) 기준 — 큐 머리와 어긋나도 다른 글자를 채점하지 않습니다 (v3.4.5) */
  let cur = hanjaCurrent();
  if(!cur){
    const ids = hanjaQueue();
    cur = ids.length ? hanjaPool().find(h=>h.c === ids[0]) : null;
    if(cur) HJ.c = cur.c;
  }
  if(!cur) return;
  if(HJ.picked){ return; }
  const ok = (String(opt) === cur.h);
  HJ.picked = {opt:String(opt), ok:ok};
  if(ok){
    const p = hp(cur.c);
    const first = !(p.ok > 0);
    const pts = 3;                     /* v3.6.22 (류류님 "다시 나와서 푼 건 다 3P") */
    p.ok = (p.ok || 0) + 1; p.no = p.no || 0; p.need = false;
    S.dayOk = (S.dayOk || 0) + 1;
    hanjaMarkDone(cur.c);
    save();
    addPoints(pts, "🀄 한자 " + cur.c + " (" + cur.h + ")" + (first ? " 첫 정답" : " 복습"));
    hanjaSndGood(); burst(10, ["🀄","⭐","✨"]);
    battleHit(pts);                                    /* ⚔️ v3.6.82 — 한자 정답 타격! */
    maybeCheer(0.4);   /* v3.6.21 — 한자 정답 칭찬 */
    hanjaReviewCry("pick");                 /* 🀄 v3.6.90 — 복습 고르기 10개마다 💎 수정 +2 (칭찬 토스트 뒤 — 보상 토스트가 보이게) */
    renderHanja(); renderHome();
    const tok = ++ST.q;
    setTimeout(function(){ if(ST.q === tok){ HJ.c = null; HJ.picked = null; renderHanja(); } }, 950);
    if(hanjaStat().all) setTimeout(function(){ burst(24, ["🎉","🀄","⭐","✨"]); }, 600);
  }else{
    const p = hp(cur.c);
    p.no = (p.no || 0) + 1; p.need = true;
    S.dayNo = (S.dayNo || 0) + 1;
    save();
    hanjaSndBad();
    battleHurt();                                      /* ⚔️ v3.6.82 — 한자 오답 → 몬스터 반격 + 콤보 리셋 */
    renderHanja(); renderHome();
    /* v3.4.5 — 틀린 선택(빨강)·정답(초록)을 남겨 두고 아이가 ➡️ 다음 문제를 눌러 넘어갑니다.
       (예전엔 1.3초 뒤 자동으로 넘어가 🙋 이의제기 버튼을 누를 수 없었습니다) */
  }
}function hjwCheck(){
  if(HJ.picked) return;
  const cur = hanjaCurrent();
  if(!cur) return;
  const inp = $("#hjwIn");
  const val = inp ? inp.value : "";
  HJ.inp = val;
  if(!String(val || "").trim()){ toast("훈음을 써 봐!"); if(inp) try{ inp.focus(); }catch(e){} return; }
  if(hanjaWriteOK(cur, val)){
    const p = hp(cur.c);
    p.ok = (p.ok || 0) + 1; p.no = p.no || 0; p.need = false;
    S.dayOk = (S.dayOk || 0) + 1;
    hanjaWriteObj().done[cur.c] = true;
    HJ.picked = {ok:true};
    save();
    addPoints(10, "✍️ 한자 쓰기 · " + cur.c + " (" + cur.h + ")");
    hanjaReviewCry("write");                 /* 🀄 v3.6.90 — 복습 훈음 쓰기 5개마다 💎 수정 +2 */
    hanjaSndGood(); burst(14, ["🀄","✍️","⭐","✨"]);
    battleHit(10);                                     /* ⚔️ v3.6.82 — 한자 쓰기 정답 타격! */
    renderHanja(); renderHome();
    const tok = ++ST.q;
    setTimeout(function(){ if(ST.q !== tok) return; HJ.c = null; HJ.picked = null; HJ.inp = ""; renderHanja(); }, 950);
    if(hanjaWStat().all) setTimeout(function(){ burst(24, ["🎉","🀄","✍️","✨"]); }, 600);
  }else{
    const p = hp(cur.c);
    p.no = (p.no || 0) + 1; p.need = true;
    S.dayNo = (S.dayNo || 0) + 1;
    HJ.picked = {ok:false, sent:false};
    save();
    hanjaSndBad();
    battleHurt();                                      /* ⚔️ v3.6.82 — 한자 쓰기 오답 → 몬스터 반격 + 콤보 리셋 */
    renderHanja(); renderHome();
  }
}function hanjaAgain(){ HJ.picked = null; renderHanja(); }/* ➡️ 다음 문제 (v3.4.5) — 방금 틀린 한자는 이번 바퀴 맨 뒤로 보내고 다음 글자로 */
function hanjaNextWrong(){
  const cur = hanjaCurrent();
  const ids = hanjaQueue();
  const i = cur ? ids.indexOf(cur.c) : -1;
  if(i >= 0 && ids.length > 1) ids.push(ids.splice(i, 1)[0]);
  HJ.c = null; HJ.picked = null;
  ST.q++;
  renderHanja();
}function hjwNextWrong(){
  const cur = hanjaCurrent();
  const ids = hanjaWriteQueue();
  const i = cur ? ids.indexOf(cur.c) : -1;
  if(i >= 0 && ids.length > 1) ids.push(ids.splice(i, 1)[0]);
  HJ.c = null; HJ.picked = null; HJ.inp = "";
  ST.q++;
  renderHanja();
}
/* ── 객관식 퀴즈(복습·한자) ─────────── */
let Q = null;
function makeHanjaOptions(entry){
  const forbidden = new Set([entry.h].concat(entry.alt||[]));
  const pool = hanjaPool().filter(h => h.c !== entry.c && !forbidden.has(h.h));
  const sameSound = pool.filter(h => h.e === entry.e);
  const others = pool.filter(h => h.e !== entry.e);
  const opts = [entry.h];
  if(sameSound.length && Math.random() < 0.72){
    const s = pick(sameSound);
    if(!opts.includes(s.h)) opts.push(s.h);
  }
  for(const h of shuffle(others)){
    if(opts.length >= 4) break;
    if(!opts.includes(h.h)) opts.push(h.h);
  }
  for(const h of shuffle(sameSound)){
    if(opts.length >= 4) break;
    if(!opts.includes(h.h)) opts.push(h.h);
  }
  return shuffle(opts);
}function makeWordOptions(word){
  const others = S.words.filter(w=>w.id !== word.id && w.w.toLowerCase() !== word.w.toLowerCase());
  const opts = [word.w];
  for(const w of shuffle(others)){
    if(opts.length >= 4) break;
    if(!opts.some(o=>o.toLowerCase() === w.w.toLowerCase())) opts.push(w.w);
  }
  return shuffle(opts);
}function startQuiz(cfg){
  const items = (cfg.items||[]).slice();
  if(!items.length){ toast("문제가 없어요"); return; }
  battleClear();                      /* ⚔️ v3.6.82 — 새 복습 퀴즈 시작이면 콤보 초기화 */
  Q = { kind: cfg.kind, items, i:0, ok:0, no:0, earned:0, answered:false, chosen:null, options:[], lastAward:0, tok:0, cfg };
  Q.single = !!cfg.single;
  buildQuestion();
  $("#quiz").hidden = false;
  pushModal();
  document.body.style.overflow = "hidden";
  renderQuiz();
}function buildQuestion(){
  const it = Q.items[Q.i];
  Q.answered = false; Q.chosen = null; Q.lastAward = 0;
  Q.options = Q.kind === "wordReview" ? makeWordOptions(it) : makeHanjaOptions(it);
  Q.tok++;
}function currentExpected(){
  const it = Q.items[Q.i];
  return Q.kind === "wordReview" ? it.w : it.h;
}function renderQuiz(){
  const el = $("#quzCard");
  if(!Q) return;
  if(Q.i >= Q.items.length){ renderSummary(); return; }
  battleStagePaint($("#quizBattle"), {scene:(Q.kind === "wordReview" ? "word" : "hanja"), total:Q.items.length, done:Q.i, idx:Q.i});   /* ⚔️ v3.6.82 — 남은 문제 수(Q.i) 기준 HP */
  const it = Q.items[Q.i];
  const total = Q.items.length;
  $("#quzCount").textContent = Q.single ? "1 / 1" : (Math.min(Q.i+1, total) + " / " + total);
  $("#quzBar").style.width = ((Q.i+1)/total*100) + "%";

  let head, sub;
  if(Q.kind === "wordReview"){
    head = '<div class="qdef">' + esc(it.d) + '</div><div class="qpos">' + esc(it.p || "word") + '</div>'
         + (it.e ? '<div class="qex">' + esc(blankEx(it.w, it.e)) + '</div>' : '');
    sub = "이 영어 단어는 무엇일까?";
  }else{
    head = '<div class="hchar">' + esc(it.c) + '</div><div class="qgtag">' + esc(it.g) + '</div>';
    sub = "이 한자의 훈음은?";
  }

  const opts = Q.options.map(o=>{
    let cls = "qopt";
    if(Q.answered){
      if(o === currentExpected()) cls += (Q.chosen === o ? " correct" : " reveal");
      else if(o === Q.chosen) cls += " wrong";
    }
    return '<button class="' + cls + '" data-act="answer" data-o="' + esc(o) + '"' + (Q.answered ? " disabled" : "") + '>' + esc(o) + '</button>';
  }).join("");

  let fb = "";
  if(Q.answered){
    if(Q.chosen === currentExpected()){
      fb = '<div class="fb ok">정답! <span class="ans">' + esc(currentExpected()) + '</span> · +' + Q.lastAward + ' EXP 🎉</div>'
         + '<button class="fb-next" data-act="next">다음 문제 →</button>';
    }else{
      fb = '<div class="fb no">아쉬워! 정답은 <span class="ans">' + esc(currentExpected()) + '</span>' + (Q.kind === "wordReview" ? "" : " 야") + '.<br>이 문제는 <b>복습 목록</b>에 넣어 둘게!</div>'
         + '<button class="fb-next" data-act="next">다음 문제 →</button>';
    }
  }

  el.innerHTML = '<div class="quz-hint">' + esc(sub) + '</div>'
    + '<div class="quz-main">' + head + '</div>'
    + '<div class="quz-opts">' + opts + '</div>'
    + '<div class="quz-fb">' + fb + '</div>';
}function renderSummary(){
  battleStagePaint($("#quizBattle"), null);           /* ⚔️ v3.6.82 — 완주 요약 화면엔 무대 없음 */
  $("#quzCount").textContent = Q.items.length + " / " + Q.items.length;
  $("#quzBar").style.width = "100%";
  const p = Math.round(Q.ok / Math.max(1,Q.items.length) * 100);
  const em = p >= 80 ? "🏆" : p >= 50 ? "🎉" : "💪";
  const title = p >= 80 ? "최고야! 퀘스트 클리어!" : p >= 50 ? "잘했어!" : "끝까지 해냈어!";
  $("#quzCard").innerHTML =
    '<div class="quz-sum"><div class="em">' + em + '</div>'
    + '<h3>' + title + '</h3>'
    + '<p>' + Q.items.length + '문제 중 ' + Q.ok + '개 정답 · +' + Q.earned + ' EXP 획득</p>'
    + '<div class="row"><button class="btn ghost" data-act="again">한 번 더</button>'
    + '<button class="btn blue" data-act="closeQuiz">닫기</button></div></div>';
  if(Q.ok > 0){ burst(18); if(Q.kind === "wordReview") enSndWin(); else hanjaSndWin(); try{ bsSndClear(); }catch(e){} }   /* ⚔️🔊 v3.6.95 — 승리 팡파르 */
}function answer(choice){
  if(!Q || Q.answered) return;
  const it = Q.items[Q.i];
  const expected = currentExpected();
  Q.answered = true;
  Q.chosen = choice;
  const good = choice === expected;
  Q.lastAward = 0;

  if(good){
    Q.ok++;
    if(Q.kind === "hanja"){
      const c = it.c, p = hp(c);
      const first = p.ok === 0;
      p.ok = (p.ok||0) + 1; p.need = false; S.hp[c] = p;
      S.dayOk = (S.dayOk||0) + 1;
      hanjaMarkDone(c);                        /* 이번 바퀴에 맞힌 한자는 빼 둡니다 */
      const pts = 3;                           /* v3.6.22 — 다시 나와 맞힌 것도 3P */
      Q.lastAward = pts; Q.earned += pts;
      addPoints(pts, "🀄 한자 " + it.h + (first ? " (첫 정답)" : " (복습)"));
    }else if(Q.kind === "hanjaReview"){
      const c = it.c, p = hp(c);
      p.ok = (p.ok||0) + 1; p.need = false; S.hp[c] = p;
      S.dayOk = (S.dayOk||0) + 1;
      S.dayReview = (S.dayReview||0) + 1;
      Q.lastAward = 3; Q.earned += 3;          /* v3.6.22 — 한자 복습도 3P */
      addPoints(3, "⚡ 한자 복습 " + it.h);
    }else{
      it.ok = (it.ok||0) + 1;
      S.dayReview = (S.dayReview||0) + 1;
      Q.lastAward = 1; Q.earned += 1;
      addPoints(1, "⚡ 단어 복습 " + it.w);
    }
    battleHit(Q.lastAward);                  /* ⚔️ v3.6.82 — 정답 타격! */
    if(Q.kind === "wordReview") enSndGood(); else hanjaSndGood();
    burst(10, ["⭐","✨","🎉"]);
    if(Q.kind !== "wordReview") speak(it.h, "ko-KR");
  }else{
    Q.no++;
    if(Q.kind === "hanja" || Q.kind === "hanjaReview"){
      const c = it.c, p = hp(c);
      p.no = (p.no||0) + 1; p.need = true; S.hp[c] = p;
      S.dayNo = (S.dayNo||0) + 1;
      speak(it.h, "ko-KR");
    }else{
      it.boss = true;
      speak(it.w, "en-US");
    }
    battleHurt();                            /* ⚔️ v3.6.82 — 오답이면 몬스터 반격 + 콤보 리셋 */
    if(Q.kind === "wordReview") enSndBad(); else hanjaSndBad();
  }
  save();
  renderQuiz();
  if(good){
    const tok = Q.tok;
    setTimeout(()=>{ if(Q && Q.tok === tok && Q.answered) nextQuestion(); }, 1250);
  }
  if(Q.kind === "hanja" || Q.kind === "hanjaReview") renderHanja();
  else if(VIEW === "path") renderWordPane("pathways");
}function nextQuestion(){
  if(!Q) return;
  Q.i++; Q.tok++;
  if(Q.single){ closeQuiz(); return; }          /* 한자 한 자씩 풀 때는 바로 다음 카드로 */
  if(Q.i < Q.items.length) buildQuestion();
  renderQuiz();
}function startWordReview(){
  const done = S.words.filter(w=>w.doneAt && !w.hidden);
  if(!done.length){ toast("먼저 단어를 처치해야 복습이 열려요!"); return; }
  startQuiz({kind:"wordReview", items:shuffle(done).slice(0,5)});
}function startHanjaReview(){
  const mastered = hanjaPool().filter(h=>hp(h.c).ok > 0);
  if(!mastered.length){ toast("먼저 맞힌 한자가 있어야 복습이 열려요!"); return; }
  startQuiz({kind:"hanjaReview", items:shuffle(mastered).slice(0,5)});
}function closeQuiz(){
  battleStagePaint($("#quizBattle"), null);
  battleClear();
  $("#quiz").hidden = true;
  document.body.style.overflow = ($("#speak").hidden && $("#typer").hidden && $("#sheet").hidden) ? "" : "hidden";
  Q = null;
  renderHanja();
  modalConsume();                     /* v3.6.19 */
}
