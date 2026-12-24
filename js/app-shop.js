"use strict";
/* 래현 퀘스트 — js/app-shop.js · ⚔️ 무기고 모달 · 💎 상점 모달 · ⚔️ 합성 모달 · ✨ 영구 소장 */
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
    + '<div class="arm-imgwrap"><img src="assets/weapons/' + w.file + '?v=' + (window.__questVersion || "3.6.122") + '" alt="' + esc(w.name) + '"></div>'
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
  var thumb = 'assets/bg/' + b.file + '?v=' + (window.__questVersion || "3.6.122");
  var foot;
  if(on) foot = '<span class="shop-btn on" aria-current="true">장착 중</span>';
  else if(own) foot = '<button class="shop-btn equip" type="button" data-act="shopEquip" data-bg="' + b.id + '" aria-label="' + esc(b.name) + ' 장착하기">장착하기</button>';
  else foot = '<button class="shop-btn buy' + (avail < b.price ? " lack" : "") + '" type="button" data-act="shopBuy" data-bg="' + b.id + '" aria-label="' + esc(b.name) + ' 수정 ' + b.price + '개로 구매">💎 ' + b.price + '개로 구매</button>';
  var tag = on ? '<span class="shop-eq">장착 중</span>' : (own ? '<span class="shop-own">보유</span>' : '<span class="shop-lock">🔒</span>');
  return '<div class="shop-item' + (on ? " equipped" : "") + (own ? " owned" : "") + '" data-bg="' + b.id + '" data-owned="' + (own ? "1" : "0") + '">'
    + '<div class="shop-thumb" style="background-image:url(&quot;' + thumb + '&quot;)" data-act="shopZoom" data-zoom-kind="bg" data-zoom-id="' + b.id + '" role="button" tabindex="0" aria-label="' + esc(b.name) + ' 크게 보기"><span class="shop-zoomhint" aria-hidden="true">🔍</span>' + tag + '</div>'
    + '<div class="shop-info">'
    +   '<b class="shop-name"><span class="si">' + b.icon + '</span>' + esc(b.name) + '</b>'
    +   '<span class="shop-desc">' + esc(b.desc) + '</span>'
    +   '<span class="shop-price">' + (b.price ? ("💎 수정 " + b.price + "개") : "무료 · 기본") + '</span>'
    +   foot
    + '</div></div>';
}
function shopFxItemHTML(f, avail, eq, isAura){
  var own = ownedFx(f.id), on = own && eq === f.id;
  /* 🎄 v3.6.125 — 크리스마스 한정 이펙트: 기간 밖이고 아직 안 샀으면 목록에서 숨김
     🎄 v3.6.131 — 크리스마스 오라(접속 선물)는 아직 없으면 목록에서 숨김(이벤트 중에도 구매 불가 · 이벤트 기간 첫 접속 때 자동 보유) */
  var xmasOn = (f.xmasOnly && (typeof xmasEventOn === "function") && xmasEventOn());
  if(f.xmasOnly && !own && !xmasOn) return "";
  if(f.xmasGift && !own) return "";
  var foot;
  if(on && isAura) foot = '<button class="shop-btn on auraon" type="button" data-act="shopFxUnequip" data-fx="' + f.id + '" aria-label="' + esc(f.name) + ' 오라 해제">장착 중 · 해제</button>';
  else if(on) foot = '<span class="shop-btn on" aria-current="true">장착 중</span>';
  else if(own) foot = '<button class="shop-btn equip" type="button" data-act="shopFxEquip" data-fx="' + f.id + '" aria-label="' + esc(f.name) + ' 장착하기">장착하기</button>';
  else foot = '<button class="shop-btn buy' + (avail < f.price ? " lack" : "") + '" type="button" data-act="shopFxBuy" data-fx="' + f.id + '" aria-label="' + esc(f.name) + ' 수정 ' + f.price + '개로 구매">💎 ' + f.price + '개로 구매</button>';
  var tag = on ? '<span class="shop-eq">장착 중</span>' : (own ? '<span class="shop-own">보유</span>' : '<span class="shop-lock">🔒</span>');
  var priceTx = f.xmasGift ? "🎄 첫 접속 선물" : (f.price ? ("💎 수정 " + f.price + "개") : "무료 · 기본");
  var ribbon = "";
  if(xmasOn) ribbon = '<span class="shop-xmas-ribbon" aria-label="크리스마스 한정 이벤트"><i>🎄</i> 크리스마스 한정! <i>✨</i></span>';
  else if(f.xmasGift) ribbon = '<span class="shop-xmas-ribbon gift" aria-label="크리스마스 접속 선물"><i>🎄</i> 크리스마스 접속 선물! <i>🎁</i></span>';
  return '<div class="shop-item fx-item' + (on ? " equipped" : "") + (own ? " owned" : "") + (isAura ? " fx-aura-item" : "") + (xmasOn ? " xmas-item" : "") + (f.xmasGift ? " xmas-item gift-item" : "") + '" data-fx="' + f.id + '" data-fx-slot="' + (isAura ? "aura" : "fx") + '" data-owned="' + (own ? "1" : "0") + '">'
    + ribbon
    + '<div class="shop-thumb fx-thumb" data-act="shopZoom" data-zoom-kind="fx" data-zoom-id="' + f.id + '" role="button" tabindex="0" aria-label="' + esc(f.name) + ' 크게 보기">' + fxLayerHTML(f.id, true) + '<span class="shop-zoomhint" aria-hidden="true">🔍</span>' + tag + '</div>'
    + '<div class="shop-info">'
    +   '<b class="shop-name"><span class="si">' + f.icon + '</span>' + esc(f.name) + '</b>'
    +   (isAura ? '<span class="shop-joinbadge" aria-label="이펙트와 함께 장착">✨ 함께 장착</span>' : '')
    +   '<span class="shop-desc">' + esc(f.desc) + '</span>'
    +   '<span class="shop-price">' + priceTx + '</span>'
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
    + '<div class="shop-thumb ship-thumb" style="--sglow:' + s.glow + '" data-act="shopZoom" data-zoom-kind="ship" data-zoom-id="' + s.id + '" role="button" tabindex="0" aria-label="' + esc(s.name) + ' 크게 보기"><img src="' + esc(src) + '" alt="" draggable="false"><span class="shop-zoomhint" aria-hidden="true">🔍</span>' + tag + '</div>'
    + '<div class="shop-info">'
    +   '<b class="shop-name"><span class="si">' + s.icon + '</span>' + esc(s.name) + '</b>'
    +   '<span class="shop-desc">' + esc(s.desc) + '</span>'
    +   '<span class="shop-price">' + (s.price ? ("💎 수정 " + s.price + "개") : "무료 · 기본") + '</span>'
    +   foot
    + '</div></div>';
}
/* 🗂️ v3.6.110 — 상점 상단 4탭 (배경 | 이펙트 | 우주선 | 목소리) · 선택 탭 구역만 표시 · 탭 전환 시 스크롤 맨 위로 */
var SHOP_TABS = ["bg", "fx", "ship", "voice"];
var activeShopTab = "bg";
/* 👛 v3.6.111 — 상점 지갑 카드(Crystal Vault): 기본은 한 줄(💎 N개 · 보유 수정 ↔ 누적 N · 내역 ▾), '내역 ▾' 톡 누를 때만 아코디언(max-height/opacity)으로 3열×2행 통계 타일 펼침 */
var shopCrysOpen = false;
function shopCrysDetailSet(open){
  shopCrysOpen = !!open;
  var v = $("#shopVault"), d = $("#shopCrysDetail"), t = $("#shopCrysToggle");
  if(v) v.classList.toggle("open", shopCrysOpen);
  if(d) d.setAttribute("aria-hidden", shopCrysOpen ? "false" : "true");
  if(t) t.setAttribute("aria-expanded", shopCrysOpen ? "true" : "false");
  return shopCrysOpen;
}
function shopCrysToggle(){ return shopCrysDetailSet(!shopCrysOpen); }
function shopTabSet(tab, opts){
  tab = String(tab || "");
  if(SHOP_TABS.indexOf(tab) < 0) tab = activeShopTab || "bg";
  activeShopTab = tab;
  var pop = $("#shopPop");
  if(pop){
    var tabs = pop.querySelectorAll(".shop-tab");
    for(var i = 0; i < tabs.length; i++){
      var on = tabs[i].getAttribute("data-tab") === tab;
      tabs[i].classList.toggle("on", on);
      tabs[i].setAttribute("aria-selected", on ? "true" : "false");
      tabs[i].tabIndex = on ? 0 : -1;
    }
    var panes = pop.querySelectorAll(".shop-pane");
    for(var j = 0; j < panes.length; j++){
      if(panes[j].getAttribute("data-pane") === tab) panes[j].removeAttribute("hidden");
      else panes[j].setAttribute("hidden", "");
    }
  }
  if(opts && opts.scroll){
    var body = $("#shopBody");
    if(body){
      if(body.scrollTo){ try{ body.scrollTo({top:0, behavior:"smooth"}); }catch(e){ body.scrollTop = 0; } }
      else body.scrollTop = 0;
    }
  }
  return tab;
}
function shopTabJump(tab){ return shopTabSet(tab, {scroll:true}); }
function renderShop(){
  var grid = $("#shopGrid"); if(!grid || !S) return;
  var avail = availableCrystals(), total = crystalCount(), spent = crystalSpent();
  var c = $("#shopCrys"); if(c) c.textContent = fmtP(avail);
  var cs = $("#shopCrysSub"); if(cs) cs.textContent = "사용 가능한 수정 · 누적 " + fmtP(total) + "개";
  /* 👛 v3.6.111 — 누적 N 칩 + 내역 3열×2행 통계 타일(🏰 배경 · ✨ 이펙트 · 🚀 우주선 · ⚒️ 합성 · 🎙️ 목소리 · 💎 영구소장) · 0 인 항목은 .zero 로 은은하게 muted */
  var ct = $("#shopCrysTotal"); if(ct) ct.textContent = fmtP(total);
  var sp = {Bg: bgSpentCrystals(), Fx: fxSpentCrystals(), Ship: shipSpentCrystals(), Fus: fusionSpentCrystals(), Voice: voiceSpentCrystals(), Saved: savedSpentCrystals()};
  Object.keys(sp).forEach(function(k){
    var e = $("#shopSp" + k); if(e) e.textContent = fmtP(sp[k]);
    var tile = document.querySelector('.sw-tile[data-sp="' + k + '"]'); if(tile) tile.classList.toggle("zero", !(Number(sp[k]) > 0));
  });
  shopCrysDetailSet(shopCrysOpen);
  var eq = equippedBgId();
  grid.innerHTML = LOBBY_BGS.map(function(b){ return shopItemHTML(b, avail, eq); }).join("");
  var fxg = $("#fxGrid");
  if(fxg){
    var eqFx = equippedFxId();
    /* 🎄 v3.6.128 — 크리스마스 이벤트(12/25~27) 중에는 '눈보라 오라' 카드를 목록 맨 위로 (나머지 순서 그대로) */
    var fxOrder = LOBBY_FX.slice();
    if((typeof xmasEventOn === "function") && xmasEventOn()){
      var hot = fxOrder.filter(function(f){ return f.xmasOnly; });
      var rest = fxOrder.filter(function(f){ return !f.xmasOnly; });
      fxOrder = hot.concat(rest);
    }
    var fxHtml = fxOrder.map(function(f){ return shopFxItemHTML(f, avail, eqFx, false); }).join("");
    /* ✨ v3.6.131 — 추가 장착 '오라' 구역: 이펙트와 따로 한 개 더 장착(둘 다 로비에 함께 보임) */
    var eqAura = (typeof equippedFxAuraId === "function") ? equippedFxAuraId() : "";
    fxHtml += '<div class="shop-fx-sep" id="shopFxAuraSep"><b>✨ 추가 장착 · 오라</b><span>이펙트와 함께 최대 하나 더! 마법진 위에 겹쳐서 빛나요</span></div>';
    fxHtml += LOBBY_FX_AURAS.map(function(f){ return shopFxItemHTML(f, avail, eqAura, true); }).join("");
    fxg.innerHTML = fxHtml;
  }
  var sg = $("#shipGrid");
  if(sg){ var eqShip = equippedShipId(); sg.innerHTML = SHIP_SKINS.map(function(s){ return shopShipItemHTML(s, avail, eqShip); }).join(""); }
  var vg = $("#voiceGrid");
  if(vg){ var eqV = equippedVoiceId(); vg.innerHTML = VOICE_PACKS.map(function(v){ return shopVoiceItemHTML(v, avail, eqV); }).join(""); }
  /* 🗂️ v3.6.110 — 탭 숫자 배지(배경 6 · 이펙트 8 · 우주선 7 · 목소리 6) 최신화 + 현재 탭 적용 */
  var cnts = {bg: LOBBY_BGS.length, fx: LOBBY_FX.length + LOBBY_FX_AURAS.length, ship: SHIP_SKINS.length, voice: VOICE_PACKS.length};   /* ✨ v3.6.131 — 이펙트 + 추가 장착 오라(7) */
  Object.keys(cnts).forEach(function(k){ var e = $("#shopCnt" + k.charAt(0).toUpperCase() + k.slice(1)); if(e) e.textContent = String(cnts[k]); });
  shopTabSet(activeShopTab, {scroll:false});
}
function openShop(){
  shopCrysOpen = false;   /* 👛 v3.6.111 — 상점을 열면 지갑 내역은 접힌 한 줄부터 */
  renderShop();
  var pop = $("#shopPop"); if(!pop) return;
  pop.hidden = false; pop.setAttribute("aria-hidden", "false");
  shopTabSet(activeShopTab, {scroll:false});
  var body = $("#shopBody"); if(body) body.scrollTop = 0;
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
/* ══════════ 🔍 v3.6.109 — 상점 아이템(배경 · 회전 이펙트 · 우주선) 크게 보기 라이트박스 ══════════
   · 상점에서 💎 수정으로 사는 것들만! (무기고의 창·방패·합성 무기에는 넣지 않음)
   · 썸네일(.shop-thumb[data-act="shopZoom"])을 톡 누르면 #itemZoom 이 화면을 덮고 그림을 크게 보여 줍니다. (이름 · 가격 · 간단 설명 + ✕ 닫기)
   · 닫기: 어두운 배경(.zoom-dim) 탭 · ✕(.zoom-x) · 폰 뒤로가기(popstate → closeTopOverlay → closeItemZoom) 모두 modalConsume 으로 기록 한 칸 정리 */
function shopZoomData(kind, id){
  kind = String(kind || ""); id = String(id || "");
  var ver = window.__questVersion || "3.6.122";
  if(kind === "bg"){
    var b = LOBBY_BGS.filter(function(x){ return x.id === id; })[0]; if(!b) return null;
    return {kind:"bg", id:id, icon:b.icon, name:b.name, desc:b.desc, price:Number(b.price) || 0,
            img:"assets/bg/" + b.file + "?v=" + ver};
  }
  if(kind === "fx"){
    var f = lobbyFxAnyOf(id); if(!f) return null;   /* ✨ v3.6.131 — 이펙트 + 추가 장착 오라 모두 크게 보기 */
    return {kind:"fx", id:id, icon:f.icon, name:f.name, desc:f.desc, price:Number(f.price) || 0, aura:!!f.aura, xmasGift:!!f.xmasGift};
  }
  if(kind === "ship"){
    var sh = SHIP_SKINS.filter(function(x){ return x.id === id; })[0]; if(!sh) return null;
    return {kind:"ship", id:id, icon:sh.icon, name:sh.name, desc:sh.desc, price:Number(sh.price) || 0,
            img:shipFileURL(sh.id), glow:sh.glow || "#8fd8ff"};
  }
  return null;
}
function openShopZoom(kind, id){
  var d = shopZoomData(kind, id); if(!d) return false;
  var pop = $("#itemZoom"), stage = $("#zoomStage"); if(!pop || !stage) return false;
  stage.className = "zoom-stage zoom-stage-" + d.kind;
  if(d.kind === "bg"){
    stage.innerHTML = '<div class="zoom-bgimg" aria-hidden="true" style="background-image:url(&quot;' + esc(d.img) + '&quot;)"></div>';
  }else if(d.kind === "fx"){
    stage.innerHTML = '<div class="zoom-fxwrap" aria-hidden="true">' + fxLayerHTML(d.id, false) + '</div>';
    /* 🌀 v3.6.132 — 나선형 이펙트는 크게 보기 안에서 라이브로(링 3D / 나선 캔버스) */
    try{
      var zsp = stage.querySelector('.fx-spiral-zoom');
      if(zsp && typeof RQSpiral !== "undefined") RQSpiral.mountStage(zsp, d.id);
    }catch(e){}
  }else{
    stage.innerHTML = '<div class="zoom-shipwrap" style="--sglow:' + esc(d.glow) + '"><img src="' + esc(d.img) + '" alt="' + esc(d.name) + '" draggable="false"></div>';
  }
  var tt = $("#zoomTitle"), ds = $("#zoomDesc"), pr = $("#zoomPrice");
  if(tt) tt.textContent = d.icon + " " + d.name;
  if(ds) ds.textContent = d.desc || "";
  if(pr) pr.textContent = d.xmasGift ? "🎄 크리스마스 첫 접속 선물" : (d.price ? ("💎 수정 " + d.price + "개") : "무료 · 기본");
  pop.dataset.kind = d.kind; pop.dataset.id = d.id;
  pop.hidden = false;
  document.body.style.overflow = "hidden";
  pushModal();
  return true;
}
function closeItemZoom(){
  var pop = $("#itemZoom"); if(!pop || pop.hidden) return false;
  pop.hidden = true;
  try{ var zsp = document.querySelector("#zoomStage .fx-spiral-zoom"); if(zsp && typeof RQSpiral !== "undefined") RQSpiral.unmountStage(zsp); }catch(e){}
  try{ var st = $("#zoomStage"); if(st) st.innerHTML = ""; }catch(e){}
  document.body.style.overflow = ($("#quiz").hidden && $("#speak").hidden && $("#typer").hidden && $("#sheet").hidden
    && $("#armoryPop").hidden && $("#shopPop").hidden && $("#fusionPop").hidden && $("#badgePop").hidden) ? "" : "hidden";
  modalConsume();
  return true;
}
/* ══════════ ⚔️ v3.6.67 — 무기 합성 모달 (해금한 무기 2개 + 💎 수정 10개 → 합성 무기) ══════════ */
function fusionMatHTML(w, unlocked, used){
  var src = 'assets/weapons/' + w.file + '?v=' + (window.__questVersion || "3.6.122");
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
  var img = 'assets/weapons/' + f.file + '?v=' + (window.__questVersion || "3.6.122");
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
