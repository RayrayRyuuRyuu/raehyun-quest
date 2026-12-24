"use strict";
/* 래현 퀘스트 — js/sync.js · Supabase 로그인·세션·토큰, 동기화(pull/push), 서버 사본 병합(mergeDeck·applyServer) */


/* ══════════ 🧪 테스트 모드 (v3.6.3) ══════════
   주소에 ?test=1(또는 ?test=true)을 붙이면 '테스트 모드'로 열립니다.
   · 서버(Supabase)로 보내는 쓰기 요청을 아예 실행하지 않습니다(quest_kid_push 등 0건).
   · 저장소도 실제 앱과 완전히 분리합니다(raehyunQuestTestV1 · rqtest: 접두어 · 별도 IndexedDB).
   · 첫 진입에만 서버(quest_kid_get)에서 지금 상태를 읽기 전용으로 한 번 받아 초기화합니다. */
function rqQuery(k){
  try{
    var s = String(location.search || "").replace(/^\?/, "");
    var parts = s ? s.split("&") : [];
    for(var i=0;i<parts.length;i++){
      var kv = parts[i].split("=");
      if(decodeURIComponent(kv[0] || "") === k) return decodeURIComponent(kv[1] || "");
    }
  }catch(e){}
  return "";
}var TEST_MODE = (function(){ var v = rqQuery("test"); return v === "1" || v.toLowerCase() === "true"; })();var TEST = {mode: TEST_MODE, netGet: false, hasLS: false};
/* 👀 v3.6.76 — 구경(게스트) 모드: 구경용 테스트 계정(test@raehyun.quest)으로 로그인하면 켜집니다.
   · 저장소를 실제 기록과 완전히 분리합니다(raehyunQuestGuestV1 · rqguest: 접두어 · 별도 IndexedDB).
   · 서버에는 읽기(quest_kid_get · quest_kid_ver)만 허용하고 쓰기 RPC(quest_kid_push 등)는 호출 자체를 건너뜁니다. */
var LS_AUTH = "rqQuestSessionV1";var GUEST_EMAIL = "test@raehyun.quest";var GUEST_MODE = false;
function isGuestEmail(e){ return String(e == null ? "" : e).trim().toLowerCase() === GUEST_EMAIL; }
function rqSessionGuest(s){ return !!(s && s.user && isGuestEmail(s.user.email)); }
function rqStoredSession(){ try{ return JSON.parse(localStorage.getItem(LS_AUTH) || "null"); }catch(e){ return null; } }
function rqApplyAuthMode(){
  var cur = (typeof AUTH !== "undefined" && AUTH && AUTH.session) || null;
  GUEST_MODE = !TEST_MODE && rqSessionGuest(cur);
  LS_KEY = TEST_MODE ? "raehyunQuestTestV1" : (GUEST_MODE ? "raehyunQuestGuestV1" : "raehyunQuestV1");
  return GUEST_MODE;
}
function rqDbName(){ return TEST_MODE ? "raehyunQuestTestDB" : (GUEST_MODE ? "raehyunQuestGuestDB" : "raehyunQuestDB"); }
var GUEST_MODE_INIT = !TEST_MODE && rqSessionGuest(rqStoredSession());var LS_KEY = TEST_MODE ? "raehyunQuestTestV1" : (GUEST_MODE_INIT ? "raehyunQuestGuestV1" : "raehyunQuestV1");GUEST_MODE = GUEST_MODE_INIT;
function tkey(k){ return TEST_MODE ? "rqtest:" + k : (GUEST_MODE ? "rqguest:" + k : k); }   /* 🧪 테스트·👀 구경 모드의 보조 저장 키는 따로 */
function tlsHas(){ try{ return localStorage.getItem(LS_KEY) != null; }catch(e){ return false; } }/* 🔄 초기화 — 테스트·구경 저장소를 비우고 서버의 지금 상태로 다시 시작 */
function testResetAll(){
  var pref = TEST_MODE ? "rqtest:" : (GUEST_MODE ? "rqguest:" : "");
  var mainKey = TEST_MODE ? "raehyunQuestTestV1" : (GUEST_MODE ? "raehyunQuestGuestV1" : "");
  if(!mainKey) return;
  try{
    var del = [], i, k;
    for(i=0;i<localStorage.length;i++){
      k = localStorage.key(i);
      if(k && (k === mainKey || k.indexOf(pref) === 0)) del.push(k);
    }
    del.forEach(function(x){ localStorage.removeItem(x); });
  }catch(e){}
  try{ indexedDB.deleteDatabase(rqDbName()); }catch(e){}
  try{ location.reload(); }catch(e){}
}/* 첫 진입 — 서버 사본을 읽기 전용으로 한 번 받아 테스트·구경 저장소에 넣습니다(쓰기·push 없음) */
function testInitFromServer(){
  if(!TEST_MODE && !GUEST_MODE) return Promise.resolve(false);
  TEST.hasLS = tlsHas();
  if(TEST.hasLS) return Promise.resolve(false);      /* 이미 저장소가 있으면 그대로 이어서 */
  TEST.netGet = true;
  return sbRpc("quest_kid_get", {p_token:Q_TOKEN}).then(function(r){
    TEST.netGet = false;
    var st = (r && r.state) || null;
    if(!st || typeof st !== "object") return false;
    try{ localStorage.setItem(LS_KEY, JSON.stringify(st)); TEST.hasLS = true; return true; }
    catch(e){ return false; }
  }).catch(function(){ TEST.netGet = false; return false; });
}
/* ══════════ 🔧 v3.6.48 — 삭제 톰스톤(goal.delUnits · goal.delWords) ══════════
   엄마가 다이어리 단어장에서 지운 묶음/단어는 goal.delUnits("책|묶음") · goal.delWords("책|단어")에 남습니다.
   코드에만 있는 기본 유닛(Unit 03-1·03-2 · Alaska · Race)을 서버 사본이 없을 때 되살리지 않도록
   mergeDeck · tagDeck · migrate · applyServer 가 모두 이 목록을 존중합니다. */
function deckKeyUnit(w){
  return ((w && w.book) || "pathways") + "|" + String((w && w.unit) || "").trim();
}
function deckKeyWord(book, word){
  return (book || "pathways") + "|" + normWord(word);
}
function deckTomb(st){
  var g = (st && st.goal && typeof st.goal === "object") ? st.goal : {};
  var du = Array.isArray(g.delUnits) ? g.delUnits.map(function(x){ return String(x == null ? "" : x).trim(); }).filter(Boolean) : [];
  var dw = Array.isArray(g.delWords) ? g.delWords.map(function(x){ return String(x == null ? "" : x).trim(); }).filter(Boolean) : [];
  return {units:du, words:dw};
}
function deckDeleted(w, tomb){
  if(!w) return false;
  tomb = tomb || deckTomb(S);
  var k1 = deckKeyUnit(w), k2 = deckKeyWord(w.book, w.w);
  return tomb.units.indexOf(k1) >= 0 || tomb.words.indexOf(k2) >= 0;
}
function deckUnitDeleted(book, unit, tomb){
  tomb = tomb || deckTomb(S);
  return tomb.units.indexOf((book || "pathways") + "|" + String(unit || "").trim()) >= 0;
}
function deckUnitPresent(list, book, unit){
  return (list || []).some(function(w){
    return w && ((w.book || "pathways") === (book || "pathways")) && String(w.unit || "").trim() === String(unit || "").trim();
  });
}
/* 🔧 v3.6.48 — 2026-12-19 류류님 "그냥 그 자료는 삭제해줭"(#70742):
   Unit 03-1 · Unit 03-2 · Unit 04-2(RP_UNIT04_2 · RP_UNIT03_1 · RP_UNIT03_2)는 기본 단어 목록에서
   완전히 뺐습니다. 예전 버전 저장소/서버 사본에 남아 있어도 이 기기에서도 지워지도록 여기서 걸러 냅니다. */
var DECK_RETIRED_RP = ["Unit 03-1", "Unit 03-2", "Unit 04-2"];
function deckUnitRetired(w){
  if(!w || (w.book || "pathways") !== "reading_planet") return false;
  var u = String(w.unit || "").trim();
  for(var i = 0; i < DECK_RETIRED_RP.length; i++){
    if(u.indexOf(DECK_RETIRED_RP[i]) === 0) return true;
  }
  return false;
}
/* 예전 단어장(book 없음)을 Pathways로 올리고, 새 단어장(UNIT 7 · Reading Planet Unit 04·03)을 한 번만 합칩니다
   tag — v3.6.10: 코드에만 있는 새 유닛(Unit 03-1·03-2)은 서버 단어 목록에 아직 없어서
         서버 상태를 받을 때(applyServer) 사라집니다. 그 단어에 표를 남겨(deck) 다시 붙입니다.
   v3.6.48 — 엄마가 지운 묶음·단어(goal.delUnits · goal.delWords)는 다시 넣지 않습니다. */
function mergeDeck(st, list, book, tag){
  const tomb = deckTomb(st);
  const have = new Set(st.words.filter(w=>w.book===book).map(w=>normWord(w.w)));
  list.forEach(u=>{
    const k = normWord(u.w);
    if(have.has(k)) return;
    if(tomb.units.indexOf((book || "pathways") + "|" + String(u.unit || "").trim()) >= 0) return;
    if(tomb.words.indexOf((book || "pathways") + "|" + k) >= 0) return;
    have.add(k);
    const nw = mkWord(u, book);
    if(tag) nw.deck = tag;
    st.words.push(nw);
  });
}/* v3.6.10 — 새 유닛(Unit 03-1 · 03-2)은 코드에만 있고 서버 단어 목록에는 아직 없습니다.
   어느 경로로 들어온 단어든(기본값·예전 저장·불러오기) 이 표(deck)를 달아 두어
   서버 사본을 받을 때(applyServer) 사라지지 않게 합니다.
   v3.6.48 — 엄마가 지운 단어(톰스톤)는 여기서도 S.words 에서 지웁니다. */
function tagDeck(st){
  const tomb = deckTomb(st);
  if(Array.isArray(st.words)) st.words = st.words.filter(function(w){ return !deckDeleted(w, tomb) && !deckUnitRetired(w); });
  const set = {};
  /* v3.6.48 — Unit 03-1 · 03-2(RP_UNIT03_1·03_2)는 기본 목록에서 삭제 — 더 이상 deck 표를 달지 않습니다.
     v3.6.44 — 새 유닛 Alaska · Race 도 서버 사본(applyServer)에서 사라지지 않게 표를 남깁니다.
     숨김(hidden)은 여기서 건드리지 않습니다 — 처음 추가될 때만 mergeDeck 이 hidden:true 로 넣고,
     서버에 이미 있는 단어는 서버 사본의 hidden 상태(엄마가 켜고 끈 값)를 그대로 따릅니다. */
  RP_UNIT05_1.forEach(function(u){ set["reading_planet|" + normWord(u.w)] = "3.6.44"; });
  RP_UNIT05_2.forEach(function(u){ set["reading_planet|" + normWord(u.w)] = "3.6.44"; });
  (st.words || []).forEach(function(w){
    const k = (w.book || "pathways") + "|" + normWord(w.w);
    if(set[k] && !w.deck && !deckDeleted(w, tomb)) w.deck = set[k];
  });
  attachRpHints(st.words);                 /* v3.6.44 — 서버에서 온 Alaska·Race 단어에도 한글 힌트를 붙여 둡니다 */
}/* 💡 v3.6.44 — 코드의 Alaska · Race 단어에 딸린 한글 힌트를 단어(w.hint)에 붙여 둡니다.
   서버(엄마 다이어리)에서 온 단어에 hint 가 없어도 단어 이름이 같으면 힌트가 뜨도록. */
var RP_HINT_MAP = null;function rpHintFor(w){
  if(!RP_HINT_MAP){
    RP_HINT_MAP = {};
    RP_UNIT05_1.concat(RP_UNIT05_2).forEach(function(u){ RP_HINT_MAP["reading_planet|" + normWord(u.w)] = u.hint; });
  }
  return RP_HINT_MAP[(w.book || "pathways") + "|" + normWord(w.w)] || "";
}function attachRpHints(list){
  (list || []).forEach(function(w){
    if(w && !w.hint && w.book === "reading_planet"){
      const h = rpHintFor(w);
      if(h) w.hint = h;
    }
  });
}
/* ══════════════ ☁️ 엄마 폰(다이어리)과 맞추기 — Supabase ══════════════
   · 아이 앱은 로그인이 없어서 이 앱 전용 비밀 토큰이 걸린 RPC만 씁니다.
   · 인터넷이 없어도 이 기기 저장소로 그대로 쓰고, 다음에 연결되면 합쳐요.
   · 엄마가 정하는 것(목표·엄마의 한마디·단어 포인트·단어장·미션)은 서버 값이 이겨요.
*/
var SB_URL = "https://qnvtnbeoqnbykwmqlasp.supabase.co";var SB_KEY = "sb_publishable_g6ueqIKFG3WiRBcqoHUvYg_YDoqb9tQ";var Q_TOKEN = "aFTqCEeAV3bOzZ0WpCJ0fzEHAZMM5vWKunSApzCV";/* v3.6.22 — dirty: 이 폰에서 아직 서버로 못 올린 변경이 있다는 표시.
   dirty 인 동안에는 서버 사본(pull/poll)으로 덮어쓰지 않습니다 — 방금 얻은 포인트가 증발하던 문제. */
var SYNC = {rev:-1, busy:false, again:false, ok:false, err:"", timer:null, at:0, dirty:false, saves:0, boot:false};
function sbRpc(fn, body){
  /* 🧪 테스트 모드 — 첫 진입의 읽기(quest_kid_get) 한 번 말고는 아무 요청도 보내지 않습니다.
     (quest_kid_push·quest_kid_appeal 같은 쓰기 RPC 는 호출 자체를 건너뜁니다) */
  if(TEST_MODE && !(TEST.netGet && fn === "quest_kid_get")) return Promise.resolve(null);
  /* 👀 v3.6.76 구경 모드 — 읽기(quest_kid_get · quest_kid_ver)만 허용, 쓰기 RPC 는 호출 자체를 건너뜁니다 */
  if(GUEST_MODE && fn !== "quest_kid_get" && fn !== "quest_kid_ver") return Promise.resolve(null);
  /* 🔒 v3.6.32 — 로그인 세션의 access_token 을 Authorization: Bearer 로 함께 보냅니다.
     (DB 쪽에서 auth.uid() 로 검증을 켜면 이 헤더가 있어야 통과합니다. p_token 은 아직 그대로 둡니다.)
     토큰이 없으면 요청을 만들지 않고 게이트로 돌려보냅니다 — 서버 요청 0건 유지. */
  return sbToken().then(function(token){
    if(!token){
      if(!TEST_MODE) authLost("로그인이 필요해요. 다시 로그인해 주세요.");
      var e1 = new Error("로그인이 필요해요"); e1.status = 401; e1.auth = true; throw e1;
    }
    return fetch(SB_URL + "/rest/v1/rpc/" + fn, {
      method:"POST",
      headers:{apikey:SB_KEY, "Authorization":"Bearer " + token, "Content-Type":"application/json"},
      body:JSON.stringify(body || {})
    }).then(function(r){
      return r.text().then(function(t){
        var j = null; try{ j = t ? JSON.parse(t) : null; }catch(e){}
        if(!r.ok){ var e2 = new Error((j && j.message) || ("HTTP " + r.status)); e2.status = r.status; throw e2; }
        return j;
      });
    });
  });
}/* v3.6.13 — 바퀴(rounds)·한자 복습 진도(hanjaRound)를 서버 사본으로 통째로 바꾸면
   아직 서버로 못 보낸 이 폰의 진도(방금 푼 문제)가 사라집니다(류류님 "풀고 있는데 결과값이 안 간다").
   바퀴 수가 더 큰 쪽을 쓰고, 같은 바퀴면 done 을 합칩니다 — 같은 바퀴 안에서 진도는 줄지 않습니다. */
function isRoundScope(v){ return !!v && typeof v === "object" && !!v.done && typeof v.done === "object"; }function mergeRoundScope(a, c){
  const ar = Number(a && a.round) || 1, cr = Number(c && c.round) || 1;
  if(ar > cr) return a;
  if(ar < cr) return c;
  const done = Object.assign({}, (c && c.done) || {});
  Object.keys((a && a.done) || {}).forEach(function(id){ done[id] = true; });
  return {round: ar, done: done};
}function mergeRounds(loc, srv){
  const out = Object.assign({}, srv || {});
  Object.keys(loc || {}).forEach(function(b){
    const L = loc[b], Sv = (srv || {})[b];
    if(!L || typeof L !== "object") return;
    if(!Sv || typeof Sv !== "object"){ out[b] = L; return; }
    const o = Object.assign({}, Sv);
    Object.keys(L).forEach(function(k){
      if(!isRoundScope(L[k])) return;                  /* 최상위 잔여 키는 서버 값 그대로 */
      o[k] = isRoundScope(Sv[k]) ? mergeRoundScope(L[k], Sv[k]) : L[k];
    });
    out[b] = o;
  });
  return out;
}function mergeHanjaRound(loc, srv){
  const base = Object.assign({}, srv || {});
  if(!isRoundScope(loc)) return base;
  const m = mergeRoundScope(loc, base);
  const o = Object.assign({}, base, {round: m.round, done: m.done});
  if(isRoundScope(loc.write)) o.write = isRoundScope(base.write) ? mergeRoundScope(loc.write, base.write) : loc.write;
  if(!o.nh && loc.nh) o.nh = loc.nh;
  /* v3.6.29 — 서버 `hanjaRound` 는 아이 폰 값이 통째로 저장되는 자리라, 저장소를 지운 폰·새 폰(빈 값)이
     먼저 push 하면 서버에 남아 있던 새 한자(nh)·선물(wg)·오늘의 한 마디 읽음(af)·취소 목록(rc)이 지워질 수 있습니다.
     받을 때 이 네 가지를 '합칩니다' — nh·rc 는 합집합, wg 는 id 별 합집합(받은 기록 우선), af 는 더 최근 날짜.
     이렇게 해 두면 이 폰의 다음 push 가 지워진 값을 다시 채워 넣습니다(서버 함수는 그대로, 클라이언트 병합). */
  if(o.nh || loc.nh) o.nh = mergeNhObj(o.nh, loc.nh);
  if(Array.isArray(o.wg) || Array.isArray(loc.wg)) o.wg = mergeWgArr(o.wg, loc.wg);
  if(Array.isArray(o.rc) || Array.isArray(loc.rc)) o.rc = unionIdsArr(o.rc, loc.rc, 400);
  if(o.af && loc.af && typeof o.af === "object" && typeof loc.af === "object"){
    /* v3.6.51 — 같은 날에도 리셋 뒤에 다시 읽은 기록(at 이 더 늦음)이 이깁니다 */
    o.af = affirmNewer(loc.af, o.af) ? loc.af : o.af;
  }else if(!o.af && loc.af){
    o.af = loc.af;
  }
  /* 👑🌟 v3.6.47 — 보너스 선물상자 받은 날(qa·l10)은 더 나중 날짜가 이김 */
  ["qa", "l10"].forEach(function(k){
    if(String(loc[k] || "") > String(o[k] || "")) o[k] = loc[k];
  });
  /* ⚔️ v3.6.49 — 장착 무기·수정 오라(eq). 기본값(장착 없음·기본 오라)은 서버 값을 덮지 않습니다 */
  if(loc.eq && typeof loc.eq === "object"){
    var _le = loc.eq, _se = (o.eq && typeof o.eq === "object") ? o.eq : null;
    var _ldef = (_le.w == null && (!_le.a || _le.a === "basic"));
    if(!_ldef || !_se) o.eq = _le;
  }
  /* 💎 v3.6.57 — 상자 보너스 수정 키(cg)는 합집합 — 다른 폰에서 받은 키가 사라지지 않고, 같은 날 중복도 없습니다 */
  if(Array.isArray(o.cg) || Array.isArray(loc.cg)) o.cg = unionIdsArr(o.cg, loc.cg, 4000);
  /* 🖼️ v3.6.65 — 상점 로비 배경(shop = {bgs, eqBg}): 산 배경은 합집합(다른 폰·태블릿에서 산 배경이 절대 사라지지 않음),
     장착 배경은 이 폰이 기본(altar)이 아니면 이 폰 값을 유지하고, 기본이면 서버 값을 이어받습니다
     ✨ v3.6.66 — 회전 이펙트(fxs·eqFx)도 같은 규칙: 산 이펙트는 합집합(기본 star 포함), 장착 이펙트는 이 폰이 기본(star)이 아니면 유지
     ⚔️ v3.6.67 — 합성 무기(fus·eqFus): 만든 합성 무기는 합집합, 장착 합성 무기(eqFus)는 이 폰이 비어 있을 때만 서버 값 채택 */
  {
    var _ls = (loc.shop && typeof loc.shop === "object") ? loc.shop : null;
    var _ss = (o.shop && typeof o.shop === "object") ? o.shop : null;
    if(_ls || _ss){
      var _okId = function(x){ return LOBBY_BGS.some(function(b){ return b.id === x; }); };
      var _okFxEffect = function(x){ return (typeof LOBBY_FX !== "undefined") && LOBBY_FX.some(function(f){ return f.id === x; }); };
      var _okFxAura = function(x){ return (typeof LOBBY_FX_AURAS !== "undefined") && LOBBY_FX_AURAS.some(function(a){ return a.id === x; }); };
      /* ✨ v3.6.131 — 이펙트 목록(fxs)에 추가 장착 오라(LOBBY_FX_AURAS)도 함께 쌓임 */
      var _okFx = function(x){ return _okFxEffect(x) || _okFxAura(x); };
      var _okFus = function(x){ return (typeof WEAPON_FUSIONS !== "undefined") && WEAPON_FUSIONS.some(function(f){ return f.id === x; }); };
      /* ✨ v3.6.106 — 영구 소장한 합성 무기(savedFusions): 아는 합성 무기 id 만 · 합집합(어느 기기에서든 사라지지 않음) */
      var _savedFus = unionIdsArr(_ss && _ss.savedFusions, _ls && _ls.savedFusions, 100).filter(_okFus);
      var _bgs = unionIdsArr(_ss && _ss.bgs, _ls && _ls.bgs, 100).filter(_okId);
      if(_bgs.indexOf("altar") < 0) _bgs.unshift("altar");
      var _leq = (_ls && typeof _ls.eqBg === "string") ? _ls.eqBg : "";
      var _seq = (_ss && typeof _ss.eqBg === "string") ? _ss.eqBg : "";
      var _eq = (_leq && _leq !== "altar" && _bgs.indexOf(_leq) >= 0) ? _leq : ((_seq && _bgs.indexOf(_seq) >= 0) ? _seq : "altar");
      var _fxs = unionIdsArr(_ss && _ss.fxs, _ls && _ls.fxs, 100).filter(_okFx);
      if(_fxs.indexOf("star") < 0) _fxs.unshift("star");
      var _lfx = (_ls && typeof _ls.eqFx === "string") ? _ls.eqFx : "";
      var _sfx = (_ss && typeof _ss.eqFx === "string") ? _ss.eqFx : "";
      var _eqfx = (_lfx && _lfx !== "star" && _fxs.indexOf(_lfx) >= 0 && _okFxEffect(_lfx)) ? _lfx : ((_sfx && _fxs.indexOf(_sfx) >= 0 && _okFxEffect(_sfx)) ? _sfx : "star");
      /* ✨ v3.6.131 — 추가 장착 오라 슬롯(eqFxAura · 기본 없음 ""): 이 폰에 오라가 있으면 유지, 비어 있으면 서버 값 채택 */
      var _lfxa = (_ls && typeof _ls.eqFxAura === "string") ? _ls.eqFxAura : "";
      var _sfxa = (_ss && typeof _ss.eqFxAura === "string") ? _ss.eqFxAura : "";
      var _eqfxa = (_lfxa && _fxs.indexOf(_lfxa) >= 0 && _okFxAura(_lfxa)) ? _lfxa : ((_sfxa && _fxs.indexOf(_sfxa) >= 0 && _okFxAura(_sfxa)) ? _sfxa : "");
      /* ♻️ v3.6.69 — 합성 무기는 fusLog(최신 변경 우선)로 병합 · fus 배열은 호환용으로 계속 미러 · fusSpent 는 더 큰 값(한 번 쓴 수정은 줄지 않음) */
      var _fusM = mergeFusState([_ss, _ls]);
      var _fus = _fusM.owned;
      var _fusFloor = 0;
      _fus.forEach(function(id){ var _ff = WEAPON_FUSIONS.filter(function(q){ return q.id === id; })[0]; _fusFloor += Number(_ff && _ff.price) || 0; });
      var _fusSpent = Math.max(Number(_ss && _ss.fusSpent) || 0, Number(_ls && _ls.fusSpent) || 0, _fusFloor);
      var _lfus = (_ls && typeof _ls.eqFus === "string") ? _ls.eqFus : "";
      var _sfus = (_ss && typeof _ss.eqFus === "string") ? _ss.eqFus : "";
      var _eqfus = (_lfus && (_fus.indexOf(_lfus) >= 0 || _savedFus.indexOf(_lfus) >= 0)) ? _lfus : ((_sfus && (_fus.indexOf(_sfus) >= 0 || _savedFus.indexOf(_sfus) >= 0)) ? _sfus : "");
      /* 💎 v3.6.73 — 회전 이펙트 실제 지불 수정(fxPaid): 보유 이펙트별로 작은 값(아이에게 유리) */
      var _fxPaid = (typeof fxPaidMerge === "function") ? fxPaidMerge([_ss && _ss.fxPaid, _ls && _ls.fxPaid])
                   : Object.assign({}, (_ss && _ss.fxPaid) || {}, (_ls && _ls.fxPaid) || {});
      /* 🚀 v3.6.88 — 우주선 스킨(ships·eqShip): 산 스킨은 합집합(기본 default 포함), 장착은 이 폰이 기본(default)이 아니면 이 폰 값을 유지 */
      var _okShip = function(x){ return (typeof SHIP_SKINS !== "undefined") && SHIP_SKINS.some(function(s){ return s.id === x; }); };
      var _ships = unionIdsArr(_ss && _ss.ships, _ls && _ls.ships, 100).filter(_okShip);
      if(_ships.indexOf("default") < 0) _ships.unshift("default");
      var _lsh = (_ls && typeof _ls.eqShip === "string") ? _ls.eqShip : "";
      var _ssh = (_ss && typeof _ss.eqShip === "string") ? _ss.eqShip : "";
      var _eqsh = (_lsh && _lsh !== "default" && _ships.indexOf(_lsh) >= 0) ? _lsh : ((_ssh && _ships.indexOf(_ssh) >= 0) ? _ssh : "default");
      /* 🎙️ v3.6.88 — 목소리 팩(voices·eqVoice)도 같은 규칙으로 합집합(이전 merge 가 voices 를 빼고 있던 것 보완) */
      var _okVoice = function(x){ return (typeof VOICE_PACKS !== "undefined") && VOICE_PACKS.some(function(v){ return v.id === x; }); };
      var _voices = unionIdsArr(_ss && _ss.voices, _ls && _ls.voices, 100).filter(_okVoice);
      if(_voices.indexOf("default") < 0) _voices.unshift("default");
      var _lv = (_ls && typeof _ls.eqVoice === "string") ? _ls.eqVoice : "";
      var _sv = (_ss && typeof _ss.eqVoice === "string") ? _ss.eqVoice : "";
      var _eqv = (_lv && _lv !== "default" && _voices.indexOf(_lv) >= 0) ? _lv : ((_sv && _voices.indexOf(_sv) >= 0) ? _sv : "default");
      o.shop = {bgs: _bgs, eqBg: _eq, fxs: _fxs, eqFx: _eqfx, eqFxAura: _eqfxa, fus: _fus, eqFus: _eqfus, fusSpent: _fusSpent, fusLog: _fusM.log, fxPaid: _fxPaid, ships: _ships, eqShip: _eqsh, voices: _voices, eqVoice: _eqv, savedFusions: _savedFus};
    }
  }
  /* 🎉 v3.6.73 — 뱃지 해금 시각(bea): 아는 뱃지만 · 둘 다 있으면 더 이른 시각(처음 딴 때)이 이깁니다 */
  if((o.bea && typeof o.bea === "object") || (loc && loc.bea && typeof loc.bea === "object")){
    if(typeof badgeMergeEarned === "function") o.bea = badgeMergeEarned(o.bea, loc && loc.bea);
    else {
      var _bm = {};
      [o.bea, loc && loc.bea].forEach(function(src){
        if(!src || typeof src !== "object") return;
        Object.keys(src).forEach(function(k){ var t = Number(src[k]); if(isFinite(t) && t > 0 && (typeof _bm[k] === "undefined" || t < _bm[k])) _bm[k] = Math.floor(t); });
      });
      o.bea = _bm;
    }
  }
  /* 🎉 v3.6.83 — 뱃지 NEW 확인 시각(bsn): 더 늦게 확인한 시각이 이깁니다 */
  if(typeof loc.bsn !== "undefined" || typeof o.bsn !== "undefined"){
    var _lbsn = Number(loc.bsn) || 0, _sbsn = Number(o.bsn) || 0;
    o.bsn = _lbsn > _sbsn ? _lbsn : _sbsn;
  }
  /* 🌱 v3.6.86 — 새 한자 수정 규칙 안내 '다시 보지 않기': 한 번 끄면 계속 유지 */
  if(loc && loc.nhCryPopOff) o.nhCryPopOff = true;
  return o;
}/* 👑🌟 v3.6.47 — 하루 한 번 보너스 선물상자(올클리어 +50P · 생활 루틴 10칸 +30P)를 받은 날을
   서버 사본과 맞춥니다. 라이브 quest_kid_push 화이트리스트에는 없는 키라서 hanjaRound.qa·l10 미러를 쓰고,
   나중에 정식 키(st.questAllClearDate·st.life10Date)가 생기면 그쪽도 받습니다. 더 나중 날짜가 이겨요. */
function bonusDateAdoptServer(st){
  if(!S || typeof S !== "object") return;
  [["questAllClearDate", "qa"], ["life10Date", "l10"]].forEach(function(p){
    var k = p[0], mk = p[1], v = String(S[k] || "");
    if(st && typeof st[k] === "string" && st[k] > v) v = st[k];
    if(st && st.hanjaRound && typeof st.hanjaRound[mk] === "string" && st.hanjaRound[mk] > v) v = st.hanjaRound[mk];
    if(S.hanjaRound && typeof S.hanjaRound[mk] === "string" && S.hanjaRound[mk] > v) v = S.hanjaRound[mk];
    if(v > String(S[k] || "")) S[k] = v;
    if(S.hanjaRound){ if(typeof S.hanjaRound[mk] !== "string" || S.hanjaRound[mk] < v) S.hanjaRound[mk] = v; }
  });
}/* v3.6.29 — id 문자열 배열 합집합(취소 목록 rc 등) */
function unionIdsArr(a, b, cap){
  var out = [], seen = {};
  function put(v){ v = String(v == null ? "" : v).trim(); if(!v || seen[v]) return; seen[v] = 1; out.push(v); }
  (Array.isArray(a) ? a : []).forEach(put);
  (Array.isArray(b) ? b : []).forEach(put);
  if(cap && out.length > cap) out = out.slice(out.length - cap);
  return out;
}/* ♻️ v3.6.69 — 합성 무기 상태 병합(fusLog 우선 · fus 배열은 옛 데이터 호환)
   · 합성 무기별 로그 {id:{o:0|1, t:ms}} — id 별로 t(마지막 변경 시각)가 더 큰 쪽이 이깁니다(분해 o:0 이 되살아나지 않음)
   · fusLog 가 없는 옛 사본/옛 저장값은 fus 배열(또는 ownedFusions)을 보유(o:1, t:0)로 인정 — 어떤 로그든(t>0) 덮어씁니다
   · sides: [{fus?, ownedFusions?, fusLog?}, ...] → {log:{id:{o,t}}, owned:[id...]} (아는 id 만 · WEAPON_FUSIONS 순서) */
function mergeFusState(sides){
  var log = {};
  var known = function(x){ return (typeof WEAPON_FUSIONS !== "undefined") && WEAPON_FUSIONS.some(function(f){ return f.id === x; }); };
  function put(id, o, t){
    id = String(id == null ? "" : id);
    if(!known(id)) return;
    o = o ? 1 : 0;
    t = Number(t); if(!isFinite(t) || t < 0) t = 0; else t = Math.floor(t);
    var cur = log[id];
    if(!cur || t > cur.t || (t === cur.t && o > cur.o)) log[id] = {o: o, t: t};
  }
  (Array.isArray(sides) ? sides : []).forEach(function(sh){
    if(!sh || typeof sh !== "object") return;
    var lg = (sh.fusLog && typeof sh.fusLog === "object" && !Array.isArray(sh.fusLog)) ? sh.fusLog : null;
    if(lg){
      Object.keys(lg).forEach(function(id){
        var v = lg[id];
        if(v && typeof v === "object") put(id, v.o, v.t);
        else put(id, v, 0);
      });
    }
    if(Array.isArray(sh.fus)) sh.fus.forEach(function(id){ put(id, 1, 0); });
    if(Array.isArray(sh.ownedFusions)) sh.ownedFusions.forEach(function(id){ put(id, 1, 0); });
  });
  var owned = [];
  if(typeof WEAPON_FUSIONS !== "undefined"){
    WEAPON_FUSIONS.forEach(function(f){ if(log[f.id] && log[f.id].o === 1) owned.push(f.id); });
  }
  return {log: log, owned: owned};
}/* v3.6.29 — 새 한자 진도(nh) 병합: 글자별 true 는 합집합, 읽은 횟수·완주·잠금은 큰 값 */
function mergeNhObj(a, b){
  if(!a || typeof a !== "object") return (b && typeof b === "object") ? b : a;
  if(!b || typeof b !== "object") return a;
  const o = Object.assign({}, a);
  Object.keys(b).forEach(function(k){
    const bv = b[k], av = o[k];
    if(bv && typeof bv === "object" && !Array.isArray(bv)){
      const t = Object.assign({}, (av && typeof av === "object") ? av : {});
      Object.keys(bv).forEach(function(ch){
        const x = t[ch], y = bv[ch];
        if(typeof x === "number" && typeof y === "number") t[ch] = Math.max(x, y);
        else if(y === true || x === true) t[ch] = true;
        else if(typeof x === "undefined") t[ch] = y;
      });
      o[k] = t;
    }else if(typeof av === "number" && typeof bv === "number"){
      o[k] = Math.max(av, bv);
    }else if(typeof av === "undefined" || av === null || av === false){
      o[k] = bv;
    }
  });
  return o;
}/* v3.6.29 — 축하 선물(wg) 병합: id 별로 하나, 받은(claimedAt)·정리(dismissedAt) 기록은 합집합 */
function mergeWgArr(a, b){
  var out = [], by = {};
  function put(g){
    if(!g || !g.id) return;
    var id = String(g.id), cur = by[id];
    if(!cur){ var c = Object.assign({}, g); by[id] = c; out.push(c); return; }
    if(!cur.claimedAt && g.claimedAt) cur.claimedAt = g.claimedAt;
    if(!cur.dismissedAt && g.dismissedAt) cur.dismissedAt = g.dismissedAt;
    if(!cur.at && g.at) cur.at = g.at;
    if(!cur.amount && g.amount) cur.amount = g.amount;
    if(!cur.m && g.m) cur.m = g.m;
  }
  (Array.isArray(a) ? a : []).forEach(put);
  (Array.isArray(b) ? b : []).forEach(put);
  out.sort(function(x, y){ return (Number(x.m) || 0) - (Number(y.m) || 0); });
  return out;
}/* v3.6.22 — 방금 얻은 포인트 지키기.
   push 가 늦는 사이에 pull/폴링이 옛 서버 사본으로 S.points·S.history 를 덮어 +3P·+15P·선물 +100P 가
   사라지던 문제(2026-12-12 14:32:55 g11000 선물). 서버 내역에 아직 없는 최근(5분) 내역은 남기고,
   그 delta 합계를 포인트·모은 포인트에 다시 더합니다. */
function keepLocalRecentHistory(st){
  if(TEST_MODE || GUEST_MODE) return null;
  if(!st || !Array.isArray(st.history) || !Array.isArray(S.history)) return null;
  var ids = {};
  st.history.forEach(function(h){ if(h && h.id) ids[String(h.id)] = true; });
  var cut = Date.now() - 5 * 60 * 1000, kept = [], add = 0, addEarn = 0;
  S.history.forEach(function(h){
    if(!h || !h.id) return;
    var hid = String(h.id);
    if(ids[hid]) return;                                  /* 서버에 이미 있다 */
    var t = Date.parse(h.at) || 0;
    if(!t || t < cut) return;                             /* 최근 5분 것만 */
    kept.push(h);
  });
  if(!kept.length) return null;
  /* 서버 값으로 되돌린 뒤 이 합계를 다시 더합니다 — 몇 번을 받아도 '서버 + 아직 못 올린 것' 으로 같아요 */
  kept.forEach(function(h){
    var d = Math.round(Number(h.delta) || 0);
    add += d;
    if(d > 0) addEarn += d;
  });
  return {kept:kept, add:add, addEarn:addEarn};
}/* 💌 v3.6.25 — 서버 사본으로 pointRequests 를 통째로 갈아끼우면,
   올리지 못한 이 폰의 신청(방금 누른 생활 타일)이 사라지거나(4→1),
   서버 합집합(_q_union)에 남아 있던 취소 건이 되살아나 숫자가 뛰었습니다(2→4).
   → id 로 합칩니다. 서버(엄마의 승인·답장)가 있으면 그 값이 이기고, 이 폰에만 있는 것은 이어 붙임 */
function mergeReqList(srv, loc){
  var seen = {}, out = [];
  function put(r){
    if(!r || !r.id) return;
    var k = String(r.id);
    if(seen[k]) return;
    seen[k] = 1; out.push(r);
  }
  (Array.isArray(srv) ? srv : []).forEach(put);
  (Array.isArray(loc) ? loc : []).forEach(put);
  out.sort(function(a, b){
    return (Number(b.ts) || Date.parse(b.at) || 0) - (Number(a.ts) || Date.parse(a.at) || 0);
  });
  if(out.length > 200) out.length = 200;
  return out;
}/* 🌿 v3.6.25 — 아이가 취소한 생활 신청 id (늘어나기만 하는 합집합 목록 — 서버도 합집합으로 합칩니다) */
function reqCancelSet(){ return kidUniq(S.reqCancel || []); }/* 🛡️ v3.6.42 — 서버가 마지막으로 확인해 준 미션 clearedAt (id → 문자열) */
function misAckBox(){
  if(!S.misAck || typeof S.misAck !== "object" || Array.isArray(S.misAck)) S.misAck = {};
  return S.misAck;
}function reqCanceled(id, set){ id = String(id || ""); if(!id) return false; return (set || reqCancelSet()).indexOf(id) >= 0; }function reqAddCancel(id){
  id = String(id || ""); if(!id) return;
  var a = reqCancelSet();
  if(a.indexOf(id) < 0){ a.push(id); S.reqCancel = a.slice(-400); }
}function mergeReqCancelServer(st){
  /* v3.6.29 — 취소 목록은 서버 정식 키(reqCancel)와 옛 미러(hanjaRound.rc) 둘 다 받아 합칩니다.
     (지금 라이브 서버는 hanjaRound 안에만 실어 줍니다 — 둘 다 있으면 합집합) */
  var af = [];
  if(st && Array.isArray(st.reqCancel)) af = af.concat(st.reqCancel);
  if(st && st.hanjaRound && Array.isArray(st.hanjaRound.rc)) af = af.concat(st.hanjaRound.rc);
  if(!af.length) return;
  var a = reqCancelSet();
  af.forEach(function(x){ x = String(x || ""); if(x && a.indexOf(x) < 0) a.push(x); });
  if(a.length > 400) a = a.slice(-400);
  S.reqCancel = a;
  try{ if(S.hanjaRound && typeof S.hanjaRound === "object") S.hanjaRound.rc = a; }catch(e){}
}function applyServer(st){
  if(!st || typeof st !== "object") return;
  /* 🎉 v3.6.73 — 서버 사본을 병합하는 동안에는 새 뱃지 팝업·기록을 막습니다 (아래 finally 에서 풀고, 끝에서 기준 시각·서버 bea 를 반영) */
  try{ BDG_QUIET = true; }catch(e){}
  try{
  var keepHist = keepLocalRecentHistory(st);
  if(st.goal) S.goal = Object.assign({title:"🏝️ 오키나와 포인트", target:300}, st.goal);
  if(typeof st.wordPts !== "undefined") S.wordPts = normWordPts(st.wordPts);
  if(typeof st.momNote === "string") S.momNote = String(st.momNote||"").replace(/^💬\s*엄마의 한마디\s*:\s*/,"").trim();
  ["points","earned","redeemed","hp","dayOk","dayNo","dayReview","sound","bgm","day"].forEach(function(k){
    if(typeof st[k] !== "undefined" && st[k] !== null) S[k] = st[k];
  });
  try{ SOUND = (S.sound !== false); if(typeof S.bgm !== "boolean") S.bgm = false; if(typeof renderSndBtn === "function") renderSndBtn(); if(typeof renderBgmBtn === "function") renderBgmBtn(); if(typeof bgmSync === "function") bgmSync(); }catch(e){}   /* 🔊 v3.6.95 · 🎵 v3.6.103 — 서버 사본의 sound·bgm 설정을 효과음·배경음 토글에 반영 */
  /* v3.6.22 — 아직 서버에 못 올린 최근 포인트는 서버 값에 다시 더해 지킵니다 */
  if(keepHist && (keepHist.add || keepHist.addEarn)){
    S.points = Math.max(0, Math.round((Number(S.points) || 0) + keepHist.add));
    if(keepHist.addEarn > 0) S.earned = Math.max(0, Math.round((Number(S.earned) || 0) + keepHist.addEarn));
  }
  /* v3.6.13 — 바퀴·한자 진도는 서버 사본과 '합쳐서' 받습니다(이 폰의 아직 못 올린 진도 보호) */
  if(st.rounds && typeof st.rounds === "object") S.rounds = mergeRounds(S.rounds, st.rounds);
  if(st.hanjaRound && typeof st.hanjaRound === "object") S.hanjaRound = mergeHanjaRound(S.hanjaRound, st.hanjaRound);
  /* 🚀 v3.6.103 — 우주선 격납고(넣기=true) 상태: 서버 정식 키(shipsHidden) 또는 hanjaRound.sh 미러에서 이어받음 */
  if(typeof st.shipsHidden === "boolean") S.shipsHidden = st.shipsHidden;
  else if(st.hanjaRound && typeof st.hanjaRound.sh === "boolean") S.shipsHidden = st.hanjaRound.sh;
  if(S.hanjaRound && typeof S.hanjaRound === "object") S.hanjaRound.sh = !!(S && S.shipsHidden === true);
  /* 👛 v3.6.17 — 축하 선물 수령 기록(hanjaRound.wg)도 서버 사본과 합칩니다
     v3.6.29 — DB 가 정식 키(walletGifts·afRead)로 실어 줘도 받도록 함께 봅니다 */
  if(st.hanjaRound && Array.isArray(st.hanjaRound.wg)) walletMergeServer(st.hanjaRound.wg);
  if(Array.isArray(st.walletGifts)) walletMergeServer(st.walletGifts);
  /* ⌨️ v3.6.38 — 타자 연습 기록은 더 큰 값만 이어받습니다 */
  if(st.hanjaRound && st.hanjaRound.ty) typingAdoptServer(st.hanjaRound.ty);
  if(st.typing) typingAdoptServer(st.typing);
  if(st.afRead && typeof st.afRead === "object" && st.afRead.day){
    var _ar = (S.afRead && typeof S.afRead === "object") ? S.afRead : null;
    if(!_ar || affirmNewer(st.afRead, _ar))
      S.afRead = {day: String(st.afRead.day).slice(0, 10), at: st.afRead.at || "", txt: st.afRead.txt || ""};
  }
  if(Array.isArray(st.history)){
    var merged = st.history.slice();
    if(keepHist && keepHist.kept.length){
      var have = {};
      merged.forEach(function(h){ if(h && h.id) have[String(h.id)] = true; });
      keepHist.kept.forEach(function(h){ if(h && !have[String(h.id)]) merged.push(h); });
    }
    S.history = merged.sort(function(a,b){ return String(b.at||"").localeCompare(String(a.at||"")); });
  }
  if(Array.isArray(st.pointRequests)) S.pointRequests = mergeReqList(st.pointRequests, S.pointRequests);
  if(Array.isArray(st.appeals)) S.appeals = st.appeals;
  /* 🌿 v3.6.25 — 아이가 취소한 생활 신청 id · 💬 오늘의 한 마디 읽음 기록을 서버 사본과 합쳐 이어받습니다 */
  mergeReqCancelServer(st);
  affirmAdoptServer();
  bonusDateAdoptServer(st);      /* 👑🌟 v3.6.47 — 보너스 선물상자 받은 날을 서버 사본과 합침 */
  crystalGiftAdoptServer(st);    /* 💎 v3.6.57 — 상자 보너스 수정 키(hanjaRound.cg)도 합집합으로 이어받음 */
  try{ if(typeof shopAdoptServer === "function") shopAdoptServer(st); }catch(e){}   /* 🖼️ v3.6.65 상점 로비 배경 합집합·장착 이어받기 */
  try{ if(typeof badgeAdoptServer === "function") badgeAdoptServer(st); }catch(e){}   /* 🎉 v3.6.73 뱃지 해금 시각(hanjaRound.bea) 이어받기 */
  try{ if(st.hanjaRound && st.hanjaRound.eq) equipAdopt(st.hanjaRound.eq); }catch(e){}   /* ⚔️ v3.6.49 장착 무기·오라 */
  if(Array.isArray(st.words) && st.words.length){
    /* v3.6.10 — 단어 목록은 서버(엄마 다이어리)가 기준입니다. 엄마가 묶음을 지우면 이 기기에서도 사라져요.
       다만 코드로만 넣은 새 유닛(deck 표)은 서버 단어 목록에 아직 없어서 서버 사본으로 갈아끼울 때
       통째로 사라집니다. 그 단어만 이 기기 사본에서 이어 붙이고,
       기존 단어(UNIT 7 · Unit 04-1 · Alaska · Race)의 학습 진도(wroteAt·spokeAt·doneAt)는 서버 값 그대로 둡니다.
       🔧 v3.6.48 — 엄마가 지운 묶음·단어(goal.delUnits · goal.delWords)는 되살리지 않고 S.words 에서도 즉시 뺍니다.
       서버 words 가 비어 있지 않으면 서버에 없는 내장 유닛은 엄마가 삭제한 것 — keep 에서 절대 되살리지 않습니다
       (v3.6.44 Alaska · Race 만 서버에 아직 없을 때 이어 붙임 · 최초 오프라인·신규 기기 기본값만).
       Unit 03-1 · 03-2 · 04-2(RP_UNIT03_1·03_2·04_2)는 기본 목록에서 삭제한 자료라 서버에 남아 있어도 걸러 냅니다. */
    const tomb = deckTomb(S);
    const keep = (S.words || []).filter(function(w){
      if(!w || !w.deck) return false;
      if(deckDeleted(w, tomb)) return false;
      if(deckUnitRetired(w)) return false;
      if(w.deck === "3.6.10") return false;      /* 옛 Unit 03-1 · 03-2 표 — 되살리지 않음 */
      return true;                               /* 3.6.44 Alaska · Race — 서버에 아직 없을 때만 이어 붙임(톰스톤이면 위에서 제외) */
    });
    /* v3.6.13 — 아직 서버로 못 보낸 이 폰의 학습 진도가 서버 사본에 덮이지 않게,
       같은 id 단어의 진도는 '더 최근/더 큰' 값을 남깁니다(엄마가 정한 글자·묶음·숨김은 서버 값 그대로). */
    const prev = {};
    const prevKey = {};
    (S.words || []).forEach(function(w){
      if(!w || !w.w) return;
      if(w.id && !prev[w.id]) prev[w.id] = w;
      const k2 = normWord(w.w) + "|" + (w.book || "pathways");
      if(!prevKey[k2]) prevKey[k2] = w;
    });
    S.words = st.words.map(function(w){
      /* v3.6.29 — 서버 단어 id 와 이 폰의 id 가 다를 수 있습니다(다이어리에서 같은 단어를 새로 넣은 경우).
         id 로 못 찾으면 단어·책으로 짝을 찾아 진도를 이어받습니다 — 서버 id 를 쓰게 되어 다음 push 도 맞습니다. */
      let p = (w && w.id) ? prev[w.id] : null;
      if(!p && w && w.w) p = prevKey[normWord(w.w) + "|" + (w.book || "pathways")] || null;
      if(!p) return w;
      const o = Object.assign({}, w);
      let newer = false;
      ["doneAt","spokeAt","wroteAt","rpSpokeAt"].forEach(function(k){
        if(p[k] && (!o[k] || String(p[k]) > String(o[k]))){ o[k] = p[k]; if(k === "doneAt") newer = true; }
      });
      ["speakCount","writeCount","rpSpeakCount"].forEach(function(k){
        if((Number(p[k]) || 0) > (Number(o[k]) || 0)) o[k] = Number(p[k]) || 0;
      });
      if(newer && typeof p.boss !== "undefined") o.boss = p.boss;
      return o;
    });
    if(keep.length){
      const have = {};
      S.words.forEach(function(w){ have[normWord(w.w) + "|" + w.book] = true; });
      keep.forEach(function(w){
        if(!have[normWord(w.w) + "|" + w.book]) S.words.push(w);
      });
    }
    /* 🔧 v3.6.48 — 서버 사본에 아직 남아 있어도 톰스톤(엄마가 지운 것)과 삭제한 옛 자료(Unit 03-1·03-2·04-2)는 즉시 S.words 에서 제거 */
    if(S.words.length){
      S.words = S.words.filter(function(w){ return !deckDeleted(w, tomb) && !deckUnitRetired(w); });
    }
    attachRpHints(S.words);              /* v3.6.44 — 서버 단어에도 Alaska·Race 한글 힌트를 붙여 둡니다 */
  } else if(Array.isArray(st.words)){
    /* 서버 단어장이 비어 있으면 이 기기 기본값을 유지 — 다만 지운 것(톰스톤)·삭제한 옛 자료는 빼 둔다 */
    const tomb0 = deckTomb(S);
    if(Array.isArray(S.words)){
      S.words = S.words.filter(function(w){ return !deckDeleted(w, tomb0) && !deckUnitRetired(w); });
    }
  }
  if(Array.isArray(st.missions)){
    S.missions = mergeMissionPending(st.missions);   /* 빈 목록도 서버(엄마) 값 그대로 — 다이어리와 1:1 */
    /* 🛡️ v3.6.42 — 서버가 준 clearedAt 을 '확인값'으로 적어 둡니다. 다음 push 는 이 값과 달라진 미션만 clearedAt 을 올려요 */
    var _ack = misAckBox();
    S.missions.forEach(function(m){ if(m && m.id) _ack[String(m.id)] = String(m.clearedAt || ""); });
  }
  /* ☁️ 확인·숨김 기록 — 서버 값을 받고, 이 폰에만 있던 것은 합쳐서 다시 올립니다 (v3.4.5) */
  if(st.kidSeen && typeof st.kidSeen === "object"){
    var ks = kidSeenBox();
    ks.mom = kidArr(st.kidSeen.mom); ks.req = kidArr(st.kidSeen.req);
    MOM_SEEN_CACHE = null;
  }
  if(st.kidHide && typeof st.kidHide === "object"){
    var kh = kidHideBox();
    kh.req = kidArr(st.kidHide.req); kh.hist = kidArr(st.kidHide.hist);
  }
  /* v3.5 — 🌱 새 한자 진도는 서버 값과 이 폰 값을 합칩니다(외운 글자는 '다시 볼'에서 빠짐) */
  if(S.hanjaRound && S.hanjaRound.nh && typeof S.hanjaRound.nh === "object") nhMergeServer(S.hanjaRound.nh);
  if(st.newHanja && typeof st.newHanja === "object") nhMergeServer(st.newHanja);
  applyApprovedAppeals();               /* v3.6.15·v3.6.22 — 엄마가 승인한 항의는 그 문제를 통과로 */
  if(typeof S.points !== "number" || isNaN(S.points)) S.points = 0;
  /* 🎉 v3.6.73 — 서버 사본에서 새로 해금된 것으로 보이는 뱃지도 기록이 없으면 '이미 갖고 있던 뱃지'로 기준 시각을 채웁니다 (팝업·반짝임 없음)
     checkWalletMilestones(true) 가 renderHome() 을 부를 수 있어 그 전에 채웁니다 */
  try{ if(typeof badgeBaseline === "function") badgeBaseline(); }catch(e){}
  checkWalletMilestones(true);          /* 👛 v3.6.17 — 서버에서 포인트가 올라왔으면 새 축하 선물 (v3.6.29 — 연쇄 저장 없이) */
  try{ localStorage.setItem(LS_KEY, JSON.stringify(S)); }catch(e){}
  kidSeenMergeLocal();
  updateSyncLine();
  }finally{ try{ BDG_QUIET = false; }catch(e){} }
}/* ⏳ 미션 완료는 엄마 확인 전까지 pendingAt 으로 남고, quest_kid_push 가 이 값을 서버에 저장합니다.
   엄마 확인(clearedAt)이 **같은 날(또는 그 뒤)** 로 내려오면 대기 상태는 끝난 것이므로 pendingAt 을 지웁니다.
   어제·옛날 clearedAt 만 있는 미션(오늘 다시 도전해 ⏳ 를 누른 경우)은 서버가 준 pendingAt 을 그대로 둡니다. */
function mergeMissionPending(list){
  return (list || []).map(function(m){
    if(!m) return m;
    var pa = m.pendingAt ? String(m.pendingAt).slice(0,10) : "";
    if(!pa){                                  /* 서버가 비우면(엄마가 ↩️ 다시 하기) 바로 풀립니다 */
      m.pendingAt = null; m.pendingTs = null;
      return m;
    }
    var cl = m.clearedAt ? dayOfTs(m.clearedAt) : "";
    if(cl && cl >= pa){ m.pendingAt = null; m.pendingTs = null; }
    /* pendingTs · rejectedAt 은 서버(다이어리) 값 그대로 둡니다 */
    return m;
  });
}function updateSyncLine(){
  var el = $("#rqSync");
  if(!el) return;
  if(TEST_MODE){ el.classList.remove("on"); el.textContent = "🧪 테스트 모드 — 여기서 한 기록은 엄마 폰·서버로 가지 않아요"; return; }
  if(GUEST_MODE){ el.classList.remove("on"); el.textContent = "👀 구경 모드 — 여기서 한 기록은 실제 기록에 저장되지 않아요"; return; }
  if(SYNC.ok){ el.classList.add("on"); el.textContent = "☁️ 엄마 폰과 연결됨"; }
  else { el.classList.remove("on"); el.textContent = "📴 지금은 오프라인 — 나중에 자동으로 맞춰져요"; }
}function syncSoon(){
  if(TEST_MODE || GUEST_MODE) return;                    /* 🧪 테스트·👀 구경 모드 — 서버 저장 예약 없음 */
  if(SYNC.timer) clearTimeout(SYNC.timer);
  SYNC.timer = setTimeout(function(){ SYNC.timer = null; syncPush(); }, 1400);
}/* ⏳ 미션 완료는 엄마 확인 전까지 pendingAt 으로 남고, quest_kid_push 가 이 값을 서버에 저장합니다.
   #165 — '✅ 클리어(clearedAt)' 는 엄마(다이어리)만 정합니다. 아이 폰에 남은 옛 clearedAt 이
   올라가면 엄마의 ‘↩️ 확인 취소’·‘🔄 완료 리셋’이 되돌려지므로, 보내는 사본에서만 뻬고 보냅니다.
   (quest_kid_push 는 clearedAt 값이 없으면 서버에 저장된 값을 그대로 둡니다) */
/* 🛡️ v3.6.42 — 미션도 아이가 '완료!'를 누르면 바로 클리어(clearedAt)되고, 길게 눌러 취소하면 clearedAt 을 '빈 문자열'로 비웁니다.
   서버(quest_kid_push)는 미션이 "clearedAt" 키를 보내면 그 값을 그대로 덮습니다(빈 문자열이면 클리어 해제).
   다만 늘 보내면 엄마가 다이어리에서 누른 '↩ 취소·🔄 완료 리셋'을 이 폰의 옛 값이 다시 덮으므로,
   **서버가 마지막으로 확인해 준 값(S.misAck[id])과 달라진 미션만** 실어 보냅니다. */
function pushPayload(){
  var out = S;
  try{
    var ms = Array.isArray(S.missions) ? S.missions : null;
    if(ms){
      out = {};
      for(var k in S) if(Object.prototype.hasOwnProperty.call(S, k) && k !== 'missions') out[k] = S[k];
      var ack = (S.misAck && typeof S.misAck === 'object' && !Array.isArray(S.misAck)) ? S.misAck : {};
      out.missions = ms.map(function(m){
        if(!m) return m;
        var c = {};
        for(var kk in m) if(Object.prototype.hasOwnProperty.call(m, kk) && kk !== 'clearedAt') c[kk] = m[kk];
        var id = String(m.id || '');
        var cur = String(m.clearedAt || '');
        var seen = String(ack[id] || '');
        if(cur !== seen) c.clearedAt = cur;   /* 바뀐 것만 ('' = 완료 취소) — 서버가 받아 준 뒤 ack 가 따라갑니다 */
        return c;
      });
    }
  }catch(e){ out = S; }
  return out;
}function syncPush(){
  if(TEST_MODE || GUEST_MODE) return Promise.resolve();   /* 🧪 테스트·👀 구경 모드 — quest_kid_push 0건 */
  if(SYNC.busy){ SYNC.again = true; return Promise.resolve(); }
  SYNC.busy = true;
  var savesAtStart = SYNC.saves || 0;
  return sbRpc("quest_kid_push", {p_token:Q_TOKEN, p_state:pushPayload()}).then(function(r){
    SYNC.ok = true;
    if(r && r.rev != null) SYNC.rev = r.rev;
    SYNC.at = Date.now();
    /* v3.6.30 — 올리는 사이에 새로 저장했거나(saves 가 늘었다) 뒤따르는 올리기가 예약돼 있으면(again),
       이 응답에 실린 서버 사본은 이미 **옛 상태**입니다. 예전에는 그 옛 사본을 그대로 applyServer 해서
       방금 누른 미션의 pendingAt·pendingTs 를 지웠고(화면은 초록 ⏳ 그대로 → 누르면 "취소할 확인 신청이 없어!"),
       ✅ 직후 ↩️ 를 누르면 취소가 되살아났습니다. 이제는 옛 사본을 버리고, 예약된 다음 올리기가
       최신 상태를 올린 뒤 돌아온 응답으로 맞춥니다(applyServer 를 거르므로 dirty 도 그대로 둡니다). */
    var newerSaved = ((SYNC.saves || 0) !== savesAtStart) || SYNC.again;
    if(r && r.state && !newerSaved) applyServer(r.state);
    /* v3.6.22 — 올리는 사이에 새로 저장한 게 없을 때만 dirty 를 내립니다 */
    if((SYNC.saves || 0) === savesAtStart) SYNC.dirty = false;
  }).catch(function(e){
    SYNC.ok = false; SYNC.err = (e && e.message) || "offline";
    updateSyncLine();
  }).then(function(){
    SYNC.busy = false;
    if(SYNC.again){ SYNC.again = false; return syncPush(); }
  });
}function syncRefreshUI(){
  renderGauge(); renderHome();
  /* ♻️ v3.6.69 — 다른 기기에서 합성/분해를 이어받았을 때 열려 있는 무기고·합성·상점 모달도 바로 갱신
     🎉 v3.6.73 — 뱃지 도감도 열려 있으면 다시 그려 24시간 반짝임·해금을 맞춤 */
  try{ if(typeof renderArmory==='function') renderArmory(); if(typeof renderFusion==='function') renderFusion(); if(typeof renderShop==='function') renderShop();
       if(typeof renderBadges==='function' && document.getElementById('badgePop') && !document.getElementById('badgePop').hidden) renderBadges(); }catch(e){}
  if(VIEW === "path") renderWordPane("pathways");
  if(VIEW === "rp") renderWordPane("reading_planet");
  if(VIEW === "hanja") renderHanja();
  if(VIEW === "missions") renderMissions();
  if(VIEW === "request") renderRequestPane();
}function syncPull(){
  if(TEST_MODE || GUEST_MODE) return Promise.resolve();
  /* v3.6.22 — 올리지 못한 포인트·기록이 있으면 받아오지 않습니다(덮어쓰면 방금 얻은 포인트가 증발).
     대신 먼저 올립니다. */
  if(SYNC.dirty || SYNC.timer || SYNC.busy){ if(!SYNC.busy) syncPush(); return Promise.resolve(); }
  return sbRpc("quest_kid_get", {p_token:Q_TOKEN}).then(function(r){
    if(!r) return;
    if(r.rev != null && r.rev !== SYNC.rev){
      SYNC.rev = r.rev;
      if(r.state){ applyServer(r.state); syncRefreshUI(); }
    }
    SYNC.ok = true; updateSyncLine();
  }).catch(function(){ SYNC.ok = false; updateSyncLine(); });
}function syncPoll(){
  if(TEST_MODE || GUEST_MODE) return;
  if(document.hidden || SYNC.busy) return;
  if(SYNC.dirty || SYNC.timer){ syncPush(); return; }      /* v3.6.22 — 먼저 올리고 나서 받아온다 */
  sbRpc("quest_kid_ver", {p_token:Q_TOKEN}).then(function(r){
    if(!r) return;
    if(r.rev != null && r.rev !== SYNC.rev) syncPull();
  }).catch(function(){});
}/* v3.5 — 부팅 때 🌱 새 한자 진도만 먼저 받아 옵니다.
   새 기기(빈 저장소)가 먼저 push 하면 서버의 hanjaRound(아이 값 우선)가 빈 값으로 덮여
   도감이 사라질 수 있어서, push 전에 서버 사본을 합칩니다. 다른 항목은 건드리지 않습니다. */
function nhBootPull(){
  return sbRpc("quest_kid_get", {p_token:Q_TOKEN}).then(function(r){
    var st = (r && r.state) || null;
    if(!st) return null;
    if(NH_RESET360){
      /* v3.6.0 1회 초기화 부팅 — 서버에 남아 있던 옛 테스트 진도(nh)는 합치지 않고,
         이 기기의 빈 값으로 서버를 덮어씁니다(다음 push 가 hanjaRound.nh 를 통째로 저장). */
    }else{
      if(st.newHanja && typeof st.newHanja === "object") nhMergeServer(st.newHanja);
      if(st.hanjaRound && st.hanjaRound.nh && typeof st.hanjaRound.nh === "object") nhMergeServer(st.hanjaRound.nh);
    }
    /* v3.6 — 진행이 하나도 없는 기기(새 폰·저장소를 지운 폰)가 기본값을 push 해
       서버의 바퀴·한자 복습 진도를 덮지 않게, 이 기기에 진행이 없으면 서버 사본을 이어받습니다.
       (초기화 부팅에서도 nh 만 비우고 복습 진도는 살립니다) */
    try{ nhAdoptServerProgress(st); }catch(e){}
    /* 👛 v3.6.17 — 새 폰에서도 이미 받은 축하 선물이 다시 생기지 않게 서버 사본을 먼저 합칩니다 */
    if(st.hanjaRound && Array.isArray(st.hanjaRound.wg)) walletMergeServer(st.hanjaRound.wg);
    /* 🌿💬 v3.6.25 — 새 폰이 먼저 push 해 서버의 취소 목록(hanjaRound.rc)·읽음(af)을 지우지 않게,
       무덤돌과 오늘의 한 마디 읽음 기록도 먼저 이어받습니다 */
    try{ mergeReqCancelServer(st); affirmAdoptServer(); }catch(e){}
    try{ bonusDateAdoptServer(st); }catch(e){}      /* 👑🌟 v3.6.47 — 보너스 선물상자 받은 날 */
    try{ crystalGiftAdoptServer(st); }catch(e){}    /* 💎 v3.6.57 — 상자 보너스 수정 키 */
    try{ if(typeof shopAdoptServer === "function") shopAdoptServer(st); }catch(e){}   /* 🖼️ v3.6.65 상점 로비 배경 합집합·장착 이어받기 */
    try{ if(typeof badgeAdoptServer === "function") badgeAdoptServer(st); }catch(e){}   /* 🎉 v3.6.73 뱃지 해금 시각 */
    try{ if(typeof badgeBaseline === "function") badgeBaseline(); }catch(e){}   /* 🎉 v3.6.73 기록 없는 옛 뱃지는 기준 시각으로 */
    try{ if(st.hanjaRound && st.hanjaRound.eq) equipAdopt(st.hanjaRound.eq); }catch(e){}   /* ⚔️ v3.6.49 장착 무기·오라 */
    /* 💬 v3.6.29 — 오늘의 한 마디 읽음(hanjaRound.af)도 부팅 때 이어받습니다(새 폰·저장소를 지운 폰) */
    try{
      if(st.hanjaRound && st.hanjaRound.af && typeof st.hanjaRound.af === "object" && st.hanjaRound.af.day){
        var _af0 = (S.afRead && S.afRead.day) ? S.afRead : null;
        if(!_af0 || affirmNewer(st.hanjaRound.af, _af0))
          S.afRead = {day:String(st.hanjaRound.af.day).slice(0,10), at:st.hanjaRound.af.at||"", txt:st.hanjaRound.af.txt||""};
      }
    }catch(e){}
    /* 이어서 push 할 때 서버 사본(hanjaRound.nh·wg·af·rc)이 빈 값으로 덮이지 않게 미러를 다시 채웁니다 */
    try{ mirrorExtras(); }catch(e){}
    return st;
  }).catch(function(){ return null; });
}function nhRoundsHasProgress(R){
  if(!R || typeof R !== "object") return false;
  var n = 0;
  Object.keys(R).forEach(function(k){
    var sc = R[k] || {};
    n += Object.keys(sc.done || {}).length || 0;
    if((Number(sc.round) || 1) > 1) n += 1;   /* 🔁 v3.6.122 — 새 한 판으로 리셋한 바퀴 수(round>1)도 진도로 쳐서 서버 옛 사본으로 덮이지 않게 */
    if(k !== "paths" && k !== "pathways" && k !== "reading_planet") n += 1;
  });
  return n > 0;
}function nhAdoptServerProgress(st){
  if(!st) return;
  /* ① 바퀴(Pathways·Reading Planet) — 이 기기에 진행이 없을 때만 서버 사본을 씁니다 */
  if(!nhRoundsHasProgress(S.rounds) && nhRoundsHasProgress(st.rounds)) S.rounds = st.rounds;
  /* ② 한자 복습 진도 — done·write 가 비어 있을 때만 서버 사본을 씁니다(nh 는 이 기기 값 유지) */
  var hr = S.hanjaRound || {}, shr = st.hanjaRound || {};
  var lhd = Object.keys(hr.done || {}).length, lhw = Object.keys((hr.write || {}).done || {}).length;
  var shd = Object.keys(shr.done || {}).length, shw = Object.keys((shr.write || {}).done || {}).length;
  if(lhd === 0 && lhw === 0 && (shd > 0 || shw > 0)){
    /* v3.6.29 — 다시 만들 때 서버 hanjaRound 에만 있던 wg(선물)·af(읽음)·rc(취소)를 떨어뜨리면
       곷 이어지는 push 가 그 값을 서버에서 지웁니다. 서버에 있던 값을 그대로 들고 갑니다. */
    const nhKeep = (S.newHanja || hr.nh || {});
    S.hanjaRound = {round: shr.round || 1, done: shr.done || {},
                    write: shr.write || {round:1, done:{}},
                    nh: nhKeep};
    if(typeof shr.wg !== "undefined") S.hanjaRound.wg = shr.wg;
    if(typeof shr.af !== "undefined") S.hanjaRound.af = shr.af;
    if(typeof shr.rc !== "undefined") S.hanjaRound.rc = shr.rc;
    if(typeof shr.qa !== "undefined") S.hanjaRound.qa = shr.qa;      /* 👑 v3.6.47 올클리어 상자 받은 날 */
    if(typeof shr.l10 !== "undefined") S.hanjaRound.l10 = shr.l10;   /* 🌟 v3.6.47 생활 루틴 10칸 상자 받은 날 */
    if(typeof shr.eq !== "undefined") S.hanjaRound.eq = shr.eq;      /* ⚔️ v3.6.49 장착 무기·오라 */
    if(Array.isArray(shr.cg)) S.hanjaRound.cg = shr.cg.slice();       /* 💎 v3.6.57 상자 보너스 수정 키 */
    if(shr.shop && typeof shr.shop === "object") S.hanjaRound.shop = shr.shop;   /* 🖼️ v3.6.65 상점 로비 배경 */
    if(shr.bea && typeof shr.bea === "object") S.hanjaRound.bea = shr.bea;   /* 🎉 v3.6.73 뱃지 해금 시각 */
    if(typeof shr.bsn !== "undefined") S.hanjaRound.bsn = Number(shr.bsn) || 0;   /* 🎉 v3.6.83 뱃지 NEW 확인 시각 */
    if(hr.nhCryPopOff || shr.nhCryPopOff) S.hanjaRound.nhCryPopOff = true;   /* 🌱 v3.6.86 */
  }
  /* ③ 복습 hp 기록 */
  if((!S.hp || !Object.keys(S.hp).length) && st.hp && Object.keys(st.hp).length) S.hp = st.hp;
}function syncBoot(){
  applyApprovedAppeals();               /* v3.6.15·v3.6.22 — 이 기기에 이미 들어와 있는 승인 건도 한 번 반영 */
  /* 🧪 테스트 모드 — 여긴 서버로 보내지 않고, 연결 문구만 테스트 모드로 바꿔 둡니다 */
  if(TEST_MODE || GUEST_MODE){ updateSyncLine(); return; }
  /* v3.6.0 — 2026-12-09 테스트 잔재를 이 기기에서 딱 한 번 비우고, 그 뒤에 서버 사본을 받아 옵니다 */
  nhLocalReset360();
  nhLocalResetSet8();                   /* v3.6.22 — 8세트(勇 用 運 音 飲) 진도만 한 번 비우기 */
  /* v3.6.29 — 부팅은 '읽기 1번 + 올리기 1번' 이면 충분합니다.
     예전에는 nhBootPull → syncPush → applyServer 안의 checkWalletMilestones 가 save() 를 불러
     1.4초 뒤 push 가 또 걸렸습니다(부팅 한 번에 저장 2~3회). 이제 서버 사본을 받아들이는 동안
     선물 계산은 조용히(quiet) 로컬에만 적고, 마지막에 화면을 한 번만 다시 그립니다. */
  SYNC.boot = true;
  /* 부팅 직전에 쌓인 저장 예약(save→syncSoon)은 아래 push 가 그대로 실어 보내므로 지웁니다
     (예약대로 두면 1.4초 뒤 같은 상태를 한 번 더 올립니다) */
  if(SYNC.timer){ clearTimeout(SYNC.timer); SYNC.timer = null; }
  nhBootPull().then(function(){
    return syncPush();
  }).then(function(){
    SYNC.boot = false;
    syncRefreshUI();
  }, function(){
    SYNC.boot = false;
    syncRefreshUI();
  });
  setInterval(syncPoll, 45000);
  document.addEventListener("visibilitychange", function(){ if(!document.hidden) syncPull(); });
  window.addEventListener("online", function(){ syncPush(); });
}/* ══════════ 💌 엄마 승인 → 그 문제는 '통과' (v3.6.15 한자 · v3.6.22 모든 항의 · 류류님)
   "한자 '이' 제기한 거 있잖아. 그거는 내가 확인을 해주면 3포인트 인정만 되고, 통과가 안 되더라고. 통과하는 것도 해줘." (v3.6.15)
   "영어도 그렇고~~ 모든거 항의하고 오케이나면 통과로 해줘 ㄹㅎ" (2026-12-12 · v3.6.22)
   엄마가 다이어리 💌 편지함·🛡️ 항의에서 승인(status:"ok")하면 포인트만 들어오고 그 문제는 계속
   미통과로 남았습니다. 서버 사본을 받을 때(applyServer) 승인 건을 찾아 그 문제를 통과로 바꿔 줍니다.
   · [이의제기·한자]·[이의제기·새한자]·[이의제기·새한자읽기] — 그 글자를 통과로 (v3.6.15)
   · [이의제기·Pathways] <단어>  — Pathways 말하기 통과(spokeAt·doneAt·speakCount + 바퀴 표시)
   · [이의제기·Reading]  <단어>  — Reading Planet 쓰기/말하기 통과 (접수한 포인트가 5P보다 크면 쓰기)
   · 🛡️ 항의하기(S.appeals) 승인 — 그 Pathways 단어 말하기 통과 ("app:" + id 로 구분)
   · 한 번 반영한 신청 id 는 S.appliedReqIds 에 남겨 두 번 처리하지 않고,
     나중에 🔄 세트 리셋으로 진도를 지워도 옛 승인 기록 때문에 다시 살아나지 않습니다.
   · 포인트는 이미 엄마가 줬으니 여기서 addPoints 는 하지 않습니다(paid 만 찍음).
   · 바뀐 진도는 save() 로 이 폰에 남기고, 서버에도 올립니다(syncPush). */
function appliedReqBox(){
  if(!S.appliedReqIds || typeof S.appliedReqIds !== "object" || Array.isArray(S.appliedReqIds)) S.appliedReqIds = {};
  return S.appliedReqIds;
}/* ── 단어 찾기 (memo 에 적힌 단어 이름 → 이 폰의 단어) ── */
function pathWordByText(t){
  var n = normWord(t);
  if(!n) return null;
  var list = S.words || [], any = null;
  for(var i=0;i<list.length;i++){
    var w = list[i];
    if(!w || normWord(w.w) !== n) continue;
    if((w.book || "pathways") === "pathways") return w;
    if(!any) any = w;
  }
  return any;
}function rpWordByText(t){
  var n = normWord(t);
  if(!n) return null;
  var list = S.words || [];
  for(var i=0;i<list.length;i++){
    var w = list[i];
    if(w && w.book === "reading_planet" && normWord(w.w) === n) return w;
  }
  return null;
}/* ── 그 단어가 속한 Pathways 도전 범위 키 전부 (묶음·전체 × 세트) ──
   pathScope() 의 key 와 같은 꼴: (묶음이름|ALL) + "|" + (all|A|B) */
function pathRoundKeysFor(id){
  var out = [], all = bookWords("pathways"), units = unitsOf("pathways");
  function add(f){
    var base = (f === "all") ? all : all.filter(function(x){ return (x.unit || "") === f; });
    var idx = -1;
    for(var i=0;i<base.length;i++){ if(base[i].id === id){ idx = i; break; } }
    if(idx < 0) return;
    var pre = (f === "all" ? "ALL" : f) + "|";
    if(out.indexOf(pre + "all") < 0) out.push(pre + "all");
    if(base.length > 10){
      var sk = pre + (idx < 10 ? "A" : "B");
      if(out.indexOf(sk) < 0) out.push(sk);
    }
  }
  add("all");
  units.forEach(add);
  return out;
}/* ── 그 단어가 속한 Reading Planet 유닛 키 (rpScope() 의 key: 유닛 이름 또는 ALL) ── */
function rpRoundKeysFor(id){
  var out = [], all = bookWords("reading_planet"), units = unitsOf("reading_planet");
  function add(f){
    var base = (f === "all") ? all : all.filter(function(x){ return (x.unit || "") === f; });
    var hit = false;
    for(var i=0;i<base.length;i++){ if(base[i].id === id){ hit = true; break; } }
    if(!hit) return;
    var k = (f === "all" ? "ALL" : f);
    if(out.indexOf(k) < 0) out.push(k);
  }
  add("all");
  units.forEach(add);
  return out;
}function rpRoundByKey(key){
  var all = bookWords("reading_planet");
  var base = (key === "ALL") ? all : all.filter(function(x){ return (x.unit || "") === key; });
  return rpRoundFor({key:key, base:base});
}/* ── Pathways 그 단어 = 통과 (passSpeak() 과 같은 진도) ── */
function passPathwaysWord(text, pts){
  var w = pathWordByText(text);
  if(!w) return false;
  var now = new Date().toISOString();
  if(!w.spokeAt) w.spokeAt = now;
  w.doneAt = w.doneAt || now;
  w.speakCount = (Number(w.speakCount) || 0) + 1;
  pathRoundKeysFor(w.id).forEach(function(k){ roundMark(w.id, k); });
  /* 지금 그 단어의 말하기 창이 틀린 채로 열려 있으면 통과 화면으로 바꿔 준다 */
  try{
    var ph = String(SPK.phase || "");
    if(SPK && SPK.word && String(SPK.word.id) === String(w.id) && (ph === "fail" || ph === "out" || ph === "seen")){
      if(SPK.roundKey) roundMark(w.id, SPK.roundKey);
      SPK.word = w;
      SPK.phase = "pass";
      SPK.award = Math.max(0, Math.round(Number(pts) || 0));
      SPK.byMom = true;
      SPK.aplSent = true;
      if($("#speak") && !$("#speak").hidden) renderSpeak();
    }
  }catch(e){}
  return true;
}/* ── Reading Planet 그 단어 = 통과 (rpCheck()·rpVoicePass() 와 같은 진도) ── */
function passReadingWord(text, want, pts){
  var w = rpWordByText(text);
  if(!w) return false;
  var now = new Date().toISOString();
  var write = (Number(want) || 0) > 5;          /* 쓰기 rpPts()=20P · 말하기 rpSayPts()=5P */
  if(write){
    if(!w.wroteAt) w.wroteAt = now;
    w.writeCount = (Number(w.writeCount) || 0) + 1;
    w.doneAt = w.doneAt || w.wroteAt;
  }else{
    if(!w.rpSpokeAt) w.rpSpokeAt = now;
    w.rpSpeakCount = (Number(w.rpSpeakCount) || 0) + 1;
    if(!w.spokeAt) w.spokeAt = now;             /* 다이어리·서버는 spokeAt·speakCount 를 봅니다 */
    w.speakCount = (Number(w.speakCount) || 0) + 1;
    w.doneAt = w.doneAt || now;
  }
  w.boss = false;
  rpRoundKeysFor(w.id).forEach(function(k){ rpRoundByKey(k).done[w.id] = true; });
  /* 지금 그 카드가 틀린 채로 열려 있으면 '정답'으로 */
  try{
    if(ST && String(ST.book) === "reading_planet" && ST.pin && String(ST.pin.id) === String(w.id) && !ST.pin.ok){
      ST.pin = {id:w.id, ok:true, byMom:true, pts:Math.max(0, Math.round(Number(pts) || 0))};
      ST.q++;
      if(VIEW === "rp") renderWordPane("reading_planet");
    }
  }catch(e){}
  return true;
}function applyApprovedAppeals(){
  var reqs = Array.isArray(S.pointRequests) ? S.pointRequests : [];
  var box = appliedReqBox(), changed = false;
  reqs.forEach(function(r){
    if(!r || String(r.status) !== "ok") return;
    var id = String(r.id || "");
    if(!id || box[id]) return;
    var memo = String(r.memo || "");
    var m = /^\[이의제기·(한자|새한자|새한자읽기)\]\s*(\S)/.exec(memo);
    var mp = /^\[이의제기·Pathways\]\s*([\s\S]+?)\s*·/.exec(memo);
    var mr = /^\[이의제기·Reading\]\s*([\s\S]+?)\s*·/.exec(memo);
    if(!m && !mp && !mr) return;                    /* 우리가 보낸 항의가 아니면 그대로 */
    box[id] = true;
    changed = true;
    var pts = Number(r.award) || Number(r.want) || 0;
    if(m){ applyApprovedHanjaOne(r, m[1], m[2]); return; }
    if(mp){ passPathwaysWord(mp[1], pts); return; }
    passReadingWord(mr[1], Number(r.want) || 0, pts);
  });
  /* 🛡️ 항의하기(S.appeals) 승인 — 그 Pathways 단어를 말하기 통과로 */
  var aps = Array.isArray(S.appeals) ? S.appeals : [];
  aps.forEach(function(a){
    if(!a || String(a.status) !== "ok") return;
    var aid = String(a.id || "");
    if(!aid || box["app:" + aid]) return;
    var nm = String(a.word || "").trim();
    if(!nm) return;
    box["app:" + aid] = true;
    changed = true;
    passPathwaysWord(nm, Number(S.wordPts) || 10);
  });
  if(changed){
    save();
    try{ if(VIEW === "hanja") renderStudy(); }catch(e){}
    try{ if(VIEW === "path") renderWordPane("pathways"); }catch(e){}
    try{ if(VIEW === "rp") renderWordPane("reading_planet"); }catch(e){}
    try{ renderHome(); updatePtsBadge(); }catch(e){}
    /* 엄마가 인정한 진도가 서버에도 바로 올라가게 (이미 push 중이면 이번 응답 뒤에 한 번 더) */
    try{ if(!SYNC.busy) syncPush(); }catch(e){}
  }
  return changed;
}/* 예전 이름 그대로 부르는 곳이 있어도 되게 (v3.6.15 이름 → v3.6.22 에서 넓힘) */
function applyApprovedHanjaAppeals(){ return applyApprovedAppeals(); }/* 한자 승인 1건 — 그 글자를 통과로 (v3.6.15 그대로) */
function applyApprovedHanjaOne(r, kind, ch){
  if(kind === "한자"){
    /* 7급 복습 — want 10 이면 ✍️ 훈음 쓰기 바퀴, 1·3 이면 🎯 고르기 바퀴 */
    var want = Number(r.want) || 0;
    var rw = hanjaWriteObj(), ro = hanjaRoundObj();
    if(want === 10){ rw.done[ch] = true; }
    else { ro.done[ch] = true; }
    return;
  }
  if(kind === "새한자"){
    /* 🌱 새 한자 20문제 — 그 글자를 외운 것으로 */
    var n1 = newHanjaObj();
    n1.master[ch] = true;
    n1.seen[ch] = true;
    try{ delete n1.wrong[ch]; }catch(e){ n1.wrong[ch] = false; }
    /* 지금 그 문제를 틀려서 화면에 머물러 있으면 통과로 보여 주고 다음 문제로 */
    try{
      if(HJ.mode === "newquiz" && NHQ && NHQ.items && NHQ.items[NHQ.i]
         && NHQ.items[NHQ.i].ch === ch && !(NHQ.picked && NHQ.picked.ok)){
        NHQ.picked = {opt:nhHun(nhEntry(ch)), ok:true, byMom:true};
        NHQ.prog = Math.min(NHQ.goal, NHQ.prog + 1);
        var tok = ++ST.q;
        setTimeout(function(){
          if(ST.q !== tok || HJ.mode !== "newquiz") return;
          NHQ.i++; NHQ.picked = null; NHQ.opts = [];
          renderStudy();
        }, 1200);
      }
    }catch(e){}
    return;
  }
  /* 🌱 새 한자 카드 읽기 — 3번 읽은 것으로 (포인트는 엄마가 이미 줬으니 paid 만) */
  var n2 = newHanjaObj();
  n2.read[ch] = NH_READ_NEED;
  n2.paid[ch] = true;
  n2.seen[ch] = true;
  n2.appealed[ch] = true;
}
/* ══════════════════ 🔒 로그인 게이트 · 자동 로그인 (v3.6.31 → v3.6.32) ══════════════════
   · 다이어리(raehyun-diary)와 **같은 Supabase 계정**으로 로그인합니다.
   · 로그인 전에는 #app(이름·포인트·미션)을 통째로 가리고, 로그인한 뒤에 앱을 시작합니다(bootQuest).
   · 한 번 로그인하면 세션을 이 기기(localStorage: rqQuestSessionV1)에 남겨 **다음부터 자동 로그인**.
     만료가 가까우면 refresh_token 으로 조용히 갱신하고, 갱신이 거절되면 게이트로 돌아갑니다.
   · v3.6.32 — 서버 RPC(quest_kid_get/push/ver …)도 이 세션의 access_token 을 Authorization: Bearer 로
     함께 보냅니다(sbToken). DB 에서 auth.uid() 검증을 켜면 이 헤더가 있어야 통과합니다.
     그 전까지는 기존 p_token(Q_TOKEN) 인자도 그대로 두어 무중단으로 동작합니다.
*/
var GATE_EMAIL = "";var GATE_SAVED_ID_KEY = "rqSavedGateId";var AUTH = {session:null, busy:false, refreshing:null, timer:null};
/* 🔒 v3.6.78 — ☑ 아이디 저장: 이 기기(브라우저) localStorage 에만 저장합니다. 기본은 저장 안 함 · 체크한 경우에만 로그인 성공 시 저장 */
function gateSavedIdGet(){ try{ return String(localStorage.getItem(GATE_SAVED_ID_KEY) || "").trim(); }catch(e){ return ""; } }
function gateSavedIdSet(v){ try{ var x = String(v == null ? "" : v).trim(); if(x) localStorage.setItem(GATE_SAVED_ID_KEY, x); else localStorage.removeItem(GATE_SAVED_ID_KEY); }catch(e){} }
function gateApplySavedId(){ var em = $("#gateEmail"), cb = $("#gateSaveId"); var saved = gateSavedIdGet(); if(saved && em) em.value = saved; if(cb) cb.checked = !!saved; }
function authSave(s){
  AUTH.session = s || null;
  try{ rqApplyAuthMode(); }catch(e){}
  try{
    if(s) localStorage.setItem(LS_AUTH, JSON.stringify(s));
    else localStorage.removeItem(LS_AUTH);
  }catch(e){}
}function authLoad(){
  try{
    var s = JSON.parse(localStorage.getItem(LS_AUTH) || "null");
    if(s && s.access_token && s.refresh_token) return s;
  }catch(e){}
  return null;
}function authErrText(j){
  if(!j) return "연결에 문제가 생겼어요. 잠시 뒤 다시 해보세요";
  var code = String(j.error_code || j.code || "");
  var msg = String(j.msg || j.error_description || j.message || "");
  var low = msg.toLowerCase();
  if(code === "email_not_confirmed" || low.indexOf("not confirmed") >= 0) return "이메일 인증 메일을 확인해 주세요";
  if(code === "invalid_credentials" || low.indexOf("invalid login") >= 0) return "이메일 또는 비밀번호가 맞지 않아요";
  if(code === "over_request_rate_limit" || low.indexOf("rate limit") >= 0) return "너무 자주 시도했어요. 잠시 뒤 다시 해보세요";
  return msg || "로그인하지 못했어요";
}function authPost(path, payload){
  return fetch(SB_URL + path, {
    method:"POST",
    headers:{apikey:SB_KEY, "Content-Type":"application/json"},
    body:JSON.stringify(payload)
  }).then(function(r){
    return r.text().then(function(t){
      var j = null; try{ j = t ? JSON.parse(t) : null; }catch(e){}
      if(!r.ok){
        var e = new Error(authErrText(j));
        if(r.status === 400 || r.status === 401 || r.status === 403) e.auth = true;
        throw e;
      }
      return j;
    });
  }, function(){ throw new Error("인터넷 연결을 확인해 주세요"); });
}function authSessionFrom(j, prev){
  return {
    access_token: j.access_token,
    refresh_token: j.refresh_token || (prev && prev.refresh_token) || "",
    expires_at: j.expires_at || (Math.floor(Date.now()/1000) + (j.expires_in || 3600)),
    user: j.user || (prev && prev.user) || {}
  };
}function authSignIn(email, pw){
  return authPost("/auth/v1/token?grant_type=password", {email:email, password:pw}).then(function(j){
    if(!j || !j.access_token) throw new Error("로그인하지 못했어요");
    authSave(authSessionFrom(j, null));
    return AUTH.session;
  });
}/* 🔒 v3.6.32 — RPC 가 실어 보낼 유효한 access_token 을 돌려줍니다(없으면 "").
   만료가 2분 안으로 다가왔으면 refresh_token 으로 먼저 조용히 갱신합니다(동시 호출은 한 번만). */
function sbToken(){
  var s = AUTH.session || authLoad();
  if(!s || !s.access_token) return Promise.resolve("");
  AUTH.session = s;
  try{ rqApplyAuthMode(); }catch(e){}
  var now = Math.floor(Date.now()/1000);
  if(!s.expires_at || (Number(s.expires_at) - 120) < now){
    return authRefresh().then(function(ns){ return (ns && ns.access_token) || ""; },
                             function(){ return ""; });
  }
  return Promise.resolve(s.access_token);
}function authRefresh(){
  if(AUTH.refreshing) return AUTH.refreshing;
  var s = AUTH.session;
  if(!s || !s.refresh_token){
    var e0 = new Error("로그인이 필요해요"); e0.auth = true; return Promise.reject(e0);
  }
  var p = authPost("/auth/v1/token?grant_type=refresh_token", {refresh_token:s.refresh_token}).then(function(j){
    authSave(authSessionFrom(j, s));
    return AUTH.session;
  }).catch(function(err){
    if(err && err.auth) authLost("로그인이 만료됐어요. 다시 로그인해 주세요.");
    throw err;
  });
  AUTH.refreshing = p;
  p.then(function(){ AUTH.refreshing = null; }, function(){ AUTH.refreshing = null; });
  return p;
}function setGateMsg(text, kind){
  var el = $("#gateMsg"); if(!el) return;
  el.hidden = false;
  el.className = "gate-msg" + (kind === "err" ? " err" : "");
  el.textContent = text || "";
}function clearGateMsg(){ var el = $("#gateMsg"); if(el){ el.hidden = true; el.textContent = ""; } }/* 로그인 전 — 앱 화면·이름·포인트를 가리고 게이트만 보여 줍니다 */
function showGate(msg, kind){
  /* 💎 v3.6.75 — 로그인이 풀려 게이트가 뜨면 요일 이벤트 팝업은 먼저 닫음 */
  try{ var _wev = document.getElementById("weekEvPop"); if(_wev && !_wev.hidden && typeof weekEventPopClose === "function") weekEventPopClose(); }catch(e){}
  var g = $("#authGate"), a = $("#app"), pb = $("#ptsBadge");
  if(g) g.hidden = false;
  if(a) a.hidden = true;
  if(pb) pb.hidden = true;
  document.body.classList.add("gated");
  document.title = "래현 퀘스트";
  if(msg) setGateMsg(msg, kind); else clearGateMsg();
  gateApplySavedId();
}function enterApp(){
  var g = $("#authGate"), a = $("#app"), pb = $("#ptsBadge");
  if(g) g.hidden = true;
  if(a) a.hidden = false;
  if(pb) pb.hidden = false;
  document.body.classList.remove("gated");
  document.title = "래현 퀘스트 · 오늘의 미션 & 단어보스";
}function authLost(msg){
  authSave(null);
  var g = $("#authGate");
  if(g && g.hidden) showGate(msg || "로그인이 만료됐어요. 다시 로그인해 주세요.", "err");
}async function submitGate(e){
  if(e) e.preventDefault();
  if(AUTH.busy) return;
  var rawId = ($("#gateEmail").value || "").trim();
  var email = rawId || GATE_EMAIL;
  var pw = $("#gatePw").value || "";
  if(!rawId){ setGateMsg("이메일(또는 아이디)을 입력해 주세요", "err"); $("#gateEmail").focus(); return; }
  /* 👀 v3.6.76 — 구경용 아이디: @ 없이 test 라고만 써도 구경 계정(test@raehyun.quest)으로 로그인 */
  if(rawId && rawId.indexOf("@") < 0){
    if(rawId.toLowerCase() === "test") email = GUEST_EMAIL;
    else { setGateMsg("이메일(또는 아이디)을 확인해 주세요", "err"); $("#gateEmail").focus(); return; }
  }
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){ setGateMsg("이메일 주소를 확인해 주세요", "err"); $("#gateEmail").focus(); return; }
  if(pw.length < 6){ setGateMsg("비밀번호를 입력해 주세요", "err"); $("#gatePw").focus(); return; }
  AUTH.busy = true;
  var btn = $("#gateSubmit"), label = btn.textContent;
  btn.disabled = true; btn.textContent = "로그인 중…";
  setGateMsg("확인하는 중이에요…");
  try{
    await authSignIn(email, pw);
    clearGateMsg();
    /* 🔒 v3.6.78 — ☑ 아이디 저장: 체크했으면 입력한 아이디(이메일)를 이 기기에 저장, 해제했으면 저장된 아이디도 지움 */
    var saveCb = $("#gateSaveId");
    if(saveCb && saveCb.checked) gateSavedIdSet(rawId); else gateSavedIdSet("");
    $("#gatePw").value = "";
    enterApp();
    bootQuest();
    authKeepFresh();
    toast("로그인했어요 · 다음부터 자동으로 열려요");
  }catch(err){
    setGateMsg((err && err.message) || "로그인하지 못했어요", "err");
  }finally{
    AUTH.busy = false; btn.disabled = false; btn.textContent = label;
  }
}/* 만료가 가까우면 조용히 갱신 — 4분마다 확인(다이어리와 같은 방식) */
function authKeepFresh(){
  function tick(){
    var s = AUTH.session; if(!s) return;
    var now = Math.floor(Date.now()/1000);
    if(!s.expires_at || s.expires_at - 300 < now) authRefresh().catch(function(){});
  }
  tick();
  if(AUTH.timer) clearInterval(AUTH.timer);
  AUTH.timer = setInterval(tick, 4 * 60 * 1000);
}function rqAuthInit(){
  var f = $("#gateForm");
  if(f) f.addEventListener("submit", submitGate);
  gateApplySavedId();
  var s = authLoad();
  if(s){                              /* 이 기기에 남은 세션 → 자동 로그인 */
    AUTH.session = s;
    rqApplyAuthMode();
    enterApp();
    bootQuest();
    authKeepFresh();
    return;
  }
  rqApplyAuthMode();
  showGate();
}function openAccountSheet(){
  var email = (AUTH.session && AUTH.session.user && AUTH.session.user.email) || gateSavedIdGet() || GATE_EMAIL;
  var when = "";
  try{
    var exp = Number(AUTH.session && AUTH.session.expires_at) || 0;
    if(exp) when = new Date(exp * 1000).toLocaleString("ko-KR");
  }catch(e){}
  openSheet("🔐 로그인 정보",
    '<div class="hintline" style="margin-top:2px">로그인한 계정</div>'
    + '<div class="acctline">' + esc(email) + '</div>'
    + '<div class="hintline" style="margin-top:10px">이 기기에서는 한 번 로그인하면 다음부터 자동으로 열려요. 만료가 가까우면 저절로 갱신됩니다.'
    + (when ? '<br>지금 세션 만료: ' + esc(when) : '') + '</div>'
    + (GUEST_MODE ? '<div class="hintline" style="margin-top:10px">👀 구경 모드 — 여기서 누른 기록은 실제 기록에 저장되지 않아요.</div>' : '')
    + '<button class="btn ghost" style="width:100%;margin-top:12px" data-act="logout">🚪 로그아웃</button>');
}function doLogout(){
  var s = AUTH.session;
  authSave(null);
  if(AUTH.timer){ clearInterval(AUTH.timer); AUTH.timer = null; }
  if(s && s.access_token){
    try{
      fetch(SB_URL + "/auth/v1/logout", {method:"POST", headers:{apikey:SB_KEY, Authorization:"Bearer " + s.access_token, "Content-Type":"application/json"}, body:"{}"});
    }catch(e){}
  }
  try{ location.reload(); }catch(e){ showGate("로그아웃했어요.", "ok"); }
}
