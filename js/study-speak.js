"use strict";
/* 래현 퀘스트 — js/study-speak.js · 🎤 Pathways/Reading Planet 말하기 · 화목 쓰기 · 타이핑 체험 · 항의함(IndexedDB) */
/* ══════════════ 🎤 단어 보고 영영 뜻 말하기 (Pathways) ══════════════ */
/* v3.6.8 (류류님 2026-12-10) — 통과 기준 90%
   영영 뜻의 **모든 단어**(관사·전치사·접속사 포함) 중 90% 이상을 말하면 통과입니다.
   대소문자·문장부호·공백 차이는 무시하고, 음성인식이 흔히 틀리는 한 글자·동음이의어는 살려 줍니다.
   예) "Unusual or surprising" 3단어에서 "unusual surprising" = 2/3 = 66.7% → 불통과
       10단어 중 9단어 = 90% → 통과 */
/* ⚡ v3.6.109 (류류님: "영어도 한자도 음성인식 더 쉽게 허용범위 넓혀줘. 좀 틀려도 okay, 발음인식 좀 안되어도 이상하게 되어도 okay.")
   → 90% → 65% · 관사(a/an/the)는 세지 않음 · 끝 s/es/ed/ing 차이 무시(어간) · 편집 거리(Levenshtein) 유사도 넉넉히 허용
     (짧은 낱말 1글자 차이 · 긴 낱말 2글자 차이 · 60% 이상 닮으면 OK) · 1·2·3순위 후보(alternatives) 중 하나라도 닮으면 통과.
   → 단, 완전 엉뚱한 딴소리·빈 문자열은 그대로 불통과 (뜻 낱말의 65%를 실제로 닮게 말해야 통과) */
const DEF_PASS_RATE = 0.65;
const SPEECH_SKIP = {a:1, an:1, the:1};   /* 관사는 채점에서 빼고 셉니다 */
function levDist(a, b){
  a = String(a || ""); b = String(b || "");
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
}
function stem(w){
  w = String(w||"").toLowerCase().replace(/[^a-z']/g,"");
  if(w.length > 4 && w.endsWith("ing")) w = w.slice(0,-3);
  else if(w.length > 4 && w.endsWith("ies")) w = w.slice(0,-3) + "y";
  else if(w.length > 4 && w.endsWith("ed")) w = w.slice(0,-2);
  else if(w.length > 3 && w.endsWith("es")) w = w.slice(0,-2);
  else if(w.length > 3 && w.endsWith("s")) w = w.slice(0,-1);
  return w;
}/* 안드로이드 STT가 한 글자만 틀리는 경우를 살려 줍니다 (v3.4.2 — 100% 기준을 쓰면서 억울한 탈락 방지) */
function near1(a, b){
  if(!a || !b) return false;
  if(a === b) return true;
  const m = a.length, n = b.length;
  if(Math.abs(m - n) > 1) return false;
  if(m === n){                                   /* 한 글자 바꿔 씀 · 옆 글자끼리 바뀜 */
    const d = [];
    for(let i=0;i<m;i++){ if(a[i] !== b[i]) d.push(i); }
    if(d.length === 1) return true;
    if(d.length === 2 && d[1] === d[0] + 1 && a[d[0]] === b[d[1]] && a[d[1]] === b[d[0]]) return true;
    return false;
  }
  const s = m < n ? a : b, L = m < n ? b : a;    /* 한 글자 빠짐/더 들어감 */
  let i = 0, j = 0, skipped = false;
  while(i < s.length && j < L.length){
    if(s[i] === L[j]){ i++; j++; continue; }
    if(skipped) return false;
    skipped = true; j++;
  }
  return true;
}/* STT가 자주 바꿔 듣는 동음이의어 짝 (know/no · write/right …) */
const HOMOPHONES = [["know","no"],["write","right"],["one","won"],["see","sea"],["hear","here"],
  ["wear","where"],["there","their"],["new","knew"],["break","brake"],["by","buy"],
  ["four","for"],["too","two"],["weather","whether"],["would","wood"],["allowed","aloud"]];function isHomophone(a, b){
  return HOMOPHONES.some(p=>(p[0]===a && p[1]===b) || (p[1]===a && p[0]===b));
}/* 들은 말·영영 뜻을 낱말로 — 소문자로 바꾸고, 아포스트로피는 붙이고(don't→dont), 나머지 문장부호는 공백 */
function speechWords(s){
  return String(s||"").toLowerCase().replace(/[\u2019']/g,"").replace(/[^a-z0-9\s]/g," ")
    .split(/\s+/).filter(Boolean);
}/* 같은 낱말로 볼지 — 정확히 같거나, 음성인식이 흔히 틀리는 범위(어간·동음이의어·편집 거리 유사도)까지
   ⚡ v3.6.109 — 짧은 낱말 1글자 차이 · 긴 낱말 2글자 차이 · 60% 이상 닮으면 OK (기존엔 5글자 이상 1글자 차이만) */
function sameWord(t, k){
  if(t === k) return true;
  const ts = stem(t), ks = stem(k);
  if(!ts || !ks) return false;
  if(ts === ks) return true;
  if(isHomophone(ts, ks)) return true;                                   /* know ↔ no · write ↔ right … */
  const lo = Math.min(ts.length, ks.length), hi = Math.max(ts.length, ks.length);
  if(lo < 2) return false;                                               /* 한 글자 낱말은 똑같을 때만 */
  const d = levDist(ts, ks);
  if(lo <= 4) return d <= 1;                                            /* 짧은 낱말: 1글자 차이까지 */
  if(d <= 2) return true;                                               /* 긴 낱말: 2글자 차이까지 */
  if(ts.includes(ks) || ks.includes(ts)) return true;
  return (1 - d / hi) >= 0.60;                                          /* 60% 이상 닮으면 OK */
}function gradeSpeech(heard, def){
  const wantAll = speechWords(def).filter(k=>!SPEECH_SKIP[k]);           /* ⚡ v3.6.109 — 관사(a/an/the)는 세지 않음 */
  const want = wantAll.length ? wantAll : speechWords(def);
  const got = speechWords(heard);
  const used = got.map(()=>false);
  const hitIdx = want.map(()=>false);
  /* 1차: 똑같은 낱말끼리 먼저 짝지어 둡니다 (비슷한 낱말이 정확한 낱말 자리를 가져가지 않게) */
  want.forEach((k, wi)=>{
    const i = got.findIndex((t, gi)=>!used[gi] && t === k);
    if(i >= 0){ used[i] = true; hitIdx[wi] = true; }
  });
  /* 2차: 남은 낱말은 음성인식 오차(어간·동음이의어·한 글자)까지 봐 줍니다 */
  want.forEach((k, wi)=>{
    if(hitIdx[wi]) return;
    const i = got.findIndex((t, gi)=>!used[gi] && sameWord(t, k));
    if(i >= 0){ used[i] = true; hitIdx[wi] = true; }
  });
  const matched = want.map((k, wi)=>({k:k, ok:hitIdx[wi]}));
  const hits = matched.filter(m=>m.ok).map(m=>m.k);
  const need = want.length;                        /* 뜻 문장의 낱말 수 (관사 제외) */
  const gotAll = hits.length >= Math.max(1, Math.ceil(need * DEF_PASS_RATE));   /* ⚡ v3.6.109 — 65% 이상이면 통과 */
  return { ok: need ? gotAll : true, hits, matched, kws:want, need, rate: need ? hits.length / need : 1 };
}
const SPK = { word:null, phase:"ready", hinted:false, heard:"", interim:"", finalText:"", altParts:[], rec:null, stream:null, chunks:[], sr:null, srError:"", blob:null, stopTimer:null, androidTimer:null, startAt:0, award:0, grade:null, roundKey:null, srUsed:false, srFatal:false, srRestarts:0, tries:0, outTimer:null, mode:"sentence", shown:false };/* 🎚️ Pathways 말하기 3단계 (2026-12-09 류류님) — 문장을 다 보면 3P, 앞 2~3단어만 보면 10P, 안 보고 하면 15P */
const SPK_MODES = {
  sentence: {pts:3,  em:"📄", name:"문장 보고 말하기",  btn:"문장 보기",   short:"문장 보고"},
  first:    {pts:10, em:"👀", name:"앞 2단어 보고 말하기", btn:"앞 2단어",   short:"앞 2단어"},
  none:     {pts:15, em:"🔥", name:"안 보고 도전",      btn:"안 보고 도전", short:"안 보고"}
};function spkMode(){ return SPK_MODES[SPK.mode] || SPK_MODES.sentence; }function spkModeBtn(id, mode){
  const M = SPK_MODES[mode];
  return '<button class="spk3 ' + mode + '" data-act="saySpeak" data-id="' + id + '" data-mode="' + mode + '">'
    + '<span class="em">' + M.em + '</span><span class="nm">' + M.btn + '</span>'
    + '<span class="pt">+' + M.pts + ' EXP</span></button>';
}/* 녹음 중에 보여 줄 힌트 — 문장 전체 / 앞 2~3단어만 / 아무것도 안 보여 주기 */
function spkClueHTML(){
  const w = SPK.word; if(!w) return "";
  if(SPK.mode === "none")
    return '<div class="spkclue none"><span class="lb">🙈 안 보고 말하기</span><span class="tx">단어만 보고 영영 뜻을 말해 봐!</span></div>';
  const d = String(w.d || "").trim();
  if(!d) return "";
  if(SPK.mode === "first"){
    const ws = d.split(/\s+/).filter(Boolean);
    const show = ws.slice(0, Math.min(2, ws.length));   /* v3.6.5 — 딱 앞 2단어만 보여 줍니다 */
    return '<div class="spkclue first"><span class="lb">👀 앞 2단어</span><span class="tx">' + esc(show.join(" ")) + ' …</span></div>';
  }
  return '<div class="spkclue"><span class="lb">📖 영영 뜻</span><span class="tx">' + esc(d) + '</span></div>';
}/* 3번까지 도전 — 3번째에도 안 되면 정답을 보여 주고 2초 뒤 다음 단어로 (v3.1.3) */
function clearSpkOut(){ if(SPK.outTimer){ clearTimeout(SPK.outTimer); SPK.outTimer = null; } }function spkTriesLine(){ if(spkHideDef() || SPK.shown) return ""; return '<div class="spktries">기회 ' + Math.min(SPK_MAX_TRIES, (SPK.tries || 0) + 1) + ' / ' + SPK_MAX_TRIES + '</div>'; }/* v3.6.7 (류류님 2026-12-10 PC 작업실 #117~#119·#121) — 👀 앞 2단어(10P)·🔥 안 보고 도전(15P)의 오답 화면
   · 틀리거나 못 알아들어도 정답 영영 뜻은 보여 주지 않습니다 — 아이가 말한 것만 보여 줍니다.
   · 🎤 다시 말하기 = 정답을 보기 전이므로 모드 점수 그대로(+10P/+15P), 횟수 제한 없음.
   · 👀 정답 보기 = 그때 정답 공개, 그 뒤로는 무한 재도전 · 맞히면 +5P.
   · ⏭️ 패스 = 정답을 보여 주고 0P로 다음 단어로 (Reading Planet 패스와 같은 방식).
   · 📄 문장 보고 말하기(3P)는 원래부터 문장을 보고 읽는 모드라 v3.6.6 그대로 (기회 3번 · 3번째에 정답). */
const SPK_REVEAL_PTS = 5;function spkHideDef(){ return SPK.mode === "first" || SPK.mode === "none"; }   /* 정답을 숨기는 두 모드 */function spkRevealPts(){ return Math.min(SPK_REVEAL_PTS, spkMode().pts); }      /* 📄 문장 보기(3P)는 3P 그대로 */
function openSpeak(wordId, auto, mode){   /* auto=true — 🎤 카드에서 누르면 대기 화면 없이 바로 듣기(2026-12-09) */
  clearSpkOut();
  SPK.mode = SPK_MODES[mode] ? mode : "sentence";      /* 📖 3P / 💡 10P / 🎤 15P */
  const pool = bookWords("pathways");
  const key = pathScope().key;
  let w = wordId ? pool.find(x=>x.id===wordId) : null;
  if(!w){
    const todo = pathScope().list.filter(x=>!roundDone(x.id, key));
    w = todo.length ? pick(todo) : null;
  }
  if(!w){
    if(pool.length){ renderWordPane("pathways"); }
    else toast("먼저 단어를 넣어 주세요");
    return;
  }
  if(revealed.has(w.id)){ return; }   /* 👀 정답 보기(패스) */
  SPK.word = w; SPK.phase = "ready"; SPK.hinted = false; SPK.roundKey = key;
  SPK.tries = 0; SPK.shown = false; SPK.aplSent = false;
  SPK.heard = ""; SPK.interim = ""; SPK.finalText = ""; SPK.altParts = []; SPK.blob = null; SPK.award = 0; SPK.srError = ""; SPK.grade = null;
  SPK.srUsed = false; SPK.srFatal = false; SPK.srRestarts = 0;
  clearTimeout(SPK.stopTimer); clearTimeout(SPK.androidTimer);
  $("#speak").hidden = false;
  pushModal();
  document.body.style.overflow = "hidden";
  renderSpeak();
  if(SW.on) swStart(key);                     /* ⏱️ 켜져 있으면 말하기를 시작할 때부터 */
  swPaint();
  if(auto) startSpeak();                      /* 분홍 대기 화면을 건너뛰고 바로 녹음 (버튼 두 번 누를 필요 없음) */
}function renderSpeak(){
  const el = $("#spkCard");
  const w = SPK.word;
  if(!w){ el.innerHTML = ""; battleStagePaint($("#spkBattle"), null); return; }
  var bst = roundStat();
  var mobS = (typeof mobEnsureRound === "function") ? mobEnsureRound("pathways", bst.key, bst.round, bst.total) : null;   /* 👾 v3.6.113 — 말하기 배틀도 Pathways 바퀴 괴물(자동 교체·티어) 그대로 */
  battleStagePaint($("#spkBattle"), {scene:"path", total:bst.total, done:bst.done, idx:bst.done, mon:(mobS && mobS.monster) || null, boss:!!(mobS && mobS.monster && mobS.monster.tier === "boss")});   /* ⚔️ v3.6.82 — Pathways 말하기 배틀 */
  const head = '<div class="speakword">' + esc(w.w) + '</div>'
             + '<div class="speakpos">' + esc(w.p || "word") + '</div>';
  /* 단어만 보고 바로 말해야 해서, 녹음 전·중에는 영영 뜻을 보여 주지 않습니다 (끝난 뒤에 공개) */
  const listen = '<div class="tyaudio" style="margin-top:12px">'
    + '<button data-act="spkListen">🔊 단어 듣기</button>'
    + '</div>';
  /* 결과 화면 조각 — 영영 뜻은 크게, 안내는 작게, 항의는 작은 노란 알약 (2026-12-08 류류님) */
  const defCard = (lb)=>'<div class="speakdef"><div class="lb">' + (lb || "영영 뜻") + '</div>'
    + '<div class="tx">' + esc(w.d || "(뜻 없음)") + '</div></div>';
  const note = (txt)=>'<div class="speaknote">' + txt + '</div>';
  const heardNote = ()=>note('🎤 ' + (SPK.heard ? '이렇게 들었어: “' + esc(SPK.heard) + '”' : '아무 말도 못 들었어'));
  const mainBtns = (retryAct)=>'<div class="speakbtns">'
    + '<button class="btn blue" data-act="' + retryAct + '">🔄 다시 말하기</button>'
    + '<button class="btn primary" data-act="spkNext">➡️ 다음 단어</button></div>';
  const utilRow = (appeal)=>'<div class="speakutil">'
    + (appeal ? '<button class="appealmini" data-act="spkAppeal">🛡️ 항의하기</button>' : '')
    + '<button class="btn ghost" data-act="spkClose">닫기</button></div>';
  /* v3.6.7 — 정답을 숨기는 모드의 3버튼: 🎤 다시 말하기 / 👀 정답 보기 / ⏭️ 패스 */
  const ptsTag = (p)=>'<span class="pt">+' + p + ' EXP</span>';
  const spkRetryRow = ()=>'<div class="speakbtns"><button class="btn blue" data-act="spkStart">🎤 다시 말하기 '
    + ptsTag(SPK.shown ? spkRevealPts() : spkMode().pts) + '</button></div>';
  const spkSkipRow = (withReveal)=>'<div class="speakbtns two">'
    + (withReveal ? '<button class="btn ghost rev" data-act="spkReveal">👀 정답 보기</button>' : '')
    + '<button class="btn ghost pass" data-act="spkPassBtn">⏭️ 패스</button></div>';

  if(SPK.phase === "ready"){
    el.innerHTML = '<div class="quz-hint">' + esc(w.unit || "Pathways") + ' · ' + esc(spkMode().name) + '</div>'
      + spkTriesLine()
      + '<div class="quz-main">' + head + '</div>'
      + listen
      + spkClueHTML()
      + '<div class="speakask">통과하면 <b>+' + spkMode().pts + ' EXP</b></div>'
      + '<button class="micbtn" data-act="spkStart">🎤 영영 뜻 말하기</button>';
  }
  else if(SPK.phase === "rec"){
    el.innerHTML = '<div class="quz-hint">듣고 있어요' + (SPK.tries ? ' · ' + (SPK.tries + 1) + '번째' : '') + ' · ' + esc(spkMode().short) + '</div>'
      + spkTriesLine()
      + '<div class="quz-main">' + head + '</div>'
      + spkClueHTML()
      + '<div class="mic-live"><div class="micpulse">🎤</div>'
      + '<div class="livetext" id="liveText">' + (SPK.interim ? esc(SPK.interim) : '<em>말해 보세요…</em>') + '</div></div>'
      + '<button class="stopbtn" data-act="spkStop">⏹ 다 말했어요</button>';
  }
  else if(SPK.phase === "check"){
    el.innerHTML = '<div class="quz-hint">채점 중…</div><div class="quz-main">' + head + '</div>'
      + '<div class="livetext">🔎 듣고 있어요…</div>';
  }
  else if(SPK.phase === "pass"){
    el.innerHTML = '<div class="quz-hint">' + (SPK.byMom ? '🛡️ 엄마가 인정! 통과 <b>' : '🎉 통과! <b>') + SPK.award + ' EXP</b> · ' + esc(spkMode().short) + (SPK.shown ? ' · 정답 본 뒤' : '') + '</div>'
      + '<div class="quz-main">' + head + '</div>'
      + defCard("영영 뜻")
      + (SPK.heard ? heardNote() : '')
      + mainBtns("spkAgain")
      + utilRow(false);
  }
  else if(SPK.phase === "fail"){
    if(spkHideDef()){
      /* v3.6.7 — 틀려도 정답은 숨김 · 내가 말한 것만 · 다시 말하기(원래 점수) / 정답 보기 / 패스 */
      el.innerHTML = '<div class="quz-hint">조금 아쉬워!</div>'
        + '<div class="quz-main">' + head + '</div>'
        + (SPK.heard ? heardNote() : note("아무 말도 못 들었어. 다시 말해 봐!"))
        + spkRetryRow()
        + spkSkipRow(true)
        + note('👀 정답을 보면 다시 맞혀도 +' + spkRevealPts() + 'P야!')
        + aplBtn("spk", !!SPK.aplSent)
        + utilRow(false);
    } else {
      const left = Math.max(0, SPK_MAX_TRIES - (SPK.tries || 0));
      el.innerHTML = '<div class="quz-hint">조금 아쉬워!' + (SPK.tries ? ' · ' + SPK.tries + '번째 도전' : '') + '</div>'
        + '<div class="quz-main">' + head + '</div>'
        + heardNote()
        + aplBtn("spk", !!SPK.aplSent)
        + '<div class="speakbtns"><button class="btn blue" data-act="spkStart">🔄 다시 말하기' + (left > 0 ? ' (남은 기회 ' + left + '번)' : '') + '</button>'
        + '<button class="btn primary" data-act="spkNext">➡️ 다음 단어</button></div>'
        + utilRow(false);                    /* v3.4.5 — 오답 화면의 항의는 🙋 이의제기 하나로 */
    }
  }
  else if(SPK.phase === "seen"){
    /* v3.6.7 — 👀 정답 보기를 누른 뒤: 정답 공개 · 몇 번이든 다시 · 맞히면 +5P */
    el.innerHTML = '<div class="quz-hint">👀 정답을 봤어! · 다시 맞히면 +' + spkRevealPts() + ' EXP</div>'
      + '<div class="quz-main">' + head + '</div>'
      + defCard("정답 영영 뜻")
      + (SPK.heard ? heardNote() : '')
      + spkRetryRow()
      + spkSkipRow(false)
      + note('몇 번이든 다시 말해도 돼!')
      + aplBtn("spk", !!SPK.aplSent)
      + utilRow(false);
  }
  else if(SPK.phase === "passview"){
    /* v3.6.7 — ⏭️ 패스: 정답을 보여 주고 0P · ➡️ 다음 단어로 (Reading Planet 패스와 같은 방식) */
    el.innerHTML = '<div class="quz-hint">⏭️ 패스 · 0 EXP</div>'
      + '<div class="quz-main">' + head + '</div>'
      + defCard("정답 영영 뜻")
      + '<div class="speakbtns"><button class="btn primary" data-act="spkPassNext">➡️ 다음 단어로</button></div>'
      + utilRow(false);
  }
  else if(SPK.phase === "out"){
    el.innerHTML = '<div class="quz-hint">' + SPK_MAX_TRIES + '번 도전 완료!</div>'
      + '<div class="quz-main">' + head + '</div>'
      + defCard("정답 영영 뜻")
      + heardNote()
      + '<div class="spk-out">정답을 보고 ➡️ 다음 단어를 눌러 줘!</div>'
      + aplBtn("spk", !!SPK.aplSent)
      + '<div class="speakbtns"><button class="btn primary" data-act="spkNext">➡️ 다음 단어</button></div>'
      + utilRow(false);                      /* v3.4.5 — 오답 화면의 항의는 🙋 이의제기 하나로 */
  }
  else if(SPK.phase === "nosr"){
    /* 왜 못 들었는지 한 줄 더 (v3.1.2) */
    const er = String(SPK.srError || "");
    const hint = er === "network" ? "📶 인터넷 연결이 필요해요. 와이파이나 데이터를 확인하고 다시 해 봐!"
      : er === "audio-capture" ? "🎙️ 마이크를 다른 앱이 쓰고 있어요. 통화·녹음 앱을 끄고 다시 해 봐!"
      : er === "no-speech" ? "🎤 조금 크게, 마이크 가까이에서 말해 봐!"
      : er === "unsupported" ? "🌐 이 브라우저는 음성인식을 지원하지 않아. 크롬으로 열어 줘!"
      : er === "start-failed" ? "🎤 음성인식을 켜지 못했어. 다시 한 번 눌러 봐!"
      : er === "aborted" ? "🎤 듣기가 멈췄어. 다시 말해 보자!"
      : "";
    el.innerHTML = '<div class="quz-hint">녹음 완료!</div>'
      + '<div class="quz-main">' + head + '</div>'
      + (spkHideDef() ? '' : defCard("영영 뜻"))
      + note("말이 잘 안 들렸어. (브라우저가 못 알아들을 때도 있어!)")
      + (hint ? note(hint) : "")
      + (spkHideDef() ? (spkRetryRow() + spkSkipRow(true) + note('👀 정답을 보면 다시 맞혀도 +' + spkRevealPts() + 'P야!')) : mainBtns("spkStart"))
      + utilRow(true);
  }
  else if(SPK.phase === "appealed"){
    el.innerHTML = '<div class="quz-hint">🛡️ 항의 접수!</div>'
      + '<div class="quz-main">' + head + '</div>'
      + defCard("영영 뜻")
      + note("엄마가 녹음을 듣고 정해 줄게")
      + '<div class="speakbtns"><button class="btn primary" data-act="spkNext">➡️ 다음 단어</button></div>'
      + utilRow(false);
  }
  else if(SPK.phase === "micerr"){
    const micMsg = String(SPK.srError || "") === "service-not-allowed"
      ? "이 브라우저에서는 음성인식을 쓸 수 없어. 크롬을 최신으로 바꾸고 인터넷을 확인해 줘!"
      : "마이크를 켤 수 없어. 브라우저 주소창의 🎤 허용을 눌러 줘!";
    el.innerHTML = '<div class="quz-main">' + head + '</div>'
      + note(micMsg)
      + mainBtns("spkStart")
      + utilRow(false);
  }
}
function resetSilence(ms){
  clearTimeout(SPK.stopTimer);
  if(ms) SPK.stopTimer = setTimeout(()=>{ if(SPK.phase === "rec") stopSpeak(); }, ms);
}/* ── 말하기 녹음 (v3.1.2) ─────────────────────────────────
   안드로이드 크롬에서 '녹음 완료! → 말이 잘 안 들렸어'로 끝나던 문제:
   ① 마이크는 한 번에 한 앱만 쓸 수 있는데, MediaRecorder로 마이크를 연 채
      SpeechRecognition을 켜면 인식이 빈 결과를 냅니다. → 음성인식이 있으면
      음성인식에게 마이크를 독점시키고 녹음은 하지 않습니다.
   ② 안드로이드 크롬은 continuous=true가 불안정합니다. → 한 문장이 끝나면
      onend가 오고, 그때 바로 채점해 결과를 보여 줍니다. */
function srCtor(){ return window.SpeechRecognition || window.webkitSpeechRecognition || null; }function isAndroidUA(){ return /Android/i.test(navigator.userAgent || ""); }function srFatalErr(code){ return code === "not-allowed" || code === "service-not-allowed"; }function spkHeardCandidates(){       /* ⚡ v3.6.109 — 들은 말(1순위) + 1·2·3순위 후보를 순위별로 이어 붙인 문장들 */
  var out = [];
  var prim = (SPK.finalText || SPK.interim || "").trim();
  if(prim) out.push(prim);
  var parts = SPK.altParts || [];
  if(parts.length){
    var max = 1;
    parts.forEach(function(a){ if(a.length > max) max = a.length; });
    for(var k=0;k<max;k++){
      var s = parts.map(function(a){ return a[k] != null ? a[k] : a[0]; }).join(" ").replace(/\s+/g, " ").trim();
      if(s && out.indexOf(s) < 0) out.push(s);
    }
  }
  return out;
}function addFinalText(t){
  const s2 = String(t || "").trim();
  if(!s2) return;
  if(SPK.finalText.toLowerCase().indexOf(s2.toLowerCase()) >= 0) return;   /* 같은 문장이 다시 와도 한 번만 */
  SPK.finalText = (SPK.finalText + " " + s2).trim();
}function startSR(SR){
  let sr;
  try{ sr = new SR(); }
  catch(e){ console.warn("음성인식 생성 실패", e); SPK.sr = null; SPK.srError = "start-failed"; return; }
  const android = isAndroidUA();
  sr.lang = "en-US";
  sr.interimResults = true;
  sr.continuous = !android;                      /* 안드로이드 크롬은 false가 훨씬 안정적 */
  sr.maxAlternatives = 3;            /* ⚡ v3.6.109 — 1 → 3: 2·3순위 후보에 정답이 닮아 있으면 그것도 OK */
  sr.onstart = ()=>{ SPK.srUsed = true; };
  sr.onresult = ev=>{
    let interim = "";
    for(let i=ev.resultIndex; i<ev.results.length; i++){
      const r = ev.results[i];
      if(r.isFinal){
        addFinalText(r[0].transcript);
        const alts = [];
        for(let k=0;k<(r.length || 1);k++){
          const t = (r[k] && r[k].transcript != null) ? String(r[k].transcript).trim() : "";
          if(t && alts.indexOf(t) < 0) alts.push(t);
        }
        if(alts.length) SPK.altParts.push(alts);   /* ⚡ v3.6.109 — 후보 문장들(1·2·3순위)도 함께 채점 */
      }
      else interim += r[0].transcript;
    }
    SPK.interim = (SPK.finalText + " " + interim).trim();
    if(SPK.interim) SPK.srUsed = true;
    const lt = $("#liveText");
    if(lt) lt.textContent = SPK.interim || "말해 보세요…";
    resetSilence(4500);
    /* 안드로이드: 한 문장이 끝났으면 조금 뒤 채점해서 결과를 바로 보여 줍니다 */
    if(android && (SPK.finalText || "").trim()){
      clearTimeout(SPK.androidTimer);
      SPK.androidTimer = setTimeout(()=>{ if(SPK.phase === "rec") stopSpeak(); }, 900);
    }
  };
  sr.onerror = ev=>{
    const code = (ev && ev.error) || "error";
    SPK.srError = code;
    console.warn("음성인식 오류", code);
    if(srFatalErr(code)){
      SPK.srFatal = true;
      SPK.phase = "micerr";
      clearTimeout(SPK.stopTimer); clearTimeout(SPK.androidTimer);
      try{ sr.abort(); }catch(e){}
      renderSpeak();
    }
  };
  sr.onend = ()=>{
    if(SPK.phase !== "rec") return;
    const have = (SPK.finalText || SPK.interim || "").trim();
    if(have){ stopSpeak(); return; }             /* 들은 말이 있으면 바로 채점 → 결과 화면 */
    const waited = Date.now() - SPK.startAt;
    if(!SPK.srFatal && waited < 12000 && (SPK.srRestarts || 0) < 2){
      SPK.srRestarts = (SPK.srRestarts || 0) + 1;
      try{ sr.start(); return; }catch(e){ console.warn("음성인식 재시작 실패", e); }
    }
    stopSpeak();
  };
  try{ sr.start(); SPK.sr = sr; }
  catch(e){ console.warn("음성인식 시작 실패", e); SPK.sr = null; SPK.srError = "start-failed"; }
}async function startSpeak(){
  const w = SPK.word;
  if(!w) return;
  SPK.phase = "rec"; SPK.heard = ""; SPK.interim = ""; SPK.finalText = ""; SPK.altParts = []; SPK.blob = null; SPK.chunks = [];
  SPK.srError = ""; SPK.startAt = Date.now(); SPK.grade = null;
  SPK.srUsed = false; SPK.srFatal = false; SPK.srRestarts = 0;
  clearTimeout(SPK.androidTimer);
  renderSpeak();
  const SR = srCtor();
  if(SR){
    startSR(SR);                                /* 마이크는 음성인식만 씁니다 (MediaRecorder 함께 열지 않음) */
    resetSilence(15000);
    return;
  }
  /* 음성인식이 없는 브라우저만: 마이크 권한을 받아 녹음만 남깁니다(항의용) */
  if(!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia){
    SPK.phase = "micerr"; renderSpeak(); return;
  }
  try{
    SPK.stream = await navigator.mediaDevices.getUserMedia({audio:true});
  }catch(e){
    console.warn("마이크 오류", e);
    SPK.phase = "micerr"; renderSpeak(); return;
  }
  try{
    if(window.MediaRecorder){
      const mr = new MediaRecorder(SPK.stream);
      mr.ondataavailable = e=>{ if(e.data && e.data.size) SPK.chunks.push(e.data); };
      mr.onstop = ()=>{ try{ SPK.blob = new Blob(SPK.chunks, {type: (SPK.chunks[0] && SPK.chunks[0].type) || "audio/webm"}); }catch(err){} };
      mr.start();
      SPK.rec = mr;
    }
  }catch(e){ console.warn("녹음 오류", e); SPK.rec = null; }
  SPK.srError = "unsupported";
  resetSilence(12000);
}function stopSpeak(){
  if(SPK.phase !== "rec") return;
  clearTimeout(SPK.stopTimer);
  clearTimeout(SPK.androidTimer);
  SPK.phase = "check";
  try{ if(SPK.sr) SPK.sr.stop(); }catch(e){}
  try{ if(SPK.rec && SPK.rec.state !== "inactive") SPK.rec.stop(); }catch(e){}
  try{ if(SPK.stream) SPK.stream.getTracks().forEach(t=>t.stop()); }catch(e){}
  renderSpeak();
  setTimeout(finishSpeak, 600);
}function finishSpeak(){
  if(SPK.phase === "micerr") return;           /* 권한·서비스 오류 화면은 그대로 둡니다 */
  const heard = (SPK.finalText || SPK.interim || "").trim();
  SPK.heard = heard;
  const w = SPK.word;
  if(!heard){ SPK.phase = "nosr"; renderSpeak(); return; }
  if(!SPK.srUsed){ SPK.phase = "nosr"; renderSpeak(); return; }
  /* ⚡ v3.6.109 — 들은 말 + 1·2·3순위 후보(alternatives) 중 하나라도 기준을 넘으면 통과 */
  let g = null;
  spkHeardCandidates().forEach(function(c){
    const gg = gradeSpeech(c, w.d);
    if(!g || (gg.ok && !g.ok) || (gg.ok === g.ok && (gg.rate || 0) > (g.rate || 0))) g = gg;
  });
  if(!g) g = gradeSpeech(heard, w.d);
  SPK.grade = g;
  if(g.ok){ passSpeak(); return; }
  /* 실제로 틀린 답을 했으니 이번 도전을 셉니다 — nosr(못 들었을 때)은 세지 않음 */
  SPK.tries = (SPK.tries || 0) + 1;
  enSndBad();
  battleHurt();                                      /* ⚔️ v3.6.82 — Pathways 말하기 오답 → 몬스터 반격 + 콤보 리셋 */
  if(SPK.shown){                                /* v3.6.7 — 정답을 본 뒤에는 몇 번이든 다시 (정답은 계속 보임) */
    SPK.phase = "seen";
    renderSpeak();
    return;
  }
  if(spkHideDef()){                             /* v3.6.7 — 앞 2단어·안 보고는 횟수 제한 없이, 정답은 숨김 */
    SPK.phase = "fail";
    renderSpeak();
    return;
  }
  if(SPK.tries >= SPK_MAX_TRIES){
    /* v3.4.5 — 2초 뒤 자동으로 닫지 않고, 정답과 🙋 이의제기를 남겨 둡니다(아이가 ➡️ 다음 단어) */
    SPK.phase = "out";
    renderSpeak();
    clearSpkOut();
    return;
  }
  SPK.phase = "fail";
  renderSpeak();
}function passSpeak(){
  const w = SPK.word;
  if(!w) return;
  if(SPK.phase === "pass") return;           /* 💎 v3.6.103 — 이미 통과 처리한 말하기를 다시 불러도 중복 지급·중복 포인트 없음(완주 1회당 1회) */
  if(revealed.has(w.id)){                     /* 정답을 본 단어는 포인트 없이 넘깁니다 (v3.4.2) */
    closeSpeak();
    if(VIEW === "path") renderWordPane("pathways");
    return;
  }
  const first = !w.spokeAt;
  const M = spkMode();
  const base = M.pts;                                /* 📖 3P · 💡 10P · 🎤 15P */
  /* v3.6.7 — 정답을 본 뒤 맞히면 +5P, 보기 전이면 모드 점수 그대로 (힌트는 절반) */
  const pts = SPK.shown ? spkRevealPts() : (SPK.hinted ? Math.max(1, Math.round(base/2)) : base);
  if(!w.spokeAt){ w.spokeAt = new Date().toISOString(); w.doneAt = w.doneAt || new Date().toISOString(); }
  w.speakCount = (w.speakCount||0) + 1;
  roundMark(w.id, SPK.roundKey || pathScope().key);   /* 이번 바퀴에 통과 표시 */
  save();
  SPK.award = pts;
  addPoints(pts, "🎤 " + wordScopeLabel(w) + " · " + M.short + " · " + w.w + (SPK.shown ? " (정답 본 뒤)" : (first ? "" : " (반복)")), {fly:{x:innerWidth/2, y:innerHeight*0.4}});
  battleHit(pts);                                    /* ⚔️ v3.6.82 — Pathways 말하기 통과 타격! */
  SPK.phase = "pass"; renderSpeak();
  enSndGood(); burst(20, ["🎤","⭐","🎉","✨"]);
  if(VIEW === "path") renderWordPane("pathways");
  renderHome();
  const st = roundStat();
  if(st.all){
    /* 💎 v3.6.64 — Pathways 한 세트 완주마다 💎 수정 지급 (v3.6.75 — 월·수·금 이벤트 날 +3개 · 바퀴마다 새 키)
       💎 v3.6.103 — 같은 바퀴(같은 라운드·같은 날)라도 완주할 때마다 매번 (:x1 · :x2 … 회차 키) */
    const cryGot = crystalPathwaysAward(crystalStudyKey("pw", st.key, st.round), "🎉 " + pathSetName(st.sc) + " 한 바퀴 완주");
    swFinishRound(st.key);
    const bA = setBonusAward("pathways|" + st.key, pathSetName(st.sc), cryGot);      /* v3.6.14 — 세트 한 바퀴 완주 +30P */
    if(cryGot && !bA){
      /* 🎉 v3.6.83 — 두 번째 이후 완주라도 💎 수정 +3개 이상이면 큰 축하 팝업 */
      if(crystalAwardN(cryGot) >= 3){
        bigCelebrate("🎉 " + pathSetName(st.sc) + " 완주!", "💎 수정 +" + crystalAwardN(cryGot) + "개 받았어! · 내역에 남았어", "💎", true, "en");
        burst(26, ["💎","✨","⭐","🎉"]); enSndGood();
      }else{
        toast("🎉 " + pathSetName(st.sc) + " 완주! 💎 수정 +" + crystalAwardN(cryGot) + "개 받았어!"); burst(18, ["💎","✨","⭐","🎉"]);
      }
    }
  }
}
/* ══════════════ 🎤 Reading Planet: 뜻을 보고 단어를 "말로" 맞히기 (+5P) — v3.1.3 ══════════════
   · 안드로이드 크롬에서는 음성인식이 마이크를 혼자 씁니다(getUserMedia·MediaRecorder 없음).
   · 한 단어만 듣기 때문에 continuous=false · interimResults=true · maxAlternatives=3 으로
     발음이 조금 달라도 후보 안에 정답이 있으면 통과시킵니다.
   · 맞히면 +RP_SAY_PTS(3P) · 이번 바퀴 통과 표시 → 다음 카드로 넘어갑니다. */
const RP_SAY_PTS = 5;/* v3.6.14 (류류님 "힌트안나와도 될거같어..") — 자동 힌트를 없앴으니 말로 맞히면 늘 +5P (v3.6.16 3P→5P) */
function rpSayPts(id){ return RP_SAY_PTS; }const RP_MAX_TRIES = 2;                            /* 한 카드에 쓰기·말하기 합쳐서 2번까지 */const RPTRY = {id:null, n:0};                      /* 지금 카드의 도전 횟수 */const SPK_MAX_TRIES = 3;                           /* Pathways 말하기는 3번까지 */function rpTryOf(w){
  if(!w) return {id:null, n:0};
  if(RPTRY.id !== w.id){ RPTRY.id = w.id; RPTRY.n = 0; }
  return RPTRY;
}function rpTryLeft(w){ return Math.max(0, RP_MAX_TRIES - rpTryOf(w).n); }const RPV = {id:null, phase:"idle", heard:"", interim:"", finalText:"", alts:[], sr:null,
             error:"", restarts:0, startAt:0, silence:null, endTimer:null};function rpVoiceReset(){
  if(RPV.silence){ clearTimeout(RPV.silence); RPV.silence = null; }
  if(RPV.endTimer){ clearTimeout(RPV.endTimer); RPV.endTimer = null; }
  RPV.id = null; RPV.phase = "idle"; RPV.heard = ""; RPV.interim = ""; RPV.finalText = "";
  RPV.alts = []; RPV.error = ""; RPV.restarts = 0; RPV.aplSent = false;
}/* 카드를 닫거나 · 패스·섞기·유닛 이동 · 쓰기로 바꿀 때 듣던 것을 깨끗이 끊습니다 */
function rpVoiceAbort(){
  const sr = RPV.sr;
  RPV.sr = null;
  if(sr){
    try{ sr.onresult = null; sr.onend = null; sr.onerror = null; }catch(e){}
    try{ sr.abort(); }catch(e){}
  }
  rpVoiceReset();
}function rpVoiceWord(){ return RPV.id ? S.words.find(function(x){ return x.id === RPV.id; }) : null; }function rpVoicePanel(){
  return '<div class="rpvoice" id="rpvBox">'
    + '<div class="rpv-row"><span class="rpv-mic">🎤</span><span class="rpv-head">듣고 있어요…</span>'
    +   '<span class="rpv-live" id="rpvLive">단어를 말해 봐!</span></div>'
    + '<button class="rpv-stop" data-act="rpvStop">⏹ 그만</button>'
    + '</div>';
}function rpVoicePaint(){
  const el = $("#rpvLive");
  if(!el) return;
  const t = (RPV.finalText + " " + RPV.interim).trim();
  el.textContent = t || "단어를 말해 봐!";
  el.classList.toggle("on", !!t);
}function rpVoiceMissHint(){
  const er = String(RPV.error || "");
  if(er === "unsupported") return "이 브라우저는 말하기를 못 알아들어. 써 봐!";
  if(er === "not-allowed") return "마이크를 켤 수 없어. 주소창의 🎤 허용을 눌러 줘!";
  if(er === "service-not-allowed") return "이 브라우저에서는 말하기를 쓸 수 없어. 써 봐!";
  if(er === "network") return "인터넷 연결을 확인하고 다시 해 봐!";
  if(er === "audio-capture") return "마이크를 다른 앱이 쓰고 있어. 그 앱을 끄고 다시 해 봐!";
  if(er === "no-speech" || er === "empty" || er === "start-failed") return "조금 크게, 마이크 가까이에서 말해 봐!";
  return "다시 말하거나 그냥 써 봐!";
}/* v3.6.14 — 들은 말 칸의 한 줄 (예전 '다시 말하거나 쓰면 돼!' 안내 줄 대신, 마이크 오류일 때만 그 안내를 본문으로) */
function rpVoiceMissText(){
  const er = String(RPV.error || "");
  if(er === "unsupported" || er === "not-allowed" || er === "service-not-allowed" || er === "audio-capture" || er === "network")
    return "🎤 " + rpVoiceMissHint();
  if(er === "no-speech" || er === "empty" || er === "start-failed") return "🎤 조금 크게, 마이크 가까이에서!";
  return "🎤 잘 안 들렸어!";
}/* 들은 말 → 정답 확인: 후보(alternatives)의 문장이나 단어 어느 쪽이든 맞으면 통과.
   복수·단수 정도의 작은 차이(earplug / earplugs)는 봐 줍니다. */
/* ⚡ v3.6.109 — RP 단어 말하기도 넉넉히: 끝 s/es/ed/ing 차이(어간) 무시 · 편집 거리(짧은 낱말 1글자 · 긴 낱말 2글자 · 62% 이상 닮으면 OK)
   · 후보(alternatives)의 문장이나 낱말 어느 쪽이든 하나라도 닮으면 통과 (rpVoiceMatched 가 모든 후보를 돌며 이 함수로 확인) */
function rpVoiceSame(heard, target){
  const t = normWord(target);
  const h = normWord(heard);
  if(!t || !h) return false;
  if(h === t) return true;
  const hs = stem(h), ts = stem(t);
  if(hs && ts && hs === ts) return true;
  const pairs = [[h, t], [hs, ts]];
  for(let i=0;i<pairs.length;i++){
    const a = pairs[i][0], b = pairs[i][1];
    if(!a || !b) continue;
    const lo = Math.min(a.length, b.length), hi = Math.max(a.length, b.length);
    if(lo < 2) continue;
    if(Math.abs(a.length - b.length) > 2) continue;
    const d = levDist(a, b);
    if(lo <= 3) return d <= 1;                           /* 1~3글자: 1글자 차이까지 */
    if(lo === 4) return d <= 2;                          /* 4글자: 2글자 차이까지 */
    if(d <= 2) return true;                              /* 긴 낱말: 2글자 차이까지 */
    if(a.indexOf(b) >= 0 || b.indexOf(a) >= 0) return true;
    if((1 - d / hi) >= 0.62) return true;                /* 62% 이상 닮으면 OK */
    return false;
  }
  return false;
}function rpVoiceMatched(alts, target){
  for(let i=0; i<(alts||[]).length; i++){
    const s = String(alts[i] || "");
    if(rpVoiceSame(s, target)) return true;
    const toks = s.split(/\s+/);
    for(let j=0; j<toks.length; j++){ if(rpVoiceSame(toks[j], target)) return true; }
  }
  return false;
}function rpVoiceSilence(ms){
  if(RPV.silence) clearTimeout(RPV.silence);
  RPV.silence = setTimeout(function(){ if(RPV.phase === "rec") rpVoiceStop(); }, ms);
}function rpVoiceStart(id){
  const w = S.words.find(function(x){ return x.id === id; });
  if(!w) return;
  if(revealed.has(id)){ return; }
  rpVoiceAbort();
  RPV.id = id; RPV.phase = "rec"; RPV.startAt = Date.now();
  RPV.heard = ""; RPV.interim = ""; RPV.finalText = ""; RPV.alts = []; RPV.error = ""; RPV.restarts = 0; RPV.aplSent = false;
  const SR = srCtor();
  if(!SR){
    RPV.phase = "miss"; RPV.error = "unsupported";
    renderStudy();
    toast("🎤 이 브라우저는 말하기를 못 알아들어. 써 봐!");
    return;
  }
  renderStudy();                                  /* 🎤 듣고 있어요… 패널 */
  rpVoiceListen(SR);
  rpVoiceSilence(15000);
}function rpVoiceListen(SR){
  let sr;
  try{ sr = new SR(); }
  catch(e){ console.warn("RP 음성인식 생성 실패", e); RPV.phase = "miss"; RPV.error = "start-failed"; renderStudy(); return; }
  const android = isAndroidUA();
  sr.lang = "en-US";
  sr.interimResults = true;
  sr.continuous = !android;                       /* 안드로이드 크롬은 false가 훨씬 안정적 */
  sr.maxAlternatives = 3;
  sr.onresult = function(ev){
    if(RPV.phase !== "rec") return;
    let interim = "";
    const idx = (typeof ev.resultIndex === "number") ? ev.resultIndex : 0;
    const results = (ev && ev.results) || [];
    for(let i=idx; i<results.length; i++){
      const r = results[i];
      if(!r || !r[0]) continue;
      if(r.isFinal){
        const t0 = String(r[0].transcript || "").trim();
        if(t0 && RPV.finalText.toLowerCase().indexOf(t0.toLowerCase()) < 0){
          RPV.finalText = (RPV.finalText + " " + t0).trim();
        }
        RPV.alts = [];
        const n = r.length || 1;
        for(let k=0; k<n; k++){ if(r[k] && r[k].transcript) RPV.alts.push(String(r[k].transcript)); }
      }else{
        interim += String(r[0].transcript || "");
      }
    }
    RPV.interim = interim;
    RPV.heard = (RPV.finalText || interim || "").trim();
    rpVoicePaint();
    rpVoiceSilence(5000);
    /* 🎤 v3.6.86 — 정답 단어가 이미 들렸으면(중간 결과든 들은 말 전체든) 250/700ms 기다리지 않고 0초 즉시 통과! */
    const _vw = rpVoiceWord() ? rpVoiceWord().w : "";
    const _interimHit = !!(interim && rpVoiceMatched([interim], _vw));
    const _heardHit = !!(RPV.heard && rpVoiceMatched([RPV.heard], _vw));
    if(_interimHit || _heardHit){
      if(RPV.endTimer){ clearTimeout(RPV.endTimer); RPV.endTimer = null; }
      rpVoiceStop();
      return;
    }
    /* 아직 일치하지 않았거나 오답 — 기존 타이머 유지 (조합이 끝나면 채점) */
    if(RPV.heard && RPV.finalText){
      clearTimeout(RPV.endTimer);
      RPV.endTimer = setTimeout(function(){ if(RPV.phase === "rec") rpVoiceStop(); }, android ? 250 : 700);
    }
  };
  sr.onerror = function(ev){
    if(RPV.phase !== "rec") return;
    RPV.error = (ev && ev.error) || "error";
    console.warn("RP 음성인식 오류", RPV.error);
    if(srFatalErr(RPV.error)) rpVoiceStop();      /* 마이크 권한·서비스 문제는 재시도하지 않고 안내 */
  };
  sr.onend = function(){
    if(RPV.phase !== "rec") return;
    const have = (RPV.finalText || RPV.interim || "").trim();
    if(have){ rpVoiceStop(); return; }            /* 들은 말이 있으면 바로 채점 */
    if(!srFatalErr(RPV.error) && Date.now() - RPV.startAt < 12000 && RPV.restarts < 2){
      RPV.restarts++;
      try{ sr.start(); return; }catch(e){ console.warn("RP 음성인식 재시작 실패", e); }
    }
    RPV.error = RPV.error || "no-speech";
    rpVoiceStop();
  };
  try{ sr.start(); RPV.sr = sr; }
  catch(e){
    console.warn("RP 음성인식 시작 실패", e);
    RPV.phase = "miss"; RPV.error = "start-failed"; renderStudy();
  }
}function rpVoiceStop(){
  if(RPV.phase !== "rec") return;
  if(RPV.silence){ clearTimeout(RPV.silence); RPV.silence = null; }
  if(RPV.endTimer){ clearTimeout(RPV.endTimer); RPV.endTimer = null; }
  const sr = RPV.sr;
  RPV.sr = null;
  if(sr){
    try{ sr.onresult = null; sr.onend = null; sr.onerror = null; }catch(e){}
    try{ sr.stop(); }catch(e){}
  }
  rpVoiceFinish();
}function rpVoiceFinish(){
  const w = rpVoiceWord();
  const target = w ? w.w : "";
  const heard = (RPV.finalText || RPV.interim || "").trim();
  const alts = RPV.alts.length ? RPV.alts.slice() : [heard];
  RPV.heard = heard;
  if(!heard){
    RPV.phase = "miss";
    if(!RPV.error) RPV.error = "empty";
    battleHurt();                                    /* ⚔️ v3.6.82 — .rpvfb(다시 해 봐!) → 몬스터 반격 + 콤보 리셋 */
    renderStudy(); enSndBad(); return;
  }
  if(rpVoiceMatched(alts, target)){ rpVoicePass(); return; }
  /* 실제로 틀린 말을 했을 때만 도전 횟수를 셉니다 (못 들었을 때는 공짜) */
  const t = rpTryOf(w);
  t.n++;
  enSndBad();
  battleHurt();                                      /* ⚔️ v3.6.82 — 오답이면 몬스터 반격 + 콤보 리셋 */
  RPH[w.id] = true;                              /* v3.6.5 — 한 번 틀리면 첫 글자 힌트가 나온다 */
  RPV.phase = "miss"; RPV.error = "wrong";
  renderStudy();
}function rpVoicePass(){
  const w = rpVoiceWord();
  if(!w){ rpVoiceReset(); renderStudy(); return; }
  if(revealed.has(w.id)){ rpVoiceReset(); renderStudy(); return; }   /* 정답 본 단어는 0P */
  const now = new Date().toISOString();
  const first = !(w.rpSpokeAt || w.spokeAt);
  w.rpSpokeAt = w.rpSpokeAt || now;
  w.rpSpeakCount = (w.rpSpeakCount || 0) + 1;
  /* v3.6.13 (류류님 "결과값이 전송이 안되고있어") — 말하기 진도는 서버·엄마 다이어리가 아는
     필드(spokeAt·speakCount)에도 같이 적어야 전달됩니다. 예전엔 rpSpokeAt·rpSpeakCount 에만
     적어 서버(quest_kid_push 는 spokeAt·speakCount 만 옮김)에 전혀 올라가지 않았습니다. */
  if(!w.spokeAt) w.spokeAt = now;
  w.speakCount = (w.speakCount || 0) + 1;
  w.doneAt = w.doneAt || now;                    /* 홈 진행도에도 반영 */
  rpMark(w.id);                                  /* 이번 바퀴(유닛)에 통과 표시 → 다음 카드로 */
  save();
  const pts = rpSayPts(w.id);
  const noHint = !rpHintUsed(w);                   /* ✍️ v3.6.85 — 한글 힌트를 안 열고 말로 맞히면 노힌트 크리티컬 (점수·보상은 그대로) */
  addPoints(pts, "🎤 " + wordScopeLabel(w) + " · " + w.w + " (말하기)", {fly:{x:innerWidth/2, y:innerHeight*0.42}});
  RPV.phase = "ok";
  battleHit(pts, false, noHint ? "⚡ 노힌트 크리티컬!" : "");   /* ⚔️ v3.6.82 — 말로 맞히면 정답 타격! ✍️ v3.6.85 노힌트 크리티컬 */
  ST.pin = {id:w.id, ok:true, pts:pts, crit:noHint};
  enSndGood(); burst(14, ["🎤","⭐","🎉","✨"]);
  maybeCheer(0.55);   /* v3.6.21 — 말하기 통과 칭찬 */
  renderStudy(); renderHome();
  const stt = rpRoundStat();
  if(stt.all){
    /* 💎 v3.6.64 — Reading Planet 한 유닛 완주마다 💎 수정 지급 (v3.6.75 — 화·목 이벤트 날 +3개 · 바퀴마다 새 키 · 같은 바퀴는 한 번만) */
    const cryGot = crystalGiftAward(crystalStudyKey("rp", stt.sc.key, stt.round), "🎉 " + rpSetName(stt.sc) + " 한 바퀴 완주");
    setTimeout(function(){ burst(26, ["🎉","🎤","⭐","✨"]); enSndGood(); }, 500);
    const bA = setBonusAward("rp|" + stt.sc.key, rpSetName(stt.sc), cryGot);       /* v3.6.14 — 유닛 완주 +30P */
    if(cryGot && !bA){
      /* 🎉 v3.6.83 — 두 번째 이후 완주라도 💎 수정 +3개 이상이면 큰 축하 팝업 */
      if(crystalAwardN(cryGot) >= 3){
        bigCelebrate("🎉 " + rpSetName(stt.sc) + " 완주!", "💎 수정 +" + crystalAwardN(cryGot) + "개 받았어! · 내역에 남았어", "💎", true, "en");
        burst(26, ["💎","✨","⭐","🎉"]); enSndGood();
      }else{
        toast("🎉 " + rpSetName(stt.sc) + " 완주! 💎 수정 +" + crystalAwardN(cryGot) + "개 받았어!"); burst(18, ["💎","✨","⭐","🎉"]);
      }
    }
  }
  const tok = ++ST.q;
  setTimeout(function(){ if(ST.q === tok){ ST.pin = null; rpVoiceReset(); renderStudy(); } }, 1600);
}
/* ── 화목 Reading Planet: 카드 안에서 바로 쓰기 ───────────── */
const RPH = {};                                     /* 힌트를 본 단어 (id → true) */function hintMask(w){
  const s2 = String(w || "");
  const n = s2.replace(/\s/g,"").length;
  return s2.charAt(0).toUpperCase() + (n > 1 ? " " + "· ".repeat(Math.max(0, n-1)).trim() : "");
}function rpCheck(id){
  const w = S.words.find(x=>x.id === id);
  if(!w) return;
  if(revealed.has(id)){ return; }
  if(RPV.phase === "rec") rpVoiceAbort();        /* 쓰기로 바꾸면 듣기는 끕니다 */
  const inp = $("#rpin-" + id);
  const raw = inp ? inp.value : "";
  if(!normWord(raw)){ toast("단어를 써 봐!"); kbFocus(inp); return; }
  if(normWord(raw) === normWord(w.w)){
    const first = !w.wroteAt;
    w.wroteAt = w.wroteAt || new Date().toISOString();
    w.doneAt = w.doneAt || w.wroteAt;
    w.boss = false;
    w.writeCount = (w.writeCount || 0) + 1;
    const pts = rpPts();                            /* v3.6.16 — 힌트·감점 없이 늘 +20P */
    const noHint = !rpHintUsed(w);                  /* ✍️ v3.6.85 — 한글 힌트를 안 열고 맞히면 노힌트 크리티컬 (점수·보상은 그대로) */
    delete RPH[id];
    rpMark(w.id);                                    /* 이번 바퀴(유닛)에 쓴 단어로 표시 */
    save();
    addPoints(pts, "✍️ " + wordScopeLabel(w) + " · " + w.w + (first ? "" : " (반복)"), {fly:{x:innerWidth/2, y:innerHeight*0.42}});
    enSndGood(); burst(14, ["✍️","⭐","✨","🎉"]); speak(w.w, "en-US");
    battleHit(pts, false, noHint ? "⚡ 노힌트 크리티컬!" : "");   /* ⚔️ v3.6.82 — 정답! 무기 돌진 + 몬스터 피격 · ✍️ v3.6.85 노힌트 크리티컬 */
    ST.pin = {id:id, ok:true, pts:pts, crit:noHint};
    renderWordPane("reading_planet"); renderHome();
    const stt = rpRoundStat();
    if(stt.all){
      /* 💎 v3.6.64 — Reading Planet 한 유닛 완주마다 💎 수정 지급 (v3.6.75 — 화·목 이벤트 날 +3개 · 바퀴마다 새 키 · 같은 바퀴는 한 번만) */
      const cryGot = crystalGiftAward(crystalStudyKey("rp", stt.sc.key, stt.round), "🎉 " + rpSetName(stt.sc) + " 한 바퀴 완주");
      setTimeout(function(){ burst(26, ["🎉","✍️","⭐","✨"]); enSndGood(); }, 500);
      const bA = setBonusAward("rp|" + stt.sc.key, rpSetName(stt.sc), cryGot);   /* v3.6.14 — 유닛 완주 +30P */
      if(cryGot && !bA){
        /* 🎉 v3.6.83 — 두 번째 이후 완주라도 💎 수정 +3개 이상이면 큰 축하 팝업 */
        if(crystalAwardN(cryGot) >= 3){
          bigCelebrate("🎉 " + rpSetName(stt.sc) + " 완주!", "💎 수정 +" + crystalAwardN(cryGot) + "개 받았어! · 내역에 남았어", "💎", true, "en");
          burst(26, ["💎","✨","⭐","🎉"]); enSndGood();
        }else{
          toast("🎉 " + rpSetName(stt.sc) + " 완주! 💎 수정 +" + crystalAwardN(cryGot) + "개 받았어!"); burst(18, ["💎","✨","⭐","🎉"]);
        }
      }
    }
    const tok = ++ST.q;
    setTimeout(function(){ if(ST.q === tok){ ST.pin = null; renderWordPane("reading_planet"); } }, 1500);
  }else{
    const t = rpTryOf(w);
    t.n++;                                         /* 이 카드의 도전 횟수 (쓰기·말하기 합쳐서) */
    w.boss = !w.doneAt;
    save();
    enSndBad();
    battleHurt();                                    /* ⚔️ v3.6.82 — 오답이면 몬스터 반격 + 콤보 리셋 */
    RPH[id] = true;                                  /* v3.6.5 — 한 번 틀리면 첫 글자 힌트가 뜻 아래에 바로 나온다 */
    ST.pin = {id:id, ok:false, wrote:raw, aplSent:false};     /* v3.4.5 — 이의제기에 내가 쓴 답을 보여 주려고 남겨 둡니다 */
    renderWordPane("reading_planet");
    const inp2 = $("#rpin-" + id);
    if(inp2){ inp2.value = ""; rpBubbleSync(inp2); kbFocus(inp2); }   /* ⌨️ v3.6.94 — 오답 뒤에도 같은 탭 안에서 바로 다시 포커스(키보드 유지) */
    /* v3.6.5 — 오답은 토스트 없이 카드 안 '다시 해 봐' 안내로만 (기회 무제한) */
  }
}/* 2번 다 틀렸을 때: 이번 바퀴 통과 표시는 하지 않고(아직 못 외운 단어) 정답만 보여 주고
   잠깐 뒤에 다음 카드로 넘어갑니다. */
function rpGiveUp(w){
  if(!w) return;
  if(RPV.sr || RPV.phase === "rec") rpVoiceAbort();
  const said = (ST.pin && ST.pin.id === w.id && ST.pin.wrote) ? ST.pin.wrote : (RPV.heard || "");
  RPV.phase = "idle"; RPV.id = null;
  battleHurt();                                      /* ⚔️ v3.6.82 — 포기(아쉽다! 정답은…) → 몬스터 반격 + 콤보 리셋 */
  ST.pin = {id:w.id, ok:false, giveup:true, wrote:said, aplSent:false};
  renderWordPane("reading_planet");
  /* v3.6.5 — 오답(2번 짜) 검은 토스트 삭제: 카드 안 '아쉽다! 정답은 …' 칸으로 충분 */
  enSndBad();
  /* v3.4.5 — 1.5초 뒤 자동으로 넘기지 않고, 아이가 ➡️ 다음 단어(또는 🙋 이의제기)를 누를 때까지 남겨 둡니다 */
}function rpGiveupNext(){
  const id = (ST.pin && ST.pin.id) ? ST.pin.id : null;
  const q = wq.reading_planet;
  if(id && q){
    const i = q.ids.indexOf(id);
    if(i >= 0 && q.ids.length > 1) q.ids.push(q.ids.splice(i, 1)[0]);   /* 이번 바퀴에 다시 만나도록 맨 뒤로 */
  }
  ST.pin = null;
  RPTRY.id = null; RPTRY.n = 0;
  ST.q++;
  renderWordPane("reading_planet");
}function rpHint(id){
  RPH[id] = true;
  if(RPV.phase === "rec") rpVoiceAbort();
  renderWordPane("reading_planet");
  const inp = $("#rpin-" + id);
  if(inp) kbFocus(inp);
}
/* ══════════════ ✍️ 뜻 보고 단어 쓰기 (Reading Planet) — 예시 체험용 ══════════════ */
const TY = { items:[], i:0, ok:0, earned:0, sample:false, phase:"ask", hinted:false, tok:0, lastAward:0 };
function startTyping(items, opts){
  if(!items.length){ toast("문제가 없어요"); return; }
  TY.items = items.slice(); TY.i = 0; TY.ok = 0; TY.earned = 0;
  TY.sample = !!(opts && opts.sample);
  TY.phase = "ask"; TY.hinted = false; TY.lastAward = 0; TY.tok++;
  $("#typer").hidden = false;
  pushModal();                              /* v3.6.22 — 뒤로가기로 팝업만 닫히게 */
  document.body.style.overflow = "hidden";
  renderTyping();
}function startTypeSession(book){
  const pool = bookWords(book).filter(w=>w.d && w.w);
  if(!pool.length){
    if(book === "reading_planet"){
      openSheet("📗 Reading Planet 단어가 비어 있어요", '<div class="hintline">화목 선생님 단어를 넣으면 여기서 뜻 → 단어 쓰기 연습을 할 수 있어요.</div>'
        + '<button class="btn blue wide" data-act="addDeckSheet" data-book="reading_planet">＋ 단어 넣기</button>'
        + '<div style="height:8px"></div><button class="btn ghost wide" data-act="rpSample">🎬 예시 3개로 체험하기</button>');
    }else{
      toast("먼저 단어를 넣어 주세요");
    }
    return;
  }
  const todayDone = pool.filter(w=>w.wroteAt).length;
  const items = shuffle(pool).slice(0, 10);
  startTyping(items, {});
}function renderTyping(){
  const el = $("#tyCard");
  if(!TY.items.length) return;
  if(TY.i >= TY.items.length){ renderTypeSummary(); return; }
  const it = TY.items[TY.i];
  const total = TY.items.length;
  $("#tyCount").textContent = Math.min(TY.i+1, total) + " / " + total;
  $("#tyBar").style.width = ((TY.i+1)/total*100) + "%";

  const head = (it.p ? '<div class="qpos" style="background:#e6fff6;color:#0b7d5c">' + esc(it.p) + '</div>' : '')
    + '<div class="tydef" style="margin-top:8px">' + esc(it.d) + '</div>';
  const audio = '<div class="tyaudio">'
    + '<button data-act="tySay">🔊 뜻 읽어주기</button>'
    + '<button data-act="tyHint">💡 첫 글자 힌트</button>'
    + '</div>';

  if(TY.phase === "ask"){
    const hint = TY.hinted
      ? '<div class="hintdash" style="margin-top:10px">' + esc(it.w.charAt(0).toUpperCase() + " " + "· ".repeat(Math.max(0, it.w.replace(/\s/g,"").length-1)).trim()) + '</div>'
      : '';
    el.innerHTML = '<div class="quz-hint">' + (TY.sample ? "예시 체험 (포인트 없음)" : "Reading Planet · 단어 쓰기") + '</div>'
      + '<div class="quz-main">' + head + '</div>'
      + audio
      + hint
      + '<input class="tyinput" id="tyInput" type="text" inputmode="text" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" enterkeyhint="done" placeholder="단어를 써 봐">'
      + '<div class="tybtns"><button class="btn green" data-act="tyCheck">확인</button></div>'
      + '<div class="tyask">뜻을 보고 <b>영어 단어</b>를 써 봐. 맞히면 <b>+' + rpPts() + ' EXP</b>!</div>';
    kbFocus($("#tyInput"));          /* ⌨️ v3.6.94 — 지연(setTimeout 60ms) 없이 같은 제스처 안에서 바로 포커스 */
  }
  else if(TY.phase === "ok"){
    el.innerHTML = '<div class="quz-hint">정답!</div>'
      + '<div class="quz-main"><div class="tyans">' + esc(it.w) + '</div></div>'
      + '<div class="defbox" style="margin-top:10px">뜻: ' + esc(it.d) + '</div>'
      + '<div class="quz-fb"><div class="fb ok">+' + TY.lastAward + ' EXP 🎉</div>'
      + '<button class="fb-next" style="background:linear-gradient(135deg,#12b981,#0f9d7a)" data-act="tyNext">다음 문제 →</button></div>';
    kbHold();                          /* 정답 표시→다음 문제(1.6초 뒤) 사이에도 키보드 유지 */
  }
  else if(TY.phase === "no"){
    el.innerHTML = '<div class="quz-hint">조금 아쉬워!</div>'
      + '<div class="quz-main"><div class="tyans" style="color:#a1132c">' + esc(it.w) + '</div></div>'
      + '<div class="defbox" style="margin-top:10px">뜻: ' + esc(it.d) + '</div>'
      + '<div class="quz-fb"><div class="fb no">네가 쓴 것: <b>' + esc(TY.wrote || "") + '</b></div>'
      + '<div class="tybtns"><button class="btn ghost" data-act="tyRetry">🔁 다시 쓰기</button>'
      + '<button class="btn green" data-act="tyNext">다음 문제 →</button></div></div>';
  }
}function renderTypeSummary(){
  $("#tyCount").textContent = TY.items.length + " / " + TY.items.length;
  $("#tyBar").style.width = "100%";
  const p = Math.round(TY.ok / Math.max(1,TY.items.length) * 100);
  const em = p >= 80 ? "🏆" : p >= 50 ? "🎉" : "💪";
  const title = p >= 80 ? "완벽해! 다 맞혔어!" : p >= 50 ? "잘했어!" : "끝까지 해냈어!";
  $("#tyCard").innerHTML = '<div class="quz-sum"><div class="em">' + em + '</div>'
    + '<h3>' + title + '</h3>'
    + '<p>' + TY.items.length + '문제 중 ' + TY.ok + '개 정답 · +' + TY.earned + ' EXP 획득</p>'
    + '<div class="row"><button class="btn ghost" data-act="tyAgain">한 번 더</button>'
    + '<button class="btn green" data-act="tyClose">닫기</button></div></div>';
  if(TY.ok > 0){ burst(18, ["✍️","⭐","🎉"]); enSndWin(); }
}function checkType(){
  if(TY.phase !== "ask") return;
  const it = TY.items[TY.i];
  const inp = $("#tyInput");
  const raw = inp ? inp.value : "";
  TY.wrote = raw.trim();
  if(!normWord(raw)){ toast("단어를 써 봐!"); kbFocus(inp); return; }
  if(normWord(raw) === normWord(it.w)){
    TY.ok++;
    TY.phase = "ok";
    TY.lastAward = 0;
    if(!TY.sample){
      const first = !it.wroteAt;
      it.wroteAt = it.wroteAt || new Date().toISOString();
      it.doneAt = it.doneAt || it.wroteAt;
      it.writeCount = (it.writeCount||0) + 1;
      const pts = TY.hinted ? rpHintPts() : rpPts();   /* 화목 Reading Planet: 철자 정답 +rpPts (힌트를 보면 80%) */
      TY.lastAward = pts; TY.earned += pts;
      save();
      addPoints(pts, "✍️ " + wordScopeLabel(it) + " · " + it.w + (first ? "" : " (반복)"), {fly:{x:innerWidth/2, y:innerHeight*0.42}});
    }
    enSndGood(); burst(14, ["✍️","⭐","✨","🎉"]);
    speak(it.w, "en-US");
    const tok = TY.tok;
    renderTyping();
    setTimeout(()=>{ if(TY.phase === "ok" && TY.tok === tok) tyNext(); }, 1600);
  }else{
    TY.phase = "no";
    enSndBad();
    if(!TY.sample) it.boss = !it.doneAt;
    save();
    renderTyping();
  }
}function tyNext(){
  TY.i++; TY.tok++; TY.phase = "ask"; TY.hinted = false; TY.wrote = "";
  renderTyping();
  if(TY.i >= TY.items.length && VIEW === "rp") renderWordPane("reading_planet");
}function closeTyping(){
  $("#typer").hidden = true;
  if(VIEW === "rp") renderWordPane("reading_planet");
  document.body.style.overflow = ($("#quiz").hidden && $("#speak").hidden && $("#sheet").hidden) ? "" : "hidden";
  TY.items = [];
  if(VIEW === "rp") renderWordPane("reading_planet");
  renderHome();
  modalConsume();                     /* v3.6.19 */
}
/* ── IndexedDB: 항의함 ─────────────── */
let APPEALS = [];let APURLS = [];function dbOpen(){
  return new Promise((res,rej)=>{
    const r = indexedDB.open(typeof rqDbName === "function" ? rqDbName() : (TEST_MODE ? "raehyunQuestTestDB" : "raehyunQuestDB"), 1);
    r.onupgradeneeded = ()=>{ const db = r.result; if(!db.objectStoreNames.contains("appeals")) db.createObjectStore("appeals", {keyPath:"id", autoIncrement:true}); };
    r.onsuccess = ()=>res(r.result);
    r.onerror = ()=>rej(r.error);
  });
}async function dbAdd(rec){
  const db = await dbOpen();
  return new Promise((res,rej)=>{
    const tx = db.transaction("appeals","readwrite");
    const q = tx.objectStore("appeals").add(rec);
    q.onsuccess = ()=>res(q.result); q.onerror = ()=>rej(q.error);
  });
}async function dbAll(){
  const db = await dbOpen();
  return new Promise((res,rej)=>{
    const tx = db.transaction("appeals","readonly");
    const q = tx.objectStore("appeals").getAll();
    q.onsuccess = ()=>res(q.result || []); q.onerror = ()=>rej(q.error);
  });
}async function dbPut(rec){
  const db = await dbOpen();
  return new Promise((res,rej)=>{
    const tx = db.transaction("appeals","readwrite");
    const q = tx.objectStore("appeals").put(rec);
    q.onsuccess = ()=>res(true); q.onerror = ()=>rej(q.error);
  });
}async function loadAppeals(){
  try{ APPEALS = await dbAll(); }catch(e){ console.warn("항의함 읽기 실패", e); APPEALS = []; }
  APPEALS.sort((a,b)=>(b.at||0)-(a.at||0));
  updateBadge();
}function updateBadge(){ /* v3: 항의 확인은 엄마 다이어리에서 — 아이 화면엔 배지 없음 */ }
async function saveAppeal(){
  const w = SPK.word;
  const rec = {
    word: w.w, pos: w.p || "", def: w.d || "", heard: SPK.heard || "",
    at: Date.now(), status: "pending", blob: SPK.blob || null,
    srError: SPK.srError || "", grade: SPK.grade ? {hits:SPK.grade.hits, need:SPK.grade.need, kws:SPK.grade.kws} : null
  };
  try{ await dbAdd(rec); }
  catch(e){ console.warn("항의 저장 실패", e); toast("항의를 저장하지 못했어요"); }
  /* 녹음은 이 기기에만 두고, 무엇을 말했는지·뜻·시각만 엄마 다이어리로 보냅니다 */
  try{
    S.appeals = S.appeals || [];
    S.appeals.unshift({id:"a" + Date.now().toString(36) + uid(), at:Date.now(), word:w.w,
      pos:w.p||"", def:w.d||"", heard:SPK.heard||"", status:"pending",
      grade:SPK.grade ? {hits:SPK.grade.hits, need:SPK.grade.need} : null});
    if(S.appeals.length > 40) S.appeals.length = 40;
    save();
  }catch(e){}
  await loadAppeals();
  SPK.phase = "appealed"; renderSpeak();
}
