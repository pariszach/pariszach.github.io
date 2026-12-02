/* ==========================================================
   Snowboard run: an optional, short pixel-art game.
   Each gate is one of the portfolio projects. Loaded on demand
   from the Home page, so it adds nothing to normal page loads.
   Controls: Space / Arrow Up / W / click / tap = jump.
   ========================================================== */
(function () {
  'use strict';
  if (window.snowboardGame) return;

  /* ---------- Content ---------- */
  var GATES = [
    { label: 'BEAM', href: 'beam.html', fact: 'A thesis redesign of an internal learning platform, graded 7.0.' },
    { label: 'Mastersportal', href: 'mastersportal.html', fact: 'Desk research, interviews and personas for students, in 1.5 months.' },
    { label: 'DOULA', href: 'doula.html', fact: 'A mobile app designed in 2 weeks for the client DTT.' },
    { label: 'Yield farming', href: 'yield-farming.html', fact: 'A research case study on yield farming, over 3 months.' },
    { label: 'ESA Rosetta', href: 'esa-rosetta.html', fact: 'An official ESA commission: 22 personal stories, built in 30 days.' },
    { label: 'Drone delivery app', href: 'drone-app.html', fact: 'A loyalty app for drone deliveries to health workers, in 1 month.' },
    { label: 'Pixel landing page', href: 'pixel-game.html', fact: 'A pixelated page that teaches through play, made in 15 days.' }
  ];

  /* ---------- Constants ---------- */
  var W = 320, H = 180;
  var SLOPE = 0.28;
  var GATE_START = 900, GATE_GAP = 650;
  var FINISH = GATE_START + GATE_GAP * (GATES.length - 1) + 520;
  var RIDER_SX = 92, RIDER_SY = 112;
  var GRAVITY = 650, JUMP_V = 215;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var SPEED_MIN = reduce ? 55 : 90, SPEED_MAX = reduce ? 80 : 135;

  var C = {
    ink: '#2A2623', cream: '#F6EFE3', butter: '#F4C95D', coral: '#E8694D', sage: '#5F8A6E', sageDeep: '#3F6650',
    snow: '#F4F8FB', white: '#FFFFFF', navy: '#1D203E', skin: '#F2C9A5', wood: '#7A5232', woodLight: '#C89F6B',
    rock: '#8B97A6', rockLight: '#AEB8C4'
  };
  var SKY = ['#9CC6E3', '#B3D4EA', '#C9E0EF', '#DDEBF3', '#EDF1F1', '#F6EFE3'];

  /* ---------- Terrain ---------- */
  function ground(x) { return x * SLOPE + 4 * Math.sin(x / 37) + 2.5 * Math.sin(x / 17 + 1.3); }
  function slopeAt(x) { return SLOPE + (4 / 37) * Math.cos(x / 37) + (2.5 / 17) * Math.cos(x / 17 + 1.3); }
  function hash(n) { var s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
  function rngFactory(seed) {
    return function () { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  /* ---------- DOM ---------- */
  var dlg, box, canvas, ctx, overlayStart, overlayEnd, hudGates, hudStumbles, hudTime, card, live, jumpBtn;
  var built = false;

  function el(tag, cls, html) { var n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; }

  function build() {
    if (built) return;
    built = true;
    dlg = el('dialog', 'sb-dialog');
    dlg.setAttribute('aria-label', 'Snowboard run, an optional game');
    var list = GATES.map(function (g) { return '<li><a href="' + g.href + '">' + g.label + '</a></li>'; }).join('');
    dlg.innerHTML =
      '<div class="sb-box" tabindex="-1">' +
        '<div class="sb-top">' +
          '<div class="sb-hud" aria-hidden="true"><span>Gates <b data-sb="gates">0/' + GATES.length + '</b></span><span>Stumbles <b data-sb="stumbles">0</b></span><span>Time <b data-sb="time">0.0s</b></span></div>' +
          '<button type="button" class="sb-close" data-sb-act="close" aria-label="Close the game">&times;</button>' +
        '</div>' +
        '<div class="sb-stage">' +
          '<canvas width="' + W + '" height="' + H + '" aria-label="Snowboard game. A rider slides down a snowy slope; press space or tap to jump." role="img"></canvas>' +
          '<div class="sb-card" hidden></div>' +
          '<div class="sb-overlay sb-start">' +
            '<h2>Snowboard break</h2>' +
            '<p>Ride down the mountain and pass through ' + GATES.length + ' gates. Each gate is one of my projects.</p>' +
            '<p class="sb-keys"><kbd>Space</kbd> or tap to jump over rocks and logs.</p>' +
            (reduce ? '<p class="sb-small">Reduced motion is on, so the run is slower and calmer.</p>' : '') +
            '<div class="sb-btns"><button type="button" class="sb-btn" data-sb-act="start">Start</button>' +
            '<a class="sb-btn sb-btn-ghost" href="#case-studies" data-sb-act="skip">No thanks, show me the projects</a></div>' +
          '</div>' +
          '<div class="sb-overlay sb-end" hidden>' +
            '<h2 data-sb="endtitle">Run complete</h2>' +
            '<p data-sb="endtext"></p>' +
            '<ul class="sb-list">' + list + '</ul>' +
            '<div class="sb-btns"><button type="button" class="sb-btn" data-sb-act="again">Ride again</button>' +
            '<button type="button" class="sb-btn sb-btn-ghost" data-sb-act="close">Close</button></div>' +
          '</div>' +
        '</div>' +
        '<div class="sb-bottom"><button type="button" class="sb-jump" data-sb-act="jump">Jump</button>' +
        '<span class="sb-small">Space, Arrow Up, W, click or tap to jump. Esc closes the game.</span></div>' +
        '<div class="sb-live" role="status" aria-live="polite"></div>' +
      '</div>';
    document.body.appendChild(dlg);
    box = dlg.querySelector('.sb-box');
    canvas = dlg.querySelector('canvas');
    ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    overlayStart = dlg.querySelector('.sb-start');
    overlayEnd = dlg.querySelector('.sb-end');
    hudGates = dlg.querySelector('[data-sb="gates"]');
    hudStumbles = dlg.querySelector('[data-sb="stumbles"]');
    hudTime = dlg.querySelector('[data-sb="time"]');
    card = dlg.querySelector('.sb-card');
    live = dlg.querySelector('.sb-live');
    jumpBtn = dlg.querySelector('.sb-jump');

    dlg.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('[data-sb-act]');
      if (a) {
        var act = a.getAttribute('data-sb-act');
        if (act === 'close') close();
        else if (act === 'start' || act === 'again') start();
        else if (act === 'skip') close();
        else if (act === 'jump') jump();
        return;
      }
      if (e.target === canvas && mode === 'playing') jump();
    });
    dlg.addEventListener('pointerdown', function (e) { if (e.target === canvas && mode === 'playing') e.preventDefault(); });
    dlg.addEventListener('close', onClosed);
    dlg.addEventListener('cancel', function () { /* Esc: let the dialog close */ });
    document.addEventListener('keydown', onKey, true);
    makeSprite();
  }

  /* ---------- State ---------- */
  var mode = 'idle'; // idle | ready | playing | done
  var raf = null, last = 0;
  var rider, obstacles, gatesState, cam, particles, snowfall, rnd, t, stumbles, passed, shake, cardTimer, jumpBuffer, sprite;

  function reset() {
    rnd = rngFactory((Date.now() & 0xffffff) + 17);
    rider = { x: 0, y: ground(0), vy: 0, air: false, coyote: 0, slow: 0, inv: 0, spin: 0, angle: 0, puff: 0 };
    cam = { x: -RIDER_SX, y: ground(0) - RIDER_SY };
    gatesState = GATES.map(function (g, i) { return { x: GATE_START + i * GATE_GAP, passed: false }; });
    obstacles = [];
    var x = 420;
    while (x < FINISH - 260) {
      var near = false;
      for (var i = 0; i < gatesState.length; i++) if (x > gatesState[i].x - 110 && x < gatesState[i].x + 90) near = true;
      if (near) { x += 60; continue; }
      var r = rnd(), type = r < 0.4 ? 'rock' : r < 0.75 ? 'log' : 'stump';
      var size = type === 'rock' ? [12, 9] : type === 'log' ? [20, 7] : [10, 12];
      obstacles.push({ x: x, w: size[0], h: size[1], type: type, hit: false });
      x += 175 + rnd() * 140;
    }
    particles = [];
    snowfall = [];
    if (!reduce) for (var s = 0; s < 36; s++) snowfall.push({ x: Math.random() * W, y: Math.random() * H, v: 12 + Math.random() * 18, d: Math.random() * 6 });
    t = 0; stumbles = 0; passed = 0; shake = 0; jumpBuffer = 0;
    updateHud();
    card.hidden = true;
  }

  function updateHud() {
    hudGates.textContent = passed + '/' + GATES.length;
    hudStumbles.textContent = stumbles;
    hudTime.textContent = t.toFixed(1) + 's';
  }

  /* ---------- Sprite ---------- */
  function makeSprite() {
    sprite = document.createElement('canvas');
    sprite.width = 24; sprite.height = 24;
    var g = sprite.getContext('2d');
    function r(c, x, y, w, h) { g.fillStyle = c; g.fillRect(x, y, w, h); }
    r(C.ink, 1, 20, 22, 3);              // board edge
    r(C.butter, 2, 20, 20, 2);           // board
    r(C.ink, 18, 19, 3, 1);              // nose
    r(C.navy, 8, 14, 3, 6);              // back leg
    r(C.navy, 13, 14, 3, 6);             // front leg
    r(C.coral, 7, 6, 10, 9);             // jacket
    r('#C94A30', 7, 12, 10, 3);          // jacket shade
    r(C.coral, 5, 8, 2, 5);              // back arm
    r(C.coral, 17, 8, 2, 5);             // front arm
    r(C.cream, 8, 6, 8, 2);              // scarf
    r(C.cream, 5, 7, 3, 4);              // scarf tail
    r(C.skin, 9, 2, 6, 5);               // head
    r(C.ink, 12, 3, 3, 2);               // goggles
    r(C.butter, 8, 0, 8, 3);             // beanie
    r(C.coral, 8, 2, 8, 1);              // beanie brim
  }

  /* ---------- Input ---------- */
  function jump() {
    if (mode !== 'playing') return;
    jumpBuffer = 0.12;
  }
  function onKey(e) {
    if (!dlg || !dlg.open) return;
    var k = e.key;
    if (mode === 'playing' && (k === ' ' || k === 'ArrowUp' || k === 'w' || k === 'W')) {
      e.preventDefault();
      e.stopPropagation();
      if (!e.repeat) jump();
    }
  }

  /* ---------- Game flow ---------- */
  var opener = null;
  function open(trigger) {
    build();
    opener = trigger || document.activeElement;
    if (dlg.open) return;
    mode = 'ready';
    reset();
    overlayStart.hidden = false;
    overlayEnd.hidden = true;
    document.body.classList.add('sb-open');
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
    draw();
    var startBtn = dlg.querySelector('[data-sb-act="start"]');
    if (startBtn) startBtn.focus();
  }
  function close() {
    if (dlg.open && dlg.close) dlg.close(); else { dlg.removeAttribute('open'); onClosed(); }
  }
  function onClosed() {
    mode = 'idle';
    if (raf) { cancelAnimationFrame(raf); raf = null; }
    document.body.classList.remove('sb-open');
    if (opener && opener.focus) { try { opener.focus(); } catch (e) { /* ignore */ } }
  }
  function start() {
    reset();
    overlayStart.hidden = true;
    overlayEnd.hidden = true;
    mode = 'playing';
    box.focus();
    last = 0;
    if (raf) cancelAnimationFrame(raf);
    raf = requestAnimationFrame(frame);
  }
  function finish() {
    mode = 'done';
    card.hidden = true;
    var title = dlg.querySelector('[data-sb="endtitle"]');
    var text = dlg.querySelector('[data-sb="endtext"]');
    title.textContent = 'Run complete!';
    text.textContent = 'You passed ' + passed + ' of ' + GATES.length + ' gates in ' + t.toFixed(1) + ' seconds, with ' + stumbles + (stumbles === 1 ? ' stumble' : ' stumbles') + '. Pick a project to read:';
    overlayEnd.hidden = false;
    live.textContent = 'Run complete. ' + passed + ' of ' + GATES.length + ' gates passed.';
    if (window.portfolioGame && window.portfolioGame.finishedRun) window.portfolioGame.finishedRun();
    var again = dlg.querySelector('[data-sb-act="again"]');
    if (again) again.focus();
  }

  /* ---------- Update ---------- */
  function frame(ts) {
    if (mode !== 'playing') return;
    if (!last) last = ts;
    var dt = Math.min(0.05, (ts - last) / 1000);
    last = ts;
    update(dt);
    draw();
    if (mode === 'playing') raf = requestAnimationFrame(frame);
  }

  function burst(x, y, n, power) {
    if (reduce) return;
    for (var i = 0; i < n; i++) particles.push({ x: x, y: y, vx: (Math.random() - 0.7) * power, vy: -Math.random() * power, life: 0.35 + Math.random() * 0.3 });
  }

  function update(dt) {
    t += dt;
    var progress = Math.min(1, rider.x / FINISH);
    rider.slow = Math.max(0, rider.slow - dt * 0.7);
    var speed = (SPEED_MIN + (SPEED_MAX - SPEED_MIN) * progress) * (1 - rider.slow);
    rider.x += speed * dt;
    rider.inv = Math.max(0, rider.inv - dt);

    var gy = ground(rider.x);
    if (jumpBuffer > 0) jumpBuffer -= dt;
    if (!rider.air) {
      rider.y = gy;
      rider.coyote = 0.09;
      if (!reduce && Math.random() < dt * 22) particles.push({ x: rider.x - 7, y: rider.y - 1, vx: -(15 + Math.random() * 25), vy: -(4 + Math.random() * 14), life: 0.4 });
    } else {
      rider.coyote -= dt;
    }
    if (jumpBuffer > 0 && (!rider.air || rider.coyote > 0)) {
      rider.air = true; rider.vy = -JUMP_V; rider.coyote = 0; jumpBuffer = 0;
      burst(rider.x - 4, gy, 6, 40);
    }
    if (rider.air) {
      rider.vy += GRAVITY * dt;
      rider.y += rider.vy * dt;
      if (rider.y >= gy && rider.vy >= 0) {
        rider.y = gy; rider.air = false; rider.vy = 0;
        burst(rider.x, gy, 8, 55);
      }
    }
    // angle
    var targetAngle = rider.air ? Math.max(-0.5, Math.min(0.6, rider.vy / 520)) : Math.atan(slopeAt(rider.x));
    rider.angle += (targetAngle - rider.angle) * Math.min(1, dt * 12);
    if (rider.spin > 0) rider.spin = Math.max(0, rider.spin - dt / 0.55);

    // obstacles
    for (var i = 0; i < obstacles.length; i++) {
      var o = obstacles[i];
      if (o.hit || rider.inv > 0) continue;
      if (rider.x + 5 > o.x && rider.x - 5 < o.x + o.w) {
        var base = ground(o.x + o.w / 2);
        if (rider.y > base - o.h + 1) {
          o.hit = true;
          stumbles++;
          rider.slow = 0.5;
          rider.inv = 1.3;
          rider.spin = 1;
          shake = reduce ? 0 : 0.25;
          burst(rider.x, rider.y, 16, 90);
          live.textContent = 'Stumble.';
          updateHud();
        }
      }
    }

    // gates
    for (var g = 0; g < gatesState.length; g++) {
      var gs = gatesState[g];
      if (!gs.passed && rider.x >= gs.x) {
        gs.passed = true;
        passed++;
        showCard(g);
        burst(rider.x, rider.y - 10, 10, 70);
        updateHud();
      }
    }

    // camera
    cam.x = rider.x - RIDER_SX;
    var wantY = ground(rider.x) - RIDER_SY;
    cam.y += (wantY - cam.y) * Math.min(1, dt * 7);
    shake = Math.max(0, shake - dt);

    // particles
    for (var p = particles.length - 1; p >= 0; p--) {
      var q = particles[p];
      q.life -= dt;
      if (q.life <= 0) { particles.splice(p, 1); continue; }
      q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 120 * dt;
    }
    for (var s = 0; s < snowfall.length; s++) {
      var f = snowfall[s];
      f.y += f.v * dt; f.x -= (8 + f.d) * dt;
      if (f.y > H) { f.y = -2; f.x = Math.random() * W + 20; }
      if (f.x < -2) f.x = W + 2;
    }

    updateHud();
    if (rider.x >= FINISH) finish();
  }

  function showCard(i) {
    var g = GATES[i];
    card.innerHTML = '<strong>Gate ' + (i + 1) + ' of ' + GATES.length + ': ' + g.label + '</strong><span>' + g.fact + '</span>' +
      '<a href="' + g.href + '" target="_blank" rel="noopener">Open the project<span class="sr-only"> (opens in a new tab)</span> &#8599;</a>';
    card.hidden = false;
    live.textContent = 'Gate ' + (i + 1) + ' of ' + GATES.length + ': ' + g.label + '. ' + g.fact;
    clearTimeout(cardTimer);
    cardTimer = setTimeout(function () { card.hidden = true; }, 4200);
  }

  /* ---------- Drawing ---------- */
  var DIGITS = {
    1: ['010', '110', '010', '010', '111'], 2: ['111', '001', '111', '100', '111'], 3: ['111', '001', '111', '001', '111'],
    4: ['101', '101', '111', '001', '001'], 5: ['111', '100', '111', '001', '111'], 6: ['111', '100', '111', '101', '111'], 7: ['111', '001', '010', '010', '010']
  };
  function rect(c, x, y, w, h) { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); }

  function drawSky() {
    var band = Math.ceil(H / SKY.length);
    for (var i = 0; i < SKY.length; i++) rect(SKY[i], 0, i * band, W, band + 1);
  }
  function drawRidge(color, cap, factor, base, amp) {
    for (var sx = 0; sx < W; sx += 2) {
      var x = sx + cam.x * factor;
      var h = amp * (0.55 + 0.45 * Math.sin(x / 83)) + amp * 0.35 * Math.sin(x / 31 + 2) + amp * 0.2 * Math.sin(x / 12);
      var top = Math.round(base - h);
      rect(color, sx, top, 2, H - top);
      rect(cap, sx, top, 2, 3);
    }
  }
  function drawPine(px, base, size) {
    var levels = size > 1.2 ? 4 : 3;
    rect(C.wood, px - 1, base - 3, 2, 4);
    for (var i = 0; i < levels; i++) {
      var w = 4 + i * 4;
      var y = base - 3 - (levels - i) * 5;
      rect(i % 2 ? C.sage : C.sageDeep, px - w / 2, y, w, 5);
      if (i === 0) rect(C.snow, px - w / 2, y, w, 2);
      else rect('rgba(244,248,251,0.85)', px - w / 2, y, w, 1);
    }
  }
  function drawTerrain() {
    for (var sx = 0; sx < W; sx++) {
      var gy = Math.round(ground(cam.x + sx) - cam.y);
      if (gy > H) continue;
      var top = Math.max(gy, -4);
      rect(C.snow, sx, top, 1, H - top + 1);
      rect(C.white, sx, top, 1, 2);
      rect('#E6EFF6', sx, top + 12, 1, H);
      rect('#D5E4EF', sx, top + 34, 1, H);
    }
  }
  function drawGate(i, gs) {
    var sx = gs.x - cam.x;
    if (sx < -50 || sx > W + 50) return;
    var by = ground(gs.x) - cam.y;
    var panel = gs.passed ? C.sage : C.coral;
    rect(C.ink, sx - 20, by - 54, 3, 56); rect(C.ink, sx + 17, by - 54, 3, 56); // poles
    rect(C.ink, sx - 21, by - 60, 42, 14);                                     // sign border
    rect(panel, sx - 19, by - 58, 38, 10);                                     // sign
    var d = DIGITS[i + 1];
    for (var r = 0; r < 5; r++) for (var c = 0; c < 3; c++) if (d[r][c] === '1') rect(C.cream, sx - 2 + c * 2 - 1, by - 56 + r * 2 - 1 + 1, 2, 2);
    rect(C.butter, sx - 20, by - 62, 6, 3); rect(C.butter, sx + 14, by - 62, 6, 3); // flags
  }
  function drawFinish() {
    var sx = FINISH - cam.x;
    if (sx < -30 || sx > W + 30) return;
    var by = ground(FINISH) - cam.y;
    rect(C.ink, sx - 22, by - 52, 3, 54); rect(C.ink, sx + 19, by - 52, 3, 54);
    for (var i = 0; i < 11; i++) for (var j = 0; j < 3; j++) rect((i + j) % 2 ? C.ink : C.white, sx - 22 + i * 4, by - 56 + j * 4, 4, 4);
  }
  function drawObstacle(o) {
    var sx = o.x - cam.x;
    if (sx < -30 || sx > W + 30) return;
    var by = ground(o.x + o.w / 2) - cam.y;
    var top = by - o.h;
    if (o.type === 'rock') {
      rect(C.rock, sx + 1, top + 2, o.w - 2, o.h - 1); rect(C.rock, sx, top + 4, o.w, o.h - 3);
      rect(C.rockLight, sx + 3, top + 3, 4, 2); rect(C.snow, sx + 2, top, o.w - 5, 3);
    } else if (o.type === 'log') {
      rect(C.wood, sx, top + 1, o.w, o.h); rect(C.woodLight, sx + o.w - 3, top + 2, 3, o.h - 2);
      rect(C.snow, sx + 1, top, o.w - 5, 2);
    } else {
      rect(C.wood, sx, top + 2, o.w, o.h); rect(C.woodLight, sx, top, o.w, 3); rect(C.snow, sx + 1, top - 1, o.w - 3, 2);
    }
  }

  function draw() {
    if (!ctx) return;
    ctx.save();
    if (shake > 0) ctx.translate(Math.round((Math.random() - 0.5) * 4), Math.round((Math.random() - 0.5) * 4));
    drawSky();
    drawRidge('#C9D9E8', '#E8F0F7', 0.08, 112, 46);
    drawRidge('#AFC4D8', '#DCE8F3', 0.18, 124, 34);
    // background pines
    var i0 = Math.floor((cam.x - 30) / 52), i1 = i0 + Math.ceil(W / 52) + 3, i;
    for (i = i0; i <= i1; i++) {
      var px = i * 52 + hash(i) * 34;
      var skip = false;
      for (var g = 0; g < gatesState.length; g++) if (Math.abs(px - gatesState[g].x) < 40) skip = true;
      if (Math.abs(px - FINISH) < 40) skip = true;
      if (skip || hash(i + 99) < 0.25) continue;
      drawPine(Math.round(px - cam.x), Math.round(ground(px) - cam.y) + 3, 1 + hash(i + 7) * 0.5);
    }
    drawTerrain();
    for (i = 0; i < gatesState.length; i++) drawGate(i, gatesState[i]);
    drawFinish();
    for (i = 0; i < obstacles.length; i++) drawObstacle(obstacles[i]);

    // rider
    var rsx = Math.round(RIDER_SX), rsy = Math.round(rider.y - cam.y);
    var blink = rider.inv > 0 && Math.floor(rider.inv * 14) % 2 === 0;
    if (!blink) {
      ctx.save();
      ctx.translate(rsx, rsy);
      ctx.rotate(rider.angle + (rider.spin > 0 ? (1 - rider.spin) * Math.PI * 2 * -1 : 0));
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(sprite, -12, -22);
      ctx.restore();
    }
    // particles
    for (i = 0; i < particles.length; i++) {
      var q = particles[i];
      rect(C.white, q.x - cam.x, q.y - cam.y, 1 + (q.life > 0.45 ? 1 : 0), 1 + (q.life > 0.45 ? 1 : 0));
    }
    for (i = 0; i < snowfall.length; i++) rect('rgba(255,255,255,0.85)', snowfall[i].x, snowfall[i].y, 1, 1);
    ctx.restore();
  }

  /* ---------- Public API ---------- */
  window.snowboardGame = {
    open: open,
    close: function () { if (dlg && dlg.open) close(); },
    snapshot: function () {
      return mode === 'idle' || !rider ? null : {
        mode: mode, x: rider.x, y: rider.y - ground(rider.x), air: rider.air, passed: passed, stumbles: stumbles,
        finish: FINISH, obstacles: obstacles.map(function (o) { return { x: o.x, w: o.w, h: o.h, hit: o.hit }; })
      };
    }
  };
})();
