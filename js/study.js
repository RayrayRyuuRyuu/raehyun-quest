"use strict";
/* 래현 퀘스트 — js/study.js · Pathways · Reading Planet(한글 힌트) · 한자 도전 · 타자 연습(효과음 포함) */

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
  return "assets/voices/" + pack.dir + "/" + k + ".mp3?v=" + ((typeof window !== "undefined" && window.__questVersion) || "3.6.107");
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
  return "assets/voices/" + pack.dir + "/sample.mp3?v=" + ((typeof window !== "undefined" && window.__questVersion) || "3.6.107");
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
  var bgFile = (bgObj && bgObj.file) || "bg_altar.webp";
  var evChip = "";
  try{ evChip = scOpt ? stWeekEventChip("rp", scOpt) : ""; }catch(e){}
  try{ el.dataset.efx = fxId; el.dataset.bg = bgId; }catch(e){}
  /* ✍️ v3.6.106 — 뜻 말풍선(.rp-bub-foe)을 아레나에서 뺐습니다: 컴팩트한 배틀 화면은 맨 위에만 두고,
     영어 뜻은 아레나 아래 넓은 네모 카드(#stBody .rp-defcard · .rp-defbig)에 큼직하게 보여 줍니다. */
  return ''
    + '<div class="rp-arena-bg" aria-hidden="true" style="background-image:url(\'assets/bg/' + esc(bgFile) + '?v=' + esc(ver) + '\')"></div>'
    + '<div class="rp-arena-fx lb-fx fd-' + esc(fxId) + '" aria-hidden="true">' + fxHtml + '</div>'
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
  var w = battleWeapon();
  var ver = window.__questVersion || "3.6.107";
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
function openStudy(view){
  const book = view === "path" ? "pathways" : view === "rp" ? "reading_planet" : view === "hanja" ? "hanja"
             : view === "typing" ? "typing" : null;
  if(!book) return;
  if(view !== "path") swStop();               /* 스탑워치는 Pathways 말하기 전용 */
  rpVoiceAbort();                     /* 다른 과목으로 옮기면 듣던 말은 끔 */
  ST.book = book; ST.view = view; ST.pin = null; ST.q++;
  battleClear();                      /* ⚔️ v3.6.82 — 새 학습 화면에 들어가면 콤보·타격 연출 초기화 */
  stClearCurWord();                   /* 다른 과목으로 옮기면 보던 정답은 다시 가림 */
  if(view === "hanja"){ HJ.mode = "gate"; HJ.c = null; HJ.picked = null; HJ.inp = ""; }
  const el = $("#study");
  el.className = "overlay study" + (view === "rp" ? " rp" : view === "hanja" ? " hanja" : view === "typing" ? " typing" : "");
  if(view !== "typing"){ el.classList.remove("kb-open"); el.style.height = ""; el.style.top = ""; el.style.bottom = ""; }
  el.hidden = false;
  renderStudy();
  if(view === "hanja"){ try{ setTimeout(function(){ if(typeof nhCryPopMaybe === "function") nhCryPopMaybe(); }, 140); }catch(e){} }
}function closeStudy(){
  const el = $("#study");
  if(el){ el.hidden = true; el.classList.remove("kb-open", "typing-play", "rp-play", "dojo", "wr-open", "seal-open"); el.style.height = ""; el.style.top = ""; el.style.bottom = ""; }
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
    body.innerHTML = stDoneCard("🎉", pathScopeShort(sc) + " 한 바퀴 완주!",
      st.total + "단어를 다 통과했어! 엄마한테 자랑해 봐 💪" + swRoundLine(sc) + stdoneCry("pw", sc.key, st.round), "pathNextRound", "🔄 " + pathScopeShort(sc) + " 다시 시작");
    tools.innerHTML = "";
    swStop();                                  /* v3.6.12 — 완주 화면에서는 멈춤 */
    return;
  }
  const q = studyQueue("pathways", sc.list, function(w){ return roundDone(w.id, sc.key); }, "path|" + sc.key);
  const cur = q.ids.length ? sc.list.find(function(w){ return w.id === q.ids[0]; }) : null;
  if(!cur){
    body.innerHTML = stDoneCard("🎉", pathScopeShort(sc) + " 한 바퀴 완주!",
      st.total + "단어를 다 통과했어!" + swRoundLine(sc) + stdoneCry("pw", sc.key, st.round), "pathNextRound", "🔄 다시 시작");
    tools.innerHTML = "";
    swStop();                                  /* v3.6.12 — 완주 화면에서는 멈춤 */
    return;
  }
  const w = cur;
  stCurWord(w.id);
  battleStagePaint($("#battleStage"), {scene:"path", total:st.total, done:st.done, idx:st.done});   /* ⚔️ v3.6.82 아케인 드래곤 */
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
  battleStagePaint($("#battleStage"), {scene:"rp", total:st.total, done:st.done, idx:st.done, word:w, sc:sc});   /* ⚔️ v3.6.87 풀 배틀 RPG HUD (말풍선 · 마법진) */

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
          fx:null, wordT0:0};   /* v3.6.40 타자음 디바운스·피치 기록 · v3.6.45 완주 보너스 · v3.6.64 완주 수정 · 🚀 v3.6.84 우주 방어 연출(TP.fx)·단어 시작 시각(TP.wordT0) */
function tpModeObj(k){ return TYPE_MODE[k] || TYPE_MODE.ko; }function tpItem(){ return TP.set[TP.i] || {w:"", hint:""}; }function tpPool(mode){
  if(mode === "en") return TYPE_EN.map(function(w){ return {w:w, hint:""}; });
  return TYPE_KO.map(function(x){ return {w:x.w, hint:(x.h ? x.h + " · " : "") + x.m}; });
}function tpBuildSet(mode){ return shuffle(tpPool(mode)).slice(0, TYPE_SET_N); }function tpNorm(v){ return String(v == null ? "" : v).replace(/\s+/g, ""); }function tpSame(a, b){
  var x = tpNorm(a), y = tpNorm(b);
  if(TP.mode === "en") return x.toLowerCase() === y.toLowerCase();
  return x === y;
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
function tpSpaceVer(){ return (typeof window !== "undefined" && window.__questVersion) || "3.6.107"; }
function tpFoeObj(i){
  i = Math.abs(Number(i) || 0);
  if(i >= TYPE_SET_N - 1) return {file:TP_SPACE_BOSS.file, name:TP_SPACE_BOSS.name, boss:true, key:"boss"};
  var k = i % 3;
  return {file:TP_SPACE_ALIENS[k].file, name:TP_SPACE_ALIENS[k].name, boss:false, key:"alien" + (k + 1)};
}
function tpDur(it){
  var pts = Number(tpWordPts(it)) || 0;
  return Math.max(10, Math.min(28, 10 + 1.5 * pts));
}
function tpSpaceMiss(){
  /* 오답 순간: 무대만 가볍게 흔들리고 몬스터가 살짝 반응 (페널티 없음) */
  try{
    var sp = $("#tpSpace"); if(!sp) return;
    sp.classList.remove("tp-miss"); void sp.offsetWidth; sp.classList.add("tp-miss"); sp.dataset.fx = "miss";
    var pop = sp.querySelector(".tp-spop");
    if(!pop){ pop = document.createElement("span"); pop.className = "tp-spop"; pop.setAttribute("aria-hidden", "true"); sp.appendChild(pop); }
    pop.textContent = "💢";
    if(sp._tpMissT){ clearTimeout(sp._tpMissT); sp._tpMissT = null; }
    sp._tpMissT = setTimeout(function(){
      try{
        sp._tpMissT = null; sp.classList.remove("tp-miss");
        if(sp.dataset.fx === "miss") sp.dataset.fx = "";
        var p2 = sp.querySelector(".tp-spop"); if(p2 && p2.parentNode) p2.parentNode.removeChild(p2);
      }catch(e){}
    }, 620);
  }catch(e){}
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
    var foe = sp.querySelector(".tp-sfoe");
    var ship = sp.querySelector(".tp-sship");
    var fh = foe ? foe.offsetHeight : 0;
    var sh = ship ? ship.offsetHeight : 0;
    var travel = Math.max(0, h - fh - sh - 4);
    sp.style.setProperty("--tp-space-h", Math.round(h) + "px");
    sp.style.setProperty("--tp-travel", Math.round(travel) + "px");
  }catch(e){}
}function tpViewportFit(){
  try{
    var study = $("#study");
    if(!study) return;
    var vv = (typeof window !== "undefined") ? window.visualViewport : null;
    var isRpPlay = study.classList.contains("rp") && study.classList.contains("rp-play");
    var isDojo = study.classList.contains("dojo");        /* 🐉 v3.6.89 — 한자 수련장 ✍️ 쓰기 키보드(kb-open) */
    if((study.classList.contains("typing") || isRpPlay || isDojo) && vv){
      var kb = Math.max(0, (window.innerHeight || 0) - vv.height - (vv.offsetTop || 0));
      var open = kb > 100;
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
   이미 하던 세트가 있으면(중간에 ✕ 로 나왔던 경우) 그 세트를 그대로 이어서 포커스만 잡습니다. */
function typingEnterDirect(){
  if(typeof TP === "undefined") return;
  if(!TP.started || TP.done) tpStart(TP.mode || "ko");
  else tpFocus();
}function tpStart(mode){
  if(mode !== "ko" && mode !== "en") mode = TP.mode || "ko";
  var st = tpStatObj();
  TP.mode = mode; st.mode = mode;
  TP.set = tpBuildSet(mode);
  TP.i = 0; TP.ok = 0; TP.miss = 0; TP.skips = 0; TP.combo = 0; TP.maxCombo = 0;
  TP.locked = false; TP.composing = false;
  TP.started = true; TP.done = false;
  TP.fb = ""; TP.fbOk = false; TP.gain = 0; TP.bonus = 0; TP.pendingSubmit = false; TP.cry = 0;
  TP.inLen = 0; TP.lastKeySnd = 0; TP.muteUntil = 0;
  TP.fx = null; TP.wordT0 = Date.now();            /* 🚀 v3.6.84 — 새 세트: 몬스터를 처음부터 다시 내려보냄 */
  var _inp0 = document.getElementById("tyin"); if(_inp0){ try{ _inp0.value = ""; }catch(e){} }
  try{ tptroHide(); }catch(e){}
  save();
  renderStudyTyping();
  tpFocus();
}function tpNext(){
  TP.locked = false; TP.fb = ""; TP.fbOk = false; TP.pendingSubmit = false; TP.composing = false;
  TP.inLen = 0; TP.lastKeySnd = 0; TP.muteUntil = 0;
  TP.i++;
  if(TP.i >= TYPE_SET_N){ TP.i = TYPE_SET_N; tpFinish(); return; }
  TP.fx = null; TP.wordT0 = Date.now();            /* 🚀 v3.6.84 — 다음 단어 = 새 몬스터가 위에서 다시 내려옴 */
  renderStudyTyping();
  /* 🚀 v3.6.86 — 모바일 한글 IME 조합 잔상이 다음 단어 입력창에 남지 않게 새 입력칸을 깨끗이 비움 */
  var inp = $("#tyin"); if(inp){ try{ inp.value = ""; inp.defaultValue = ""; }catch(e){} }
  tpFocus();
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
  if(!TP.started || TP.done || TP.locked) return;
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
  /* 🚀 v3.6.84 — 레이저·폭발 연출: 몬스터가 지금쯤 내려온 위치(--p 0~1)를 계산해 TP.fx 에 담아 렌더에서 한 번 소비 */
  var durMs = tpDur(it) * 1000;
  var pr = durMs > 0 ? (Date.now() - (Number(TP.wordT0) || Date.now())) / durMs : 1;
  pr = Math.max(0.05, Math.min(1, pr));
  TP.fx = {kind:"hit", gain:gain, combo:TP.combo, boss:(TP.i >= TYPE_SET_N - 1), p:pr};
  renderStudyTyping();
  tpHitFx(it, gain, TP.combo);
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
  if(!TP.started || TP.done || TP.locked) return;
  TP.pendingSubmit = false;
  var inp = $("#tyin");
  var v = inp ? String(inp.value == null ? "" : inp.value).trim() : "";
  if(!v){ toast("단어를 써 봐!"); return; }
  if(tpSame(v, tpItem().w)) tpPass(); else tpMiss();
}function tpSubmit(){
  if(!TP.started || TP.done || TP.locked) return;
  if(TP.composing){ TP.pendingSubmit = true; return; }   /* 조합 중이면 조합 확정 뒤 tpCheck */
  tpCheck();
}function tpOnInput(v){
  if(!TP.started || TP.done || TP.locked) return;
  var it = tpItem(); if(!it || !it.w) return;
  if(tpSame(v, it.w)){ tpPass(); return; }        /* 🚀 v3.6.86 — 한글 IME 조합 중에도 정답과 일치하는 순간 확인 없이 자동 발사 */
  if(TP.fb && !TP.fbOk) tpClearBad();             /* 오답 표시는 다시 칠 때 지움 */
}/* v3.6.40 — 입력창 손맛: 타이핑 중 앞부분이 맞으면 은은한 하늘/초록빛 글로우 */
function tpPaintTyping(el){
  if(!el) return;
  var it = tpItem();
  var good = !!(it && it.w && !TP.locked && tpPrefixOk(el.value, it.w));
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
  if(!TP.started || TP.done) return;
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
  TP.fx = null; TP.wordT0 = Date.now();            /* 🚀 v3.6.84 — 바뀐 단어 = 새 몬스터 */
  renderStudyTyping();
  var inp = $("#tyin"); if(inp){ try{ inp.value = ""; }catch(e){} }
  tpFocus();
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
    + (cry ? '<div class="tptro-cry">💎 수정 +1개</div>' : '')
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
  TP.done = true; TP.started = false; TP.locked = false; TP.fx = null;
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
  /* 💎 v3.6.64 — 타자 도전 한 세트(10문제) 완주할 때마다 💎 수정 +1개 (하루 제한 없음 · 판마다 새 키) */
  var cryGot = crystalGiftAward("ty:" + (TP.mode === "en" ? "en" : "ko") + ":" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 5), "⌨️ 타자 도전 10문제 완주");
  TP.cry = cryGot ? 1 : 0;
  save();
  tpSndWin();
  renderStudyTyping();
  renderHome();
  tptroShow(perfect, cryGot);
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
  return '<div class="stcard tp tp-gate tp-gate-space' + (M.cls ? " " + M.cls : "") + '">'
    + '<div class="tp-gate-art" aria-hidden="true">'
    +   '<img class="tp-ga-a1" src="assets/space/alien_1.webp?v=' + v + '" alt="">'
    +   '<img class="tp-ga-ship" src="assets/space/' + esc(sh.file) + '?v=' + v + '" alt="" data-ship="' + esc(sh.id) + '">'
    +   '<img class="tp-ga-a2" src="assets/space/alien_2.webp?v=' + v + '" alt="">'
    + '</div>'
    + '<div class="tp-ttl">타자 도전</div>'
    + '<div class="tp-pay tp-gate-line">1자모 · 1글자 = +1 EXP · 10문제 한 세트</div>'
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
  /* 🚀 v3.6.84 — 타자 우주 방어 무대 · 🚀 v3.6.86 — 풀 아케이드: 네모 카드 없이 남는 높이를 꽉 채우고
     몬스터 바로 아래에 단어(.tp-sfoe-word)와 뜻(.tp-sfoe-mean)이 함께 내려옵니다. */
  var it = tpItem(), v = tpSpaceVer(), M = tpModeObj(TP.mode);
  var foe = tpFoeObj(TP.i);
  var dur = tpDur(it);
  var fx = (TP.locked && TP.fx && TP.fx.kind === "hit") ? TP.fx : null;
  var p = fx ? Math.max(0.05, Math.min(1, Number(fx.p) || 0.5)) : 0;
  var combo = Math.max(0, Number(TP.combo) || 0);
  var sub = "";
  if(fx) sub = fx.boss ? "🏆 STAGE CLEAR!" : (fx.combo >= 2 ? "🔥 " + fx.combo + " COMBO!" : "");
  var wlen = String(it.w || "").length;
  var mean = (it && it.hint) ? String(it.hint) : "";
  var fbTxt = (TP.fb && !TP.fbOk) ? TP.fb : "";
  return '<div class="tp-space' + (M.cls ? " " + M.cls : "") + (foe.boss ? " boss" : "") + (fx ? " hit" : "") + '" id="tpSpace"'
    + ' data-i="' + TP.i + '" data-kind="' + foe.key + '" data-boss="' + (foe.boss ? "1" : "0") + '"'
    + ' data-fx="' + (fx ? "hit" : "") + '" data-dur="' + dur.toFixed(1) + '"'
    + (fx ? ' data-prog="' + p.toFixed(2) + '"' : '')
    + ' style="--dur:' + dur.toFixed(1) + 's' + (fx ? ';--p:' + p.toFixed(3) : '') + '">'
    + '<div class="tp-shud-tl">'
    +   '<span class="tp-chip tp-lang">' + M.emoji + ' ' + esc(M.name) + '</span>'
    +   (foe.boss ? '<span class="tp-chip tp-sboss">👑 BOSS</span>' : '')
    +   (combo >= 2 && !fx ? '<span class="tp-chip tp-scombo">🔥 ' + combo + ' COMBO!</span>' : '')
    + '</div>'
    + '<div class="tp-shud-tr"><span class="tp-coin" id="tyPts">⚡ +' + tpWordPts(it) + ' EXP</span></div>'
    + '<div class="tp-sfoe">'
    +   '<img class="tp-salien" src="' + foe.file + '?v=' + v + '" alt="' + esc(foe.name) + '" draggable="false">'
    +   '<span class="tp-sword tp-sfoe-word' + (wlen > 7 ? " long" : "") + '">' + esc(it.w) + '</span>'
    +   (mean ? '<span class="tp-sfoe-mean">' + esc(mean) + '</span>' : '')
    +   (fx ? '<span class="tp-sboom" aria-hidden="true">💥</span>' : '')
    + '</div>'
    + (fx ? '<span class="tp-slaser" aria-hidden="true"></span>' : '')
    + '<span class="tp-sshield" aria-hidden="true"></span>'
    + (function(){ var sh = tpShipNow(); return '<div class="tp-sship" data-ship="' + esc(sh.id) + '"><img class="tp-sship-img" src="assets/space/' + esc(sh.file) + '?v=' + v + '" alt="' + esc(sh.name) + '" draggable="false"><span class="tp-sship-lb">' + esc(sh.name) + '</span></div>'; })()
    + (fx ? '<div class="tp-shitpop"><b>⚡ HIT! +' + (Number(fx.gain) || 0) + ' EXP</b>' + (sub ? '<i>' + esc(sub) + '</i>' : '') + '</div>' : '')
    + '<div class="tp-fb' + (fbTxt ? ' no' : '') + '">' + esc(fbTxt) + '</div>'
    + '</div>';
}function tpCockpitHTML(){
  /* 🚀 v3.6.86 — 맨 아래 한 줄 조종석: 좌 ⏭️ 패스 · 중앙 #tyin · 우 ↵ 확인 (민트). 🔄 다시 시작 버튼 없음
     🎙️ v3.6.88 — 정답 순간에도 <input id="tyin"> 을 없애지 않고(잠금 표시만) 포커스·키보드를 그대로 유지합니다 */
  var it = tpItem();
  var readonlyAria = it && it.w ? (esc(it.w) + ' 를 그대로 쳐 봐') : '';
  return '<div class="tp-cockpit' + (TP.locked ? ' locked' : '') + '">'
    + '<button type="button" class="tp-pass" data-act="tpSkip">⏭️ 패스</button>'
    + '<div class="tp-inwrap">'
    +   '<input class="tp-in' + (TP.fb && !TP.fbOk ? " bad" : "") + '" id="tyin" type="text" inputmode="text"'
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
    + '<div class="tp-em" aria-hidden="true">' + (perfect ? "🏆" : "🎉") + '</div>'    + '<div class="tp-ttl">세트 완주!</div>'
    + '<div class="tp-sub">' + M.emoji + " " + esc(M.name) + ' · 정답 ' + TP.ok + ' / ' + TYPE_SET_N
    +   (TP.skips ? " (건너뜀 " + TP.skips + ")" : "") + '</div>'
    + (TP.bonus ? '<div class="tp-bonus tp-setbonus">🏆 10문제 완주 축하 보너스 +' + TP.bonus + ' EXP!</div>' : '')
    + (TP.cry ? '<div class="tp-bonus tp-crybonus">💎 수정 +1개 받았어! 내역에 남았어</div>' : '')
    + (gain
        ? '<div class="tp-bonus">이번 세트 +' + gain + ' EXP 받았어! 포인트 내역에 남았어 ⚡</div>'
        : '<div class="tp-bonus tp-bonus-off">이번 세트에는 받은 포인트가 없어. 다음엔 맞혀 보자! 💪</div>')
    + '<div class="tp-ruleline">1자모 · 1글자 = +1 EXP · 10문제 완주 보너스 +' + TYPE_SET_BONUS + ' EXP · 💎 수정 +1개</div>'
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
  }
  var okm = cp.querySelector(".tp-okmsg");
  if(okm){ okm.hidden = !TP.locked; if(TP.locked) okm.textContent = "✓ " + (TP.fb || "정답!"); }
}
function tpSpaceSwap(){
  var sp = document.getElementById("tpSpace"); if(!sp || !sp.parentNode) return;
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
    return;
  }
  body.classList.remove("tp-play");
  if(study) study.classList.remove("typing-play");
  TP.inLen = 0;
  if(TP.done){
    stHead(100, TYPE_SET_N + " / " + TYPE_SET_N);
    body.innerHTML = tpDoneHTML();
    tools.innerHTML = "";
    tpTickOff();
    tpViewportFit();
    return;
  }
  if(!TP.started){
    stHead(0, "");
    body.innerHTML = tpGateHTML();
    tools.innerHTML = "";
    tpTickOff();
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
  jung: [["ㅗ","ㅜ"],["ㅐ","ㅔ","ㅕ","ㅓ"]],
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
   한 번 = [훈(비슷해도 OK)] + [사이 0~2글자] + [음(초성·중성이 비슷하면 OK)] */
function nhSayHit(h, pair){
  var hun = pair.hun || "", eum = pair.eum || "";
  var n = h.length, hl = hun.length;
  if(!n || !eum || n < hl + 1) return 0;
  function matchEnd(i){                      /* i에서 시작해 가장 빨리 끝나는 한 번의 끝 위치 */
    for(var g=0; g<=2; g++){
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
          /* 훈 전체가 70% 이상 비슷해야 · 훈이 한 글자면 조금 더 또렷해야 */
          ok = sc >= (hl === 1 ? 0.85 : 0.70);
        }
      }
      if(ok && nhEumOK(h.charAt(e), eum)) return e + 1;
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
  const ver = window.__questVersion || "3.6.107";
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
/* ══════════════ 🎤 단어 보고 영영 뜻 말하기 (Pathways) ══════════════ */
/* v3.6.8 (류류님 2026-12-10) — 통과 기준 90%
   영영 뜻의 **모든 단어**(관사·전치사·접속사 포함) 중 90% 이상을 말하면 통과입니다.
   대소문자·문장부호·공백 차이는 무시하고, 음성인식이 흔히 틀리는 한 글자·동음이의어는 살려 줍니다.
   예) "Unusual or surprising" 3단어에서 "unusual surprising" = 2/3 = 66.7% → 불통과
       10단어 중 9단어 = 90% → 통과 */
const DEF_PASS_RATE = 0.9;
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
}/* 같은 낱말로 볼지 — 정확히 같거나, 음성인식이 흔히 틀리는 범위(어간·동음이의어·한 글자)까지 */
function sameWord(t, k){
  if(t === k) return true;
  const ts = stem(t), ks = stem(k);
  if(!ts || !ks) return false;
  if(ts === ks) return true;
  if(isHomophone(ts, ks)) return true;                                   /* know ↔ no · write ↔ right … */
  if(ts.length < 3 || ks.length < 3) return false;
  if(ts.length >= 4 && ks.length >= 4 && (ts.includes(ks) || ks.includes(ts))) return true;
  if(ks.length >= 5 && ts.length >= 5 && near1(ts, ks)) return true;     /* 5글자 이상은 한 글자 차이까지 */
  return false;
}function gradeSpeech(heard, def){
  const want = speechWords(def);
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
  const need = want.length;                        /* 뜻 문장의 모든 단어 수 */
  const gotAll = hits.length >= Math.ceil(need * DEF_PASS_RATE);   /* 90% 이상이면 통과 */
  return { ok: need ? gotAll : true, hits, matched, kws:want, need, rate: need ? hits.length / need : 1 };
}
const SPK = { word:null, phase:"ready", hinted:false, heard:"", interim:"", finalText:"", rec:null, stream:null, chunks:[], sr:null, srError:"", blob:null, stopTimer:null, androidTimer:null, startAt:0, award:0, grade:null, roundKey:null, srUsed:false, srFatal:false, srRestarts:0, tries:0, outTimer:null, mode:"sentence", shown:false };/* 🎚️ Pathways 말하기 3단계 (2026-12-09 류류님) — 문장을 다 보면 3P, 앞 2~3단어만 보면 10P, 안 보고 하면 15P */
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
  SPK.heard = ""; SPK.interim = ""; SPK.finalText = ""; SPK.blob = null; SPK.award = 0; SPK.srError = ""; SPK.grade = null;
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
  battleStagePaint($("#spkBattle"), {scene:"path", total:bst.total, done:bst.done, idx:bst.done});   /* ⚔️ v3.6.82 — Pathways 말하기도 아케인 드래곤과 배틀 */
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
function srCtor(){ return window.SpeechRecognition || window.webkitSpeechRecognition || null; }function isAndroidUA(){ return /Android/i.test(navigator.userAgent || ""); }function srFatalErr(code){ return code === "not-allowed" || code === "service-not-allowed"; }function addFinalText(t){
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
  sr.maxAlternatives = 1;
  sr.onstart = ()=>{ SPK.srUsed = true; };
  sr.onresult = ev=>{
    let interim = "";
    for(let i=ev.resultIndex; i<ev.results.length; i++){
      const r = ev.results[i];
      if(r.isFinal) addFinalText(r[0].transcript);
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
  SPK.phase = "rec"; SPK.heard = ""; SPK.interim = ""; SPK.finalText = ""; SPK.blob = null; SPK.chunks = [];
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
  const g = gradeSpeech(heard, w.d);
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
function rpVoiceSame(heard, target){
  const t = normWord(target);
  const h = normWord(heard);
  if(!t || !h) return false;
  if(h === t) return true;
  if(h === t + "s" || h === t + "es") return true;
  if(t === h + "s" || t === h + "es") return true;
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
