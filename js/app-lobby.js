"use strict";
/* 래현 퀘스트 — js/app-lobby.js · 레벨·무기·수정 · 🖼️ 상점(배경·이펙트·목소리·우주선) · ⚔️ 합성 헬퍼 · 💎 요일 이벤트 · 로비 HUD · 🎵 BGM · 홈 렌더 */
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
/* ✨ v3.6.131 — 이펙트(LOBBY_FX)와 추가 장착 오라(LOBBY_FX_AURAS)를 모두 id 로 찾습니다 */
function isFxAuraId(id){ id = String(id == null ? "" : id); return LOBBY_FX_AURAS.some(function(a){ return a.id === id; }); }
function lobbyFxAuraOf(id){ id = String(id == null ? "" : id); return LOBBY_FX_AURAS.filter(function(a){ return a.id === id; })[0] || null; }
function lobbyFxAnyOf(id){ id = String(id == null ? "" : id); return LOBBY_FX.filter(function(f){ return f.id === id; })[0] || lobbyFxAuraOf(id) || null; }
function lobbyFxOf(id){ return LOBBY_FX.filter(function(f){ return f.id === id; })[0] || lobbyFxAuraOf(id) || LOBBY_FX[0]; }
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
  return "assets/space/" + s.file + "?v=" + (window.__questVersion || "3.6.122");
}
function shipSpentCrystals(){ var n = 0; ownedShipList().forEach(function(id){ n += Number(lobbyShipOf(id).price) || 0; }); return n; }
function shipParkedURL(id){
  var s = lobbyShipOf(id);
  return "assets/space/" + (s.parked || s.file) + "?v=" + (window.__questVersion || "3.6.122");
}
/* 🚀 v3.6.103 — 로비 주차장: 보유 우주선 중 최대 2대 주차(v3.6.110) · 우주선마다 독립 버튼 · id별 곡선 궤적 4종 · 비행 크기 1.5배 · 격납고 넣기/꺼내기 */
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
/* 주차 순서: 1번 자리(대표·오른쪽 아래)=장착 우주선, 나머지는 SHIP_SKINS 순서로 보조 자리에 (🚀 v3.6.110 — 메인에는 최대 2대까지만! 보유 4~7대여도 2대만 주차 · 다른 우주선은 상점에서 장착 변경) */
function lobbyShipSlots(){
  var eq = equippedShipId(), out = [eq];
  ownedShipList().forEach(function(x){ if(out.indexOf(x) < 0) out.push(x); });
  return out.slice(0, 2);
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
    if(!LOBBY_FX.some(function(f){ return f.id === id; }) && !LOBBY_FX_AURAS.some(function(a){ return a.id === id; })) return;   /* ✨ v3.6.131 — 오라 가격도 함께 보존 */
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
      if(!LOBBY_FX.some(function(f){ return f.id === id; }) && !LOBBY_FX_AURAS.some(function(a){ return a.id === id; })) return;   /* ✨ v3.6.131 — 오라 가격도 합치기 */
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
  /* ✨ v3.6.131 — 이펙트(LOBBY_FX) + 추가 장착 오라(LOBBY_FX_AURAS) 모두 S.ownedFx 한 목록에 쌓입니다 */
  S.ownedFx.forEach(function(x){ x = String(x == null ? "" : x); if(out.indexOf(x) < 0 && (LOBBY_FX.some(function(f){ return f.id === x; }) || LOBBY_FX_AURAS.some(function(a){ return a.id === x; }))) out.push(x); });
  S.ownedFx = out;
  return out;
}
function ownedFx(id){ return ownedFxList().indexOf(String(id || "")) >= 0; }
function equippedFxId(){
  var id = (S && typeof S.equippedFx === "string") ? S.equippedFx : "star";
  if(ownedFxList().indexOf(id) < 0 || isFxAuraId(id)) id = "star";   /* ✨ v3.6.131 — 이펙트 슬롯에는 이펙트만(오라는 S.fxAura) */
  return id;
}
/* ✨ v3.6.131 — 추가 장착 오라 슬롯(S.fxAura · 기본 없음 = "") */
function equippedFxAuraId(){
  var id = (S && typeof S.fxAura === "string") ? S.fxAura : "";
  if(!id || ownedFxList().indexOf(id) < 0 || !isFxAuraId(id)) return "";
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
  addF.forEach(function(x){ x = String(x == null ? "" : x); if(f.indexOf(x) < 0 && (LOBBY_FX.some(function(q){ return q.id === x; }) || LOBBY_FX_AURAS.some(function(q){ return q.id === x; }))) f.push(x); });
  S.ownedFx = f;
  var srvFx = "";
  if(st && typeof st.equippedFx === "string" && st.equippedFx) srvFx = st.equippedFx;
  if(!srvFx && shopSrv && typeof shopSrv.eqFx === "string") srvFx = shopSrv.eqFx;
  var curF = (typeof S.equippedFx === "string") ? S.equippedFx : "";
  if((!curF || curF === "star" || f.indexOf(curF) < 0 || isFxAuraId(curF)) && srvFx && f.indexOf(srvFx) >= 0 && !isFxAuraId(srvFx)) S.equippedFx = srvFx;
  if(f.indexOf(S.equippedFx) < 0 || isFxAuraId(S.equippedFx)) S.equippedFx = "star";
  /* ✨ v3.6.131 — 추가 장착 오라 슬롯(S.fxAura) 합치기: 이 폰이 비어 있을 때만 서버 값을 이어받기(기본 없음 = "") */
  var srvAura = "";
  if(st && typeof st.fxAura === "string" && st.fxAura) srvAura = st.fxAura;
  if(!srvAura && shopSrv && typeof shopSrv.eqFxAura === "string") srvAura = shopSrv.eqFxAura;
  var curA = (typeof S.fxAura === "string") ? S.fxAura : "";
  if(!curA && srvAura && f.indexOf(srvAura) >= 0 && isFxAuraId(srvAura)) S.fxAura = srvAura;
  if(typeof S.fxAura !== "string" || (S.fxAura && (f.indexOf(S.fxAura) < 0 || !isFxAuraId(S.fxAura)))) S.fxAura = "";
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
  S.hanjaRound.shop = {bgs: a.slice(), eqBg: S.equippedBg, fxs: f.slice(), eqFx: S.equippedFx, eqFxAura: S.fxAura || "", voices: vo.slice(), eqVoice: S.voiceId, ships: shp.slice(), eqShip: S.shipId, fus: fu.slice(), eqFus: S.equippedFusion || "", fusSpent: S.fusSpent, fusLog: fusionLogCopy(), fxPaid: fxPaidCopy(), savedFusions: S.savedFusions.slice()};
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
/* 💎 v3.6.109 — 상점 모든 수정 구매에 "💎 OO개로 구매할까요?" 확인창 (실수 터치 방지 · 래현 요청)
   · 미보유 아이템 구매 버튼 → 바로 결제하지 않고 확인 시트(취소 / 구매하기)를 띄우고, 구매하기를 눌러야 buyLobbyBg 실행
   · 수정이 부족하면 확인창 없이 기존처럼 부족 토스트 + shake · 이미 보유한 아이템 장착은 확인 없이 즉시 장착 */
function confirmLobbyBg(id){
  id = String(id || "");
  var b = LOBBY_BGS.filter(function(x){ return x.id === id; })[0];
  if(!b) return false;
  if(ownedBg(id)) return equipLobbyBg(id);
  if(availableCrystals() < b.price) return buyLobbyBg(id);
  needConfirm(b.icon + " " + b.name + "\n💎 수정 " + b.price + "개로 구매할까요?", "구매하기", function(){
    closeSheet();
    buyLobbyBg(id);
  });
  return true;
}
/* ✨ v3.6.66 — 회전 이펙트 레이어(.lb-fx) · 상점 썸네일 미리보기(.fx-mini) 공용 마크업
   ✨ v3.6.70 — 그림 마법진(file) 7종은 은은한 발광(.fx-halo) + 천천히 도는 그림 링(.fx-ringimg img)
   · 그림이 없는 star(기본 별빛 궤도)는 기존 CSS 궤도(.fx-glow / .fx-ring r1~r3 / .fx-orb o1~o6) 그대로
   ✨ v3.6.131 — 이펙트에서 궤도 입자(.fx-mote)·반짝임(.fx-spark)·불티(.fx-ember)를 떼어 냄(회전·광택·퍼지는 링·종별 움직임은 유지 · fire 는 v3.6.130 그대로).
   · 그 입자들은 추가 장착 '오라'(LOBBY_FX_AURAS · fxAuraInnerHTML) 전용 .fx-aorb/.fx-atw/.fx-adrift 로 되살렸습니다. */
function fxAuraInnerHTML(fx){
  /* ✨ v3.6.131 — 추가 장착 오라: 그림 없이 CSS·문자 입자만(희미한 빛 링 + 궤도 글자 + 반짝임 + 흩날리는/떠오르는 입자) */
  var parts = (fx && Array.isArray(fx.parts) && fx.parts.length) ? fx.parts : ["✦","✧"];
  var orbN = (fx && typeof fx.orb === "number") ? fx.orb : 8;
  var drive = (fx && fx.drive === "fall") ? "fall" : "up";
  var s = '<span class="fx-aglow"></span>';
  if(orbN > 0){
    s += '<span class="fx-aring r1"></span><span class="fx-aring r2"></span>';
    for(var i = 0; i < orbN; i++) s += '<span class="fx-aorb a' + (i + 1) + '"><i>' + esc(parts[i % parts.length]) + '</i></span>';
  }
  for(var k = 0; k < 6; k++) s += '<span class="fx-atw k' + (k + 1) + '"></span>';
  for(var d = 0; d < 8; d++){
    var ch = (drive === "fall") ? ('<i>' + esc(parts[d % parts.length]) + '</i>') : '';
    s += '<span class="fx-adrift d' + (d + 1) + ' fx-' + drive + '">' + ch + '</span>';
  }
  return s;
}
/* 💎 v3.6.133 — 부유 수호 수정: 다면체 수정 6개(보라·하늘·분홍) + 금빛 깃털 3개 (SVG · 이미지 0장) */
function fxPetCrystalsHTML(){
  var cry = '<svg class="fx-pc-svg" viewBox="0 0 40 64" aria-hidden="true" focusable="false">'
    + '<polygon class="pc-f1" points="20,2 7,16 20,31"/>'
    + '<polygon class="pc-f2" points="20,2 33,16 20,31"/>'
    + '<polygon class="pc-f3" points="7,16 12,54 20,62 20,31"/>'
    + '<polygon class="pc-f4" points="33,16 20,31 20,62 28,54"/>'
    + '<polygon class="pc-f5" points="20,5 22,31 20,58 18,31"/>'
    + '<path class="pc-edge" d="M20 2 L7 16 L12 54 L20 62 L28 54 L33 16 Z"/>'
    + '</svg>';
  var fea = '<svg class="fx-pc-fsvg" viewBox="0 0 64 36" aria-hidden="true" focusable="false">'
    + '<path class="pc-fe-body" d="M61 4 C41 4 21 12 5 31 C13 29 18 27 22 24 L19 22 C25 20 29 18 33 15 L30 13 C35 11 39 9 43 8 L40 6 C46 5 54 4 61 4 Z"/>'
    + '<path class="pc-fe-hi" d="M56 6 C41 8 25 15 13 27 C26 24 44 17 56 6 Z"/>'
    + '<path class="pc-fe-shaft" d="M62 3 C45 12 24 21 3 33"/>'
    + '<path class="pc-fe-barb" d="M45 11 C43 8 40 8 36 9 M35 16 C33 13 30 13 26 14 M27 21 C25 18 22 18 18 19 M19 26 C17 23 14 24 11 25"/>'
    + '</svg>';
  var s = '<span class="fx-pc-glow"></span><span class="fx-pc-ring r1"></span><span class="fx-pc-ring r2"></span>';
  for(var i = 1; i <= 6; i++) s += '<span class="fx-pc-c c' + i + '"><i>' + cry + '</i></span>';
  for(var j = 1; j <= 3; j++) s += '<span class="fx-pc-f f' + j + '"><i>' + fea + '</i></span>';
  for(var k = 1; k <= 8; k++) s += '<span class="fx-pc-sp s' + k + '"></span>';
  return s;
}
function fxLayerInnerHTML(fx){
  if(fx && fx.spiral) return "";   /* 🌀 v3.6.132 — 나선형 3종은 전용 레이어(#lobbySpiralBack/Front) · js/fx-spiral.js 렌더러가 그림 */
  if(fx && fx.custom === "crystals") return fxPetCrystalsHTML();   /* 💎 v3.6.133 — 부유 수호 수정 리디자인 */
  if(fx && fx.aura) return fxAuraInnerHTML(fx);
  if(fx && fx.file){
    var fsrc = "assets/fx/" + fx.file + "?v=" + (window.__questVersion || "3.6.122");
    /* 🔥 v3.6.130 — 불꽃 소용돌이(fire)만 v3.6.127 이전 모습으로 되돌림: 천천히 도는 마법진 그림(fxSpinA 18s) + 은은한 발광(.fx-halo)만.
       일렁임(fxFlameFlicker)·광택·퍼지는 링·불티·궤도 입자·반짝임을 넣지 않습니다 */
    if(fx.id === "fire"){
      return '<span class="fx-halo"></span>'
        + '<span class="fx-ringimg"><img src="' + esc(fsrc) + '" alt="" draggable="false"></span>';
    }
    /* ✨ v3.6.127 → v3.6.131 — 살아 움직이는 이펙트: 회전 마법진 + 훑는 광택(sheen) + 퍼지는 링(pulse×2)
       · v3.6.127 에서 얹은 불티(.fx-ember)·궤도 입자(.fx-mote)·반짝임(.fx-spark)은 v3.6.131 에서 떼어 냄(회전·광택·링·종별 움직임은 유지 · fire 제외) */
    return '<span class="fx-halo"></span>'
      + '<span class="fx-sheen"></span>'
      + '<span class="fx-ringimg"><img src="' + esc(fsrc) + '" alt="" draggable="false"></span>'
      + '<span class="fx-pulse p1"></span><span class="fx-pulse p2"></span>';
  }
  var parts = (fx && Array.isArray(fx.parts) && fx.parts.length) ? fx.parts : ["✦","✧","✦","✧","✦","✧"];
  var s = '<span class="fx-glow"></span><span class="fx-ring r1"></span><span class="fx-ring r2"></span><span class="fx-ring r3"></span>';
  for(var i = 0; i < 6; i++) s += '<span class="fx-orb o' + (i + 1) + '"><i>' + esc(parts[i % parts.length]) + '</i></span>';
  return s;
}
/* ⚔️🔥🐉💎 v3.6.122 — fxLayerClass: style:"static"(무기 오라·동반자 궤도 4종)이면 fx-static 을 붙여 회전(fxSpinA)을 끄고 둥둥(fxFloatA)으로
   ✨ v3.6.131 — 오라(aura:true)는 fx-aura-layer 를 함께 붙입니다(로비 별도 슬롯 #lobbyFxAura · CSS 가 별도로 숨김) */
function fxLayerClass(fx, mini){
  fx = fx || {};
  return "lb-fx" + (fx.aura ? " fx-aura-layer" : "") + (fx.spiral ? " fx-spiral-host" : "") + " fd-" + String(fx.id || "star") + ((fx.style === "static") ? " fx-static" : "") + (mini ? " fx-mini" : "");
}
function fxLayerHTML(id, mini){
  var fx = lobbyFxOf(id);
  /* 🌀 v3.6.132 — 나선형 3종: 썸네일은 대표 프레임(dataURL 캐시) · 크게 보기는 이 자리에 라이브 캔버스/링을 붙입니다 */
  if(fx && fx.spiral && typeof RQSpiral !== "undefined"){
    if(mini) return '<div class="' + fxLayerClass(fx, true) + ' fx-spiral-thumb" aria-hidden="true"><img src="' + RQSpiral.thumb(fx.id) + '" alt="" draggable="false"></div>';
    return '<div class="' + fxLayerClass(fx, false) + ' fx-spiral-zoom" data-spiral-zoom="' + esc(fx.id) + '" aria-hidden="true"></div>';
  }
  return '<div class="' + fxLayerClass(fx, mini) + '" aria-hidden="true">' + fxLayerInnerHTML(fx) + '</div>';
}
/* 🌀 v3.6.132 — 로비 나선형 레이어(#lobbySpiralBack/Front) 동기화: 나선형이 아니면 비우고, 나선형이면 무기 기준으로 배치 */
function lobbySpiralSync(fxId){
  var back = $("#lobbySpiralBack"), front = $("#lobbySpiralFront");
  if(typeof RQSpiral === "undefined" || !RQSpiral.is(fxId)){
    if(back) back.innerHTML = "";
    if(front) front.innerHTML = "";
    try{ if(typeof RQSpiral !== "undefined") RQSpiral.unmountLobby(); }catch(e){}
    return;
  }
  var show = document.querySelector("#lobby .lb-show"), wp = $("#lobbyWeapon"), pod = document.querySelector("#lobby .lb-podium");
  if(!show || !wp || !back || !front) return;
  RQSpiral.mountLobby(fxId, {show: show, weapon: wp, podium: pod, back: back, front: front});
}
function equipLobbyFx(id){
  id = String(id || "");
  if(!ownedFx(id)) return false;
  if(isFxAuraId(id)) S.fxAura = id;                   /* ✨ v3.6.131 — 오라는 추가 장착 슬롯(이펙트는 그대로) */
  else S.equippedFx = id;
  save();
  try{ renderShop(); renderHome(); renderGauge(); }catch(e){}
  var f = lobbyFxOf(id);
  toast(f.icon + " " + f.name + " 장착!" + (isFxAuraId(id) ? " (이펙트와 함께!)" : ""));
  return true;
}
function unequipLobbyFxAura(){
  if(!S) return false;
  if(!S.fxAura) return false;
  S.fxAura = "";
  save();
  try{ renderShop(); renderHome(); renderGauge(); }catch(e){}
  toast("✨ 오라를 해제했어!");
  return true;
}
function equipLobbyFxAura(id){ return equipLobbyFx(id); }   /* 별칭: 오라 카드 장착 버튼(shopFxEquip)과 같은 흐름 */
function buyLobbyFx(id){
  id = String(id || "");
  var f = lobbyFxAnyOf(id);
  if(!f) return false;
  if(ownedFx(id)) return equipLobbyFx(id);            /* 이미 산 이펙트는 다시 사지 않고 무료 장착 */
  if(f.xmasGift){
    toast("🎄 " + f.icon + " " + f.name + " 은 크리스마스 이벤트(12/25~27) 첫 접속 선물이야!");
    return false;
  }
  var avail = availableCrystals();
  if(avail < f.price){
    toast("💎 수정이 부족해! " + f.icon + " " + f.name + " · 수정 " + f.price + "개 필요 (지금 " + avail + "개)");
    try{ var it = document.querySelector('.shop-item.fx-item[data-fx="' + id + '"]'); if(it){ it.classList.remove("shake"); void it.offsetWidth; it.classList.add("shake"); } }catch(e){}
    return false;
  }
  var a = ownedFxList().slice();
  if(a.indexOf(id) < 0) a.push(id);
  S.ownedFx = a;
  if(isFxAuraId(id)) S.fxAura = id;                     /* ✨ v3.6.131 — 오라 구매 → 오라 슬롯에 바로 장착(이펙트 유지) */
  else S.equippedFx = id;                               /* 이펙트 구매 완료 → 바로 장착 */
  if(!S.fxPaid || typeof S.fxPaid !== "object" || Array.isArray(S.fxPaid)) S.fxPaid = {};
  S.fxPaid[id] = Number(f.price) || 0;                 /* 💎 v3.6.73 — 실제로 낸 수정 기록(이후 가격이 바뀌어도 이 금액으로) */
  save();
  try{ renderShop(); renderHome(); renderGauge(); burst(14, ["💎","✨","🎉","🌟"]); }catch(e){}
  toast("🎉 " + f.icon + " " + f.name + " 구매 완료! 바로 장착했어!");
  return true;
}
function confirmLobbyFx(id){
  id = String(id || "");
  var f = lobbyFxAnyOf(id);
  if(!f) return false;
  if(ownedFx(id)) return equipLobbyFx(id);
  if(f.xmasGift){
    toast("🎄 " + f.icon + " " + f.name + " 은 크리스마스 이벤트(12/25~27) 첫 접속 선물이야!");
    return false;
  }
  /* 🎄 v3.6.125 — 크리스마스 한정 이펙트는 이벤트 기간(12/25~27)에만 살 수 있음 */
  if(f.xmasOnly && !((typeof xmasEventOn === "function") && xmasEventOn())){
    toast("🎄 " + f.icon + " " + f.name + " 은(는) 크리스마스 이벤트(12/25~27) 때만 살 수 있어!");
    return false;
  }
  if(availableCrystals() < f.price) return buyLobbyFx(id);
  needConfirm(f.icon + " " + f.name + "\n💎 수정 " + f.price + "개로 구매할까요?", "구매하기", function(){
    closeSheet();
    buyLobbyFx(id);
  });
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
function confirmLobbyVoice(id){
  id = String(id || "");
  var v = VOICE_PACKS.filter(function(x){ return x.id === id; })[0];
  if(!v) return false;
  if(ownedVoice(id)) return equipLobbyVoice(id);
  if(availableCrystals() < v.price) return buyLobbyVoice(id);
  needConfirm(v.icon + " " + v.name + "\n💎 수정 " + v.price + "개로 구매할까요?", "구매하기", function(){
    closeSheet();
    buyLobbyVoice(id);
  });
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
function confirmLobbyShip(id){
  id = String(id || "");
  var sh = SHIP_SKINS.filter(function(x){ return x.id === id; })[0];
  if(!sh) return false;
  if(ownedShip(id)) return equipLobbyShip(id);
  if(availableCrystals() < sh.price) return buyLobbyShip(id);
  needConfirm(sh.icon + " " + sh.name + "\n💎 수정 " + sh.price + "개로 구매할까요?", "구매하기", function(){
    closeSheet();
    buyLobbyShip(id);
  });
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
/* 🎄 v3.6.124 — 크리스마스 💎 수정 2배 이벤트 (2026-12-25 ~ 12-27, 한국 날짜 기준 · todayStr() 과 같은 하루 경계)
   · 한자(새 한자 세트 nh: · 한자 복습 hjr:) 와 타자 도전(ty:) 완주 보상만 2배. Pathways·RP·편지 등은 그대로.
   · 12-24 까지·12-28 부터는 자동으로 꺼짐(날짜만 비교). */
/* 🎄 v3.6.128 — 날짜 규칙 두 개로 분리 (류류님 "오늘은 맛보기(구경만)"):
   · XMAS_DECOR_DAYS(꾸미기: body.xmas-on — 트리·선물·전구줄·눈·조명) = 12/24~27
   · XMAS_EVENT_DAYS(2배·첫 팝업·출석 선물·산타 편지·눈보라 오라·×2 배너/칩/배지 = body.xmas-event) = 12/25~27
   둘 다 한국 날짜 자정 경계 · 12/28 00:00 OFF */
var XMAS_DECOR_DAYS = ["2026-12-24", "2026-12-25", "2026-12-26", "2026-12-27"];
var XMAS_EVENT_DAYS = ["2026-12-25", "2026-12-26", "2026-12-27"];
var XMAS_DAYS = XMAS_EVENT_DAYS;   /* 예전 이름 호환 */
function xmasDayKeyOf(d){
  /* 한국 날짜(UTC+9) 그대로 — 자정 00:00 에 25일 시작 · 28일 00:00 에 끝 */
  var x = d ? new Date(d.getTime() + 9 * 3600000) : new Date(Date.now() + 9 * 3600000);
  return x.getUTCFullYear() + "-" + String(x.getUTCMonth() + 1).padStart(2, "0") + "-" + String(x.getUTCDate()).padStart(2, "0");
}
function xmasEventOn(d){ return XMAS_EVENT_DAYS.indexOf(xmasDayKeyOf(d)) >= 0; }
function xmasDecorOn(d){ return XMAS_DECOR_DAYS.indexOf(xmasDayKeyOf(d)) >= 0; }
function xmasKindOn(kind){
  kind = String(kind || "");
  return xmasEventOn() && (kind.indexOf("nh:") === 0 || kind.indexOf("hjr:") === 0 || kind.indexOf("ty:") === 0);
}
function weekEventAwardN(kind){
  kind = String(kind || "");
  /* 🌱 v3.6.86 — 새 한자 세트 완주: 1회차 +5 · 2~4회차 +3 · 5회차 이상(다이아몬드) +5
     🎄 v3.6.124 — 크리스마스 2배 이벤트(12/25~27)에는 두 배 (1회차 10 · 2~4회차 6) */
  if(kind.indexOf("nh:") === 0){
    var nhM = /^nh:(\d+):r(\d+)$/.exec(kind);
    var nhBase = 5;
    if(nhM){ var nhRound = Number(nhM[2]) || 1; nhBase = (nhRound === 1 || nhRound >= 5) ? 5 : 3; }
    return xmasEventOn() ? nhBase * 2 : nhBase;
  }
  /* 🀄 v3.6.90 — 한자 복습(복습 150자) 수정 보상: 고르기 10개마다 +2 · 훈음 쓰기 5개마다 +2 (키 hjr:pick|write:r<바퀴>:<개수>)
     🎄 v3.6.124 — 크리스마스 2배 이벤트(12/25~27)에는 +4 */
  if(kind.indexOf("hjr:") === 0) return xmasEventOn() ? 4 : 2;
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
function crystalGiftAward(kind, label, amount){
  var day = todayStr();
  var baseKey = day + ":" + String(kind || "");
  if(crystalGiftKeys().indexOf(baseKey) >= 0) return false;   /* 같은 완주는 한 번만 */
  var n = weekEventAwardN(kind);
  var am = Math.floor(Number(amount) || 0);
  if(am > 0) n = am;   /* 💎 v3.6.122 — 호출 쪽이 개수를 정할 때 (타자 도전: 일반 1 · 엘리트 2 · 보스 3개) — 안 넘기면 기존 그대로 */
  crystalGiftAdd(day, kind);
  for(var ei = 2; ei <= n; ei++) crystalGiftAdd(day, String(kind || "") + ":ev" + ei);
  try{
    S.history.unshift({id:hid(), at:new Date().toISOString(), delta:0, cry:n,
                       label:String(label || "퀘스트 완료") + (xmasKindOn(kind) ? " · 🎄 크리스마스 2배" : "") + " · 💎 수정 +" + n + "개"});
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
  /* 🎄 v3.6.124 — 크리스마스 기간에는 요일 이벤트 팝업보다 크리스마스 2배 팝업이 먼저(하루 한 번) */
  if(typeof xmasEventOn === "function" && xmasEventOn()) return xmasPopMaybe();
  var kind = weekEventKindNow(); if(!kind) return false;        /* v3.6.79 — 매일 이벤트(토·일은 both) */
  if(weekEventSkippedToday()) return false;
  if(overlayOpen()) return false;                              /* 뱃지 축하 팝업 등이 먼저 닫힌 뒤에 */
  return weekEventPopOpen(kind);
}
/* 🎄 v3.6.124 — 첫 팝업 "🎄 메리크리스마스♡ 수정 2배 이벤트! (25~27일)" · 하루 한 번(첫 열림) · 닫아도 ×2 배너는 계속 */
var XMAS_POP_KEY = "rq_xmas_pop_day";        /* (예전 하루 1회 키 — v3.6.128 부터 안 씀) */
var XMAS_POP_NEVER = "rq_xmasPop_never";     /* 🎄 v3.6.128 — "다시 보지 않기" 누르면 이벤트 기간 내내 안 뜸 */
var XMAS_POP_SHOWN = false;
function xmasPopSeenToday(){ try{ return localStorage.getItem(tkey(XMAS_POP_NEVER)) === "1"; }catch(e){ return false; } }   /* 이제 '다시 보지 않기' 뜻 */
function xmasPopNeverSet(){ try{ localStorage.setItem(tkey(XMAS_POP_NEVER), "1"); }catch(e){} }
function xmasPopNever(){ try{ return localStorage.getItem(tkey(XMAS_POP_NEVER)) === "1"; }catch(e){ return false; } }
function xmasPopOpen(){
  var pop = $("#xmasPop"); if(!pop) return false;
  pop.hidden = false; pop.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
  XMAS_POP_SHOWN = true;
  try{ pushModal(); }catch(e){}
  try{ burst(30, ["🎄","🎁","❄️","✨","⭐","🎅"]); }catch(e){}
  try{ if(typeof chime === "function") chime(true); }catch(e){}
  return true;
}
function xmasPopMaybe(){
  if(XMAS_POP_SHOWN) return false;
  if(typeof xmasEventOn !== "function" || !xmasEventOn()) return false;
  if(!S) return false;
  if(VIEW !== "home") return false;
  if(typeof xmasPopNever === "function" && xmasPopNever()) return false;   /* 🎄 v3.6.128 — "다시 보지 않기" 누를 때까지 열 때마다 계속 */
  var app = $("#app"); if(!app || app.hidden || document.body.classList.contains("gated")) return false;
  if(overlayOpen()) return false;
  return xmasPopOpen();
}
function xmasPopClose(){
  var pop = $("#xmasPop"); if(!pop || pop.hidden) return;
  pop.hidden = true; pop.setAttribute("aria-hidden", "true");
  var open = false;
  try{ open = overlayOpen(); }catch(e){}
  document.body.style.overflow = open ? "hidden" : "";
  try{ modalConsume(); }catch(e){}
}
/* 🎄 v3.6.125 — 크리스마스 출석 선물 (25~27 매일 첫 열림 💎1 · 3일 모두 받으면 보너스 💎1) */
function xmasAttendHas(day){ return crystalGiftKeys().some(function(k){ return String(k).indexOf(":xm:att:" + day) >= 0; }); }
function xmasAttendBonusHas(){ return crystalGiftKeys().some(function(k){ return String(k).indexOf(":xm:att:bonus") >= 0; }); }
/* 🎄 v3.6.131 — 크리스마스 오라 접속 선물: 이벤트(12/25~27 KST) 중 처음 열었을 때 ownedFx 에 추가 · 이미 있으면 중복 0 · 12/24·12/28 은 지급 없음 */
function xmasAuraGiftCheck(silent){
  if(!S || typeof xmasEventOn !== "function" || !xmasEventOn()) return false;
  if(ownedFx("xmas_aura")) return false;
  if(!lobbyFxAuraOf("xmas_aura")) return false;
  var a = ownedFxList().slice();
  if(a.indexOf("xmas_aura") < 0) a.push("xmas_aura");
  S.ownedFx = a;
  save();
  try{ renderShop(); renderHome(); renderGauge(); }catch(e){}
  if(!silent){
    try{ burst(34, ["🎄","❄","⭐","🎁","✨"]); if(typeof chime === "function") chime(true); }catch(e){}
    toast("🎄 크리스마스 접속 선물! 크리스마스 오라를 받았어!");
  }
  return true;
}
function xmasAttendCheck(){
  if(!S || typeof xmasEventOn !== "function" || !xmasEventOn()) return false;
  var day = xmasDayKeyOf();
  var got = 0;
  if(!xmasAttendHas(day)){
    got = crystalGiftAward("xm:att:" + day, "🎄 크리스마스 출석 선물 (" + (Number(day.slice(8)) || "") + "일)", 1);
  }
  /* 🎄 v3.6.131 — 크리스마스 오라도 같은 첫 열림에 선물(그날 💎1 과 함께 · 이미 가졌으면 다시 안 줌) */
  var gotAura = xmasAuraGiftCheck(true);
  if(gotAura){
    try{ burst(34, ["🎄","❄","⭐","🎁","✨","💎"]); if(typeof chime === "function") chime(true); }catch(e){}
    toast(got ? "🎄 크리스마스 접속 선물! 크리스마스 오라 + 💎 수정 +1개 받았어!" : "🎄 크리스마스 접속 선물! 크리스마스 오라를 받았어!");
  } else if(got){
    try{ burst(22, ["🎁","🎄","❄️","💎","✨"]); if(typeof chime === "function") chime(true); }catch(e){}
    toast("🎁 크리스마스 출석 선물! 💎 수정 +1개 받았어!");
  }
  if(XMAS_EVENT_DAYS.every(xmasAttendHas) && !xmasAttendBonusHas()){
    var gb = crystalGiftAward("xm:att:bonus", "🏆 크리스마스 3일 모두 출석 보너스", 1);
    if(gb){
      try{ burst(30, ["🏆","🎁","💎","🎄","✨"]); if(typeof chime === "function") chime(true); }catch(e){}
      toast("🏆 3일 모두 출석! 보너스 💎 수정 +1개!!");
    }
  }
  return true;
}
/* 🎄 v3.6.125 — 💌 산타 할아버지의 편지 (전령함 · 이벤트 기간 한정 · 한 번만 💎1 동봉) */
function xmasSantaHas(){ return crystalGiftKeys().some(function(k){ return String(k).indexOf(":xm:santa") >= 0; }); }
function xmasSantaCardHTML(){
  if(typeof xmasEventOn !== "function" || !xmasEventOn()) return "";
  var has = xmasSantaHas();
  return '<div class="rqcard santa' + (has ? "" : " isnew") + '" id="xmasSantaCard">'
    + '<div class="rqrow"><span class="rqkind">🎅 산타 할아버지의 편지</span>'
    + '<span class="rqrowR">' + (has ? '<span class="rqok gray">읽음 ✓</span>' : '<span class="rqnewb">NEW</span>') + '</span></div>'
    + '<div class="santa-body">'
    +   '<div class="santa-em" aria-hidden="true">🎅💌</div>'
    +   '<p>사랑하는 래현아, 메리 크리스마스! 🎄</p>'
    +   '<p>산타 할아버지가 북극에서 편지를 썼단다. 올 한 해 동안 래현이는 매일 조금씩 씩씩하게 자랐어. 어려운 한자도, 영어 단어도, 손가락으로 타자 치는 것도 정말 열심히 해 봤지. 잘하는 날만 있는 건 아니어도 <b>다시 해 보는 마음</b>이 정말 예뻤어.</p>'
    +   '<p>크리스마스 3일 동안은 맛있는 거 많이 먹고, 가족과 웃음이 가득한 시간을 보내렴. 산타는 래현이를 언제나 응원한단다! 🎁</p>'
    +   '<p class="santa-sign">— 산타 할아버지가 🎅</p>'
    + '</div>'
    + '<div class="rqfoot"><span class="rqmeta">🎄 12/25~27 한정 · 💎 수정 1개 동봉</span>'
    + (has ? '<span class="rqok gray">받았어 ✓</span>' : '<button class="rqok giftbtn" type="button" data-act="xmasSantaClaim">💌 편지 열어 보기!</button>')
    + '</div></div>';
}
function xmasSantaClaim(){
  if(xmasSantaHas()){ toast("이 편지는 이미 받았어! 💌"); return false; }
  var got = crystalGiftAward("xm:santa", "🎅 산타 할아버지의 편지", 1);
  try{ burst(26, ["💌","🎅","🎄","💎","✨","🎁"]); if(typeof chime === "function") chime(true); }catch(e){}
  toast(got ? "💌 산타 할아버지의 편지! 💎 수정 +1개 동봉!" : "💌 편지를 받았어!");
  try{ if(typeof renderRequestPane === "function") renderRequestPane(); }catch(e){}
  return got;
}
/* 🎄 v3.6.124 — 이벤트 기간에만 로비 배너 · 홈/미션/학습 칩 · 오브 ×2 배지 표시(body.xmas-on) */
function renderXmasUI(){
  var on = (typeof xmasDecorOn === "function") ? xmasDecorOn() : ((typeof xmasEventOn === "function") && xmasEventOn());   /* 꾸미기 12/24~27 */
  var ev = (typeof xmasEventOn === "function") && xmasEventOn();                                                             /* 이벤트 12/25~27 */
  try{ document.body.classList.toggle("xmas-on", on); document.body.classList.toggle("xmas-event", ev); }catch(e){}
  var dIds = ["xmDecor", "xmMdeco", "xmasSnow"];
  for(var i = 0; i < dIds.length; i++){ var e = document.getElementById(dIds[i]); if(e) e.hidden = !on; }
  var eIds = ["xmasBar", "xmasRibbon", "stXmas"];
  for(var j = 0; j < eIds.length; j++){ var e2 = document.getElementById(eIds[j]); if(e2) e2.hidden = !ev; }
  if(on) xmasSnowInit();
}
/* 🎄 v3.6.125(시안) — 눈송이 28개 (깊이별 크기·속도·좌우 흔들림 · 탭 통과 · reduced-motion 이면 끔) */
var XMAS_SNOW_DONE = false;
function xmasSnowInit(){
  if(XMAS_SNOW_DONE) return;
  var box = document.getElementById("xmasSnow"); if(!box) return;
  var rm = false; try{ rm = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches; }catch(e){}
  if(rm){ box.innerHTML = ""; return; }
  XMAS_SNOW_DONE = true;
  var glyph = ["❄","❅","❆","✦","❄","✧"], html = "";
  for(var i = 0; i < 28; i++){
    var d = Math.round(70 + Math.random() * 110) / 10;          /* 7~18초 */
    var sz = (i % 3 === 0) ? (15 + Math.round(Math.random() * 7)) : (9 + Math.round(Math.random() * 5));
    html += '<i style="--x:' + Math.round(Math.random() * 100) + 'vw;--s:' + sz + 'px;--d:' + d + 's;--dl:-' + Math.round(Math.random() * 180) / 10 + 's;--dx:' + (10 + Math.round(Math.random() * 26)) + 'px;--o:' + (Math.round((0.45 + Math.random() * 0.5) * 100) / 100) + '">' + glyph[i % glyph.length] + '</i>';
  }
  box.innerHTML = html;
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
    fxEl.className = fxLayerClass(lobbyFxOf(fxId));
    fxEl.innerHTML = fxLayerInnerHTML(lobbyFxOf(fxId));
  }
  /* ✨ v3.6.131 — 추가 장착 오라 슬롯(#lobbyFxAura · S.fxAura): 이펙트와 따로 렌더 · 없으면 비워두고 숨김 */
  var auraId = equippedFxAuraId();
  if(lobEl && lobEl.getAttribute("data-fx-aura") !== auraId) lobEl.setAttribute("data-fx-aura", auraId);
  var auraEl = $("#lobbyFxAura");
  if(auraEl && auraEl.getAttribute("data-fx") !== auraId){
    auraEl.setAttribute("data-fx", auraId);
    if(auraId){
      auraEl.className = fxLayerClass(lobbyFxAuraOf(auraId));
      auraEl.innerHTML = fxLayerInnerHTML(lobbyFxAuraOf(auraId));
    } else {
      auraEl.className = "lb-fx fx-aura-layer";
      auraEl.innerHTML = "";
    }
  }
  /* 🌀 v3.6.132 — 나선형 이펙트(수평 궤도 링 · 나선 오라 · 이중 나선)는 무기 앞/뒤 레이어에 따로 그림 */
  try{ lobbySpiralSync(fxId); }catch(e){}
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
    var src = "assets/weapons/" + w.file + "?v=" + (window.__questVersion || "3.6.122");   /* ⚔️ v3.6.59 — 무기 일러스트 교체분이 캐시에 묶이지 않게 버전 쿼리 */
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
function bgmURL(){ return "assets/audio/bgm.mp3?v=" + ((typeof window !== "undefined" && window.__questVersion) || "3.6.122"); }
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
  try{ renderXmasUI(); }catch(e){}           /* 🎄 v3.6.124 — 크리스마스 2배 배너·칩 */
  try{ if(typeof xmasPopMaybe === "function") xmasPopMaybe(); }catch(e){}   /* 🎄 첫 팝업(하루 한 번) */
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
