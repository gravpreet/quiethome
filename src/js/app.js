/* Start launcher. Remote: arrows, OK, Back.
 * Home grid = pinned apps + HDMI inputs + [All apps] + [Edit]. Text-only tiles, no images.
 * Edit mode: on Home, OK picks a tile up / drops it (arrows move it); in All apps, OK pins/unpins.
 * DOM is built once per view; focus changes only toggle classes so CSS transitions run. */
(function () {
  var KEY = { LEFT: 37, UP: 38, RIGHT: 39, DOWN: 40, ENTER: 13, BACK: 10009, ESC: 27 };
  var COLS = 5, ROW_H = 204;
  var STORE = 'qh.pinned.v3', CACHE = 'qh.cache.v1';
  var DEFAULT_PIN = ['org.tizen.netflix-app', 'evKhCgZelL.AmazonIgnitionLauncher2', 'com.samsung.tv.aria-video',
                     'gzcc4LRFBF.Peacock', '9Ur5IzDKqV.TizenYouTube',
                     'hdmi:1', 'hdmi:2'];

  // Brand gradients for tiles; anything unknown gets a color derived from its name.
  var BRANDS = [
    [/netflix/i,        '#e50914', '#5a0308'],
    [/prime|amazon/i,   '#1fa3ff', '#0b3a73'],
    [/youtube/i,        '#ff2d2d', '#7a0d0d'],
    [/disney/i,         '#1d3fbf', '#0a1240'],
    [/hulu/i,           '#1ce783', '#0b5a33'],
    [/\bmax\b|hbo/i,    '#6b2cff', '#1f0b5c'],
    [/apple ?tv/i,      '#4a4a4f', '#0b0b0c'],
    [/peacock/i,        '#f5b400', '#3b2a00'],
    [/\bnbc\b/i,        '#6e55dc', '#1b1240'],
    [/hdmi/i,           '#3d4a5c', '#141a22'],
    [/spotify/i,        '#1ed760', '#0b4a22'],
    [/paramount/i,      '#0064ff', '#001f5c']
  ];

  // Display names where the installed app's name is clunky.
  var WORDMARKS = {
    'evKhCgZelL.AmazonIgnitionLauncher2': 'Prime Video',
    'gzcc4LRFBF.Peacock': 'Peacock'
  };

  var apps = [], byId = {}, pinned = [], hdmi = {};
  var view = 'home', focus = 0, editing = false, carrying = false, els = [];
  var enterHeld = false;

  var $ = function (id) { return document.getElementById(id); };

  /* ---------- state ---------- */
  function hdmiItem(n) {
    var names = (window.CONFIG && CONFIG.hdmiNames) || {};
    return { id: 'hdmi:' + n, name: names[n] || 'HDMI ' + n, hdmi: n, off: hdmi[n] === false };
  }
  function resolve(id) {
    if (id.indexOf('hdmi:') === 0) {
      var n = +id.slice(5);
      return n in hdmi ? hdmiItem(n) : null;
    }
    return byId[id] || null;
  }

  function loadPins() {
    try { pinned = JSON.parse(localStorage.getItem(STORE)); } catch (e) { pinned = null; }
    if (!pinned) { pinned = DEFAULT_PIN.slice(); }
    pinned = pinned.filter(function (id) { return resolve(id); }); // drop uninstalled / unknown
    savePins();
  }
  function savePins() { localStorage.setItem(STORE, JSON.stringify(pinned)); }

  function apply(list, h) {
    apps = list; hdmi = h; byId = {};
    list.forEach(function (a) { byId[a.id] = a; });
    loadPins();
    build();
  }

  // getAppsInfo takes seconds on this TV: paint the cached list instantly,
  // then refresh in the background and rebuild only if something changed.
  var lastSig = '';
  function refresh() {
    Platform.hdmiStatus(function (h) {
      Platform.listApps(function (list) {
        var sig = JSON.stringify([list, h]);
        if (sig === lastSig) return;
        lastSig = sig;
        try { localStorage.setItem(CACHE, sig); } catch (e) { /* quota: fine */ }
        if (carrying || editing) return; // don't yank the row out from under an edit
        apply(list, h);
      });
    });
  }

  function boot() {
    try {
      var c = localStorage.getItem(CACHE);
      if (c) { var v = JSON.parse(c); lastSig = c; apply(v[0], v[1]); }
    } catch (e) { /* corrupt cache: ignore */ }
    refresh();
  }

  /* ---------- look ---------- */
  function colors(name) {
    for (var i = 0; i < BRANDS.length; i++) {
      if (BRANDS[i][0].test(name)) return [BRANDS[i][1], BRANDS[i][2]];
    }
    var h = 0;
    for (var j = 0; j < name.length; j++) h = (h * 31 + name.charCodeAt(j)) % 360;
    return ['hsl(' + h + ',55%,42%)', 'hsl(' + ((h + 40) % 360) + ',60%,16%)'];
  }

  function tile(a, i) {
    var el = document.createElement('div');
    el.className = 'tile' + (a.action ? ' action' : '') + (a.off ? ' off' : '');
    el.style.animationDelay = Math.min(i, 12) * 45 + 'ms';

    var c = colors(a.name);
    el.style.setProperty('--c1', c[0]);
    el.style.setProperty('--c2', c[1]);

    var glow = document.createElement('div'); glow.className = 'glow';
    var card = document.createElement('div'); card.className = 'card';
    el.appendChild(glow); el.appendChild(card);

    // Text-only tiles: no image loading at all. Action tiles get a glyph above the label.
    if (a.glyph) {
      var g = document.createElement('div');
      g.className = 'glyph';
      g.textContent = a.glyph;
      card.appendChild(g);
    }
    var text = a.glyph ? a.name : (WORDMARKS[a.id] || a.name);
    var w = document.createElement('div');
    w.className = a.glyph ? 'name' : 'wordmark' + (text.length > 14 ? ' long' : text.length > 9 ? ' mid' : '');
    w.textContent = text;
    card.appendChild(w);
    if (a.hdmi) {
      var st = document.createElement('div');
      st.className = 'status';
      st.textContent = a.off ? 'Off' : 'Connected';
      card.appendChild(st);
    }
    // oversized cropped initial in the corner: a bit of character without any images
    if (!a.action) {
      var m = document.createElement('div');
      m.className = 'mark';
      m.textContent = a.hdmi ? a.hdmi : text.charAt(0).toUpperCase();
      card.insertBefore(m, card.firstChild);
    }
    return el;
  }

  function items() {
    if (view === 'home') {
      return pinned.map(resolve).filter(Boolean).concat([
        { id: '__all', name: 'All apps', glyph: '+', action: true },
        { id: '__edit', name: editing ? 'Done' : 'Edit', glyph: editing ? '✓' : '✎', action: true }
      ]);
    }
    var hd = Object.keys(hdmi).map(function (n) { return hdmiItem(+n); });
    return hd.concat(apps);
  }

  /* Full rebuild: only on view change, pin change, edit toggle or app list change. */
  function build() {
    var list = items();
    focus = Math.max(0, Math.min(focus, list.length - 1));
    document.body.classList.toggle('editing', editing);
    $('home-view').hidden = view !== 'home';
    $('all-view').hidden = view !== 'all';
    var box = view === 'home' ? $('pinned') : $('all');
    box.innerHTML = '';
    els = list.map(function (a, i) {
      var el = tile(a, i);
      if (view === 'all' && pinned.indexOf(a.id) >= 0) el.classList.add('pinned');
      box.appendChild(el);
      return el;
    });
    paint(-1);
  }

  /* Cheap update: move the focus class, caption, hint, scroll. */
  function paint(prev) {
    if (prev >= 0 && els[prev]) els[prev].classList.remove('focus', 'moving');
    var el = els[focus];
    if (el) {
      el.classList.add('focus');
      el.classList.toggle('moving', carrying);
    }
    // Page the grid only if it has more rows than fit (Home: 2, All apps: 3).
    var visRows = view === 'home' ? 2 : 3;
    var grid = view === 'home' ? $('pinned') : $('all');
    grid.scrollTop = Math.max(0, Math.floor(focus / COLS) - (visRows - 1)) * ROW_H;

    $('hint').textContent = carrying ? 'Arrows  move     OK  drop'
      : editing && view === 'home' ? 'OK on a tile to move it     All apps to pin more     Back  done'
      : editing ? 'OK to pin / unpin     Back  return'
      : view === 'all' ? 'Back  return' : '';
  }


  /* ---------- actions ---------- */
  function activate() {
    var a = items()[focus];
    if (!a) return;
    if (a.id === '__all') { view = 'all'; focus = 0; build(); return; }
    if (a.id === '__edit') { editing = !editing; carrying = false; build(); return; }

    if (editing && view === 'all') {
      var i = pinned.indexOf(a.id);
      if (i >= 0) pinned.splice(i, 1); else pinned.push(a.id);
      savePins();
      els[focus].classList.toggle('pinned', i < 0);
      return;
    }
    if (editing && view === 'home') { carrying = !carrying; paint(-1); return; }

    if (a.hdmi) Platform.openHdmi(a.hdmi); else Platform.launch(a.id);
  }

  function move(dx, dy) {
    var prev = focus;
    if (carrying) {
      var j = focus + dx + dy * COLS;
      if (j < 0 || j >= pinned.length) return;
      var t = pinned[focus]; pinned[focus] = pinned[j]; pinned[j] = t;
      savePins();
      swapNodes(els[focus], els[j]); // no rebuild, so nothing re-animates
      var e = els[focus]; els[focus] = els[j]; els[j] = e;
      focus = j; paint(-1); return;
    }
    var next = focus + dx + dy * COLS;
    if (next >= 0 && next < els.length) { focus = next; paint(prev); }
  }

  function swapNodes(a, b) {
    var p = a.parentNode, mark = document.createElement('div');
    p.insertBefore(mark, a);
    p.insertBefore(a, b);
    p.insertBefore(b, mark);
    p.removeChild(mark);
  }

  function back() {
    if (carrying) { carrying = false; paint(-1); return; }
    if (view === 'all') { view = 'home'; focus = pinned.length; build(); return; }
    if (editing) { editing = false; build(); }
    // On Home, Back otherwise does nothing: we are the home screen.
  }

  /* ---------- input ---------- */
  document.addEventListener('keydown', function (e) {
    switch (e.keyCode) {
      case KEY.LEFT:  move(-1, 0); break;
      case KEY.RIGHT: move(1, 0); break;
      case KEY.UP:    move(0, -1); break;
      case KEY.DOWN:  move(0, 1); break;
      case KEY.ENTER:
        // Act on press; ignore auto-repeat while held. Release (or a 700ms guard
        // in case this TV never sends keyup) re-arms it.
        if (!enterHeld) {
          enterHeld = true;
          setTimeout(function () { enterHeld = false; }, 700);
          activate();
        }
        break;
      case KEY.BACK: case KEY.ESC: back(); break;
      default: return;
    }
    e.preventDefault();
  });
  document.addEventListener('keyup', function (e) { if (e.keyCode === KEY.ENTER) enterHeld = false; });

  /* ---------- clock, greeting, time-of-day palette ---------- */
  var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
                'August', 'September', 'October', 'November', 'December'];
  function tick() {
    var d = new Date(), H = d.getHours(), h = H % 12 || 12, m = d.getMinutes();
    // eslint-disable-next-line no-unsanitized/property -- h and m are numbers from Date, never outside input
    $('clock').innerHTML = h + '<span class="colon">:</span>' + (m < 10 ? '0' : '') + m;

    var part = H < 5 ? 'night' : H < 12 ? 'morning' : H < 17 ? 'day' : H < 21 ? 'evening' : 'night';
    document.body.classList.remove('morning', 'day', 'evening', 'night');
    document.body.classList.add(part);
    $('greeting').textContent = part === 'morning' ? 'Good morning'
      : part === 'day' ? 'Good afternoon' : part === 'evening' ? 'Good evening' : 'Good night';
    $('date').textContent = DAYS[d.getDay()] + ', ' + MONTHS[d.getMonth()] + ' ' + d.getDate();

    setTimeout(tick, (60 - d.getSeconds()) * 1000 + 50);
  }

  // Re-scan apps and inputs when we come back to the foreground.
  document.addEventListener('visibilitychange', function () { if (!document.hidden) refresh(); });

  // HDMI status: update the tiles in place when a device turns on/off (no rebuild).
  Platform.watchHdmi(function (h) {
    hdmi = h;
    items().forEach(function (a, i) {
      if (!a.hdmi || !els[i]) return;
      els[i].classList.toggle('off', a.off);
      var st = els[i].querySelector('.status');
      if (st) st.textContent = a.off ? 'Off' : 'Connected';
    });
  });

  tick();
  boot();
  Widgets.start();
})();
