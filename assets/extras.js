// extras.js - the little immersive touches on Kimberly's portfolio:
//   * dark / light mode (remembered per visitor; the 3D objects follow along)
//   * a section tracker on the right edge (wide screens) + highlighting the current section in the nav
//   * twinkling sparkles scattered around each section
//   * the experience & education timelines as winding paths that draw themselves as you scroll,
//     with a little controller / pencil riding along and each step lighting up as it's reached
(function () {
  var root = document.documentElement;
  function siteZoom() { var w = innerWidth, h = innerHeight; return w < 900 ? 1 : Math.max(0.72, Math.min(1, w / 1440, h / 880)); }
  root.style.setProperty('--z', siteZoom());
  addEventListener('resize', function () { root.style.setProperty('--z', siteZoom()); });
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // All scroll work runs at most once per frame, together (instead of on every scroll event).
  var onFrame = [], queued = false;
  function frame() { queued = false; for (var i = 0; i < onFrame.length; i++) onFrame[i](); }
  addEventListener('scroll', function () { if (!queued) { queued = true; requestAnimationFrame(frame); } }, { passive: true });

  // ---------- dark / light ----------
  var btn = document.querySelector('.theme-btn');
  function setTheme(t) {
    root.dataset.theme = t;
    try { localStorage.setItem('theme', t); } catch (e) {}
    if (btn) btn.setAttribute('aria-label', t === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
    dispatchEvent(new Event('themechange'));
  }
  if (btn) {
    btn.setAttribute('aria-label', root.dataset.theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
    btn.addEventListener('click', function () { setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark'); });
  }

  // ---------- section tracker + nav highlight ----------
  var SECTIONS = [['top', 'hello'], ['work', 'technical'], ['games', 'games'], ['skills', 'skills'], ['creative', 'creative'],
                  ['rir', 'production'], ['path', 'journey'], ['contact', 'contact']];
  var tracker = document.createElement('nav');
  tracker.className = 'tracker';
  tracker.setAttribute('aria-label', 'Sections');
  SECTIONS.forEach(function (s) {
    if (!document.getElementById(s[0])) return;
    var a = document.createElement('a');
    a.href = '#' + s[0]; a.dataset.id = s[0];
    a.innerHTML = '<span class="lbl"></span>';
    a.querySelector('.lbl').textContent = s[1];
    tracker.appendChild(a);
  });
  document.body.appendChild(tracker);
  var links = [].slice.call(document.querySelectorAll('.tracker a, nav .links a'));
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        var id = e.target.id === 'games' ? 'games' : e.target.id;
        links.forEach(function (a) { a.classList.toggle('here', a.getAttribute('href') === '#' + id); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    SECTIONS.forEach(function (s) { var el = document.getElementById(s[0]); if (el) io.observe(el); });
  }

  // ---------- sparkles ----------
  var STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 0c.8 6.4 5.6 11.2 12 12-6.4.8-11.2 5.6-12 12-.8-6.4-5.6-11.2-12-12C6.4 11.2 11.2 6.4 12 0z"/></svg>';
  var COLORS = ['var(--butter)', 'var(--rose)', 'var(--lav)', 'var(--sage)', 'var(--sky)'];
  document.querySelectorAll('.hero2, main section, body > section').forEach(function (sec, si) {
    var n = window.innerWidth < 700 ? 2 : 5;
    for (var i = 0; i < n; i++) {
      var s = document.createElement('span');
      s.className = 'sparkle';
      s.innerHTML = STAR;
      var left = i % 2 ? 92 + Math.random() * 6 : 1 + Math.random() * 6;
      s.style.left = left + '%';
      s.style.top = (8 + Math.random() * 84) + '%';
      s.style.setProperty('--s', (10 + Math.random() * 16) + 'px');
      s.style.setProperty('--d', (2.4 + Math.random() * 2.4) + 's');
      s.style.setProperty('--delay', (-Math.random() * 4) + 's');
      s.style.color = COLORS[(i + si) % COLORS.length];
      sec.appendChild(s);
    }
  });

  // Sections that are off screen get .off, which pauses their looping animations (theme.css).
  if ('IntersectionObserver' in window) {
    var offIO = new IntersectionObserver(function (es) {
      es.forEach(function (e) { e.target.classList.toggle('off', !e.isIntersecting); });
    }, { rootMargin: '100px 0px' });
    document.querySelectorAll('.hero2, main section, body > section').forEach(function (sec) { offIO.observe(sec); });
  }

  // ---------- side-scrolling sections ----------
  // Pinned mode: the section is made tall enough for the panels' sideways distance; while it scrolls
  // past, its inner part sticks to the screen and the row of panels slides left with the scroll.
  // Falls back to a normal swipeable row when a panel wouldn't fit the screen, on narrow screens,
  // or with reduced motion.
  [].forEach.call(document.querySelectorAll('[data-hscroll]'), function (sec) {
    var sticky = sec.querySelector('.hs-sticky'), track = sec.querySelector('.hs-track');
    var panels = [].slice.call(track.children), head = sec.querySelector('.hs-head');
    var dotsBox = sec.querySelector('.hs-dots'), dots = [];
    panels.forEach(function () { var d = document.createElement('i'); dotsBox.appendChild(d); dots.push(d); });
    var dist = 0, travel = 1, lastAt = -1, lastX = null;

    function setMode() {
      // measure the panels at their natural size first
      sec.classList.remove('pinned', 'native');
      sec.style.height = ''; track.style.transform = ''; track.style.zoom = '';
      var room = innerHeight - 70 - (head ? head.getBoundingClientRect().height : 0) - 56;
      var tallest = Math.max.apply(null, panels.map(function (p) { return p.offsetHeight; }));
      // shrink the row so every panel fits the screen (never below 60%), and at least as much as the rest of the page
      var fit = Math.min(1, room / tallest), zoom = Math.min(fit, siteZoom());
      if (innerWidth >= 900 && !reduce && fit >= 0.6) {
        sec.classList.add('pinned');
        if (zoom < 1) track.style.zoom = zoom.toFixed(3);
        dist = Math.max(0, track.getBoundingClientRect().width - innerWidth);
        sec.style.height = (innerHeight + dist) + 'px';
        travel = Math.max(1, sec.offsetHeight - innerHeight);
      } else {
        sec.classList.add('native');
        if (siteZoom() < 1) track.style.zoom = siteZoom().toFixed(3);
      }
      lastAt = -1; lastX = null;
      onScroll();
    }
    function onScroll() {
      var f;
      if (sec.classList.contains('pinned')) {
        var r = sec.getBoundingClientRect();
        if (r.bottom < -50 || r.top > innerHeight + 50) return;      // off screen: nothing to move
        f = Math.max(0, Math.min(1, -r.top / travel));
        var x = (-f * dist).toFixed(1);
        if (x !== lastX) { lastX = x; track.style.transform = 'translate3d(' + x + 'px,0,0)'; }
      } else {
        var max = track.scrollWidth - track.clientWidth;
        f = max > 0 ? track.scrollLeft / max : 0;
      }
      var at = Math.round(f * (panels.length - 1));
      if (at === lastAt) return;
      lastAt = at;
      dots.forEach(function (d, i) { d.classList.toggle('on', i === at); });
    }
    setMode();
    onFrame.push(onScroll);
    track.addEventListener('scroll', onScroll, { passive: true });
    var t; addEventListener('resize', function () { clearTimeout(t); t = setTimeout(setMode, 150); });
    addEventListener('load', setMode);   // once images/videos know their sizes
  });

  // ---------- journey paths ----------
  var ICONS = {
    exp: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><rect x="2" y="7" width="20" height="11" rx="5.5" fill="#b9a5e6" stroke="#3b2f27" stroke-width="1.5"/><path d="M6 12.5h4M8 10.5v4" stroke="#fff4e2" stroke-width="1.8" stroke-linecap="round"/><circle cx="15.5" cy="11.2" r="1.3" fill="#ec9f9a"/><circle cx="17.8" cy="13.6" r="1.3" fill="#9cc193"/></svg>',
    edu: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><g transform="rotate(45 12 12)"><rect x="9.5" y="3" width="5" height="13" fill="#f2cf6f" stroke="#3b2f27" stroke-width="1.3"/><rect x="9.5" y="1" width="5" height="2.6" fill="#f0a8b5" stroke="#3b2f27" stroke-width="1.3"/><path d="M9.5 16 L12 21.5 L14.5 16 Z" fill="#f2d3a6" stroke="#3b2f27" stroke-width="1.3" stroke-linejoin="round"/></g></svg>'
  };
  var paths = [];
  document.querySelectorAll('.tl').forEach(function (tl) {
    var items = [].slice.call(tl.querySelectorAll('.it'));
    items.forEach(function (it, i) { it.dataset.step = i + 1; });
    var ns = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('class', 'journey'); svg.setAttribute('aria-hidden', 'true');
    var track = document.createElementNS(ns, 'path'), drawn = document.createElementNS(ns, 'path');
    track.setAttribute('class', 'track'); drawn.setAttribute('class', 'drawn');
    svg.appendChild(track); svg.appendChild(drawn);
    tl.insertBefore(svg, tl.firstChild);
    var rider = document.createElement('span');
    rider.className = 'rider'; rider.setAttribute('aria-hidden', 'true');
    rider.innerHTML = tl.classList.contains('edu') ? ICONS.edu : ICONS.exp;
    tl.appendChild(rider);
    paths.push({ tl: tl, items: items, svg: svg, track: track, drawn: drawn, rider: rider, len: 0 });
  });

  function shape(p) {
    var h = p.tl.offsetHeight, w = 26, amp = 14, d = '';
    p.svg.setAttribute('viewBox', '0 0 56 ' + h);
    p.svg.setAttribute('height', h);
    for (var y = 12; y <= h - 8; y += 8) {
      var x = w + amp * Math.sin(y / 46);
      d += (d ? ' L' : 'M') + x.toFixed(1) + ' ' + y;
    }
    p.track.setAttribute('d', d); p.drawn.setAttribute('d', d);
    p.len = p.drawn.getTotalLength();
    p.drawn.style.strokeDasharray = p.len;
    p.tops = p.items.map(function (it) { return it.offsetTop + 20; });   // measured here, not on every scroll
    p.f = -1;
  }
  function progress() {
    var mid = innerHeight * 0.6;
    paths.forEach(function (p) {
      if (!p.len) return;
      var r = p.tl.getBoundingClientRect();
      var f = reduce ? 1 : Math.max(0, Math.min(1, (mid - r.top) / r.height));
      f = Math.round(f * 1000) / 1000;
      if (f === p.f) return;                               // nothing changed (e.g. the path is off screen)
      p.f = f;
      p.drawn.style.strokeDashoffset = p.len * (1 - f);
      var pt = p.drawn.getPointAtLength(p.len * f);
      p.rider.style.transform = 'translate(' + pt.x + 'px,' + pt.y + 'px)';
      var reachedY = f * r.height;
      p.items.forEach(function (it, i) { it.classList.toggle('reached', p.tops[i] <= reachedY); });
    });
  }
  function refresh() { paths.forEach(shape); progress(); }
  if (paths.length) {
    refresh();
    onFrame.push(progress);
    var rq = false;
    function refreshSoon() { if (!rq) { rq = true; requestAnimationFrame(function () { rq = false; refresh(); }); } }
    addEventListener('resize', refreshSoon);
    if ('ResizeObserver' in window) new ResizeObserver(refreshSoon).observe(document.body);
  }
})();
