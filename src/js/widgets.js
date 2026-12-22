/* Weather + NBA scores. The only network code in the app. Each widget talks to exactly one
 * host, which must also be allowed in index.html (CSP connect-src) and config.xml (<access>).
 * Requests carry no cookies and no referrer. */
var Widgets = (function () {
  var $ = function (id) { return document.getElementById(id); };

  function getJSON(url, ms) {
    var timeout = new Promise(function (_, reject) {
      setTimeout(function () { reject(new Error('timeout')); }, ms || 10000);
    });
    var req = fetch(url, { credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
    return Promise.race([req, timeout]);
  }

  // Runs fn now and then every `every()` ms, but only while the launcher is visible.
  function loop(fn, every) {
    var timer = null;
    function run() {
      clearTimeout(timer);
      if (document.hidden) return;
      fn().catch(function () {}).then(function () { timer = setTimeout(run, every()); });
    }
    document.addEventListener('visibilitychange', function () { if (!document.hidden) run(); else clearTimeout(timer); });
    run();
  }

  /* ---------- tiny inline-SVG weather icons (no image loading) ---------- */
  var NS = 'http://www.w3.org/2000/svg';
  function svg(paths) {
    var s = document.createElementNS(NS, 'svg');
    s.setAttribute('viewBox', '0 0 48 48');
    s.setAttribute('class', 'wx-icon');
    paths.forEach(function (d) {
      var p = document.createElementNS(NS, 'path');
      p.setAttribute('d', d);
      s.appendChild(p);
    });
    return s;
  }
  var CLOUD = 'M14 34h20a8 8 0 0 0 0-16 11 11 0 0 0-21 3 6.5 6.5 0 0 0 1 13z';
  var ICONS = {
    sun:   ['M24 15a9 9 0 1 1 0 18 9 9 0 0 1 0-18z', 'M24 5v5M24 38v5M5 24h5M38 24h5M10.5 10.5l3.5 3.5M34 34l3.5 3.5M10.5 37.5l3.5-3.5M34 14l3.5-3.5'],
    moon:  ['M30 8a16 16 0 1 0 10 26 13 13 0 0 1-10-26z'],
    partly:['M17 9v3M8 18h3M10.5 11.5l2 2M23.5 11.5l-2 2', 'M12 22a6 6 0 0 1 10.5-5', 'M16 38h18a7 7 0 0 0 0-14 9.5 9.5 0 0 0-18 2.5A5.8 5.8 0 0 0 16 38z'],
    cloud: [CLOUD],
    fog:   ['M8 20h32M12 27h26M8 34h30'],
    rain:  [CLOUD, 'M17 39l-2 5M25 39l-2 5M33 39l-2 5'],
    snow:  [CLOUD, 'M17 41h.01M25 41h.01M33 41h.01M21 45h.01M29 45h.01'],
    storm: [CLOUD, 'M26 36l-5 6h6l-4 6']
  };

  // WMO weather codes -> [label, icon]
  function describe(code, isDay) {
    if (code === 0) return ['Clear', isDay ? 'sun' : 'moon'];
    if (code <= 2)  return [code === 1 ? 'Mostly clear' : 'Partly cloudy', isDay ? 'partly' : 'moon'];
    if (code === 3) return ['Cloudy', 'cloud'];
    if (code <= 48) return ['Fog', 'fog'];
    if (code <= 57) return ['Drizzle', 'rain'];
    if (code <= 67) return ['Rain', 'rain'];
    if (code <= 77) return ['Snow', 'snow'];
    if (code <= 82) return ['Showers', 'rain'];
    if (code <= 86) return ['Snow showers', 'snow'];
    return ['Thunderstorms', 'storm'];
  }

  function weather() {
    var c = CONFIG.weather, box = $('weather');
    if (!c || c.lat == null || c.lon == null) { box.hidden = true; return; }
    var url = 'https://api.open-meteo.com/v1/forecast?latitude=' + c.lat + '&longitude=' + c.lon +
      '&current=temperature_2m,weather_code,is_day&daily=temperature_2m_max,temperature_2m_min' +
      '&temperature_unit=' + (c.unit || 'fahrenheit') + '&timezone=auto&forecast_days=1';
    loop(function () {
      return getJSON(url).then(function (d) {
        var cur = d.current, w = describe(cur.weather_code, cur.is_day);
        box.innerHTML = '';
        box.appendChild(svg(ICONS[w[1]]));
        var t = document.createElement('span');
        t.className = 'wx-temp';
        t.textContent = Math.round(cur.temperature_2m) + '°';
        var s = document.createElement('span');
        s.className = 'wx-desc';
        s.textContent = w[0] + '  ·  H ' + Math.round(d.daily.temperature_2m_max[0]) +
                        '°  L ' + Math.round(d.daily.temperature_2m_min[0]) + '°';
        box.appendChild(t); box.appendChild(s);
        box.hidden = false;
      });
    }, function () { return 30 * 60 * 1000; });
  }

  /* ---------- NBA ---------- */
  var anyLive = false;
  function fmtTime(iso) {
    var d = new Date(iso), h = d.getHours(), m = d.getMinutes();
    return (h % 12 || 12) + ':' + (m < 10 ? '0' : '') + m + (h < 12 ? ' AM' : ' PM');
  }

  function scores() {
    var c = CONFIG.nba, box = $('scores');
    if (!c || !c.enabled) { box.hidden = true; return; }
    var mine = (c.teams || []).map(function (t) { return t.toUpperCase(); });
    var RANK = { 'in': 0, 'pre': 1, 'post': 2 };

    loop(function () {
      return getJSON('https://site.api.espn.com/apis/site/v2/sports/basketball/nba/scoreboard').then(function (d) {
        var games = (d.events || []).map(function (e) {
          var comp = e.competitions[0], st = e.status.type, teams = {};
          comp.competitors.forEach(function (t) {
            teams[t.homeAway] = { abbr: t.team.abbreviation, score: t.score };
          });
          var followed = mine.indexOf(teams.home.abbr) >= 0 || mine.indexOf(teams.away.abbr) >= 0;
          return { away: teams.away, home: teams.home, state: st.state, detail: st.shortDetail,
                   date: e.date, followed: followed };
        });
        games.sort(function (a, b) {
          return (b.followed - a.followed) || (RANK[a.state] - RANK[b.state]) ||
                 (a.date < b.date ? -1 : 1);
        });
        games = games.slice(0, c.maxGames || 4);
        anyLive = games.some(function (g) { return g.state === 'in'; });

        box.innerHTML = '';
        games.forEach(function (g) {
          var el = document.createElement('div');
          el.className = 'game ' + g.state + (g.followed ? ' mine' : '');
          var teams = document.createElement('span');
          teams.className = 'g-teams';
          teams.textContent = g.state === 'pre'
            ? g.away.abbr + '  @  ' + g.home.abbr
            : g.away.abbr + ' ' + g.away.score + '  –  ' + g.home.score + ' ' + g.home.abbr;
          var st = document.createElement('span');
          st.className = 'g-status';
          st.textContent = g.state === 'pre' ? fmtTime(g.date) : g.state === 'post' ? 'Final' : g.detail;
          el.appendChild(teams); el.appendChild(st);
          box.appendChild(el);
        });
        box.hidden = games.length === 0;
      });
    }, function () { return anyLive ? 60 * 1000 : 10 * 60 * 1000; });
  }

  return { start: function () { weather(); scores(); } };
})();
