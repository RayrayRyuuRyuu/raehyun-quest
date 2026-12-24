"use strict";
/* 래현 퀘스트 — js/app-events.js · 모달 스택·시트 · handleAct(동작 위임) · 이벤트 리스너 · bootQuest */
var MODAL_PUSH = 0;      /* ♻️ v3.6.69 — 우리가 쌓아 둔 팝업 칸 수(겹친 팝업마다 1칸: 무기고→합성→확인 시트 = 3) */var POP_SELF = false;    /* 우리가 history.back() 으로 정리한 칸 — popstate 에서 한 번 무시 */var MODAL_TIMER = null;  /* 닫은 팝업의 칸을 되돌리는 예약 (곧바로 다음 팝업을 열면 그 칸을 그대로 씀) */var MODAL_POP_CLOSING = false;  /* 뒤로가기(popstate)로 팝업을 닫는 중 — 그 칸은 이미 사라졌으니 modalConsume 이 또 되돌리지 않게 */function overlayOpen(){
  return !!($("#sheet")  && !$("#sheet").hidden)
      || !!($("#quiz")   && !$("#quiz").hidden)
      || !!($("#speak")  && !$("#speak").hidden)
      || !!($("#typer")  && !$("#typer").hidden)
      || !!($("#armoryPop") && !$("#armoryPop").hidden)
      || !!($("#shopPop") && !$("#shopPop").hidden)
      || !!($("#itemZoom") && !$("#itemZoom").hidden)
      || !!($("#fusionPop") && !$("#fusionPop").hidden)
      || !!($("#badgePop") && !$("#badgePop").hidden)
      || !!($("#badgeCert") && !$("#badgeCert").hidden)
      || !!($("#weekEvPop") && !$("#weekEvPop").hidden)
      || !!($("#nhCryPop") && !$("#nhCryPop").hidden)
      || !!($("#badgeCelebPop") && !$("#badgeCelebPop").hidden)
      || !!($("#xmasPop") && !$("#xmasPop").hidden);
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
  /* ✍️ v3.6.123 — 사용자 제스처(활성화) 밖에서 pushState 하면 크롬이 이 문서의 기록 칸을
     '뒤로가기에서 건너뛸 칸'으로 표시해 앱이 꺼지게 됩니다. 그때는 칸을 만들지 않습니다
     (팝업 닫기는 뒤로가기 popstate → closeTopOverlay 가 그대로 맡습니다). */
  if(typeof navigator !== "undefined" && navigator.userActivation && !navigator.userActivation.isActive) return;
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
  pendingConfirm = null;             /* 💎 v3.6.109 — 취소·뒤로가기로 닫은 확인 시트의 콜백은 남겨 두지 않음 */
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
    case "xmasClose": xmasPopClose(); break;   /* 🎄 v3.6.124 크리스마스 2배 첫 팝업 */
    case "xmasNever": xmasPopNeverSet(); XMAS_POP_SHOWN = false; xmasPopClose(); try{ toast("🎄 이번 크리스마스에는 이 팝업을 다시 안 띄울게!"); }catch(e){} break;   /* 🎄 v3.6.128 다시 보지 않기 */
    case "xmasSantaClaim": xmasSantaClaim(); break;   /* 🎄 v3.6.125 산타 할아버지의 편지 열기 */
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
    case "shopTab": shopTabJump(el.dataset.tab); break;   /* 🗂️ v3.6.110 — 상점 상단 4탭 전환 */
    case "shopCrysToggle": shopCrysToggle(); break;        /* 👛 v3.6.111 — 상점 지갑 내역 ▾ 접기/펼치기 */
    case "fusionOpen": openFusion(); break;
    case "fusionClose": closeFusion(); break;
    case "fusionBuy": confirmCraftFusion(el.dataset.fus); break;
    case "fusionDismantle": confirmDismantleFusion(el.dataset.fus); break;
    case "fusionEquip": equipFusion(el.dataset.fus); break;
    /* 💎 v3.6.109 — 상점 모든 수정 구매에 "💎 OO개로 구매할까요?" 확인창 (실수 터치 방지 · 보유 중 장착은 확인 없이 바로) */
    case "shopBuy": confirmLobbyBg(el.dataset.bg); break;
    case "shopEquip": equipLobbyBg(el.dataset.bg); break;
    case "shopFxBuy": confirmLobbyFx(el.dataset.fx); break;
    case "shopFxEquip": equipLobbyFx(el.dataset.fx); break;
    case "shopFxUnequip": unequipLobbyFxAura(); break;   /* ✨ v3.6.131 — 추가 장착 오라 해제(기본 없음) */
    /* 🗣️ v3.6.81 — 💎 상점 목소리 구매 · 장착 · 미리 듣기 */
    case "shopVoiceBuy": confirmLobbyVoice(el.dataset.voice); break;
    case "shopVoiceEquip": equipLobbyVoice(el.dataset.voice); break;
    case "shopVoiceListen": previewLobbyVoice(el.dataset.voice); break;
    /* 🚀 v3.6.88 — 💎 상점 우주선 스킨 구매 · 장착 */
    case "shopShipBuy": confirmLobbyShip(el.dataset.ship); break;
    case "shopShipEquip": equipLobbyShip(el.dataset.ship); break;
    /* 🔍 v3.6.109 — 상점 썸네일 크게 보기(배경 · 이펙트 · 우주선) 라이트박스 열기 · 닫기 */
    case "shopZoom": openShopZoom(el.dataset.zoomKind, el.dataset.zoomId); break;
    case "zoomClose": closeItemZoom(); break;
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
      if(misCleared(m)) return;          /* v3.6.33 — 이미 클리어(엄마가 🔄 완료 리셋해야 풀림) */
      if(misWaiting(m)){ break; }        /* 옛 확인 대기 기록은 그대로 ↩️ 취소로만 풀려요 */
      if(isAcademyMission(m)){ openAcademyPick(m.id); break; }   /* 🎓 v3.6.122 — 제목에 '학원'이 든 미션은 체크 시트를 먼저 (고른 항목 합계로 완료) */
      missionCompleteNow(m.id);          /* ✅ 바로 완료(CLEAR!) + 바로 포인트 지급(v3.6.42) */
      break;
    }
    /* 🎓 v3.6.122 — 학원 체크 시트: 항목 토글 · 완료(고른 항목 합계 지급 + 미션 완료) */
    case "lifeAcademyPick": lifeAcademyPick(el.dataset.v || ""); break;
    case "lifeAcademyConfirm": lifeAcademyConfirm(); break;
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
  if(!TP.started || TP.done || TP.locked || TP.paused) return;   /* ⚔️ v3.6.122 — 탄 전환 버튼 배너를 기다리는 동안은 타자 채점·소리 대기 */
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
    if(TP.started && !TP.done && !TP.locked && !TP.paused){
      var itc = tpItem();
      if(itc && itc.w && tpSame(val, itc.w)){ TP.inLen = val.length; tpOnInput(val); }
    }
    return;
  }
  if(/\s$/.test(val)){                           /* 스페이스바 = 확인! 끝 공백은 지우고 .trim() 으로 바로 채점 (타자음 없음) */
    /* 🔤 v3.6.122 — 속담·격려 문장(kind==="sent")은 스페이스도 글자로 입력 (문장 중간 공백에서 오답 처리되지 않게) */
    var _its = (typeof TP !== "undefined" && TP.started && !TP.done && !TP.paused) ? tpItem() : null;
    if(!(_its && _its.kind === "sent")){
      e.target.value = val.replace(/\s+$/, "");
      if(e.target.value) tpCheck();
      return;
    }
  }
  if(TP.started && !TP.done && !TP.locked && !TP.paused){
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
  if(TP.paused) return;                         /* ⚔️ v3.6.122 — 버튼 배너를 기다리는 동안은 키보드 입력을 받지 않음 */
  if(e.key === "Backspace" || e.key === "Delete"){
    TP.muteUntil = Date.now() + 80;              /* 지우는 키에는 타자음 없음 */
    return;
  }
  if(e.key === " " || e.code === "Space"){
    /* 🔤 v3.6.122 — 속담·격려 문장은 스페이스를 그대로 입력 (조합 중이어도 조합 확정+공백만 · 확인·오답 아님) */
    var _itk = (typeof TP !== "undefined" && TP.started && !TP.done && !TP.paused) ? tpItem() : null;
    if(_itk && _itk.kind === "sent") return;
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
  else if($("#xmasPop") && !$("#xmasPop").hidden) modalBackOr(xmasPopClose);   /* 🎄 v3.6.124 크리스마스 첫 팝업 */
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
  /* ✍️ v3.6.123 — 부팅 때는 **기록을 쌓지 않습니다**(pushState 금지). 제스처 없이 쌓은 칸은
     크롬 History Manipulation Intervention 이 '뒤로가기에서 건너뛸 칸'으로 표시하고(맨 처음 칸까지),
     건너뛸 칸밖에 없으면 폰 뒤로가기가 앱을 닫아 버립니다.
     → 첫 화면은 언제나 **홈**이고, 지금 칸만 (replaceState — 표시가 붙지 않음) 앱의 바닥 칸(base:1)으로 적습니다.
     새로고침처럼 기록에 보던 화면 state 가 남아 있으면 그 화면을 그대로 이어 봅니다(뒤에 아래 칸들이 그대로 있어 뒤로가기 안전). */
  var _st0 = history.state;
  if(_st0 && _st0.rq && _st0.view){
    var _bv = String(_st0.view);
    if(_bv === "typing" || RQ_VIEWS.indexOf(_bv) >= 0) bootView = _bv;
  }
  history.replaceState({view:bootView, rq:1, base:1}, "", "#" + bootView);
}catch(e){ bootView = "home"; }
showView(bootView, false);
/* ✍️ v3.6.106 — navSeedHome(bootView) 는 없앴습니다: 이제 ensureBackGuard 가 손짓마다 제스처 가드를 맞춥니다 */
swPaint();
syncBoot();
try{ setTimeout(function(){ if(typeof xmasPopMaybe === "function") xmasPopMaybe(); }, 900); }catch(e){}   /* 🎄 v3.6.124 첫 팝업(이벤트 기간·하루 한 번) */
try{ setTimeout(function(){ if(typeof xmasAttendCheck === "function") xmasAttendCheck(); }, 1600); }catch(e){}   /* 🎄 v3.6.125 출석 선물(25~27 매일 첫 열림) */
window.__questVersion = "3.6.133";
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
