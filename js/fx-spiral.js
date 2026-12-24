/* 🌀 래현 퀘스트 v3.6.132 — 나선형 이펙트 렌더러 (이미지 0장 · CSS 3D + canvas 2D)
   · orbit_rings(수평 궤도 링) : CSS 3D perspective + rotateX(78/74/70°) + rotateZ 회전 · 링 3겹(금·청록·보라)
     — 같은 링을 뒤 레이어(위쪽 절반·어둡게)와 앞 레이어(아래쪽 절반·밝게)로 두 번 그려 무기가 링 사이에 끼어 보입니다.
   · helix_aura(나선 오라) : canvas 2D · 금빛 혜성 입자 14개가 helix(1.6바퀴)를 그리며 아래→위 상승(꼬리 잔상·불티)
     — 무기 뒤(z1) 캔버스는 반투명, 무기 앞(z3) 캔버스는 밝게.
   · twin_helix(이중 나선) : canvas 2D · 불꽃🔥(주황)·드래곤🐉(청록) 두 가닥 리본이 180° 엇갈려 1.6바퀴 감싸 오름.
   · 시안(/workspace/tmp/fx-spiral)의 390×844 고정 좌표를 무기 실제 크기·위치 기준 비율(k)로 환산합니다.
   · 썸네일/라이트박스/아레나는 대표 프레임(dataURL 캐시) 또는 단일 캔버스(stage)로 그립니다.
   · prefers-reduced-motion 이면 정지 프레임 1장만, 탭이 백그라운드(visibilitychange)면 rAF 정지. */
(function(){
  'use strict';

  var IDS = { orbit_rings: 1, helix_aura: 1, twin_helix: 1 };
  function is(id){ return !!IDS[String(id || '')]; }
  function frac(x){ return x - Math.floor(x); }
  function clamp01(x){ return x < 0 ? 0 : x > 1 ? 1 : x; }

  /* ───────────────────────────── 스프라이트(한 번만) ───────────────────────────── */
  function makeSprite(r, g, b){
    var s = 128, c = document.createElement('canvas');
    c.width = c.height = s;
    var x = c.getContext('2d');
    var gr = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    gr.addColorStop(0.00, 'rgba(255,255,255,0.98)');
    gr.addColorStop(0.14, 'rgba(' + r + ',' + g + ',' + b + ',0.95)');
    gr.addColorStop(0.36, 'rgba(' + r + ',' + g + ',' + b + ',0.42)');
    gr.addColorStop(0.68, 'rgba(' + r + ',' + g + ',' + b + ',0.10)');
    gr.addColorStop(1.00, 'rgba(' + r + ',' + g + ',' + b + ',0)');
    x.fillStyle = gr;
    x.fillRect(0, 0, s, s);
    return c;
  }
  var SP = null;
  function sprites(){
    if(SP) return SP;
    SP = {
      gold:   makeSprite(255, 205, 110),
      amber:  makeSprite(255, 150, 55),
      red:    makeSprite(255, 88, 56),
      cyan:   makeSprite(95, 232, 255),
      blue:   makeSprite(96, 150, 255),
      violet: makeSprite(165, 125, 255),
      white:  makeSprite(236, 242, 255)
    };
    return SP;
  }

  /* ───────────────────────────── 공용 그리기 ───────────────────────────── */
  function prep(ctx, dpr){
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'lighter';
  }
  function blob(ctx, sprite, x, y, size, alpha){
    if(alpha <= 0.004 || size <= 0) return;
    ctx.globalAlpha = alpha > 1 ? 1 : alpha;
    ctx.drawImage(sprite, x - size / 2, y - size / 2, size, size);
    ctx.globalAlpha = 1;
  }
  function glyph(ctx, ch, x, y, size, color, glow, additive){
    ctx.save();
    if(additive === false) ctx.globalCompositeOperation = 'source-over';
    ctx.font = Math.max(7, size) + 'px "Noto Color Emoji","Noto Sans KR","Noto Sans CJK KR",sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if(glow){ ctx.shadowColor = glow; ctx.shadowBlur = Math.max(4, size * 0.7); }
    ctx.fillStyle = color;
    ctx.fillText(ch, x, y);
    ctx.restore();
  }

  /* helix 위의 한 점 (u: 0=바닥 → 1=위) · x = cx + R cosθ · (1+persp·z), z = sinθ (z>0 이면 무기 앞) */
  function helixPoint(u, o){
    var R = o.rBase + o.rVar * Math.sin(Math.PI * clamp01(u));
    var th = o.turns * 2 * Math.PI * u + o.phase;
    var z = Math.sin(th);
    var s = 1 + (o.persp == null ? 0.10 : o.persp) * z;
    return { x: o.cx + R * Math.cos(th) * s, y: o.y0 - o.H * u, z: z, th: th, R: R };
  }

  /* ───────────────────────────── B · 나선 오라 ───────────────────────────── */
  function drawHelix(ctxB, ctxF, T, geo){
    var S = sprites(), k = geo.k || 1;
    var o = { cx: geo.cx, y0: geo.y0, H: Math.max(8, geo.y0 - geo.y1), turns: 1.6, phase: 0, rBase: 30 * k, rVar: 68 * k, persp: 0.13 };

    /* 1) 은은한 나선 리본(경로) — 뒤/앞 분리 (ctxB===ctxF 이면 한 캔버스에 차례로) */
    var NS = 96, layer, ctx, i;
    for(layer = 0; layer < 2; layer++){
      ctx = layer ? ctxF : ctxB;
      ctx.lineCap = 'round';
      var prev = null, prevFront = false;
      for(i = 0; i <= NS; i++){
        var u = i / NS, p = helixPoint(u, o), front = p.z >= 0;
        var a = Math.min(1, u / 0.10) * Math.min(1, (1 - u) / 0.08);
        if(prev && front === prevFront && front === (layer === 1)){
          ctx.beginPath();
          ctx.moveTo(prev.x, prev.y);
          ctx.lineTo(p.x, p.y);
          ctx.strokeStyle = 'rgba(255,205,120,' + ((layer ? 0.30 : 0.11) * a) + ')';
          ctx.lineWidth = Math.max(0.8, (layer ? 2.6 : 1.7) * k * (1 + 0.35 * p.z));
          ctx.stroke();
        }
        prev = p; prevFront = front;
      }
    }

    /* 2) 혜성 입자 — 꼬리 잔상 13샘플 */
    var B_LIFE = 2.6, B_N = 14, B_TAIL = 13, B_STEP = 0.0088;
    for(i = 0; i < B_N; i++){
      var ph = frac(i / B_N + frac(i * 0.618) * 0.04);
      var uh = frac(T / B_LIFE + ph);
      for(var j = 0; j < B_TAIL; j++){
        var uj = uh - j * B_STEP;
        if(uj < 0) break;
        var q = helixPoint(uj, o);
        var c = q.z >= 0 ? ctxF : ctxB;
        var fade = 1 - j / B_TAIL;
        var frontK = q.z >= 0 ? 1 : 0.42;
        var depthS = 0.72 + 0.38 * (q.z + 1) / 2;
        var size = (11 + 27 * fade) * depthS * k;
        blob(c, (i % 3 === 0) ? S.white : S.gold, q.x, q.y, size * 1.25, Math.pow(fade, 1.55) * frontK * 0.92);
        if(j === 0){
          blob(c, S.white, q.x, q.y, size * 0.62, frontK * 0.95);
          if(q.z > 0.05) glyph(c, '✦', q.x, q.y, (15 + 2 * Math.sin(T * 7 + i)) * k, 'rgba(255,244,200,.95)', null);
        }
      }
    }

    /* 3) 떠오르는 잔불(작은 빛점) 8개 */
    for(i = 0; i < 8; i++){
      var uu = frac(T * 0.055 + i * 0.173);
      var ang = i * 1.7;
      var x = geo.cx + Math.cos(ang + T * 0.5) * (52 + 26 * frac(i * 0.37)) * k;
      var y = geo.y0 - 8 * k - uu * o.H;
      blob(ctxF, S.gold, x + Math.sin(T * 1.6 + i) * 5 * k, y, 12 * k, 0.5 * Math.min(1, uu / 0.1) * Math.min(1, (1 - uu) / 0.2));
    }
  }

  /* ───────────────────────────── C · 이중 나선 ───────────────────────────── */
  function strandDefs(k, geo){
    var S = sprites();
    return [
      { id: 'fire', phase: 0, rBase: 72 * k, rVar: 20 * k, turns: 1.6, persp: 0.14, cx: geo.cx, y0: geo.y0, H: Math.max(8, geo.y0 - geo.y1),
        cA: '255,162,62', cB: '255,236,178', spA: S.amber, spB: S.gold, tickCol: 'rgba(255,240,190,.98)', head: '🔥', headGlow: 'rgba(255,120,30,.95)' },
      { id: 'dragon', phase: Math.PI, rBase: 80 * k, rVar: 20 * k, turns: 1.6, persp: 0.14, cx: geo.cx, y0: geo.y0, H: Math.max(8, geo.y0 - geo.y1),
        cA: '90,225,255', cB: '200,245,255', spA: S.cyan, spB: S.violet, tickCol: 'rgba(200,246,255,.98)', head: '🐉', headGlow: 'rgba(90,200,255,.95)' }
    ];
  }
  function drawStrandRibbon(ctxB, ctxF, o, uh, NS, k){
    var layer, ctx, i;
    for(layer = 0; layer < 2; layer++){
      ctx = layer ? ctxF : ctxB;
      ctx.lineCap = 'round';
      var prev = null, pf = false, pd = 0;
      for(i = 0; i <= NS; i++){
        var u = i / NS;
        var p = helixPoint(u, o);
        var d = frac(uh - u);                       /* 0=머리 → 1=꼬리 끝 */
        var front = p.z >= 0;
        if(prev && front === pf && front === (layer === 1)){
          var dm = (d + pd) / 2;
          var bm = Math.pow(1 - dm, 1.9);           /* 머리에 가까울수록 밝게 */
          var wCore = Math.max(0.9, (2.0 + 4.6 * bm) * k);
          ctx.beginPath(); ctx.moveTo(prev.x, prev.y); ctx.lineTo(p.x, p.y);
          ctx.strokeStyle = 'rgba(' + o.cA + ',' + ((layer ? 0.15 : 0.055) * (0.30 + 0.70 * bm)) + ')';
          ctx.lineWidth = wCore * 5.0; ctx.stroke();

          ctx.beginPath(); ctx.moveTo(prev.x, prev.y); ctx.lineTo(p.x, p.y);
          ctx.strokeStyle = 'rgba(' + o.cA + ',' + ((layer ? 0.62 : 0.24) * (0.22 + 0.78 * bm)) + ')';
          ctx.lineWidth = wCore; ctx.stroke();

          ctx.beginPath(); ctx.moveTo(prev.x, prev.y); ctx.lineTo(p.x, p.y);
          ctx.strokeStyle = 'rgba(' + o.cB + ',' + ((layer ? 0.90 : 0.30) * bm) + ')';
          ctx.lineWidth = Math.max(0.6, wCore * 0.40); ctx.stroke();
        }
        prev = p; pf = front; pd = d;
      }
    }
  }
  function drawTwin(ctxB, ctxF, T, geo){
    var k = geo.k || 1;
    var strands = strandDefs(k, geo);
    var NS = Math.max(64, Math.round(140 * Math.min(1, k + 0.15)));
    var C_LIFE = 2.1;
    for(var s = 0; s < strands.length; s++){
      var o = strands[s];
      var uh = frac(T / C_LIFE + (s ? 0.5 : 0));   /* 두 가닥은 180° 엇갈려 같은 높이를 돈다 */
      drawStrandRibbon(ctxB, ctxF, o, uh, NS, k);

      /* 꼬리 혜성 알갱이(머리 뒤로) */
      for(var j = 1; j <= 10; j++){
        var uj = frac(uh - j * 0.0085);
        var q = helixPoint(uj, o);
        var c = q.z >= 0 ? ctxF : ctxB;
        var fade = Math.pow(1 - j / 11, 1.5) * (q.z >= 0 ? 1 : 0.4);
        blob(c, o.spB, q.x, q.y, (10 + 18 * (1 - j / 11)) * k, fade * 0.9);
      }

      /* 나선을 따라 흐르는 빛 틱 ✦ 26개 */
      for(var t = 0; t < 26; t++){
        var ut = (t + 0.5) / 26;
        var pt = helixPoint(ut, o);
        var d = frac(uh - ut);
        var bm = Math.pow(1 - d, 1.7);
        if(bm < 0.05) continue;
        var ct = pt.z >= 0 ? ctxF : ctxB;
        var kk = pt.z >= 0 ? 1 : 0.38;
        blob(ct, o.spA, pt.x, pt.y, (10 + 14 * bm) * k, bm * 0.62 * kk);
        glyph(ct, '✦', pt.x, pt.y, (8 + 5 * bm) * k, o.tickCol, null);
      }

      /* 가닥 머리(이모지 🔥 / 🐉) */
      var ph = helixPoint(uh, o);
      var ch = ph.z >= 0 ? ctxF : ctxB;
      var hk = ph.z >= 0 ? 1 : 0.45;
      blob(ch, o.spA, ph.x, ph.y, 58 * k, 0.55 * hk);
      blob(ch, o.spB, ph.x, ph.y, 26 * k, 0.85 * hk);
      glyph(ch, o.head, ph.x, ph.y, (ph.z >= 0 ? 36 : 26) * k, '#fff', o.headGlow, false);
    }
  }

  /* ───────────────────────────── A · 수평 궤도 링 (대표 프레임 2D · 썸네일용) ───────────────────────────── */
  var RINGS = [
    { w: 304, ty: -64, tilt: 78, c: '#FFD36B', c2: '#FFF3C4', t: 5.2, dir: 1,  sparks: [18, 138, 252] },
    { w: 240, ty:   0, tilt: 74, c: '#5FE8FF', c2: '#DFFBFF', t: 3.4, dir: -1, sparks: [66, 196, 318] },
    { w: 182, ty:  58, tilt: 70, c: '#B48CFF', c2: '#EFE1FF', t: 2.4, dir: 1,  sparks: [2, 122, 242] }
  ];
  function drawRings2D(ctx, S, T){
    var k = S / 320;
    var cx = S / 2, cy = S * 0.54;
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    var g = ctx.createRadialGradient(cx, cy, 0, cx, cy, S * 0.46);
    g.addColorStop(0, 'rgba(120,140,255,.22)');
    g.addColorStop(0.6, 'rgba(80,100,220,.08)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);
    ctx.restore();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';

    for(var ri = 0; ri < RINGS.length; ri++){
      var r = RINGS[ri];
      var R = (r.w / 2) * k, ry = R * Math.cos(r.tilt * Math.PI / 180), y0 = cy + r.ty * k;
      var rot = T * (2 * Math.PI / r.t) * r.dir;
      /* 뒤쪽(위) 절반 — 어둡게 */
      ctx.save();
      ctx.globalAlpha = 0.55;
      ctx.strokeStyle = r.c;
      ctx.lineWidth = Math.max(1.2, 2.2 * k);
      ctx.beginPath(); ctx.ellipse(cx, y0, R, ry, 0, Math.PI, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 0.35;
      ctx.strokeStyle = r.c2;
      ctx.lineWidth = Math.max(0.8, 1.0 * k);
      ctx.beginPath(); ctx.ellipse(cx, y0, R * 0.87, ry * 0.87, 0, Math.PI, Math.PI * 2); ctx.stroke();
      ctx.restore();
      /* 눈금(틱) — 앞뒤 모두 은은하게 */
      ctx.save();
      for(var t = 0; t < 40; t++){
        var th = rot + t * (2 * Math.PI / 40);
        var c0 = Math.cos(th), s0 = Math.sin(th);
        var front = s0 >= 0;
        ctx.globalAlpha = front ? 0.75 : 0.28;
        ctx.strokeStyle = r.c2;
        ctx.lineWidth = Math.max(0.7, 1.1 * k);
        ctx.beginPath();
        ctx.moveTo(cx + c0 * R * 0.78, y0 + s0 * ry * 0.78);
        ctx.lineTo(cx + c0 * R * 0.96, y0 + s0 * ry * 0.96);
        ctx.stroke();
      }
      ctx.restore();
      /* 앞쪽(아래) 절반 — 밝게 + 빛무리 */
      ctx.save();
      ctx.shadowColor = r.c; ctx.shadowBlur = 7 * k;
      ctx.strokeStyle = r.c; ctx.lineWidth = Math.max(1.4, 2.6 * k);
      ctx.beginPath(); ctx.ellipse(cx, y0, R, ry, 0, 0, Math.PI); ctx.stroke();
      ctx.strokeStyle = r.c2; ctx.lineWidth = Math.max(0.8, 1.1 * k);
      ctx.beginPath(); ctx.ellipse(cx, y0, R * 0.87, ry * 0.87, 0, 0, Math.PI); ctx.stroke();
      ctx.restore();
      /* 궤도 위 ✦ 3개 */
      for(var si = 0; si < r.sparks.length; si++){
        var ang = rot + r.sparks[si] * Math.PI / 180;
        var sx = cx + Math.cos(ang) * R, sy = y0 + Math.sin(ang) * ry;
        var fz = Math.sin(ang) >= 0;
        ctx.save();
        ctx.globalAlpha = fz ? 1 : 0.45;
        ctx.shadowColor = r.c; ctx.shadowBlur = 8 * k;
        ctx.fillStyle = '#fff';
        ctx.font = '900 ' + Math.max(6, 17 * k) + 'px "Noto Sans KR",sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('✦', sx, sy);
        ctx.restore();
      }
    }
  }

  /* ───────────────────────────── 대표 프레임(dataURL) 캐시 ───────────────────────────── */
  var THUMB = {};
  function stageGeo(S){ return { cx: S / 2, y0: S * 0.88, y1: S * 0.12, k: S / 320 }; }
  function thumb(id){
    id = String(id || '');
    if(THUMB[id]) return THUMB[id];
    var S = 256, cv = document.createElement('canvas');
    cv.width = cv.height = S;
    var ctx = cv.getContext('2d');
    prep(ctx, 1);
    if(id === 'orbit_rings'){ drawRings2D(ctx, S, 0.5); }
    else if(id === 'helix_aura'){ drawHelix(ctx, ctx, 0.55, stageGeo(S)); }
    else if(id === 'twin_helix'){ drawTwin(ctx, ctx, 0.55, stageGeo(S)); }
    THUMB[id] = cv.toDataURL('image/png');
    return THUMB[id];
  }

  /* ───────────────────────────── rAF 러너 (가시성·reduced-motion) ───────────────────────────── */
  var runners = [];
  var visBound = false;
  function bindVisibility(){
    if(visBound || typeof document === 'undefined') return;
    visBound = true;
    document.addEventListener('visibilitychange', function(){
      if(document.hidden){ runners.forEach(function(r){ r.pause(); }); }
      else { runners.forEach(function(r){ r.start(); }); }
    });
  }
  function makeRunner(draw){
    var r = {
      active: true, raf: 0, last: 0, T: 0,
      reduced: !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches),
      pause: function(){ if(r.raf){ cancelAnimationFrame(r.raf); r.raf = 0; } },
      start: function(){
        if(!r.active || r.raf || document.hidden) return;
        if(r.reduced){ try{ draw(0.55); }catch(e){} return; }
        r.last = 0;
        r.raf = requestAnimationFrame(step);
      },
      destroy: function(){ r.active = false; r.pause(); var i = runners.indexOf(r); if(i >= 0) runners.splice(i, 1); }
    };
    function step(now){
      r.raf = 0;
      if(!r.active) return;
      if(!r.last) r.last = now;
      var dt = Math.min(0.05, (now - r.last) / 1000);
      r.last = now;
      r.T += dt;
      var keep = true;
      try{ keep = draw(r.T); }catch(e){ keep = true; }
      if(keep === false){ r.destroy(); return; }
      if(r.active) r.raf = requestAnimationFrame(step);
    }
    bindVisibility();
    runners.push(r);
    return r;
  }

  /* ───────────────────────────── A · 궤도 링 마크업(CSS 3D) ───────────────────────────── */
  function ringHTML(r, k){
    var w = Math.round(r.w * k), ty = Math.round(r.ty * k);
    var sp = r.sparks.map(function(a){
      return '<span class="sfx-sp" style="transform:rotate(' + a + 'deg) translateX(' + (w / 2) + 'px)"><i>✦</i></span>';
    }).join('');
    return '<div class="sfx-rw" style="--w:' + w + 'px;--ty:' + ty + 'px;--tilt:' + r.tilt + 'deg;--c:' + r.c + ';--c2:' + r.c2 + ';--t:' + r.t + 's;--dir:' + (r.dir > 0 ? 'normal' : 'reverse') + '">'
      + '<div class="sfx-spin"><i class="sfx-ln"></i><i class="sfx-tk"></i>' + sp + '</div></div>';
  }
  function ringsHTML(k){
    var s = '';
    for(var i = 0; i < RINGS.length; i++) s += ringHTML(RINGS[i], k);
    return s;
  }
  function setRingVars(el, k, cx, ry, persp){
    el.style.setProperty('--sfx-k', String(k));
    el.style.setProperty('--sfx-cx', typeof cx === 'number' ? (cx + 'px') : cx);
    el.style.setProperty('--sfx-ry', typeof ry === 'number' ? (ry + 'px') : ry);
    el.style.setProperty('--sfx-persp', Math.round(persp) + 'px');
    el.style.perspectiveOrigin = (typeof cx === 'number' ? (cx + 'px') : cx) + ' ' + (typeof ry === 'number' ? (ry + 'px') : ry);
  }

  /* ───────────────────────────── 로비 마운트(무기 앞/뒤 분리) ───────────────────────────── */
  var lobbyInst = null;

  function unmountLobby(){
    if(!lobbyInst) return;
    try{
      if(lobbyInst.runner) lobbyInst.runner.destroy();
      if(lobbyInst.back) lobbyInst.back.innerHTML = '';
      if(lobbyInst.front) lobbyInst.front.innerHTML = '';
      if(lobbyInst.back) lobbyInst.back.style.cssText = '';
      if(lobbyInst.front) lobbyInst.front.style.cssText = '';
    }catch(e){}
    lobbyInst = null;
  }

  function lobbyLayout(inst){
    var els = inst.els;
    var showR = els.show.getBoundingClientRect();
    var wR = els.weapon.getBoundingClientRect();
    var W = Math.max(40, showR.width), H = Math.max(40, showR.height);
    var wh = wR.height || 300;
    var k = Math.max(0.28, Math.min(1.9, wh / 300));
    var cx = (wR.left + wR.width / 2) - showR.left;
    var wTop = wR.top - showR.top, wBot = wR.bottom - showR.top;
    var podTop = els.podium ? (els.podium.getBoundingClientRect().top - showR.top) : (wBot - 20 * k);
    var y0 = Math.min(wBot - 14 * k, podTop + 2);
    var y1 = wTop + 8 * k;
    if(y0 - y1 < 40 * k) y1 = y0 - 40 * k;
    inst.W = W; inst.H = H; inst.k = k;
    inst.geo = { cx: cx, y0: y0, y1: y1, k: k };
    inst.ringY = wTop + 0.589 * wh;
    return inst;
  }

  function mountLobby(id, els){
    if(lobbyInst && lobbyInst.id === id && els && lobbyInst.els && lobbyInst.els.back === els.back && lobbyInst.els.front === els.front && els.back.isConnected){
      try{ lobbyInst.layout(); return lobbyInst; }catch(e){}
    }
    unmountLobby();
    if(!is(id) || !els || !els.show || !els.weapon || !els.back || !els.front) return null;
    if(typeof els.weapon.getBoundingClientRect !== 'function') return null;
    var inst = { id: id, els: els };
    lobbyInst = inst;

    if(id === 'orbit_rings'){
      inst.layout = function(){
        lobbyLayout(inst);
        var k = inst.k, html = ringsHTML(k);
        els.back.innerHTML = html; els.front.innerHTML = html;
        setRingVars(els.back, k, inst.geo.cx, inst.ringY, 820 * k);
        setRingVars(els.front, k, inst.geo.cx, inst.ringY, 820 * k);
      };
      inst.layout();
      return inst;
    }

    /* B · 나선 오라 / C · 이중 나선 — 캔버스 2장(뒤 z1 · 앞 z3) */
    var cb = document.createElement('canvas'); cb.className = 'sfx-cv sfx-cv-back';
    var cf = document.createElement('canvas'); cf.className = 'sfx-cv sfx-cv-front';
    els.back.innerHTML = ''; els.front.innerHTML = '';
    els.back.appendChild(cb); els.front.appendChild(cf);
    inst.cb = cb; inst.cf = cf;
    inst.ctxB = cb.getContext('2d'); inst.ctxF = cf.getContext('2d');
    inst.layout = function(){
      lobbyLayout(inst);
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      inst.dpr = dpr;
      var nw = Math.round(inst.W * dpr), nh = Math.round(inst.H * dpr);
      var resized = (cb.width !== nw || cb.height !== nh);
      if(resized){
        cb.width = nw; cb.height = nh;
        cf.width = nw; cf.height = nh;
      }
      if(resized || !inst.runner) inst.draw(inst.runner ? inst.runner.T : 0.55, true);
    };
    inst.draw = function(T, once){
      if(!once && !cb.isConnected) return false;
      prep(inst.ctxB, inst.dpr); prep(inst.ctxF, inst.dpr);
      if(id === 'helix_aura') drawHelix(inst.ctxB, inst.ctxF, T, inst.geo);
      else drawTwin(inst.ctxB, inst.ctxF, T, inst.geo);
      return true;
    };
    inst.layout();
    inst.runner = makeRunner(function(T){ return inst.draw(T); });
    inst.runner.start();
    return inst;
  }

  /* ───────────────────────────── 단일 캔버스 스테이지(라이트박스·아레나) ───────────────────────────── */
  var STAGES = [];
  function mountStage(el, id){
    if(!el) return null;
    unmountStage(el);
    id = String(id || '');
    if(!is(id)) return null;
    var size = function(){ var s = el.clientWidth || 0; var h = el.clientHeight || 0; var v = Math.min(s || h || 240, h || s || 240); return Math.max(40, v); };

    if(id === 'orbit_rings'){
      var S0 = size(), k0 = S0 / 320;
      el.innerHTML = '<div class="lb-spiral lb-spiral-back">' + ringsHTML(k0) + '</div><div class="lb-spiral lb-spiral-front">' + ringsHTML(k0) + '</div>';
      var back = el.querySelector('.lb-spiral-back'), front = el.querySelector('.lb-spiral-front');
      var inst0 = { kind: 'rings', el: el, back: back, front: front };
      inst0.layout = function(){
        var S = size(), k = S / 320;
        var h = ringsHTML(k);
        back.innerHTML = h; front.innerHTML = h;
        setRingVars(back, k, '50%', '54%', 820 * k);
        setRingVars(front, k, '50%', '54%', 820 * k);
      };
      inst0.destroy = function(){ try{ back.innerHTML = ''; front.innerHTML = ''; }catch(e){} var i = STAGES.indexOf(inst0); if(i >= 0) STAGES.splice(i, 1); };
      el._rqSpiral = inst0;
      STAGES.push(inst0);
      return inst0;
    }

    var cv = document.createElement('canvas'); cv.className = 'sfx-stage-cv';
    el.innerHTML = ''; el.appendChild(cv);
    var ctx = cv.getContext('2d');
    var inst = { kind: 'cv', id: id, el: el, cv: cv, ctx: ctx };
    inst.layout = function(){
      var S = size();
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      inst.S = S; inst.dpr = dpr;
      cv.width = Math.round(S * dpr); cv.height = Math.round(S * dpr);
      cv.style.width = S + 'px'; cv.style.height = S + 'px';
      inst.geo = stageGeo(S);
      inst.draw(inst.runner ? inst.runner.T : 0.55, true);
    };
    inst.draw = function(T, once){
      if(!once && !cv.isConnected) return false;
      prep(inst.ctx, inst.dpr);
      if(id === 'helix_aura') drawHelix(inst.ctx, inst.ctx, T, inst.geo);
      else drawTwin(inst.ctx, inst.ctx, T, inst.geo);
      return true;
    };
    inst.layout();
    inst.runner = makeRunner(function(T){ return inst.draw(T); });
    inst.runner.start();
    inst.destroy = function(){ try{ if(inst.runner) inst.runner.destroy(); }catch(e){} try{ el.innerHTML = ''; }catch(e){} var i = STAGES.indexOf(inst); if(i >= 0) STAGES.splice(i, 1); };
    el._rqSpiral = inst;
    STAGES.push(inst);
    return inst;
  }
  function unmountStage(el){
    if(!el) return;
    try{ if(el._rqSpiral && el._rqSpiral.destroy) el._rqSpiral.destroy(); }catch(e){}
    try{ el._rqSpiral = null; }catch(e){}
  }

  /* 아레나(Reading Planet) — rpArenaInnerHTML 이 다시 그린 뒤 호출 */
  function mountArena(root){
    try{
      if(!root) return;
      if(root._rqArena){ try{ unmountStage(root._rqArena.box); }catch(e){} root._rqArena = null; }
      var box = root.querySelector('.rp-arena-fx[data-spiral]');
      if(!box) return;
      var id = box.getAttribute('data-spiral');
      mountStage(box, id);
      root._rqArena = { box: box };
    }catch(e){}
  }

  /* 창 크기·방향이 바뀌면 현재 레이어 다시 배치 */
  var rzT = 0;
  if(typeof window !== 'undefined' && window.addEventListener){
    window.addEventListener('resize', function(){
      clearTimeout(rzT);
      rzT = setTimeout(function(){
        try{ if(lobbyInst && lobbyInst.layout) lobbyInst.layout(); }catch(e){}
        STAGES.slice().forEach(function(inst){
          try{ if(inst && inst.layout && inst.el && inst.el.isConnected) inst.layout(); }catch(e){}
        });
      }, 140);
    });
    window.addEventListener('orientationchange', function(){ setTimeout(function(){ try{ if(lobbyInst && lobbyInst.layout) lobbyInst.layout(); }catch(e){} }, 250); });
  }

  window.RQSpiral = {
    is: is,
    ids: Object.keys(IDS),
    thumb: thumb,
    mountLobby: mountLobby,
    unmountLobby: unmountLobby,
    mountStage: mountStage,
    unmountStage: unmountStage,
    mountArena: mountArena,
    _runners: runners,
    _lobby: function(){ return lobbyInst; }
  };
})();
