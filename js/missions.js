"use strict";
/* 래현 퀘스트 — js/missions.js · 지갑 · 생활 루틴 10칸 · 오늘의 퀘스트 미션 · 편지함(피피 칭찬) · 상자 팝업 */

/* ── 💌 포인트 신청 ───────────────────── */
/* RQ.want = 지금 신청할 포인트 합계. +10P/+20P… 는 누를 때마다 더해지고(최대 999),
   #rqCustom 에 직접 쓴 숫자와 항상 같은 값을 가리킵니다. */
var RQ = {want:0, tab:"all", parts:{}};/* v3.4.4 (류류님) — 새로고침해도 보던 화면·편지함 탭 그대로. 주소 해시(#request)와 이 폰 저장값을 함께 쓴다. */
var RQ_LAST_VIEW = "rq_last_view", RQ_LAST_TAB = "rq_last_tab";var RQ_VIEWS = ["home","missions","request","path","rp","hanja"];function rqSaveView(view){ try{ localStorage.setItem(tkey(RQ_LAST_VIEW), view); }catch(e){} }function rqSavedView(){
  var v = "";
  try{ v = String(location.hash || "").replace(/^#/, ""); }catch(e){ v = ""; }
  if(v !== "mission" && RQ_VIEWS.indexOf(v) < 0){
    try{ v = String(localStorage.getItem(tkey(RQ_LAST_VIEW)) || ""); }catch(e){ v = ""; }
  }
  if(v === "mission") v = "missions";          /* 부르는 이름이 조금 달라도 알아본다 */
  return RQ_VIEWS.indexOf(v) >= 0 ? v : "home";
}try{ var _rqTab0 = localStorage.getItem(tkey(RQ_LAST_TAB)); if(_rqTab0 === "mom" || _rqTab0 === "req") RQ.tab = _rqTab0; else RQ.tab = "all"; }catch(e){}   /* 옛 'hist' 저장값은 '전체'로 */function rqSaveTab(){ try{ localStorage.setItem(tkey(RQ_LAST_TAB), rqTab()); }catch(e){} }/* ✏️ v3.6.45 — 편지함 작성 칸 접기/펼치기 (기본 접힘 · 직전 상태 기억 · 탭 한 번에 펼쳐 바로 입력) */
try{ RQ.composeOpen = localStorage.getItem(tkey("rq_compose_open")) === "1"; }catch(e){ RQ.composeOpen = false; }function rqSaveComposeOpen(){ try{ localStorage.setItem(tkey("rq_compose_open"), RQ.composeOpen ? "1" : "0"); }catch(e){} }function rqComposePaint(){
  var body = $("#rqComposeBody"), btn = $("#rqFold"), tx = $("#rqFoldTx");
  if(body) body.hidden = !RQ.composeOpen;
  if(btn){ btn.setAttribute("aria-expanded", RQ.composeOpen ? "true" : "false"); btn.classList.toggle("on", !!RQ.composeOpen); }
  if(tx) tx.textContent = RQ.composeOpen ? "접기 ▴" : "펼치기 ▾";
}function rqComposeToggle(){
  RQ.composeOpen = !RQ.composeOpen;
  rqSaveComposeOpen();
  if(!RQ.composeOpen && RQMIC.on){ try{ rqMicAbort(); }catch(e){} }
  rqComposePaint();
  if(RQ.composeOpen){
    var m = $("#rqMemo");
    if(m) setTimeout(function(){ try{ m.focus({preventScroll:true}); }catch(e){ try{ m.focus(); }catch(e2){} } }, 40);
  }
}function rqClamp(v){ v = Math.round(Number(v) || 0); return Math.max(0, Math.min(999, v)); }/* 엄마 답장(승인·다시에 또·한마디)이 새로 왔는지 — 신청별로 본 상태를 기기에 적어 둔다 */
var RQ_SEEN_KEY = "rq_seen_req_sig";          /* v3.3까지 쓰던 옛 열쇠(처음 한 번 이어받기용) */var RQ_SEEN_MAP = "rq_reply_seen";            /* {신청 id: status:award:say} */function rqReplySig(){
  var reqs = Array.isArray(S.pointRequests) ? S.pointRequests : [];
  var parts = [];
  reqs.forEach(function(r){
    if(!r) return;
    if(r.status !== "pending" || r.say){
      parts.push(String(r.id || "") + ":" + String(r.status || "") + ":" + String(r.award || 0) + ":" + String(r.say || ""));
    }
  });
  parts.sort();
  return parts.join("|");
}function rqReplyKey(r){
  if(!r || r.auto) return "";          /* 🛡️ v3.6.42 — 생활 루틴 즉시 완료(auto)는 엄마 답장이 아니다 */
  if(!r || (r.status === "pending" && !r.say)) return "";
  return String(r.status || "") + ":" + String(r.award || 0) + ":" + String(r.say || "");
}function rqSeenId(r){ return String((r && r.id) || ((r && r.at) || "") + "|" + ((r && r.memo) || "")); }function rqSeenMap(){
  try{ var o = JSON.parse(localStorage.getItem(tkey(RQ_SEEN_MAP)) || "{}"); return (o && typeof o === "object") ? o : {}; }
  catch(e){ return {}; }
}function rqSaveSeenMap(m){ try{ localStorage.setItem(tkey(RQ_SEEN_MAP), JSON.stringify(m)); }catch(e){} }/* 이 폰(localStorage) + 서버(S.kidSeen.req) 어느 쪽에서 봤어도 확인한 것 (v3.4.5) */
function rqSeenHit(id, key){
  if(!id || !key) return false;
  if(rqSeenMap()[id] === key) return true;
  return kidSeenBox().req.indexOf(String(id) + KID_SEEN_SEP + String(key)) >= 0;
}function isReqNew(r){ var k = rqReplyKey(r); if(!k) return false; return !rqSeenHit(rqSeenId(r), k); }function rqMarkReqSeen(r){
  var k = rqReplyKey(r); if(!k) return;
  var m = rqSeenMap(); m[rqSeenId(r)] = k; rqSaveSeenMap(m);
  var tok = String(rqSeenId(r)) + KID_SEEN_SEP + String(k);
  var box = kidSeenBox();
  if(box.req.indexOf(tok) < 0){ box.req.push(tok); save(); }       /* ☁️ 서버로도 (다른 폰과 합집합) */
}function rqHasNew(){ return (Array.isArray(S.pointRequests) ? S.pointRequests : []).some(isReqNew) || momNewLogs().length > 0 || pipiNewItems().length > 0; }/* v3.3의 ‘마지막으로 본 답장 서명’이 지금과 같으면 이미 다 본 것으로 보고 신청별 상태를 채워 둡니다 */
function rqSeenMigrate(){
  try{
    if(localStorage.getItem(tkey(RQ_SEEN_MAP)) != null) return;
    var legacy = localStorage.getItem(tkey(RQ_SEEN_KEY)) || "";
    if(!legacy || legacy !== rqReplySig()) return;
    var m = {};
    (Array.isArray(S.pointRequests) ? S.pointRequests : []).forEach(function(r){ var k = rqReplyKey(r); if(k) m[rqSeenId(r)] = k; });
    rqSaveSeenMap(m);
  }catch(e){}
}/* ── 💌 포인트 신청 화면: 전체 · 엄마가 준 포인트 · 내가 보낸 신청 · 전체 내역 (v3.4) ── */
/* v3.4.4 — 💌 편지함은 편지만: 탭 3개(전체 · 엄마가 준 포인트 · 내가 보낸 신청). 전체 포인트 내역은 💎 배지 → 📜 시트. */
var RQ_TABS = [
  {k:"all",  t:"전체"},
  {k:"mom",  t:"👑 여왕의 서신"},
  {k:"req",  t:"📜 공적 보고서"}
];function rqTab(){ var k = RQ.tab; return (k === "mom" || k === "req") ? k : "all"; }function rqWantSumUI(){
  var sum = $("#rqWantSum");
  if(sum) sum.innerHTML = RQ.want > 0 ? ('오늘 공적 보상 <b>+' + fmtP(RQ.want) + ' EXP</b>') : '보상 없이 그냥 보고해도 돼!';
}function rqMomCard(h){
  var nw = isMomNew(h), d = Number(h.delta) || 0, minus = d < 0;
  var why = momGiveWhy(h), ms = Date.parse(h.at);
  return '<div class="rqcard mom' + (minus ? " minus" : "") + (nw ? " isnew" : "") + '">'
    + '<div class="rqrow"><span class="rqkind">' + esc(momKindLabel(h)) + '</span>'
    + '<span class="rqrowR">' + (nw ? '<span class="rqnewb">NEW</span>' : '') + '</span></div>'
    + '<div class="rqmomp"><span class="rqpts' + (minus ? " minus" : "") + '">' + (minus ? "−" : "+") + fmtP(Math.abs(d)) + ' EXP</span>'
    + '<span class="rqwhy">' + esc(why || (minus ? "여왕 폐하가 공적을 삭감하셨어요"
        : momKind(h) === "mission" ? "여왕 폐하가 미션 공적을 인정해 주셨어요!"
        : momKind(h) === "approve" ? "여왕 폐하가 공적 보고서를 받아 주셨어요!"
        : "여왕 폐하가 래현 용사를 칭찬하셨어요!")) + '</span></div>'
    + '<div class="rqfoot"><span class="rqmeta">' + (isNaN(ms) ? "" : whenStr(ms)) + '</span>'
    + (nw ? '<button class="rqok" data-act="rqMomOk" data-hid="' + esc(momId(h)) + '">💖 확인</button>'
          : '<span class="rqok gray">확인함 ✓</span>')
    + '</div></div>';
}function rqReqCard(r){
  var nw = isReqNew(r), ms = Date.parse(r.at), when = isNaN(ms) ? "" : whenStr(ms);
  /* v3.4.4 (류류님) — 엄마가 승인해 준 신청은 미션 승인·엄마 칭찬 카드와 똑같이
     큰 +NP(.rqpts 22px/900)로 보여 준다. 거절·대기 카드는 예전 그대로. */
  if(r.status === "ok"){
    var aw = Math.max(0, Math.round(Number(r.award) || 0)), want = Math.round(Number(r.want) || 0);
    var oksay = r.say ? '<div class="rqsay"><span class="lb2">👑 여왕 폐하의 회신</span><span class="tx2">' + esc(r.say) + '</span></div>' : "";
    return '<div class="rqcard reqok' + (nw ? " isnew" : "") + '">'
      + '<div class="rqrow"><span class="rqkind">📜 공적 보고서 승인</span>'
      + '<span class="rqrowR">' + (nw ? '<span class="rqnewb">NEW</span>' : '') + '</span></div>'
      + '<div class="rqmomp">' + (aw > 0 ? '<span class="rqpts">+' + fmtP(aw) + ' EXP</span>'
                                          : '<span class="rqpts zero">승인!</span>')
      + '<span class="rqwhy">' + esc(r.memo) + '</span></div>'
      + (want && want !== aw ? '<div class="rqmeta num">보고 ' + fmtP(want) + ' EXP</div>' : '')
      + oksay
      + '<div class="rqfoot"><span class="rqmeta">' + when + '</span>'
      + (nw ? '<button class="rqok" data-act="rqReqOk" data-id="' + esc(r.id) + '">💖 확인</button>'
            : '<span class="rqok gray">확인함 ✓</span>')
      + '</div></div>';
  }
  var st = r.status === "no" ? '<span class="rqst no">💬 다음에 또</span>'
         : '<span class="rqst wait">⏳ 여왕 폐하 확인 중</span>';
  var say = r.status === "no" && r.say
    ? '<div class="rqsay"><span class="lb2">👑 여왕 폐하의 회신</span><span class="tx2">' + esc(r.say) + '</span></div>' : "";
  return '<div class="rqcard' + (nw ? " isnew" : "") + '">'
    + '<div class="rqrow"><span class="rqmeta">' + when + '</span>'
    + '<span class="rqrowR">' + (nw ? '<span class="rqnewb">NEW</span>' : '') + st + '</span></div>'
    + '<div class="rqmemo2">' + esc(r.memo) + '</div>'
    + (r.want ? '<div class="rqmeta">보고 ' + r.want + ' EXP</div>' : '') + say
    + (nw ? '<div class="rqokline"><button class="rqok" data-act="rqReqOk" data-id="' + esc(r.id) + '">💖 확인</button></div>' : '')
    + '</div>';
}function rqHistRow(h){
  var nw = isMomGive(h) && !isApproveGive(h) && isMomNew(h), d = Number(h.delta) || 0, ms = Date.parse(h.at);
  return '<div class="histrow' + (nw ? " isnew" : "") + '">'
    + '<b class="' + (d > 0 ? "plus" : "minus") + '">' + (d > 0 ? "+" : "−") + fmtP(Math.abs(d)) + ' EXP</b>'
    + '<span class="lb">' + esc(expUnit(h.label)) + (nw ? ' <span class="rqnewb">NEW</span>' : '') + '</span>'
    + '<span class="when">' + (isNaN(ms) ? "" : whenStr(ms)) + '</span></div>';
}/* ── 아이 화면에서만 지우기(숨기기) — 서버에도 함께 적어 두어 다른 폰에서도 똑같이 숨깁니다 (v3.4.5) ──
   왼쪽으로 밀면 빨간 🗑️ 지우기가 나오고, 누르면 아이 화면 목록에서 빠져요.
   포인트·내역·엄마 다이어리는 그대로입니다.
   아직 💖 확인 전인 NEW 카드는 실수로 포인트를 놓치지 않도록 막습니다. */
var KID_HIDE_REQ = "rq_kid_hide_reqs", KID_HIDE_HIST = "rq_kid_hide_hist";/* ☁️ S.kidSeen / S.kidHide — 아이가 누른 확인·숨김 기록. 서버(quest_kid_push)가 합집합으로 합쳐 줍니다. */
function kidArr(v){ return Array.isArray(v) ? v.map(String).filter(function(x){ return !!x; }) : []; }function kidUniq(a){
  var seen = {}, out = [];
  (a || []).forEach(function(x){ x = String(x == null ? "" : x); if(!x || seen[x]) return; seen[x] = 1; out.push(x); });
  return out;
}function kidSeenBox(){
  if(!S.kidSeen || typeof S.kidSeen !== "object") S.kidSeen = {};
  S.kidSeen.mom = kidArr(S.kidSeen.mom); S.kidSeen.req = kidArr(S.kidSeen.req);
  return S.kidSeen;
}function kidHideBox(){
  if(!S.kidHide || typeof S.kidHide !== "object") S.kidHide = {};
  S.kidHide.req = kidArr(S.kidHide.req); S.kidHide.hist = kidArr(S.kidHide.hist);
  return S.kidHide;
}var KID_SEEN_SEP = "\u0001";               /* "신청id ␁ status:award:say" */function kidHideKey(k){ return k === KID_HIDE_REQ ? "req" : "hist"; }function kidHideLoad(k){ try{ var a = JSON.parse(localStorage.getItem(tkey(k)) || "[]"); return Array.isArray(a) ? a : []; }catch(e){ return []; } }function kidHideSet(k, a){ try{ localStorage.setItem(tkey(k), JSON.stringify(a.slice(-900))); }catch(e){} }/* 이 폰(localStorage) + 서버(S.kidHide) 어느 쪽에 있어도 숨김 */
function kidHidden(k, id){ id = String(id || ""); if(!id) return false; return kidHideLoad(k).indexOf(id) >= 0 || kidHideBox()[kidHideKey(k)].indexOf(id) >= 0; }function kidHide(k, id){
  id = String(id || ""); if(!id) return;
  var a = kidHideLoad(k); if(a.indexOf(id) < 0){ a.push(id); kidHideSet(k, a); }
  var box = kidHideBox(), key = kidHideKey(k);
  if(box[key].indexOf(id) < 0){ box[key].push(id); save(); }      /* ☁️ 서버로도 (다른 폰과 합집합) */
}/* 이 폰에만 있던 확인·숨김 기록(예전 버전에서 누른 것)을 S 로 한 번 올려 서버와 합칩니다 */
function kidSeenMergeLocal(){
  var box = kidSeenBox(), hbox = kidHideBox(), added = false;
  var uMom = kidUniq(box.mom.concat(momSeenLocal()));
  if(uMom.length !== box.mom.length){ box.mom = uMom; added = true; }
  var seenMap = rqSeenMap();
  var localReq = Object.keys(seenMap).map(function(k){ return String(k) + KID_SEEN_SEP + String(seenMap[k]); });
  var uReq = kidUniq(box.req.concat(localReq));
  if(uReq.length !== box.req.length){ box.req = uReq; added = true; }
  var hReq = kidUniq(hbox.req.concat(kidHideLoad(KID_HIDE_REQ)));
  if(hReq.length !== hbox.req.length){ hbox.req = hReq; added = true; }
  var hHist = kidUniq(hbox.hist.concat(kidHideLoad(KID_HIDE_HIST)));
  if(hHist.length !== hbox.hist.length){ hbox.hist = hHist; added = true; }
  if(added){ MOM_SEEN_CACHE = null; save(); }
  return added;
}function histHid(h){ return String((h && h.id) || (((h && h.at) || "") + "|" + ((h && h.label) || "") + "|" + ((h && h.delta) || 0))); }function swWrap(kind, id, nw, inner){
  return '<div class="swrow" data-hide-kind="' + kind + '" data-hide-id="' + esc(String(id || "")) + '"'
    + (nw ? ' data-hide-new="1"' : '') + '>'
    + '<div class="swinner">' + inner + '</div>'
    + '<button type="button" class="swdel" data-act="rqHide" aria-label="지우기">🗑️ 지우기</button>'
    + '</div>';
}function rqMomWrap(h){ return swWrap("hist", momId(h), isMomNew(h), rqMomCard(h)); }function rqReqWrap(r){ return swWrap("req", rqSeenId(r), isReqNew(r), rqReqCard(r)); }function rqHistWrap(h){ var nw = isMomGive(h) && !isApproveGive(h) && isMomNew(h); return swWrap("hist", histHid(h), nw, rqHistRow(h)); }   /* v3.4.4: 편지함에서 전체 내역 탭 제거로 쓰이지 않음(기록용, 📜 시트는 historySheetHTML) */function rqPipiCard(it){
  var d = it.amount, ms = Date.parse(it.at);
  return '<div class="rqcard pipi' + (it.nw ? " isnew" : "") + '">'
    + '<div class="rqrow"><span class="rqkind">🤖 참모 피피의 긴급 보급품</span>'
    + '<span class="rqrowR">' + (it.nw ? '<span class="rqnewb">NEW</span>' : '') + '</span></div>'
    + '<div class="rqmomp"><span class="rqpts">+' + fmtP(d) + ' EXP</span>'
    + '<span class="rqwhy">' + esc(it.why || "참모 피피가 긴급 보급품을 보냈어요!") + '</span></div>'
    + '<div class="rqfoot"><span class="rqmeta">' + (isNaN(ms) ? "" : whenStr(ms)) + '</span>'
    + (it.nw ? '<button class="rqok giftbtn" data-act="chestOpenPipi" data-key="' + esc(it.key) + '">🎁 열기!</button>'
            : '<span class="rqok gray">확인함 ✓</span>')
    + '</div></div>';
}function rqPipiWrap(it){
  return swWrap(it.src === "hist" ? "hist" : "req", it.src === "hist" ? it.hid : it.rid, it.nw, rqPipiCard(it));
}function rqChestCard(g){
  var m = Number(g.m) || 0, kind = chestKindOf(m), amt = Number(g.amount) || walletGiftAmount(m);
  var ms = Date.parse(g.at || "");
  var ttl = kind === "treasure" ? "🪙 " + fmtP(m) + " EXP 보물상자" : "🎁 " + fmtP(m) + " EXP 선물상자";
  return '<div class="rqcard chest' + (kind === "treasure" ? " treasure" : "") + ' isnew" data-chest="' + esc(g.id) + '">'
    + '<div class="rqrow"><span class="rqkind">' + ttl + '</span>'
    + '<span class="rqrowR"><span class="rqnewb">NEW</span></span></div>'
    + '<div class="chestrow"><img class="chestmini" src="' + (kind === "treasure" ? ("box_treasure.webp?v=" + (window.__questVersion || "3.6.122")) : ("box_gift.webp?v=" + (window.__questVersion || "3.6.122"))) + '" alt="">'
    + '<div class="rqmomp"><span class="rqpts">+' + fmtP(amt) + ' EXP</span>'
    + '<span class="rqwhy">' + (kind === "treasure" ? "10,000 EXP 달성! 보물상자를 열어 봐!" : "1,000 EXP 달성! 선물상자를 열어 봐!") + '</span></div></div>'
    + '<div class="rqfoot"><span class="rqmeta">' + (isNaN(ms) ? "" : whenStr(ms)) + '</span>'
    + '<button class="rqok giftbtn" data-act="chestOpenCard" data-id="' + esc(g.id) + '">🎁 열기!</button></div></div>';
}function rqChestList(){
  return walletUnclaimed().slice().sort(function(a, b){ return (Number(b.m)||0) - (Number(a.m)||0); });
}function rqListHTML(reqs, moms, pipis){
  var tab = rqTab();
  pipis = pipis || [];
  if(tab === "mom"){
    if(!moms.length && !pipis.length) return '<div class="empty" style="padding:16px">여왕 폐하의 서신도, 참모 피피의 보급품도 아직 없어요.<br>칭찬하면 여기에 하나씩 도착해요! 🌟</div>';
    var gm = moms.map(function(h){ return {at:h.at||"", k:"mom", h:h}; })
      .concat(pipis.map(function(it){ return {at:it.at||"", k:"pipi", it:it}; }));
    gm.sort(function(a,b){ return String(b.at||"").localeCompare(String(a.at||"")); });
    return gm.map(function(x){ return x.k === "mom" ? rqMomWrap(x.h) : rqPipiWrap(x.it); }).join("");
  }
  if(tab === "req"){
    if(!reqs.length) return '<div class="empty" style="padding:16px">아직 여왕 폐하의 회신이 없어요.<br>올린 공적 보고서는 여왕 폐하가 답장하면 여기에 떠요! 📜</div>';
    return reqs.map(rqReqWrap).join("");
  }
  var chests = rqChestList();
  var all = chests.map(function(g){ return {at:g.at||"", k:"chest", g:g}; })
    .concat(moms.map(function(h){ return {at:h.at||"", k:"mom", h:h}; }))
    .concat(pipis.map(function(it){ return {at:it.at||"", k:"pipi", it:it}; }))
    .concat(reqs.map(function(r){ return {at:r.at||"", k:"req", r:r}; }));
  all.sort(function(a,b){ return String(b.at||"").localeCompare(String(a.at||"")); });
  /* 🎄 v3.6.125 — 크리스마스 기간에는 전령함 맨 위에 산타 할아버지의 편지 카드 */
  var xmasCard = "";
  try{ if(typeof xmasSantaCardHTML === "function") xmasCard = xmasSantaCardHTML(); }catch(e){}
  if(!all.length) return xmasCard + '<div class="empty" style="padding:16px">여왕 폐하의 서신도, 참모 피피의 보급품도, 회신도 아직 없어요.<br>공적 보고서를 올리면 여왕 폐하가 답장해요! 📜</div>';
  return xmasCard + all.map(function(x){
    return x.k === "mom" ? rqMomWrap(x.h)
         : x.k === "pipi" ? rqPipiWrap(x.it)
         : x.k === "chest" ? rqChestCard(x.g)
         : rqReqWrap(x.r);
  }).join("");
}/* v3.4.4 (류류님) — 아직 답장이 없는 신청(⏳ 엄마 확인 중)은 아이 편지함에 보이지 않습니다.
   보낸 신청은 서버로 올라가 엄마 다이어리에만 뜨고, 엄마가 답장(승인·거절)·한마디를 하면 그때 목록에 나타납니다. */
function rqKidVisible(r){ return !!r && !r.auto && !isPipiReq(r) && (r.status !== "pending" || !!r.say); }function renderRequestPane(){
  checkWalletMilestones();     /* 🎁 v3.6.45 — 편지함을 열 때 새 상자 도착도 확인 */
  rqComposePaint();            /* ✏️ v3.6.45 — 작성 칸 접기/펼치기 상태 반영 */
  var reqs = (S.pointRequests || []).slice()
    .filter(rqKidVisible)
    .filter(function(r){ return !kidHidden(KID_HIDE_REQ, rqSeenId(r)); })
    .sort(function(a,b){ return String(b.at||"").localeCompare(String(a.at||"")); });
  var moms = momGiveLogs().filter(function(h){ return !kidHidden(KID_HIDE_HIST, momId(h)); });
  /* 🌟 v3.6.45 — 피피 칭찬 포인트는 위쪽 배너 대신 아래 목록에 엄마 카드와 같은 모양(색만 보라·골드)으로 */
  var pipis = pipiItems().filter(function(it){
    return !kidHidden(it.src === "hist" ? KID_HIDE_HIST : KID_HIDE_REQ, it.src === "hist" ? it.hid : it.rid);
  });
  var chests = rqChestList();
  var momNew = moms.filter(isMomNew).length, reqNew = reqs.filter(isReqNew).length;
  var pipiNew = pipis.filter(function(it){ return it.nw; }).length;
  var newAll = momNew + reqNew + pipiNew;
  var sub = $("#rqSub");
  if(sub) sub.textContent = newAll ? ("새 소식 " + newAll + "개") : "";
  var chips = $("#rqChips");
  /* 직접 입력칸에 글을 쓰는 중에는 칩을 다시 그리지 않습니다 — 서버 동기화로 화면이 다시 그려지면
     쓰던 숫자와 커서가 사라지기 때문. */
  var typingCustom = !!(chips && chips.querySelector("#rqCustom") && document.activeElement === chips.querySelector("#rqCustom"));
  if(chips && !typingCustom){
    /* v3.6.21 — [ P 입력칸 ][+10P][+20P][+30P][+50P] 한 줄. ‘그냥 보내기’·‘직접’ 칩은 없앴다
       (P 칸이 비면 0P로 그냥 보내기, 숫자를 쓰면 그 포인트로 신청). */
    var opts = [{v:10,t:"+10 EXP"},{v:20,t:"+20 EXP"},{v:30,t:"+30 EXP"},{v:50,t:"+50 EXP"}];
    chips.innerHTML = '<input id="rqCustom" type="number" min="1" max="999" step="1" inputmode="numeric" placeholder="EXP" aria-label="포인트 직접 입력" value="' + (RQ.want > 0 ? RQ.want : "") + '">'
      + opts.map(function(o){
      var c = (RQ.parts && RQ.parts[o.v]) || 0;
      return '<button class="rqchip' + (c ? " on" : "") + '" data-act="rqWant" data-v="' + o.v + '">' + o.t + (c > 1 ? '<i class="pn">×' + c + '</i>' : '') + '</button>';
    }).join("");
  }
  rqWantSumUI();
  var tabs = $("#rqTabs");
  if(tabs){
    var cnt = {all: moms.length + pipis.length + reqs.length + chests.length, mom: moms.length + pipis.length, req: reqs.length};
    var dot = {all: newAll > 0, mom: (momNew + pipiNew) > 0, req: reqNew > 0};
    tabs.innerHTML = RQ_TABS.map(function(o){
      return '<button class="rqtab' + (rqTab() === o.k ? " on" : "") + '" data-act="rqTab" data-k="' + o.k + '">'
        + (dot[o.k] ? '<i class="dot"></i>' : '') + o.t + '<span class="n">' + cnt[o.k] + '</span></button>';
    }).join("");
  }
  var bar = $("#rqNewBar");
  if(bar){
    if(newAll){
      bar.hidden = false;
      bar.innerHTML = '<span>🌟 새 소식 <b>' + newAll + '개</b>'
        + (momNew ? ' · 여왕 서신 ' + momNew : '') + (pipiNew ? ' · 피피 보급품 ' + pipiNew : '') + (reqNew ? ' · 여왕 회신 ' + reqNew : '') + '</span>'
        + '<button class="rqok" data-act="rqAllOk">모두 확인</button>';
    } else { bar.hidden = true; bar.innerHTML = ""; }
  }
  var list = $("#rqList");
  if(list) list.innerHTML = rqListHTML(reqs, moms, pipis);
  updateSyncLine();
}/* 💖 확인 — 누를 때만 읽음 처리(NEW는 화면에 들어왔다고 저절로 사라지지 않아요) */
function rqMomConfirm(hid){
  var hit = momGiveLogs().filter(function(h){ return momId(h) === String(hid || ""); });
  if(!hit.length) return;
  var gain = hit.filter(function(h){ return Number(h.delta) > 0; })
    .reduce(function(a,h){ return a + Math.round(Number(h.delta)); }, 0);
  momMarkSeen(hit);
  rqConfirmFx(gain);
}function rqReqConfirm(id){
  var r = (S.pointRequests || []).filter(function(x){ return String(x.id) === String(id) })[0];
  if(!r) return;
  var gain = (r.status === "ok" && isReqNew(r)) ? Math.max(0, Math.round(Number(r.award) || 0)) : 0;
  rqMarkReqSeen(r);
  rqConfirmFx(gain);
}function rqAllConfirm(){
  var gain = pendingPts();                       /* 읽음 처리 전에 보류 중이던 포인트를 먼저 구합니다 */
  momMarkSeen(momGiveLogs().concat(pipiGiveLogs()));
  var m = rqSeenMap(), box = kidSeenBox(), added = false;
  (S.pointRequests || []).forEach(function(r){
    var k = rqReplyKey(r); if(!k) return;
    m[rqSeenId(r)] = k;
    var tok = String(rqSeenId(r)) + KID_SEEN_SEP + String(k);
    if(box.req.indexOf(tok) < 0){ box.req.push(tok); added = true; }
  });
  rqSaveSeenMap(m);
  if(added) save();                              /* ☁️ 서버로도 */
  burst(gain > 0 ? 18 : 16, ["💖","🌟","✨","🎉"]);
  rqConfirmFx(gain);
}/* ↩️ 초기화 — 쓴 글과 신청 포인트를 처음(0P)으로 되돌립니다 */
function rqReset(){
  rqMicAbort();                                  /* v3.6.16 — 듣던 말이 있으면 끊고 */
  RQ.want = 0; RQ.parts = {};
  var c = $("#rqCustom"); if(c) c.value = "";
  renderRequestPane();
  var m = $("#rqMemo"); if(m) m.value = "";
  rqMemoCntPaint();
  if(m) setTimeout(function(){ try{ m.value = ""; m.focus(); rqMemoCntPaint(); }catch(e){} }, 30);
}function sendRequest(){
  /* v3.6.16 — 듣는 중에 보내도 방금 말한 것까지 글로 남긴 뒤 보냅니다 */
  if(RQMIC.on){
    if(RQMIC.interim) RQMIC.finalText = rqJoinText(RQMIC.finalText, RQMIC.interim);
    RQMIC.interim = "";
    rqMicAbort();
    if((RQMIC.finalText || "").trim()) rqMemoPut(rqMicCompose());
  }
  var memo = ($("#rqMemo") ? $("#rqMemo").value : "").trim();
  if(!memo){ toast("오늘의 공적을 한 줄만 써 줘!"); var m=$("#rqMemo"); if(m) m.focus(); return; }
  var custom = $("#rqCustom");
  /* 입력칸에 쓴 숫자가 있으면 그게 실제 금액입니다(50 → 500 으로 고쳐도 그대로) */
  var typed = (custom && String(custom.value || "").trim() !== "") ? rqClamp(custom.value) : 0;
  var want = typed > 0 ? typed : rqClamp(RQ.want);
  var rec = {id:"r" + Date.now().toString(36) + uid(), at:new Date().toISOString(), memo:memo.slice(0,60), want:want, status:"pending"};
  S.pointRequests = [rec].concat(S.pointRequests || []);
  if(S.pointRequests.length > 60) S.pointRequests.length = 60;
  RQ.want = 0; RQ.parts = {};
  var m2 = $("#rqMemo"); if(m2) m2.value = "";
  rqMemoCntPaint();                              /* v3.6.16 — 보낸 뒤 글자 수 0 / 60 */
  save();
  renderRequestPane(); renderHome();
  chime(true); burst(12, ["📜","🕯️","✨"]);
  syncPush();
}
/* ══════════════ 🎤 말로 쓰기 (한국어 음성인식) — v3.6.16 ══════════════
   류류님: "엄마한테 편지 보내는 거, 음성 인식으로도 보낼 수 있을까?"
   💌 편지함의 '오늘 잘한 일' 입력칸(#rqMemo)에 초2 아이가 **말로** 이유를 적습니다.
   · 말하는 동안(interim) 입력칸에 바로 보이고, 확정(final)되면 그대로 남습니다.
   · 이미 쓴 글이 있으면 한 칸 띄우고 이어 붙입니다.
   · 한 문장이 끝나면 다시 듣기 시작해 계속 말할 수 있고(최대 4번), 다 쓰면 버튼을 다시 눌러 멈춥니다.
   · 다른 화면으로 가거나 · 보내거나 · 초기화하면 듣던 것을 안전하게 끊습니다(abort).
   · 말하기·Reading Planet 과 같은 srCtor()/isAndroidUA()/srFatalErr() 유틸을 씁니다. */
const RQ_MEMO_MAX = 60;const RQMIC = {on:false, sr:null, base:"", finalText:"", interim:"", restarts:0, startAt:0, err:"", cap:null};const RQMIC_MSG = {
  ok:      ["🎤 다 썼어! 확인하고 💌 보내기 눌러 줘", "ok"],
  nospeech:["🎤 잘 안 들렸어. 다시 눌러서 말해 봐!", "err"],
  empty:   ["🎤 잘 안 들렸어. 다시 눌러서 말해 봐!", "err"],
  denied:  ["🎤 마이크를 켤 수 없어. 주소창의 🎤 허용을 눌러 줘!", "err"],
  net:     ["🎤 인터넷 연결을 확인하고 다시 해 봐!", "err"],
  audio:   ["🎤 마이크를 다른 앱이 쓰고 있어. 그 앱을 끄고 다시 해 봐!", "err"],
  fail:    ["🎤 말로 쓰기가 안 됐어. 글로 써도 돼!", "err"],
  nosr:    ["🎤 이 브라우저는 말로 쓰기를 못 해요. 글로 써 줘!", "err"],
  time:    ["🎤 오래 듣고 있었어. 다 썼으면 💌 보내기 눌러 줘!", "ok"]
};function rqMemoEl(){ return $("#rqMemo"); }function rqMemoCntPaint(){
  var m = rqMemoEl(), c = $("#rqMemoCnt");
  if(c) c.textContent = String(m ? m.value.length : 0) + " / " + RQ_MEMO_MAX;
}function rqJoinText(a, b){
  a = String(a == null ? "" : a).trim(); b = String(b == null ? "" : b).trim();
  if(!a) return b;
  if(!b) return a;
  return a + " " + b;
}/* 입력칸에 넣고 input 이벤트를 보냅니다(글자 수·상태 동기화) */
function rqMemoPut(v){
  var m = rqMemoEl(); if(!m) return;
  var val = String(v == null ? "" : v).slice(0, RQ_MEMO_MAX);
  if(m.value !== val) m.value = val;
  rqMemoCntPaint();
  try{ m.dispatchEvent(new Event("input", {bubbles:true})); }catch(e){}
}function rqMicCompose(){
  var spoken = rqJoinText(RQMIC.finalText, RQMIC.interim);
  return RQMIC.base ? rqJoinText(RQMIC.base, spoken) : spoken;
}function rqMicPaint(){
  var b = $("#rqMic"), on = !!RQMIC.on;
  if(b){
    b.classList.toggle("rec", on);
    b.setAttribute("aria-pressed", on ? "true" : "false");
    b.setAttribute("aria-label", on ? "듣는 중 — 누르면 멈춤" : "말로 쓰기 (한국어 음성인식)");
  }
  var tx = $("#rqMicTx");
  if(tx) tx.textContent = on ? "듣는 중… (누르면 멈춤)" : "말로 쓰기";
  var c = $("#rqMemoCnt");
  if(c) c.hidden = on;                    /* 듣는 동안은 버튼이 길어져도 되게 글자 수를 잠깐 숨김 */
  if(!on) rqMemoCntPaint();
}function rqMicStat(msg, tone){
  var el = $("#rqMicStat"); if(!el) return;
  if(!msg){ el.hidden = true; el.textContent = ""; el.className = "rqmstat"; return; }
  el.hidden = false; el.textContent = msg;
  el.className = "rqmstat" + (tone ? " " + tone : "");
}/* 듣기만 끊고(글은 그대로) 안내는 남기지 않습니다 */
function rqMicAbort(){
  clearTimeout(RQMIC.cap); RQMIC.cap = null;
  var sr = RQMIC.sr; RQMIC.sr = null; RQMIC.on = false;
  if(sr){
    try{ sr.onstart = null; sr.onresult = null; sr.onend = null; sr.onerror = null; }catch(e){}
    try{ sr.abort(); }catch(e){}
  }
  RQMIC.interim = "";
  rqMicPaint();
}/* 듣기 끝 — fold 면 아직 확정되지 않은 말(interim)도 글자로 남깁니다 */
function rqMicEnd(kind, fold){
  clearTimeout(RQMIC.cap); RQMIC.cap = null;
  var sr = RQMIC.sr; RQMIC.sr = null; RQMIC.on = false;
  if(sr){
    try{ sr.onstart = null; sr.onresult = null; sr.onend = null; sr.onerror = null; }catch(e){}
    try{ sr.abort(); }catch(e){}
  }
  if(fold && RQMIC.interim) RQMIC.finalText = rqJoinText(RQMIC.finalText, RQMIC.interim);
  RQMIC.interim = "";
  if((RQMIC.finalText || "").trim()) rqMemoPut(rqMicCompose());
  rqMicPaint();
  var M = RQMIC_MSG[kind] || RQMIC_MSG.empty;
  rqMicStat(M[0], M[1]);
  if(M[1] === "err") toast(M[0]);
}function rqMicToggle(){ if(RQMIC.on) rqMicStop(); else rqMicStart(); }function rqMicStop(){
  if(!RQMIC.on) return;
  rqMicEnd("ok", true);
}function rqMicStart(){
  var m = rqMemoEl();
  var SR = srCtor();
  if(!SR){
    rqMicStat(RQMIC_MSG.nosr[0], "err"); toast(RQMIC_MSG.nosr[0]);
    return;
  }
  RQMIC.base = m ? String(m.value || "").replace(/\s+$/, "") : "";
  RQMIC.finalText = ""; RQMIC.interim = ""; RQMIC.err = ""; RQMIC.restarts = 0;
  RQMIC.startAt = Date.now(); RQMIC.on = true;
  rqMicPaint();
  rqMicStat("🎤 듣고 있어요… 하고 싶은 말을 해 봐!", "live");
  rqMicListen(SR);
  clearTimeout(RQMIC.cap);
  RQMIC.cap = setTimeout(function(){ if(RQMIC.on) rqMicEnd("time", true); }, 90000);   /* 한 번 눌러 최대 1분 30초 */
}function rqMicListen(SR){
  var sr;
  try{ sr = new SR(); }
  catch(e){ console.warn("말로 쓰기 음성인식 생성 실패", e); RQMIC.err = "start-failed"; rqMicEnd("fail", true); return; }
  var android = isAndroidUA();
  sr.lang = "ko-KR";
  sr.interimResults = true;
  sr.continuous = !android;                 /* 안드로이드 크롬은 false 가 훨씬 안정적 (말하기와 같은 규칙) */
  sr.maxAlternatives = 1;
  sr.onstart = function(){ RQMIC.err = ""; };
  sr.onresult = function(ev){
    if(!RQMIC.on) return;
    var interim = "";
    var idx = (ev && typeof ev.resultIndex === "number") ? ev.resultIndex : 0;
    var results = (ev && ev.results) || [];
    for(var i=idx; i<results.length; i++){
      var r = results[i]; if(!r || !r[0]) continue;
      var t = String(r[0].transcript || "").trim();
      if(!t) continue;
      if(r.isFinal){
        if(RQMIC.finalText.toLowerCase().indexOf(t.toLowerCase()) < 0) RQMIC.finalText = rqJoinText(RQMIC.finalText, t);
      }else{
        interim = rqJoinText(interim, t);
      }
    }
    RQMIC.interim = interim;
    rqMemoPut(rqMicCompose());              /* 말하는 동안 입력칸에 바로 보입니다 */
    rqMicStat("🎤 듣는 중… 또 말하면 이어서 적어요", "live");
  };
  sr.onerror = function(ev){
    RQMIC.err = (ev && ev.error) || "error";
    console.warn("말로 쓰기 음성인식 오류", RQMIC.err);
  };
  sr.onend = function(){
    if(!RQMIC.on) return;
    RQMIC.sr = null;
    var er = String(RQMIC.err || "");
    var heard = !!(RQMIC.finalText || "").trim();
    if(srFatalErr(er)){ rqMicEnd("denied", true); return; }
    if(er === "network"){ rqMicEnd("net", true); return; }
    if(er === "audio-capture"){ rqMicEnd("audio", true); return; }
    if(er === "no-speech"){ rqMicEnd(heard ? "ok" : "nospeech", true); return; }
    /* 한 문장이 끝나면 다시 듣기 — 아이가 쉬었다가 이어 말해도 되게 (최대 4번) */
    if(er === "no-speech" && heard && RQMIC.restarts < 4 && (Date.now() - RQMIC.startAt) < 90000){
      rqMicRestart(); return;
    }
    if(er === "no-speech"){ rqMicEnd(heard ? "ok" : "nospeech", true); return; }
    if(RQMIC.restarts < 4 && (Date.now() - RQMIC.startAt) < 90000){
      rqMicRestart(); return;
    }
    rqMicEnd(heard ? "ok" : "empty", true);
  };
  try{ sr.start(); RQMIC.sr = sr; }
  catch(e){ console.warn("말로 쓰기 시작 실패", e); RQMIC.sr = null; RQMIC.err = "start-failed"; rqMicEnd("fail", true); }
}/* 다음 문장을 이어 받습니다 — 아직 확정 안 된 말(interim)도 글자로 남겨 두고 다시 듣기 */
function rqMicRestart(){
  if(RQMIC.interim) RQMIC.finalText = rqJoinText(RQMIC.finalText, RQMIC.interim);
  RQMIC.interim = "";
  rqMemoPut(rqMicCompose());
  RQMIC.restarts++;
  RQMIC.err = "";
  var SR2 = srCtor();
  if(SR2){ rqMicListen(SR2); return; }
  rqMicEnd("fail", true);
}
/* ══════════ 👛 래현이 지갑 · 🎁 축하 선물 (v3.6.17 · 류류님)
   "오키나와 포인트라고 하는 거 말고 래현이 지갑이라고 표현을 해주고, 목표는 10,000포인트로 해줘."
   · 10,000P 마다 한 번씩 달성 — 달성 횟수는 따로 배지로 남기고 게이지는 다음 10,000P를 향해 0부터
   · 1,000P 를 넘을 때마다 💌 편지함으로 🎁 +100P, 10,000P 배수(10,000·20,000…)는 🎉 +500P 축하 선물
   · 선물은 저절로 더하지 않고, 아이가 편지함에서 '지갑에 넣기'를 누를 때 들어갑니다 */
/* v3.6.29 (2026-12-14) — 지갑 목표는 **엄마 다이어리 🎯 목표(goal.target·goal.title)** 가 기준입니다.
   다이어리에서 목표를 바꿔 저장하면 서버 goal 로 내려와 다음 동기화(앱을 열 때·45초 폴링)에 그대로 반영됩니다.
   서버 goal 이 없거나 말이 안 되는 값(1,000P 미만)이면 지금까지의 50,000P · 래현이 지갑 을 씁니다. */
const WALLET_STEP_DEFAULT = 50000;const WALLET_TITLE_DEFAULT = "래현이 지갑";function walletStep(){
  var t = Math.round(Number(S && S.goal && S.goal.target) || 0);
  if(!isFinite(t) || t < 1000) t = WALLET_STEP_DEFAULT;
  if(t > 10000000) t = 10000000;
  return t;
}function walletTitle(){
  var t = String((S && S.goal && S.goal.title) || "").trim();
  /* 카드 왼쪽에 👛 를 따로 그리므로 제목 앞의 지갑 이모지는 떼어 냅니다(👛 👛 래현이 지갑 방지) */
  t = t.replace(/^(?:👛|💰|🏝️|🏝|🎁|💖)\s*/, "").trim();
  if(!t) return WALLET_TITLE_DEFAULT;
  return t.slice(0, 20);
}function walletPoints(){ return Math.max(0, Math.round(Number(shownPoints()) || 0)); }function walletGifts(){
  if(!Array.isArray(S.walletGifts)) S.walletGifts = [];
  return S.walletGifts;
}function chestKindOf(m){ return (Math.round(Number(m) || 0) % CHEST_TREASURE_UNIT === 0) ? "treasure" : "gift"; }function walletGiftAmount(m){ return chestKindOf(m) === "treasure" ? CHEST_TREASURE_PTS : CHEST_GIFT_PTS; }function walletGiftOf(m){
  var k = String(m), hit = null;
  walletGifts().forEach(function(g){ if(g && String(g.m) === k) hit = g; });
  return hit;
}function walletUnclaimed(){ return walletGifts().filter(function(g){ return g && !g.claimedAt; }); }function walletCompleted(){ return Math.floor(walletPoints() / walletStep()); }/* ══════════ 🎁 v3.6.45 상자 도착 → 톡 클릭 → 열기 (쿠키런식 보상 팝업) ══════════
   · 1,000P 단위(10,000P 배수 제외): 🎁 선물상자 +100P · 10,000P 배수: 🪙 보물상자 +500P
   · 피피 칭찬 포인트(🌟 피피 칭찬 · 이유 / pointRequests sender='피피'|'pp'): 같은 상자 팝업으로 열기
   · 도착 팝업에서 상자나 [열기!]를 누르면 열리며 포인트가 지갑에 들어가고 [확인]으로 닫힙니다.
     열지 않고 닫으면 미수령 상태로 남아 편지함 목록 카드의 [🎁 열기!] 로 다시 열 수 있어요. */
var CHESTQ = [], CHESTOPEN = null, CHESTPHASE = "closed", CHEST_TIMER = null;/* ══════════ 👑🌟 v3.6.47 보너스 선물상자 — 오늘의 퀘스트 올클리어(+50P) · 생활 루틴 10칸(+30P) ══════════
   · 기존 CHESTQ 큐(chestEnqueue → chestPump → chestShow → chestReveal)를 그대로 타서
     1,000P 지갑 선물상자·보물상자·피피 칭찬과 겹치지 않고 도착한 순서대로 팝업됩니다.
   · 하루 한 번: 받은 날(S.questAllClearDate · S.life10Date)이 오늘(todayStr())이면 다시 뜨지 않습니다.
   · 상자 그림은 기존 선물상자(box_gift.webp / box_gift_open.webp) 그대로. */
var CHEST_BONUS = {
  allclear: {key:"questAllClearDate", pts:QUEST_ALL_CLEAR_PTS, cry:2,
             banner:"보상이 도착했어요!", title:"👑 오늘의 퀘스트 올클리어!", sub:"하루치 미션을 모두 끝냈어! 상자를 눌러 열어 볼까?",
             obanner:"선물상자를 열었어!", otitle:"🎁 퀘스트 올클리어 보너스!", osub:"오늘 미션 전부 완료! 정말 멋져 🎉",
             label:"👑 오늘의 퀘스트 올클리어 선물상자 +" + QUEST_ALL_CLEAR_PTS + " EXP · 💎 수정 +2개"},
  life10:   {key:"life10Date", pts:LIFE10_PTS, cry:2,
             banner:"보상이 도착했어요!", title:"🌟 생활 루틴 10칸 달성!", sub:"오늘 생활 루틴 10번 채웠어! 상자를 눌러 열어 볼까?",
             obanner:"선물상자를 열었어!", otitle:"🎁 생활 루틴 10칸 보너스!", osub:"꾸준히 잘 지켰어! 최고야 🎉",
             label:"🌟 생활 루틴 10칸 달성 선물상자 +" + LIFE10_PTS + " EXP · 💎 수정 +2개"}
};function chestBonusEnqueue(kind, day){
  var info = CHEST_BONUS[kind]; if(!info) return false;
  day = String(day || todayStr());
  var added = chestEnqueue({key:"bonus:" + kind + ":" + day, t:"bonus", kind:kind, day:day, pts:info.pts});
  if(!CHESTOPEN && CHESTQ.length) chestPump();
  return added;
}/* 👑 오늘의 퀘스트(미션)가 1개 이상 있고 전부 완료된 직후 — 오늘 아직 안 받았으면 올클리어 상자 */
function questAllClearCheck(){
  var mis = missionList();
  if(!mis.length) return false;                    /* 미션 0개일 때 [].every() 가 true 여도 안 띄움 */
  var today = todayStr();
  if(S.questAllClearDate === today) return false;  /* 오늘 이미 받았으면 취소 후 재완료해도 중복 없음 */
  if(!mis.every(misCleared)) return false;
  return chestBonusEnqueue("allclear", today);
}/* 🌟 생활 루틴 오늘 완료 횟수 합계 — 10칸 게이지(filledN)와 같은 기준(중복 포함) */
function lifeTenTotal(){
  return LIFE_TILES.reduce(function(s, t){ return s + Math.max(0, Number(lifeStat(t.k).okN) || 0); }, 0);
}function life10Check(beforeN){
  var today = todayStr();
  if(S.life10Date === today) return false;         /* 오늘 이미 받았으면 중복 없음 */
  /* v3.6.51 — 날짜가 바뀌어도 생활 루틴 횟수는 그대로라서, 이미 10칸을 넘긴 상태에서 한 번 더 누른 것으로는 새 상자가 뜨지 않게 */
  if(typeof beforeN === "number" && beforeN >= LIFE10_GOAL) return false;
  if(lifeTenTotal() < LIFE10_GOAL) return false;
  return chestBonusEnqueue("life10", today);
}function chestShownMap(){
  if(!S.chestShown || typeof S.chestShown !== "object" || Array.isArray(S.chestShown)) S.chestShown = {};
  return S.chestShown;
}function chestInitBaseline(pts){
  var baseK = Math.floor(Math.max(0, Number(pts) || 0) / CHEST_UNIT) * CHEST_UNIT;
  S.chestLastK = baseK;
  if(Array.isArray(S.walletGifts)){
    S.walletGifts = S.walletGifts.filter(function(g){
      return !!(g && (g.claimedAt || (Number(g.m) || 0) > baseK));     /* 과거 천 단위 소급 선물 정리 */
    });
  }
  chestShownMap();
  return baseK;
}function chestEnqueue(it){
  if(!it || !it.key) return false;
  if(CHESTOPEN && CHESTOPEN.key === it.key) return false;
  for(var i = 0; i < CHESTQ.length; i++){ if(CHESTQ[i].key === it.key) return false; }
  CHESTQ.push(it);
  return true;
}function chestQueueRefresh(){
  try{
    var shown = chestShownMap();
    walletUnclaimed().forEach(function(g){
      if(!g || !g.id) return;
      if(shown["g:" + g.id]) return;
      var m = Number(g.m) || 0;
      chestEnqueue({key:"g:" + g.id, t:"chest", gid:String(g.id), m:m, kind:chestKindOf(m),
                    amount:Number(g.amount) || walletGiftAmount(m)});
    });
    pipiNewItems().forEach(function(it){
      if(shown[it.key]) return;
      chestEnqueue(Object.assign({t:"pipi"}, it));
    });
  }catch(e){}
  if(!CHESTOPEN && CHESTQ.length) chestPump();
}function chestPump(){
  if(CHESTOPEN) return;
  var it = CHESTQ.shift();
  if(!it) return;
  chestShow(it);
}function chestShow(it){
  if(!it) return;
  CHESTOPEN = it; CHESTPHASE = "closed";
  chestShownMap()[it.key] = new Date().toISOString();
  try{ localStorage.setItem(LS_KEY, JSON.stringify(S)); }catch(e){}
  var pop = $("#chestPop"), card = $("#chestCard");
  if(!pop || !card) return;
  var isTreasure = it.t === "chest" && it.kind === "treasure";
  var isPipi = it.t === "pipi";
  var binfo = it.t === "bonus" ? CHEST_BONUS[it.kind] : null;
  card.className = "chest-card" + (isTreasure ? " treasure" : (isPipi ? " pipi" : ""));
  pop.hidden = false;
  pop.setAttribute("aria-hidden", "false");
  var banner = $("#chestBanner"), title = $("#chestTitle"), sub = $("#chestSub"), pts = $("#chestPts"), msg = $("#chestMsg"), btn = $("#chestBtn");
  if(banner) banner.textContent = binfo ? binfo.banner : (isTreasure ? "보물상자가 도착했어요!" : (isPipi ? "피피 칭찬이 도착했어요!" : "보상이 도착했어요!"));
  if(title) title.textContent = binfo ? binfo.title : (isTreasure ? "🪙 10,000 EXP 보물상자가 도착했어!" : (isPipi ? "🌟 피피가 칭찬 선물을 보냈어!" : "🎁 선물상자가 도착했어!"));
  if(sub) sub.textContent = binfo ? binfo.sub : "상자를 톡 눌러서 열어 볼까?";
  if(pts){ pts.hidden = true; pts.textContent = ""; pts.classList.remove("pop"); }
  /* 🎁 v3.6.62~63 — 열기 전에는 💎 수정 칩도 숨깁니다(스포일러 0). 열 때 chestReveal 에서 깔끔하게 팝인 */
  var cry0 = $("#chestCry");
  if(cry0){ cry0.hidden = true; cry0.textContent = ""; cry0.classList.remove("pop"); }
  var up0 = $("#chestUp"); if(up0){ up0.hidden = true; up0.textContent = ""; up0.className = "chest-up"; }
  chestBurstClear();
  if(msg){ msg.hidden = true; msg.textContent = ""; }
  if(btn) btn.textContent = "열기!";
  var ic = $("#chestImgClosed"), io = $("#chestImgOpen");
  if(ic) ic.src = isTreasure ? ("box_treasure.webp?v=" + (window.__questVersion || "3.6.122")) : ("box_gift.webp?v=" + (window.__questVersion || "3.6.122"));
  if(io) io.src = isTreasure ? ("box_treasure_open.webp?v=" + (window.__questVersion || "3.6.122")) : ("box_gift_open.webp?v=" + (window.__questVersion || "3.6.122"));
  var stage = $("#chestStage");
  if(stage) stage.setAttribute("aria-label", (isTreasure ? "보물상자" : (isPipi ? "피피 칭찬 선물상자" : "선물상자")) + " 열기");
}/* 🎁 v3.6.63 — 상자 입구에서 💎 수정(SVG)·⚡ 번개(SVG)가 뿅! 솟아오르는 연출 + 아래 결과 칩 pop-in
   · v3.6.62 의 배지 팝아웃(chestRewardBurst)은 제거 — 글씨 알약이 상자 위로 날아가 겹치던 문제 */
var CHEST_SVG_GEM = '<svg viewBox="0 0 64 64" aria-hidden="true"><defs>'
  + '<linearGradient id="cggT" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4fdff"/><stop offset="1" stop-color="#8fdcff"/></linearGradient>'
  + '<linearGradient id="cggL" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a6ecff"/><stop offset="1" stop-color="#3f7dff"/></linearGradient>'
  + '<linearGradient id="cggC" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d8c8ff"/><stop offset="1" stop-color="#6d3cff"/></linearGradient>'
  + '<linearGradient id="cggR" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8a6bff"/><stop offset="1" stop-color="#3a2196"/></linearGradient>'
  + '</defs>'
  + '<polygon points="20,7 44,7 54,22 32,59 10,22" fill="url(#cggC)" stroke="#f2fbff" stroke-width="1.6" stroke-linejoin="round"/>'
  + '<polygon points="10,22 20,7 26,22" fill="#d9f6ff"/>'
  + '<polygon points="44,7 54,22 38,22" fill="url(#cggR)"/>'
  + '<polygon points="20,7 44,7 38,22 26,22" fill="url(#cggT)"/>'
  + '<polygon points="10,22 26,22 32,59" fill="url(#cggL)"/>'
  + '<polygon points="38,22 54,22 32,59" fill="url(#cggR)"/>'
  + '<polygon points="26,22 38,22 32,59" fill="url(#cggC)"/>'
  + '<path d="M10 22 H54 M20 7 L26 22 M44 7 L38 22 M26 22 L32 59 M38 22 L32 59" fill="none" stroke="#ffffff" stroke-opacity=".72" stroke-width="1.2" stroke-linecap="round"/>'
  + '<path d="M15 19 L21 10 L23 17 Z" fill="#ffffff" fill-opacity=".75"/>'
  + '<path d="M23 12 L25 17 L20 16 Z" fill="#ffffff" fill-opacity=".55"/>'
  + '<path d="M49 12 l1.6 3.4 3.4 1.6 -3.4 1.6 -1.6 3.4 -1.6 -3.4 -3.4 -1.6 3.4 -1.6 z" fill="#ffffff" fill-opacity=".9"/>'
  + '</svg>';
var CHEST_SVG_BOLT = '<svg viewBox="0 0 64 64" aria-hidden="true"><defs>'
  + '<linearGradient id="cgbG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffde0"/><stop offset=".38" stop-color="#ffe24a"/><stop offset=".72" stop-color="#ffb21c"/><stop offset="1" stop-color="#e87800"/></linearGradient>'
  + '</defs>'
  + '<path d="M40 2 L7 37 H24 L17 62 L57 25 H40 L51 2 Z" fill="url(#cgbG)" stroke="#8a4600" stroke-width="2" stroke-linejoin="round"/>'
  + '<path d="M38 8 L15 33 H25 L29 23 Z" fill="#ffffff" fill-opacity=".62"/>'
  + '<path d="M40 40 L30 50 L33 42 Z" fill="#fff6b8" fill-opacity=".55"/>'
  + '</svg>';
function chestBurstClear(){
  var b = $("#chestBurst"); if(b){ while(b.firstChild) b.removeChild(b.firstChild); }
}function chestBurstFx(it, cryN){
  var stage = $("#chestStage"), burst = $("#chestBurst"), io = $("#chestImgOpen");
  if(!stage || !burst || !io) return;
  var sr = stage.getBoundingClientRect(), ir = io.getBoundingClientRect();
  if(sr.width < 100 || ir.width < 60) return;        /* 레이아웃 전(숨김)이면 건너뜀 */
  var isPipi = !!(it && it.t === "pipi");
  var isTreasure = !!(it && it.t === "chest" && it.kind === "treasure");
  /* 🎁 v3.6.63 — 새 RPG 영웅 상자(box_gift_open 512×512)의 열린 입구: 마법 광채가 뿜어져 나오는 곳(가로 51% · 세로 45%). 보물상자는 기존 그대로(50% · 46%) */
  var rx = io.offsetLeft + io.offsetWidth * (isTreasure ? 0.5 : 0.51);
  var ry = io.offsetTop + io.offsetHeight * (isTreasure ? 0.46 : 0.45);
  burst.style.left = rx.toFixed(1) + "px";
  burst.style.top = ry.toFixed(1) + "px";
  chestBurstClear();
  var frag = document.createDocumentFragment();
  var fl = document.createElement("i"); fl.className = "chf"; frag.appendChild(fl);
  var rg = document.createElement("i"); rg.className = "chr"; frag.appendChild(rg);

  /* ⓵ 투명한 빛줄기 — 상자 입구에서 위로 부챗살처럼 뻗음 (🪙 v3.6.83 보물상자는 황금 빛줄기 5줄로 더 웅장하게) */
  var bh = Math.min(isTreasure ? 150 : 128, Math.max(58, ry - (isTreasure ? 8 : 14)));
  var beams = isPipi ? [[-18, "violet", 15, .86], [0, "violet", 20, .96], [18, "violet", 15, .86]]
            : (isTreasure ? [[-34, "gold", 14, .84], [-17, "gold", 17, .92], [0, "gold", 24, 1], [17, "gold", 17, .92], [34, "gold", 14, .84]]
            : (cryN > 0 ? [[-20, "violet", 15, .84], [0, "gold", 20, .94], [20, "violet", 15, .84]]
                        : [[-16, "gold", 15, .86], [0, "gold", 20, .95], [16, "gold", 15, .86]]));
  beams.forEach(function(b, bi){
    var bm = document.createElement("i"); bm.className = "chbeam " + b[1];
    bm.style.setProperty("--ra", b[0] + "deg");
    bm.style.setProperty("--w", b[2] + "px");
    bm.style.setProperty("--h", Math.round(bh * b[3]) + "px");
    bm.style.setProperty("--dur", (0.66 + bi * 0.06).toFixed(2) + "s");
    bm.style.setProperty("--dl", (0.02 + bi * 0.03).toFixed(2) + "s");
    frag.appendChild(bm);
  });

  /* ⓶ 작은 별가루 — 황금/보라 빛 입자(원형 글로우) + ✦ ✧ 별 조각 (🪙 v3.6.83 보물상자는 보석·황금 반짝임을 더 풍성하게) */
  var lcols = isPipi ? [["#f5ebff","#b07cff","rgba(180,130,255,.92)"], ["#e9d5ff","#8f5cff","rgba(160,110,255,.92)"], ["#fff3c8","#ffd23d","rgba(255,214,80,.92)"]]
            : (isTreasure ? [["#fff8d0","#ffe066","rgba(255,214,70,.98)"], ["#fffbe6","#ffb300","rgba(255,190,40,.95)"], ["#d9f4ff","#6fc8ff","rgba(120,200,255,.92)"], ["#ffe0f0","#ff7ac2","rgba(255,140,200,.9)"], ["#fff3c8","#ffd23d","rgba(255,224,110,.96)"]]
            : (cryN > 0 ? [["#fff6c8","#ffd23d","rgba(255,214,80,.94)"], ["#f0e2ff","#a874ff","rgba(170,120,255,.92)"], ["#fffbe0","#ffb300","rgba(255,190,40,.92)"], ["#e4d2ff","#8f5cff","rgba(150,100,255,.9)"]]
                        : [["#fff6c8","#ffd23d","rgba(255,214,80,.94)"], ["#fffbe0","#ffb300","rgba(255,190,40,.92)"], ["#fff0d0","#ff9a2e","rgba(255,170,60,.92)"]]));
  var lightN = isTreasure ? 22 : (cryN > 0 ? 14 : 12), i, ang, dist, dur, dl, sz, rad, el, c;
  for(i = 0; i < lightN; i++){
    ang = (-70 + 140 * i / (lightN - 1)) + (Math.random() * 8 - 4);
    dist = 40 + Math.random() * 52 + (Math.abs(ang) < 28 ? 18 : 0) + (cryN > 0 ? 8 : 0);
    dur = 0.7 + Math.random() * 0.4;
    dl = 0.02 + Math.random() * 0.14;
    sz = 4 + Math.round(Math.random() * 4);
    rad = ang * Math.PI / 180;
    c = lcols[i % lcols.length];
    el = document.createElement("i"); el.className = "chp";
    el.style.setProperty("--dx", (Math.sin(rad) * dist).toFixed(1) + "px");
    el.style.setProperty("--dy", (-Math.cos(rad) * dist).toFixed(1) + "px");
    el.style.setProperty("--rot", Math.round(Math.random() * 150 - 75) + "deg");
    el.style.setProperty("--dur", dur.toFixed(2) + "s");
    el.style.setProperty("--dl", dl.toFixed(2) + "s");
    el.style.setProperty("--sz", sz + "px");
    el.style.setProperty("--pc", c[0]); el.style.setProperty("--pc2", c[1]); el.style.setProperty("--pg", c[2]);
    frag.appendChild(el);
  }
  var starCols = isPipi ? ["#f3e8ff","#c9a6ff","#ffe9a8"] : (isTreasure ? ["#fff8cc","#ffe27a","#fff3b0","#bfe8ff","#ff9ad8","#ffd24a"] : (cryN > 0 ? ["#fff3b0","#d6bcff","#ffe27a","#b79aff"] : ["#fff3b0","#ffe27a","#fffbe0"]));
  var starN = isTreasure ? 16 : (cryN > 0 ? 10 : 8);
  for(i = 0; i < starN; i++){
    ang = (-66 + 132 * i / (starN - 1)) + (Math.random() * 12 - 6);
    dist = 46 + Math.random() * 56;
    dur = 0.78 + Math.random() * 0.36;
    dl = 0.04 + Math.random() * 0.16;
    sz = 9 + Math.round(Math.random() * 6);
    rad = ang * Math.PI / 180;
    el = document.createElement("i"); el.className = "chp sd";
    el.textContent = (i % 3 === 1) ? "\u2727" : "\u2726";   /* ✧ / ✦ */
    el.style.setProperty("--dx", (Math.sin(rad) * dist).toFixed(1) + "px");
    el.style.setProperty("--dy", (-Math.cos(rad) * dist).toFixed(1) + "px");
    el.style.setProperty("--rot", Math.round(Math.random() * 120 - 60) + "deg");
    el.style.setProperty("--dur", dur.toFixed(2) + "s");
    el.style.setProperty("--dl", dl.toFixed(2) + "s");
    el.style.setProperty("--sz", sz + "px");
    el.style.setProperty("--pc", starCols[i % starCols.length]);
    frag.appendChild(el);
  }

  /* ⓷ 주인공 오브젝트 — 상자 입구에서 뿅! 솟아오르는 💎 수정(SVG)과 ⚡ 번개(SVG)
     · 수정 보상(cry>0): 💎 왼쪽 위 · ⚡ 오른쪽 위로 살짝 포물선(서로 겹침 0)
     · 일반 상자(cry===0): 황금 ⚡ 하나가 입구에서 위로 뿅! */
  var k = sr.width > 480 ? 1.16 : 1;
  if(isTreasure) k *= 1.14;
  var upMax = Math.max(46, ry - 16);
  var dx = Math.min(58, Math.max(40, io.offsetWidth * 0.2));
  var addHero = function(kind, ax, ay, size, dur, dl){
    var arc = document.createElement("span"); arc.className = "char " + kind;
    arc.style.setProperty("--ax", ax.toFixed(1) + "px");
    arc.style.setProperty("--ay", ay.toFixed(1) + "px");
    arc.style.setProperty("--dur", dur.toFixed(2) + "s");
    arc.style.setProperty("--dl", dl.toFixed(2) + "s");
    arc.style.setProperty("--s", size.toFixed(1) + "px");
    arc.style.setProperty("--glow", kind === "gem" ? "rgba(150,120,255,.95)" : "rgba(255,206,70,.95)");
    var inner = document.createElement("span"); inner.className = "chi " + kind;
    inner.innerHTML = kind === "gem" ? CHEST_SVG_GEM : CHEST_SVG_BOLT;
    arc.appendChild(inner);
    frag.appendChild(arc);
  };
  if(cryN > 0 || isTreasure){
    /* 🪙 v3.6.83 — 10,000 EXP 보물상자는 💎 수정 + ⚡ 번개 둘 다 뿅! (더 화려하게) */
    addHero("gem", -dx, -Math.min(108, upMax), 54 * k, 1.02, 0);
    addHero("bolt", dx, -Math.min(98, upMax), 46 * k, 0.96, 0.08);
  }else{
    addHero("bolt", 0, -Math.min(114, upMax), 56 * k, 0.98, 0.03);
  }
  burst.appendChild(frag);

  /* ⓸ 결과 칩(#chestPts · #chestCry) — 아래 제자리에서 부드럽게 pop-in (scale .8 → 1.03 → 1) */
  var ptsE = $("#chestPts"), cryE = $("#chestCry");
  if(ptsE) ptsE.classList.remove("pop");
  if(cryE) cryE.classList.remove("pop");
  void burst.offsetWidth;
  if(ptsE && !ptsE.hidden) ptsE.classList.add("pop");
  if(cryE && !cryE.hidden) cryE.classList.add("pop");
}function chestSndTick(){
  try{
    if(typeof tpAudio !== "function" || typeof tpTone !== "function") return;
    var ac = tpAudio(); if(!ac) return;
    var t = ac.currentTime;
    tpTone(ac, 880, t, 0.07, "square", 0.05); tpTone(ac, 1174.66, t + 0.07, 0.09, "square", 0.05);
  }catch(e){}
}function chestTap(){
  /* 상자·[열기!] 버튼: 닫힌 상자는 열고, 다 연 뒤([확인!])에는 닫습니다 */
  if(!CHESTOPEN) return;
  if(CHESTPHASE === "closed") chestOpen();
  else if(CHESTPHASE === "opened") chestClose();
}function chestOpen(){
  if(!CHESTOPEN || CHESTPHASE !== "closed") return;
  CHESTPHASE = "opening";
  var it = CHESTOPEN, card = $("#chestCard");
  if(card){ card.classList.remove("opened"); card.classList.add("shake"); }
  if(SOUND) chestSndTick();
  if(CHEST_TIMER) clearTimeout(CHEST_TIMER);
  CHEST_TIMER = setTimeout(function(){ CHEST_TIMER = null; chestReveal(it); }, 260);
}function chestReveal(it){
  if(!CHESTOPEN || CHESTOPEN.key !== it.key) return;
  CHESTPHASE = "opened";
  var card = $("#chestCard");
  if(card){ card.classList.remove("shake"); card.classList.add("opened"); }
  var gain = 0, showAmt = 0, why = "";
  var isPipi = it.t === "pipi", isTreasure = it.t === "chest" && it.kind === "treasure";
  var binfo = it.t === "bonus" ? CHEST_BONUS[it.kind] : null;
  if(it.t === "chest"){
    var g = walletGifts().filter(function(x){ return x && String(x.id) === String(it.gid); })[0];
    var amt = g ? (Number(g.amount) || walletGiftAmount(g.m)) : (Number(it.amount) || 0);
    showAmt = amt;
    if(g && !g.claimedAt){
      g.claimedAt = new Date().toISOString();
      g.kind = chestKindOf(g.m);
      walletMirror();
      gain = amt;
      var nm = isTreasure ? "보물상자" : "선물상자";
      addPoints(amt, (isTreasure ? "🪙 " : "🎁 ") + fmtP(g.m) + " EXP " + nm + " 열기 +" + fmtP(amt) + " EXP");
      try{ syncPush(); }catch(e){}
    }
  }else if(it.t === "pipi"){
    var cur = pipiFind(it.key);
    if(cur){
      var wasNew = cur.nw;
      showAmt = Math.max(0, cur.amount);
      why = cur.why || "";
      pipiMarkSeen(cur);
      gain = wasNew ? showAmt : 0;
      checkWalletMilestones();
    }
  }else if(binfo){
    /* 👑🌟 v3.6.47 — 보너스 상자: 열면 바로 지급하고 오늘 받은 날짜를 적습니다
       💎 v3.6.57 — 올클리어·생활 10칸 상자는 💎 수정 +1개도 함께 (하루 한 번 · 날짜:종류 키로 중복 방지) */
    showAmt = Math.max(0, Math.round(Number(binfo.pts) || 0));
    gain = showAmt;
    if(showAmt > 0) addPoints(showAmt, binfo.label);
    var bday = todayStr();
    S[binfo.key] = bday;
    /* 💎 v3.6.125 — 올클리어 상자는 수정 2개(cry:2) → 키를 cry 개수만큼 (같은 날 중복은 키·날짜로 막힘 · v3.6.125 생활 10칸 상자도 cry:2) */
    if(binfo.cry){ crystalGiftAdd(bday, it.kind); for(var _ci = 2; _ci <= binfo.cry; _ci++) crystalGiftAdd(bday, it.kind + ":ev" + _ci); }
    save();
    try{ syncPush(); }catch(e){}
  }
  var banner = $("#chestBanner"), title = $("#chestTitle"), sub = $("#chestSub"), pts = $("#chestPts"), msg = $("#chestMsg"), btn = $("#chestBtn");
  if(isPipi){
    if(banner) banner.textContent = "칭찬 선물을 열었어!";
    if(title) title.textContent = "짜잔! 피피 칭찬 선물!";
    if(sub) sub.textContent = "피피가 래현이를 칭찬했어!";
    if(msg){ msg.hidden = false; msg.textContent = "🌟 " + (why || "피피가 칭찬했어요!"); }
  }else if(binfo){
    if(banner) banner.textContent = binfo.obanner;
    if(title) title.textContent = binfo.otitle;
    if(sub) sub.textContent = binfo.osub;
  }else if(isTreasure){
    if(banner) banner.textContent = "보물상자를 열었어!";
    if(title) title.textContent = "🪙 보물상자를 열었어!";
    if(sub) sub.textContent = fmtP(it.m) + " EXP 달성! 정말 대단해 🎉";
  }else{
    if(banner) banner.textContent = "선물상자를 열었어!";
    if(title) title.textContent = "🎁 선물상자를 열었어!";
    if(sub) sub.textContent = fmtP(it.m) + " EXP 모았어! 축하해 🎉";
  }
  if(pts){ pts.hidden = false; pts.textContent = "⚡ +" + fmtP(showAmt) + " EXP"; }
  /* 💎 v3.6.62~63 — 수정 보상이 있는 상자(cry>0)만 열 때 '💎 +1' 칩이 함께 보입니다(숫자+아이콘만 · 없으면 숨김 유지) */
  var cryEl = $("#chestCry");
  var cryN = (binfo && binfo.cry) ? binfo.cry : 0;
  if(cryEl){ cryEl.hidden = !cryN; cryEl.textContent = cryN ? ("💎 +" + cryN) : ""; }
  /* ⚔️ v3.6.49 → v3.6.60 — 선물상자(1,000P) 열면 '레벨업 & 무기 +1강 강화!' (5,000 EXP 자리면 '무기 진화!') · 보물상자(10,000P) 열면 '무기 진화!' 연출 */
  var up = $("#chestUp");
  if(up){
    if(it.t === "chest" && it.kind === "gift"){
      var evoStep = (typeof WEAPON_EVO_EXP !== "undefined" ? WEAPON_EVO_EXP : 5000);
      var evoHit = (Number(it.m) || 0) > 0 && ((Number(it.m) || 0) % evoStep === 0);
      up.hidden = false; up.className = "chest-up gift";
      up.textContent = evoHit ? "⚔️ 레벨업 & 무기 진화!" : "⚔️ 레벨업 & 무기 +1강 강화!";
    }else if(isTreasure){
      up.hidden = false; up.className = "chest-up treasure"; up.textContent = "✨ 무기 진화!";
    }else{
      up.hidden = true; up.textContent = ""; up.className = "chest-up";
    }
  }
  if(btn) btn.textContent = "확인";
  chestBurstFx(it, cryN);   /* 🎁 v3.6.63 — 상자 입구에서 💎·⚡ 뿅! + 아래 결과 칩 pop-in */
  try{ tpSndWin(); }catch(e){}
  setTimeout(function(){ try{ chime(true); }catch(e){} }, 160);
  /* 🪙 v3.6.83 — 10,000 EXP 보물상자: 보석·황금·왕관 폭죽을 세 번에 걸쳐 더 화려하게 */
  if(isTreasure){
    burst(30, ["💎","🪙","👑","✨","🎉"]);
    setTimeout(function(){ burst(26, ["💎","🪙","👑","✨","🌟"]); }, 260);
    setTimeout(function(){ burst(22, ["💎","🪙","✨","🎉","⭐"]); }, 540);
  }else{
    burst(30, isPipi ? ["💜","🌟","✨","🎉","💖"] : ["⚡","✨","⭐","🎉","✨"]);
    setTimeout(function(){ burst(24, isPipi ? ["💜","⭐","🎉","✨"] : ["⚡","💛","✨","💫"]); }, 300);
  }
  try{ if(navigator.vibrate) navigator.vibrate([40,60,40,60,140]); }catch(e){}
  if(gain > 0) flyPoints(gain, {x: innerWidth/2, y: innerHeight*0.42});
  renderGauge(); renderHome(); updatePtsBadge();
  if(VIEW === "request") renderRequestPane();
}function chestClose(){
  if(CHEST_TIMER){ clearTimeout(CHEST_TIMER); CHEST_TIMER = null; }
  CHESTOPEN = null; CHESTPHASE = "closed";
  var pop = $("#chestPop"); if(pop){ pop.hidden = true; pop.setAttribute("aria-hidden", "true"); }
  var card = $("#chestCard"); if(card) card.classList.remove("opened", "shake");
  var up = $("#chestUp"); if(up){ up.hidden = true; up.textContent = ""; up.className = "chest-up"; }
  var ptsC = $("#chestPts"); if(ptsC){ ptsC.classList.remove("pop"); }
  var cryC = $("#chestCry"); if(cryC){ cryC.classList.remove("pop"); }
  chestBurstClear();
  renderHome(); if(VIEW === "request") renderRequestPane();
  try{ if(!$("#study").hidden && TP.started && !TP.done) tpFocus(); }catch(e){}
  setTimeout(chestPump, 80);
}function chestOpenFromCard(kind, id){
  if(CHESTOPEN) return;
  var it = null;
  if(kind === "chest"){
    var g = walletGifts().filter(function(x){ return x && String(x.id) === String(id); })[0];
    if(!g || g.claimedAt) return;
    var m = Number(g.m) || 0;
    it = {key:"g:" + g.id, t:"chest", gid:String(g.id), m:m, kind:chestKindOf(m), amount:Number(g.amount) || walletGiftAmount(m)};
  }else if(kind === "pipi"){
    var p = pipiFind(id);
    if(!p) return;
    it = Object.assign({t:"pipi"}, p);
  }
  if(!it) return;
  chestShow(it);
}/* 서버가 hanjaRound 를 아이 값 그대로 저장하는 것을 이용해 선물 수령 기록을 미러링합니다 */
function walletMergeServer(src){
  if(!Array.isArray(src)) return 0;
  var list = walletGifts(), byId = {}, added = 0;
  list.forEach(function(g){ if(g && g.id) byId[String(g.id)] = g; });
  src.forEach(function(s){
    if(!s || !s.id) return;
    var m = Number(s.m) || 0;
    if(m < 1000) return;
    /* v3.6.45 — 소급 폭격 방지: 기준점(chestLastK) 이하의 옛 미수령 선물은 되살리지 않습니다 */
    if(!s.claimedAt && typeof S.chestLastK === "number" && isFinite(S.chestLastK) && m <= S.chestLastK) return;
    var cur = byId[String(s.id)];
    if(!cur){
      var g = {id:String(s.id), m:m, kind:chestKindOf(m), amount:Number(s.amount) || walletGiftAmount(m),
               at:s.at || new Date().toISOString(), claimedAt:s.claimedAt || null,
               dismissedAt:s.dismissedAt || null};
      list.push(g); byId[g.id] = g; added++;
      return;
    }
    if(!cur.claimedAt && s.claimedAt){ cur.claimedAt = s.claimedAt; added++; }   /* 받은 기록은 합집합 */
    if(!cur.dismissedAt && s.dismissedAt){ cur.dismissedAt = s.dismissedAt; added++; }   /* v3.6.19 정리(숨김)도 합집합 */
  });
  if(added) list.sort(function(a, b){ return (Number(a.m)||0) - (Number(b.m)||0); });
  return added;
}/* 🎁 v3.6.45 — 1,000P / 10,000P 단위를 '앞으로 새로 넘을 때' 상자가 도착합니다.
   · 최초 1회는 현재 천 단위를 기준점(S.chestLastK)으로 잡아 지나간 과거 천 단위는 소급 폭격하지 않습니다.
   · 1,000P 배수(10,000P 배수 제외) → 🎁 선물상자(+100P) · 10,000P 배수 → 🪙 보물상자(+500P)
   v3.6.29 — quiet=true 는 서버 사본을 받아들이는 중(applyServer)에 부르는 길입니다(연쇄 저장 없이 로컬에만). */
function checkWalletMilestones(quiet){
  var pts = walletPoints();
  if(typeof S.chestLastK !== "number" || !isFinite(S.chestLastK) || S.chestLastK < 0){
    if(pts >= CHEST_UNIT || Number(S.earned) > 0 || (Array.isArray(S.history) && S.history.length > 0)){
      chestInitBaseline(pts);
      if(quiet){ try{ localStorage.setItem(LS_KEY, JSON.stringify(S)); }catch(e){} }
      else save();
    }
    chestQueueRefresh();
    return 0;
  }
  var top = Math.floor(pts / CHEST_UNIT) * CHEST_UNIT;
  var last = Math.floor(S.chestLastK / CHEST_UNIT) * CHEST_UNIT;
  var added = 0;
  if(top > last){
    var list = walletGifts();
    for(var m = last + CHEST_UNIT; m <= top; m += CHEST_UNIT){
      if(walletGiftOf(m)) continue;
      list.push({id:"g" + m, m:m, kind:chestKindOf(m), amount:walletGiftAmount(m), at:new Date().toISOString(), claimedAt:null});
      added++;
    }
    S.chestLastK = top;
    if(added){
      list.sort(function(a, b){ return (Number(a.m)||0) - (Number(b.m)||0); });
      walletMirror();
      if(quiet){ try{ localStorage.setItem(LS_KEY, JSON.stringify(S)); }catch(e){} }
      else save();
      if(!SYNC.boot){ renderGiftBox(); renderHome(); }
    }
  }
  chestQueueRefresh();
  return added;
}function walletGiftCard(g){
  var done = !!g.claimedAt;
  var big = Number(g.amount) >= 500;
  var ms = Date.parse(g.at || "");
  return '<div class="rqcard gift' + (big ? " big" : "") + (done ? " done" : "") + '" data-gift="' + esc(g.id) + '">'
    + '<div class="rqrow"><span class="rqkind">' + (big ? ("🎉 " + fmtP(g.m) + " EXP 축하 선물") : "🎁 축하 선물") + '</span>'
    + '<span class="rqrowR">' + (done
        ? '<span class="rqst ok">수령 완료 ✓</span>'
          + '<button class="rqgdel" data-act="walletDismiss" data-id="' + esc(g.id) + '"'
          + ' aria-label="이 선물 카드 지우기" title="지우기">✕</button>'
        : '<span class="rqnewb">NEW</span>') + '</span></div>'
    + '<div class="rqmomp"><span class="rqpts">+' + fmtP(g.amount) + ' EXP</span>'
    + '<span class="rqwhy">' + esc(expUnit(fmtP(g.m) + ' EXP')) + ' 모았어! 축하해 🎉</span></div>'
    + '<div class="rqfoot"><span class="rqmeta">' + (isNaN(ms) ? "" : whenStr(ms)) + '</span>'
    + (done ? '<span class="rqok gray">지갑에 넣었어 ✓</span>'
            : '<button class="rqok giftbtn" data-act="walletClaim" data-id="' + esc(g.id) + '">🎁 지갑에 넣기 (+' + fmtP(g.amount) + ' EXP)</button>')
    + '</div></div>';
}/* 💌 편지함 맨 위 '축하 선물' 칸 — 아직 안 받은 선물을 먼저, 받은 선물은 최근 2개만 남깁니다 */
function renderGiftBox(){
  var box = $("#rqGifts"); if(!box) return;
  var all = walletGifts().slice().sort(function(a, b){ return (Number(a.m)||0) - (Number(b.m)||0); });
  var un = all.filter(function(g){ return !g.claimedAt; });
  /* v3.6.19 — ✕ 로 정리한(dismissedAt) 카드는 화면에서만 숨깁니다. 선물 객체는 남겨 두어 다시 생기지 않습니다 */
  var got = all.filter(function(g){ return !!g.claimedAt && !g.dismissedAt; }).slice(-2).reverse();
  var list = un.concat(got);
  if(!list.length){ box.hidden = true; box.innerHTML = ""; return; }
  box.hidden = false;
  box.innerHTML = '<div class="rqgift-head">🎁 래현이에게 온 축하 선물 <b>' + un.length + '개</b>'
    + '<span>' + (un.length ? "받고 싶을 때 ‘지갑에 넣기’를 눌러 봐!"
               : (got.length ? "다 받았어! 다 받은 카드는 ✕ 로 정리할 수 있어 💪"
                             : "다 받았어! 다음 선물을 모아 보자 💪")) + '</span></div>'
    + list.map(function(g){
        return '<div class="gsw" data-gift-id="' + esc(g.id) + '"' + (g.claimedAt ? ' data-done="1"' : '') + '>'
          + walletGiftCard(g) + '</div>';
      }).join("");
}/* 🎁 v3.6.19 — 다 받은 선물 카드 정리(✕ 버튼·좌우 슬라이딩 공통).
   선물 객체는 지우지 않고 dismissedAt 만 남겨 화면에서만 감춥니다(다시 생성되지 않게). 포인트는 그대로. */
function giftDismiss(id){
  var g = walletGifts().filter(function(x){ return x && String(x.id) === String(id); })[0];
  if(!g || !g.claimedAt || g.dismissedAt) return false;
  g.dismissedAt = new Date().toISOString();
  walletMirror();
  save();
  renderGiftBox();
  renderHome();
  toast("🎁 선물 카드 정리 완료 — 받은 포인트는 지갑에 그대로 있어!");
  return true;
}
/* ══════════ 🌟 엄마가 준 포인트 (v3.4) ══════════
   다이어리의 ➕ 칭찬 / ➖ 차감은 포인트 내역(S.history)에
   '🌟 엄마 칭찬 · 이유' / '➖ 엄마 차감 · 이유'로 남습니다.
   v3.3의 홈 한 줄 칭찬 카드는 없애고, 💌 포인트 신청♡ 화면에서 개별 카드 + NEW로 보여 줍니다.
   확인한 항목은 이 기기의 localStorage(rq_mom_seen = 확인한 항목 id 목록)에만 남깁니다. */
const PR_SEEN = "rq_praise_seen";       /* v3.3까지 쓰던 마지막 확인 시각(처음 한 번 이어받기용) */const MOM_SEEN = "rq_mom_seen";         /* 확인한 엄마 포인트 항목 id 목록 */var MOM_SEEN_CACHE = null;/* ✉️/📋 미션 승인 내역 접두어 — v3.4까지 '✉️ 비밀미션', v3.4.2부터 '📋 오늘의 미션'도 알아본다 */
const MISSION_LB = /^(?:✉️|📋)\s*(?:비밀\s*미션|오늘의\s*미션)/;function isMomGive(h){
  if(!h) return false;
  const lb = String(h.label || "");
  return /^🌟\s*엄마\s*칭찬/.test(lb) || /^➖\s*엄마\s*차감/.test(lb)
      || /^💌\s*포인트\s*신청\s*승인/.test(lb) || MISSION_LB.test(lb);
}/* 💌 포인트 신청 승인은 아이 신청 카드(✅ +NP · 엄마 답장)에 이미 보입니다 —
   같은 건이 「엄마가 준 포인트」 카드로 두 장 보이던 것을 막습니다 (v3.4.2 류류님) */
function isApproveGive(h){
  return /^💌\s*포인트\s*신청\s*승인/.test(String((h && h.label) || ""));
}/* 엄마가 준 포인트의 종류 — 칭찬 · 차감 · 신청 승인 · 미션 승인 */
function momKind(h){
  const lb = String((h && h.label) || "");
  if(/^🌟\s*엄마\s*칭찬/.test(lb)) return "praise";
  if(/^➖\s*엄마\s*차감/.test(lb)) return "minus";
  if(MISSION_LB.test(lb)) return "mission";
  if(/^💌\s*포인트\s*신청\s*승인/.test(lb)) return /✉️/.test(lb) ? "mission" : "approve";
  return "";
}function momKindLabel(h){
  const k = momKind(h);
  return k === "minus" ? "➖ 여왕 폐하의 삭감" : k === "approve" ? "📜 공적 보고서 승인"
       : k === "mission" ? "👑 여왕 폐하의 격려 서신" : "👑 여왕 폐하의 격려 서신";
}function momId(h){ return String((h && h.id) || (((h && h.at) || "") + "|" + ((h && h.label) || ""))); }function momGiveLogs(){
  return (Array.isArray(S.history) ? S.history : [])
    .filter(function(h){ return isMomGive(h) && !isApproveGive(h); })   /* 신청 승인은 신청 카드 한 곳에서만 */
    .sort(function(a,b){ return String(b.at||"").localeCompare(String(a.at||"")); });
}function momGiveWhy(h){
  return String((h && h.label) || "").replace(/^🌟\s*엄마\s*칭찬\s*/, "").replace(/^➖\s*엄마\s*차감\s*/, "")
    .replace(/^💌\s*포인트\s*신청\s*승인\s*/, "").replace(MISSION_LB, "")
    .replace(/^\s*·\s*/, "").replace(/^지난\s*신청\s*/, "").replace(/^·\s*/, "").trim();
}/* 이 폰에 적힌 확인 기록만 (서버 몫 빼고) */
function momSeenLocal(){
  var ids = [];
  try{
    var raw = localStorage.getItem(tkey(MOM_SEEN));
    if(raw != null){
      var a = JSON.parse(raw); ids = Array.isArray(a) ? a.map(String) : [];
    }else{
      var legacy = localStorage.getItem(tkey(PR_SEEN)) || "";
      if(legacy) ids = momGiveLogs().filter(function(h){ return String(h.at||"") <= legacy; }).map(momId);
      try{ localStorage.setItem(tkey(MOM_SEEN), JSON.stringify(ids)); }catch(e){}
    }
  }catch(e){ ids = []; }
  return ids;
}/* 이 폰 + 서버(S.kidSeen.mom) — 한 폰에서 확인하면 다른 폰도 확인함 ✓ (v3.4.5) */
function momSeenIds(){
  if(MOM_SEEN_CACHE) return MOM_SEEN_CACHE;
  MOM_SEEN_CACHE = kidUniq(momSeenLocal().concat(kidSeenBox().mom));
  return MOM_SEEN_CACHE;
}function momSaveSeenIds(ids){
  ids = kidUniq(ids);
  MOM_SEEN_CACHE = ids;
  try{ localStorage.setItem(tkey(MOM_SEEN), JSON.stringify(ids)); }catch(e){}
  var box = kidSeenBox();
  var u = kidUniq(box.mom.concat(ids));
  if(u.length !== box.mom.length){ box.mom = u; save(); }
}function isMomNew(h){ return momSeenIds().indexOf(momId(h)) < 0; }function momNewLogs(){ return momGiveLogs().filter(isMomNew); }/* 🌟 v3.6.45 — 피피 칭찬 포인트: 내역 라벨 '🌟 피피 칭찬 · 이유' 또는 pointRequests 의 sender='피피'/'pp'/'pipi' */
var PIPI_LB = /^(?:🌟|💖|✨)\s*피피\s*칭찬/;function isPipiGive(h){ return !!h && PIPI_LB.test(String(h.label || "")); }function pipiGiveLogs(){
  return (Array.isArray(S.history) ? S.history : [])
    .filter(isPipiGive)
    .sort(function(a,b){ return String(b.at||"").localeCompare(String(a.at||"")); });
}function pipiWhy(h){
  var t = String((h && h.label) || "").replace(PIPI_LB, "").replace(/^[\s·:\-]+/, "").trim();
  return t.replace(/\s*\(\s*[+\-−]?\s*\d+\s*P\s*\)\s*$/, "").trim();
}function isPipiReq(r){
  if(!r) return false;
  var s = String(r.sender || r.from || r.by || r.who || "").trim().toLowerCase();
  return s === "피피" || s === "pp" || s === "pipi";
}function pipiItems(){
  var out = [];
  pipiGiveLogs().forEach(function(h){
    var d = Math.round(Number(h.delta) || 0);
    out.push({key:"piph:" + momId(h), src:"hist", hid:momId(h), at:h.at || "", amount:d,
              why:pipiWhy(h), nw:isMomNew(h), h:h});
  });
  (Array.isArray(S.pointRequests) ? S.pointRequests : []).forEach(function(r){
    if(!isPipiReq(r)) return;
    if(r.status !== "ok" && r.status !== "no") return;
    var d = Math.round(Number(r.award || r.want) || 0);
    out.push({key:"pipr:" + rqSeenId(r), src:"req", rid:rqSeenId(r), at:r.at || "", amount:d,
              why:(String(r.memo || "").trim() || String(r.say || "").trim() || "피피가 칭찬했어요!"), nw:isReqNew(r), r:r});
  });
  out.sort(function(a,b){ return String(b.at||"").localeCompare(String(a.at||"")); });
  return out;
}function pipiNewItems(){ return pipiItems().filter(function(it){ return it.nw; }); }function pipiFind(key){
  return pipiItems().filter(function(it){ return it.key === String(key); })[0] || null;
}function pipiMarkSeen(it){
  if(!it) return;
  if(it.src === "hist"){
    var h = it.h || (Array.isArray(S.history) ? S.history.filter(function(x){ return isPipiGive(x) && momId(x) === it.hid; })[0] : null);
    if(h) momMarkSeen([h]);
  }else{
    var r = it.r || (Array.isArray(S.pointRequests) ? S.pointRequests.filter(function(x){ return isPipiReq(x) && rqSeenId(x) === it.rid; })[0] : null);
    if(r) rqMarkReqSeen(r);
  }
}/* 💖 확인 전까지는 표시 포인트를 올리지 않는다 (v3.4.2 류류님: "래현이가 포인트 답장을 확인해야 포인트 추가가 되는걸로")
   · 신청 승인 답장은 pointRequests에서 한 번만(award), 승인 내역(history의 💌 포인트 신청 승인)은
     momGiveLogs()가 이미 빼므로 두 번 세지 않는다.
   · ➖ 엄마 차감은 보류하지 않는다(음수는 그대로). */
function pendingPts(){
  var sum = 0;
  var reqs = Array.isArray(S.pointRequests) ? S.pointRequests : [];
  reqs.forEach(function(r){
    if(r.status === "ok" && isReqNew(r)) sum += Math.max(0, Math.round(Number(r.award) || 0));
  });
  momGiveLogs().forEach(function(h){
    if(isMomNew(h) && Number(h.delta) > 0) sum += Math.round(Number(h.delta));
  });
  pipiGiveLogs().forEach(function(h){
    if(isMomNew(h) && Number(h.delta) > 0) sum += Math.round(Number(h.delta));
  });
  return Math.max(0, sum);
}/* 아이 화면에 보이는 현재 포인트 — 확인 전 엄마 지급분을 빼고 */
function shownPoints(){ return Math.max(0, Math.round(Number(S.points) || 0) - pendingPts()); }/* 💖 확인 순간: 화면 포인트가 확 올라가며 축하 */
function rqConfirmFx(gain){
  renderRequestPane(); renderHome(); renderGauge();
  checkWalletMilestones();     /* 🎁 v3.6.45 — 확인으로 천 단위를 넘으면 새 상자 */
  if(gain > 0){
    burst(18, ["💖","🌟","🎉","✨"]); chime(true);
    flyPoints(gain, {x: innerWidth/2, y: innerHeight*0.35});
  }else{
    burst(10, ["💖","🌟"]);
  }
}function momMarkSeen(list){
  var ids = momSeenIds().slice();
  (list || []).forEach(function(h){ var id = momId(h); if(ids.indexOf(id) < 0) ids.push(id); });
  if(ids.length > 400) ids = ids.slice(-400);
  momSaveSeenIds(ids);
}
function updateHeaderSub(){
  const t = todayStr();
  if(VIEW !== "home"){ return; }
  /* v3.6.33 — 완료는 엄마가 🔄 완료 리셋할 때까지 유지되므로 오늘/전체를 구분해 셉니다 */
  const clearedToday = S.missions.filter(m=>misClearedToday(m, t)).length;
  const clearedAll = S.missions.filter(misCleared).length;
  const wc = walletCompleted();
  /* v3.6.21 — ‘1만P N회 달성’은 그대로 두고, 나머지는 다정한 응원 문구를 섞어 보여 줍니다 */
  $("#brandsub").textContent = wc >= 1 ? (fmtP(walletStep()) + " EXP " + wc + "회 달성! 🎉")
    : (!S.missions.length ? pickByDay(ENCOURAGE.none, "none")
    : (clearedAll ? ((clearedToday ? "오늘 " + clearedToday + "개 클리어! "
                                  : "미션 " + clearedAll + "개 클리어! ") + pickByDay(ENCOURAGE.done, "done"))
    : pickByDay(ENCOURAGE.todo, "todo")));
}
/* ── 미션 ─────────────────────────────── */
/* 📋 오늘의 미션 (2026-12-09 류류님: "미션을 오늘 숙제장으로 하게 '오늘의미션'으로 … 최대 10개")
   #172 (2026-12-11) 개수 제한(MISSION_MAX=10)을 없앴다 — 엄마가 넣은 미션을 모두 보여 준다. */
function missionList(){ return (Array.isArray(S.missions) ? S.missions : []); }/* ══════════ 🔄 v3.6.33 (2026-12-18 류류님) — 미션 완료는 '하루'에 묶지 않습니다 ══════════
   전에는 clearedAt === todayStr() 로 비교해서 **새벽 2시(KST) 날짜가 바뀌면 완료(회색 ✓)가 저절로 풀렸습니다.**
   이제 완료는 clearedAt 이 있으면 그대로 유지되고, 엄마가 다이어리 👾 퀘스트에서 `🔄 완료 리셋`을 눌러
   clearedAt 을 null 로 내려보낼 때만 다시 도전할 수 있어요(서버 quest_mom_apply 'missions' 그대로).
   ⏳ 확인 대기(pendingAt)도 엄마가 확인/되돌리기 전까지 그대로 남습니다.
   ※ 오늘 획득 포인트 · 오늘 한자(dayOk) · 단어장 같은 **일일 통계는 02:00 KST 경계 그대로**입니다. */
function misCleared(m){ return !!(m && m.clearedAt); }function misWaiting(m){ return !!(m && m.pendingAt) && !misCleared(m); }function misClearedToday(m, t){ return misCleared(m) && dayOfTs(m.clearedAt) === String(t || todayStr()); }/* v3.6.27 — 🎨 미션별 6색(엄마 다이어리에서 고른 색). 색 이름 없이 색만.
   읽는 순서: 미션 객체의 color → 엄마 설정 goal.misColors[미션id] → 보라(기본).
   quest_mom_apply('missions') 가 mission 객체의 모르는 필드를 떨어뜨릴 수 있어
   엄마 다이어리는 같은 색을 goal.misColors 에도 넣어 보냅니다(goal 은 통째로 저장됨). */
var MIS_COLORS = ["purple","blue","orange","teal","pink","yellow"];function missionColor(m){
  var c = (m && m.color) || "";
  if(!c && m && m.id && S.goal && S.goal.misColors && typeof S.goal.misColors === "object") c = S.goal.misColors[m.id];
  c = String(c || "").toLowerCase();
  return MIS_COLORS.indexOf(c) >= 0 ? c : "purple";
}
/* ══════════ 🛡️ v3.6.34 자동 퀘스트 배지 (류류님 2026-12-18 최종 확정 — 색·포인트 기준 자동 표시) ══════════
   · 청록(teal)            → ⚔️ 영어 퀘스트
   · 파랑(blue)            → 🗡️ 학교 퀘스트  (v3.6.37 — 류류님 확정: 쌍검 대신 단검)
   · 분홍(pink)            → 🐦‍🔥 원정대 출동
   · 500P 이상 / 보라·노랑 → 👑 보스 퀘스트
   · 그 외(주황 등 기본 색) → ⭐ 일반 퀘스트
   v3.6.41 — 왼쪽 큰 메달에 이미 같은 아이콘이 크게 들어가므로 **배지 글자에는 이모지를 뺍니다**(류류님 `#68503`).
   아이콘은 `icon`(메달), 글자는 `badge`(알약) — 이 표 하나만 바꾸면 함께 바뀝니다. */
var QKIND = {
  en:     {key:"en",     badge:"영어 퀘스트",   icon:"⚔️"},
  school: {key:"school", badge:"학교 퀘스트",   icon:"🗡️"},
  attend: {key:"attend", badge:"원정대 출동",   icon:"🐦‍🔥"},
  boss:   {key:"boss",   badge:"보스 퀘스트",   icon:"👑"},
  normal: {key:"normal", badge:"일반 퀘스트",   icon:"⭐"}
};var QKIND_BOSS_PTS = 500;function questKind(m){
  var pts = Number(m && m.pts) || 0;
  var col = missionColor(m);
  if(pts >= QKIND_BOSS_PTS) return QKIND.boss;   /* 큰 미션은 색보다 먼저 보스 */
  if(col === "teal") return QKIND.en;
  if(col === "blue") return QKIND.school;
  if(col === "pink") return QKIND.attend;
  if(col === "purple" || col === "yellow") return QKIND.boss;
  return QKIND.normal;
}function qRewardCoin(pts){ return "⚡"; }   /* 🌌 v3.6.56 — 보상 아이콘은 금액과 상관없이 ⚡ EXP 하나로 통일 */
/* ══════════ 📚 v3.6.36 교재 3종(Reading Planet · Pathways · Lemonade War) — 평면 책 표지(루비 제외) ══════════
   v3.6.37 — 약어는 **괄호 없이** 써도 되게 단어 경계로 찾습니다(류류님: `rp 문제풀기`·`pw 온라인`).
   앞뒤가 영문자만 아니면 매칭(`rp단어외우기` 처럼 한글이 붙어도 OK) — `(rp)`·`(pw)`·`(lw)` 도 그대로.
   · Reading Planet — rp · (RP) · Reading Planet
   · Pathways       — pw · (PW) · (pathways) · Pathways
   · Lemonade War   — lw · (LW) · 레모네이드 · Lemonade      (RW 는 v3.6.37 에서 뺐습니다)
   v3.6.41 — 표지가 3D 책 → **평면 책 표지**(202×256·196×256·180×256 둥근 모서리 WebP)로 바뀌고,
     왼쪽 큰 메달(qcrest)은 다시 퀘스트 종류 아이콘(⚔️·🗡️·…)을 쓰고 **미션 제목 안의 rp/pw/lw 글자 자리**에
     이 표지를 글줄 높이의 인라인 `<img class="qbook-in">` 로 넣습니다(류류님 `#68492`).
   tok — 제목 안에서 표지로 바꿀 토막(괄호 친 `(RP)` 는 괄호째, 약어·책 이름은 단어 경계). */
var QBOOK = [
  {key:"rp",       label:"Reading Planet", icon:"assets/icon_rp.webp",       w:196, h:256,
   re:/(^|[^a-z])rp([^a-z]|$)|reading\s*planet/i,
   tok:/(^|[^A-Za-z])(?:\(\s*rp\s*\)|\[\s*rp\s*\]|rp(?![A-Za-z])|reading\s*planet)/gi},
  {key:"pathways", label:"Pathways",       icon:"assets/icon_pathways.webp", w:202, h:256,
   re:/(^|[^a-z])pw([^a-z]|$)|pathways/i,
   tok:/(^|[^A-Za-z])(?:\(\s*pw\s*\)|\[\s*pw\s*\]|pw(?![A-Za-z])|pathways)/gi},
  {key:"lemonade", label:"Lemonade War",   icon:"assets/icon_lemonade.webp", w:180, h:256,
   re:/(^|[^a-z])lw([^a-z]|$)|레모네이드|lemonade/i,
   tok:/(^|[^A-Za-z])(?:\(\s*lw\s*\)|\[\s*lw\s*\]|lw(?![A-Za-z])|레모네이드|lemonade)/gi},
  /* 🧮 v3.6.125 — 초등수학 3-1 그림으로 개념 잡는 초등수학 (류류님 사진) · `수3-1`·`수 3-1`·`수학 3-1`·`(수3-1)` 등 변형 허용 */
  {key:"math31",   label:"초등수학 3-1",     icon:"assets/icon_math31.webp",   w:180, h:256,
   re:/(?:수학?)\s*3\s*[-–—·ㆍ.]\s*1/,
   tok:/(?:\(\s*수학?\s*3\s*[-–—·ㆍ.]\s*1\s*\)|\[\s*수학?\s*3\s*[-–—·ㆍ.]\s*1\s*\]|수학?\s*3\s*[-–—·ㆍ.]\s*1)/g}
];function questBook(m){
  var t = String((m && m.title) || "");
  for(var i = 0; i < QBOOK.length; i++){ if(QBOOK[i].re.test(t)) return QBOOK[i]; }
  return null;
}/* v3.6.41 — 미션 제목을 HTML 로: rp/pw/lw(또는 책 이름) 자리에 평면 표지 인라인 그림을 끼워 넣고,
   나머지 글자는 esc() 로 그대로 안전하게. len 은 그림을 2글자로 센 화면 글자 수(긴 제목 .long 판단용). */
function bookTitleInfo(title){
  var raw = String(title == null ? "" : title);
  var book = null;
  for(var i = 0; i < QBOOK.length; i++){ if(QBOOK[i].re.test(raw)){ book = QBOOK[i]; break; } }
  if(!book) return {html: esc(raw), len: Array.from(raw).length, book: null};
  var rx = new RegExp(book.tok.source, "gi");
  var out = "", last = 0, len = 0, m;
  while((m = rx.exec(raw))){
    if(!m[0].length){ rx.lastIndex++; continue; }
    var pre = m[1] || "";
    var s = m.index, e = s + m[0].length;
    var seg = raw.slice(last, s) + pre;
    out += esc(seg) + '<img class="qbook-in" src="' + book.icon + '" alt="' + esc(book.label) + '" width="' + book.w + '" height="' + book.h + '">';
    len += Array.from(seg).length + 2;
    last = e;
  }
  var tail = raw.slice(last);
  out += esc(tail); len += Array.from(tail).length;
  return {html: out, len: len, book: book};
}
/* ⚔️ 오늘의 퀘스트 EXP 게이지 HUD — N/M 클리어 · 분할 EXP 바(퀘스트 1개 = 1칸) · 남은 퀘스트 수 */
function renderQuestHud(mis){
  const hud = $("#questHud");   /* 🌌 v3.6.56 — 맨 아래 안내 줄(#questTip) 삭제 · 길게 눌러 취소는 그대로 */
  if(!mis || !mis.length){
    if(hud) hud.hidden = true;
    return;
  }
  if(hud) hud.hidden = false;
  const cleared = mis.filter(misCleared);
  const wait = mis.filter(misWaiting);
  const clearedN = cleared.length, waitN = wait.length;
  const exp = cleared.reduce((a, m) => a + misRewardPts(m), 0);   /* 🎓 v3.6.122 — 학원 미션은 체크해서 받은 실제 EXP */
  const expMax = mis.reduce((a, m) => a + misMaxPts(m), 0);
  const left = Math.max(0, mis.length - clearedN - waitN);   /* ⏳ 확인 중은 도전을 마친 것 (홈 카운트와 같은 규칙) */
  const nEl = $("#qhudN"); if(nEl) nEl.textContent = clearedN + "/" + mis.length;
  const expEl = $("#qhudExp"); if(expEl) expEl.textContent = fmtP(exp);
  const maxEl = $("#qhudExpMax"); if(maxEl) maxEl.textContent = fmtP(expMax);
  const leftEl = $("#qhudLeft"); if(leftEl) leftEl.textContent = left;
  const xp = $("#qhudXp");
  if(xp){
    /* v3.6.41 — 미션 순서(m[i])대로가 아니라 **왼쪽부터 개수대로** 채웁니다(류류님 `#68525`):
       4·5번 미션을 먼저 깨도 1·2번째 칸이 차오르게 — ①~clearedN 칸 on ②그 다음 waitN 칸 wt ③나머지 빈칸 */
    xp.innerHTML = mis.map(function(m, i){
      const cls = i < clearedN ? " on" : (i < clearedN + waitN ? " wt" : "");
      return '<span class="qhud-seg' + cls + '"></span>';
    }).join("");
    xp.setAttribute("aria-label", "경험치 " + fmtP(exp) + " / " + fmtP(expMax) + ", " + mis.length + "칸 중 " + clearedN + "칸 클리어"
      + (waitN ? " · " + waitN + "칸 엄마 확인 중" : ""));
  }
}
/* 🛡️ v3.6.34 RPG 퀘스트 카드 1장 — 완료(clear) / 확인 대기(pend) / 미완료(버튼 '완료!' — v3.6.35) */
function missionCardHTML(m, i, today){
  const kind = questKind(m);
  const kcls = "k-" + kind.key;
  const pts = Math.max(0, Math.round(Number(m.pts) || 0));
  const acad = isAcademyMission(m);   /* 🎓 v3.6.122 — 제목에 '학원'이 든 미션: 완료! → 체크 시트 */
  const coin = qRewardCoin(pts);
  /* v3.6.41 — 왼쪽 큰 메달은 퀘스트 종류 아이콘(⚔️·🗡️·🐦‍🔥·👑·💎), 교재 표지는 제목 글줄 안 인라인 그림으로 */
  const bt = bookTitleInfo(m.title);
  /* 🔤 v3.6.43 — 글자 수와 무관하게 미션 제목 글씨 크기를 150% 로 통일 (long 축소 클래스 없음) */
  const crest = '<div class="qcrest qmedal" aria-hidden="true">' + kind.icon + '</div>';
  const kindBadge = '<span class="qkind">' + esc(kind.badge) + '</span>';
  const title = '<h3 class="qtitle">' + bt.html + '</h3>';
  if(misCleared(m)){
    /* 완료 — 회색 톤으로 내려앉고 ✨ 보상 획득! 칩 + 기울어진 CLEAR! 스탬프
       🛡️ v3.6.42 — 완료 카드를 0.5초 길게 누르면 완료를 풀고 포인트를 회수합니다(data-mislong) */
    const isToday = misClearedToday(m, today);
    const got = misRewardPts(m);   /* 🎓 v3.6.122 — 실제 받은 EXP (학원은 고른 항목 합계) */
    return '<article class="mcard qcard clear ' + kcls + '" data-id="' + esc(m.id) + '" data-mislong="1" data-cleared="' + (isToday ? 'today' : 'past') + '"'
      + ' title="0.5초 길게 누르면 완료를 취소할 수 있어"'
      + ' aria-label="' + esc(m.title) + ' · ' + (isToday ? '오늘 클리어! +' : '클리어! +') + fmtP(got) + ' EXP">'
      + crest + '<div class="qbody">' + kindBadge + title
      + '<span class="qgot"><span class="ci">✨</span>보상 획득! <b>' + coin + ' +' + fmtP(got) + ' EXP</b></span>'
      + '</div>'
      + '<div class="qside"><div class="qstamp-wrap" aria-hidden="true">'
      + '<span class="qspark qsp1">✦</span><span class="qspark qsp2">✦</span>'
      + '<div class="qstamp">CLEAR!</div></div></div>'
      + '</article>';
  }
  if(misWaiting(m)){
    /* 확인 대기 — 카드 색은 유지, ⏳ 엄마 확인 중 상태 + ↩️ 취소 버튼(누르면 완료 취소) */
    return '<article class="mcard qcard pend ' + kcls + '" data-id="' + esc(m.id) + '">'
      + crest + '<div class="qbody">' + kindBadge + title
      + '<span class="qwait">⏳ 엄마 확인 중 · 확인하면 +' + fmtP(pts) + ' EXP</span>'
      + '</div>'
      + '<div class="qside">'
      + '<span class="qreward"><span class="ci">' + coin + '</span>+' + fmtP(pts) + ' EXP</span>'
      + '<button type="button" class="qgo" data-act="cancelMission" data-id="' + esc(m.id) + '"'
      + ' aria-pressed="true" aria-label="완료 취소: ' + esc(m.title) + '" title="누르면 완료 취소">↩️ 취소</button>'
      + '</div></article>';
  }
  /* 미완료 — 크림 카드 + 완료! 3D 버튼 (🎓 학원 미션은 체크 시트를 먼저 띄운다는 작은 안내) */
  return '<article class="mcard qcard ' + kcls + (acad ? ' acad' : '') + '" data-id="' + esc(m.id) + '">'
    + crest + '<div class="qbody">' + kindBadge + title
    + (acad ? '<span class="qacad">🎓 누르면 체크 시트 — 고른 항목마다 EXP (최대 +' + fmtP(academyMaxPts()) + ')</span>' : '')
    + '</div>'
    + '<div class="qside">'
    + '<span class="qreward"><span class="ci">' + coin + '</span>' + (acad ? ('최대 +' + fmtP(academyMaxPts()) + ' EXP') : ('+' + fmtP(pts) + ' EXP')) + '</span>'
    + '<button type="button" class="qgo" data-act="clearMission" data-id="' + esc(m.id) + '"'
    + ' aria-pressed="false" aria-label="미션 완료: ' + esc(m.title) + '" title="누르면 완료">완료!</button>'
    + '</div></article>';
}
/* ══════════ 💬 오늘의 한 마디 (v3.6.25 · 류류님 2026-12-12 승인)
   50가지 응원의 말을 **5개 주제(사랑·용기·꾸준함·긍정·지혜)**가 번갈아 나오게
   골고루 섞은 순서로 매일 한 문장씩 보여 줍니다(주제별로 차례로 X).
   · 엄마가 오늘 문장을 골라 보내면 그 문장이 먼저입니다.
     경로① 다이어리 설정(S.goal.affirm = {day, text} — quest_mom_apply 'settings' 가 goal 을 통째로 받음)
     경로② 서버 사본의 affirm / hanjaRound.af (S.affirm)
   · ‘읽었어요 · +10P’를 누르면 **하루 한 번(새벽 2시 기준 todayStr)** +10P, 카드가 1줄 굵은 칸으로 접힙니다. */
const AFFIRM_PTS = 10;const AFFIRM_THEMES = [
  /* 💛 사랑과 소중함 */
  ["넌 언제나 사람들의 사랑을 받고 있어.",
   "잘할 때나 못할 때나 넌 늘 소중한 존재야.",
   "세상의 모든 예쁜 것들이 다 널 닮았어.",
   "네가 옆에 있으면 늘 마음이 행복해져.",
   "시작은 누구나 다 조금씩 서툴러.",
   "걱정 마, 너는 그냥 네가 되면 되는 거야.",
   "엄마가 이불처럼 따뜻하게 안아줄게.",
   "너무 애쓰지 않아도 넌 그대로 이미 멋져.",
   "네가 있어서 오늘도 정말 감사해.",
   "실수해도 괜찮아, 그게 배우는 과정이니까!"],
  /* 💪 단단한 마음과 용기 */
  ["자신을 움직일 수 있는 사람이 가장 강한 사람이야.",
   "내가 커지면 모든 문제가 작아지는 거야.",
   "눈물이 없는 눈에는 무지개가 뜨지 않아.",
   "의지를 가진 한 사람이 의지 없는 100명보다 강해.",
   "오직 너만 너를 바꿀 수 있어.",
   "어려운 문제 앞에서도 멈추지 않는 네가 대단해!",
   "두려워도 한 걸음만 내디뎌 보자.",
   "오늘의 작은 용기가 내일의 큰 힘이 돼.",
   "할 수 있다고 믿는 순간 이미 반은 해낸 거야.",
   "흔들려도 괜찮아, 뿌리가 튼튼한 나무처럼 다시 서면 돼."],
  /* 🌱 꾸준함과 실천 */
  ["꾸준히 하면 결과는 부록처럼 따라오는 거야.",
   "잘하는 것보다 일단 시작하는 게 중요해.",
   "실천으로 보여주는 사람이 진짜 멋진 거야.",
   "내일보다는 오늘에 집중해서 살아 보자.",
   "매일 조금씩 쌓인 노력이 너를 빛나게 해.",
   "끝까지 해내는 힘은 래현이만의 멋진 재능이야.",
   "어제보다 한 걸음만 더 나아가도 충분해.",
   "작은 약속을 지키는 사람이 큰 꿈도 이뤄.",
   "포기하지 않고 다시 도전하는 네 모습이 최고야!",
   "오늘 해낸 작은 일들이 쌓여 큰 보물이 될 거야."],
  /* 🌈 긍정과 웃음 */
  ["미워할 것보다는 사랑할 게 더 많아.",
   "사랑하면 세상이 더 밝아져.",
   "좋은 것을 보면 기분도 좋아져.",
   "자꾸 웃는 사람에게 웃을 일이 생기는 거야.",
   "오늘 하루도 즐거운 일이 꼭 기다리고 있을 거야.",
   "고맙다고 말하면 마음이 따뜻해져.",
   "웃는 얼굴이 너를 가장 빛나게 해.",
   "좋은 생각을 하면 좋은 일이 자석처럼 따라와.",
   "내일을 기대하는 마음으로 오늘을 즐기자!",
   "네가 웃으면 온 집안이 환해져."],
  /* ✨ 지혜와 말·행동 */
  ["말은 우리를 원하는 곳으로 데려다줘.",
   "세 번 생각하고 따뜻하게 말해 보자.",
   "침묵보다 가치 있는 말을 하려고 노력하자.",
   "아는 만큼 보이고, 배울수록 세상이 넓어져.",
   "남 탓 대신 내가 할 수 있는 걸 찾아보자.",
   "친구의 좋은 점을 먼저 찾아보는 멋진 눈을 가지자.",
   "기다릴 줄 아는 사람이 진짜 멋진 승자야.",
   "승부보다 중요한 건 오늘도 최선을 다한 내 마음이야.",
   "스스로에게 부끄럽지 않은 오늘을 만들자.",
   "오늘도 래현이만의 멋진 하루를 응원해!"]
];/* 주제가 번갈아 나오는 고정 순서 — 새로고침해도 언제나 같은 순서(고정 씨앗 셔플)
   · 한 바퀴(5문장) 안에서 5개 주제가 한 번씩 · 이웃한 두 문장은 절대 같은 주제가 아니게
     바퀴가 바뀌는 자리도 앞 바퀴 끝 주제와 겹치지 않게 섞습니다. */
function affirmBuildOrder(){
  var out = [], seed = 20261212, lastTheme = -1;
  function rnd(){ seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }
  for(var r = 0; r < 10; r++){
    var idx = [0, 1, 2, 3, 4], tries = 0;
    do{
      for(var i = idx.length - 1; i > 0; i--){ var j = Math.floor(rnd() * (i + 1)); var t = idx[i]; idx[i] = idx[j]; idx[j] = t; }
      tries++;
    }while(tries < 40 && idx[0] === lastTheme);
    for(var k = 0; k < idx.length; k++) out.push(AFFIRM_THEMES[idx[k]][r]);
    lastTheme = idx[idx.length - 1];
  }
  return out;
}var AFFIRM_ORDER = affirmBuildOrder();function affirmOrder(){ return AFFIRM_ORDER.slice(); }function affirmDayNo(day){
  var p = String(day || "").split("-");
  if(p.length !== 3) return 0;
  return Math.floor(Date.UTC(Number(p[0]), Number(p[1]) - 1, Number(p[2])) / 86400000);
}/* 💬 v3.6.51 (#71377·#71328) — 새벽 2시 자동 리셋 삭제: 문장은 날짜가 아니라 **엄마 🔄 완료 리셋 횟수(goal.manualResetSeq)** 로 회전합니다.
   · 리셋할 때마다 다음 문장으로 넘어가고, 리셋 전에 읽은 기록은 지난 회차라서 확인 +10P 버튼이 다시 보입니다.
   · 아직 리셋이 없으면(seq 0) v3.6.51 배포일(2026-12-19) 문장부터 시작합니다. */
function affirmAutoText(){ var d = affirmDayNo(MANUAL_RESET_EPOCH_DAY) + manualResetSeq(); return AFFIRM_ORDER[((d % 50) + 50) % 50]; }/* 엄마가 골라 보낸 오늘 문장 (있으면 자동 순환보다 먼저) */
function affirmMomPick(){
  var t = todayStr(), pick = "";
  function okDay(d){ return !d || String(d).slice(0, 10) === t; }
  if(S.affirm && typeof S.affirm === "object" && String(S.affirm.text || "").trim() && okDay(S.affirm.day))
    pick = String(S.affirm.text).trim();
  var g = (S.goal && S.goal.affirm) ? S.goal.affirm : null;
  if(g && String(g.text || "").trim() && okDay(g.day)) pick = String(g.text).trim();
  return pick;
}function affirmText(){ return affirmMomPick() || affirmAutoText(); }function affirmReadState(){ return (S.afRead && typeof S.afRead === "object") ? S.afRead : null; }
/* v3.6.51 — 읽음 기록 비교(날짜가 같으면 더 늦은 at 이 이김) — 리셋 뒤 같은 날 다시 읽은 기록이 지난 읽음에 덮이지 않게 */
function affirmNewer(a, b){
  if(!a) return false;
  if(!b) return true;
  var da = String(a.day || ""), db = String(b.day || "");
  if(da !== db) return da > db;
  var ta = Date.parse(String(a.at || "")) || 0, tb = Date.parse(String(b.at || "")) || 0;
  return ta > tb;
}
/* v3.6.51 (#71328·#71377) — 읽음 상태도 새벽 2시에 자동으로 풀리지 않습니다.
   엄마 🔄 완료 리셋(goal.manualResetAt) 전에 읽은 기록이거나 문구가 바뀌었으면 아직 안 읽은 것(확인 +10P 버튼 보임). */
function affirmUnread(){
  var r = affirmReadState();
  if(!r) return true;
  var at = Date.parse(String(r.at || ""));
  if(!isFinite(at) || at < manualResetCutoffMs()) return true;
  var txt = String(r.txt || "");
  if(txt && txt !== affirmText()) return true;
  return false;
}/* 서버 사본(hanjaRound.af)에 남은 오늘 읽음 기록을 이어받습니다 */
function affirmAdoptServer(){
  var af = (S.hanjaRound && S.hanjaRound.af && typeof S.hanjaRound.af === "object") ? S.hanjaRound.af : null;
  if(!af || !af.day) return false;
  var cur = affirmReadState();
  if(cur && !affirmNewer(af, cur)) return false;
  S.afRead = {day: String(af.day).slice(0, 10), at: af.at || "", txt: af.txt || ""};
  return true;
}/* 🎮 v3.6.49 — 오늘의 한 마디가 홈 로비 히어로의 말풍선(#lobbyBubble)으로 들어갑니다 (류류님 #71017).
   · 아직 안 읽었으면 말풍선 안 쪼매난 [확인 +10P] 버튼 — 누르면 하루 한 번 +10P · 읽음 처리
   · 읽은 뒤에는 버튼만 사라지고 문장은 말풍선에 그대로 보입니다. */
function renderAffirm(){
  var box = $("#lobbyBubble");
  if(!box) return;
  var txt = affirmText(), read = !affirmUnread();
  var q = $("#affirmText"), btn = $("#affirmBtn");
  if(q) q.textContent = txt;
  if(btn){
    btn.hidden = read;
    btn.setAttribute("aria-label", "오늘의 한 마디 읽음 확인" + (read ? "" : " (" + AFFIRM_PTS + " EXP · 💎 +1)"));
  }
  box.classList.toggle("read", read);
  var line = "오늘의 한 마디: " + txt + (read ? " (읽음)" : "");
  box.setAttribute("aria-label", line);
  /* 📱 v3.6.58 — 말풍선이 1줄↔2줄로 바뀌면 무대 높이도 바뀌므로 궤도·무기고 배지를 다시 맞춤 */
  if(typeof lobbyArmFit === "function" && typeof requestAnimationFrame === "function"){
    requestAnimationFrame(function(){ try{ lobbyArmFit(); }catch(e){} });
  }
  var old = $("#affirmCard");            /* 옛 카드가 남아 있으면(테스트·구 저장) 함께 맞춰 둡니다 */
  if(old){
    if(read){ old.className = "afcard read one"; old.textContent = txt; }
    else{
      old.className = "afcard";
      old.innerHTML = '<span class="af-badge">💬 오늘의 한 마디</span>'
        + '<div class="af-quote">' + esc(txt) + '</div>'
        + '<button class="af-btn" type="button" data-act="affirmRead">읽었어요 · +' + AFFIRM_PTS + ' EXP · 💎 +1</button>';
    }
  }
}function affirmTapRead(el){
  if(!affirmUnread()){ renderAffirm(); return; }
  var txt = affirmText(), day = todayStr();
  S.afRead = {day: day, at: new Date().toISOString(), txt: txt};
  save();
  addPoints(AFFIRM_PTS, "💬 오늘의 한 마디 · 읽었어요 +" + AFFIRM_PTS + " EXP");
  /* 💎 v3.6.86 — 오늘의 한 마디 확인도 하루 1회 💎 수정 +1개 (krystalGiftAward 가 하루 1회 중복 방지) */
  var cryGot = (typeof crystalGiftAward === "function") ? crystalGiftAward("af:" + day, "💬 오늘의 한 마디 확인") : false;
  var cryN = (typeof crystalAwardN === "function") ? crystalAwardN(cryGot) : (cryGot ? 1 : 0);
  renderAffirm();
  chime(true);
  burst(12, ["💜", "✨", "💬"]);
  toast("💬 마음에 담았어! +" + AFFIRM_PTS + " EXP" + (cryN ? " · 💎 +" + cryN : ""), $("#lobbyBubble") || $("#affirmCard") || el);
}
/* ══ v3.6.21 🌿 매일 생활 루틴 타일 — 📋 오늘의 미션 맨 위(공부 미션보다 위)에 5×2 타일 10칸.
   🛡️ v3.6.42 — 누르면 **바로 완료 + 바로 포인트 지급**(엄마 확인 대기 없음). 칭찬포인트 타일도 포함입니다.
   · 일반 타일(가방·손씻기·밥·정리·칭찬·양치·씻기·로션·잠옷)은 하루에 여러 번 누를 수 있다.
   · 🍚 밥(v3.6.37)은 누르면 바로 150P 가 아니라 **50·100·150P 중 고르는 시트**가 뜨고, 고른 만큼이 즉시 지급된다.
   · 🌙 자러가요는 하루 1번, 누른 시각으로 포인트를 계산한다(21:00 전 200 · 21:30 전 100 · 22:00 전 50 · 그 뒤 0)
     — 그래서 자러가요 타일에는 포인트 알약을 붙이지 않는다.
   · 타일을 0.5초 길게 누르면 그 항목의 오늘 완료 1건(가장 최근)을 취소하고, 받은 포인트도 회수한다.
     (완료 기록은 pointRequests 에 status:'ok' · auto:true 로 남고, 취소는 reqCancel 무덤돌로 표시)
   · 옛 '엄마 확인 대기'(status:'pending') 기록은 그대로 ⏳ 로 보이고 길게 누르면 취소된다. */
const LIFE_TILES = [
  {k:"bag",    emoji:"🎒", name:"가방",   pts:50,  cheers:[
    "🎒 가방 챙겼네! 멋지다 래현이! ✨", "🎒 오늘도 준비 끝! 스스로 챙기는 래현이 👍",
    "🎒 가방 메고 척척! 엄마가 다 봤어 👀", "🎒 스스로 챙기다니 진짜 대견해!"]},
  {k:"hands",  emoji:"🧼", name:"손씻기", pts:50,  cheers:[
    "🧼 손 깨끗이 씻었구나! 최고! ✨", "🧼 촉촉 손으로 변신! 건강 지킴이 래현이 💪",
    "🧼 손 씻기 습관이 몸을 튼튼하게 해! 👍", "🧼 깨끗한 손, 정말 잘했어!"]},
  {k:"meal",   emoji:"🍚", name:"밥",     pts:150, ptsMin:50, ask:true, cheers:[
    "🍚 밥 잘 먹었네, 튼튼해지겠다! 👍", "🍚 한 그릇 뚝딱! 쑥쑥 크는 래현이 🌱",
    "🍚 골고루 먹는 모습 보기 좋아! 최고!", "🍚 맛있게 먹었구나! 힘이 불끈! 💪"]},
  {k:"tidy",   emoji:"🧸", name:"정리",   pts:50,  cheers:[
    "🧸 정리 진짜 깔끔하다! ✨", "🧸 제자리에 쏙쏙! 정리왕 래현이 👑",
    "🧸 스스로 정리하다니 어른스럽다!", "🧸 깔끔한 방, 기분도 좋지? 👍"]},
  {k:"praise", emoji:"🌟", name:"칭찬",   pts:50,  cheers:[
    "🌟 오늘도 칭찬받을 일 했네! 최고! 👏", "🌟 스스로 잘한 일을 찾다니 멋져!",
    "🌟 래현이의 하루가 반짝반짝해! ✨", "🌟 엄마가 뿌듯해지는 순간이야 💖"]},
  {k:"brush",  emoji:"🪥", name:"양치",   pts:50,  cheers:[
    "🪥 양치 끝! 개운하겠다! ✨", "🪥 이가 반짝반짝! 치과 안 가도 되겠어 😁",
    "🪥 꼼꼼하게 닦았구나! 최고!", "🪥 스스로 양치하는 래현이, 멋지다!"]},
  {k:"wash",   emoji:"🚿", name:"씻기",   pts:50,  cheers:[
    "🚿 씻고 나니 상쾌하지! ✨", "🚿 뽁뽁! 깨끗한 래현이 등장 🫧",
    "🚿 스스로 씻다니 정말 장해!", "🚿 상쾌한 기분, 최고지? 😆"]},
  {k:"lotion", emoji:"🧴", name:"로션",   pts:50,  cheers:[
    "🧴 로션까지 꼼꼼하네! ✨", "🧴 촉촉 피부 완성! 스스로 챙기다니 대견해",
    "🧴 꼼꼼한 래현이 덕분에 피부도 미소 😊", "🧴 작은 것까지 챙기는 습관, 멋져!"]},
  {k:"pajama", emoji:"👕", name:"잠옷",   pts:50,  cheers:[
    "👕 잠옷 갈아입기 완료! ✨", "👕 스스로 갈아입다니 어른스럽다!",
    "👕 잠옷 입고 편안해 보여! 잘했어 👍", "👕 준비 척척! 이제 푹 쉬자 💤"]},
  {k:"sleep",  emoji:"🌙", name:"자러가요", pts:0, once:true, cheers:[
    "🌙 오늘도 수고했어, 푹 자! 💤", "🌙 잘 자, 내일도 멋진 하루 보내자!",
    "🌙 오늘 하루 최고였어. 꿈에서도 웃자 💖", "🌙 래현이의 밤을 응원해! 잘 자요 ⭐"]}
];function lifeKstNow(){ return new Date(Date.now() + 9 * 3600 * 1000); }function lifeNowHM(){
  const d = lifeKstNow();
  return String(d.getUTCHours()).padStart(2, "0") + ":" + String(d.getUTCMinutes()).padStart(2, "0");
}function sleepPtsNow(){
  const d = lifeKstNow();
  const m = d.getUTCHours() * 60 + d.getUTCMinutes();
  if(m <= 21 * 60) return 200;
  if(m <= 21 * 60 + 30) return 100;
  if(m <= 22 * 60) return 50;
  return 0;
}function lifeDayOf(r){
  const t = String((r && r.lifeDate) || "").slice(0, 10);
  if(t) return t;
  const ms = Date.parse(String((r && r.at) || ""));
  if(!isFinite(ms)) return "";
  const d = new Date(ms + 7 * 3600 * 1000);   /* 하루 경계 새벽 2시 — todayStr 과 같은 기준 */
  return d.getUTCFullYear() + "-" + String(d.getUTCMonth() + 1).padStart(2, "0") + "-" + String(d.getUTCDate()).padStart(2, "0");
}/* v3.6.51 — 생활 루틴은 날짜(새벽 2시)가 아니라 엄마 🔄 완료 리셋(goal.manualResetAt) 이후 기록만 현재 회차로 셈 */
function lifeInRound(r){
  if(!r) return false;
  var ms = Number(r.ts);
  if(!isFinite(ms) || !ms) ms = Date.parse(String(r.at || ""));
  return isFinite(ms) && ms >= manualResetCutoffMs();
}function lifeStat(k){
  const cancelSet = reqCancelSet();                /* 🌿 v3.6.25 — 아이가 취소한 건은 세지 않는다 */
  const rs = (Array.isArray(S.pointRequests) ? S.pointRequests : [])
    .filter(r => r && r.life === k && lifeInRound(r))
    /* 🌿 v3.6.25 — 취소한 건은 숨기되, 엄마가 그 뒤에 승인했다면(ok) 보여 준다 — 포인트가 이미 들어왔으니까
       🛡️ v3.6.42 — 아이가 바로 완료한 건(auto)은 취소하면 포인트도 회수했으므로 ok 라도 숨긴다 */
    .filter(r => !(reqCanceled(r.id, cancelSet) && !(r.status === "ok" && !r.auto)));
  const ok = rs.filter(r => r.status === "ok");
  const pend = rs.filter(r => r.status === "pending");
  const sum = (a, f) => a.reduce((s, r) => s + Math.max(0, Math.round(Number(f(r)) || 0)), 0);
  return {n:rs.length, okN:ok.length, pendN:pend.length,
          okPts:sum(ok, r => r.award), pendPts:sum(pend, r => r.want),
          last:rs.length ? rs[0] : null, lastPend:pend.length ? pend[0] : null,
          lastOk:ok.length ? ok[0] : null};
}function todayLabelKR(){
  const d = lifeKstNow();
  const w = ["일","월","화","수","목","금","토"][d.getUTCDay()];
  return (d.getUTCMonth() + 1) + "월 " + d.getUTCDate() + "일 " + w + "요일";
}/* v3.6.21 — 오른쪽 보라 배지에 쓰는 오늘 날짜 ‘12/12(토)’ (0 패딩 없이)
   v3.6.23 — 하루 경계가 새벽 2시로 바뀌어, 미션 목록 날짜도 그 날을 보여 준다(+7h). */
function todayBadgeKR(){
  const d = new Date(Date.now() + 7 * 3600 * 1000);
  const w = ["일","월","화","수","목","금","토"][d.getUTCDay()];
  return (d.getUTCMonth() + 1) + "/" + d.getUTCDate() + "(" + w + ")";
}/* ══ v3.6.36 — 파스텔 3D RPG 아이템 슬롯 타일 (시안 work/quest_mockup/life_tiles_rpg.html)
   타일마다 다른 파스텔 바탕(bg1→bg2 · 같은 계열 테두리 bd · 4px 하단 보더 sd)을 인라인 변수로 준다. */
/* 🌌 v3.6.56 — 오늘의 미션 다크 네온 RPG: 타일도 밤하늘 바탕 + 타일별 네온 테두리·은은한 발광(5번째 값 --glow) */
var LIFE_TILE_COLORS = {
  bag:    ["#33200f","#1f1308","#ffb066","#6e3200","rgba(255,150,60,.34)"],
  hands:  ["#13284a","#0b1730","#6cc6ff","#0a2a55","rgba(90,180,255,.34)"],
  meal:   ["#3a2d10","#201807","#ffd76a","#6b4a00","rgba(255,200,80,.34)"],
  tidy:   ["#3a1a2b","#22101a","#ff8fb8","#6e1a3c","rgba(255,110,160,.34)"],
  praise: ["#39320f","#221c08","#ffe066","#6b5200","rgba(255,220,90,.34)"],
  brush:  ["#0f2e27","#081c17","#5fe0b0","#0a4a38","rgba(70,230,170,.32)"],
  wash:   ["#0e2c38","#081a22","#59d8ee","#0a3b4a","rgba(60,210,240,.32)"],
  lotion: ["#291d44","#17102a","#b08cff","#3a1c78","rgba(160,120,255,.34)"],
  pajama: ["#1a2450","#0f1532","#8fa4ff","#1a2866","rgba(110,140,255,.34)"],
  sleep:  ["#4e3d9e","#221a52","#8f7bf0","#1b1244","rgba(140,120,255,.40)"]
};function lifeTileHTML(t){
  const st = lifeStat(t.k);
  const isSleep = !!t.once;
  const c = LIFE_TILE_COLORS[t.k] || ["#1B2258","#10143A","#6E7CE0","#05071C","rgba(110,120,255,.30)"];
  const vars = ' style="--bg1:' + c[0] + ';--bg2:' + c[1] + ';--bd:' + c[2] + ';--sd:' + c[3] + ';--glow:' + (c[4] || 'rgba(110,120,255,.30)') + '"';
  let cls = "lifetile" + (isSleep ? " sleep" : "");
  let badge = "", badgeCls = "lt-badge lt-sr", coin = "", stat = "", deco = "", cnt = "";
  const cntHTML = st.okN ? '<span class="lt-cnt" aria-hidden="true">' + st.okN + '회</span>' : '';
  const doneDeco = '<span class="lt-spark s1" aria-hidden="true">✦</span>'
    + '<span class="lt-tick" aria-hidden="true">✓</span>'
    + '<span class="lt-spark s2" aria-hidden="true">✦</span>';
  if(isSleep){
    /* 🌙 — 누른 시각마다 포인트가 달라서 금색 리본에 상태를 바로 쓴다(타일 높이를 다른 칸과 같게 78px 로 유지).
       기본 ‘9시 200P!’ → 누른 뒤 ‘확인 중’ → 승인 뒤 ‘21:10 +100P’ → 포인트 없으면 ‘포인트 없음’ */
    let rib = "9시 200 EXP!";
    if(st.pendN){ cls += " pend"; badge = "⏳" + st.pendN; badgeCls = "lt-wait lt-badge"; rib = "확인 중"; }
    else if(st.okN){ cls += " done"; badge = "오늘 " + st.okN + "번"; deco = doneDeco; cnt = cntHTML;
      rib = ((st.lastOk.lifeHM || "") + (st.okPts ? " +" + st.okPts + " EXP" : "")).trim() || "완료!"; }
    else if(!sleepPtsNow()){ cls += " late"; rib = "포인트 없음"; }
    coin = '<span class="lt-coin lt-pts"><span class="ci" aria-hidden="true">🌙</span>' + esc(rib) + '</span>';
  }else{
    /* 🍚 v3.6.72 — 밥은 항목 체크(하나에 +50 EXP · 최대 3개)라 코인 배지를 ‘50~150’ 으로 (".lt-coin.lt-wide" 로 폭에 맞춤) */
    const isAsk = !!t.ask && !isSleep;
    coin = '<span class="lt-coin lt-pts' + (isAsk ? ' lt-wide' : '') + '"><span class="ci" aria-hidden="true">⚡</span>'
      + esc(isAsk && t.ptsMin ? (t.ptsMin + "~" + t.pts) : t.pts) + ' EXP</span>';
    if(st.pendN){ cls += " pend"; badge = "⏳" + st.pendN; badgeCls = "lt-wait lt-badge"; }
    else if(st.okN){ cls += " done"; badge = "오늘 " + st.okN + "번"; deco = doneDeco; cnt = cntHTML; }
  }
  const ariaTxt = isSleep ? " — 누르면 바로 오늘 자러가요 완료 · 누른 시각만큼 EXP"
    : (t.ask && t.ptsMin ? " — 누르면 “밥 얼마나 먹었어?” 가 떠요 · 체크한 항목마다 +50 EXP (최대 " + t.pts + " EXP) 바로 지급"
                          : " — 누르면 바로 " + t.pts + " EXP");
  return '<button class="' + cls + '"' + vars + ' data-act="lifeTap" data-k="' + t.k + '"'
    + ' aria-label="' + esc(t.name + ariaTxt + (st.okN ? " · 오늘 " + st.okN + "회 완료" : "")) + '"'
    + ' title="">'
    + deco + cnt
    + '<span class="lt-slot"><span class="lt-em lt-emoji" aria-hidden="true">' + t.emoji + '</span></span>'
    + '<span class="lt-name">' + esc(t.name) + '</span>'
    + coin
    + (stat ? '<span class="lt-stat">' + esc(stat) + '</span>' : '')
    + (badge ? '<span class="' + badgeCls + '">' + esc(badge) + '</span>' : '')
    + '</button>';
}function renderLifeTiles(){
  const box = $("#lifeGrid");
  if(box) box.innerHTML = LIFE_TILES.map(lifeTileHTML).join("");
  /* 🌟 v3.6.46 (#69953·#69995·#70005·#70010) — 데일리 버프 바: 서로 다른 종류 수가 아니라
     **오늘 완료 횟수 합계(중복 포함)** 로 10칸 게이지를 왼쪽부터 차례대로 채웁니다.
     10칸이 다 차면 더 세지 않고 10/10 에 머묾(타일마다 횟수 배지 · 취소하면 그만큼 줄어듦). */
  const totalN = LIFE_TILES.reduce(function(s, t){ return s + Math.max(0, Number(lifeStat(t.k).okN) || 0); }, 0);
  const filledN = Math.min(LIFE_TILES.length, totalN);
  const dots = $("#lifeDots");
  if(dots) dots.innerHTML = LIFE_TILES.map(function(t, i){ return '<i' + (i < filledN ? ' class="on"' : '') + '></i>'; }).join("");
  const dn = $("#lifeDone"); if(dn) dn.textContent = String(filledN);
  const bar = $("#lifeBar");
  if(bar) bar.setAttribute("aria-label", "데일리 버프 생활 루틴 10칸 중 " + filledN + "칸 완료 (오늘 " + totalN + "회)");
}function lifeTap(k, el){
  const t = LIFE_TILES.filter(x => x.k === k)[0];
  if(!t) return;
  if(Date.now() < (LIFE_LP.suppressUntil || 0)) return;   /* v3.6.21 — 방금 길게 눌러 취소했으면 짧은 탭으로 치지 않는다 */
  /* v3.6.25 — 한 번 누를 때 두 번 들어오는 경우(터치+마우스 합성·중복 클릭)를 막아 숫자가 한 번에 2씩 늘지 않게 */
  const now = Date.now();
  if(LIFE_TAP.lastK === k){
    if(now - (LIFE_TAP.lastAt || 0) < 150) return;
  }
  LIFE_TAP.lastK = k; LIFE_TAP.lastAt = now;
  const st = lifeStat(k);
  if(t.once && (st.okN || st.pendN)){
    toast(st.pendN ? "🌙 옛 확인 대기 중이야 — 엄마가 확인하면 포인트가 들어와!" : "🌙 오늘은 이미 자러가요를 눌렀어! (길게 누르면 취소)", lifeTileEl(k) || el);
    return;
  }
  /* 🍚 v3.6.72 — 밥은 바로 지급하지 않고 체크박스 시트(항목마다 +50 EXP)를 먼저 띄운다 */
  if(t.ask && !t.once){ openMealPick(); return; }
  lifeAdd(k, el, t.once ? sleepPtsNow() : t.pts);
}/* 🛡️ v3.6.42 — 생활 루틴 누르면 **바로 완료 + 바로 포인트 지급**.
   기록은 pointRequests 에 status:'ok' · auto:true (아이 즉시 완료) · award:pts 로 남고,
   포인트는 addPoints(+pts) 로 바로 들어가 quest_kid_push 로 함께 올라갑니다(다이어리 '오늘 완료'에서 ↩ 취소 가능). */
function lifeAdd(k, el, pts){
  const t = LIFE_TILES.filter(x => x.k === k)[0];
  if(!t) return;
  const now = Date.now();
  const hm = lifeNowHM();
  pts = Math.max(0, Math.round(Number(pts) || 0));
  const day = todayStr();
  const rid = "L" + now.toString(36) + uid();
  const iso = new Date(now).toISOString();
  /* 🍚 v3.6.72 — 밥은 체크한 항목 이름(골고루 먹었어요 · 다 먹었어요 …)을 내역에 남기고, 토스트는 받은 EXP를 크게 보여 줍니다 */
  const mid = (k === "meal") ? mealPickOf(pts) : null;
  if(k === "meal") MEAL_LAST = null;
  const rec = {id:rid, at:iso, ts:now,
               memo:(t.emoji + " " + (mid ? mid.name : t.name) + (t.once ? " · " + hm : "")).slice(0, 60),
               want:pts, award:pts, status:"ok", auto:true, decidedAt:iso, life:k, lifeDate:day, lifeHM:hm,
               lifeAt:(Number(day.slice(5, 7)) + "/" + Number(day.slice(8, 10)) + " " + hm)};
  const beforeN = lifeTenTotal();     /* v3.6.51 — 이번에 채운 한 칸으로 10칸을 넘었는지(life10Check) */
  S.pointRequests = [rec].concat(S.pointRequests || []);
  if(S.pointRequests.length > 200) S.pointRequests.length = 200;
  let fly = null;
  try{ const fr = (lifeTileEl(k) || el || {}).getBoundingClientRect ? (lifeTileEl(k) || el).getBoundingClientRect() : null; if(fr) fly = {x:fr.left + fr.width / 2, y:fr.top + fr.height / 2}; }catch(e){}
  if(pts > 0) addPoints(pts, "🌿 생활 루틴 · " + t.emoji + " " + (mid ? mid.name : t.name) + (t.once ? " " + hm : "") + " +" + pts + " EXP", {id:"lifeh" + rid, fly:fly});
  save();
  renderMissions();
  if(VIEW === "request") renderRequestPane();
  chime(true); burst(12, [t.emoji, "✨", "⚡"]);
  /* v3.6.21 — 착딱한 안내 대신 그 항목에 맞는 따뜻한 칭찬 말(타일마다 3~4가지 중 랜덤)
     v3.6.25 — 그 칸 **바로 아래**에 띄워 저학년 아이가 놓치지 않게
     🍚 v3.6.44 (#69251) — 밥은 고른 문구 그대로 안내 */
  toast(mid ? (t.emoji + " " + t.name + " +" + pts + " EXP 바로 받았어! 🎉") : lifeCheer(t), lifeTileEl(k) || el);
  if(SYNC.timer){ clearTimeout(SYNC.timer); SYNC.timer = null; }
  syncPush();
  life10Check(beforeN);     /* 🌟 v3.6.47 — 오늘 생활 루틴 10칸을 채운 직후 한 번만 상자 도착 (v3.6.51 — 이미 10칸을 넘긴 상태의 추가 클릭으로는 안 뜸) */
}
/* ══ 🍚 v3.6.72 — 밥 얼마나 먹었어? 체크박스 시트 (항목마다 +50 EXP · 여러 개 체크 가능)
   타일을 누르면 이 시트가 먼저 뜨고, 해당하는 항목을 모두 체크한 뒤
   맨 아래 ‘⚡ +N EXP 받기’ 를 누르면 체크한 수 × 50 EXP 가 pointRequests 에 바로 완료 1건으로 올라간다. */
var MEAL_PICKS = [
  {id:"balanced", pts:50, emo:"🥣", name:"골고루 먹었어요",      sub:"채소·밥·반찬 골고루"},
  {id:"all",      pts:50, emo:"🍽️", name:"다 먹었어요",          sub:"한 그릇 뚝딱!"},
  {id:"new",      pts:50, emo:"✨", name:"새로운 것 시도했어요",  sub:"안 먹어 본 것도 도전!"}
];
var MEAL_SEL = {};     /* 이번 시트에서 체크한 항목 id */
var MEAL_LAST = null;  /* confirm 직후 lifeAdd 가 내역·토스트에 쓸 이름표 */
function mealPickOf(pts){
  if(MEAL_LAST && MEAL_LAST.pts === pts && MEAL_LAST.names && MEAL_LAST.names.length){
    return {pts:pts, emo:"🍚", name:MEAL_LAST.names.join(" · "), names:MEAL_LAST.names.slice()};
  }
  return null;
}function mealPickCount(){ return MEAL_PICKS.reduce(function(n, p){ return n + (MEAL_SEL[p.id] ? 1 : 0); }, 0); }function mealPickSync(){
  var rows = document.querySelectorAll("#sheetBody .ms-check");
  for(var i = 0; i < rows.length; i++){
    var on = !!MEAL_SEL[rows[i].getAttribute("data-v")];
    rows[i].classList.toggle("on", on);
    rows[i].setAttribute("aria-checked", on ? "true" : "false");
  }
  var n = mealPickCount(), pts = n * 50;
  var btn = document.querySelector("#sheetBody .ms-confirm");
  if(btn){
    btn.disabled = (n === 0);
    btn.textContent = n > 0 ? ("⚡ +" + pts + " EXP 받기") : "하나 이상 골라 줘!";
  }
}function mealPickHTML(){
  return '<div class="mealsheet">'
    + '<div class="ms-lead"><span class="ms-sub">해당하는 것 모두 체크해! 하나에 +50 EXP</span></div>'
    + '<div class="ms-list">'
    + MEAL_PICKS.map(function(p){
        return '<button class="ms-opt ms-check" type="button" data-act="lifeMealPick" data-v="' + p.id + '" role="checkbox" aria-checked="false"'
          + ' aria-label="' + esc(p.name + ' · +' + p.pts + ' EXP') + '">'
          + '<span class="ms-box" aria-hidden="true"><span class="ms-tick">✓</span></span>'
          + '<span class="ms-emo" aria-hidden="true">' + p.emo + '</span>'
          + '<span class="ms-txt"><b>' + esc(p.name) + '</b><i>' + esc(p.sub) + '</i></span>'
          + '<span class="ms-pill"><span class="ci" aria-hidden="true">⚡</span>+' + p.pts + ' EXP</span>'
          + '</button>';
      }).join("")
    + '</div>'
    + '<div class="ms-actions">'
    + '<button class="ms-confirm" type="button" data-act="lifeMealConfirm" disabled>하나 이상 골라 줘!</button>'
    + '<button class="ms-cancel" type="button" data-close="1">그만두기</button>'
    + '</div>'
   + '</div>';
}function openMealPick(){
  MEAL_SEL = {}; MEAL_LAST = null;
  openSheet("🍚 밥 얼마나 먹었어?", mealPickHTML());
}function lifeMealPick(v, el){
  var p = MEAL_PICKS.filter(function(x){ return x.id === v; })[0];
  if(!p) return;
  if(MEAL_SEL[p.id]) delete MEAL_SEL[p.id]; else MEAL_SEL[p.id] = true;
  mealPickSync();
}function lifeMealConfirm(el){
  var sel = MEAL_PICKS.filter(function(p){ return !!MEAL_SEL[p.id]; });
  if(!sel.length){ mealPickSync(); return; }
  var totalPts = 50 * sel.length;
  MEAL_LAST = {pts:totalPts, ids:sel.map(function(p){ return p.id; }), names:sel.map(function(p){ return p.name; })};
  MEAL_SEL = {};
  closeSheet();
  lifeAdd("meal", el, totalPts);
}
/* ══ 🎓 v3.6.122 — 학원 미션 체크 시트 (류류님: "학원도 퀘스트 완료하면 참석/최선/글씨/칭찬/이동X …") ══
   · 제목에 "학원"이 들어간 미션(소문·공백 무시)의 '완료!'를 누르면 바로 완료하지 않고 이 시트를 먼저 띄웁니다.
   · 가로 1열 직사각형 버튼 5개 — 참석 100 · 최선 100 · 글씨 50 · 칭찬 50 · 이동X 50 (누르면 켜짐/다시 누르면 꺼짐)
   · 켜진 항목의 EXP 합계를 지급하고 항목 이름이 포인트 내역에 남습니다. 하나도 안 고르면 완료 안 됨 · 닫으면 완료 안 됨.
   · 완료 후 0.5초 길게 눌러 취소하면 그때 지급한 합계를 그대로 회수합니다. */
var ACADEMY_PICKS = [
  {id:"attend", pts:100, short:"참석",  name:"참석했어요",      sub:"수업에 빠짐없이 참석!"},
  {id:"best",   pts:100, short:"최선",  name:"최선을 다했어요",  sub:"오늘도 최선을 다했어요!"},
  {id:"hand",   pts:50,  short:"글씨",  name:"글씨 칭찬받았어요", sub:"글씨를 예쁘게 써서 칭찬받았어요!"},
  {id:"praise", pts:50,  short:"칭찬",  name:"칭찬받았어요",     sub:"선생님께 칭찬을 받았어요!"},
  {id:"stay",   pts:50,  short:"이동X", name:"이동하지 않았어요", sub:"화장실·물 먹으러 가지 않고 자리에 쏙!"}
];
var ACAD_SEL = {};   /* 이번 시트에서 켜 둔 항목 id */
var ACAD_MID = "";   /* 시트를 연 미션 id */
function academyMaxPts(){ return ACADEMY_PICKS.reduce(function(s, p){ return s + p.pts; }, 0); }   /* 350 */
function isAcademyMission(m){
  try{ return String((m && m.title) || "").toLowerCase().replace(/\s+/g, "").indexOf("학원") >= 0; }catch(e){ return false; }
}
/* 지급한 실제 EXP — 학원 시트로 완료한 미션은 m.awardPts(또는 이 폰 기억 rq_misaward_v1) · 나머지는 m.pts */
function misAwardMap(){ try{ var o = JSON.parse(localStorage.getItem(tkey("rq_misaward_v1")) || "{}"); return (o && typeof o === "object") ? o : {}; }catch(e){ return {}; } }
function misAwardSet(id, pts){ try{ var o = misAwardMap(); if(pts == null){ delete o[String(id)]; } else { o[String(id)] = Math.max(0, Math.round(Number(pts) || 0)); } localStorage.setItem(tkey("rq_misaward_v1"), JSON.stringify(o)); }catch(e){} }
function misRewardPts(m){
  var p = Math.max(0, Math.round(Number(m && m.pts) || 0));
  if(!m) return p;
  if(m.awardPts != null && m.awardPts !== "" && isFinite(Number(m.awardPts))) return Math.max(0, Math.round(Number(m.awardPts) || 0));
  var o = misAwardMap();
  if(o[String(m.id)] != null && isFinite(Number(o[String(m.id)]))) return Math.max(0, Math.round(Number(o[String(m.id)]) || 0));
  return p;
}
function misMaxPts(m){ var p = Math.max(0, Math.round(Number(m && m.pts) || 0)); return isAcademyMission(m) ? Math.max(p, academyMaxPts()) : p; }
function acadPickSum(){ return ACADEMY_PICKS.reduce(function(s, p){ return s + (ACAD_SEL[p.id] ? p.pts : 0); }, 0); }
function acadPickSync(){
  var btns = document.querySelectorAll("#sheetBody .ac-btn");
  for(var i = 0; i < btns.length; i++){
    var on = !!ACAD_SEL[btns[i].getAttribute("data-v")];
    btns[i].classList.toggle("on", on);
    btns[i].setAttribute("aria-pressed", on ? "true" : "false");
  }
  var sum = acadPickSum();
  var sumEl = document.querySelector("#sheetBody .ac-sum");
  if(sumEl){ sumEl.innerHTML = '<span class="ci" aria-hidden="true">⚡</span>합계 <b>+' + sum + ' EXP</b>'; sumEl.classList.toggle("zero", sum === 0); }
  var btn = document.querySelector("#sheetBody .ms-confirm");
  if(btn){
    btn.disabled = (sum === 0);
    btn.textContent = sum > 0 ? "✓ 확인" : "하나 이상 골라 줘!";   /* 👑 v3.6.122 — 주 버튼은 짧게 "확인" */
  }
}
function academyPickHTML(){
  /* 👑 v3.6.122 — 시트 제목·설명 줄·요약 칩 줄 삭제 (버튼 5개가 바로 나옴) · 확인 버튼은 "확인" · 이동X 안내와 합계는 유지 */
  return '<div class="mealsheet acadsheet">'
    + '<div class="ac-row" role="group" aria-label="학원에서 한 모습 고르기">'
    + ACADEMY_PICKS.map(function(p){
        return '<button class="ac-btn" type="button" data-act="lifeAcademyPick" data-v="' + p.id + '" aria-pressed="false" aria-label="' + esc(p.name + ' · ' + p.pts + ' EXP') + '">'
          + '<span class="ac-tick" aria-hidden="true">✓</span>'
          + '<b class="ac-lb">' + esc(p.short) + '</b>'
          + '<span class="ac-pt">' + p.pts + '</span>'
          + '</button>';
      }).join("")
    + '</div>'
    + '<div class="ac-sum zero" aria-live="polite"></div>'
    + '<div class="ac-note">이동X = 화장실·물 먹으러 가지 않고 자리에 쏙!</div>'
    + '<div class="ms-actions">'
    + '<button class="ms-confirm" type="button" data-act="lifeAcademyConfirm" disabled>하나 이상 골라 줘!</button>'
    + '<button class="ms-cancel" type="button" data-close="1">그만두기</button>'
    + '</div>'
    + '</div>';
}
function openAcademyPick(mid){
  var m = S.missions.find(function(x){ return x.id === mid; });
  if(!m || misCleared(m) || misWaiting(m)) return false;
  ACAD_MID = String(mid); ACAD_SEL = {};
  openSheet("", academyPickHTML());   /* 👑 v3.6.122 — 제목 줄 없이 (X 닫기만) */
  try{ acadPickSync(); }catch(e){}
  return true;
}
function lifeAcademyPick(v){
  var p = ACADEMY_PICKS.filter(function(x){ return x.id === v; })[0]; if(!p) return;
  if(ACAD_SEL[p.id]) delete ACAD_SEL[p.id]; else ACAD_SEL[p.id] = true;
  acadPickSync();
}
function lifeAcademyConfirm(){
  var sel = ACADEMY_PICKS.filter(function(p){ return !!ACAD_SEL[p.id]; });
  if(!sel.length){ acadPickSync(); return; }
  var mid = ACAD_MID, total = acadPickSum(), names = sel.map(function(p){ return p.name; });
  ACAD_SEL = {}; ACAD_MID = "";
  try{ closeSheet(); }catch(e){}
  missionCompleteNow(mid, {pts: total, detail: names.join(" · ")});
}
/* 🎓 v3.6.122 — 미션 완료 공통 처리 (일반 미션 = m.pts · 학원 미션 = opt.pts 합계)
   v3.6.42 의 기존 흐름 그대로: clearedAt 을 지금 시각(ISO)으로 적고 addPoints(+NP) · 저장 · 축하 · syncPush · 올클리어 상자 확인 */
function missionCompleteNow(id, opt){
  const m = S.missions.find(x=>x.id===id); if(!m) return false;
  if(misCleared(m)) return false;
  if(misWaiting(m)) return false;
  opt = opt || {};
  const t = todayStr();
  const hasOpt = (opt.pts != null && isFinite(Number(opt.pts)));
  const pts = Math.max(0, Math.round(Number(hasOpt ? opt.pts : m.pts) || 0));
  const nowIso = new Date().toISOString();
  m.clearedAt = nowIso;
  m.openAt = t;
  m.pendingAt = null; m.pendingTs = null;
  if(hasOpt){ m.awardPts = pts; misAwardSet(m.id, pts); }                /* 🎓 학원 — 실제 지급한 합계를 기억 (취소 때 그대로 회수) */
  else { try{ delete m.awardPts; }catch(e){} misAwardSet(m.id, null); }
  if(pts > 0){
    addPoints(pts, "✅ 미션 완료 · " + (m.title || "미션") + (opt.detail ? " · " + opt.detail : ""),
      {id:"mokk" + String(m.id||"") + Date.now().toString(36) + Math.random().toString(36).slice(2,4),
       fly:{x:innerWidth/2, y:innerHeight*0.42}});
  }
  save(); renderMissions(); renderHome();
  chime(true); burst(16, ["🎉","⭐","✨","⚡"]);
  praisePop(praiseNext(), (opt.detail ? ("🎓 " + opt.detail + " · ") : "미션 클리어! ") + "+" + fmtP(pts) + " EXP 바로 받았어!");
  if(SYNC.timer){ clearTimeout(SYNC.timer); SYNC.timer = null; }
  syncPush();
  questAllClearCheck();     /* 👑 v3.6.47 — 오늘의 퀘스트를 모두 끝낸 직후 한 번만 올클리어 상자 도착 */
  return true;
}
/* ══ 🌿 v3.6.21 — 생활 타일 0.5초 길게 누르기 = 그 항목의 오늘 완료 1건(가장 최근) 취소
   🛡️ v3.6.42 — 바로 완료한 건(status:'ok' · auto)은 받은 포인트도 그 자리에서 회수(addPoints(-award)).
   옛 확인 대기(status:'pending')는 예전처럼 지우고 무덤돌만 남깁니다.
   짧은 탭과 부딪치지 않게: 누르고 0.5초가 지나면 취소를 실행하고, 손을 뗀 뒤 따라오는 클릭은
   LIFE_LP.suppressUntil 로 막는다. 손가락이 10px 넘게 움직이면(스크롤) 타이머를 끈다. */
var LIFE_LP = {timer:null, k:"", x0:0, y0:0, suppressUntil:0};var LIFE_TAP = {lastK:"", lastAt:0};          /* v3.6.25 — 중복 클릭(한 번 누른 것이 두 번) 방지 */function lifeTileEl(k){ try{ return document.querySelector('[data-act="lifeTap"][data-k="' + k + '"]'); }catch(e){ return null; } }function lifeLPClear(){ if(LIFE_LP.timer){ clearTimeout(LIFE_LP.timer); LIFE_LP.timer = null; } LIFE_LP.k = ""; }/* ══ 🌿 v3.6.25 — 취소는 **기록을 지우는 대신 id 를 기억(무덤돌)**합니다.
   서버 quest_kid_push 의 pointRequests 는 _q_union(합집합)이라 지운 건을 다시 돌려주기 때문에,
   그냥 지우면 토스트만 뜨고 숫자가 그대로(또는 다시 올라) 보였습니다.
   기억해 둔 id 는 lifeStat·오늘의 미션 숫자에서 빼고, 엄마가 그 뒤에 승인하면 다시 보입니다. */
function lifeCancelLast(k){
  const t = LIFE_TILES.filter(x => x.k === k)[0];
  if(!t) return;
  const cancelSet = reqCancelSet();
  const pend = (Array.isArray(S.pointRequests) ? S.pointRequests : [])
    .filter(r => r && r.life === k && lifeInRound(r) && !reqCanceled(r.id, cancelSet))   /* v3.6.51 — 이번 회차(완료 리셋 이후) 기록만 취소 */
    .filter(r => r.status === "pending" || (r.status === "ok" && r.auto));
  if(!pend.length){ toast("↩️ " + t.name + " — 오늘 취소할 완료가 없어!", lifeTileEl(k)); return; }
  pend.sort((a, b) => (Number(b.ts) || Date.parse(b.at) || 0) - (Number(a.ts) || Date.parse(a.at) || 0));
  const victim = pend[0];
  reqAddCancel(victim.id);                                  /* 무덤돌 — 서버가 되살려도 다시는 숫자에 안 들어감 */
  let msg;
  if(victim.status === "ok"){
    /* 🛡️ v3.6.42 — 바로 받은 포인트를 그대로 회수 */
    const got = Math.max(0, Math.round(Number(victim.award != null ? victim.award : victim.want) || 0));
    if(got > 0) addPoints(-got, "↩️ 생활 루틴 취소 · " + t.emoji + " " + t.name, {id:"lifex" + String(victim.id || hid())});
    msg = "↩️ " + t.name + " 완료 취소" + (got > 0 ? " · −" + fmtP(got) + " EXP" : "");
  }else{
    S.pointRequests = (S.pointRequests || []).filter(r => r !== victim);
    msg = "↩️ " + t.name + " 1건 취소됐어!";
  }
  save();
  renderMissions();
  if(VIEW === "request") renderRequestPane();
  try{ if(navigator.vibrate) navigator.vibrate(18); }catch(e){}
  toast(msg, lifeTileEl(k));
  if(SYNC.timer){ clearTimeout(SYNC.timer); SYNC.timer = null; }
  syncPush();
}if(window.PointerEvent){
  document.addEventListener("pointerdown", function(e){
    const tile = e.target && e.target.closest ? e.target.closest('[data-act="lifeTap"]') : null;
    if(!tile || (e.button != null && e.button !== 0)) return;
    lifeLPClear();
    LIFE_LP.k = String(tile.dataset.k || "");
    LIFE_LP.x0 = e.clientX; LIFE_LP.y0 = e.clientY;
    LIFE_LP.timer = setTimeout(function(){
      LIFE_LP.timer = null;
      const k = LIFE_LP.k;
      LIFE_LP.k = "";
      LIFE_LP.suppressUntil = Date.now() + 900;
      if(k) lifeCancelLast(k);
    }, 500);
  }, true);
  document.addEventListener("pointermove", function(e){
    if(!LIFE_LP.timer) return;
    if(Math.abs(e.clientX - LIFE_LP.x0) > 10 || Math.abs(e.clientY - LIFE_LP.y0) > 10) lifeLPClear();
  }, {passive:true, capture:true});
  document.addEventListener("pointerup", lifeLPClear, true);
  document.addEventListener("pointercancel", lifeLPClear, true);
}else{
  document.addEventListener("touchstart", function(e){
    const tile = e.target && e.target.closest ? e.target.closest('[data-act="lifeTap"]') : null;
    if(!tile || e.touches.length !== 1) return;
    lifeLPClear();
    LIFE_LP.k = String(tile.dataset.k || "");
    LIFE_LP.x0 = e.touches[0].clientX; LIFE_LP.y0 = e.touches[0].clientY;
    LIFE_LP.timer = setTimeout(function(){
      LIFE_LP.timer = null;
      const k = LIFE_LP.k; LIFE_LP.k = ""; LIFE_LP.suppressUntil = Date.now() + 900;
      if(k) lifeCancelLast(k);
    }, 500);
  }, {passive:true, capture:true});
  document.addEventListener("touchmove", function(e){
    if(!LIFE_LP.timer || e.touches.length !== 1) return;
    if(Math.abs(e.touches[0].clientX - LIFE_LP.x0) > 10 || Math.abs(e.touches[0].clientY - LIFE_LP.y0) > 10) lifeLPClear();
  }, {passive:true, capture:true});
  document.addEventListener("touchend", lifeLPClear, true);
  document.addEventListener("touchcancel", lifeLPClear, true);
}/* ══ 🛡️ v3.6.42 — 미션 즉시 완료 취소 (완료 카드 0.5초 길게 누르기 · 생활 타일과 같은 손맛)
   지급했던 포인트를 그대로 회수(addPoints(-NP))하고, clearedAt 을 빈 문자열로 비워
   다음 push 에서 서버·다이어리에도 완료 해제가 전달됩니다. */
function misUndoDone(id){
  const m = S.missions.find(x=>x.id===id); if(!m) return;
  if(!misCleared(m)) return;
  const pts = misRewardPts(m);   /* 🎓 v3.6.122 — 학원 미션은 체크 시트로 지급한 합계를 그대로 회수 */
  const title = m.title || "미션";
  m.clearedAt = "";
  m.openAt = null;
  try{ delete m.awardPts; }catch(e){}
  misAwardSet(m.id, null);
  if(pts > 0) addPoints(-pts, "↩️ 미션 완료 취소 · " + title, {id: hid()});
  save(); renderMissions(); renderHome();
  try{ if(navigator.vibrate) navigator.vibrate(18); }catch(e){}
  let anchorEl = null;
  try{ anchorEl = document.querySelector('#missionList [data-id="' + String(id).replace(/["\\]/g, '') + '"]'); }catch(e){}
  toast("↩️ " + title + " 완료 취소" + (pts > 0 ? " · −" + fmtP(pts) + " EXP" : ""), anchorEl);
  if(SYNC.timer){ clearTimeout(SYNC.timer); SYNC.timer = null; }
  syncPush();
}var MIS_LP = {timer:null, id:"", x0:0, y0:0};function misLPClear(){ if(MIS_LP.timer){ clearTimeout(MIS_LP.timer); MIS_LP.timer = null; } MIS_LP.id = ""; }function misLPTarget(e){
  if(!e || !e.target || !e.target.closest) return null;
  var card = e.target.closest('[data-mislong]');
  if(!card || !card.classList || !card.classList.contains('clear')) return null;
  return card;
}if(window.PointerEvent){
  document.addEventListener("pointerdown", function(e){
    const card = misLPTarget(e);
    if(!card || (e.button != null && e.button !== 0)) return;
    if(Date.now() < (LIFE_LP.suppressUntil || 0)) return;
    misLPClear();
    MIS_LP.id = String(card.dataset.id || "");
    MIS_LP.x0 = e.clientX; MIS_LP.y0 = e.clientY;
    MIS_LP.timer = setTimeout(function(){
      MIS_LP.timer = null;
      const id = MIS_LP.id; MIS_LP.id = "";
      LIFE_LP.suppressUntil = Date.now() + 900;
      if(id) misUndoDone(id);
    }, 500);
  }, true);
  document.addEventListener("pointermove", function(e){
    if(!MIS_LP.timer) return;
    if(Math.abs(e.clientX - MIS_LP.x0) > 10 || Math.abs(e.clientY - MIS_LP.y0) > 10) misLPClear();
  }, {passive:true, capture:true});
  document.addEventListener("pointerup", misLPClear, true);
  document.addEventListener("pointercancel", misLPClear, true);
}else{
  document.addEventListener("touchstart", function(e){
    const card = misLPTarget(e);
    if(!card || e.touches.length !== 1) return;
    misLPClear();
    MIS_LP.id = String(card.dataset.id || "");
    MIS_LP.x0 = e.touches[0].clientX; MIS_LP.y0 = e.touches[0].clientY;
    MIS_LP.timer = setTimeout(function(){
      MIS_LP.timer = null;
      const id = MIS_LP.id; MIS_LP.id = "";
      if(id) misUndoDone(id);
    }, 500);
  }, {passive:true, capture:true});
  document.addEventListener("touchmove", function(e){
    if(!MIS_LP.timer || e.touches.length !== 1) return;
    if(Math.abs(e.touches[0].clientX - MIS_LP.x0) > 10 || Math.abs(e.touches[0].clientY - MIS_LP.y0) > 10) misLPClear();
  }, {passive:true, capture:true});
  document.addEventListener("touchend", misLPClear, true);
  document.addEventListener("touchcancel", misLPClear, true);
}function renderMissions(){
  const today = todayStr();
  try{ if(typeof renderWeekEventUI === "function") renderWeekEventUI(); }catch(e){}   /* 💎 v3.6.75 — 오늘 요일 이벤트 띠 */
  const list = $("#missionList");
  const mis = missionList();                      /* 오늘 숙제장 — #172 개수 제한 없이 전부 */
  const dEl = $("#missionDateBadge");
  if(dEl) dEl.textContent = todayBadgeKR();
  renderLifeTiles();
  if(!mis.length){
    list.innerHTML = '<div class="empty">오늘의 미션이 아직 없어요.<br>엄마가 다이어리에서 숙제장처럼 넣어 주면 여기에 떠요!</div>';
  }else{
    /* 🛡️ v3.6.34 — RPG 퀘스트 카드형 (완료=회색+CLEAR! 스탬프 · 대기=⏳ 엄마 확인 중 + ↩️ 취소 · 미완료=보상 배지+완료!) */
    list.innerHTML = mis.map((m, i) => missionCardHTML(m, i, today)).join("");
  }
  /* ⚔️ 오늘의 퀘스트 EXP 게이지 HUD */
  renderQuestHud(mis);
  /* v3.6.33 — 날짜와 무관한 누적 진행(엄마가 🔄 완료 리셋할 때까지) */
  const clearedToday = mis.filter(misCleared).length;
  const waitToday = mis.filter(misWaiting).length;
  const progToday = Math.min(mis.length, clearedToday + waitToday);   /* ⏳ 확인 중도 진행으로 (v3.4.3) */
  $("#missionCount").textContent = mis.length
    ? (progToday + " / " + mis.length + " 끝냈어"
       + (waitToday ? (progToday >= mis.length ? " · ⏳ 모두 확인 중!" : " · ⏳ 확인 중 " + waitToday) : ""))
    : "미션 없음";
}
/* ── 왼쪽으로 밀어 지우기: 포인터/터치 공통, 가로 이동이 세로보다 클 때만 민다 ── */
var SWP = {row:null, inner:null, x0:0, y0:0, dx:0, startOpen:0, lock:false, moved:false, suppress:0};var SWP_OPEN = -92, SWP_FAR = -132;function swCloseAll(except){
  document.querySelectorAll(".swrow.open").forEach(function(r){
    if(r === except) return;
    r.classList.remove("open");
    var i = r.querySelector(".swinner"); if(i) i.style.transform = "";
  });
}function swRowOf(t){ return (t && t.closest) ? t.closest(".swrow") : null; }function swDown(e){
  if(e.button != null && e.button !== 0) return;
  var t = e.target; var row = swRowOf(t); if(!row) return;
  if(t.closest("button, a, input, textarea")) return;      /* 카드 안 버튼을 누를 땐 밀지 않아요 */
  swCloseAll(row);
  SWP.row = row; SWP.inner = row.querySelector(".swinner");
  SWP.x0 = e.clientX; SWP.y0 = e.clientY; SWP.dx = 0; SWP.lock = false; SWP.moved = false;
  SWP.startOpen = row.classList.contains("open") ? SWP_OPEN : 0;
}function swMove(e){
  if(!SWP.row) return;
  var dx = e.clientX - SWP.x0, dy = e.clientY - SWP.y0;
  if(!SWP.lock){
    if(Math.abs(dx) < 9 || Math.abs(dx) <= Math.abs(dy)) return;
    SWP.lock = true;
  }
  SWP.moved = true; SWP.dx = dx;
  var x = Math.max(SWP_FAR - 28, Math.min(0, SWP.startOpen + dx));
  if(SWP.inner) SWP.inner.style.transform = "translateX(" + x + "px)";
  if(e.cancelable) e.preventDefault();
}function swUp(){
  if(!SWP.row) return;
  var row = SWP.row, inner = SWP.inner, x = SWP.dx, moved = SWP.moved;
  SWP.row = null; SWP.inner = null;
  if(!moved) return;
  var total = SWP.startOpen + x;
  if(total <= SWP_FAR){ swHide(row); return; }
  if(total <= -46){ row.classList.add("open"); if(inner) inner.style.transform = "translateX(" + SWP_OPEN + "px)"; }
  else { row.classList.remove("open"); if(inner) inner.style.transform = ""; }
  SWP.suppress = Date.now();      /* 밀고 난 뒤 따라오는 클릭이 카드 버튼을 누르지 않게 */
}function swHide(row){
  if(!row || row.classList.contains("swgone")) return;
  var closeIt = function(){ row.classList.remove("open"); var i = row.querySelector(".swinner"); if(i) i.style.transform = ""; };
  if(row.dataset.hideNew === "1"){          /* 💖 확인 전 카드 — 실수로 포인트를 놓치지 않게 막는다 */
    closeIt(); toast("먼저 💖 확인을 눌러줘!"); return;
  }
  var kind = row.dataset.hideKind, id = row.dataset.hideId;
  if(!id) return;
  kidHide(kind === "req" ? KID_HIDE_REQ : KID_HIDE_HIST, id);   /* 이 폰 + 서버(S.kidHide)에 함께 기록 */
  row.classList.add("swgone");
  setTimeout(function(){ renderRequestPane(); renderHome(); refreshHistorySheet(); }, 170);
  /* v3.6 — 숨김은 조용히 (토스트 없음). 엄마 기록·포인트는 그대로예요. */
}if(window.PointerEvent){
  document.addEventListener("pointerdown", swDown, true);
  document.addEventListener("pointermove", swMove, {passive:false, capture:true});
  document.addEventListener("pointerup", swUp, true);
  document.addEventListener("pointercancel", swUp, true);
} else {
  document.addEventListener("touchstart", function(e){ if(e.touches.length === 1) swDown(e.touches[0]); }, {passive:true, capture:true});
  document.addEventListener("touchmove", function(e){ if(e.touches.length === 1) swMove(e.touches[0]); }, {passive:false, capture:true});
  document.addEventListener("touchend", swUp, true);
  document.addEventListener("mousedown", swDown, true);
  document.addEventListener("mousemove", swMove, true);
  document.addEventListener("mouseup", swUp, true);
}/* 🎁 v3.6.19 — 다 받은 선물 카드 좌우 슬라이딩 정리 (류류님 "슬라이딩으로 없애주랑")
   · 손가락/마우스를 따라 translateX 로 움직이고 투명해지다가, 75px 를 넘겨 놓으면 날아가며 정리
   · 임계 미만이면 제자리로 부드럽게 복귀 · 카드 안 버튼(✕·지갑에 넣기)을 누를 때는 밀지 않음 */
var GSW = {el:null, x0:0, y0:0, dx:0, lock:false, moved:false, suppress:0};var GSW_FAR = 75;function gswOf(t){ return (t && t.closest) ? t.closest(".gsw") : null; }function gswDown(e){
  if(e.button != null && e.button !== 0) return;
  var w = gswOf(e.target); if(!w) return;
  if(w.dataset.done !== "1") return;                      /* 미수령 선물은 밀어도 그대로 */
  if(e.target.closest && e.target.closest("button, a, input, textarea")) return;
  GSW.el = w; GSW.x0 = e.clientX; GSW.y0 = e.clientY; GSW.dx = 0; GSW.lock = false; GSW.moved = false;
  w.classList.add("drag");
}function gswMove(e){
  var w = GSW.el; if(!w) return;
  var dx = e.clientX - GSW.x0, dy = e.clientY - GSW.y0;
  if(!GSW.lock){
    if(Math.abs(dx) < 10 || Math.abs(dx) <= Math.abs(dy)) return;
    GSW.lock = true;
  }
  GSW.moved = true; GSW.dx = dx;
  w.style.transform = "translateX(" + dx + "px)";
  w.style.opacity = String(Math.max(0.12, 1 - Math.abs(dx) / 170));
  if(e.cancelable) e.preventDefault();
}function gswUp(){
  var w = GSW.el; if(!w) return;
  GSW.el = null;
  var dx = GSW.dx, moved = GSW.moved;
  w.classList.remove("drag");
  if(!moved){ w.style.transform = ""; w.style.opacity = ""; return; }
  GSW.suppress = Date.now();
  if(Math.abs(dx) >= GSW_FAR){
    var dir = dx < 0 ? -1 : 1;
    var dist = Math.max(340, Math.round(w.getBoundingClientRect().width * 0.92));
    w.classList.add("gone");
    w.style.transform = "translateX(" + (dir * dist) + "px)";
    w.style.opacity = "0";
    var id = w.dataset.giftId;
    setTimeout(function(){ giftDismiss(id); }, 230);
    return;
  }
  w.style.transform = "";
  w.style.opacity = "";
  w.style.transition = "";
}if(window.PointerEvent){
  document.addEventListener("pointerdown", gswDown, true);
  document.addEventListener("pointermove", gswMove, {passive:false, capture:true});
  document.addEventListener("pointerup", gswUp, true);
  document.addEventListener("pointercancel", gswUp, true);
} else {
  document.addEventListener("touchstart", function(e){ if(e.touches.length === 1) gswDown(e.touches[0]); }, {passive:true, capture:true});
  document.addEventListener("touchmove", function(e){ if(e.touches.length === 1) gswMove(e.touches[0]); }, {passive:false, capture:true});
  document.addEventListener("touchend", gswUp, true);
  document.addEventListener("mousedown", gswDown, true);
  document.addEventListener("mousemove", gswMove, true);
  document.addEventListener("mouseup", gswUp, true);
}
document.addEventListener("click", function(e){
  if(!SWP.suppress || Date.now() - SWP.suppress > 400) return;
  SWP.suppress = 0;
  if(e.target.closest && e.target.closest(".swdel")) return;   /* 지우기 버튼은 그대로 동작 */
  e.stopPropagation(); e.preventDefault();
}, true);
