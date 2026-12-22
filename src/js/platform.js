/* Thin wrapper over the Tizen APIs so app.js stays platform-agnostic.
 * Falls back to a mock when opened in a desktop browser for previewing. */
var Platform = (function () {
  var hasTizen = typeof window.tizen !== 'undefined' && !!window.tizen.application;
  var SELF_ID = 'QuietHome0.Launcher';

  // Never shown anywhere. Samsung TV Plus, placeholder/duplicate/test builds.
  var BLOCKED = [/tvplus/i, /tv plus/i, /aria-dummy$/, /netflixlowmem$/, /cobalt-app-/, /TestSuite/i];

  // When several apps share a name, prefer these ids (first match wins).
  var PREFERRED = ['org.tizen.netflix-app', '9Ur5IzDKqV.TizenYouTube', 'com.samsung.tv.aria-video'];

  function blocked(a) {
    for (var i = 0; i < BLOCKED.length; i++) {
      if (BLOCKED[i].test(a.id) || BLOCKED[i].test(a.name)) return true;
    }
    return false;
  }

  function dedupe(list) {
    var byName = {}, out = [];
    list.forEach(function (a) {
      var k = a.name.toLowerCase().replace(/[^a-z0-9]/g, '');
      var cur = byName[k];
      if (!cur) { byName[k] = a; out.push(a); return; }
      var better = PREFERRED.indexOf(a.id) >= 0 && PREFERRED.indexOf(cur.id) < 0;
      if (better) { out[out.indexOf(cur)] = a; byName[k] = a; }
    });
    return out;
  }

  function listApps(cb) {
    if (!hasTizen) {
      cb([
        { id: 'org.tizen.netflix-app', name: 'Netflix' }, { id: 'evKhCgZelL.AmazonIgnitionLauncher2', name: 'Prime Video' },
        { id: 'com.samsung.tv.aria-video', name: 'Apple TV' }, { id: 'gzcc4LRFBF.Peacock', name: 'Peacock TV' },
        { id: 'r1mzFxGfYc.NBC', name: 'NBC' }, { id: '9Ur5IzDKqV.TizenYouTube', name: 'YouTube' },
        { id: 'x.tiktok', name: 'TikTok' }, { id: 'x.espn', name: 'ESPN' }
      ]);
      return;
    }
    tizen.application.getAppsInfo(function (infos) {
      var apps = [];
      for (var i = 0; i < infos.length; i++) {
        var a = infos[i];
        var app = { id: a.id, name: a.name || a.id };
        if (!a.show || a.id === SELF_ID || blocked(app)) continue;
        apps.push(app);
      }
      apps = dedupe(apps);
      apps.sort(function (x, y) { return x.name.toLowerCase() < y.name.toLowerCase() ? -1 : 1; });
      cb(apps);
    }, function () { cb([]); });
  }

  function launch(id) {
    if (!hasTizen) { console.log('launch', id); return; }
    tizen.application.launch(id, null, function () {});
  }

  /* ---------- HDMI inputs ---------- */
  // cb({1: true, 2: false}) : HDMI number -> connected
  function hdmiStatus(cb) {
    if (!hasTizen || !tizen.systeminfo) { cb({ 1: true, 2: false }); return; }
    try {
      tizen.systeminfo.getPropertyValue('VIDEOSOURCE', function (v) {
        var s = {};
        (v.disconnected || []).forEach(function (x) { if (x.type === 'HDMI') s[x.number] = false; });
        (v.connected || []).forEach(function (x) { if (x.type === 'HDMI') s[x.number] = true; });
        cb(s);
      }, function () { cb({}); });
    } catch (e) { cb({}); }
  }

  // Select HDMI n as the main source, then hand the screen to the TV viewer.
  function openHdmi(n) {
    if (!hasTizen || !tizen.tvwindow) { console.log('hdmi', n); return; }
    tizen.systeminfo.getPropertyValue('VIDEOSOURCE', function (v) {
      var all = (v.connected || []).concat(v.disconnected || []), src = null;
      for (var i = 0; i < all.length; i++) if (all[i].type === 'HDMI' && all[i].number === n) src = all[i];
      if (!src) return;
      tizen.tvwindow.setSource(src, function () {
        tizen.application.launch('org.tizen.tv-viewer', null, function () {});
      }, function () {}, 'MAIN');
    });
  }

  // Calls cb(status) whenever HDMI connection state changes. Uses the platform listener
  // when available, plus a light 20s poll while visible as a fallback.
  function watchHdmi(cb) {
    var last = '';
    function check() {
      if (document.hidden) return;
      hdmiStatus(function (s) {
        var sig = JSON.stringify(s);
        if (sig !== last) { var first = !last; last = sig; if (!first) cb(s); }
      });
    }
    check();
    setInterval(check, 20000);
    document.addEventListener('visibilitychange', check);
    try {
      if (hasTizen && tizen.systeminfo.addPropertyValueChangeListener) {
        tizen.systeminfo.addPropertyValueChangeListener('VIDEOSOURCE', check);
      }
    } catch (e) { /* poll only */ }
  }

  return { listApps: listApps, launch: launch, hdmiStatus: hdmiStatus, openHdmi: openHdmi,
           watchHdmi: watchHdmi, isTV: hasTizen };
})();
