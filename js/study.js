"use strict";
/* 래현 퀘스트 — js/study.js · 소리·효과 · 음성(TTS) · 단어 목록 · 집중 학습(배틀 무대·스톱워치·Pathways/Reading Planet·타자 도전) · 목록 시트 */

/* ── 소리·효과 ───────────────────────── */
let AC = null;function chime(good){
  if(!SOUND) return;
  try{
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    const t = AC.currentTime;
    const notes = good ? [660, 880, 1180] : [420, 330];
    notes.forEach((f,i)=>{
      const o = AC.createOscillator(), g = AC.createGain();
      o.type = "sine"; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t + i*0.075);
      g.gain.exponentialRampToValueAtTime(0.10, t + i*0.075 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + i*0.075 + 0.22);
      o.connect(g); g.connect(AC.destination);
      o.start(t + i*0.075); o.stop(t + i*0.075 + 0.25);
    });
  }catch(e){}
}/* ⌨️ v3.6.39 — 타자 연습 전용 효과음 (외부 파일 없이 Web Audio · SOUND 음소거 설정을 따름 · try-catch 안전) */
function tpAudio(){
  if(!SOUND) return null;
  try{
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    if(AC.state === "suspended" && AC.resume){ try{ AC.resume(); }catch(e){} }
    return AC;
  }catch(e){ return null; }
}function tpTone(ac, f, t0, dur, type, vol, slideTo){
  try{
    var o = ac.createOscillator(), g = ac.createGain();
    o.type = type || "square";
    o.frequency.setValueAtTime(f, t0);
    if(slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.08, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(ac.destination);
    o.start(t0); o.stop(t0 + dur + 0.02);
  }catch(e){}
}/* 정답 — 아케이드 코인/레벨업 띠리링♪ (v3.6.40: 더 크고 화려하게 · 4음 아르페지오 + 반짝임 + 콤보 화음 보너스) */
function tpSndGood(combo){
  var ac = tpAudio(); if(!ac) return;
  try{
    var t = ac.currentTime;
    var c = Math.max(0, (Number(combo) || 1) - 1);
    var up = 1 + Math.min(8, c) * 0.06;                      /* 1연속 1.00 → 9연속 이상 1.48배 */
    /* 띠리링~✨ 4음 아르페지오 (C6→E6→G6→C7) */
    tpTone(ac, 1046.50 * up, t, 0.09, "square", 0.11);
    tpTone(ac, 1318.51 * up, t + 0.055, 0.11, "square", 0.115);
    tpTone(ac, 1567.98 * up, t + 0.11, 0.13, "square", 0.12);
    tpTone(ac, 2093.00 * up, t + 0.17, 0.34, "square", 0.13);
    /* 반짝이는 윗배음 (반짝반짝) */
    tpTone(ac, 2093.00 * up, t + 0.17, 0.30, "sine", 0.085);
    tpTone(ac, 3135.96 * up, t + 0.24, 0.28, "sine", 0.06);
    tpTone(ac, 4186.01 * up, t + 0.30, 0.22, "sine", 0.045);
    /* 3연속 이상 — 한층 더 화려한 화음 보너스 (반짝 팡!) */
    if(c >= 2){
      [1046.50, 1318.51, 1567.98, 2093.00, 2637.02].forEach(function(f){
        tpTone(ac, f * up, t + 0.34, 0.42, "triangle", 0.09);
      });
      tpTone(ac, 4186.01 * up, t + 0.34, 0.36, "sine", 0.06);
    }
  }catch(e){}
}/* v3.6.40 — 자판 "타닥" 클릭음 (성공음보다 작게 · 피치 0.94~1.08 랜덤 · 톤+노이즈 합성 · 외부 파일 0) */
function tpSndKey(){
  var ac = tpAudio(); if(!ac) return false;
  try{
    var p = 0.94 + Math.random() * 0.14;                     /* 0.94 ~ 1.08 배 랜덤 변주 */
    TP.keyPitch = Math.round(p * 1000) / 1000;
    var t = ac.currentTime;
    /* 타 — 짧고 맑은 틱 */
    tpTone(ac, 1720 * p, t, 0.022, "triangle", 0.032, 860 * p);
    /* 닥 — 낮고 둥근 손맛 */
    tpTone(ac, 330 * p, t + 0.006, 0.04, "sine", 0.038, 150 * p);
    /* 공기 찰칵 소리 — 실제 기계식 키보드 느낌 (브라우저가 지원할 때만) */
    if(ac.createBufferSource && ac.createBuffer && ac.createBiquadFilter && ac.sampleRate){
      var len = Math.max(1, Math.floor(ac.sampleRate * 0.018));
      var buf = ac.createBuffer(1, len, ac.sampleRate);
      var data = buf.getChannelData(0);
      for(var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      var src = ac.createBufferSource(); src.buffer = buf;
      var bp = ac.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 2500 * p; bp.Q.value = 1.1;
      var g = ac.createGain(); g.gain.setValueAtTime(0.05, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.024);
      src.connect(bp); bp.connect(g); g.connect(ac.destination);
      src.start(t); src.stop(t + 0.03);
    }
    return true;
  }catch(e){ return false; }
}var TP_KEY_DEB_MS = 30;   /* input 과 compositionupdate 가 같은 키에 겹쳐 두 번 울리지 않게 25~35ms 디바운스 */function tpKeySnd(){
  if(!SOUND) return false;
  var now = Date.now();
  if(now - (Number(TP.lastKeySnd) || 0) < TP_KEY_DEB_MS) return false;
  TP.lastKeySnd = now;
  return tpSndKey();
}/* 오답 — 가볍고 둥근 "띡~" */
function tpSndBad(){
  var ac = tpAudio(); if(!ac) return;
  try{
    var t = ac.currentTime;
    tpTone(ac, 310, t, 0.12, "triangle", 0.09, 210);
  }catch(e){}
}/* 10문제 완주 — 더 웅장한 게임 팡파레 (v3.6.40) */
function tpSndWin(){
  var ac = tpAudio(); if(!ac) return;
  try{
    var t = ac.currentTime;
    var seq = [[523.25, 0.00], [659.25, 0.09], [783.99, 0.18], [1046.50, 0.27], [1318.51, 0.38], [1567.98, 0.50], [2093.00, 0.64]];
    seq.forEach(function(n){ tpTone(ac, n[0], t + n[1], 0.19, "square", 0.10); });
    seq.forEach(function(n){ tpTone(ac, n[0], t + n[1], 0.17, "triangle", 0.07); });
    [523.25, 659.25, 783.99, 1046.50, 1318.51].forEach(function(f){ tpTone(ac, f, t + 0.86, 0.65, "triangle", 0.10); });
    tpTone(ac, 2093.00, t + 0.86, 0.55, "sine", 0.07);
    tpTone(ac, 2637.02, t + 0.96, 0.45, "sine", 0.05);
  }catch(e){}
}/* 🧭 v3.6.113 — 타자 360° 디펜스: 우주선 레이저 "츄웅!" · 폭발 "쿵!" · 반격 피격 "찌직!" */
function tpSndLaser(boss, crit){
  var ac = tpAudio(); if(!ac) return;
  try{
    var t = ac.currentTime;
    tpTone(ac, 2400, t, 0.14, "sawtooth", 0.075, 380);        /* 츄-웅 (내려가는 레이저) */
    tpTone(ac, 3200, t, 0.09, "square", 0.045, 1100);
    tpTone(ac, 880, t + 0.02, 0.12, "triangle", 0.05, 220);
    if(crit) tpTone(ac, 1760, t + 0.06, 0.10, "square", 0.05, 2640);
    if(boss){
      tpTone(ac, 160, t + 0.08, 0.55, "triangle", 0.16, 42);   /* 보스 대폭발 — 낮게 깔리는 쿵 */
      tpTone(ac, 90, t + 0.10, 0.65, "sawtooth", 0.10, 34);
      tpTone(ac, 2637, t + 0.16, 0.35, "sine", 0.06);
      tpTone(ac, 3520, t + 0.24, 0.30, "sine", 0.05);
    }
  }catch(e){}
}
function tpSndCounter(){
  var ac = tpAudio(); if(!ac) return;
  try{
    var t = ac.currentTime;
    tpTone(ac, 620, t, 0.16, "sawtooth", 0.07, 140);
    tpTone(ac, 180, t + 0.05, 0.18, "square", 0.06, 70);
  }catch(e){}
}/* ⚔️ v3.6.122 — "무찌르러 가자!" 버튼 소리 — 짧고 힘찬 상승 3음 + 반짝 (배너 버튼을 누르거나 6초 자동 시작 때) */
function tpSndStageGo(){
  var ac = tpAudio(); if(!ac) return;
  try{
    var t = ac.currentTime;
    tpTone(ac, 523.25, t, 0.09, "square", 0.10);
    tpTone(ac, 783.99, t + 0.06, 0.10, "square", 0.11);
    tpTone(ac, 1046.50, t + 0.12, 0.16, "square", 0.12);
    tpTone(ac, 1567.98, t + 0.18, 0.20, "triangle", 0.075);
    tpTone(ac, 2093.00, t + 0.18, 0.18, "sine", 0.055);
    tpTone(ac, 1318.51, t + 0.25, 0.22, "triangle", 0.055);
  }catch(e){}
}/* 🀄 한자 도전 — 맑고 깔끔한 풍경·종소리 (5음계 딩-동♪) */
function hanjaSndGood(){
  var ac = tpAudio(); if(!ac) return;
  try{
    var t = ac.currentTime;
    tpTone(ac, 659.25, t, 0.45, "sine", 0.085);           /* E5 딩 */
    tpTone(ac, 1318.51, t, 0.30, "sine", 0.025);          /* 반짝이는 배음 */
    tpTone(ac, 880.00, t + 0.16, 0.55, "sine", 0.08);     /* A5 동♪ */
    tpTone(ac, 1760.00, t + 0.16, 0.35, "sine", 0.02);
  }catch(e){}
}function hanjaSndBad(){
  var ac = tpAudio(); if(!ac) return;
  try{
    var t = ac.currentTime;
    tpTone(ac, 392.00, t, 0.20, "sine", 0.08, 329.63);    /* 낮은 종 한 번 (G4→E4) */
  }catch(e){}
}function hanjaSndWin(){
  var ac = tpAudio(); if(!ac) return;
  try{
    var t = ac.currentTime;
    var pent = [523.25, 587.33, 659.25, 783.99, 880.00, 1046.50];   /* 도레미솔라도 풍경 */
    pent.forEach(function(f, i){
      tpTone(ac, f, t + i * 0.13, 0.55, "sine", 0.075);
      tpTone(ac, f * 2, t + i * 0.13, 0.32, "sine", 0.02);
    });
  }catch(e){}
}/* 📘 영어 (RP·Pathways) — 밝고 통통 튀는 팝 징글 (도-미-솔♪) */
function enSndGood(){
  var ac = tpAudio(); if(!ac) return;
  try{
    var t = ac.currentTime;
    [523.25, 659.25, 783.99].forEach(function(f, i){       /* 도-미-솔 팝 */
      tpTone(ac, f, t + i * 0.055, 0.14, "triangle", 0.10);
      tpTone(ac, f * 2, t + i * 0.055, 0.08, "square", 0.02);
    });
    tpTone(ac, 1046.50, t + 0.17, 0.20, "triangle", 0.09);  /* 도' 톡 */
  }catch(e){}
}function enSndBad(){
  var ac = tpAudio(); if(!ac) return;
  try{
    var t = ac.currentTime;
    tpTone(ac, 392.00, t, 0.11, "triangle", 0.09);          /* 솔 */
    tpTone(ac, 329.63, t + 0.09, 0.16, "triangle", 0.085);  /* 미 (통통 내려옴) */
  }catch(e){}
}function enSndWin(){
  var ac = tpAudio(); if(!ac) return;
  try{
    var t = ac.currentTime;
    var seq = [[523.25, 0.00], [659.25, 0.10], [783.99, 0.20], [1046.50, 0.30], [783.99, 0.44], [1046.50, 0.54]];
    seq.forEach(function(n){ tpTone(ac, n[0], t + n[1], 0.15, "triangle", 0.095); });
    [523.25, 659.25, 783.99, 1046.50].forEach(function(f){ tpTone(ac, f, t + 0.68, 0.5, "triangle", 0.06); });
  }catch(e){}
}
/* ⚔️🔊 v3.6.95 — 전체 전투 효과음 모듈 (Web Audio 합성 · 외부 파일 0 · 즉시 재생)
   · bsSndHit(crit, combo): 정답/공격 — 경쾌한 슬래시 + 타격음 (크리티컬·콤보일수록 더 밝고 찰지게)
   · bsSndHurt(): 몬스터 반격/오답 — 낮고 묵직한 피격·덜컹
   · bsSndClear(): 몬스터 처치 · 스테이지 클리어 · 승리 — 시원한 RPG 팡파르
   · bsSndAwaken(step): 한자 봉인 해제 수련장 기운 1→2→3 각성 — 단계별 상승 화음/종소리 (3단계 맑은 피날레 차임)
   · 첫 사용자 제스처에서 AudioContext.resume() · SOUND(S.sound · localStorage) 와 연동 — 끄면 조용 */
var SFX = {noise:null, lastHitAt:0};
function sfxCtx(){
  if(typeof SOUND !== "undefined" && !SOUND) return null;
  try{
    var Ctor = window.AudioContext || window.webkitAudioContext; if(!Ctor) return null;
    if(!AC) AC = new Ctor();
    if(AC.state === "suspended" && AC.resume){ try{ AC.resume(); }catch(e){} }
    return AC;
  }catch(e){ return null; }
}
function sfxUnlock(){
  try{
    if(typeof SOUND !== "undefined" && !SOUND) return;
    var Ctor = window.AudioContext || window.webkitAudioContext; if(!Ctor) return;
    if(!AC) AC = new Ctor();
    if(AC && AC.state === "suspended" && AC.resume){ try{ AC.resume(); }catch(e){} }
  }catch(e){}
}
(function(){
  try{
    ["pointerdown","touchstart","mousedown","keydown"].forEach(function(ev){
      document.addEventListener(ev, sfxUnlock, {passive:true});
    });
  }catch(e){}
})();
function sfxNoiseBuf(ac){
  try{
    if(SFX.noise && SFX.noise.sampleRate === ac.sampleRate) return SFX.noise;
    var len = Math.max(1, Math.floor(ac.sampleRate * 0.6));
    var buf = ac.createBuffer(1, len, ac.sampleRate);
    var d = buf.getChannelData(0);
    for(var i=0;i<len;i++) d[i] = Math.random() * 2 - 1;
    SFX.noise = buf; return buf;
  }catch(e){ return null; }
}
function sfxNoise(ac, t0, dur, vol, f0, f1, q){
  try{
    var buf = sfxNoiseBuf(ac); if(!buf || !ac.createBufferSource) return;
    var src = ac.createBufferSource(); src.buffer = buf;
    var flt = ac.createBiquadFilter(); flt.type = "bandpass"; flt.Q.value = q || 1.1;
    flt.frequency.setValueAtTime(Math.max(40, f0), t0);
    if(f1 && f1 !== f0) flt.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t0 + dur);
    var g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(flt); flt.connect(g); g.connect(ac.destination);
    src.start(t0, Math.random() * 0.2); src.stop(t0 + dur + 0.02);
  }catch(e){}
}
function bsSndHit(crit, combo){
  var ac = sfxCtx(); if(!ac) return;
  try{
    var now = (window.performance && performance.now) ? performance.now() : Date.now();
    if(now - SFX.lastHitAt < 60) return;      /* 한 번의 클릭에 렌더가 겹쳐 두 번 울리지 않게 */
    SFX.lastHitAt = now;
    var t = ac.currentTime;
    var c = Math.max(0, Math.min(8, (Number(combo) || 1) - 1));
    var up = 1 + c * 0.035 + (crit ? 0.05 : 0);
    /* ① 경쾌한 슬래시 — 공기를 가르는 노이즈 스윕 */
    sfxNoise(ac, t, crit ? 0.19 : 0.15, crit ? 0.15 : 0.11, 4600 * up, 1300 * up, 1.0);
    /* ② 번쩍 — 칼날이 빛나는 금속성 글라이드 */
    tpTone(ac, 2300 * up, t + 0.005, 0.09, "triangle", crit ? 0.06 : 0.045, 1050 * up);
    /* ③ 탁! — 묵직한 타격 바디 */
    tpTone(ac, 170, t + 0.045, 0.16, "sine", crit ? 0.2 : 0.15, 52);
    tpTone(ac, 340, t + 0.045, 0.07, "triangle", crit ? 0.09 : 0.06, 120);
    sfxNoise(ac, t + 0.042, 0.07, crit ? 0.09 : 0.06, 900, 220, 0.9);
    if(crit){
      /* ④ 크리티컬 — 쨍한 금속 핑 + 반짝이는 화음 */
      [1760, 2637, 3520].forEach(function(f, i){
        tpTone(ac, f * up, t + 0.06 + i * 0.025, 0.34, "sine", 0.055 - i * 0.012);
      });
      tpTone(ac, 1046.5 * up, t + 0.02, 0.08, "square", 0.045);
      tpTone(ac, 1568 * up, t + 0.07, 0.1, "square", 0.04);
      tpTone(ac, 2093 * up, t + 0.12, 0.16, "triangle", 0.05);
    } else if((Number(combo) || 0) >= 2){
      tpTone(ac, 1318.5 * up, t + 0.07, 0.1, "triangle", 0.04);
      tpTone(ac, 1760 * up, t + 0.11, 0.14, "triangle", 0.04);
    }
  }catch(e){}
}
function bsSndHurt(){
  var ac = sfxCtx(); if(!ac) return;
  try{
    var t = ac.currentTime;
    /* 낮고 묵직한 덜컹 — 몬스터 반격/오답 피격 */
    tpTone(ac, 120, t, 0.26, "sine", 0.2, 42);
    tpTone(ac, 82, t, 0.22, "square", 0.065, 48);
    tpTone(ac, 190, t + 0.03, 0.12, "triangle", 0.075, 90);
    sfxNoise(ac, t, 0.12, 0.1, 520, 160, 0.8);
    sfxNoise(ac, t + 0.07, 0.09, 0.06, 260, 120, 1.3);
    tpTone(ac, 330, t + 0.05, 0.16, "triangle", 0.055, 220);
  }catch(e){}
}
function bsSndClear(){
  var ac = sfxCtx(); if(!ac) return;
  try{
    var t = ac.currentTime;
    /* 시원한 RPG 스테이지 클리어 팡파르 — 도-미-솔-도 상승 + 화려한 종결 화음 */
    var seq = [[523.25, 0], [659.25, 0.085], [783.99, 0.17], [1046.50, 0.255], [1318.51, 0.35]];
    seq.forEach(function(n, i){
      tpTone(ac, n[0], t + n[1], 0.22, "square", 0.075 + i * 0.006);
      tpTone(ac, n[0], t + n[1], 0.2, "triangle", 0.065);
      tpTone(ac, n[0] * 2, t + n[1], 0.12, "sine", 0.03);
    });
    [523.25, 659.25, 783.99, 1046.50, 1318.51, 1567.98].forEach(function(f){
      tpTone(ac, f, t + 0.46, 0.8, "triangle", 0.065);
      tpTone(ac, f * 2, t + 0.46, 0.5, "sine", 0.022);
    });
    tpTone(ac, 2093, t + 0.52, 0.5, "sine", 0.05);
    tpTone(ac, 3135.96, t + 0.6, 0.36, "sine", 0.035);
    tpTone(ac, 84, t + 0.46, 0.34, "sine", 0.16, 46);     /* 팀파니 바닥 */
    sfxNoise(ac, t + 0.48, 0.28, 0.045, 5200, 2200, 0.9);   /* 반짝 여운 */
  }catch(e){}
}
function bsSndAwaken(step){
  var ac = sfxCtx(); if(!ac) return;
  try{
    step = Math.max(1, Math.min(3, Number(step) || 1));
    var t = ac.currentTime;
    if(step === 1){
      /* 0→1 비취: 맑은 두 음 종소리 */
      tpTone(ac, 659.25, t, 0.5, "sine", 0.085); tpTone(ac, 1318.51, t, 0.3, "sine", 0.03);
      tpTone(ac, 880.0, t + 0.11, 0.55, "sine", 0.08); tpTone(ac, 1760.0, t + 0.11, 0.32, "sine", 0.028);
      sfxNoise(ac, t, 0.2, 0.035, 5200, 3000, 1.2);
    } else if(step === 2){
      /* 1→2 청록+금빛: 세 음 상승 화음 + 반짝 */
      [659.25, 830.61, 987.77].forEach(function(f, i){
        tpTone(ac, f, t + i * 0.085, 0.45, "sine", 0.085);
        tpTone(ac, f * 2, t + i * 0.085, 0.26, "sine", 0.03);
        tpTone(ac, f, t + i * 0.085, 0.22, "triangle", 0.045);
      });
      tpTone(ac, 1318.51, t + 0.26, 0.5, "sine", 0.05);
      sfxNoise(ac, t + 0.02, 0.26, 0.045, 5600, 3000, 1.1);
    } else {
      /* 2→3 봉인 해제: 상승 아르페지오 + 맑은 피날레 차임 + 낮은 울림 */
      var upn = [523.25, 659.25, 783.99, 1046.50, 1318.51, 1567.98, 2093.0];
      upn.forEach(function(f, i){
        tpTone(ac, f, t + i * 0.06, 0.42, "triangle", 0.07);
        tpTone(ac, f, t + i * 0.06, 0.3, "sine", 0.075);
        tpTone(ac, f * 2, t + i * 0.06, 0.2, "sine", 0.025);
      });
      [1046.50, 1318.51, 1567.98, 2093.0, 2637.02].forEach(function(f){
        tpTone(ac, f, t + 0.46, 1.0, "sine", 0.06);
        tpTone(ac, f * 1.5, t + 0.46, 0.55, "sine", 0.02);
      });
      tpTone(ac, 3135.96, t + 0.56, 0.62, "sine", 0.045);
      tpTone(ac, 4186.01, t + 0.68, 0.5, "sine", 0.03);
      tpTone(ac, 130.81, t + 0.46, 0.42, "sine", 0.15, 65.41);
      sfxNoise(ac, t + 0.44, 0.34, 0.05, 6000, 2600, 1.0);
    }
  }catch(e){}
}
/* 🚀🔊 v3.6.103 — 로비 우주선 이륙·비행 "슈웅~!" (짧은 이륙 점화 + 상승 휘익 + 착륙 톡 · SOUND 끄면 무음)
   · short=true → reduced-motion용 짧은 점화 반짝 소리만 */
function bsSndTakeoff(short){
  var ac = sfxCtx(); if(!ac) return;
  try{
    var t = ac.currentTime;
    /* ① 점화 — 낮게 부풀어 오르는 추진 굉음 + 주변 공기 흔들림 */
    tpTone(ac, 62, t, 0.34, "sine", 0.2, 128);
    tpTone(ac, 124, t + 0.02, 0.26, "triangle", 0.065, 210);
    sfxNoise(ac, t, 0.30, 0.12, 260, 900, 0.8);
    if(short) return;
    /* ② 상승 "슈웅~!" — 밴드패스 노이즈가 위로 휘익 솟구쳤다가 멀어짐 */
    sfxNoise(ac, t + 0.26, 0.62, 0.16, 520, 2600, 1.4);
    sfxNoise(ac, t + 0.52, 0.66, 0.10, 2400, 700, 0.9);
    tpTone(ac, 190, t + 0.24, 0.5, "sawtooth", 0.042, 620);
    tpTone(ac, 330, t + 0.42, 0.42, "triangle", 0.048, 990);
    /* ③ 비행 반짝 — 높은 사인 핑 + 잔광 */
    tpTone(ac, 1568, t + 0.72, 0.32, "sine", 0.04);
    tpTone(ac, 2093, t + 0.84, 0.4, "sine", 0.036);
    tpTone(ac, 2637, t + 0.98, 0.36, "sine", 0.028);
    sfxNoise(ac, t + 1.0, 0.5, 0.045, 4200, 2200, 1.2);
    /* ④ 감속·착륙 — 부드러운 하강 바람 + 톡 */
    sfxNoise(ac, t + 2.2, 0.5, 0.065, 1200, 380, 0.9);
    tpTone(ac, 150, t + 2.82, 0.2, "sine", 0.15, 58);
    tpTone(ac, 72, t + 2.82, 0.24, "sine", 0.11, 44);
    sfxNoise(ac, t + 2.82, 0.08, 0.065, 700, 240, 0.9);
    tpTone(ac, 1318.5, t + 2.90, 0.3, "sine", 0.028);
  }catch(e){}
}
/* ── 음성(TTS) ───────────────────────── */
let voices = [];function loadVoices(){ try{ voices = window.speechSynthesis ? speechSynthesis.getVoices() : []; }catch(e){ voices = []; } }if(window.speechSynthesis){ loadVoices(); try{ speechSynthesis.onvoiceschanged = loadVoices; }catch(e){} }
/* 🗣️ v3.6.81 — 💎 상점 목소리 고르기 — 기기 voice 목록에서 장착한 목소리(VOICE_PACKS)에 맞는 것을 고릅니다.
   · 이름에 "Google" 이 든 voice 를 우선(기기 품질) · 없으면 언어 맞는 아무거나 · voice 목록이 비어 있으면 u.lang 만 설정 */
function vNormLang(v){ return String((v && v.lang) || "").replace("_","-").toLowerCase(); }
function vNameHint(list, hints){
  if(!hints || !hints.length) return null;
  for(var i=0;i<hints.length;i++){
    var h = hints[i];
    for(var j=0;j<list.length;j++){ if(String(list[j].name || "").toLowerCase().indexOf(h) >= 0) return list[j]; }
  }
  return null;
}
function vGoogle(list){
  for(var i=0;i<list.length;i++){ if(String(list[i].name || "").toLowerCase().indexOf("google") >= 0) return list[i]; }
  return null;
}
function pickSpeakVoice(pack, lang){
  if(!voices || !voices.length) return null;
  var pre = String(lang || "en").slice(0,2).toLowerCase();
  var same = voices.filter(function(v){ return v && v.lang && vNormLang(v).indexOf(pre) === 0; });
  if(!same.length) return null;
  var exact = String(lang || "en-US").replace("_","-").toLowerCase();
  var exactPool = same.filter(function(v){ return vNormLang(v) === exact; });   /* 같은 언어(예: en-US) voice 우선 */
  if(!pack) return vGoogle(exactPool) || exactPool[0] || vGoogle(same) || same[0];   /* 기본 목소리: 같은 언어 중 Google 우선 */
  var want = String(pack.lang || "").replace("_","-").toLowerCase();
  var langPool = want ? same.filter(function(v){ return vNormLang(v) === want || vNormLang(v).indexOf(want + "-") === 0; }) : [];
  if(langPool.length){                                /* ① 장착 목소리 언어(en-GB 등) → 이름 힌트 → Google → 아무거나 */
    return vNameHint(langPool, pack.hints) || vGoogle(langPool) || langPool[0];
  }
  return vNameHint(same, pack.hints) || vGoogle(same) || same[0];   /* ② 그 언어 voice 가 없으면 같은 언어(en)에서 고름 */
}
/* 🎙️ v3.6.88 — 실제 사람 목소리 녹음 팩 (영어 단어 MP3 → <audio>, 없으면 speechSynthesis 폴백) */
var RQ_VOICE_AUDIO = null;
function voicePackOf(id){
  try{ if(typeof VOICE_PACKS !== "undefined") return VOICE_PACKS.filter(function(p){ return p.id === (id || "default"); })[0] || null; }catch(e){}
  return null;
}
function voiceSlugKey(text){ return String(text == null ? "" : text).toLowerCase().replace(/[^a-z0-9]/g, ""); }
function voiceMp3URL(text, pack){
  if(!pack || !pack.dir) return "";
  var k = voiceSlugKey(text);
  if(!k) return "";
  try{
    if(typeof VOICE_RECORDED !== "undefined" && Array.isArray(VOICE_RECORDED) && VOICE_RECORDED.indexOf(k) < 0) return "";
  }catch(e){ return ""; }
  return "assets/voices/" + pack.dir + "/" + k + ".mp3?v=" + ((typeof window !== "undefined" && window.__questVersion) || "3.6.122");
}
function voiceAudioStop(){
  try{ if(RQ_VOICE_AUDIO){ RQ_VOICE_AUDIO.pause(); RQ_VOICE_AUDIO = null; try{ if(typeof bgmDuck === "function") bgmDuck(false); }catch(e){} } }catch(e){}
}
/* 🎙️ v3.6.103 — 목소리 미리 듣기용 영어 문장 샘플 (assets/voices/{dir}/sample.mp3) · 문장은 data.js VOICE_SAMPLE_SENTENCE 하나로 정의
   · 녹음 팩(pack1/2/3)은 sample.mp3 재생, 실패(파일 오류·재생 차단)하면 speakTts(문장) 로 폴백 · 기본 팩(dir 없음)은 speakTts(문장) */
var RQ_TTS_DUCK_TOK = 0;
function voiceSampleSentence(){
  return (typeof VOICE_SAMPLE_SENTENCE !== "undefined" && VOICE_SAMPLE_SENTENCE) ? VOICE_SAMPLE_SENTENCE : "Hello, young hero! Are you ready for today's adventure? Let's learn English together!";
}
function voiceSampleURL(pack){
  if(!pack || !pack.dir) return "";
  return "assets/voices/" + pack.dir + "/sample.mp3?v=" + ((typeof window !== "undefined" && window.__questVersion) || "3.6.122");
}
function speakVoiceSample(pack, lang){
  var text = voiceSampleSentence();
  var L = lang || (pack && pack.lang) || "en-US";
  var url = voiceSampleURL(pack);
  var undoDuck = function(){ try{ if(typeof bgmDuck === "function") bgmDuck(false); }catch(e){} };
  if(url && typeof Audio === "function"){
    try{
      voiceAudioStop();
      try{ if(window.speechSynthesis && speechSynthesis.cancel) speechSynthesis.cancel(); }catch(e){}
      var a = new Audio(url);
      a.preload = "auto";
      RQ_VOICE_AUDIO = a;
      try{ if(typeof bgmDuck === "function") bgmDuck(true); }catch(e){}
      a.addEventListener("ended", undoDuck, {once:true});
      a.addEventListener("error", function(){
        if(RQ_VOICE_AUDIO === a) RQ_VOICE_AUDIO = null;
        undoDuck();
        try{ speakTts(text, L, pack.id); }catch(e){}
      }, {once:true});
      var pr = a.play();
      if(pr && typeof pr.catch === "function"){
        pr.catch(function(){
          if(RQ_VOICE_AUDIO === a){ RQ_VOICE_AUDIO = null; undoDuck(); try{ speakTts(text, L, pack.id); }catch(e){} }
        });
      }
      return true;
    }catch(e){}
  }
  undoDuck();
  try{ speakTts(text, L, (pack && pack.id) || "default"); }catch(e){}
  return false;
}
function speakMp3(text, pack, lang){
  /* 녹음 MP3 재생을 시작하면 true · 파일이 없거나 재생 실패면 false → 부른 쪽이 speechSynthesis 로 폴백 */
  var url = voiceMp3URL(text, pack);
  if(!url) return false;
  try{
    if(typeof Audio !== "function") return false;
    voiceAudioStop();
    try{ if(window.speechSynthesis) speechSynthesis.cancel(); }catch(e){}
    var a = new Audio(url);
    a.preload = "auto";
    RQ_VOICE_AUDIO = a;
    try{ if(typeof bgmDuck === "function") bgmDuck(true); }catch(e){}
    a.addEventListener("ended", function(){ try{ if(typeof bgmDuck === "function") bgmDuck(false); }catch(e){} }, { once:true });
    a.addEventListener("error", function(){
      if(RQ_VOICE_AUDIO === a) RQ_VOICE_AUDIO = null;
      try{ if(typeof bgmDuck === "function") bgmDuck(false); }catch(e){}
      try{ speakTts(text, lang || "en-US", pack.id); }catch(e){}
    }, { once:true });
    var pr = a.play();
    if(pr && typeof pr.catch === "function"){
      pr.catch(function(){
        if(RQ_VOICE_AUDIO === a){ RQ_VOICE_AUDIO = null; try{ if(typeof bgmDuck === "function") bgmDuck(false); }catch(e){} try{ speakTts(text, lang || "en-US", pack.id); }catch(e){} }
      });
    }
    return true;
  }catch(e){ return false; }
}
function speakTts(text, lang, wantId){
  if(!text) return;
  if(!("speechSynthesis" in window)){ toast("이 기기에서는 소리를 낼 수 없어요"); return; }
  try{
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const L = lang || "en-US";
    u.lang = L;
    const isKo = String(L).slice(0,2).toLowerCase() === "ko";
    if(isKo){
      /* 한자 훈음(ko-KR)은 v3.6.80 그대로 — 목소리 상점 설정은 영어에만 적용 */
      u.rate = (L === "ko-KR") ? 0.95 : 0.82;
      u.pitch = 1.05;
      const pre = (L||"en").slice(0,2);
      const v = voices.find(v=>v.lang && v.lang.replace("_","-").toLowerCase().startsWith(pre));
      if(v) u.voice = v;
    } else {
      const pack = voicePackOf(wantId || ((typeof S !== "undefined" && S && S.voiceId) ? S.voiceId : "default"));
      const paid = !!(pack && pack.id !== "default");
      u.rate = paid ? (Number(pack.rate) || 0.82) : 0.82;
      u.pitch = paid ? (Number(pack.pitch) || 1.05) : 1.05;
      const v = pickSpeakVoice(paid ? pack : null, L);
      if(v){ u.voice = v; u.lang = v.lang || L; }
      else if(paid && pack.lang) u.lang = pack.lang;
    }
    speechSynthesis.speak(u);
    try{
      if(typeof bgmDuck === "function"){       /* 🎵 v3.6.103 — 말소리 중에는 배경음을 살짝 낮췄다가 끝나면 복귀 */
        var duckTok = ++RQ_TTS_DUCK_TOK;
        bgmDuck(true);
        var un = function(){ if(duckTok === RQ_TTS_DUCK_TOK && typeof bgmDuck === "function") bgmDuck(false); };
        try{ u.addEventListener("end", un); u.addEventListener("error", un); }catch(e){}
        setTimeout(un, Math.min(15000, 1000 + String(text).length * 90));
      }
    }catch(e){}
  }catch(e){ console.warn("음성 오류", e); }
}
function speak(text, lang, voiceOverride){
  if(!text) return;
  const L = lang || "en-US";
  const isKo = String(L).slice(0,2).toLowerCase() === "ko";
  if(!isKo){
    /* 🎙️ v3.6.88 — 장착한 목소리 팩에 그 단어의 실제 녹음 MP3 가 있으면 <audio> 로 재생, 없으면 기존 TTS */
    const wantId = voiceOverride || ((typeof S !== "undefined" && S && S.voiceId) ? S.voiceId : "default");
    const pack = voicePackOf(wantId);
    if(pack && pack.dir && speakMp3(text, pack, L)) return;
    speakTts(text, L, wantId);
    return;
  }
  speakTts(text, L, voiceOverride);
}
/* ── 단어 목록 ──────────────────────── */
function blankEx(w, ex){
  if(!ex) return "";
  const src = String(ex), wl = String(w).toLowerCase(), low = src.toLowerCase();
  const idx = low.indexOf(wl);
  if(idx < 0) return src;
  let stop = idx + wl.length;
  while(stop < src.length && /[a-z]/i.test(src[stop])) stop++;
  return src.slice(0, idx) + "____" + src.slice(stop);
}function bookWords(book){ return S.words.filter(w=>w.book === book && !w.hidden); }   /* 👁️ 숨긴 묶음은 빼고 */function allBookWords(book){ return S.words.filter(w=>w.book === book); }function unitsOf(book){
  const out = [];
  bookWords(book).forEach(w=>{ if(w.unit && out.indexOf(w.unit) < 0) out.push(w.unit); });
  /* v3.6.10 — 유닛 칩을 번호 순서로 (Unit 03-1 → 03-2 → 04-1 → 04-2).
     번호가 없는 묶음은 뒤에 원래 순서 그대로 둡니다. */
  const key = function(u){
    const m = String(u || "").match(/unit\s*(\d+)(?:\s*-\s*(\d+))?/i);
    return m ? [parseInt(m[1], 10), parseInt(m[2] || "0", 10)] : null;
  };
  return out.map(function(u, i){ return {u:u, i:i, k:key(u)}; })
            .sort(function(a, b){
              if(a.k && b.k) return (a.k[0] - b.k[0]) || (a.k[1] - b.k[1]) || (a.i - b.i);
              if(a.k) return -1;
              if(b.k) return 1;
              return a.i - b.i;
            })
            .map(function(x){ return x.u; });
}
/* ── Pathways 도전 범위(단위 · A/B세트)와 바퀴 ─────────── */
function pathScope(){
  const units0 = unitsOf("pathways");
  let f = filters.pathways;                          /* "all" | UNIT 이름 */
  if(f !== "all" && units0.indexOf(f) < 0) f = "all";    /* 숨긴 묶음이면 전체로 */
  const set = filters.pathwaysSet || "all";          /* "all" | "A" | "B" */
  let base = bookWords("pathways");
  if(f !== "all") base = base.filter(w=>(w.unit || "") === f);
  let list = base;
  if(set === "A") list = base.slice(0,10);
  else if(set === "B") list = base.slice(10);
  const key = (f === "all" ? "ALL" : f) + "|" + set;
  const units = unitsOf("pathways");
  const scopeName = f !== "all" ? f : (units.length === 1 ? units[0] : "Pathways 전체");
  const label = scopeName + (set === "A" ? " · A세트" : set === "B" ? " · B세트" : "");
  return {base, list, key, set, f, label};
}function pathRound(key){
  if(!S.rounds) S.rounds = {pathways:{round:1, done:{}}};
  if(!S.rounds.pathways) S.rounds.pathways = {round:1, done:{}};
  const R = S.rounds.pathways;
  if(!R[key] || typeof R[key] !== "object") R[key] = {round:1, done:{}};
  if(typeof R[key].round !== "number" || R[key].round < 1) R[key].round = 1;
  if(!R[key].done || typeof R[key].done !== "object") R[key].done = {};
  return R[key];
}function roundDone(id, key){ return !!pathRound(key || pathScope().key).done[id]; }function roundMark(id, key){ pathRound(key || pathScope().key).done[id] = true; }function roundStat(){
  const sc = pathScope();
  const done = sc.list.filter(w=>roundDone(w.id, sc.key)).length;
  return {key:sc.key, sc, total:sc.list.length, done, left:Math.max(0, sc.list.length - done),
          round:pathRound(sc.key).round, all: sc.list.length > 0 && done >= sc.list.length};
}function roundCardHTML(){
  const st = roundStat();
  return '<div class="roundcard' + (st.all ? " done" : "") + '">'
    + '<div class="rc-top"><b>' + esc(st.sc.label) + ' 도전</b>'
      + '<button class="rc-sh" data-act="shuffleQueue" data-book="pathways">🔀 순서 섞기</button>'
      + '<span>' + st.round + '바퀴째</span></div>'
    + (st.all
        ? '<div class="rc-cele">🎉 한 바퀴 완주!</div>'
          + '<button class="btn primary wide" data-act="pathNextRound">🔄 다음 바퀴 시작 (' + st.total + '단어 다시 도전)</button>'
        : '<div class="rc-bar"><i style="width:' + pct(st.done, st.total) + '%"></i></div>'
          + '<div class="rc-line">이번 바퀴 <b>' + st.done + ' / ' + st.total + '</b> 완료 · 남은 <b>' + st.left + '</b>단어</div>')
    + '</div>';
}
/* ══════════ 집중 학습 화면 (v3.1 — 홈에서 바로 문제 카드) ══════════ */
const ST = {book:null, view:null, pin:null, q:0, curId:null};/* 👀 정답 보기(패스) — 정답을 본 단어는 이번 차례 포인트 없이 큐 맨 뒤로 (v3.4.2)
   다른 단어로 넘어가거나 다른 탭으로 옮기면 정답은 다시 가립니다. */
function stCurWord(id){
  if(ST.curId && ST.curId !== id) revealed.delete(ST.curId);
  ST.curId = id || null;
}function stClearCurWord(){
  if(ST.curId) revealed.delete(ST.curId);
  ST.curId = null;
}

/* ══════════ ⚔️ v3.6.82 — 진짜 RPG 몬스터 배틀 무대 (배틀 아레나 HUD) ══════════
   · 학습 퀴즈 화면(#study · #speak · #quiz) 위에 아군(장착 무기 · Lv · 콤보) vs 몬스터(HP · BOSS) 무대를 그립니다.
   · BATTLE_COMBO 는 화면 메모리 변수(저장 안 함) — 연속 정답이면 +1, 오답이면 0 으로 돌아갑니다.
   · 타격 연출은 BATTLE_PENDING 에 한 번만 담아 두고, 다음 렌더에서 한 번만 소비합니다(.hit / .hurt). */
var BATTLE_COMBO = 0;
var BATTLE_PENDING = null;
var BATTLE_MONS = {
  m1:{file:"mon_1.webp", name:"룬 골렘"},
  m2:{file:"mon_2.webp", name:"아케인 드래곤"},
  m3:{file:"mon_3.webp", name:"불사조 기사"}
};
/* ══════════ 👾 v3.6.113 — 괴물 풀 · 자동 교체 로테이션 · 보스급 출현 로직 · 미니 말풍선 대사 ══════════
   · 데이터: js/data-monsters.js (window.RQ_MONSTERS) — 4게임 완전 분리 풀 + 등장/사망 대사 240개
   · 기록: localStorage 경량 키 rq_moblog_v1 (테스트·구경 모드는 tkey 로 분리 · 서버 스키마 무변경 · 새벽 2시 하루 경계)
     { day:"YYYY-MM-DD", games:{ tp_ko:{dayRun,lastMobId,lastBossId}, tp_en:{...}, pathways:{...,round:{k,mobId,tier,dayRun,enterShown,deathShown}}, rp:{...} } }
   · 자동 교체: 한 판이 끝나고 새 판을 시작할 때 직전에 나온 괴물(lastMobId)과 다른 괴물을 뽑습니다.
   · 티어: 문항 수가 많거나(12+ / 20+) 오늘 2회차 이상 → 엘리트·👑보스 우선 · 3회차+ 또는 20문항+ → 보스 확정/높은 확률
           · 첫 도전·적은 문항 → 일반·엘리트 위주 (가끔 깜짝 보스!) · 보스는 이름표에 👑 BOSS 배지
   · 말풍선: #mobSay — 작은 반투명 미니 버블(pointer-events:none) · 2.4초 뒤 스르륵 fade-out · 화면·글씨 안 가림 */
var MOB_LOG_KEY = "rq_moblog_v1";
var MOB_SAY_MS = 2400;
var MOB_TIMER = 0;
function mobReg(){ return (typeof window !== "undefined" && window.RQ_MONSTERS) ? window.RQ_MONSTERS : null; }
function mobPool(game){
  var R = mobReg(); if(!R || !R.pools || !R.pools[game]) return [];
  return (R.pools[game].monsters || []).slice();
}
function mobById(game, id){
  var p = mobPool(game);
  for(var i = 0; i < p.length; i++){ if(p[i].id === id) return p[i]; }
  return null;
}
function mobLogLoad(){
  var k = (typeof tkey === "function") ? tkey(MOB_LOG_KEY) : MOB_LOG_KEY;
  var log = null;
  try{ log = JSON.parse(localStorage.getItem(k) || "null"); }catch(e){ log = null; }
  if(!log || typeof log !== "object") log = {};
  if(!log.games || typeof log.games !== "object") log.games = {};
  /* 🔄 v3.6.122 — 날짜(새벽 2시)로 초기화하지 않습니다. 엄마 다이어리 '🔄 완료 리셋'(goal.manualResetSeq·manualResetAt) 때만 처음으로.
     · log.rseq / log.rms = 마지막으로 본 리셋 횟수·시각 · log.tyRun = 한국어·영어 공용 타자 탄 완료 수 (탄 번호 = tyRun + 1)
     · 첫 적용(옛 기록에 rseq 없음)은 지금 기록을 이어받아 tyRun = max(tp_ko.dayRun, tp_en.dayRun) */
  var seq = (typeof manualResetSeq === "function") ? manualResetSeq() : 0;
  var rms = (typeof manualResetMs === "function") ? manualResetMs() : 0;
  /* 🎄 v3.6.125 — 다이어리 `🔄 오늘 기록 리셋`(goal.todayResetAt)도 함께 감시: log.rts = 마지막으로 본 todayResetAt(ms) */
  var rts = (typeof todayResetMs === "function") ? todayResetMs() : 0;
  if(log.rseq === undefined || log.rms === undefined || log.rts === undefined){
    /* 첫 적용(옛 기록) — 지금 기록을 이어받고 현재 리셋 값만 기억(불필요한 리셋 없음) */
    log.rseq = seq; log.rms = rms; log.rts = rts;
    if(typeof log.tyRun !== "number" || !isFinite(log.tyRun)){
      var mk = 0;
      ["tp_ko", "tp_en"].forEach(function(g){ if(log.games[g] && Number(log.games[g].dayRun) > mk) mk = Number(log.games[g].dayRun); });
      log.tyRun = mk;
    }
  }else if(Number(log.rseq) !== seq || Number(log.rms) !== rms || Number(log.rts) !== rts){
    /* 🔄 완료 리셋 또는 오늘 기록 리셋(둘 중 어느 쪽이든) → 탄 번호 1탄부터 다시 */
    log.games = {}; log.tyRun = 0; log.rseq = seq; log.rms = rms; log.rts = rts;
  }
  if(typeof log.tyRun !== "number" || !isFinite(log.tyRun) || log.tyRun < 0) log.tyRun = 0;
  return log;
}
function mobLogSave(log){
  var k = (typeof tkey === "function") ? tkey(MOB_LOG_KEY) : MOB_LOG_KEY;
  try{ localStorage.setItem(k, JSON.stringify(log)); }catch(e){}
}
function mobGameState(log, game){
  if(!log.games[game] || typeof log.games[game] !== "object") log.games[game] = {};
  var g = log.games[game];
  g.dayRun = Number(g.dayRun) || 0;
  if(typeof g.lastMobId !== "string") g.lastMobId = "";
  if(typeof g.lastBossId !== "string") g.lastBossId = "";
  return g;
}
/* 티어 확률 — boss = 👑보스 확률, elite = 엘리트 확률 (나머지 일반) */
function mobTierPlan(total, dayRun){
  total = Number(total) || 0; dayRun = Math.max(1, Number(dayRun) || 1);
  if(dayRun >= 3 && total >= 20) return {boss:1, elite:0};        /* 3회차+ 이고 20문항+ → 👑 보스 확정 */
  if(dayRun >= 3 || total >= 20) return {boss:0.85, elite:0.15};  /* 3회차+ 또는 20문항+ → 👑 보스 높은 확률 */
  if(dayRun >= 2 || total >= 12) return {boss:0.40, elite:0.55};  /* 2회차+ 또는 12문항+ → 엘리트·👑보스 우선 */
  return {boss:0.12, elite:0.33};                                 /* 첫 도전·적은 문항 → 일반·엘리트 위주 (가끔 깜짝 보스!) */
}
function mobPickTier(plan){
  var r = Math.random();
  if(r < plan.boss) return "boss";
  if(r < plan.boss + plan.elite) return "elite";
  return "normal";
}
function mobPickFromPool(game, tier, excludeId){
  var pool = mobPool(game); if(!pool.length) return null;
  var list = pool.filter(function(m){ return m.tier === tier && m.id !== excludeId; });
  if(!list.length) list = pool.filter(function(m){ return m.id !== excludeId; });
  if(!list.length) list = pool.slice();
  return list[Math.floor(Math.random() * list.length)];
}
function mobBeginRun(log, g, game, total){
  var dayRun = g.dayRun + 1; g.dayRun = dayRun;
  var tier = mobPickTier(mobTierPlan(total, dayRun));
  var mon = mobPickFromPool(game, tier, g.lastMobId) || mobPool(game)[0] || null;
  if(mon){ g.lastMobId = mon.id; }
  return {dayRun:dayRun, tier:tier, monster:mon};
}
/* Pathways · Reading Planet — 한 바퀴(라운드 key|round)마다 괴물 1마리 고정 · 새 바퀴면 자동 교체 */
function mobEnsureRound(game, key, roundNo, total){
  var log = mobLogLoad(), g = mobGameState(log, game);
  var want = String(key) + "|" + String(roundNo);
  var r = (g.round && typeof g.round === "object") ? g.round : null;
  if(r && r.k === want){
    var cur = mobById(game, r.mobId);
    if(cur) return {monster:cur, round:r, isNew:false, dayRun:Number(r.dayRun) || g.dayRun};
  }
  var run = mobBeginRun(log, g, game, total);
  var mon = run.monster;
  g.round = r = {k:want, mobId:mon ? mon.id : "", tier:mon ? mon.tier : "normal", dayRun:run.dayRun, enterShown:false, deathShown:false};
  mobLogSave(log);
  return {monster:mon, round:r, isNew:true, dayRun:run.dayRun};
}
/* 라운드에 한 번만 — enterShown / deathShown 플래그를 켜고 true 를 돌려줍니다 */
function mobRoundFlag(game, key, roundNo, flag){
  var log = mobLogLoad(), g = mobGameState(log, game);
  var r = (g.round && typeof g.round === "object") ? g.round : null;
  if(!r || r.k !== (String(key) + "|" + String(roundNo))) return false;
  if(r[flag]) return false;
  r[flag] = true; mobLogSave(log); return true;
}
function mobLine(game, kind){
  var R = mobReg(); var s = R && R.say && R.say[game];
  var arr = s && s[kind]; if(!arr || !arr.length) return "";
  return String(arr[Math.floor(Math.random() * arr.length)] || "");
}
function mobSayEl(){
  var el = document.getElementById("mobSay");
  if(!el){
    el = document.createElement("div"); el.id = "mobSay"; el.className = "mob-say";
    el.setAttribute("aria-hidden", "true");
    el.innerHTML = '<span class="mob-say-tx"></span>';
    (document.body || document.documentElement).appendChild(el);
  }
  return el;
}
function mobSayPlace(el, anchorSel, boss, opts){
  var vw = (typeof innerWidth === "number" && innerWidth) || 390;
  var vh = (typeof innerHeight === "number" && innerHeight) || 844;
  var ar = null;
  try{
    var a = anchorSel ? document.querySelector(anchorSel) : null;
    if(a){ var rc = a.getBoundingClientRect(); if(rc.width > 2 && rc.height > 2 && rc.bottom > 0 && rc.top < vh) ar = rc; }
  }catch(e){}
  var fixedTp = !!(ar && opts && opts.corner === "tr");
  el.classList.toggle("tp-fixed", fixedTp);
  if(fixedTp){
    var stEl = document.getElementById("study"), spEl = document.getElementById("tpSpace");
    el.classList.toggle("kb", !!(stEl && stEl.classList.contains("kb-open")));
    el.classList.toggle("tiny", !!(spEl && spEl.classList.contains("tp-tiny")));
    el.classList.toggle("wide", vw >= 600);
  }else{
    el.classList.remove("kb", "tiny", "wide");
  }
  el.style.left = "0px"; el.style.top = "0px";
  var bw = el.offsetWidth || 120, bh = el.offsetHeight || 30;
  var M = 6, x = -999, y = -999, ok = false;
  function fits(px, py){ return px >= M && px + bw <= vw - M && py >= M && py + bh <= vh - M; }
  if(fixedTp){
    /* 💬 v3.6.122 — 타자 우주 무대 말풍선은 늘 같은 한 자리: 상단 HUD 칩 바로 아래 · 무대 가로 가운데.
       (v3.6.114 의 모서리 6곳을 돌아다니던 자리를 하나로 고정) 이 자리(--tp-say-band)는 비워 두고 괴물은 그 아래에서 출발(tpLaneLayout)
       → 괴물·카드·우주선·HUD 를 가리지 않는다 · 사망 대사도 같은 자리 */
    var spF = document.getElementById("tpSpace");
    var srf = spF ? spF.getBoundingClientRect() : ar;
    var hudB = spF ? (Number(spF.getAttribute("data-hudb")) || 36) : 0;
    x = srf.left + (srf.width - bw) / 2;
    y = srf.top + hudB + 4;
    ok = fits(x, y);
  }else if(ar){
    var cy = ar.top + ar.height / 2 - bh / 2;
    var cs = [
      {x: ar.right + 5, y: cy},                                   /* 괴물 오른쪽 */
      {x: ar.left - bw - 5, y: cy},                               /* 괴물 왼쪽 */
      {x: ar.left + ar.width / 2 - bw / 2, y: ar.bottom + 3},     /* 괴물 아래 */
      {x: ar.left + ar.width / 2 - bw / 2, y: ar.top - bh - 5}    /* 괴물 위 */
    ];
    for(var i = 0; i < cs.length; i++){ if(fits(cs[i].x, cs[i].y)){ x = cs[i].x; y = cs[i].y; ok = true; break; } }
    if(!ok){ x = cs[0].x; y = cs[0].y; }
  }else{
    x = vw - bw - 8; y = 84;
  }
  x = Math.max(M, Math.min(vw - bw - M, x));
  y = Math.max(M, Math.min(vh - bh - M, y));
  el.style.left = Math.round(x) + "px";
  el.style.top = Math.round(y) + "px";
  el.classList.toggle("boss", !!boss);
}
function mobSay(game, kind, anchorSel, boss, opts){
  try{
    var txt = mobLine(game, kind); if(!txt) return false;
    var el = mobSayEl();
    var tx = el.querySelector(".mob-say-tx"); if(tx) tx.textContent = txt;
    el.classList.remove("on");
    mobSayPlace(el, anchorSel || "", boss, opts);
    void el.offsetWidth;
    el.classList.add("on");
    if(MOB_TIMER) clearTimeout(MOB_TIMER);
    MOB_TIMER = setTimeout(function(){ try{ el.classList.remove("on"); }catch(e){} MOB_TIMER = 0; }, MOB_SAY_MS);
    return true;
  }catch(e){ return false; }
}
/* ══════════ 🚀💬 v3.6.122 — 래현 호(우주선) 말풍선 대사 ══════════
   · 밝고 용감한 응원 한 마디 — 게임 시작(첫 괴물 · 보스 등장) · 5연속 콤보 · 피격(오답·패스·충돌) · 세트 클리어
   · 우주선 옆에 말꼬리 달린 버블(.tp-ssay · 우주선 바로 옆에 2초) · 괴물 말풍선(상단 고정)과 자리가 달라 겹치지 않음
   · 한 판 안에서 같은 대사 반복 0 (풀에서 아껴서 고름) · 영어 모드(tp_en)는 영어 대사 */
var SHIP_SAY_MS = 2000;
var SHIP_SAY_TIMER = 0;
var SHIP_SAY = {
  ko: {
    start: ["너희를 무찌르겠다!", "얘들아, 내가 지켜 줄게!", "래현 대장님, 출동할게요!", "이번엔 내가 이긴다!", "끝까지 하면 해낼 수 있어!"],
    boss:  ["보스가 나타났다! 겁먹지 마, 나만 믿어!", "큰 놈이 왔어! 같이 무찌르자!", "끝까지 하면 해낼 수 있어!", "래현 대장님, 나는 준비됐어!"],
    combo: ["우와, 5연속! 정말 멋지다!", "계속 가자! 우리가 이겨!", "한 문제씩, 끝까지 가 보자!", "래현이라면 할 수 있어!"],
    clear: ["해냈다! 끝까지 해낸 래현 호!", "정말 멋졌어! 우리가 이겼다!", "끝까지 하면 해낼 수 있어!", "다음 탄도 함께 가자!"],
    hurt:  ["괜찮아, 다시 하면 돼!", "천천히, 정확하게!", "한 문제씩 다시 가 보자!", "래현이라면 할 수 있어!", "다음엔 맞힐 수 있어!"]
  },
  en: {
    start: ["I will defeat you all!", "Leave it to me!", "I'll protect you, friends!", "This time, I win!", "Keep going to the end — you can do it!"],
    boss:  ["The boss is here! Don't be scared — trust me!", "A big one is here! Let's beat it together!", "You can do it if you go to the end!", "I'm ready, Captain Raehyun!"],
    combo: ["Five in a row! Amazing!", "Keep going! We're winning!", "One by one, to the end!", "You can do it, Raehyun!"],
    clear: ["We did it! You finished it all!", "That was awesome! We won!", "Keep going to the end — you can do it!", "Let's go to the next stage together!"],
    hurt:  ["It's okay! Try again!", "Slow and steady!", "One more time, one step at a time!", "You can do it, Raehyun!", "You'll get it next time!"]
  }
};
function tpShipSayLang(){ return (TP && TP.mode === "en") ? "en" : "ko"; }
function tpShipLine(kind){
  var L = SHIP_SAY[tpShipSayLang()] || SHIP_SAY.ko;
  var arr = (L[kind] || L.start || []).slice();
  if(!arr.length) return "";
  if(!TP.sayUsed || typeof TP.sayUsed !== "object") TP.sayUsed = {};
  var pool = arr.filter(function(s){ return !TP.sayUsed[s] && s !== TP.sayLast; });
  if(!pool.length) pool = arr.filter(function(s){ return s !== TP.sayLast; });
  if(!pool.length) pool = arr;
  var pick = pool[Math.floor(Math.random() * pool.length)];
  TP.sayUsed[pick] = 1; TP.sayLast = pick;
  return pick;
}
function tpShipSayEl(){
  var el = document.getElementById("tpShipSay");
  if(!el){
    el = document.createElement("div"); el.id = "tpShipSay"; el.className = "tp-ssay";
    el.setAttribute("aria-hidden", "true");
    el.innerHTML = '<span class="tp-ssay-tx"></span><i class="tp-ssay-tail" aria-hidden="true"></i>';
    (document.body || document.documentElement).appendChild(el);
  }
  return el;
}
function tpShipSayHide(){
  if(SHIP_SAY_TIMER){ clearTimeout(SHIP_SAY_TIMER); SHIP_SAY_TIMER = 0; }
  var el = document.getElementById("tpShipSay");
  if(el){ try{ el.classList.remove("on"); }catch(e){} }
}
function tpShipSayPlace(el){
  var sp = document.getElementById("tpSpace"); var ship = sp ? sp.querySelector(".tp-sship") : null;
  if(!sp || !ship) return false;
  var sr = sp.getBoundingClientRect(), sh = ship.getBoundingClientRect();
  if(sr.width < 40 || sh.width < 4) return false;
  var M = 4;
  var availR = (sr.right - M) - (sh.right + 8), availL = (sh.left - 8) - (sr.left + M);   /* 우주선 옆 빈 자리 */
  var side = (availR >= 70) ? "right" : (availL >= 70 ? "left" : ((availR >= availL) ? "right" : "left"));
  el.style.maxWidth = Math.round(Math.max(70, Math.min(280, side === "right" ? availR : availL))) + "px";   /* 무대 밖·우주선과 안 겹치게 폭을 빈 자리에 맞춤 */
  el.style.left = "0px"; el.style.top = "0px";
  el.classList.toggle("left", side === "left");
  var st = document.getElementById("study");
  el.classList.toggle("kb", !!(st && st.classList.contains("kb-open")));
  el.classList.toggle("tiny", sp.classList.contains("tp-tiny"));
  el.classList.toggle("wide", (window.innerWidth || 0) >= 600);
  var bw = el.offsetWidth || 120, bh = el.offsetHeight || 34;
  var y = Math.round(Math.max(sr.top + M, Math.min(sr.bottom - bh - M, sh.bottom - bh - 24)));   /* 우주선과 같은 높이 줄 · 이름표(래현 호) 위 */
  var x = (side === "right") ? (sh.right + 8) : (sh.left - bw - 8);
  x = Math.max(sr.left + M, Math.min(sr.right - bw - M, x));
  el.style.left = Math.round(x) + "px";
  el.style.top = y + "px";
  return true;
}
function tpShipSay(kind, force){
  try{
    var sp = document.getElementById("tpSpace"); if(!sp) return false;
    var el = tpShipSayEl();
    if(!force && el.classList.contains("on")) return false;      /* 이미 말하는 중이면 넘어감 (아껴서) */
    var txt = tpShipLine(kind); if(!txt) return false;
    var tx = el.querySelector(".tp-ssay-tx"); if(tx) tx.textContent = txt;
    el.classList.remove("on");
    if(!tpShipSayPlace(el)) return false;
    void el.offsetWidth;
    el.classList.add("on");
    if(SHIP_SAY_TIMER) clearTimeout(SHIP_SAY_TIMER);
    if(TP) TP.shipSayAt = Date.now();
    SHIP_SAY_TIMER = setTimeout(function(){ try{ el.classList.remove("on"); }catch(e){} SHIP_SAY_TIMER = 0; }, SHIP_SAY_MS);
    return true;
  }catch(e){ return false; }
}
/* 피격(오답·패스·충돌) 대사 — 6초에 한 번만 (매 문제마다 나오지 않게 아껴서) */
function tpShipHurtSay(){
  try{
    if(!TP || !TP.started || TP.done) return false;
    var now = Date.now();
    if(now - (TP.hurtSayAt || 0) < 6000) return false;
    if(tpShipSay("hurt")){ TP.hurtSayAt = now; return true; }
  }catch(e){}
  return false;
}
/* 게임 시작(첫 괴물) / 보스 등장 — 래현 호가 용기 한 마디 (260ms 뒤 · 괴물 말풍선과 자리가 달라 동시에 떠도 안 겹침) */
function tpShipStartSay(){
  try{ setTimeout(function(){ if(TP && TP.started && !TP.done && !TP.paused && TP.i === 0) tpShipSay(TP.raidKind === "boss" ? "boss" : "start", true); }, 260); }catch(e){}
}
/* 라운드 완료(마지막 문제 처치) 순간 — 사망 대사 한 번만 */
function mobRoundDeath(game, key, roundNo, total){
  try{
    if(!(Number(total) > 0)) return false;
    if(!mobRoundFlag(game, key, roundNo, "deathShown")) return false;
    var log = mobLogLoad(), g = mobGameState(log, game);
    var mon = g.round ? mobById(game, g.round.mobId) : null;
    var anchor = "#battleStage .bs-mon";
    if(!document.querySelector(anchor)) anchor = "";
    setTimeout(function(){ mobSay(game, "death", anchor, !!(mon && mon.tier === "boss")); }, 110);
    return true;
  }catch(e){ return false; }
}
function battleClear(){ BATTLE_COMBO = 0; BATTLE_PENDING = null; }
function battleHit(exp, crit, tag){
  exp = Math.max(0, Math.round(Number(exp) || 0));
  BATTLE_COMBO++;
  var isCrit = !!crit || BATTLE_COMBO >= 3 || exp >= 20;
  var tagTxt = tag ? String(tag) : "";   /* ✍️ v3.6.85 — 노힌트 크리티컬 전용 문구 (없으면 기존 CRITICAL/HIT) */
  BATTLE_PENDING = {kind:"hit", crit:isCrit, combo:BATTLE_COMBO, exp:exp, critTag:tagTxt,
                    main:(tagTxt ? tagTxt : (isCrit ? "💥 CRITICAL!" : "⚡ HIT!")) + (exp ? " +" + exp + " EXP" : "")};
  try{ bsSndHit(isCrit, BATTLE_COMBO); }catch(e){}      /* ⚔️🔊 v3.6.95 — 경쾌한 슬래시·타격음 (크리티컬·콤보일수록 밝고 강하게) */
}
function battleHurt(){
  BATTLE_COMBO = 0;
  BATTLE_PENDING = {kind:"hurt", combo:0, exp:0, main:"💢 몬스터 반격!"};
  try{ bsSndHurt(); }catch(e){}                         /* ⚔️🔊 v3.6.95 — 낮고 묵직한 피격·덜컹 */
}
function battleWeapon(){
  var pts = 0, lv = 1, w = null;
  try{ if(typeof walletPoints === "function") pts = walletPoints(); }catch(e){}
  try{ if(typeof weaponLvFor === "function") lv = weaponLvFor(pts); }catch(e){}
  try{ if(typeof equippedWeaponObj === "function") w = equippedWeaponObj(lv); }catch(e){}
  return {file:(w && w.file) || "w01.webp", name:(w && w.name) || "나무 막대", lv:lv};
}
function battlePickMonster(scene, boss, idx){
  if(boss) return "m3";
  if(scene === "rp") return "m1";
  if(scene === "path" || scene === "word") return "m2";
  if(scene === "hanja") return "m3";
  if(scene === "newhanja") return ["m1","m2","m3"][Math.abs(Number(idx) || 0) % 3];
  return "m3";
}
function battleBaseClass(el){
  if(el && el.id === "spkBattle") return "battle-stage speak-battle";
  if(el && el.id === "quizBattle") return "battle-stage quiz-battle";
  return "battle-stage";
}
/* ⌨️ v3.6.94 — 키보드 입력 화면 자동 포커스 도우미 (류류님: "원래부터 열면 키보드 열려있게 해주라" · "그게 늦게 인식돼서 잘 안되더라구" · "키보드 써서 하는 것들은 다 키보드 올린 채로")
   · 사용자 탭(클릭) 제스처 스택 안에서 **동기적으로** focus() 해야 모바일·태블릿에서 가상 키보드가 바로 올라옵니다.
   · setTimeout·Promise 뒤의 focus() 는 안드로이드 크롬·iOS 사파리에서 키보드로 이어지지 않습니다(그래서 예전 60ms 지연 포커스를 없앴습니다).
   · 입력칸이 잠깐 사라지는 순간(정답 표시·다음 문제 준비)에는 화면 밖 보관 입력칸(#kbKeeper)에 포커스를 붙들어
     키보드가 닫히지 않게 하고, 실제 입력칸이 다시 그려지면 그 칸으로 포커스를 옮깁니다. */
function kbFocus(el){
  if(!el) return false;
  try{ el.focus({preventScroll:true}); }
  catch(e){ try{ el.focus(); }catch(e2){} }
  try{ return document.activeElement === el; }catch(e){ return false; }
}function kbKeeper(){
  var k = document.getElementById("kbKeeper");
  if(!k){
    k = document.createElement("input");
    k.id = "kbKeeper"; k.type = "text"; k.className = "kb-keeper";
    k.setAttribute("aria-hidden", "true"); k.setAttribute("tabindex", "-1");
    k.setAttribute("autocomplete", "off"); k.setAttribute("autocorrect", "off");
    k.setAttribute("autocapitalize", "off"); k.setAttribute("spellcheck", "false");
    k.setAttribute("inputmode", "text");
    try{ k.addEventListener("input", function(){ try{ k.value = ""; }catch(e){} }); }catch(e){}
    (document.body || document.documentElement).appendChild(k);
  }
  return k;
}function kbHold(){ return kbFocus(kbKeeper()); }   /* 입력칸이 없는 잠깐 동안 키보드 유지 */
/* ⚔️ v3.6.87 — Reading Planet 「풀 배틀 RPG HUD」 아레나 마크업
   · 오른쪽 몬스터 말풍선 = 영어 뜻(w.d) + 🔊 sayDef · 왼쪽 장착 무기 말풍선 = 입력칸에 치는 말을 실시간 대답(rpBubbleSync)
   · 상점에서 산 배경(data-bg)과 회전 마법진(S.fx · .rp-arena-fx.lb-fx)을 아레나에 함께 달고 다님
   · HUD 줄: 💎 ×3 이벤트 칩 · Reading Planet · 단어 쓰기 · N글자 얇은 배지 · ⚡ 노힌트 +20 / +20 EXP */
function rpArenaInnerHTML(el, wd, scOpt, hp, boss, mon, wpn, hit, hurt, combo, pop, ver){
  var isRev = false; try{ isRev = revealed.has(wd.id); }catch(e){}
  var pin = (typeof ST !== "undefined" && ST.pin && ST.pin.id === wd.id) ? ST.pin : null;
  var hintUsed = (typeof rpHintUsed === "function") ? rpHintUsed(wd) : false;
  var ptsChip = hintUsed ? ('+' + rpPts() + ' EXP') : ('⚡ 노힌트 +' + rpPts());
  var nLen = String(wd.w || "").replace(/\s+/g, "").length;
  var allyTxt = "...";
  var allyCls = "rp-bub rp-bub-ally empty";
  if(pin && pin.ok){ allyTxt = String(wd.w || "") + "!"; allyCls = "rp-bub rp-bub-ally hit flash"; }
  else if(isRev){ allyTxt = String(wd.w || ""); allyCls = "rp-bub rp-bub-ally rev"; }
  var fxId = "star", fxObj = null, bgId = "altar", bgObj = null;
  try{ if(typeof equippedFxId === "function") fxId = equippedFxId(); if(typeof lobbyFxOf === "function") fxObj = lobbyFxOf(fxId); }catch(e){}
  try{ if(typeof equippedBgId === "function") bgId = equippedBgId(); if(typeof lobbyBgOf === "function") bgObj = lobbyBgOf(bgId); }catch(e){}
  var fxHtml = "";
  try{ if(fxObj && typeof fxLayerInnerHTML === "function") fxHtml = fxLayerInnerHTML(fxObj); }catch(e){}
  var fxSpiral = !!(fxObj && fxObj.spiral);   /* 🌀 v3.6.132 — 나선형 이펙트는 아레나에서 라이브 canvas/링으로 */
  /* ✨ v3.6.131 — 추가 장착 오라(#lobbyFxAura 와 같은 슬롯 · S.fxAura)도 아레나에 함께 */
  var auraId = "", auraObj = null, auraHtml = "";
  try{ if(typeof equippedFxAuraId === "function") auraId = equippedFxAuraId(); if(auraId && typeof lobbyFxAuraOf === "function") auraObj = lobbyFxAuraOf(auraId); }catch(e){}
  try{ if(auraObj && typeof fxLayerInnerHTML === "function") auraHtml = fxLayerInnerHTML(auraObj); }catch(e){}
  var bgFile = (bgObj && bgObj.file) || "bg_altar.webp";
  var evChip = "";
  try{ evChip = scOpt ? stWeekEventChip("rp", scOpt) : ""; }catch(e){}
  try{ el.dataset.efx = fxId; el.dataset.bg = bgId; }catch(e){}
  /* ✍️ v3.6.106 — 뜻 말풍선(.rp-bub-foe)을 아레나에서 뺐습니다: 컴팩트한 배틀 화면은 맨 위에만 두고,
     영어 뜻은 아레나 아래 넓은 네모 카드(#stBody .rp-defcard · .rp-defbig)에 큼직하게 보여 줍니다. */
  return ''
    + '<div class="rp-arena-bg" aria-hidden="true" style="background-image:url(\'assets/bg/' + esc(bgFile) + '?v=' + esc(ver) + '\')"></div>'
    + '<div class="rp-arena-fx lb-fx fd-' + esc(fxId) + ((fxObj && fxObj.style === "static") ? " fx-static" : "") + '"' + (fxSpiral ? ' data-spiral="' + esc(fxId) + '"' : '') + ' aria-hidden="true">' + fxHtml + '</div>'
    + (auraObj ? '<div class="rp-arena-fx lb-fx fx-aura-layer fd-' + esc(auraId) + '" aria-hidden="true">' + auraHtml + '</div>' : '')
    + '<div class="rp-hud">'
    +   '<span class="rp-hud-l">' + evChip + '</span>'
    +   '<span class="rpttl">Reading Planet · 단어 쓰기</span>'
    +   '<span class="rp-hud-r">'
    +     (isRev ? '' : '<span class="rplen" id="rpLen">' + nLen + '글자</span>')
    +     (isRev ? '' : '<span class="rppts' + (hintUsed ? '' : ' nohint') + '" id="rpPts">' + ptsChip + '</span>')
    +   '</span>'
    + '</div>'
    + '<div class="rp-stage">'
    +   '<div class="bs-ally rp-ally">'
    +     (combo >= 2 ? '<div class="bs-combo">🔥 ' + combo + ' COMBO!</div>' : '')
    +     '<div class="' + allyCls + '" id="rpAllyBub" aria-hidden="true"><span class="rp-bub-tx" id="rpAllyTx">' + esc(allyTxt) + '</span></div>'
    +     '<img class="bs-weapon" src="assets/weapons/' + esc(wpn.file) + '?v=' + esc(ver) + '" alt="' + esc(wpn.name) + '">'
    +     '<div class="bs-who"><b>래현</b><span class="bs-lv">Lv.' + esc(String(wpn.lv)) + '</span></div>'
    +   '</div>'
    +   '<div class="bs-mid"><span class="bs-vs" aria-hidden="true">⚔️</span>' + pop + '</div>'
    +   '<div class="bs-foe rp-foe">'
    +     '<img class="bs-mon" src="assets/monsters/' + esc(mon.file) + '?v=' + esc(ver) + '" alt="' + esc(mon.name) + '">'
    +     '<div class="bs-ftop">' + (boss ? '<span class="bs-boss">👑 BOSS</span>' : '') + '<span class="bs-mname">' + esc(mon.name) + '</span></div>'
    +     '<div class="bs-hpwrap">'
    +       '<div class="bs-hprow"><span class="bs-hplb">' + (boss ? "👑 BOSS HP" : "MONSTER HP") + '</span><span class="bs-hppct">' + hp + '%</span></div>'
    +       '<div class="bs-hp" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + hp + '"><i style="width:' + hp + '%"></i></div>'
    +     '</div>'
    +   '</div>'
    + '</div>';
}
/* ✍️ v3.6.87 — 내 무기 실시간 대답 말풍선: 입력칸(#rpin-*)에 치는 대로 "si..." → 정답과 같아지면 "silent" (정답 공격 순간 "silent!" 번쩍은 렌더에서) */
function rpBubbleSync(inp){
  try{
    var bub = document.getElementById("rpAllyBub");
    if(!bub) return;
    var tx = bub.querySelector(".rp-bub-tx");
    if(!tx) return;
    var v = String((inp && inp.value) || "").replace(/\s+/g, " ").trim();
    var out = "...";
    if(v){
      var id = (inp && inp.id && inp.id.indexOf("rpin-") === 0) ? inp.id.slice(5) : "";
      var w = (id && typeof S !== "undefined" && S && S.words) ? S.words.find(function(x){ return x.id === id; }) : null;
      var tgt = w ? String(w.w || "").replace(/\s+/g, " ").trim().toLowerCase() : "";
      var same = !!(tgt && v.toLowerCase() === tgt);
      out = '"' + (v.length > 24 ? v.slice(0, 24) + "…" : v) + (same ? '"' : '..."');
    }
    if(tx.textContent !== out) tx.textContent = out;
    bub.classList.toggle("empty", !v);
    bub.classList.toggle("typing", !!v);
  }catch(e){}
}
function battleStagePaint(el, o){
  if(!el) return;
  var base = battleBaseClass(el);
  if(!o){
    el.hidden = true; el.className = base; el.innerHTML = "";
    delete el.dataset.fx; delete el.dataset.scene; delete el.dataset.boss; delete el.dataset.efx; delete el.dataset.bg;
    el.setAttribute("aria-hidden", "true");
    return;
  }
  var total = Math.max(0, Math.round(Number(o.total) || 0));
  var done = Math.max(0, Math.round(Number(o.done) || 0));
  if(done > total) done = total;
  var rem = Math.max(0, total - done);
  var hp = total > 0 ? Math.max(0, Math.min(100, Math.round(rem / total * 100))) : 0;
  var boss = (o.boss != null) ? !!o.boss : (rem === 1);
  var scene = o.scene || "rp";
  var mkey = battlePickMonster(scene, boss, o.idx != null ? o.idx : done);
  var mon = BATTLE_MONS[mkey] || BATTLE_MONS.m3;
  if(o.mon && o.mon.file) mon = o.mon;   /* 👾 v3.6.113 — 게임별 풀에서 고른 괴물(자동 교체 · 티어) */
  var w = battleWeapon();
  var ver = window.__questVersion || "3.6.122";
  var fx = BATTLE_PENDING; BATTLE_PENDING = null;
  var hit = !!(fx && fx.kind === "hit"), hurt = !!(fx && fx.kind === "hurt");
  var combo = Math.max(0, BATTLE_COMBO | 0);
  if(hit && hp <= 0 && total > 0){ try{ bsSndClear(); }catch(e){} }   /* ⚔️🔊 v3.6.95 — 몬스터 처치 · 스테이지 클리어 팡파르 */
  var cls = base + (boss ? " boss" : "") + (hp <= 0 ? " clear" : "") + (hit ? " hit" : "") + (hit && fx && fx.crit ? " crit" : "") + (hurt ? " hurt shake" : "");   /* ⚔️ v3.6.95 — 크리티컬 .crit(금빛 슬래시) */
  el.className = cls;
  el.hidden = false;
  el.dataset.scene = scene;
  el.dataset.fx = fx ? fx.kind : "";
  el.dataset.boss = boss ? "1" : "0";
  el.dataset.mob = (mon && mon.id) ? mon.id : mkey;   /* 👾 v3.6.113 — 지금 괴물 id */
  el.dataset.tier = (mon && mon.tier) ? mon.tier : (boss ? "boss" : "normal");
  var sub = "";
  if(hit) sub = (hp <= 0) ? "🏆 STAGE CLEAR!" : (combo >= 2 ? "🔥 " + combo + " COMBO!" : "");
  var pop = "";
  if(hit) pop = '<div class="bs-pop hit' + (fx.critTag ? ' crit' : '') + '"><b>' + esc(fx.main) + '</b>' + (sub ? '<i>' + esc(sub) + '</i>' : '') + '</div>';
  else if(hurt) pop = '<div class="bs-pop hurt"><b>' + esc(fx.main) + '</b></div>';
  if(scene === "rp" && o.word){
    /* ⚔️ v3.6.87 — Reading Planet 풀 배틀 RPG HUD (말풍선 대결 · 마법진 회전) */
    el.className = cls + " rp-arena" + (typeof RPV !== "undefined" && RPV.phase === "miss" && RPV.id === o.word.id ? " vmiss" : "");
    el.removeAttribute("aria-hidden");
    el.innerHTML = rpArenaInnerHTML(el, o.word, o.sc, hp, boss, mon, w, hit, hurt, combo, pop, ver);
    try{ if(typeof RQSpiral !== "undefined") RQSpiral.mountArena(el); }catch(e){}   /* 🌀 v3.6.132 */
    return;
  }
  el.setAttribute("aria-hidden", "true");
  el.innerHTML =
      '<div class="bs-ally">'
    +   (combo >= 2 ? '<div class="bs-combo">🔥 ' + combo + ' COMBO!</div>' : '')
    +   '<img class="bs-weapon" src="assets/weapons/' + esc(w.file) + '?v=' + esc(ver) + '" alt="' + esc(w.name) + '">'
    +   '<div class="bs-who"><b>래현</b><span class="bs-lv">Lv.' + esc(String(w.lv)) + '</span></div>'
    + '</div>'
    + '<div class="bs-mid"><span class="bs-vs" aria-hidden="true">⚔️</span>' + pop + '</div>'
    + '<div class="bs-foe">'
    +   '<div class="bs-ftop">' + (boss ? '<span class="bs-boss">👑 BOSS</span>' : '') + '<span class="bs-mname">' + esc(mon.name) + '</span></div>'
    +   '<img class="bs-mon" src="assets/monsters/' + esc(mon.file) + '?v=' + esc(ver) + '" alt="' + esc(mon.name) + '">'
    +   '<div class="bs-hpwrap">'
    +     '<div class="bs-hprow"><span class="bs-hplb">' + (boss ? "👑 BOSS HP" : "MONSTER HP") + '</span><span class="bs-hppct">' + hp + '%</span></div>'
    +     '<div class="bs-hp" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + hp + '"><i style="width:' + hp + '%"></i></div>'
    +   '</div>'
    + '</div>';
}
/* 렌더 없이 바로 반격 연출만 (새 한자 카드 글자 쓰기 오답 — 입력칸·안내는 그대로 두고 무대만 반응) */
function battleLiveHurt(){
  BATTLE_COMBO = 0; BATTLE_PENDING = null;
  try{ bsSndHurt(); }catch(e){}                         /* ⚔️🔊 v3.6.95 — 몬스터 반격 피격음 */
  var el = $("#battleStage");
  if(!el || el.hidden) return;
  var bar = el.querySelector(".bs-hp i");
  var hpw = bar ? parseFloat(bar.style.width) || 0 : -1;
  el.className = battleBaseClass(el) + (el.dataset.boss === "1" ? " boss" : "") + (hpw === 0 ? " clear" : "");
  var cb = el.querySelector(".bs-combo"); if(cb && cb.parentNode) cb.parentNode.removeChild(cb);
  void el.offsetWidth;
  el.classList.add("hurt", "shake");
  el.dataset.fx = "hurt";
  var pop = el.querySelector(".bs-pop");
  if(!pop){
    var mid = el.querySelector(".bs-mid");
    if(mid){ pop = document.createElement("div"); mid.appendChild(pop); }
  }
  if(pop){ pop.className = "bs-pop hurt"; pop.innerHTML = "<b>💢 몬스터 반격!</b>"; }
  setTimeout(function(){
    if(!el || el.dataset.fx !== "hurt") return;
    el.classList.remove("hurt", "shake");
    el.dataset.fx = "";
    var p2 = el.querySelector(".bs-pop"); if(p2 && p2.parentNode) p2.parentNode.removeChild(p2);
  }, 850);
}
/* 🔁 v3.6.122 — 영역 게임에 새로 들어오면(홈에서 다시 들어올 때) 이어 하지 않고 조용히 1번부터 새 한 판
   · Pathways · Reading Planet · 한자 복습(고르기·쓰기) — 이번 바퀴 done 을 비우고 바퀴 수 +1 · 문제 순서는 새로 랜덤 섞기
   · 포인트 · 누적 기록 · 오늘 푼 개수 통계는 그대로 (절대 되돌리지 않음 · 완주 보상은 온전한 한 판을 끝까지 했을 때만)
   · 안내 팝업·문구 없음 (조용히) */
function studyFreshRound(book){
  try{
    if(book === "pathways"){
      const sc = pathScope();
      const R = pathRound(sc.key);
      R.round = Math.max(1, Number(R.round) || 1) + 1;
      R.done = {};
      wq.pathways = null;
      try{ localStorage.removeItem(tkey(QUEUE_LS.pathways)); }catch(e){}
      ST.pin = null;
      save();
    }else if(book === "reading_planet"){
      const sc = rpScope();
      const R = rpRoundFor(sc);
      R.round = Math.max(1, Number(R.round) || 1) + 1;
      R.done = {};
      wq.reading_planet = null;
      try{ localStorage.removeItem(tkey(QUEUE_LS.reading_planet)); }catch(e){}
      ST.pin = null; RPKR.open = false; RPKR.id = null;
      save();
    }else if(book === "hanja"){
      const R = hanjaRoundObj();
      R.round = Math.max(1, Number(R.round) || 1) + 1;
      R.done = {};
      hq.key = ""; hq.ids = [];
      const W = hanjaWriteObj();
      W.round = Math.max(1, Number(W.round) || 1) + 1;
      W.done = {};
      hwq.key = ""; hwq.ids = [];
      HJ.c = null; HJ.picked = null; HJ.inp = "";
      save();
    }
  }catch(e){}
}
function openStudy(view){
  const book = view === "path" ? "pathways" : view === "rp" ? "reading_planet" : view === "hanja" ? "hanja"
             : view === "typing" ? "typing" : null;
  if(!book) return;
  const sameArea = (ST.book === book);       /* 🔁 v3.6.122 — 같은 영역 안(한자 입장↔고르기 등)에서는 새 판 규칙을 다시 걸지 않음 */
  if(view !== "path") swStop();               /* 스탑워치는 Pathways 말하기 전용 */
  rpVoiceAbort();                     /* 다른 과목으로 옮기면 듣던 말은 끔 */
  ST.book = book; ST.view = view; ST.pin = null; ST.q++;
  battleClear();                      /* ⚔️ v3.6.82 — 새 학습 화면에 들어가면 콤보·타격 연출 초기화 */
  stClearCurWord();                   /* 다른 과목으로 옮기면 보던 정답은 다시 가림 */
  if(view === "hanja"){ HJ.mode = "gate"; HJ.c = null; HJ.picked = null; HJ.inp = ""; }
  if(!sameArea && book !== "typing") studyFreshRound(book);   /* 🔁 v3.6.122 — 밖에서 새로 들어오면 조용히 1번부터 (랜덤 순서) */
  const el = $("#study");
  el.className = "overlay study" + (view === "rp" ? " rp" : view === "hanja" ? " hanja" : view === "typing" ? " typing" : "");
  if(view !== "typing"){ el.classList.remove("kb-open"); el.style.height = ""; el.style.top = ""; el.style.bottom = ""; try{ tpShipSayHide(); }catch(e){} }
  try{ rpKbFastReset(); }catch(e){}   /* ⚡ v3.6.109 — 화면을 옮기면 0초 반응 상태도 정리 */
  el.hidden = false;
  renderStudy();
  if(view === "typing" && !sameArea && typeof TP !== "undefined" && TP.started && !TP.done){
    /* 🔁 v3.6.122 — 타자: 중간에 나갔다 들어오면 하던 세트를 버리고 조용히 1/10 새 한 판 (랜덤 순서 · 같은 탄 유지) */
    try{ tpStart(TP.mode || "ko"); }catch(e){}
  }
  if(view === "hanja"){ try{ setTimeout(function(){ if(typeof nhCryPopMaybe === "function") nhCryPopMaybe(); }, 140); }catch(e){} }
}function closeStudy(){
  const el = $("#study");
  if(el){ el.hidden = true; el.classList.remove("kb-open", "typing-play", "rp-play", "dojo", "wr-open", "seal-open"); el.style.height = ""; el.style.top = ""; el.style.bottom = ""; }
  try{ rpKbFastReset(); }catch(e){}   /* ⚡ v3.6.109 — 학습 화면을 닫으면 0초 반응 상태도 정리 */
  try{ tpStageBannerHide(); }catch(e){}   /* ⚔️ v3.6.122 — 탄 전환 버튼 배너가 떠 있다가 화면을 나가면 함께 닫음 */
  try{ tpShipSayHide(); }catch(e){}   /* 🚀💬 v3.6.122 — 래현 호 말풍선도 함께 닫음 */
  if(typeof TP !== "undefined") TP.paused = false;
  try{ if(document.body) document.body.classList.remove("typing-open", "dojo-open", "rp-kb-open"); }catch(e){}
  rpVoiceAbort();                     /* ✕·뒤로가기로 닫으면 듣기를 끔 */
  stClearCurWord();                   /* 다시 들어왔을 때 정답이 열려 있지 않게 */
  ST.book = null; ST.pin = null;
  battleClear();                      /* ⚔️ v3.6.82 — 학습 화면을 나가면 콤보·타격 연출 초기화 */
  tpTickOff();                        /* ⌨️ v3.6.38 — 타자 연습 시간 표시도 멈춤 */
  swStop();                           /* v3.6.12 — 학습 화면을 나가면 스탑워치는 멈춤(누적은 이어짐) */
  document.body.style.overflow = ($("#quiz").hidden && $("#speak").hidden && $("#typer").hidden && $("#sheet").hidden) ? "" : "hidden";
}function renderStudy(){
  const sb0 = $("#stBody"); if(sb0) sb0.classList.remove("scroll");
  const sEl = $("#study"); if(sEl) sEl.classList.remove("nh");
  const tw = $("#stTools");
  if(tw) tw.className = "st-tools" + (ST.book === "hanja" ? "" : (ST.book === "reading_planet" ? " rp-tools" : " big2"));   /* ✍️ v3.6.87 Reading Planet 은 작은 세트 리셋만 · Pathways 는 패스·순서 섞기 큰 2열 (v3.4.2) */
  if(ST.book === "typing") battleStagePaint($("#battleStage"), null);   /* ⌨️ 타자 연습(.typing)은 배틀 무대 없음 (v3.6.82) */
  /* 🎙️ v3.6.88 — 타자 도전 상단 1줄(#stLang · #stExpTot) · 🐉 v3.6.89 — 한자 봉인 해제 수련장도 #stExpTot(총 EXP) 사용 */
  try{
    var _tl = $("#stLang"), _te = $("#stExpTot"), _isTyping = (ST.book === "typing");
    var _isDojo = (ST.book === "hanja" && HJ.mode === "newcard");
    if(_tl && !_isTyping){ _tl.hidden = true; _tl.innerHTML = ""; }
    if(_te && !(_isTyping || _isDojo)){ _te.hidden = true; _te.innerHTML = ""; }
    if(document.body){ document.body.classList.toggle("typing-open", _isTyping); document.body.classList.toggle("dojo-open", _isDojo); }
    var _stD = $("#study"); if(_stD && !_isDojo){ _stD.classList.remove("dojo", "wr-open", "seal-open"); }
  }catch(e){}
  if(ST.book === "hanja") renderStudyHanja();
  else if(ST.book === "pathways") renderStudyPath();
  else if(ST.book === "reading_planet") renderStudyRP();
  else if(ST.book === "typing") renderStudyTyping();   /* ⌨️ v3.6.38 타자 연습 */
  swPaint();
}function stHead(bar, count){
  const b = $("#stBar"), c = $("#stCount");
  if(b) b.style.width = Math.max(0, Math.min(100, bar)) + "%";
  if(c) c.textContent = count;
  /* 🎙️ v3.6.88 — 타자 도전 상단 1줄의 총 EXP(⚡ 32,244) 를 stHead 안에 고정 표시 (키보드 열어도 자리 유지) */
  try{
    const te = $("#stExpTot");
    if(te && (ST.book === "typing" || (ST.book === "hanja" && HJ.mode === "newcard"))){   /* 🐉 v3.6.89 — 수련장 상단 바 [⚡ 총 EXP] */
      let pts = 0;
      try{ pts = (typeof walletPoints === "function") ? walletPoints() : 0; }catch(e){}
      te.innerHTML = '<span class="e" aria-hidden="true">⚡</span><b>' + fmtP(pts) + '</b>';
      te.hidden = false;
      te.setAttribute("aria-label", "총 경험치 " + fmtP(pts) + " EXP");
    }
  }catch(e){}
}function stPills(row1, row2){
  const p1 = $("#stPills"), p2 = $("#stPills2");
  if(p1){ p1.innerHTML = row1 || ""; p1.hidden = !row1; }
  if(p2){ p2.innerHTML = row2 || ""; p2.hidden = !row2; }
}function stTool(act, attrs, label){
  return '<button class="sttool" data-act="' + act + '"' + (attrs || "") + '>' + label + '</button>';
}function fcShort(unit){ return String(unit || "").replace(/\s*\(.*\)\s*$/, "").trim(); }function stEmptyCard(book){
  const B = BOOKS[book];
  return '<div class="stcard"><div class="stdone"><div class="em">' + B.emoji + '</div>'
    + '<h3>' + esc(B.short) + ' 단어장이 비어 있어요</h3>'
    + '<p>엄마가 다이어리의 👾 퀘스트에서 단어를 넣으면 바로 열려요.</p>'
    + (book === "reading_planet" ? '<button class="btn green wide" data-act="rpSample">🎬 예시 3개로 체험하기</button>' : '')
    + '</div></div>';
}function stDoneCard(emoji, title, sub, act, label, cls){
  return '<div class="stcard"><div class="stdone"><div class="em">' + emoji + '</div>'
    + '<h3>' + esc(title) + '</h3><p>' + sub + '</p>'
    + (act ? '<button class="btn ' + (cls || "primary") + ' wide" data-act="' + act + '">' + label + '</button>' : '')
    + '</div></div>';
}/* 💎 v3.6.64 — 이번 바퀴 완주로 💎 수정을 받은 세트면 완주 화면에도 한 줄 (완주 순간에만 지급 · 재열람은 표시만)
   💎 v3.6.75 — 요일 이벤트(+3개)면 받은 개수를 그대로 보여 줍니다 */
function stdoneCry(kind, key, round){
  var n = (typeof crystalRoundCryN === "function") ? crystalRoundCryN(kind, key, round) : (crystalRoundDone(kind, key, round) ? 1 : 0);
  return n ? '<br><span class="stdonecry">💎 수정 +' + n + '개 받았어! 내역에 남았어</span>' : '';
}
/* 💎 v3.6.75 · v3.6.79 — 오늘 요일 이벤트 대상 과목이면 학습 화면 머리에 작은 💎 ×N 칩 (both 날은 둘 다 · Pathways 전체는 ×6) */
function stWeekEventChip(kind, sc){
  try{
    var ev = (typeof weekEventKindNow === "function") ? weekEventKindNow() : "";
    if(ev !== kind && ev !== "both") return '';
    var n = 3;
    if(kind === "pw" && sc && sc.set === "all" && sc.base && sc.base.length > 10) n = 6;
    return '<span class="stevchip">💎 ×' + n + '</span>';
  }catch(e){ return ''; }
}/* 한 장씩 큐 — 패스는 맨 뒤로, 순서 섞기는 다시 섞기 */
function studyQueue(book, poolList, isDone, key){
  const remaining = poolList.filter(function(w){ return !isDone(w); });
  const ids = remaining.map(function(w){ return w.id; });
  let q = wq[book];
  if(!q || q.key !== key){ q = wq[book] = {key:key, ids:shuffle(ids)}; }
  else{
    q.ids = q.ids.filter(function(id){ return ids.indexOf(id) >= 0; });
    ids.forEach(function(id){ if(q.ids.indexOf(id) < 0) q.ids.push(id); });
    if(!q.ids.length) q.ids = shuffle(ids);
  }
  queueSave(book);              /* v3.6.13 — 새로고침해도 같은 차례에서 이어지게 */
  return q;
}function pathScopeShort(sc){
  if(sc.set === "A") return "A세트";
  if(sc.set === "B") return "B세트";
  if(sc.f !== "all") return fcShort(sc.f);
  return "Pathways 전체";
}
/* ══════════ ⏱️ 말하기 스탑워치 (v3.3) ══════════
   Pathways 로 영영 뜻을 말할 때 몇 초 지났는지 보여 줍니다(류류님: "앱으로 말할때 시간 스탑워치 켜주라").
   · ON/OFF 값은 이 기기의 localStorage(rq_stopwatch)에만 저장합니다 — 서버·엄마 설정과 상관없음.
   · 시간은 말하기 팝업이 열려 있는 동안 흐르고, 단어를 넘겨도 이번 바퀴 누적 시간이 이어집니다.
   · 한 바퀴를 다 돌면 자동으로 멈추고 완주 화면에 "이번 바퀴 N분 NN초"를 보여 줍니다. */
const SW_LS = "rq_stopwatch";const SW = {on:false, run:false, at:0, acc:0, key:"", tick:null, shown:"", last:0, lastKey:""};function swLoad(){ try{ SW.on = localStorage.getItem(tkey(SW_LS)) === "1"; }catch(e){ SW.on = false; } }function swSave(){ try{ localStorage.setItem(tkey(SW_LS), SW.on ? "1" : "0"); }catch(e){} }function swMs(){ return Math.max(0, SW.acc + (SW.run ? (Date.now() - SW.at) : 0)); }function swFmt(ms){
  const t = Math.floor(Math.max(0, ms) / 1000);
  const m2 = Math.floor(t / 60), s2 = t % 60;
  return m2 + "분 " + (s2 < 10 ? "0" : "") + s2 + "초";
}function swHTML(){
  if(!SW.on) return '<button class="swpill off" data-act="swOn" aria-pressed="false">⏱️ 스탑워치 OFF</button>';
  return '<div class="swpill on">'
    + '<span class="swtimer">⏱️ <b>' + swFmt(swMs()) + '</b></span>'
    + '<button class="swbtn" data-act="swReset" aria-label="스탑워치 처음부터">↺</button>'
    + '<button class="swbtn x" data-act="swOff" aria-label="스탑워치 끄기">OFF</button>'
    + '</div>';
}function swPaint(){
  SW.shown = swFmt(swMs());
  const stW = $("#stWatch");
  if(stW){
    const onPath = (ST.book === "pathways") && $("#study") && !$("#study").hidden;
    stW.hidden = !onPath;
    if(onPath) stW.innerHTML = swHTML();
  }
  const spW = $("#spkWatch");
  if(spW){
    const onSpk = $("#speak") && !$("#speak").hidden;
    spW.hidden = !onSpk;
    if(onSpk) spW.innerHTML = swHTML();
  }
}function swTick(){
  if(!SW.run) return;
  const txt = swFmt(swMs());
  if(txt === SW.shown) return;
  SW.shown = txt;
  $$(".swtimer b").forEach(function(n){ n.textContent = txt; });
}function swTimerOn(){ if(!SW.tick) SW.tick = setInterval(swTick, 400); }function swTimerOff(){ if(SW.tick){ clearInterval(SW.tick); SW.tick = null; } }function swKey(key){
  if(SW.key === key) return;
  SW.key = key || ""; SW.acc = 0; SW.last = 0; SW.lastKey = "";
  if(SW.run) SW.at = Date.now();
}function swStart(key){
  if(key) swKey(key);
  if(!SW.on) return;
  if(!SW.run){ SW.at = Date.now(); SW.run = true; }
  swTimerOn(); swPaint();
}function swStop(){
  if(!SW.run) return;
  SW.acc = swMs(); SW.run = false;
  swTimerOff(); swPaint();
}function swReset(){
  SW.acc = 0; SW.last = 0; SW.lastKey = "";
  if(SW.run) SW.at = Date.now();
  swPaint();
}function swNewRound(){ SW.acc = 0; if(SW.run) SW.at = Date.now(); swPaint(); }function swFinishRound(key){
  if(!SW.on) return;
  SW.acc = swMs(); SW.run = false; swTimerOff();
  SW.last = SW.acc; SW.lastKey = key || SW.key;
  swPaint();
}function swRoundLine(sc){
  if(!SW.on || !SW.last || SW.lastKey !== sc.key) return "";
  return '<span class="swdone">⏱️ 이번 바퀴 ' + swFmt(SW.last) + '</span>';
}
/* ── 📘 Pathways: 단어 → 영영 뜻 말하기 ── */
function renderStudyPath(){
  const words = bookWords("pathways");
  const sc = pathScope();
  swKey(sc.key);                                  /* 범위(유닛·세트)를 바꾸면 스탑워치도 새로 */
  filters.pathways = sc.f;                       /* 숨긴 묶음이 골라져 있었으면 전체로 맞춘다 */
  const st = roundStat();
  stHead(pct(st.done, st.total), st.done + " / " + st.total);
  battleStagePaint($("#battleStage"), null);          /* ⚔️ v3.6.82 — 기본 숨김 (빈 화면·완주 화면엔 무대 없이) */

  const units = unitsOf("pathways");
  let row1 = "";
  if(units.length > 1){
    row1 = [{k:"all", t:"전체"}].concat(units.map(function(u){ return {k:u, t:fcShort(u)}; })).map(function(c){
      return '<button class="stpill' + (filters.pathways === c.k ? " on" : "") + '" data-act="pathUnit" data-k="' + esc(c.k) + '">' + esc(c.t) + '</button>';
    }).join("");
  }
  const sets = [];
  if(sc.base.length > 10) sets.push({k:"A", t:"A세트"}, {k:"B", t:"B세트"});
  sets.push({k:"all", t:"전체"});
  const row2 = sets.map(function(c){
    return '<button class="stpill' + (sc.set === c.k ? " on" : "") + '" data-act="pathSet" data-k="' + c.k + '">' + esc(c.t) + '</button>';
  }).join("");
  stPills(row1, row2);

  const body = $("#stBody"), tools = $("#stTools");
  if(!words.length){
    body.innerHTML = stEmptyCard("pathways");
    tools.innerHTML = "";
    swStop();                                  /* v3.6.12 — 보여 줄 단어가 없으면 흐르지 않게 */
    return;
  }
  if(st.all || !st.total){
    mobRoundDeath("pathways", sc.key, st.round, st.total);   /* 👾 v3.6.113 — 마지막 단어 처치 → 사망 미니 말풍선 */
    body.innerHTML = stDoneCard("🎉", pathScopeShort(sc) + " 한 바퀴 완주!",
      st.total + "단어를 다 통과했어! 엄마한테 자랑해 봐 💪" + swRoundLine(sc) + stdoneCry("pw", sc.key, st.round), "pathNextRound", "🔄 " + pathScopeShort(sc) + " 다시 시작");
    tools.innerHTML = "";
    swStop();                                  /* v3.6.12 — 완주 화면에서는 멈춤 */
    return;
  }
  const q = studyQueue("pathways", sc.list, function(w){ return roundDone(w.id, sc.key); }, "path|" + sc.key);
  const cur = q.ids.length ? sc.list.find(function(w){ return w.id === q.ids[0]; }) : null;
  if(!cur){
    mobRoundDeath("pathways", sc.key, st.round, st.total);   /* 👾 v3.6.113 */
    body.innerHTML = stDoneCard("🎉", pathScopeShort(sc) + " 한 바퀴 완주!",
      st.total + "단어를 다 통과했어!" + swRoundLine(sc) + stdoneCry("pw", sc.key, st.round), "pathNextRound", "🔄 다시 시작");
    tools.innerHTML = "";
    swStop();                                  /* v3.6.12 — 완주 화면에서는 멈춤 */
    return;
  }
  const w = cur;
  stCurWord(w.id);
  var mobR = mobEnsureRound("pathways", sc.key, st.round, st.total);   /* 👾 v3.6.113 — 판마다 자동 교체 · 문항 수·회차 티어 */
  battleStagePaint($("#battleStage"), {scene:"path", total:st.total, done:st.done, idx:st.done, mon:mobR.monster, boss:(mobR.monster && mobR.monster.tier === "boss")});
  if(mobR.monster && !mobR.round.enterShown && mobRoundFlag("pathways", sc.key, st.round, "enterShown")){
    setTimeout(function(){ mobSay("pathways", "enter", "#battleStage .bs-mon", mobR.monster.tier === "boss"); }, 80);   /* 등장 대사 한 번 */
  }
  if(SW.on) swStart(sc.key);                   /* v3.6.12 — 켜 둔 스탑워치면 Pathways 카드가 열릴 때부터 흐름 */
  const isRev = revealed.has(w.id);
  body.innerHTML = '<div class="stcard">'
    + '<div class="sthint">' + esc(pathScopeShort(sc)) + ' · ' + st.round + '바퀴째' + stWeekEventChip("pw", sc) + '</div>'
    + '<div class="stwordline">'
    +   (w.p ? '<span class="stpos">' + esc(w.p) + '</span>' : '')
    +   '<div class="rpansrow"><div class="stword">' + esc(w.w) + '</div>'
      + '<button class="spkmini pp" data-act="sayWord" data-id="' + w.id + '" aria-label="단어 발음 듣기">🔊</button></div>'
    + '</div>'
    + (isRev
        /* v3.6.4 — 정답 확인: 단어(크게) 바로 아래 뜻(작게) */
        ? '<div class="stdef">' + esc(w.d || "(뜻 없음)") + (w.e ? '<div class="stex">' + esc(w.e) + '</div>' : '') + '</div>'
        : '')
    + (isRev ? ''
        : '<div class="spkmodes">'
          +   spkModeBtn(w.id, "sentence")
          +   spkModeBtn(w.id, "first")
          +   spkModeBtn(w.id, "none")
          + '</div>')
    + (isRev
        ? '<button class="btn primary wide stpassgo" data-act="revealPass" data-id="' + w.id + '" data-book="pathways">➡️ 다음 단어로</button>'
        /* v3.6.5 — Pathways 영영 정의 말하기는 👀 정답 보기 (패스)를 그대로 둡니다 (#98) */
        : '<button class="btn ghost wide" style="margin-top:11px" data-act="reveal" data-id="' + w.id + '">👀 정답 보기 (패스)</button>')
    + '</div>';
  tools.innerHTML = stTool("passWord", ' data-book="pathways"', "⏭️ 패스")
    + stTool("shuffleQueue", ' data-book="pathways"', "🔀 순서 섞기")
    + stResetBtn("pathways");
}
/* ── 📗 Reading Planet: 영영 뜻 → 단어 쓰기 (바퀴는 유닛별) ── */
function rpScope(){
  const units = unitsOf("reading_planet");
  let f = filters.reading_planet;
  if(f === "todo" || (f !== "all" && units.indexOf(f) < 0)) f = "all";
  const unit = f;
  const base = unit === "all" ? bookWords("reading_planet")
             : bookWords("reading_planet").filter(function(w){ return (w.unit || "") === unit; });
  return {unit:unit, base:base, key:(unit === "all" ? "ALL" : unit),
          label:(unit === "all" ? "Reading Planet 전체" : fcShort(unit))};
}function rpRoundFor(sc){
  if(!S.rounds || typeof S.rounds !== "object") S.rounds = {pathways:{round:1, done:{}}};
  if(!S.rounds.reading_planet || typeof S.rounds.reading_planet !== "object") S.rounds.reading_planet = {};
  const R = S.rounds.reading_planet;
  if(!R[sc.key] || typeof R[sc.key] !== "object"){
    const seeded = {};
    (sc.base || []).forEach(function(w){ if(w.wroteAt) seeded[w.id] = true; });   /* 이미 쓴 단어는 이번 바퀴에 반영 */
    R[sc.key] = {round:1, done:seeded};
  }
  const r = R[sc.key];
  if(typeof r.round !== "number" || r.round < 1) r.round = 1;
  if(!r.done || typeof r.done !== "object") r.done = {};
  return r;
}function rpRoundStat(){
  const sc = rpScope();
  const R = rpRoundFor(sc);
  const done = sc.base.filter(function(w){ return R.done[w.id]; }).length;
  return {sc:sc, round:R.round, total:sc.base.length, done:done,
          left:Math.max(0, sc.base.length - done), all: sc.base.length > 0 && done >= sc.base.length};
}function rpMark(id){ rpRoundFor(rpScope()).done[id] = true; }function rpNextRound(){
  const sc = rpScope();
  const R = rpRoundFor(sc);
  R.round = (R.round || 1) + 1;
  R.done = {};
  save(); renderStudy(); renderHome();
}/* ══════════ 🔄 세트 리셋 (v3.6.14 · 류류님) — 포인트·전체 누적 기록은 그대로,
   지금 고른 세트/유닛의 **이번 바퀴(완료 표시·남은 차례)만** 처음(1번)부터 다시 풀게 합니다. */
function stResetBtn(book){
  return '<button class="sttool streset" data-act="setReset" data-book="' + esc(book) + '">🔄 세트 리셋</button>';
}function setResetTarget(book){
  if(book === "pathways"){
    const sc = pathScope();
    const name = pathSetName(sc);
    return {msg:name + "를 처음(1번)부터 다시 풀까요? 포인트와 지난 기록은 그대로예요.", run:function(){
      const R = pathRound(sc.key);
      R.round = (R.round || 1) + 1;              /* 새 바퀴로 — 서버 사본과 합칠 때 되돌아가지 않게 */
      R.done = {};                               /* 이번 바퀴 완료 표시만 지움 (points·history 그대로) */
      wq.pathways = null;                        /* 남은 차례도 새로 (처음 단어부터) */
      ST.pin = null; ST.q++;
      revealed.clear();
      save(); renderStudy(); renderHome(); updatePtsBadge();
    }};
  }
  if(book === "reading_planet"){
    const sc = rpScope();
    const name = rpSetName(sc);
    return {msg:name + "를 처음(1번)부터 다시 풀까요? 포인트와 지난 기록은 그대로예요.", run:function(){
      rpVoiceAbort();
      RPTRY.id = null; RPTRY.n = 0;
      ST.pin = null; ST.q++;
      revealed.clear();
      const R = rpRoundFor(sc);
      R.round = (R.round || 1) + 1;              /* 새 바퀴로 — pull 에 되돌아가지 않게 */
      R.done = {};                               /* 이번 유닛 바퀴 완료 표시만 지움 */
      wq.reading_planet = null;
      save(); renderStudy(); renderHome(); updatePtsBadge();
    }};
  }
  if(book === "hanja_pick"){
    return {msg:"한자 복습(고르기) 이번 바퀴를 처음(1번)부터 다시 풀까요? 포인트와 지난 기록은 그대로예요.", run:function(){
      const R = hanjaRoundObj();
      R.round = (R.round || 1) + 1;
      R.done = {};
      hq.key = ""; hq.ids = [];
      HJ.c = null; HJ.picked = null; HJ.inp = "";
      ST.q++;
      save(); renderStudy(); renderHome(); updatePtsBadge();
    }};
  }
  if(book === "hanja_write"){
    return {msg:"한자 복습(훈음 쓰기) 이번 바퀴를 처음(1번)부터 다시 풀까요? 포인트와 지난 기록은 그대로예요.", run:function(){
      const R = hanjaWriteObj();
      R.round = (R.round || 1) + 1;
      R.done = {};
      hwq.key = ""; hwq.ids = [];
      HJ.c = null; HJ.picked = null; HJ.inp = "";
      ST.q++;
      save(); renderStudy(); renderHome(); updatePtsBadge();
    }};
  }
  return null;
}function askSetReset(book){
  const t = setResetTarget(book);
  if(!t){ toast("다시 풀 세트를 찾지 못했어"); return; }
  needConfirm(t.msg, "다시 풀기", function(){ closeSheet(); t.run(); });
}function renderStudyRP(){
  const words = bookWords("reading_planet");
  const sc = rpScope();
  filters.reading_planet = sc.unit;
  const st = rpRoundStat();
  stHead(pct(st.done, st.total), st.done + " / " + st.total);
  battleStagePaint($("#battleStage"), null);          /* ⚔️ v3.6.82 — 기본 숨김 */

  const units = unitsOf("reading_planet");
  let row1 = "";
  if(units.length){
    row1 = [{k:"all", t:"전체"}].concat(units.map(function(u){ return {k:u, t:fcShort(u)}; })).map(function(c){
      return '<button class="stpill' + (sc.unit === c.k ? " on" : "") + '" data-act="wordFilter" data-book="reading_planet" data-k="' + esc(c.k) + '">' + esc(c.t) + '</button>';
    }).join("");
  }
  stPills(row1, "");

  const body = $("#stBody"), tools = $("#stTools"), studyEl = $("#study");
  const setPlay = function(on){
    if(studyEl && studyEl.classList.contains("rp")) studyEl.classList.toggle("rp-play", !!on);
    if(!on && studyEl){
      studyEl.classList.remove("kb-open");
      studyEl.style.height = ""; studyEl.style.top = ""; studyEl.style.bottom = "";
    }
  };
  if(!words.length){
    setPlay(false);
    body.innerHTML = stEmptyCard("reading_planet");
    tools.innerHTML = "";
    return;
  }
  if(st.all || !st.total){
    setPlay(false);
    mobRoundDeath("rp", sc.key, st.round, st.total);   /* 👾 v3.6.113 — 마지막 단어 처치 → 사망 미니 말풍선 */
    body.innerHTML = stDoneCard("🎉", sc.label + " 한 바퀴 완주!",
      st.total + "단어를 다 썼어! 엄마한테 자랑해 봐 💪" + stdoneCry("rp", sc.key, st.round), "rpNextRound", "🔄 " + sc.label + " 다시 시작", "green");
    tools.innerHTML = "";
    return;
  }
  const R = rpRoundFor(sc);
  const q = studyQueue("reading_planet", sc.base, function(w){ return !!R.done[w.id]; }, "rp|" + sc.key);
  let cur = q.ids.length ? sc.base.find(function(w){ return w.id === q.ids[0]; }) : null;
  if(ST.pin && ST.pin.id){
    const pinned = sc.base.find(function(w){ return w.id === ST.pin.id; });
    if(pinned) cur = pinned;                       /* 방금 맞힌 단어의 결과를 잠깐 보여 준다 */
  }
  if(!cur){
    setPlay(false);
    mobRoundDeath("rp", sc.key, st.round, st.total);   /* 👾 v3.6.113 */
    body.innerHTML = stDoneCard("🎉", sc.label + " 한 바퀴 완주!",
      st.total + "단어를 다 썼어!" + stdoneCry("rp", sc.key, st.round), "rpNextRound", "🔄 다시 시작", "green");
    tools.innerHTML = "";
    return;
  }
  const w = cur;
  stCurWord(w.id);
  setPlay(true);
  const pin = (ST.pin && ST.pin.id === w.id) ? ST.pin : null;
  const isRev = revealed.has(w.id);
  const listening = (RPV.phase === "rec" && RPV.id === w.id);
  const vmiss = (RPV.phase === "miss" && RPV.id === w.id);
  var mobRP = mobEnsureRound("rp", sc.key, st.round, st.total);   /* 👾 v3.6.113 — 유닛 바퀴마다 자동 교체 · 문항 수·회차 티어 */
  battleStagePaint($("#battleStage"), {scene:"rp", total:st.total, done:st.done, idx:st.done, word:w, sc:sc, mon:mobRP.monster, boss:(mobRP.monster && mobRP.monster.tier === "boss")});   /* ⚔️ v3.6.87 풀 배틀 RPG HUD (말풍선 · 마법진) */
  if(mobRP.monster && !mobRP.round.enterShown && mobRoundFlag("rp", sc.key, st.round, "enterShown")){
    setTimeout(function(){ mobSay("rp", "enter", "#battleStage .bs-mon", mobRP.monster.tier === "boss"); }, 80);   /* 등장 대사 한 번 */
  }

  /* ✍️ v3.6.106 — Reading Planet: 맨 위 컴팩트 배틀 + 아래 큰 뜻 카드(패스웨이/한자 고르기처럼 넓은 네모 박스) */
  const defTxt = String(w.d || "(뜻 없음)");
  const defCls = defTxt.length > 110 ? " xlong" : (defTxt.length > 60 ? " long" : "");
  const defCard = '<div class="rp-defcard" id="rpDefCard">'
    + '<div class="rp-defrow">'
    +   '<div class="rp-defbig' + defCls + '" id="rpDefBig">' + esc(defTxt) + '</div>'
    +   '<button type="button" class="spkmini rp-saydef" data-act="sayDef" data-id="' + esc(w.id) + '" aria-label="뜻 발음 듣기">🔊</button>'
    + '</div></div>';
  let html = "";
  if(isRev){
    /* 📜 공략 보기 — 정답 확인 (✍️ v3.6.106: 뜻 카드 아래 답 패널) */
    html = '<div class="stcard rp-kcard">' + defCard
      + '<div class="rp-answer rp-rev">'
      + '<div class="rpansrow"><div class="rpdef rpans">' + esc(w.w) + '</div>'
      +   '<button class="spkmini" data-act="sayWord" data-id="' + w.id + '" aria-label="단어 발음 듣기">🔊</button></div>'
      + '<button class="btn primary wide stpassgo" data-act="revealPass" data-id="' + w.id + '" data-book="reading_planet">➡️ 다음 단어로</button>'
      + '</div></div>';
  }else if(pin && pin.ok){
    const critOk = !!(pin.crit && !pin.byMom);
    html = '<div class="stcard rp-kcard">' + defCard
      + '<div class="rp-answer rp-ok">'
      + '<div class="stanswer">' + esc(w.w) + '</div>'
      + '<div class="stfb ok">'
      +   (pin.byMom ? "🛡️ 엄마가 인정! 통과 · +" + pin.pts + " EXP"
             : (critOk ? '<span class="stfb-crit">⚡ 노힌트 크리티컬!</span> ' : '') + "정답! +" + pin.pts + " EXP 🎉")
      + '</div></div></div>';
  }else if(pin && pin.giveup){
    html = '<div class="stcard rp-kcard">' + defCard
      + '<div class="rp-answer rp-giveup">'
      + '<div class="rpvfb"><span class="rpvfb-tx">아쉽다! 정답은 <b>' + esc(w.w) + '</b></span>'
      +   aplMini("rp-pin", !!pin.aplSent)
      + '</div>'
      + '<button class="btn primary wide aplnext" data-act="rpGiveupNext">➡️ 다음 단어</button>'
      + '</div></div>';
  }else{
    /* ✍️ v3.6.106 — 뜻 카드 아래: 입력 줄(입력칸 + ⚔️ 공격!) + 스킬 칩 한 줄 4개(음성·힌트·공략·패스) */
    const hintChip = rpHintKrChip(w, isRev, pin);           /* 🔮 힌트 (한글 힌트 있는 단어만 · RPKR.used) */
    const hintBox = rpHintKrHTML(w, isRev, pin);            /* 펼친 한글 힌트 .rphintbox */
    const skills = [];
    skills.push('<button type="button" class="rpskill voice' + (listening ? ' on' : '') + '" data-act="rpvStart" data-id="' + w.id + '">🎙️ 음성 +' + rpSayPts(w.id) + '</button>');
    if(hintChip) skills.push(hintChip);
    skills.push(rpRevealBtn(w));
    skills.push('<button type="button" class="rpskill pass" data-act="passWord" data-book="reading_planet">⏭️ 패스</button>');
    let feed = "";
    if(vmiss){
      feed = '<div class="rpvfb"><span class="rpvfb-tx">' + (RPV.heard ? '🎤 들은 말: “' + esc(RPV.heard) + '”' : esc(rpVoiceMissText())) + '</span>'
        + (RPV.heard ? aplMini("rp-voice", !!RPV.aplSent) : '') + '</div>';
    }else if(pin && !pin.ok){
      feed = '<div class="rpvfb"><span class="rpvfb-tx">다시 해 봐!</span>' + aplMini("rp-pin", !!pin.aplSent) + '</div>';
    }
    const inputRow = listening ? rpVoicePanel()
      : '<div class="rp-inputrow"><input class="rpwrite" id="rpin-' + w.id + '" type="text" inputmode="text" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" enterkeyhint="done" placeholder="단어를 써 봐 +' + rpPts() + ' EXP">'
        + '<button type="button" class="rpgo2" data-act="rpCheck" data-id="' + w.id + '">⚔️ 공격!</button></div>';
    html = '<div class="stcard rp-kcard rp-cockpit">'
      + defCard
      + (hintBox || '')
      + (feed ? '<div class="rp-feed">' + feed + '</div>' : '')
      + inputRow
      + '<div class="rp-skills" style="grid-template-columns:repeat(' + skills.length + ',minmax(0,1fr))">' + skills.join("") + '</div>'
      + '</div>';
  }
  body.innerHTML = html;
  tools.innerHTML = stResetBtn("reading_planet");           /* 평소엔 작게 · 키보드 열리면 CSS 로 숨김 · 순서 섞기 없음 */
  /* ✍️ v3.6.106 — Reading Planet 은 자동 포커스를 걸지 않습니다: 처음 들어올 때·다음 문제로 넘어갈 때
     키보드가 저절로 올라오지 않고, 입력칸을 직접 탭했을 때만 키보드가 열립니다. (다른 화면의 자동 포커스는 그대로) */
  const inp0 = $("#rpin-" + w.id);
  if(inp0) rpBubbleSync(inp0);
  tpViewportFit();
}
/* 💡 v3.6.44 — Reading Planet 한글 힌트 (류류님: "한글해석은 힌트로 달아줘. 힌트는 그냥 무한제공 … 힌트폰다고 점수깎이는거 없음. 근데 내가 힌트 끌수도 있음 좋겠다")
   · w.hint 가 있는 단어(Alaska · Race)에만, 엄마가 끄지 않았으면(!(S.goal && S.goal.rpHintOff)) `🔮 힌트 마법` 칩이 보입니다.
   · 누르면 w.hint(한글 낱말 · 쉬운 풀이)를 펼치고 다시 누르면 접힙니다. 몇 번을 봐도 점수는 +20P 그대로(감점 0).
   · ✍️ v3.6.85 — 보조 칩 바(.rputilbar)의 `🔮 힌트 마법`(.uchip.gold) 으로 옮기고, 한 번이라도 연 단어는 RPKR.used 에 기억해
     노힌트 크리티컬(⚡) 대상에서 뺍니다. 열림·사용 상태(RPKR)는 화면 상태라 저장·전송하지 않습니다. 다른 단어로 넘어가면 자동으로 접힙니다. */
var RPKR = {id:null, open:false, used:{}};function rpHintKrOn(w){
  return !!(w && w.hint) && !(S.goal && S.goal.rpHintOff);
}function rpHintUsed(w){ return !!(w && RPKR.used && RPKR.used[w.id]); }
function rpHintKrChip(w, isRev, pin){
  if(!rpHintKrOn(w)) return "";
  if(isRev || (pin && (pin.ok || pin.giveup))) return "";
  if(RPKR.id !== w.id){ RPKR.id = w.id; RPKR.open = false; }   /* 다른 단어로 넘어가면 접힘 */
  const open = !!RPKR.open;
  return '<button type="button" class="rpskill gold" data-act="rpHintKr" data-id="' + w.id + '" aria-expanded="' + (open ? "true" : "false") + '">🔮 힌트</button>';
}function rpHintKrHTML(w, isRev, pin){
  if(!rpHintKrOn(w)) return "";
  if(isRev || (pin && (pin.ok || pin.giveup))) return "";
  if(RPKR.id !== w.id){ RPKR.id = w.id; RPKR.open = false; }
  if(!RPKR.open) return "";
  const h = String(w.hint || "");
  const ix = h.indexOf(" · ");
  const body = ix > 0 ? '<b>' + esc(h.slice(0, ix)) + '</b>' + esc(h.slice(ix)) : esc(h);
  return '<div class="rphintbox" id="rphintbox">' + body + '</div>';
}
/* ✍️ v3.6.87 — 글자 수 슬롯(_ _ _)·rpSlotSync 삭제: 키보드 공간 확보 위해 글자 수는 아레나 HUD 의 얇은 N글자 배지(.rplen)로만 */
/* v3.6.6 — 👀 정답 보기: 정답을 보면 이번 단어는 0P, 큐 맨 뒤로
   v3.6.16 (류류님) — "패스하기라고 하면 별로라서 공부하기로 … 0포인트라고 표시된 것도 삭제"
   ✍️ v3.6.85 — 보조 칩 바의 `📜 공략 보기`(.uchip.blue) 로 슬림하게 (동작·data-act 그대로 · 점수는 그대로 0P) */
function rpRevealBtn(w){
  return '<button type="button" class="rpskill blue" data-act="reveal" data-id="' + w.id + '" data-book="reading_planet">📜 공략</button>';
}
var TP = {mode:"ko", set:[], i:0, ok:0, miss:0, skips:0, combo:0, maxCombo:0, chars:0,
          t0:0, locked:false, composing:false, started:false, done:false, tick:null,
          fb:"", fbOk:false, gain:0, cpm:0, secs:0, pendingSubmit:false,
          lastKeySnd:0, keyPitch:1, muteUntil:0, inLen:0, bonus:0, cry:0,
          fx:null, wordT0:0, foes:[], game:"tp_ko", dayRun:0, deathShown:false,
          laneBag:[], laneI:-1, lay:null, shipPrev:"", shipAng:null, collideT:null, aimT:null,
          forceKind:"", raidKind:"", paused:false, sayUsed:{}, sayLast:"", sayCombo:false, shipSayAt:0, hurtSayAt:0, clearSay:""};   /* ⚔️ v3.6.122 paused = 탄 전환 "무찌르러 가자" 버튼 배너를 기다리는 동안 게임 일시정지 · 🚀💬 v3.6.122 래현 호 대사(sayUsed·sayLast·sayCombo·shipSayAt·hurtSayAt·clearSay) */
function tpModeObj(k){ return TYPE_MODE[k] || TYPE_MODE.ko; }function tpItem(){ return TP.set[TP.i] || {w:"", hint:"", kind:"word"}; }function tpPool(mode){
  /* ⌨️ v3.6.122 — 모든 영단어(tp_en)에도 아래 작은 글씨로 한국어 뜻을 붙입니다 (TYPE_EN_KO) */
  if(mode === "en") return TYPE_EN.map(function(w){ return {w:w, hint:(typeof TYPE_EN_KO !== "undefined" && TYPE_EN_KO[w]) ? TYPE_EN_KO[w] : "", kind:"word"}; });
  return TYPE_KO.map(function(x){ return {w:x.w, hint:(x.h ? x.h + " · " : "") + x.m, kind:"word"}; });
}
/* ⌨️ v3.6.122 — 고급 어휘(사자성어·고급 영단어) / 속담·격려 문장 풀 */
function tpSpecialList(mode, type){
  var src = (type === "sent") ? ((mode === "en") ? TYPE_EN_SENT : TYPE_KO_SENT) : ((mode === "en") ? TYPE_EN_ADV : TYPE_KO_ADV);
  return (src || []).map(function(x){
    var hint = (x.h ? x.h + " · " : "") + x.m;
    return {w:x.w, hint:hint, kind:(type === "sent" ? "sent" : "adv")};
  });
}
/* ⌨️ v3.6.122 — 글자·음절 수(공백 제외) — 탄별 단어 길이 규칙 판정용 */
function tpSetLen(w){ return String(w == null ? "" : w).replace(/\s+/g, "").length; }
/* 🔤 v3.6.122 — 탄별 단어 길이 규칙 (류류님 확정)
   · 🇰🇷 한국어: 🎯 1탄(일반) 2~3글자 · ⚡ 2탄(엘리트) 4글자(마지막 문제 = 4글자 사자성어) · 👑 3탄(보스) 4~5글자(5번 = 4글자 사자성어) + 마지막(10번) = 속담·격려 문장
   · 🇺🇸 영어:   🎯 1탄 3~5글자 · ⚡ 2탄 4~6글자 · 👑 3탄 5~7글자 + 마지막(10번) = 영어 문장 (TYPE_EN_ADV 는 4~6·5~7글자 규칙 밖이라 쓰지 않음)
   · 한 세트 안에서 같은 단어 반복 0 · 길이 풀이 모자라면 가까운 길이 범위로 자연스럽게 넓힘 */
var TP_SET_BANDS = {
  ko: { normal:[[2,3],[2,4],[2,5]], elite:[[4,4],[3,5],[2,5]], boss:[[4,5],[3,5],[2,6]] },
  en: { normal:[[3,5],[3,6],[3,7]], elite:[[4,6],[3,6],[3,7]], boss:[[5,7],[4,7],[3,8]] }
};
function tpBuildSet(mode, stageNo, kind){
  var n = Math.max(1, Number(TYPE_SET_N) || 10);
  var st = Math.max(1, Number(stageNo) || 1);
  var kd = kind || tpRaidKind(st);
  if(kd !== "elite" && kd !== "boss") kd = "normal";
  var en = (mode === "en");
  var bands = (TP_SET_BANDS[en ? "en" : "ko"][kd] || [[2,3]]).slice();
  var base = tpPool(mode);
  var advSlot = -1, sentSlot = -1;
  if(!en && kd !== "normal"){
    advSlot = (kd === "boss") ? (n >= 6 ? 4 : -1) : (n - 1);       /* 엘리트는 마지막 문제·보스는 5번 문제 = 4글자 사자성어 슬롯 */
    /* 같은 4글자 사자성어(TYPE_KO_ADV 중 4글자만)도 단어 풀에 섞어 고르게 */
    base = base.concat(tpSpecialList(mode, "adv").filter(function(x){ return tpSetLen(x.w) === 4; }));
  }
  if(kd === "boss") sentSlot = n - 1;                               /* 보스 마지막(10번) = 문장 */
  var out = new Array(n), usedW = {};
  function keyOf(it){ return String(it && it.w || "").toLowerCase(); }
  function mark(it){ usedW[keyOf(it)] = 1; }
  /* ① 문장 슬롯 (보스 10번) */
  if(sentSlot >= 0){
    var sl = tpSpecialList(mode, "sent").filter(function(x){ return tpSetLen(x.w) > 0 && !usedW[keyOf(x)]; });
    if(sl.length){ var sit = sl[Math.floor(Math.random() * sl.length)]; mark(sit); out[sentSlot] = sit; }
  }
  /* ② 사자성어 슬롯 (한국어 엘리트 마지막 · 보스 5번) — 4글자 규칙 안에서만 */
  if(advSlot >= 0){
    var al = tpSpecialList(mode, "adv").filter(function(x){ return tpSetLen(x.w) === 4 && !usedW[keyOf(x)]; });
    if(al.length){ var ait = al[Math.floor(Math.random() * al.length)]; mark(ait); out[advSlot] = ait; }
  }
  /* ③ 나머지 단어 칸 — 길이 규칙 풀에서 랜덤 · 부족하면 다음 길이 범위로 넓힘 */
  var need = [];
  for(var i = 0; i < n; i++) if(!out[i]) need.push(i);
  var fill = [];
  for(var bi = 0; bi < bands.length && fill.length < need.length; bi++){
    var lo = bands[bi][0], hi = bands[bi][1];
    var cand = shuffle(base.filter(function(x){ var L = tpSetLen(x.w); return L >= lo && L <= hi && !usedW[keyOf(x)]; }));
    for(var ci = 0; ci < cand.length && fill.length < need.length; ci++){
      if(usedW[keyOf(cand[ci])]) continue;
      mark(cand[ci]); fill.push(cand[ci]);
    }
  }
  if(fill.length < need.length){                                     /* 안전장치 — 그래도 모자라면 중복만 피해서 */
    var rest = shuffle(base.filter(function(x){ return !usedW[keyOf(x)]; }));
    for(var ri = 0; ri < rest.length && fill.length < need.length; ri++){ mark(rest[ri]); fill.push(rest[ri]); }
  }
  for(var k = 0; k < need.length; k++) out[need[k]] = fill[k] || {w:"", hint:"", kind:"word"};
  return out;
}
function tpNorm(v){ return String(v == null ? "" : v).replace(/\s+/g, ""); }
function tpClean(v){   /* 🔤 v3.6.122 — 문장 채점 관대 처리: 끝 마침표·느낌표·물음표 유무 무시 · 영문은 소문자 */
  var s = tpNorm(v).replace(/[.!?]+$/g, "");
  if(TP && TP.mode === "en") s = s.toLowerCase();
  return s;
}
function tpSame(a, b){
  var x = tpClean(a), y = tpClean(b);
  return !!x && x === y;
}/* 한글 음절 → 2벌식 자모(타수): 초성 1 (쌍자음도 1) · 중성 1 (ㅘㅙㅚㅝㅞㅟㅢ 는 2)
   · 종성 없음 0 / 홑받침(ㄲ·ㅆ 포함) 1 / 겹받침(ㄳㄵㄶㄺㄻㄼㄽㄾㄿㅀㅄ) 2
   예) 도서 = ㄷ+ㅗ + ㅅ+ㅓ = 4 · 학교 = ㅎ+ㅏ+ㄱ + ㄱ+ㅛ = 5 · 관찰 = ㄱ+ㅗ+ㅏ+ㄴ + ㅊ+ㅏ+ㄹ = 7 */
var HANGUL_JUNG2 = {9:1, 10:1, 11:1, 14:1, 15:1, 16:1, 19:1};var HANGUL_JONG2 = {3:1, 5:1, 6:1, 9:1, 10:1, 11:1, 12:1, 13:1, 14:1, 15:1, 18:1};function hangulJamoCount(s){
  var str = String(s == null ? "" : s), n = 0;
  for(var i = 0; i < str.length; i++){
    var c = str.charCodeAt(i);
    if(c >= 0xAC00 && c <= 0xD7A3){
      var v = c - 0xAC00, jong = v % 28, jung = Math.floor(v / 28) % 21;
      n += 1;                                      /* 초성 */
      n += HANGUL_JUNG2[jung] ? 2 : 1;             /* 중성 */
      if(jong) n += HANGUL_JONG2[jong] ? 2 : 1;    /* 종성 */
    }else if(c >= 0x1100 && c <= 0x11FF){
      n += 1;                                      /* 낱자 자모(호환) */
    }else if(!/\s/.test(str.charAt(i))){
      n += 1;                                      /* 그 밖의 글자·숫자도 1 */
    }
  }
  return n;
}function tpWordPts(it){
  if(!it || !it.w) return 0;
  var w = String(it.w);
  if(TP.mode === "en") return w.length * TYPE_EN_CHAR_PTS;
  return hangulJamoCount(w) * TYPE_KO_JAMO_PTS;
}function tpWordPtsHint(it){
  if(!it || !it.w) return "";
  var w = String(it.w), p = tpWordPts(it);
  if(TP.mode === "en") return "글자 " + w.length + "개 → +" + p + " EXP";
  return "자모 " + p + "개 → +" + p + " EXP";
}/* ══════════ 🚀 v3.6.84 — 타자 우주 방어 (스페이스 슈팅 디펜스) ══════════
   · 단어 몬스터가 위에서 아래로 천천히 내려오고, 단어를 그대로 치면 래현 호에서 레이저가 발사돼 격추!
   · TP.i % 3 → alien_1·alien_2·alien_3 · 마지막 10번째(TP.i === TYPE_SET_N - 1)는 alien_boss + 👑 BOSS
   · 내려오는 시간 = 10 + 1.5 × tpWordPts(it) 초 (최소 10 · 최대 28) · 방어선에 닿으면 멈춰서 대기(실패·감점 없음) */
var TP_SPACE_ALIENS = [
  {file:"assets/space/alien_1.webp", name:"초록 외계인"},
  {file:"assets/space/alien_2.webp", name:"퍼플 UFO"},
  {file:"assets/space/alien_3.webp", name:"수정 딱정벌레"}
];
var TP_SPACE_BOSS = {file:"assets/space/alien_boss.webp", name:"왕관 모함"};
function tpSpaceVer(){ return (typeof window !== "undefined" && window.__questVersion) || "3.6.122"; }
/* ⚔️👑⚡ v3.6.122 — 스테이지 전환: 🎯 1탄(일반) → ⚡ 2탄(엘리트 HP 3~5) → 👑 3탄(보스 HP 10) → 4탄(일반) → 5탄(엘리트) → 6탄(보스) … 3탄씩 순환
   · 일반: HP 1 (한 방에 시원하게 처치) — 1탄은 일반 괴물 10종을 한 마리씩 골고루 출현
   · 엘리트: HP 3~5 (남은 세트 문제 수보다 크면 남은 문제 수로 자동 클램프 — 마지막 문제에서 깔끔하게 처치)
   · 👑 보스: HP 10 (세트 문제 수 n ≥ 10 → 10 · n < 10 인 작은 세트 → n, 마지막 문제에서 딱 죽게)
   · TP.dayRun = 이번 세트의 탄 번호(오늘 완주한 세트 수 + 1 · 세트를 끝까지 완주하면 tpFinish 에서 +1)
   · TP.foes[i] 는 i번째 문제의 괴물 한 칸 — 같은 괴물의 HP 문제들은 hp 가 hpMax→1 로 내려가며 같은 id/name/file 을 공유 (게임별 풀 tp_ko / tp_en 완전 분리 유지) */
function tpRaidKind(dayRun){
  if(TP && (TP.forceKind === "boss" || TP.forceKind === "elite" || TP.forceKind === "normal")) return TP.forceKind;   /* 테스트·구경용 강제 */
  var st = Math.max(1, Number(dayRun) || 1);
  var m = (st - 1) % 3;                                      /* 1·4·7…탄 = 일반 · 2·5·8…탄 = 엘리트 · 3·6·9…탄 = 보스 */
  if(m === 1) return "elite";
  if(m === 2) return "boss";
  return "normal";
}
/* 🎯 v3.6.125 — 화면에 보이는 탄 번호는 1→2→3 반복(표시 탄 = (run-1)%3+1), 몇 번째 바퀴인지는 회차 = floor((run-1)/3)+1
   예) run 1·2·3 → 1·2·3탄 (1회차) · run 4 → 🎯 1탄 (2회차) · run 7 → 🎯 1탄 (3회차)
   · 내부 계산(run = tyRun+1)은 그대로 누적 번호 — 난이도·단어 밴드·수정 보상은 (run-1)%3 기준 1·2·3탄 그대로 */
function tpStageNo(run){ var r = Math.max(1, Number(run) || 1); return ((r - 1) % 3) + 1; }
function tpLapNo(run){ var r = Math.max(1, Number(run) || 1); return Math.floor((r - 1) / 3) + 1; }
function tpStageName(run, en){ var s = tpStageNo(run), l = tpLapNo(run); return en ? ("Stage " + s + " (Lap " + l + ")") : (s + "탄 (" + l + "회차)"); }
/* ⚡👑 v3.6.122 — 스테이지 전환 배너 문구
   · 1탄 클리어 → 2탄 진입: "⚡ 2탄 · 엘리트를 무찌르러 가자!" / "⚡ Stage 2 · Elite Incoming!"
   · 2탄 클리어 → 3탄 진입: "👑 3탄 · 보스가 나타났다!" / "👑 Stage 3 · Boss Alert!"
   · 3탄 클리어 → 다음 모험:  "🎉 보스 격파! 다음 모험으로!" / "🎉 Boss defeated! Next adventure!"
   ⚔️ v3.6.122 — 배너 안에 아이가 실제로 누르는 큰 "무찌르러 가자" 버튼 (hold=true = 게임을 멈춰 두고 기다림)
   · 버튼을 누를 때까지 잠시 멈춤(TP.paused): 단어 하강(.tp-hold → CSS animation-play-state:paused) · 타이머(TP.wordT0=0) ·
     충돌 타이머(tpCollideArm 안 함) · 채점(tpCheck·tpOnInput·tpPass·tpSkip) · 키보드 열기 · 등장 대사(mobSay) 모두 대기
   · <button class="tp-stageb-btn"> 을 누르면(또는 Enter·스페이스) 닫히고 그 순간부터 하강·타이머·등장 대사 시작 + 효과음(tpSndStageGo)
   · 안전장치: 버튼을 안 눌러도 6초(TP_BANNER_AUTO_MS) 뒤 자동으로 닫히고 시작 — 남은 초 + 줄어드는 막대 표시
   · 배너 바깥(어두운 화면)을 탭해도 닫히지 않음 — 버튼만 동작 · 영어 모드(TP.mode === "en")는 영어 라벨 */
var TP_BANNER_TIMER = null;
var TP_BANNER_TICK = null;
var TP_BANNER_AUTO_MS = 6000;
function tpStageBannerHide(){
  if(TP_BANNER_TIMER){ clearTimeout(TP_BANNER_TIMER); TP_BANNER_TIMER = null; }
  if(TP_BANNER_TICK){ clearInterval(TP_BANNER_TICK); TP_BANNER_TICK = null; }
  var o = document.getElementById("tpStageBanner");
  if(o && o.parentNode) o.parentNode.removeChild(o);
}
function tpStageText(kind, stage, mode){
  var en = (mode === "en"), nm = tpStageName(stage, en);
  if(kind === "elite") return en ? ("⚡ " + nm + " · Elite Incoming!") : ("⚡ " + nm + " · 엘리트를 무찌르러 가자!");
  if(kind === "boss") return en ? ("👑 " + nm + " · Boss Alert!") : ("👑 " + nm + " · 보스가 나타났다!");
  return en ? "🎉 Boss defeated! Next adventure!" : "🎉 보스 격파! 다음 모험으로!";
}
function tpStageSub(kind, stage, mode){
  /* 🔤 v3.6.122 — 탄별 단어 길이 규칙을 안내문에도 · 🎯 v3.6.125 — "1탄 (2회차)" 표시 */
  var en = (mode === "en"), nm = tpStageName(stage, en);
  if(kind === "elite") return en ? (nm + " · 4~6 letter words · Beat the Elite! (HP 3~5)") : (nm + " · 4글자 단어 · HP 3~5 엘리트 괴물을 무찌르자!");
  if(kind === "boss") return en ? (nm + " · 5~7 letter words + a sentence · Beat the Boss! (HP 10)") : (nm + " · 4~5글자 단어 + 마지막 문장 · HP 10 보스를 마지막 일격으로!");
  return en ? (nm + " · 3~5 letter words!") : (nm + " · 2~3글자 쉬운 단어들이 기다려!");
}
function tpStageBtnText(kind, stage, mode){
  var en = (mode === "en");
  if(kind === "elite") return en ? "⚔️ Let's go!" : "⚔️ 무찌르러 가자!";
  if(kind === "boss") return en ? "👑 Face the boss!" : "👑 보스에게 도전!";
  return en ? "🚀 Keep going!" : "🚀 계속 모험하기!";
}
function tpStagebResume(by){
  /* 배너를 닫고 그 순간부터 게임 시작 (버튼 클릭 'btn' 또는 6초 자동 'auto') */
  var wasHold = !!(TP && TP.paused);
  tpStageBannerHide();
  if(!wasHold) return;
  TP.paused = false;
  if(!TP.started || TP.done) return;
  TP.wordT0 = Date.now();                            /* 🚀 하강·타이머는 버튼을 누른 이 순간부터 */
  var sp = document.getElementById("tpSpace"); if(sp){ sp.classList.remove("tp-hold"); sp.setAttribute("data-paused", "0"); }   /* CSS 하강 animation-play-state 재개 */
  tpFocus();
  tpCollideArm();
  try{ tpSndStageGo(); }catch(e){}
  try{ tpFitSpace(); }catch(e){}
  try{ setTimeout(function(){ if(TP.started && !TP.done && !TP.paused && TP.i === 0) mobSay(TP.game || ("tp_" + TP.mode), "enter", "#tpSpace", !!(TP.foes[0] && TP.foes[0].boss), {corner:"tr", padTop:28}); }, 70); }catch(e){}   /* 💬 등장 대사는 버튼 누른 뒤에 */
  tpShipStartSay();   /* 🚀💬 v3.6.122 — 보스 등장·시작 한 마디 */
}
function tpStageBannerShow(kind, stage, mode, hold){
  try{
    var en = (mode === "en");
    var secs = Math.round(TP_BANNER_AUTO_MS / 1000);
    tpStageBannerHide();
    hold = !!hold;
    if(hold && typeof TP !== "undefined" && TP.started && !TP.done){
      TP.paused = true;
      TP.wordT0 = 0;                                  /* 경과 0 — 괴물은 맨 위에서 기다림 */
      tpCollideCancel();
      var inp0 = document.getElementById("tyin");
      if(inp0 && document.activeElement === inp0){ try{ inp0.blur(); }catch(e){} }   /* 배너 동안 키보드가 올라와 있지 않게 */
      try{ var mb0 = document.getElementById("mobSay"); if(mb0 && mb0.parentNode) mb0.parentNode.removeChild(mb0); }catch(e){}   /* 남아 있던 말풍선 정리 */
      try{ tpShipSayHide(); }catch(e){}   /* 🚀💬 v3.6.122 — 래현 호 말풍선도 정리 */
    }
    var el = document.createElement("div");
    el.id = "tpStageBanner";
    el.className = "tp-stageb " + (kind === "boss" ? "boss" : (kind === "elite" ? "elite" : "normal")) + (hold ? " hold" : "");
    el.setAttribute("role", "status");
    el.setAttribute("data-stage", String(stage));
    el.setAttribute("data-kind", String(kind || "normal"));
    el.setAttribute("data-hold", hold ? "1" : "0");
    el.setAttribute("data-auto-ms", String(TP_BANNER_AUTO_MS));
    el.style.setProperty("--tp-stageb-auto", (TP_BANNER_AUTO_MS / 1000) + "s");
    el.innerHTML = '<div class="tp-stageb-box">'
      + '<div class="tp-stageb-main">' + esc(tpStageText(kind, stage, mode)) + '</div>'
      + '<div class="tp-stageb-sub">' + esc(tpStageSub(kind, stage, mode)) + '</div>'
      + '<button type="button" class="tp-stageb-btn" id="tpStagebBtn">' + esc(tpStageBtnText(kind, stage, mode)) + '</button>'
      + '<div class="tp-stageb-auto" aria-hidden="true"><i class="tp-stageb-bar"></i></div>'
      + '<div class="tp-stageb-hint">' + (en ? ('Auto-start in <b id="tpStagebSec">' + secs + '</b>s!') : ('<b id="tpStagebSec">' + secs + '</b>초 뒤 자동으로 시작돼!')) + '</div>'
      + '</div>';
    var btn = el.querySelector("#tpStagebBtn");
    if(btn) btn.addEventListener("click", function(ev){
      try{ ev.preventDefault(); ev.stopPropagation(); }catch(e){}
      if(hold) tpStagebResume("btn"); else tpStageBannerHide();   /* 배너 바깥 탭으로는 닫히지 않음 — 버튼만 동작 */
    });
    (document.body || document.documentElement).appendChild(el);
    if(hold){
      TP_BANNER_TIMER = setTimeout(function(){ TP_BANNER_TIMER = null; try{ tpStagebResume("auto"); }catch(e){} }, TP_BANNER_AUTO_MS);
      var left = secs;
      TP_BANNER_TICK = setInterval(function(){
        left--;
        var s = document.getElementById("tpStagebSec");
        if(s) s.textContent = String(Math.max(0, left));
        if(left <= 0 && TP_BANNER_TICK){ clearInterval(TP_BANNER_TICK); TP_BANNER_TICK = null; }
      }, 1000);
    }else{
      TP_BANNER_TIMER = setTimeout(function(){ TP_BANNER_TIMER = null; try{ tpStageBannerHide(); }catch(e){} }, TP_BANNER_AUTO_MS);
    }
    if(btn){ try{ btn.focus({preventScroll:true}); }catch(e){ try{ btn.focus(); }catch(e2){} } }   /* Enter·스페이스로도 누르기 */
  }catch(e){}
}
function tpPickMon(list, excludeId){
  var c = (list || []).filter(function(m){ return m && m.id !== excludeId; });
  if(!c.length) c = (list || []).slice();
  if(!c.length) return null;
  return c[Math.floor(Math.random() * c.length)];
}
function tpFoeRow(m, hp, hpMax){
  hpMax = Math.max(1, Number(hpMax) || 1);
  hp = Math.max(1, Math.min(hpMax, Number(hp) || 1));
  return { id:m.id, folder:m.folder || "assets/space/", file:(m.folder || "assets/space/") + m.file, name:m.name,
           tier:m.tier, boss:(m.tier === "boss"), elite:(m.tier === "elite"), key:m.id, hp:hp, hpMax:hpMax };
}
function tpFoeHp(foe){
  var hpMax = Math.max(1, Number(foe && foe.hpMax) || 1);
  var hp = Math.max(1, Math.min(hpMax, Number(foe && foe.hp) || 1));
  return {hp:hp, hpMax:hpMax};
}
function tpBuildFoes(mode){
  var game = (mode === "en") ? "tp_en" : "tp_ko";
  var pool = mobPool(game);
  TP.game = game; TP.dayRun = 0; TP.leadTier = ""; TP.raidKind = "";
  if(!pool.length) return [];
  var log = mobLogLoad(), g = mobGameState(log, game);
  var dayRun = (Number(log.tyRun) || 0) + 1;      /* 🔄 v3.6.122 — 한국어·영어 공용 탄 번호(완주한 세트 수 + 1) · 날짜가 아니라 엄마 🔄 완료 리셋 때만 1탄으로 */
  TP.dayRun = dayRun;
  var n = Math.max(1, Number(TYPE_SET_N) || 10);
  var kind = tpRaidKind(dayRun);
  TP.raidKind = kind;
  var bosses = pool.filter(function(m){ return m.tier === "boss"; });
  var elites = pool.filter(function(m){ return m.tier === "elite"; });
  var normals = pool.filter(function(m){ return m.tier === "normal"; });
  var out = [];
  if(kind === "normal" && normals.length){
    /* 🎯 1탄(일반) — 일반 괴물을 한 마리씩 골고루(10종이면 10문제 모두 다른 괴물!) · 모두 HP 1 */
    var bag = shuffle(normals);
    if(bag.length > 1 && bag[0].id === g.lastMobId){ var tmpB = bag[0]; bag[0] = bag[1]; bag[1] = tmpB; }
    for(var nni = 0; nni < n; nni++){
      var nmg = bag[nni % bag.length];
      if(!nmg) break;
      out.push(tpFoeRow(nmg, 1, 1));
    }
    if(out.length){
      TP.leadTier = "normal";
      g.lastMobId = out[out.length - 1].id;
    }
    mobLogSave(log);
    return out;
  }
  if(kind === "boss" && bosses.length){
    var boss = tpPickMon(bosses, g.lastBossId) || tpPickMon(pool, g.lastMobId) || pool[0];
    var hpMax = Math.max(1, Math.min(10, n));               /* n ≥ 10 → HP 10 · n < 10 → n (마지막 문제에서 딱 죽게) */
    for(var bi = 0; bi < n; bi++) out.push(tpFoeRow(boss, hpMax - bi, hpMax));
    g.lastBossId = boss.id; g.lastMobId = boss.id;
    TP.leadTier = "boss";
    mobLogSave(log);
    return out;
  }
  /* ⚡ 엘리트 세트 — 엘리트 1~2마리(HP 3~5 · 남은 문제 수로 클램프) + 남은 문제는 일반 괴물(HP 1) */
  var budget = n, seq = [], prev = g.lastMobId || "";
  var eliteCap = 2;
  while(budget >= 3 && seq.length < eliteCap){
    if(seq.length >= 1 && Math.random() < 0.45) break;
    var e = tpPickMon(elites, prev) || tpPickMon(pool, prev);
    if(!e) break;
    var hp = 3 + Math.floor(Math.random() * 3);              /* 3·4·5 */
    if(hp > budget) hp = budget;                             /* 남은 문제 수보다 크면 자동 클램프 */
    if(seq.length >= 1 && hp >= budget) hp = budget - 1;     /* 두 번째 엘리트 뒤에 일반 괴물 한 마리는 남김 */
    if(seq.length >= 1 && hp < 3) break;
    if(hp < 1) break;
    seq.push({m:e, hp:hp});
    prev = e.id;
    budget -= hp;
  }
  var guard = 0;
  while(budget > 0 && guard < 30){
    guard++;
    var nm = tpPickMon(normals.length ? normals : pool, prev) || pool[0];
    if(!nm) break;
    seq.push({m:nm, hp:1});
    prev = nm.id;
    budget -= 1;
  }
  seq.forEach(function(s){
    for(var k = 0; k < s.hp; k++) out.push(tpFoeRow(s.m, s.hp - k, s.hp));
  });
  while(out.length < n){                                     /* 안전 빈칸 — 남은 칸은 일반 괴물 HP 1 */
    var fb = tpPickMon(normals.length ? normals : pool, prev) || pool[0];
    if(!fb) break;
    out.push(tpFoeRow(fb, 1, 1)); prev = fb.id;
  }
  if(out.length > n) out = out.slice(0, n);
  if(out.length){
    TP.leadTier = out[0].tier || "normal";
    g.lastMobId = out[out.length - 1].id;
  }
  mobLogSave(log);
  return out;
}
function tpFoeObj(i){
  i = Math.abs(Number(i) || 0);
  if(TP && TP.foes && TP.foes[i]) return TP.foes[i];   /* 👾 v3.6.122 — 이번 판 문제별 괴물(HP) */
  if(i >= TYPE_SET_N - 1){
    var bh = Math.max(1, Math.min(10, TYPE_SET_N));
    return {file:TP_SPACE_BOSS.file, name:TP_SPACE_BOSS.name, boss:true, elite:false, tier:"boss", key:"ko_boss_mother", id:"ko_boss_mother", hp:bh, hpMax:bh};
  }
  var k = i % 3;
  return {file:TP_SPACE_ALIENS[k].file, name:TP_SPACE_ALIENS[k].name, boss:false, elite:false, tier:"normal", key:"alien" + (k + 1), id:"alien" + (k + 1), hp:1, hpMax:1};
}
function tpDur(it){
  var pts = Number(tpWordPts(it)) || 0;
  if(it && it.kind === "sent") return Math.max(24, Math.min(60, 15 + 2.4 * pts));   /* 🔤 v3.6.122 — 속담·격려 문장은 넉넉하게 (최대 60초) */
  return Math.max(10, Math.min(28, 10 + 1.5 * pts));
}
/* ══════════ 🫧 v3.6.114 — 타자 버블슈터형 우주 디펜스 (레이아웃·조준·피격 연출) ══════════
   · 우리 우주선은 무대 아래쪽 가운데 고정(발사대) — 괴물의 현재 중심을 향해 atan2(dy,dx)+90° 로 부드럽게 회전 조준
   · 괴물은 무대 위쪽 5개 레인(18·34·50·66·82%) 가방에서 매번 다른 레인으로 → 아래로 수직 하강 (연속 같은 레인 0)
   · 단어·뜻 카드(.tp-scard)는 괴물 바로 아래 · 좌우는 무대 안으로 자동 보정 · 하강 끝은 우주선 바로 위(겹침 0)
   · 좌표는 tpLaneLayout() 이 실측(W·H·카드 크기·우주선 크기)해서 CSS 변수로 설정 */
var TP_LANES = [0.18, 0.34, 0.50, 0.66, 0.82];
function tpLaneShuffle(prev){
  var a = [0,1,2,3,4];
  for(var i = a.length - 1; i > 0; i--){ var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
  if(prev >= 0 && a[0] === prev){ var k = a[0]; a[0] = a[1]; a[1] = k; }   /* 연속 같은 레인 0 */
  return a;
}
function tpLaneNext(){
  if(!TP.laneBag || !TP.laneBag.length) TP.laneBag = tpLaneShuffle((typeof TP.laneI === "number") ? TP.laneI : -1);
  TP.laneI = TP.laneBag.shift();
  return TP.laneI;
}
function tpLaneNow(){ return (TP_LANES[TP.laneI] != null) ? TP_LANES[TP.laneI] : 0.5; }
function tpRectHit(a, b, gap){
  gap = Number(gap) || 0;
  return !(a[2] + gap <= b[0] || a[0] - gap >= b[2] || a[3] + gap <= b[1] || a[1] - gap >= b[3]);
}
/* 지금 이 순간 괴물이 어디쯤 왔는지(0~1) — 정답으로 멈춘 순간이면 TP.fx.p, 아니면 경과 시간으로 */
function tpProgressNow(){
  if(TP.locked && TP.fx && TP.fx.kind === "hit") return Math.max(0.05, Math.min(1, Number(TP.fx.p) || 0.5));
  var dur = tpDur(tpItem()) * 1000;
  if(!(dur > 0)) return 0;
  return Math.max(0, Math.min(1, (Date.now() - (Number(TP.wordT0) || Date.now())) / dur));
}
function tpLaneLayout(keepTiny){
  try{
    var sp = document.getElementById("tpSpace"); if(!sp) return null;
    var W = sp.clientWidth, H = sp.clientHeight;
    if(W < 80 || H < 80) return null;
    if(!keepTiny && sp.classList.contains("tp-tiny")) sp.classList.remove("tp-tiny");   /* 키보드가 내려가 무대가 커지면 원래 크기로 다시 시도 */
    var foe = sp.querySelector(".tp-sfoe"); if(!foe) return null;
    var img = foe.querySelector(".tp-salien");
    var card = foe.querySelector(".tp-scard");
    var wd = foe.querySelector(".tp-sword");
    var shipEl = sp.querySelector(".tp-sship");
    var pad = 4, cx = W / 2;
    var cs = getComputedStyle(sp);
    var gap = parseFloat(cs.getPropertyValue("--tp-card-gap")) || 8;
    var sayBand = parseFloat(cs.getPropertyValue("--tp-say-band")) || 44;   /* 💬 v3.6.122 — 상단 HUD 아래 고정 말풍선 자리(괴물은 이 아래에서 출발) */
    var maxCardW = Math.max(120, Math.min(W - pad * 2, Math.round(Math.min(W * 0.66 + 20, 460))));
    if(wd){
      wd.style.fontSize = "";
      if(card) card.style.maxWidth = maxCardW + "px";
      var ww = wd.offsetWidth || 0;
      if(ww > maxCardW - 4){
        var f0 = parseFloat(getComputedStyle(wd).fontSize) || 24;
        wd.style.fontSize = Math.max(11, Math.floor(f0 * (maxCardW - 6) / ww)) + "px";
      }
    }
    /* 아래쪽 가운데 고정 우주선 — 실제 크기·중심(cy = shipCy) 실측 */
    var ss = shipEl ? Math.max(shipEl.offsetWidth, shipEl.offsetHeight) : (parseFloat(cs.getPropertyValue("--tp-ship-size")) || 72);
    var shipR = ss / 2;
    var cy = shipEl ? (shipEl.offsetTop + shipEl.offsetHeight / 2) : (H - shipR - 6);
    var shipTop = cy - shipR;
    var ah = img ? (img.offsetHeight || 60) : 60;
    var iw = img ? (img.offsetWidth || ah) : ah;        /* 이미지 로드 전에는 auto 너비가 0 → 정사각으로 간주 */
    if(img && !img.complete && !img._tpOnload){
      img._tpOnload = true;
      img.addEventListener("load", function(){ try{ tpFitSpace(); }catch(e){} }, {once:true});   /* 이미지가 도착하면 그 크기로 다시 배치 */
    }
    var cw = card ? Math.min(card.offsetWidth || 0, maxCardW) : 0;
    var ch = card ? (card.offsetHeight || 0) : 0;
    /* 상단 HUD 칩(언어·BOSS·COMBO·EXP) — 괴물은 칩 아래에서 시작 */
    var hudB = 0;
    var huds = sp.querySelectorAll(".tp-shud-tl, .tp-shud-tr, .tp-shp");
    for(var hi = 0; hi < huds.length; hi++){
      var hr = huds[hi]; if(!hr) continue;
      var hb = hr.offsetTop + hr.offsetHeight;
      if(hb > hudB) hudB = hb;
    }
    var minX = iw / 2 + pad, maxX = W - iw / 2 - pad;
    if(minX > maxX) minX = maxX = cx;
    /* 레인 x — 위쪽 5개 레인(18·34·50·66·82%) · 괴물이 무대 밖으로 안 잘리게 보정 */
    var sx = Math.round(W * tpLaneNow());
    sx = Math.max(minX, Math.min(maxX, sx));
    var ex = sx;                                   /* 아래로 수직 하강 */
    var sy = hudB + 4 + sayBand + ah / 2;          /* 💬 v3.6.122 — HUD 칩 바로 아래 고정 말풍선 자리 아래에서 출발 */
    sp.setAttribute("data-hudb", String(Math.round(hudB)));   /* 고정 말풍선이 HUD 바로 아래에 뜨도록 mobSayPlace 가 읽는다 */
    /* 하강 끝: 카드 아래쪽이 우주선 바로 위에 멈춤 (괴물·카드 ↔ 우주선 겹침 0) */
    var ey = shipTop - 8 - (gap + ch) - ah / 2;
    var tiny = sp.classList.contains("tp-tiny");
    if(ey - sy < (tiny ? 16 : 28)){
      if(!tiny){ sp.classList.add("tp-tiny"); return tpLaneLayout(true); }
      ey = Math.max(sy + 12, Math.min(H - pad - ah / 2, ey));
    }
    /* 카드 좌우 보정 — 긴 영단어도 무대 밖 잘림 0 */
    function cardLeft(ax){ return Math.max(pad, Math.min(W - pad - cw, ax - cw / 2)); }
    var p = tpProgressNow();
    var hx = sx + (ex - sx) * p, hy = sy + (ey - sy) * p;
    var dxs = cardLeft(sx) - (sx - cw / 2), dxe = cardLeft(ex) - (ex - cw / 2), dxh = cardLeft(hx) - (hx - cw / 2);
    /* 우주선 조준각: 아래 중앙 우주선 중심 → 괴물 현재 중심 (우주선 이미지 위쪽이 정면 → +90° 보정) */
    var ang = Math.atan2(hy - cy, hx - cx) * 180 / Math.PI + 90;
    if(ang > 180) ang -= 360;
    if(ang < -180) ang += 360;
    foe.style.setProperty("--sx", sx.toFixed(1));
    foe.style.setProperty("--sy", sy.toFixed(1));
    foe.style.setProperty("--ex", ex.toFixed(1));
    foe.style.setProperty("--ey", ey.toFixed(1));
    foe.style.setProperty("--hx", hx.toFixed(1));
    foe.style.setProperty("--hy", hy.toFixed(1));
    if(card){
      card.style.setProperty("--dxs", dxs.toFixed(1) + "px");
      card.style.setProperty("--dxe", dxe.toFixed(1) + "px");
      card.style.setProperty("--dxh", dxh.toFixed(1) + "px");
    }
    sp.style.setProperty("--ship-ang", ang.toFixed(1) + "deg");
    sp.setAttribute("data-ang", ang.toFixed(1));
    /* 레이저·폭발 좌표 (px) — 정답 순간이면 괴물이 멈춘 (hx,hy) 기준 */
    sp.style.setProperty("--fx-x", hx.toFixed(1) + "px");
    sp.style.setProperty("--fx-y", hy.toFixed(1) + "px");
    /* HIT 팝업은 괴물 자리에서 톡 — 무대 밖으로 안 잘리게 살짝 안쪽으로 보정 */
    sp.style.setProperty("--pop-x", Math.max(62, Math.min(W - 62, hx)).toFixed(1) + "px");
    sp.style.setProperty("--pop-y", Math.max(56, Math.min(H - 56, hy)).toFixed(1) + "px");
    var ddx = hx - cx, ddy = hy - cy, dist = Math.sqrt(ddx * ddx + ddy * ddy) || 1;
    var lang = Math.atan2(ddy, ddx) * 180 / Math.PI;
    var l0 = ss * 0.36, l1 = Math.max(l0 + 8, dist - ah * 0.32);
    var lox = cx + (ddx / dist) * l0, loy = cy + (ddy / dist) * l0;
    sp.style.setProperty("--las-x", lox.toFixed(1) + "px");
    sp.style.setProperty("--las-y", loy.toFixed(1) + "px");
    sp.style.setProperty("--las-len", Math.max(8, l1 - l0).toFixed(1) + "px");
    sp.style.setProperty("--las-ang", lang.toFixed(1) + "deg");
    TP.lay = {W:W, H:H, cx:cx, cy:cy, sx:sx, sy:sy, ex:ex, ey:ey, hx:hx, hy:hy, p:p, travel:(ey - sy),
              iw:iw, ah:ah, cw:cw, ch:ch, gap:gap, ss:ss, shipR:shipR, shipTop:shipTop, ang:ang, lane:TP.laneI, hudB:hudB, sayBand:sayBand};
    TP.shipAng = ang;
    /* 💬 v3.6.122 — 레이아웃이 바뀌면(키보드 열림·회전·창 크기) 떠 있는 말풍선들도 새 자리로 다시 붙임 */
    try{
      var mb1 = document.getElementById("mobSay");
      if(mb1 && mb1.classList.contains("on") && mb1.classList.contains("tp-fixed")) mobSayPlace(mb1, "#tpSpace", mb1.classList.contains("boss"), {corner:"tr"});
      var sb1 = document.getElementById("tpShipSay");
      if(sb1 && sb1.classList.contains("on")) tpShipSayPlace(sb1);
    }catch(e){}
    return TP.lay;
  }catch(e){ return null; }
}
/* 하강 중 우주선이 괴물의 현재 중심을 계속 따라 조준 — 110ms 마다 --ship-ang 갱신(CSS transition 이 부드럽게 회전) */
function tpAimTick(){
  if(!TP.started || TP.done || TP.locked || TP.paused) return;
  var sp = document.getElementById("tpSpace"); if(!sp) return;
  var L = TP.lay; if(!L) return;
  var p = tpProgressNow();
  var hx = L.sx + (L.ex - L.sx) * p, hy = L.sy + (L.ey - L.sy) * p;
  var ang = Math.atan2(hy - L.cy, hx - L.cx) * 180 / Math.PI + 90;
  if(ang > 180) ang -= 360;
  if(ang < -180) ang += 360;
  L.hx = hx; L.hy = hy; L.p = p; L.ang = ang;
  TP.shipAng = ang;
  sp.style.setProperty("--ship-ang", ang.toFixed(1) + "deg");
  sp.setAttribute("data-ang", ang.toFixed(1));
  var ddx = hx - L.cx, ddy = hy - L.cy, dist = Math.sqrt(ddx * ddx + ddy * ddy) || 1;
  var lang = Math.atan2(ddy, ddx) * 180 / Math.PI, l0 = L.ss * 0.36, l1 = Math.max(l0 + 8, dist - L.ah * 0.32);
  sp.style.setProperty("--las-x", (L.cx + ddx / dist * l0).toFixed(1) + "px");
  sp.style.setProperty("--las-y", (L.cy + ddy / dist * l0).toFixed(1) + "px");
  sp.style.setProperty("--las-len", Math.max(8, l1 - l0).toFixed(1) + "px");
  sp.style.setProperty("--las-ang", lang.toFixed(1) + "deg");
  sp.style.setProperty("--fx-x", hx.toFixed(1) + "px");
  sp.style.setProperty("--fx-y", hy.toFixed(1) + "px");
  sp.style.setProperty("--pop-x", Math.max(62, Math.min(L.W - 62, hx)).toFixed(1) + "px");
  sp.style.setProperty("--pop-y", Math.max(56, Math.min(L.H - 56, hy)).toFixed(1) + "px");
}
function tpAimStop(){ if(TP.aimT){ clearInterval(TP.aimT); TP.aimT = null; } }
function tpAimStart(){
  if(TP.aimT) return;
  TP.aimT = setInterval(function(){
    try{
      if(!TP.started || TP.done || !document.getElementById("tpSpace")){ tpAimStop(); return; }
      tpAimTick();
    }catch(e){}
  }, 110);
}
/* 괴물 도착(시간초과·충돌) · 오답 순간: 괴물이 붉은 반격 빔 → 가운데 우주선 피격 플래시 + 흔들림 + 💔 (페널티 없음) */
function tpCounterFx(kind){
  try{
    var sp = $("#tpSpace"); if(!sp) return;
    var L = TP.lay || tpLaneLayout(); if(!L) return;
    var cx = L.cx, cy = L.cy;
    var p = (kind === "collide") ? 1 : tpProgressNow();
    var hx = L.sx + (L.ex - L.sx) * p, hy = L.sy + (L.ey - L.sy) * p;
    var dx = cx - hx, dy = cy - hy, dist = Math.sqrt(dx * dx + dy * dy) || 1;
    var ang = Math.atan2(dy, dx) * 180 / Math.PI;
    var a0 = L.ah * 0.28;
    var len = Math.max(12, dist - a0 - L.shipR * 0.55);
    var ox = hx + (dx / dist) * a0, oy = hy + (dy / dist) * a0;
    sp.style.setProperty("--cl-x", ox.toFixed(1) + "px");
    sp.style.setProperty("--cl-y", oy.toFixed(1) + "px");
    sp.style.setProperty("--cl-len", len.toFixed(1) + "px");
    sp.style.setProperty("--cl-ang", ang.toFixed(1) + "deg");
    sp.style.setProperty("--fx-x", hx.toFixed(1) + "px");
    sp.style.setProperty("--fx-y", hy.toFixed(1) + "px");
    var pop = sp.querySelector(".tp-spop"); if(pop) pop.textContent = (kind === "collide") ? "💥" : "💢";
    sp.classList.remove("tp-miss", "tp-collide");
    void sp.offsetWidth;
    sp.classList.add(kind === "collide" ? "tp-collide" : "tp-miss");
    sp.dataset.fx = kind;
    try{ tpSndCounter(); }catch(e){}
    if(sp._tpMissT){ clearTimeout(sp._tpMissT); sp._tpMissT = null; }
    sp._tpMissT = setTimeout(function(){
      try{
        sp._tpMissT = null;
        sp.classList.remove("tp-miss", "tp-collide");
        if(sp.dataset.fx === kind) sp.dataset.fx = "";
      }catch(e){}
    }, 700);
    try{ tpShipHurtSay(); }catch(e){}   /* 🚀💬 v3.6.122 — 피격(오답·패스·충돌) → 래현 호 위로 대사 (6초에 한 번 아껴서) */
  }catch(e){}
}
function tpSpaceMiss(){ tpCounterFx("miss"); }
/* 괴물이 방패에 닿을 때까지 정답을 못 치면 한 번 반격 (시간초과 · 페널티 없음) */
function tpCollideCancel(){ if(TP.collideT){ clearTimeout(TP.collideT); TP.collideT = null; } }
function tpCollideArm(){
  tpCollideCancel();
  if(!TP.started || TP.done || TP.paused) return;
  var idx = TP.i;
  var ms = Math.max(800, tpDur(tpItem()) * 1000 + 60);
  TP.collideT = setTimeout(function(){
    TP.collideT = null;
    if(!TP.started || TP.done || TP.locked || TP.paused || TP.i !== idx) return;
    tpCounterFx("collide");
  }, ms);
}
/* v3.6.40 — "잘 치고 있어!" 앞부분 일치 판정
   한글은 자모 단위로 분해해 비교합니다: 학교 → ㅎㅏㄱㄱㅛ, 입력 'ㅎ'·'하'·'학' 모두 앞부분과 일치 ✓ */
var TP_CHO = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ";var TP_JUNG = "ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ";var TP_JONG = ["","ㄱ","ㄲ","ㄳ","ㄴ","ㄵ","ㄶ","ㄷ","ㄹ","ㄺ","ㄻ","ㄼ","ㄽ","ㄾ","ㄿ","ㅀ","ㅁ","ㅂ","ㅄ","ㅅ","ㅆ","ㅇ","ㅈ","ㅊ","ㅋ","ㅌ","ㅍ","ㅎ"];var TP_JAMO_SPLIT = {"ㄳ":"ㄱㅅ","ㄵ":"ㄴㅈ","ㄶ":"ㄴㅎ","ㄺ":"ㄹㄱ","ㄻ":"ㄹㅁ","ㄼ":"ㄹㅂ","ㄽ":"ㄹㅅ","ㄾ":"ㄹㅌ","ㄿ":"ㄹㅍ","ㅀ":"ㄹㅎ","ㅄ":"ㅂㅅ",
  "ㅘ":"ㅗㅏ","ㅙ":"ㅗㅐ","ㅚ":"ㅗㅣ","ㅝ":"ㅜㅓ","ㅞ":"ㅜㅔ","ㅟ":"ㅜㅣ","ㅢ":"ㅡㅣ"};function tpHangulJamo(s){
  var str = String(s == null ? "" : s), out = "";
  for(var i = 0; i < str.length; i++){
    var c = str.charCodeAt(i), ch = str.charAt(i);
    if(c >= 0xAC00 && c <= 0xD7A3){
      var v = c - 0xAC00, cho = Math.floor(v / 588), jung = Math.floor((v % 588) / 28), jong = v % 28;
      out += TP_CHO.charAt(cho) + TP_JUNG.charAt(jung) + (jong ? TP_JONG[jong] : "");
    }else if(c >= 0x3131 && c <= 0x3163){
      out += TP_JAMO_SPLIT[ch] || ch;
    }else if(!/\s/.test(ch)){
      out += (c >= 65 && c <= 90) ? ch.toLowerCase() : ch;
    }
  }
  return out;
}function tpPrefixOk(val, word){
  var v = tpNorm(val), w = tpNorm(word);
  if(!v || !w) return false;
  if(TP.mode === "en"){
    var a = v.toLowerCase(), b = w.toLowerCase();
    return a.length <= b.length && b.indexOf(a) === 0;
  }
  var ja = tpHangulJamo(v), jb = tpHangulJamo(w);
  return ja.length > 0 && ja.length <= jb.length && jb.indexOf(ja) === 0;
}/* ⌨️ 기록 — 오늘 세트 수 · 최고 타수(전체). 서버에는 hanjaRound.ty 로 함께 실립니다 */
function tpStatObj(){
  if(!S.typing || typeof S.typing !== "object") S.typing = {mode:"ko", day:"", sets:0, best:0};
  var st = S.typing;
  if(st.mode !== "en") st.mode = "ko";
  st.sets = Number(st.sets) || 0;
  st.best = Number(st.best) || 0;
  st.ts = Number(st.ts) || 0;   /* 🏅 v3.6.50 — 누적 완주 세트(뱃지 · 타자 세트 완주 티어) */
  st.tw = Number(st.tw) || 0;   /* 🏅 v3.6.50 — 누적 통과 타자 단어 */
  st.pf = Number(st.pf) || 0;   /* 🏅 v3.6.50 — 노스킵 퍼펙트 세트 */
  if(typeof st.day !== "string") st.day = "";
  return st;
}function typingAdoptServer(src){
  if(!src || typeof src !== "object") return;
  var st = tpStatObj();
  var day = String(src.day || "");
  var sets = Number(src.sets) || 0, best = Number(src.best) || 0;
  if(day && day === bonusDay() && day !== st.day){ st.day = day; st.sets = sets; }
  else if(day && day === st.day && sets > st.sets) st.sets = sets;
  if(best > st.best) st.best = best;
  if(src.mode === "en" || src.mode === "ko") st.mode = src.mode;
  ["ts", "tw", "pf"].forEach(function(k){ var v = Number(src[k]) || 0; if(v > (Number(st[k]) || 0)) st[k] = v; });   /* 🏅 v3.6.50 — 누적 기록은 큰 값만 */
}/* v3.6.39 — 시간·타수 표시는 뺐습니다(류류님 "시간이랑 타수는 안해도 될거같옹") */
function tpTickOff(){ if(TP.tick){ clearInterval(TP.tick); TP.tick = null; } }function tpFocus(){
  var el = $("#tyin"); if(!el) return;
  try{ el.focus({preventScroll:true}); }catch(e){ try{ el.focus(); }catch(e2){} }
}function tpKeepVisible(){ tpViewportFit(); }/* 🚀 v3.6.86 — 풀 아케이드: 키보드가 올라와도 무대·몬스터·단어·래현 호·조종석이 100% 보이게
   visualViewport 높이에 맞춰 학습 컨테이너(#study.typing)를 줄이고, 남는 높이만큼 #tpSpace 가 줄어듭니다.
   (키보드 높이 = innerHeight - visualViewport.height - visualViewport.offsetTop, 100px 넘으면 .kb-open) */
function tpFitSpace(){
  try{
    var sp = $("#tpSpace"); if(!sp) return;
    var h = sp.clientHeight || 0;
    if(!h) return;
    sp.style.setProperty("--tp-space-h", Math.round(h) + "px");
    tpLaneLayout();          /* 🧭 v3.6.113 — 360° 괴물·우주선·레이저 좌표를 실제 무대 크기로 다시 계산 */
  }catch(e){}
}
/* ⚡ v3.6.109 — Reading Planet 타자 입력 칸 0초 반응 (류류님: "타자치려고 칸을 눌렀을 때 반응이 넘 느려. 화면 크기 줄어드는데 딜레이가 길엉")
   · 폰에서 입력칸을 누르면 visualViewport 리사이즈가 끝날 때까지(한 박자 늦게) .kb-open 이 붙던 문제 해결.
   · pointerdown / focusin 이 걸리는 즉시(0ms · 같은 호출 안에서) .kb-open + body.rp-kb-open 을 붙여 화면이 바로 컴팩트 모드로 줄어듭니다.
   · blur(focusout) 땐 160ms 디바운스 뒤에 해제(다른 버튼을 잠깐 누르는 깜빡임 방지) — 그 사이 포커스가 입력칸으로 돌아오면 유지.
   · 높이(--kb-h 대신 study.style.height)는 visualViewport resize 가 들어올 때만 tpViewportFit 이 자연스럽게 보정합니다. */
var RP_KB_FAST = {on:false, t:null};
function rpKbFastReset(){ RP_KB_FAST.on = false; if(RP_KB_FAST.t){ clearTimeout(RP_KB_FAST.t); RP_KB_FAST.t = null; } }
function rpKbFastIsInput(t){ return !!(t && t.id && t.id.indexOf("rpin-") === 0); }
function rpKbFastOn(t){
  if(!rpKbFastIsInput(t)) return false;
  var study = $("#study");
  if(!study || !study.classList.contains("rp") || !study.classList.contains("rp-play")) return false;
  if(RP_KB_FAST.t){ clearTimeout(RP_KB_FAST.t); RP_KB_FAST.t = null; }
  RP_KB_FAST.on = true;
  study.classList.add("kb-open");
  try{ if(document.body) document.body.classList.add("rp-kb-open"); }catch(e){}
  return true;
}
function rpKbFastOffLater(){
  if(RP_KB_FAST.t){ clearTimeout(RP_KB_FAST.t); }
  RP_KB_FAST.t = setTimeout(function(){
    RP_KB_FAST.t = null;
    if(rpKbFastIsInput(document.activeElement)) return;      /* 포커스가 입력칸에 남아 있으면 그대로 유지 */
    RP_KB_FAST.on = false;
    tpViewportFit();                                         /* 키보드가 실제로 내려갔을 때(kb<=100)만 .kb-open 해제 */
  }, 160);
}
(function(){
  if(typeof document === "undefined" || !document.addEventListener) return;
  document.addEventListener("pointerdown", function(e){ try{ rpKbFastOn(e.target); }catch(x){} }, true);
  document.addEventListener("focusin", function(e){ try{ rpKbFastOn(e.target); }catch(x){} }, true);
  document.addEventListener("focusout", function(e){ try{ if(rpKbFastIsInput(e.target)) rpKbFastOffLater(); }catch(x){} }, true);
})();
function tpViewportFit(){
  try{
    var study = $("#study");
    if(!study) return;
    var vv = (typeof window !== "undefined") ? window.visualViewport : null;
    var isRpPlay = study.classList.contains("rp") && study.classList.contains("rp-play");
    var isDojo = study.classList.contains("dojo");        /* 🐉 v3.6.89 — 한자 수련장 ✍️ 쓰기 키보드(kb-open) */
    /* ⚡ v3.6.109 — 0초 반응으로 켠 .kb-open 은 입력칸이 더 이상 포커스가 아니고 해제 예약도 없을 때만 정리 */
    if(!isRpPlay || (!RP_KB_FAST.t && !rpKbFastIsInput(document.activeElement))) RP_KB_FAST.on = false;
    if((study.classList.contains("typing") || isRpPlay || isDojo) && vv){
      var kb = Math.max(0, (window.innerHeight || 0) - vv.height - (vv.offsetTop || 0));
      var open = kb > 100 || (isRpPlay && RP_KB_FAST.on);   /* ⚡ v3.6.109 — 포커스 즉시: 키보드가 아직 안 올라왔어도 컴팩트 유지 */
      study.classList.toggle("kb-open", open);
      try{ if(document.body) document.body.classList.toggle("rp-kb-open", !!(open && isRpPlay)); }catch(e){}   /* ✍️ v3.6.106 — Reading Planet 키보드가 올라오면 XP 배지를 숨겨 상단 ✕·진행바가 가려지지 않게 */
      if(open){
        study.style.height = Math.round(vv.height) + "px";
        study.style.top = Math.round(vv.offsetTop || 0) + "px";
        study.style.bottom = "auto";
      }else{
        study.style.height = ""; study.style.top = ""; study.style.bottom = "";
      }
    }else{
      study.classList.remove("kb-open");
      try{ if(document.body) document.body.classList.remove("rp-kb-open"); }catch(e){}
      study.style.height = ""; study.style.top = ""; study.style.bottom = "";
    }
    tpFitSpace();
  }catch(e){}
}(function(){
  if(!window.visualViewport || !window.visualViewport.addEventListener) return;
  var tm = null;
  function onV(){ clearTimeout(tm); tm = setTimeout(tpViewportFit, 40); }
  window.visualViewport.addEventListener("resize", onV);
  window.visualViewport.addEventListener("scroll", onV);
  window.addEventListener("resize", onV);
})();
/* ── 시작 · 다음 · 채점 ─────────────────────────── */
/* ⌨️ v3.6.103 — 로비 타자 도전 포탈을 누르면 중간 시작 카드 없이 바로 출격.
   같은 클릭 제스처(동기 스택) 안에서 tpStart → renderStudyTyping → tpFocus 로 키보드까지 즉시 열립니다.
   🔁 v3.6.122 — 중간에 나갔다 들어와도 이어 하지 않고 항상 1/10 새 한 판(랜덤 순서)으로 시작합니다. (openStudy 가 이미 새 판을 시작해 둠 · 안내 문구 0) */
function typingEnterDirect(){
  if(typeof TP === "undefined") return;
  if(TP.started && !TP.done){ if(!TP.paused) tpFocus(); return; }   /* ⚔️ v3.6.122 — 배너(일시정지) 중이면 키보드를 먼저 열지 않음 */
  tpStart(TP.mode || "ko");
}function tpStart(mode){
  if(mode !== "ko" && mode !== "en") mode = TP.mode || "ko";
  var st = tpStatObj();
  TP.mode = mode; st.mode = mode;
  TP.foes = tpBuildFoes(mode);                     /* 👾 v3.6.113 — 이번 판 괴물 10마리 (자동 교체 + 티어) · 👑⚡ v3.6.122 탄 번호/종류 먼저 결정 */
  TP.set = tpBuildSet(mode, TP.dayRun, TP.raidKind);   /* ⌨️ v3.6.122 — 스테이지별 문제: 엘리트 10번·보스 5번 고급 어휘 · 보스 10번 속담/격려 문장 · 영어 1탄은 짧은 단어 */
  TP.i = 0; TP.ok = 0; TP.miss = 0; TP.skips = 0; TP.combo = 0; TP.maxCombo = 0;
  TP.locked = false; TP.composing = false; TP.paused = false;
  TP.started = true; TP.done = false;
  TP.fb = ""; TP.fbOk = false; TP.gain = 0; TP.bonus = 0; TP.pendingSubmit = false; TP.cry = 0;
  TP.inLen = 0; TP.lastKeySnd = 0; TP.muteUntil = 0;
  TP.fx = null; TP.wordT0 = Date.now();            /* 🚀 v3.6.84 — 새 세트: 몬스터를 처음부터 다시 내려보냄 */
  TP.deathShown = false;
  TP.sayUsed = {}; TP.sayCombo = false; TP.shipSayAt = 0; TP.hurtSayAt = 0; TP.clearSay = "";   /* 🚀💬 v3.6.122 — 래현 호 대사: 한 판마다 풀에서 아껴 쓰기 */
  try{ tpShipSayHide(); }catch(e){}
  TP.laneBag = []; TP.laneI = -1; tpLaneNext();   /* 🫧 v3.6.114 — 첫 괴물 레인(위쪽 5레인 가방) */
  TP.lay = null; TP.shipPrev = (TP.shipAng != null) ? (Number(TP.shipAng).toFixed(1) + "deg") : "0deg";
  tpCollideCancel();
  var _inp0 = document.getElementById("tyin"); if(_inp0){ try{ _inp0.value = ""; }catch(e){} }
  try{ tptroHide(); }catch(e){}
  save();
  /* ⚔️ v3.6.122 — 2탄부터: "무찌르러 가자" 버튼 배너가 뜨는 동안 게임을 멈춰 둠 (버튼 클릭 또는 6초 자동으로 시작) */
  var _stageB = ((Number(TP.dayRun) || 1) >= 2);
  if(_stageB){ TP.paused = true; TP.wordT0 = 0; }   /* 하강·타이머 정지 — 버튼을 누른 순간부터 다시 흐름 */
  renderStudyTyping();
  if(_stageB){ tpStageBannerShow(TP.raidKind, TP.dayRun, TP.mode, true); return; }   /* 버튼 누를 때 tpFocus · tpCollideArm · mobSay */
  tpFocus();
  tpCollideArm();
  try{ setTimeout(function(){ if(TP.started && !TP.done && TP.i === 0) mobSay(TP.game || ("tp_" + TP.mode), "enter", "#tpSpace", !!(TP.foes[0] && TP.foes[0].boss), {corner:"tr", padTop:28}); }, 70); }catch(e){}   /* 💬 등장 대사 */
  tpShipStartSay();   /* 🚀💬 v3.6.122 — 게임 시작(첫 괴물) · 보스 등장 한 마디 */
}function tpNext(){
  TP.locked = false; TP.fb = ""; TP.fbOk = false; TP.pendingSubmit = false; TP.composing = false;
  TP.inLen = 0; TP.lastKeySnd = 0; TP.muteUntil = 0;
  TP.i++;
  if(TP.i >= TYPE_SET_N){ TP.i = TYPE_SET_N; tpFinish(); return; }
  tpLaneNext();                                     /* 🫧 v3.6.114 — 다음 괴물은 다른 레인에서 */
  tpCollideCancel();
  TP.fx = null; TP.wordT0 = Date.now();            /* 🚀 v3.6.84 — 다음 단어 = 새 몬스터가 위에서 다시 내려옴 */
  renderStudyTyping();
  /* 🚀 v3.6.86 — 모바일 한글 IME 조합 잔상이 다음 단어 입력창에 남지 않게 새 입력칸을 깨끗이 비움 */
  var inp = $("#tyin"); if(inp){ try{ inp.value = ""; inp.defaultValue = ""; }catch(e){} }
  tpFocus();
  tpCollideArm();
}/* v3.6.40 — 정답 순간 연출: 카드 바운스 + 황금 글로우 + 플로팅 점수 팝업 + 코인·반짝이 파티클 10~14개 */
function tpHitFx(it, gain, combo){
  try{
    var card = $("tpCard") || document.querySelector("#tpSpace") || document.querySelector("#stBody .stcard");
    if(card && $("tpCard")) card.classList.add("tp-hit");
    var n = Number(combo) || 1;
    var r = card ? card.getBoundingClientRect() : null;
    var space = !!document.getElementById("tpSpace");   /* 🚀 v3.6.84 — 우주 방어 무대가 점수·콤보 팝업을 보여 주므로 카드 위 플로팅 팝업은 생략 (카드 바운스·파티클은 그대로) */
    if(!space){
      var pop = document.createElement("div");
      pop.className = "tp-pop" + (n >= 3 ? " combo" : "");
      pop.textContent = n >= 3 ? ("🔥 " + n + "연속 +" + gain + " EXP!!") : ("+" + gain + " EXP! ✨");
      var cx = r ? (r.left + r.width / 2) : innerWidth / 2;
      var cy = r ? (r.top + Math.min(r.height * 0.34, 170)) : innerHeight * 0.34;
      pop.style.left = Math.round(cx) + "px";
      pop.style.top = Math.round(Math.max(90, cy)) + "px";
      document.body.appendChild(pop);
      setTimeout(function(){ try{ pop.remove(); }catch(e){} }, 1080);
    }
    if(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var pcx = r ? (r.left + r.width / 2) : innerWidth / 2;
    var pcy = r ? (r.top + r.height * 0.52) : innerHeight * 0.45;
    if(space && TP.lay && TP.fx){                 /* 🧭 v3.6.113 — 반짝이 파티클은 우주선이 아니라 맞은 괴물 자리에서 */
      var sr = document.getElementById("tpSpace").getBoundingClientRect();
      pcx = sr.left + TP.lay.hx; pcy = sr.top + TP.lay.hy;
    }
    var emo = n >= 3 ? ["⚡","✨","⭐","💥","🔥"] : ["⚡","✨","⭐","💥"];
    var cnt = 10 + Math.floor(Math.random() * 5);       /* 10~14개 */
    var dist0 = space ? 64 : 88, distR = space ? 72 : 112;   /* v3.6.84 — 무대 위로 튀지 않게 조금만 */
    var lift = space ? 14 : 46, liftR = space ? 22 : 44;
    for(var i = 0; i < cnt; i++){
      var p = document.createElement("i");
      p.className = "tp-par";
      p.textContent = emo[i % emo.length];
      var ang = (Math.PI * 2 * i) / cnt + (Math.random() * 0.46 - 0.23);
      var dist = dist0 + Math.random() * distR;
      p.style.left = Math.round(pcx + (Math.random() * 28 - 14)) + "px";
      p.style.top = Math.round(pcy + (Math.random() * 28 - 14)) + "px";
      p.style.fontSize = (17 + Math.floor(Math.random() * 14)) + "px";
      p.style.setProperty("--dx", (Math.cos(ang) * dist * 1.12).toFixed(0) + "px");
      p.style.setProperty("--dy", (Math.sin(ang) * dist - lift - Math.random() * liftR).toFixed(0) + "px");
      p.style.setProperty("--rot", (Math.random() * 360 - 180).toFixed(0) + "deg");
      p.style.animationDelay = (Math.random() * 0.05).toFixed(2) + "s";
      document.body.appendChild(p);
      (function(el){ setTimeout(function(){ try{ el.remove(); }catch(e){} }, 1120); })(p);
    }
  }catch(e){}
}function tpPass(){
  if(!TP.started || TP.done || TP.locked || TP.paused) return;
  var it = tpItem(); if(!it || !it.w) return;
  TP.locked = true;
  TP.composing = false; TP.pendingSubmit = false;   /* 🚀 v3.6.86 — 조합 중 정답이어도 바로 발사: 다음 단어를 새 입력칸으로 시작 */
  var _ci = $("#tyin"); if(_ci){ try{ _ci.value = ""; }catch(e){} }
  TP.ok++; TP.combo++;
  if(TP.combo > TP.maxCombo) TP.maxCombo = TP.combo;
  /* v3.6.39 — 단어 하나 맞힐 때마다 바로 지급: 한글 자모 수 · 영단어 글자 수 = +1P씩 (하루 제한 없음) */
  var gain = tpWordPts(it);
  TP.gain = (Number(TP.gain) || 0) + gain;
  addPoints(gain, "⌨️ 타자 연습 · " + (TP.mode === "en" ? "영단어 " : "한글 ") + it.w + " +" + gain + " EXP");
  TP.fbOk = true;
  TP.fb = "정답! +" + gain + " EXP" + (TP.combo >= 3 ? (" · 🔥 " + TP.combo + "연속!") : "");
  TP.lastKeySnd = Date.now(); TP.inLen = 0;      /* 채점 직후 자판 클릭음이 성공음과 겹치지 않게 */
  tpSndGood(TP.combo);
  tpCollideCancel();
  /* 🧭 v3.6.113 — 정답 순간: 우주선이 괴물 방향으로 조준(회전) → 레이저 빔 → 폭발: 괴물이 지금쯤 온 위치(--p 0~1)를 계산해 TP.fx 에 담아 렌더에서 한 번 소비
     👑⚡ v3.6.122 — HP 레이드: HP > 1 이면 안 죽고 제자리에서 피격 플래시 + 미세 흔들림 + 작은 스파크 + ⚡ HIT! -1 HP · HP 0 이면 폭발 + 사망 대사 */
  var pr = Math.max(0.06, Math.min(1, tpProgressNow()));
  var foe = tpFoeObj(TP.i), fh = tpFoeHp(foe);
  var hpBefore = fh.hp, hpMax = fh.hpMax, hpAfter = Math.max(0, hpBefore - 1);
  var lethal = (hpBefore <= 1);
  var isBoss = !!foe.boss;
  var isElite = !isBoss && (foe.tier === "elite" || hpMax > 1);
  var critHit = (TP.combo >= 3);
  TP.fx = {kind:"hit", gain:gain, combo:TP.combo, boss:isBoss, elite:isElite, crit:critHit, p:pr,
           hpBefore:hpBefore, hpAfter:hpAfter, hpMax:hpMax, lethal:lethal, tier:(foe.tier || (isBoss ? "boss" : "normal"))};
  tpSndLaser(lethal && isBoss, critHit || (lethal && hpMax > 1));
  renderStudyTyping();
  tpHitFx(it, gain, TP.combo);
  /* 🚀💬 v3.6.122 — 5연속 콤보에서 래현 호가 힘찬 한 마디 (한 판에 한 번) */
  if(TP.combo === 5 && !TP.sayCombo){
    TP.sayCombo = true;
    setTimeout(function(){ try{ if(TP.started && !TP.done) tpShipSay("combo", true); }catch(e){} }, 150);
  }
  /* 👾💬 v3.6.122 — 생존 피격 → 피격 리액션("아얏!" 등) · 처치 → 사망 대사(엘리트·보스 처치 또는 세트 마지막 괴물) */
  var game = TP.game || ("tp_" + TP.mode);
  if(lethal){
    var special = isBoss || hpMax > 1;
    if(special || TP.i >= TYPE_SET_N - 1){
      TP.deathShown = true;
      setTimeout(function(){ try{ mobSay(game, "death", "#tpSpace", isBoss, {corner:"tr", padTop:28}); }catch(e){} }, 40);
    }
  }else{
    setTimeout(function(){ try{ mobSay(game, "hurt", "#tpSpace", isBoss, {corner:"tr", padTop:28}); }catch(e){} }, 30);
  }
  setTimeout(function(){ if(TP.started && !TP.done) tpNext(); }, 480);
}function tpClearBad(){
  TP.fb = ""; TP.fbOk = false;
  var inp = $("#tyin"); if(inp) inp.classList.remove("bad");
  var box = document.querySelector(".tp-fb"); if(box){ box.className = "tp-fb"; box.textContent = ""; }
}function tpComboPaint(){
  var cb = document.querySelector(".tp-combo"); if(!cb) return;
  if(TP.combo >= 2){ cb.className = "tp-combo on"; cb.textContent = "🔥 " + TP.combo + "연속!"; }
  else{ cb.className = "tp-combo"; cb.textContent = ""; }
  var sc = document.querySelector("#tpSpace .tp-scombo");     /* 🚀 v3.6.84 — 무대 콤보 배지도 같이 */
  if(sc){ if(TP.combo >= 2) sc.textContent = "🔥 " + TP.combo + " COMBO!"; else if(sc.parentNode) sc.parentNode.removeChild(sc); }
}function tpMiss(){
  TP.miss++; TP.combo = 0; TP.fbOk = false; TP.fb = "아쉽다! 다시 써 봐";
  TP.lastKeySnd = Date.now(); TP.inLen = 0;      /* 자동 비우기(inp.value="") 때 타자 소리가 겹치지 않게 */
  tpSndBad();
  var inp = $("#tyin");
  if(inp){ inp.value = ""; inp.classList.add("bad"); try{ inp.focus({preventScroll:true}); }catch(e){} }
  var box = document.querySelector(".tp-fb"); if(box){ box.className = "tp-fb no"; box.textContent = TP.fb; }
  tpComboPaint();
  tpSpaceMiss();                                  /* 🚀 v3.6.84 — 무대가 가볍게 흔들림 (감점·페널티 없음) */
}/* v3.6.39 — 공백은 무시(.trim())하고 채점. 스페이스바·Enter(모바일 완료)·확인 버튼 모두 이 함수로 */
function tpCheck(){
  if(!TP.started || TP.done || TP.locked || TP.paused) return;
  TP.pendingSubmit = false;
  var inp = $("#tyin");
  var v = inp ? String(inp.value == null ? "" : inp.value).trim() : "";
  if(!v){ toast("단어를 써 봐!"); return; }
  if(tpSame(v, tpItem().w)) tpPass(); else tpMiss();
}function tpSubmit(){
  if(!TP.started || TP.done || TP.locked || TP.paused) return;
  if(TP.composing){ TP.pendingSubmit = true; return; }   /* 조합 중이면 조합 확정 뒤 tpCheck */
  tpCheck();
}function tpOnInput(v){
  if(!TP.started || TP.done || TP.locked || TP.paused) return;
  var it = tpItem(); if(!it || !it.w) return;
  if(tpSame(v, it.w)){ tpPass(); return; }        /* 🚀 v3.6.86 — 한글 IME 조합 중에도 정답과 일치하는 순간 확인 없이 자동 발사 */
  if(TP.fb && !TP.fbOk) tpClearBad();             /* 오답 표시는 다시 칠 때 지움 */
}/* v3.6.40 — 입력창 손맛: 타이핑 중 앞부분이 맞으면 은은한 하늘/초록빛 글로우 */
function tpPaintTyping(el){
  if(!el) return;
  var it = tpItem();
  var good = !!(it && it.w && !TP.locked && !TP.paused && tpPrefixOk(el.value, it.w));
  if(el.classList.contains("tp-good") !== good) el.classList.toggle("tp-good", good);
}/* v3.6.40 — 키를 누를 때마다 입력창이 미세하게 펄스 */
function tpInpTap(el){
  if(!el || TP.locked) return;
  try{
    if(el._tpTapT){ clearTimeout(el._tpTapT); el._tpTapT = null; }
    el.classList.remove("tp-tap");
    void el.offsetWidth;                            /* 리플로로 애니메이션을 매번 다시 시작 */
    el.classList.add("tp-tap");
    el._tpTapT = setTimeout(function(){ el._tpTapT = null; try{ el.classList.remove("tp-tap"); }catch(e){} }, 150);
  }catch(e){}
}/* ⌨️ v3.6.46 (#69911) — ⏭️ 건너뛰기는 문제 번호(TP.i · N/10 · 진행 바 · 점선 인디케이터)를 올리지 않고
   **지금 칸의 단어만** 풀에 있는 다른 단어로 바꿉니다. 이 세트에 아직 안 나온 단어(세트에 없는 단어 →
   뒤에 나올 단어 → 이미 나온 단어 순)를 우선 고릅니다. 그래서 10문제를 다 맞히고 완주하면
   +30P 완주 보너스와 🏆 트로피 축하도 그대로 받습니다. */
function tpSkip(){
  if(!TP.started || TP.done || TP.paused) return;
  var pool = tpPool(TP.mode);
  var curW = (tpItem() || {}).w;
  var inSet = {}, inShown = {};
  TP.set.forEach(function(x, i){
    if(!x || !x.w) return;
    inSet[x.w] = 1;
    if(i <= TP.i) inShown[x.w] = 1;
  });
  var notCur = function(x){ return !!(x && x.w && x.w !== curW); };
  var cand = pool.filter(function(x){ return notCur(x) && !inSet[x.w]; });       /* ① 이 세트에 아직 없는 단어 */
  if(!cand.length) cand = pool.filter(function(x){ return notCur(x) && !inShown[x.w]; }); /* ② 아직 안 나온 단어 */
  if(!cand.length) cand = pool.filter(notCur);                                   /* ③ 그 밖의 다른 단어 */
  if(!cand.length) return;                                                       /* 바꿀 단어가 없으면 그대로 */
  TP.skips++; TP.combo = 0; TP.locked = false; TP.fb = ""; TP.fbOk = false; TP.pendingSubmit = false; TP.composing = false;
  TP.inLen = 0; TP.lastKeySnd = 0; TP.muteUntil = 0;
  TP.set[TP.i] = cand[Math.floor(Math.random() * cand.length)];
  tpLaneNext();                                     /* 🫧 v3.6.114 — 바뀐 단어 = 다른 레인에서 새 괴물 */
  tpCollideCancel();
  TP.fx = null; TP.wordT0 = Date.now();            /* 🚀 v3.6.84 — 바뀐 단어 = 새 몬스터 */
  renderStudyTyping();
  var inp = $("#tyin"); if(inp){ try{ inp.value = ""; }catch(e){} }
  tpFocus();
  tpCollideArm();
  tpCounterFx("miss");      /* 🧭 v3.6.113 — 패스로 괴물을 놓치면 빈 괴물이 한 번 반격 (피격 플래시 + 💔 · 페널티 없음) */
}/* 🏆 v3.6.45 — 타자 연습 10문제 완주 트로피 축하 (bigCelebrate 스타일 · reward 느낌) */
var TPTRO_TIMER = null;function tptroHide(){
  if(TPTRO_TIMER){ clearTimeout(TPTRO_TIMER); TPTRO_TIMER = null; }
  var old = document.getElementById("tpTrophy");
  if(old && old.parentNode) old.parentNode.removeChild(old);
}function tptroShow(perfect, cry){
  try{ tptroHide(); }catch(e){}
  var el = document.createElement("div");
  el.id = "tpTrophy";
  el.className = "tptro";
  el.setAttribute("role", "status");
  el.innerHTML = '<div class="tptro-box">'
    + '<div class="tptro-rays" aria-hidden="true"></div>'
    + '<div class="tptro-em" aria-hidden="true">' + (perfect ? "🏆" : "🎉") + '</div>'
    + '<div class="tptro-ttl">' + (perfect ? "10문제 완주 트로피!" : "세트 완주!") + '</div>'
    + '<div class="tptro-sub">' + (perfect
        ? "한 문제도 안 빠지고 다 맞혔어! 정말 대단해!"
        : "건너뛴 문제가 있어. 다 맞히면 🏆 +" + TYPE_SET_BONUS + " EXP!") + '</div>'
    + '<div class="tptro-pts' + (perfect ? "" : " off") + '">+' + TYPE_SET_BONUS + ' EXP</div>'
    + (cry ? '<div class="tptro-cry">💎 수정 +' + Math.max(1, Number(cry) || 1) + '개' + (((typeof xmasEventOn === "function") && xmasEventOn()) ? '<span class="tptro-x2">🎄 2배!</span>' : '') + '</div>' : '')
    + '</div>';
  document.body.appendChild(el);
  if(perfect){
    setTimeout(function(){ try{ chime(true); }catch(e){} }, 140);
    burst(30, ["🏆","🎉","🎊","✨","⭐"]);
    setTimeout(function(){ burst(26, ["🏆","✨","🎉","🌟"]); }, 320);
    setTimeout(function(){ burst(20, ["🎉","🎊","⭐","✨"]); }, 640);
  }else{
    chime(true);
    burst(18, ["🎉","✨","⭐"]);
  }
  try{ if(navigator.vibrate) navigator.vibrate([40,60,40,60,140]); }catch(e){}
  TPTRO_TIMER = setTimeout(function(){ tptroHide(); }, perfect ? 3400 : 2400);
}function tpFinish(){
  TP.done = true; TP.started = false; TP.locked = false; TP.paused = false; TP.fx = null;
  try{ tpStageBannerHide(); }catch(e){}
  tpCollideCancel(); tpAimStop();
  if(!TP.deathShown){ TP.deathShown = true; try{ mobSay(TP.game || ("tp_" + TP.mode), "death", "", true); }catch(e){} }   /* 👾💬 v3.6.113 — 사망 대사 늦게라도 한 번 */
  var st = tpStatObj(), day = bonusDay();
  if(st.day !== day){ st.day = day; st.sets = 0; }
  st.sets = st.sets + 1;
  st.mode = TP.mode;
  st.ts = (Number(st.ts) || 0) + 1;                                  /* 🏅 v3.6.50 — 누적 완주 세트 */
  st.tw = (Number(st.tw) || 0) + Math.max(0, Number(TP.ok) || 0);    /* 🏅 v3.6.50 — 누적 통과 타자 단어 */
  /* ⌨️ v3.6.45 — 정책: 10문제를 다 맞히고 한 세트를 완주하면 매 세트 축하 포인트 +30P
     (하루 제한 없음 · v3.6.46 건너뛰기는 단어만 다른 단어로 바꾸므로 완주하면 언제나 +30P · 아래 트로피 축하) */
  var perfect = TP.ok >= TYPE_SET_N;
  TP.bonus = perfect ? TYPE_SET_BONUS : 0;
  if(perfect){
    st.pf = (Number(st.pf) || 0) + 1;                                  /* 🏅 v3.6.50 — 노스킵 퍼펙트 세트 */
    TP.gain = (Number(TP.gain) || 0) + TYPE_SET_BONUS;
    addPoints(TYPE_SET_BONUS, "⌨️ 타자 연습 " + (TP.mode === "en" ? "영어" : "한국어") + " 10문제 완주 축하 +" + TYPE_SET_BONUS + " EXP");
  }
  /* 💎 v3.6.64 → v3.6.122 — 타자 도전 한 세트(10문제) 완주 보상: 탄 종류에 따라 일반 1개 · 엘리트 2개 · 보스 3개 (하루 제한 없음 · 판마다 새 키) */
  var cryN = (TP.raidKind === "boss") ? 3 : (TP.raidKind === "elite" ? 2 : 1);
  var cryKindLbl = (TP.raidKind === "boss") ? "보스" : (TP.raidKind === "elite" ? "엘리트" : "일반");
  /* 🎄 v3.6.124 — 크리스마스 2배 이벤트(12/25~27): 타자 도전 완주 수정 2배 (1탄 2 · 2탄 4 · 3탄 6개) */
  var _xmas2 = (typeof xmasEventOn === "function") && xmasEventOn();
  if(_xmas2) cryN = cryN * 2;
  var cryGot = crystalGiftAward("ty:" + (TP.mode === "en" ? "en" : "ko") + ":" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 5), "⌨️ 타자 도전 " + cryKindLbl + " 10문제 완주" + (_xmas2 ? " 🎄×2" : ""), cryN);
  TP.cry = Number(cryGot) || 0;
  /* ⚡👑 v3.6.122 — 한 세트를 끝까지(1~10) 완주했으니 공용 탄 번호 +1 → 다음 세트는 다음 탄(1탄→2탄→3탄→4탄…) · 중간에 그만둔 판은 안 셈 */
  try{
    var _lg = mobLogLoad(), _g = mobGameState(_lg, TP.game || ("tp_" + TP.mode));
    _lg.tyRun = (Number(_lg.tyRun) || 0) + 1;
    _g.dayRun = _lg.tyRun;
    mobLogSave(_lg);
  }catch(e){}
  TP.clearSay = tpShipLine("clear");      /* 🚀💬 v3.6.122 — 세트 클리어: 완주 화면의 래현 호 말풍선 대사 */
  try{ tpShipSayHide(); }catch(e){}
  save();
  tpSndWin();
  renderStudyTyping();
  renderHome();
  tptroShow(perfect, TP.cry);
}function tpModeChange(mode){
  if(mode !== "ko" && mode !== "en") return;
  if(TP.started && !TP.done && TP.i > 0 && mode !== TP.mode){
    needConfirm(tpModeObj(mode).emoji + " " + tpModeObj(mode).name + "(으)로 바꿀까?\n지금 하던 세트는 처음부터 다시 해.",
      "바꾸기", function(){ closeSheet(); tpStart(mode); });
    return;
  }
  tpStart(mode);
}
/* ── 화면 ───────────────────────────────────────── */
function tpPillsHTML(){
  /* v3.6.40 — 모드 알약은 국기만 (aria-label·title 로 접근성 유지) · 🚀 v3.6.88 상단 1줄 [ 🇰🇷 | 🇺🇸 ] */
  return ["ko", "en"].map(function(k, i){
    var o = TYPE_MODE[k];
    return (i ? '<span class="tp-langbar" aria-hidden="true">|</span>' : '')
      + '<button class="stpill tp-pill' + (TP.mode === k ? " on" : "") + '" data-act="tpMode" data-k="' + k
      + '" aria-label="' + esc(o.name) + '" title="' + esc(o.name) + '" aria-pressed="' + (TP.mode === k ? "true" : "false") + '">' + o.emoji + '</button>';
  }).join("");
}function tpShipNow(){
  /* 🚀 v3.6.88 — 지금 장착한 우주선 스킨 (기본 래현 호) */
  try{ if(typeof equippedShipObj === "function") return equippedShipObj(); }catch(e){}
  return {id:"default", name:"래현 호", file:"ship.webp"};
}
function tpGateHTML(){
  var M = tpModeObj(TP.mode), st = tpStatObj();
  var todaySets = (st.day === bonusDay()) ? st.sets : 0;
  var v = tpSpaceVer();
  var sh = tpShipNow();
  var en = (TP.mode === "en");
  /* 🔤💎 v3.6.122 — 탄별 단어 길이 규칙 + 완주 보상(일반 1 · 엘리트 2 · 보스 3개) 안내 */
  var gateRule = en ? ("🎯 Stage 1: 3~5 letters · ⚡ Stage 2: 4~6 · 👑 Stage 3: 5~7 + a sentence")
                    : ("🎯 1탄 2~3글자 · ⚡ 2탄 4글자 · 👑 3탄 4~5글자 + 문장");
  var gateReward = en ? ("1 letter = +1 EXP · 10 questions a set · Clear 💎 1 / 2 / 3")
                      : ("1자모 · 1글자 = +1 EXP · 10문제 한 세트 · 완주 💎 1탄 1개 · 2탄 2개 · 3탄 3개");
  return '<div class="stcard tp tp-gate tp-gate-space' + (M.cls ? " " + M.cls : "") + '">'
    + '<div class="tp-gate-art" aria-hidden="true">'
    +   '<img class="tp-ga-a1" src="assets/space/alien_1.webp?v=' + v + '" alt="">'
    +   '<img class="tp-ga-ship" src="assets/space/' + esc(sh.file) + '?v=' + v + '" alt="" data-ship="' + esc(sh.id) + '">'
    +   '<img class="tp-ga-a2" src="assets/space/alien_2.webp?v=' + v + '" alt="">'
    + '</div>'
    + '<div class="tp-ttl">타자 도전</div>'
    + '<div class="tp-pay tp-gate-line">' + esc(gateReward) + '</div>'
    + '<div class="tp-ruleline tp-gate-rule">' + esc(gateRule) + '</div>'
    + (todaySets ? '<div class="tp-stat">오늘 ' + todaySets + '세트</div>' : '')
    + '<button class="btn primary tp-start" data-act="tpStart">🚀 출격!</button>'
    + '</div>';
}function tpDotsHTML(){
  var s = "";
  for(var i = 0; i < TYPE_SET_N; i++){
    s += '<i class="' + (i < TP.i ? "on" : (i === TP.i ? "cur" : "")) + '"></i>';
  }
  return '<div class="tp-dots" aria-hidden="true">' + s + '</div>';
}function tpSpaceHTML(){
  /* 🚀 v3.6.84 — 타자 우주 방어 무대 · 🚀 v3.6.86 — 풀 아케이드 · 🫧 v3.6.114 — 버블슈터형(아래 중앙 우주선 + 위 5레인 하강)
     · 우리 우주선은 무대 아래쪽 가운데 고정 · 괴물의 현재 중심을 향해 부드럽게 회전 조준(atan2+90°)
     · 카드(.tp-scard)는 괴물 바로 아래 · 단어·뜻이 함께 붙어 다닌다 · 중앙 레이더 대신 은은한 반원 점선 조준 호(.tp-pad)
     👑⚡ v3.6.122 — HP 레이드: 상단 가운데 HP 바(.tp-shp · #tpHpBar: 👑 보스 이름 · HP 10/10 / ⚡ 엘리트 이름 · HP 3/4)
     · HP 가 남아 있으면(.survive) 괴물이 폭발해 사라지지 않고 제자리에서 피격 플래시 + 작은 스파크 + ⚡ HIT! -1 HP
     · HP === 0 (.kill) 일 때만 폭발 + 사망 대사 · 보스 마지막 일격은 황금 대방사형 대폭발(tp-sbossboom) + 👑 BOSS CLEAR! */
  var it = tpItem(), v = tpSpaceVer(), M = tpModeObj(TP.mode);
  var foe = tpFoeObj(TP.i);
  var dur = tpDur(it);
  var fx = (TP.locked && TP.fx && TP.fx.kind === "hit") ? TP.fx : null;
  var p = fx ? Math.max(0.05, Math.min(1, Number(fx.p) || 0.5)) : 0;
  var combo = Math.max(0, Number(TP.combo) || 0);
  var lane = tpLaneNow();
  var fh = tpFoeHp(foe);
  var hpMax = fh.hpMax, hpShow = fh.hp;
  if(fx){
    hpMax = Math.max(1, Number(fx.hpMax) || hpMax);
    hpShow = Math.max(0, Number(fx.hpAfter) || 0);
  }
  var multi = hpMax > 1;
  var isBossFoe = !!foe.boss || !!(fx && fx.boss);
  var isEliteFoe = !isBossFoe && (foe.tier === "elite" || multi || !!(fx && fx.elite));
  var lethalFx = !!(fx && fx.lethal);
  var surviveFx = !!(fx && !fx.lethal);
  var killBoss = !!(fx && fx.boss && fx.lethal);
  var killElite = !!(fx && fx.elite && fx.lethal);
  var hpLow = multi && hpShow > 0 && (hpShow * 10 <= hpMax * 3);       /* 30% 이하 → 붉게 깜빡임 */
  var sub = "";
  if(fx){
    if(killBoss) sub = "👑 BOSS CLEAR!";
    else if(killElite) sub = "⚡ ELITE DOWN!";
    else if(fx.combo >= 3) sub = "💥 CRITICAL!";
    else if(fx.combo >= 2) sub = "🔥 " + fx.combo + " COMBO!";
    else if(surviveFx) sub = "+" + (Number(fx.gain) || 0) + " EXP";
  }
  var popMain = fx ? ((multi && !lethalFx) ? "⚡ HIT! -1 HP" : ("⚡ HIT! +" + (Number(fx.gain) || 0) + " EXP")) : "";
  var wlen = String(it.w || "").length;
  var mean = (it && it.hint) ? String(it.hint) : "";
  var wkind = (it && it.kind) ? it.kind : "word";                 /* 🔤 v3.6.122 — word · adv(고급 어휘) · sent(속담·격려 문장) */
  var isSent = (wkind === "sent");
  var isAdv = (wkind === "adv");
  var meanLong = isSent || mean.length > 16;
  var _stName = tpStageName(TP.dayRun || 1, false);   /* 🎯 v3.6.125 — "1탄 (2회차)" 처럼 1·2·3탄 반복 + 회차 */
  var stageLbl = (TP.raidKind === "boss" ? "👑 " + _stName : (TP.raidKind === "elite" ? "⚡ " + _stName : "🎯 " + _stName));
  var fbTxt = (TP.fb && !TP.fbOk) ? TP.fb : "";
  var ship = tpShipNow();
  var sparks = "";
  if(fx){
    var nsp = lethalFx ? (fx.boss ? 18 : (killElite ? 14 : 10)) : 6;
    var cols = ["#fff3a8","#ffd24a","#8ff6ff","#ff9a5c","#c9a8ff"];
    for(var si = 0; si < nsp; si++){
      var sa = Math.round(360 * si / nsp + (Math.random() * 24 - 12));
      var sd0 = fx.boss ? 46 : (killElite ? 36 : (surviveFx ? 24 : 30));
      var sdR = fx.boss ? 46 : (killElite ? 30 : (surviveFx ? 18 : 26));
      var sdist = sd0 + Math.floor(Math.random() * sdR);
      sparks += '<i class="tp-spark" style="--a:' + sa + 'deg;--d:' + sdist + 'px;--c:' + cols[si % cols.length] + '"></i>';
    }
  }
  var hpBar = "";
  if(multi){
    var hpB0 = fx ? (Number(fx.hpBefore) || fh.hp) : fh.hp;
    var pctB = Math.max(0, Math.min(100, Math.round(hpB0 / hpMax * 100)));
    var pctA = Math.max(0, Math.min(100, Math.round(hpShow / hpMax * 100)));
    var hpStyle = fx ? ("--hp-before:" + pctB + ";--hp-after:" + pctA + ";--hp-w:" + pctA + "%") : ("--hp-w:" + pctA + "%");
    hpBar = '<div class="tp-shp' + (isBossFoe ? " boss" : " elite") + (hpLow ? " low" : "") + '" id="tpHpBar" data-hp="' + hpShow + '" data-hpmax="' + hpMax + '">'
      + '<div class="tp-shp-top"><span class="tp-shp-name">' + (isBossFoe ? "👑 " : "⚡ ") + esc(foe.name) + ' · </span><span class="tp-shp-num">HP ' + hpShow + '/' + hpMax + '</span></div>'
      + '<span class="tp-shp-track"><i class="tp-shp-fill" style="' + hpStyle + '"></i></span>'
      + '</div>';
  }
  var spCls = "tp-space" + (M.cls ? " " + M.cls : "") + (isBossFoe ? " boss" : "") + (isEliteFoe ? " elite" : "")
    + (fx ? " hit" : "") + (surviveFx ? " survive" : "") + (fx && lethalFx ? " kill" : "")
    + (killBoss ? " bosskill" : "") + (killElite ? " elitekill" : "") + (TP.paused ? " tp-hold" : "");   /* ⚔️ v3.6.122 — 배너 기다리는 동안 하강 정지 */
  return '<div class="' + spCls + '" id="tpSpace"'
    + ' data-i="' + TP.i + '" data-kind="' + foe.key + '" data-mob="' + (foe.id || foe.key) + '" data-tier="' + (foe.tier || (foe.boss ? "boss" : "normal")) + '" data-boss="' + (foe.boss ? "1" : "0") + '" data-elite="' + (isEliteFoe ? "1" : "0") + '"'
    + ' data-hp="' + hpShow + '" data-hpmax="' + hpMax + '" data-lethal="' + (lethalFx ? "1" : "0") + '" data-raid="' + (TP.raidKind || "") + '"'
    + ' data-stage="' + tpStageNo(TP.dayRun || 1) + '" data-run="' + (TP.dayRun || 1) + '" data-lap="' + tpLapNo(TP.dayRun || 1) + '" data-wkind="' + wkind + '" data-paused="' + (TP.paused ? "1" : "0") + '"'
    + ' data-lane="' + (TP.laneI != null ? TP.laneI : 2) + '" data-lane-x="' + Math.round(lane * 100) + '"'
    + ' data-fx="' + (fx ? "hit" : "") + '" data-dur="' + dur.toFixed(1) + '"'
    + (fx ? ' data-prog="' + p.toFixed(2) + '"' : '')
    + ' style="--dur:' + dur.toFixed(1) + 's' + (fx ? ';--p:' + p.toFixed(3) : '') + ';--ship-prev:' + (TP.shipPrev || "0deg") + ';--ship-ang:' + (TP.shipPrev || "0deg") + '">'
    + '<div class="tp-pad" aria-hidden="true"><i class="tp-pad-arc"></i></div>'
    + hpBar
    + '<div class="tp-shud-tl">'
    +   '<span class="tp-chip tp-lang">' + M.emoji + ' ' + esc(M.name) + '</span>'
    +   '<span class="tp-chip tp-stage">' + stageLbl + '</span>'
    +   (isBossFoe ? '<span class="tp-chip tp-sboss">👑 BOSS</span>' : '')
    +   (isEliteFoe ? '<span class="tp-chip tp-selite">⚡ ELITE</span>' : '')
    +   (combo >= 2 && !fx ? '<span class="tp-chip tp-scombo">🔥 ' + combo + ' COMBO!</span>' : '')
    + '</div>'
    + '<div class="tp-shud-tr"><span class="tp-coin" id="tyPts">⚡ +' + tpWordPts(it) + ' EXP</span></div>'
    + '<div class="tp-sfoe">'
    +   '<img class="tp-salien" src="' + foe.file + '?v=' + v + '" alt="' + esc(foe.name) + '" draggable="false">'
    +   '<div class="tp-scard">'
    +     '<span class="tp-sword tp-sfoe-word' + (isSent ? " sent" : (isAdv ? " adv" : "")) + (!isSent && wlen > 7 ? " long" : "") + (!isSent && wlen > 10 ? " xlong" : "") + '">' + esc(it.w) + '</span>'
    +     (mean ? '<span class="tp-sfoe-mean' + (meanLong ? " wr" : "") + '">' + esc(mean) + '</span>' : '')
    +   '</div>'
    +   (fx ? '<span class="tp-sboom' + (surviveFx ? " small" : "") + '" aria-hidden="true">' + (fx.boss ? "🌟" : "💥") + '</span>' : '')
    + '</div>'
    + (fx ? '<span class="tp-sshock" aria-hidden="true"></span>' : '')
    + (killBoss ? '<span class="tp-sbossboom" aria-hidden="true"></span>' : '')
    + (fx ? sparks : '')
    + (fx ? '<span class="tp-slaser" aria-hidden="true"></span>' : '')
    + '<div class="tp-sship" data-ship="' + esc(ship.id) + '">'
    +   '<div class="tp-sship-rot"><img class="tp-sship-img" src="assets/space/' + esc(ship.file) + '?v=' + v + '" alt="' + esc(ship.name) + '" draggable="false"><i class="tp-sship-muzzle" aria-hidden="true"></i></div>'
    +   '<span class="tp-sship-lb">' + esc(ship.name) + '</span>'
    + '</div>'
    + '<span class="tp-sflash" aria-hidden="true"></span>'
    + '<span class="tp-claser" aria-hidden="true"></span>'
    + '<span class="tp-spop" aria-hidden="true">💢</span>'
    + '<span class="tp-dmg" aria-hidden="true">💔</span>'
    + (fx ? '<div class="tp-shitpop"><b>' + esc(popMain) + '</b>' + (sub ? '<i>' + esc(sub) + '</i>' : '') + '</div>' : '')
    + '<div class="tp-fb' + (fbTxt ? ' no' : '') + '">' + esc(fbTxt) + '</div>'
    + '</div>';
}
function tpCockpitHTML(){
  /* 🚀 v3.6.86 — 맨 아래 한 줄 조종석: 좌 ⏭️ 패스 · 중앙 #tyin · 우 ↵ 확인 (민트). 🔄 다시 시작 버튼 없음
     🎙️ v3.6.88 — 정답 순간에도 <input id="tyin"> 을 없애지 않고(잠금 표시만) 포커스·키보드를 그대로 유지합니다 */
  var it = tpItem();
  var readonlyAria = it && it.w ? (esc(it.w) + ' 를 그대로 쳐 봐') : '';
  return '<div class="tp-cockpit' + (TP.locked ? ' locked' : '') + '">'
    + '<button type="button" class="tp-pass" data-act="tpSkip">⏭️ 패스</button>'
    + '<div class="tp-inwrap">'
    +   '<input class="tp-in' + (TP.fb && !TP.fbOk ? " bad" : "") + '" id="tyin" type="text" inputmode="text"'
    +     ' maxlength="' + Math.max(24, String(it.w || "").length + 12) + '"'
    +     ' autocorrect="off" autocapitalize="off" autocomplete="off" spellcheck="false" enterkeyhint="done"'
    +     ' aria-label="' + readonlyAria + '" placeholder="여기에 쳐 봐">'
    +   '<span class="tp-okmsg"' + (TP.locked ? '' : ' hidden') + '>✓ ' + esc(TP.fb || "정답!") + '</span>'
    + '</div>'
    + '<button type="button" class="tp-go" data-act="tpSubmit">↵ 확인</button>'
    + '</div>';
}function tpPlayHTML(){
  return tpSpaceHTML() + tpCockpitHTML();
}function tpDoneHTML(){
  var M = tpModeObj(TP.mode), perfect = TP.ok >= TYPE_SET_N;
  var gain = Number(TP.gain) || 0;
  var v = tpSpaceVer();
  var sh = tpShipNow();
  return '<div class="stcard tp tp-done tp-done-space' + (M.cls ? " " + M.cls : "") + '">'
    + '<div class="tp-done-art" aria-hidden="true">'
    +   '<img class="tp-da-a" src="assets/space/alien_3.webp?v=' + v + '" alt="">'
    +   '<img class="tp-da-ship" src="assets/space/' + esc(sh.file) + '?v=' + v + '" alt="" data-ship="' + esc(sh.id) + '">'
    +   '<img class="tp-da-b" src="assets/space/alien_2.webp?v=' + v + '" alt="">'
    + '</div>'
    + (TP.clearSay ? '<div class="tp-ssay tp-ssay-done" id="tpDoneSay" aria-hidden="true"><span class="tp-ssay-tx">' + esc(TP.clearSay) + '</span><i class="tp-ssay-tail" aria-hidden="true"></i></div>' : '')   /* 🚀💬 v3.6.122 — 세트 클리어 래현 호 말풍선 (약 2초 뒤 사라짐) */
    + '<div class="tp-em" aria-hidden="true">' + (perfect ? "🏆" : "🎉") + '</div>'    + '<div class="tp-ttl">세트 완주!</div>'
    + '<div class="tp-sub">' + M.emoji + " " + esc(M.name) + ' · 정답 ' + TP.ok + ' / ' + TYPE_SET_N
    +   (TP.skips ? " (건너뜀 " + TP.skips + ")" : "") + '</div>'
    + (TP.bonus ? '<div class="tp-bonus tp-setbonus">🏆 10문제 완주 축하 보너스 +' + TP.bonus + ' EXP!</div>' : '')
    + (TP.cry ? '<div class="tp-bonus tp-crybonus">💎 수정 +' + TP.cry + '개 받았어! 내역에 남았어</div>' : '')
    + (gain
        ? '<div class="tp-bonus">이번 세트 +' + gain + ' EXP 받았어! 포인트 내역에 남았어 ⚡</div>'
        : '<div class="tp-bonus tp-bonus-off">이번 세트에는 받은 포인트가 없어. 다음엔 맞혀 보자! 💪</div>')
    + '<div class="tp-ruleline">' + (M.key === "en" ? '1 letter = +1 EXP · Clear bonus +' + TYPE_SET_BONUS + ' EXP' : '1자모 · 1글자 = +1 EXP · 완주 보너스 +' + TYPE_SET_BONUS + ' EXP') + '</div>'
    + '<div class="tp-ruleline">' + (M.key === "en" ? 'Clear reward 💎 Stage 1: 1 · Stage 2: 2 · Stage 3: 3' : '완주 보상 💎 1탄 1개 · 2탄 2개 · 3탄 3개') + '</div>'
    + '<div class="tp-ruleline">' + (M.key === "en" ? '🎯 Stage 1: 3~5 letters · ⚡ Stage 2: 4~6 · 👑 Stage 3: 5~7 + a sentence' : '🎯 1탄 2~3글자 · ⚡ 2탄 4글자 · 👑 3탄 4~5글자 + 문장') + '</div>'
    + '<button class="btn primary tp-start" data-act="tpRestart">🔁 새 세트 10문제</button>'
    + '</div>';
}function tpHeadLangPaint(){
  var tl = $("#stLang");
  if(tl){ tl.innerHTML = tpPillsHTML(); tl.hidden = false; }
  var te = $("#stExpTot");
  if(te){
    var pts = 0; try{ pts = (typeof walletPoints === "function") ? walletPoints() : 0; }catch(e){}
    te.innerHTML = '<span class="e" aria-hidden="true">⚡</span><b>' + fmtP(pts) + '</b>';
    te.hidden = false;
    te.setAttribute("aria-label", "총 경험치 " + fmtP(pts) + " EXP");
  }
}
function tpSyncCockpit(){
  var body = $("#stBody"); if(!body) return;
  var cp = body.querySelector(".tp-cockpit"); if(!cp) return;
  cp.classList.toggle("locked", !!TP.locked);
  var inp = document.getElementById("tyin");
  if(inp){
    var it = tpItem();
    inp.classList.toggle("bad", !!(TP.fb && !TP.fbOk && !TP.locked));
    inp.classList.remove("tp-good");
    if(it && it.w) inp.setAttribute("aria-label", it.w + " 를 그대로 쳐 봐");
    try{ inp.maxLength = Math.max(24, String((it && it.w) || "").length + 12); }catch(e){}   /* 🔤 v3.6.122 — 긴 문장도 입력칸에 다 쳐지게 maxlength 를 문제마다 넉넉히 */
  }
  var okm = cp.querySelector(".tp-okmsg");
  if(okm){ okm.hidden = !TP.locked; if(TP.locked) okm.textContent = "✓ " + (TP.fb || "정답!"); }
}
function tpSpaceSwap(){
  var sp = document.getElementById("tpSpace"); if(!sp || !sp.parentNode) return;
  var oldAng = sp.style.getPropertyValue("--ship-ang");
  if(oldAng) TP.shipPrev = oldAng;      /* 🧭 v3.6.113 — 직전에 바라보던 방향에서 새 괴물 방향으로 휙! 회전 */
  var tmp = document.createElement("div"); tmp.innerHTML = tpSpaceHTML();
  var ns = tmp.firstElementChild; if(!ns) return;
  sp.parentNode.replaceChild(ns, sp);
}
function renderStudyTyping(){
  /* 🎙️ v3.6.88 — 타자 도전 상단 1줄: 🇰🇷|🇺🇸 는 #stLang · 총 EXP 는 #stExpTot 로 stHead 안에 통합 (별도 알약 줄 제거 → 무대 40px+ 넓힘) */
  var body = $("#stBody"), tools = $("#stTools"), study = $("#study");
  if(!body) return;
  stPills("", "");
  tpHeadLangPaint();
  /* 🎙️ v3.6.88 — 플레이 중에는 #tpSpace 만 바꿔 끼우고 조종석·<input id="tyin"> 은 그대로 둔다 — 정답→다음 문제에도 포커스·키보드 유지 */
  var playingNow = TP.started && !TP.done && body.classList.contains("tp-play") && document.getElementById("tyin") && document.getElementById("tpSpace");
  if(playingNow){
    stHead(pct(TP.i, TYPE_SET_N), Math.min(TP.i + 1, TYPE_SET_N) + " / " + TYPE_SET_N);
    tpSpaceSwap();
    tpSyncCockpit();
    tpFitSpace();
    tpViewportFit();
    tpAimStart();
    return;
  }
  body.classList.remove("tp-play");
  if(study) study.classList.remove("typing-play");
  TP.inLen = 0;
  if(TP.done){
    stHead(100, TYPE_SET_N + " / " + TYPE_SET_N);
    body.innerHTML = tpDoneHTML();
    tools.innerHTML = "";
    tpTickOff(); tpAimStop();
    tpViewportFit();
    return;
  }
  if(!TP.started){
    stHead(0, "");
    body.innerHTML = tpGateHTML();
    tools.innerHTML = "";
    tpTickOff(); tpAimStop();
    tpViewportFit();
    return;
  }
  stHead(pct(TP.i, TYPE_SET_N), Math.min(TP.i + 1, TYPE_SET_N) + " / " + TYPE_SET_N);
  body.classList.add("tp-play");
  if(study) study.classList.add("typing-play");
  body.innerHTML = tpPlayHTML();
  tools.innerHTML = "";                /* 🚀 v3.6.86 — 패스·확인은 한 줄 조종석으로, 🔄 다시 시작은 삭제 */
  tpFitSpace();
  tpViewportFit();
  tpAimStart();
}
/* ── 📋 목록 시트 ── */
function openStudyList(){
  if(ST.book === "hanja"){ openHanjaList(); return; }
  const book = ST.book;
  if(!book) return;
  if(book === "pathways"){
    const sc = pathScope();
    const st = roundStat();
    const rows = sc.list.map(function(w, i){
      const done = roundDone(w.id, sc.key);
      return '<div class="wlrow' + (done ? " done" : "") + '"><span class="n">' + (i+1) + '</span>'
        + '<span class="w">' + esc(w.w) + '</span>'
        + '<span class="d">' + esc(w.d || "") + '</span>'
        + '<span class="s">' + (done ? "✅" : "") + '</span></div>';
    }).join("");
    openSheet("📋 " + sc.label + " · " + st.done + " / " + st.total,
      '<div class="hintline">이번 바퀴에 통과한 단어는 ✅ 로 보여요.</div>'
      + '<button class="review-banner" data-act="wordReview" style="margin:10px 0 12px"><span class="rb-i">⚡</span><span><b>틈틈이 복습 보너스</b><span>처치한 단어로 5문제 → 문제마다 +1 EXP</span></span></button>'
      + '<div class="wlist">' + rows + '</div>');
  }else{
    const sc = rpScope();
    const R = rpRoundFor(sc);
    const done = sc.base.filter(function(w){ return R.done[w.id]; }).length;
    const rows = sc.base.map(function(w, i){
      const ok = !!R.done[w.id];
      return '<div class="wlrow' + (ok ? " done" : "") + '"><span class="n">' + (i+1) + '</span>'
        + '<span class="w">' + esc(w.w) + '</span>'
        + '<span class="d">' + esc(w.d || "") + '</span>'
        + '<span class="s">' + (ok ? "✅" : "") + '</span></div>';
    }).join("");
    openSheet("📋 " + sc.label + " · " + done + " / " + sc.base.length,
      '<div class="hintline">이번 바퀴에 쓴 단어는 ✅ 로 보여요.</div>'
      + '<button class="review-banner" data-act="wordReview" style="margin:10px 0 12px"><span class="rb-i">⚡</span><span><b>틈틈이 복습 보너스</b><span>쓴 단어로 5문제 → 문제마다 +1 EXP</span></span></button>'
      + '<div class="wlist">' + rows + '</div>');
  }
}/* 옛 호출 이름 유지 — 학습 화면이 열려 있을 때만 다시 그립니다 */
function renderWordPane(book){ if(ST.book === book) renderStudy(); }
