/* ==========================================================
   Portfolio game layer: XP, badges and the quick tour.
   Optional by design: it never blocks content, works without
   JavaScript storage, and can be switched off in the panel.
   Progress is stored only in this browser (localStorage).
   ========================================================== */
(function () {
  'use strict';

  /* ---------- Settings you can edit ---------- */
  // Project pages: [page name without .html, label]
  var PROJECTS = [
    ['beam', 'BEAM'],
    ['mastersportal', 'Mastersportal'],
    ['doula', 'DOULA'],
    ['yield-farming', 'Yield farming'],
    ['esa-rosetta', 'ESA Rosetta'],
    ['drone-app', 'Drone delivery app'],
    ['pixel-game', 'Pixel landing page']
  ];
  // Quick tour steps: [page name, label, one-line hint]
  var TOUR = [
    ['beam', 'BEAM', 'My biggest case study. The summary at the top is enough for a quick look.'],
    ['esa-rosetta', 'ESA Rosetta', 'A real commission, built in 30 days. Open the live exhibition if you like.'],
    ['mastersportal', 'Mastersportal', 'Research and design, with persona cards and before/after sliders to try.'],
    ['resume', 'Resume', 'My background in one place.']
  ];
  var XP = { visit: 10, side: 5, finish: 20, tryIt: 10, tour: 50 };
  var LEVEL_XP = 50;
  var TRY_LABELS = {
    carousel: 'Used a carousel',
    zoom: 'Zoomed into an image',
    tabs: 'Switched a tab',
    flip: 'Flipped a persona card',
    slider: 'Compared before and after'
  };

  /* ---------- Page ---------- */
  var seg = location.pathname.replace(/\/+$/, '').split('/').pop() || 'index';
  var page = seg.replace(/\.html?$/, '') || 'index';

  function projectLabel(id) {
    for (var i = 0; i < PROJECTS.length; i++) if (PROJECTS[i][0] === id) return PROJECTS[i][1];
    return null;
  }

  /* ---------- Storage (never throws) ---------- */
  var KEY = 'pg.v1';
  var memory = null;
  function normalize(s) {
    s = s && typeof s === 'object' ? s : {};
    return {
      xp: +s.xp || 0,
      visited: s.visited || {},
      finished: s.finished || {},
      tried: s.tried || {},
      badges: s.badges || {},
      tour: s.tour && typeof s.tour === 'object' ? { step: +s.tour.step || 0 } : null,
      off: !!s.off
    };
  }
  function load() {
    try {
      var raw = window.localStorage.getItem(KEY);
      if (raw) return normalize(JSON.parse(raw));
    } catch (e) { /* storage unavailable */ }
    return normalize(memory);
  }
  function save() {
    memory = state;
    try { window.localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
  }
  var state = load();

  /* ---------- Small helpers ---------- */
  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }
  function count(map) { return Object.keys(map).length; }
  function projectCount(map) {
    var c = 0;
    for (var i = 0; i < PROJECTS.length; i++) if (map[PROJECTS[i][0]]) c++;
    return c;
  }
  function levelOf(xp) { return Math.floor(xp / LEVEL_XP) + 1; }

  /* ---------- Badges ---------- */
  var BADGES = [
    { id: 'first', name: 'First steps', desc: 'Open a project.', test: function (s) { return projectCount(s.visited) >= 1; } },
    { id: 'explorer', name: 'Explorer', desc: 'Open 3 projects.', test: function (s) { return projectCount(s.visited) >= 3; } },
    { id: 'reader', name: 'Deep reader', desc: 'Read 2 projects to the end.', test: function (s) { return projectCount(s.finished) >= 2; } },
    { id: 'hands', name: 'Hands-on', desc: 'Try 2 interactive features.', test: function (s) { return count(s.tried) >= 2; } },
    { id: 'all', name: 'Completionist', desc: 'Open all ' + PROJECTS.length + ' projects.', test: function (s) { return projectCount(s.visited) >= PROJECTS.length; } },
    { id: 'tour', name: 'Tour finisher', desc: 'Complete the quick tour.', test: function (s) { return !!s.badges.tour; } },
    { id: 'rider', name: 'Snowboarder', desc: 'Finish the snowboard run.', test: function (s) { return !!s.tried.snowboard; } }
  ];

  /* ---------- Toasts ---------- */
  var toastBox, toastQueue = [], toastBusy = false;
  function toast(strong, text) {
    if (state.off) return;
    toastQueue.push([strong, text]);
    if (!toastBusy) nextToast();
  }
  function nextToast() {
    var item = toastQueue.shift();
    if (!item) { toastBusy = false; toastBox.className = 'pg-toast no-print'; return; }
    toastBusy = true;
    toastBox.innerHTML = '';
    toastBox.appendChild(el('strong', null, item[0]));
    if (item[1]) toastBox.appendChild(el('span', null, ' ' + item[1]));
    toastBox.className = 'pg-toast no-print is-on';
    setTimeout(function () {
      toastBox.className = 'pg-toast no-print';
      setTimeout(nextToast, 250);
    }, 3000);
  }

  /* ---------- Awarding ---------- */
  function checkBadges() {
    BADGES.forEach(function (b) {
      if (!state.badges[b.id] && b.test(state)) {
        state.badges[b.id] = 1;
        save();
        toast('Badge unlocked:', b.name);
      }
    });
  }
  function award(points, label) {
    if (state.off) return;
    var before = levelOf(state.xp);
    state.xp += points;
    save();
    toast('+' + points + ' XP', label);
    var after = levelOf(state.xp);
    if (after > before) toast('Level ' + after + '!', 'Nice, keep exploring.');
    checkBadges();
    render();
  }

  /* ---------- Chip in the navigation ---------- */
  var chip, panel, panelOpen = false;
  function buildChip() {
    var bar = document.querySelector('nav .site-container');
    if (!bar) return;
    chip = el('button', 'pg-chip no-print');
    chip.type = 'button';
    chip.setAttribute('aria-expanded', 'false');
    chip.setAttribute('aria-controls', 'pg-panel');
    var mobileBtn = document.getElementById('mobile-menu-button');
    if (mobileBtn && mobileBtn.parentNode === bar) bar.insertBefore(chip, mobileBtn);
    else bar.appendChild(chip);
    chip.addEventListener('click', function () { setPanel(!panelOpen); });
  }
  function renderChip() {
    if (!chip) return;
    if (state.off) {
      chip.className = 'pg-chip pg-chip-off no-print';
      chip.innerHTML = '<span class="pg-xp">XP off</span>';
      chip.setAttribute('aria-label', 'XP and badges are off. Open the progress panel.');
      return;
    }
    var into = state.xp % LEVEL_XP;
    chip.className = 'pg-chip no-print';
    chip.innerHTML = '<span class="pg-lv" aria-hidden="true">' + levelOf(state.xp) + '</span>' +
      '<span class="pg-xp">' + state.xp + ' XP</span>' +
      '<span class="pg-bar" aria-hidden="true"><i style="--p:' + (into / LEVEL_XP * 100) + '%"></i></span>';
    chip.setAttribute('aria-label', 'Level ' + levelOf(state.xp) + ', ' + state.xp + ' XP. Open your progress.');
  }

  /* ---------- Progress panel ---------- */
  function buildPanel() {
    panel = el('div', 'pg-panel no-print');
    panel.id = 'pg-panel';
    panel.setAttribute('role', 'region');
    panel.setAttribute('aria-label', 'Your progress');
    panel.tabIndex = -1;
    panel.hidden = true;
    document.body.appendChild(panel);
  }
  function renderPanel() {
    if (!panel) return;
    var into = state.xp % LEVEL_XP;
    var h = '';
    h += '<div class="pg-panel-head"><div><p class="pg-eyebrow">Your progress</p>';
    h += state.off ? '<p class="pg-level">XP and badges are off</p>' : '<p class="pg-level">Level ' + levelOf(state.xp) + '</p>';
    h += '</div><button type="button" class="pg-x" data-pg="close" aria-label="Close progress panel">&times;</button></div>';
    if (!state.off) {
      h += '<div class="pg-bar pg-bar-big" aria-hidden="true"><i style="--p:' + (into / LEVEL_XP * 100) + '%"></i></div>';
      h += '<p class="pg-small">' + into + ' / ' + LEVEL_XP + ' XP to the next level &middot; ' + state.xp + ' XP in total</p>';
    }
    h += '<h3 class="pg-h">Projects (' + projectCount(state.visited) + '/' + PROJECTS.length + ' opened)</h3><ul class="pg-list">';
    PROJECTS.forEach(function (p) {
      var st = state.finished[p[0]] ? 'Read' : state.visited[p[0]] ? 'Opened' : 'New';
      h += '<li><a href="' + p[0] + '.html">' + p[1] + '</a><span class="pg-state pg-state-' + st.toLowerCase() + '">' + st + '</span></li>';
    });
    h += '</ul>';
    h += '<h3 class="pg-h">Badges (' + count(state.badges) + '/' + BADGES.length + ')</h3><ul class="pg-list">';
    BADGES.forEach(function (b) {
      var got = !!state.badges[b.id];
      h += '<li class="' + (got ? 'is-got' : '') + '"><span><strong>' + b.name + '</strong><br><span class="pg-small">' + b.desc + '</span></span>' +
        '<span class="pg-state pg-state-' + (got ? 'read' : 'new') + '">' + (got ? 'Unlocked' : 'Locked') + '</span></li>';
    });
    h += '</ul>';
    h += '<div class="pg-actions">';
    h += '<button type="button" class="pg-btn" data-pg="tour">' + (state.tour ? 'Continue quick tour' : 'Start quick tour') + '</button>';
    h += '<label class="pg-check"><input type="checkbox" data-pg="toggle"' + (state.off ? '' : ' checked') + '> Show XP and badges</label>';
    h += '<button type="button" class="pg-link" data-pg="reset">Reset progress</button>';
    h += '</div>';
    h += '<p class="pg-note">Saved only in this browser. Nothing is sent anywhere.</p>';
    panel.innerHTML = h;
  }
  function setPanel(open) {
    panelOpen = open;
    panel.hidden = !open;
    chip.setAttribute('aria-expanded', String(open));
    if (open) { renderPanel(); panel.focus(); }
    else chip.focus();
  }

  /* ---------- Quick tour ---------- */
  var tourBar = null, tourDone = false;
  function tourIndex() {
    for (var i = 0; i < TOUR.length; i++) if (TOUR[i][0] === page) return i;
    return -1;
  }
  function startTour() {
    state.tour = { step: 0 };
    save();
    window.location.href = TOUR[0][0] + '.html';
  }
  function exitTour() {
    state.tour = null;
    tourDone = false;
    save();
    renderTour();
    render();
  }
  function finishTour() {
    state.tour = null;
    save();
    if (!state.off) {
      state.badges.tour = 1; // set before award so the badge toast fires once
      save();
      award(XP.tour, 'Quick tour complete');
      toast('Badge unlocked:', 'Tour finisher');
    }
    tourDone = true;
    renderTour();
  }
  function renderTour() {
    if (tourBar && tourBar.parentNode) tourBar.parentNode.removeChild(tourBar);
    tourBar = null;
    document.body.classList.remove('pg-has-tour');
    syncTourHeight();
    var idx = tourIndex();
    var html = '';
    if (tourDone) {
      html = '<div class="pg-tour-text"><strong>That was the quick tour.</strong> Thanks for stopping by.</div>' +
        '<div class="pg-tour-actions"><a class="pg-btn" href="index.html#contact">Get in touch</a>' +
        '<button type="button" class="pg-btn pg-btn-ghost" data-pg="close-tour">Close</button></div>';
    } else if (state.tour && idx >= 0) {
      state.tour.step = idx;
      save();
      var last = idx === TOUR.length - 1;
      html = '<div class="pg-tour-text"><strong>Quick tour &middot; ' + (idx + 1) + ' of ' + TOUR.length + '</strong> ' +
        '<span class="pg-tour-hint">' + TOUR[idx][2] + '</span></div><div class="pg-tour-actions">' +
        (last ? '<button type="button" class="pg-btn" data-pg="finish-tour">Finish tour</button>'
              : '<a class="pg-btn" href="' + TOUR[idx + 1][0] + '.html">Next: ' + TOUR[idx + 1][1] + ' &rarr;</a>') +
        '<button type="button" class="pg-btn pg-btn-ghost" data-pg="exit-tour">Exit tour</button></div>';
    } else if (state.tour) {
      var step = Math.min(state.tour.step, TOUR.length - 1);
      html = '<div class="pg-tour-text"><strong>Quick tour in progress.</strong></div><div class="pg-tour-actions">' +
        '<a class="pg-btn" href="' + TOUR[step][0] + '.html">Continue: ' + TOUR[step][1] + ' &rarr;</a>' +
        '<button type="button" class="pg-btn pg-btn-ghost" data-pg="exit-tour">Exit tour</button></div>';
    } else {
      return;
    }
    tourBar = el('div', 'pg-tour no-print', html);
    tourBar.setAttribute('role', 'region');
    tourBar.setAttribute('aria-label', 'Quick tour');
    document.body.appendChild(tourBar);
    document.body.classList.add('pg-has-tour');
    syncTourHeight();
  }

  /* ---------- Back-to-top rocket ---------- */
  var topBtn, topTimer = null, topFrame = null, scrollTick = false;
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
  function buildTop() {
    topBtn = el('button', 'pg-top no-print');
    topBtn.type = 'button';
    topBtn.setAttribute('aria-label', 'Back to top');
    topBtn.innerHTML =
      '<span class="pg-top-label" aria-hidden="true">Back to top</span>' +
      '<svg class="pg-rocket" viewBox="0 0 24 24" width="30" height="30" aria-hidden="true" focusable="false">' +
        '<path class="pg-flame" d="M10.1 16 Q12 22.5 13.9 16 Z"/>' +
        '<path class="pg-fin" d="M8 12.2 L4.6 17 L8.4 15.8 Z"/>' +
        '<path class="pg-fin" d="M16 12.2 L19.4 17 L15.6 15.8 Z"/>' +
        '<path class="pg-body" d="M12 1.8 C8.2 5.4 7.2 9.6 7.8 16 L16.2 16 C16.8 9.6 15.8 5.4 12 1.8 Z"/>' +
        '<circle class="pg-win" cx="12" cy="9.2" r="1.9"/>' +
      '</svg>';
    document.body.appendChild(topBtn);
    topBtn.addEventListener('click', goTop);
    window.addEventListener('scroll', function () {
      if (scrollTick) return;
      scrollTick = true;
      window.requestAnimationFrame(function () { scrollTick = false; updateTop(); });
    }, { passive: true });
    updateTop();
  }
  function updateTop() {
    if (!topBtn) return;
    var show = (window.pageYOffset || document.documentElement.scrollTop) > 500;
    topBtn.classList.toggle('is-visible', show);
  }
  function goTop() {
    var start = window.pageYOffset || document.documentElement.scrollTop;
    topBtn.classList.add('is-launching');
    clearTimeout(topTimer);
    topTimer = setTimeout(function () { topBtn.classList.remove('is-launching'); }, 900);
    function finish() {
      var home = document.querySelector('nav a');
      if (home) { try { home.focus({ preventScroll: true }); } catch (e) { home.focus(); } }
    }
    if (reduceMotion && reduceMotion.matches) { window.scrollTo(0, 0); finish(); return; }
    var duration = Math.min(1400, Math.max(600, start * 0.35));
    var t0 = null;
    function stop() {
      if (topFrame) { cancelAnimationFrame(topFrame); topFrame = null; }
      ['wheel', 'touchstart', 'keydown'].forEach(function (n) { window.removeEventListener(n, stop); });
    }
    ['wheel', 'touchstart', 'keydown'].forEach(function (n) { window.addEventListener(n, stop, { passive: true }); });
    function step(ts) {
      if (t0 === null) t0 = ts;
      var p = Math.min(1, (ts - t0) / duration);
      var eased = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      window.scrollTo(0, start * (1 - eased));
      if (p < 1) topFrame = requestAnimationFrame(step);
      else { stop(); finish(); }
    }
    topFrame = requestAnimationFrame(step);
  }

  /* Keep floating elements above the tour bar, whatever its height */
  function syncTourHeight() {
    var h = tourBar ? tourBar.offsetHeight : 0;
    document.documentElement.style.setProperty('--pg-tour-h', h + 'px');
  }
  window.addEventListener('resize', syncTourHeight);

  /* ---------- Render all ---------- */
  function render() {
    renderChip();
    if (panelOpen) renderPanel();
  }

  /* ---------- Tracking ---------- */
  function trackVisit() {
    if (state.off) return;
    var label = projectLabel(page);
    if (label && !state.visited[page]) {
      state.visited[page] = 1;
      save();
      award(XP.visit, 'Opened ' + label);
    } else if ((page === 'about' || page === 'resume') && !state.visited[page]) {
      state.visited[page] = 1;
      save();
      award(XP.side, 'Opened ' + (page === 'about' ? 'About' : 'Resume'));
    }
  }
  function trackFinish() {
    var label = projectLabel(page);
    var footer = document.querySelector('footer');
    if (!label || !footer || !('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting || state.off) return;
        if (!state.finished[page]) {
          state.finished[page] = 1;
          save();
          award(XP.finish, 'Read ' + label + ' to the end');
        }
        io.disconnect();
      });
    }, { threshold: 0.25 });
    io.observe(footer);
  }
  function tried(kind) {
    if (state.off || state.tried[kind]) return;
    state.tried[kind] = 1;
    save();
    award(XP.tryIt, TRY_LABELS[kind]);
  }

  /* ---------- Snowboard game: lazy loader, opened from Home or the footer ---------- */
  var sbLoading = null;
  function loadSnowboard() {
    if (window.snowboardGame) return Promise.resolve();
    if (sbLoading) return sbLoading;
    sbLoading = new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = 'snowboard-game.js';
      s.onload = resolve;
      s.onerror = function () { sbLoading = null; reject(); };
      document.head.appendChild(s);
    });
    return sbLoading;
  }
  function openSnowboard(trigger) {
    return loadSnowboard().then(function () { window.snowboardGame.open(trigger); });
  }
  function buildFooterIcon() {
    var host = document.querySelector('footer .border-t') || document.querySelector('footer .site-container');
    if (!host) return;
    var b = el('button', 'pg-sb-foot no-print');
    b.type = 'button';
    b.setAttribute('data-open-snowboard', '');
    b.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
      '<rect x="1.5" y="10.5" width="21" height="4.5" rx="2.25" transform="rotate(-28 12 12.75)"/>' +
      '<path d="M9.5 10.2 L9.2 7.2 M14.5 8 L14.2 5"/></svg><span>Snowboard break</span>';
    host.insertBefore(b, host.firstChild);
    b.addEventListener('mouseenter', loadSnowboard, { once: true });
    b.addEventListener('focus', loadSnowboard, { once: true });
  }

  /* ---------- Small API for the optional snowboard game ---------- */
  window.portfolioGame = {
    openSnowboard: openSnowboard,
    finishedRun: function () {
      if (state.off || state.tried.snowboard) return;
      state.tried.snowboard = 1;
      save();
      award(25, 'Finished the snowboard run');
    }
  };

  /* ---------- Events ---------- */
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var act = t.closest('[data-pg]');
    if (act) {
      var a = act.getAttribute('data-pg');
      if (a === 'close') setPanel(false);
      else if (a === 'tour') { if (state.tour) { var s = Math.min(state.tour.step, TOUR.length - 1); window.location.href = TOUR[s][0] + '.html'; } else startTour(); }
      else if (a === 'reset') {
        if (act.getAttribute('data-confirm') === '1') {
          var off = state.off;
          state = normalize({});
          state.off = off;
          save();
          tourDone = false;
          renderTour();
          renderPanel();
          render();
        } else {
          act.setAttribute('data-confirm', '1');
          act.textContent = 'Click again to confirm';
        }
      }
      else if (a === 'exit-tour') exitTour();
      else if (a === 'finish-tour') finishTour();
      else if (a === 'close-tour') { tourDone = false; renderTour(); }
      return;
    }
    if (t.closest('[data-start-tour]')) { e.preventDefault(); startTour(); return; }
    var sb = t.closest('[data-open-snowboard]');
    if (sb) { openSnowboard(sb).catch(function () { sb.textContent = 'Could not load the game'; }); return; }
    if (t.closest('[data-carousel-next],[data-carousel-prev],.carousel-dot')) tried('carousel');
    else if (t.closest('.zoom-btn')) tried('zoom');
    else if (t.closest('.doc-tab')) tried('tabs');
    else if (t.closest('[data-flip]')) tried('flip');
    if (panelOpen && !t.closest('#pg-panel') && !t.closest('.pg-chip')) setPanel(false);
  });
  document.addEventListener('input', function (e) {
    if (e.target && e.target.classList && e.target.classList.contains('ba-range')) tried('slider');
  });
  document.addEventListener('change', function (e) {
    if (e.target && e.target.getAttribute && e.target.getAttribute('data-pg') === 'toggle') {
      state.off = !e.target.checked;
      save();
      render();
      renderPanel();
    }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && panelOpen) setPanel(false);
  });

  /* ---------- Start ---------- */
  function init() {
    if (/[?&]tour=1(&|$)/.test(location.search)) {
      state.tour = { step: 0 };
      save();
      try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) { /* ignore */ }
    }
    toastBox = el('div', 'pg-toast no-print');
    toastBox.setAttribute('role', 'status');
    toastBox.setAttribute('aria-live', 'polite');
    document.body.appendChild(toastBox);
    buildChip();
    buildPanel();
    buildTop();
    buildFooterIcon();
    renderChip();
    renderTour();
    trackVisit();
    trackFinish();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
