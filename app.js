(function () {
  'use strict';

  var D = window.SANTA_DATA;
  var HR = 3600e3;
  var EPOCH = Date.UTC(D.year, 11, 24); // Dec 24 00:00 UTC. All route times are hours after this.
  var TOTAL_PRESENTS = 2.2e9;
  var VMAX = 9000; // km/h, top speed Santa's schedule allows between stops
  var RAD = Math.PI / 180;
  var KM_TO_MI = 0.621371;

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  /* ------------------------------------------------------------------ */
  /* Route building                                                      */
  /* ------------------------------------------------------------------ */
  function wrap(l) { return ((l + 180) % 360 + 360) % 360 - 180; }
  function unwrap(prev, lon) { return lon + 360 * Math.round((prev - lon) / 360); }
  function hav(lat1, lon1, lat2, lon2) {
    var dLat = (lat2 - lat1) * RAD, dLon = (lon2 - lon1) * RAD;
    var a = Math.pow(Math.sin(dLat / 2), 2) + Math.cos(lat1 * RAD) * Math.cos(lat2 * RAD) * Math.pow(Math.sin(dLon / 2), 2);
    return 12742 * Math.asin(Math.min(1, Math.sqrt(a)));
  }
  // Minutes after local midnight when the stop has no explicit `m`.
  function autoM(off) { return off >= -5 ? -180 * (off + 5) / 19 : 0; }

  var ICONS = {
    hockey: '<svg class="ico" viewBox="0 0 24 24" width="1.1em" height="1.1em" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 2.5 15 19.5H20.5"/><path d="M18 2.5 9 19.5H3.5"/><circle cx="12" cy="22" r="1.6" fill="#212529" stroke="none"/></svg>',
    garbage: '<svg class="ico" viewBox="0 0 32 24" width="1.45em" height="1.1em" aria-hidden="true"><rect x="1" y="4" width="19" height="13" rx="2.5" fill="#fff" stroke="#1b5e20"/><path d="M5 7v7M9 7v7M13 7v7M17 7v7" stroke="#2f9e44" stroke-width="1.4" stroke-linecap="round"/><path d="M21 8h5.5l3.5 4.5V17H21z" fill="#ffd43b" stroke="#1b5e20"/><path d="M23 9.8h3.2l2 2.7H23z" fill="#a5d8ff"/><circle cx="7" cy="18.5" r="3" fill="#212529"/><circle cx="7" cy="18.5" r="1.1" fill="#adb5bd"/><circle cx="25" cy="18.5" r="3" fill="#212529"/><circle cx="25" cy="18.5" r="1.1" fill="#adb5bd"/></svg>'
  };
  function iconHtml(h) { return h.svg && ICONS[h.svg] ? ICONS[h.svg] : esc(h.icon); }
  var houseById = {};
  D.houses.forEach(function (h) { houseById[h.id] = h; });

  var nodes = [{ kind: 'pole', name: 'North Pole', lat: D.pole.lat, lon: D.pole.lon, t: D.launchT, dwell: 0 }];
  (function build() {
    var prevLon = D.pole.lon, prevT = D.launchT;
    D.route.forEach(function (r) {
      var h = typeof r === 'string' ? houseById[r] : null;
      var src, opts = {};
      if (h) { src = h; } else { src = { n: r[0], lat: r[1], lon: r[2], off: r[3], hi: r[4], fact: r[5] }; opts = r[6] || {}; }
      var prev = nodes[nodes.length - 1];
      var dkm = hav(prev.lat, prev.lon, src.lat, src.lon);
      var t;
      if (h || opts.m !== undefined) {
        // Houses and stops with an explicit `m`: local time on the clock in that time zone.
        t = 24 - src.off + (h ? h.m : opts.m) / 60;
      } else {
        // Everything else: follow the sun westward, using the longitude's solar time.
        var Lc = src.lon + 360 * Math.round((src.off * 15 - src.lon) / 360);
        var o = Lc / 15;
        t = 24 - o + autoM(o) / 60;
      }
      if (h) {
        if (dkm / Math.max(0.01, t - prevT) > VMAX * 1.3) console.warn('House leg too fast:', h.id, Math.round(dkm / (t - prevT)) + ' km/h');
      } else {
        t = Math.max(t, prevT + prev.dwell + Math.max(0.05, dkm / VMAX)); // never faster than VMAX
      }
      var lon = unwrap(prevLon, src.lon);
      var node = {
        kind: h ? 'house' : 'wp', name: h ? h.name : src.n, lat: src.lat, lon: lon, t: t,
        dwell: h ? 0.1 : (opts.cookie ? 0.17 : 0.07), cookie: !!opts.cookie, pass: opts.pass || null,
        hi: src.hi, fact: src.fact, house: h || null
      };
      nodes.push(node);
      if (h) { h.t = t; h.node = node; }
      prevLon = lon; prevT = t;
    });
    nodes.push({ kind: 'pole', name: 'North Pole', lat: D.pole.lat, lon: unwrap(prevLon, D.pole.lon), t: prevT + 2, dwell: 0 });
    var cum = 0;
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      n.cum = cum;
      if (i < nodes.length - 1) {
        var nx = nodes[i + 1];
        n.dep = n.t + Math.min(n.dwell, (nx.t - n.t) * 0.6);
        n.leg = hav(n.lat, n.lon, nx.lat, nx.lon);
        cum += n.leg;
      } else { n.dep = n.t; n.leg = 0; }
    }
  })();
  var N = nodes.length;
  var T_FIRST = nodes[1].t, T_LAST = nodes[N - 2].t, T_HOME = nodes[N - 1].t, T_LAUNCH = nodes[0].t;
  var housesByTime = D.houses.slice().sort(function (a, b) { return a.t - b.t; });
  var TOTAL_KM = nodes[N - 1].cum;
  var STOP_COUNT = N - 2;

  // When the `pass` joke on the flight into stop i begins.
  function passT(i) { var a = nodes[i - 1], b = nodes[i]; return a.dep + (b.t - a.dep) * b.pass.from; }

  function posAt(t) {
    if (t <= nodes[0].t) return { i: 0, lat: nodes[0].lat, lon: nodes[0].lon, moving: false, dist: 0, speed: 0, phase: 'prelaunch' };
    if (t >= nodes[N - 1].t) return { i: N - 1, lat: nodes[N - 1].lat, lon: nodes[N - 1].lon, moving: false, dist: TOTAL_KM, speed: 0, phase: 'home' };
    var i = 0;
    while (i < N - 2 && t >= nodes[i + 1].t) i++;
    var a = nodes[i], b = nodes[i + 1];
    if (t <= a.dep) return { i: i, lat: a.lat, lon: a.lon, moving: false, dist: a.cum, speed: 0, phase: 'stop' };
    var f = (t - a.dep) / (b.t - a.dep);
    return {
      i: i, lat: a.lat + (b.lat - a.lat) * f, lon: a.lon + (b.lon - a.lon) * f, moving: true,
      dist: a.cum + a.leg * f, speed: a.leg / (b.t - a.dep), phase: 'flying'
    };
  }

  /* Split an unwrapped polyline into pieces that do not cross the dateline. */
  function splitWrap(pts) {
    var segs = [], cur = [];
    for (var k = 0; k < pts.length; k++) {
      var lat = pts[k][0], lon = pts[k][1];
      if (k === 0) { cur.push([lat, wrap(lon)]); continue; }
      var plat = pts[k - 1][0], plon = pts[k - 1][1];
      var ca = Math.floor((plon + 180) / 360), cb = Math.floor((lon + 180) / 360);
      if (ca === cb) { cur.push([lat, wrap(lon)]); continue; }
      var dir = cb < ca ? -1 : 1;
      var B = dir < 0 ? ca * 360 - 180 : cb * 360 - 180;
      var f = (B - plon) / (lon - plon);
      var latB = plat + (lat - plat) * f;
      cur.push([latB, dir < 0 ? -180 : 180]);
      segs.push(cur);
      cur = [[latB, dir < 0 ? 180 : -180], [lat, wrap(lon)]];
    }
    if (cur.length) segs.push(cur);
    return segs;
  }

  /* ------------------------------------------------------------------ */
  /* Formatting helpers                                                  */
  /* ------------------------------------------------------------------ */
  function fmt(ms, tz, opts) { var o = { timeZone: tz }; for (var k in opts) o[k] = opts[k]; return new Intl.DateTimeFormat('en-US', o).format(ms); }
  var clockOpts = { hour: 'numeric', minute: '2-digit', timeZoneName: 'short' };
  var dayOpts = { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short' };
  function tMs(t) { return EPOCH + t * HR; }
  function dur(h) {
    var s = Math.max(0, Math.round(h * 3600));
    var d = Math.floor(s / 86400), hh = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60), ss = s % 60;
    if (d > 0) return d + 'd ' + hh + 'h ' + m + 'm';
    if (hh > 0) return hh + 'h ' + m + 'm ' + (ss < 10 ? '0' : '') + ss + 's';
    if (m > 0) return m + 'm ' + (ss < 10 ? '0' : '') + ss + 's';
    return ss + 's';
  }
  function durShort(h) {
    var m = Math.max(0, Math.round(h * 60));
    if (m >= 1440) return Math.floor(m / 1440) + 'd ' + Math.floor(m % 1440 / 60) + 'h';
    if (m >= 60) return Math.floor(m / 60) + 'h ' + (m % 60) + 'm';
    return m + 'm';
  }
  var nf = new Intl.NumberFormat('en-US');
  function hash(s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }

  /* ------------------------------------------------------------------ */
  /* State                                                               */
  /* ------------------------------------------------------------------ */
  var params = new URLSearchParams(location.search);
  var state = {
    mode: 'live', t: 0, prevT: null, paused: false, rate: 0, rStart: 0, rEnd: 0, rSeconds: 45,
    follow: false, followZoom: 4, replayCam: false, buttons: true, camZ: 3.25, speedMul: 1, night: false, sound: false, a11y: false, tv: false,
    openHouse: null, p: null, lastHud: -1, lastVisited: -1, lastFlake: 0, lastLat: 0, lastLon: 0
  };
  function liveT() { return (Date.now() - EPOCH) / HR; }

  /* ------------------------------------------------------------------ */
  /* Map                                                                 */
  /* ------------------------------------------------------------------ */
  var WORLD = [[-85, -180], [85, 180]];
  var map = L.map('map', {
    zoomControl: false, zoomSnap: 0.25, maxBounds: [[-85, -540], [85, 540]], worldCopyJump: true, attributionControl: true
  });
  L.control.zoom({ position: 'bottomright' }).addTo(map);
  // Following Santa re-centers the map constantly, so the zoom buttons must also change the zoom it follows at.
  $('.leaflet-control-zoom').addEventListener('click', function (e) {
    var b = e.target.closest('a'); if (!b || !state.follow) return;
    var z = map.getZoom() + (b.classList.contains('leaflet-control-zoom-in') ? 1 : -1);
    state.followZoom = Math.max(map.getMinZoom(), Math.min(map.getMaxZoom(), z));
  }, true);
  L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}', {
    maxZoom: 10,
    attribution: 'Tiles &copy; Esri &mdash; Esri, DeLorme, NAVTEQ, USGS, and contributors'
  }).addTo(map);
  map.attributionControl.setPrefix('');

  function fitWorld() {
    map.invalidateSize();
    var z = map.getBoundsZoom(WORLD, true);
    map.setMinZoom(z);
    map.setView([22, 0], z, { animate: false });
  }
  fitWorld();

  function updateZoomClass() {
    document.getElementById('map').classList.toggle('z-low', map.getZoom() < 3.5);
  }

  // Lines and markers near the dateline are drawn in three world copies so the view can scroll across it.
  function copies(segs) {
    var out = [];
    [-360, 0, 360].forEach(function (d) { segs.forEach(function (sg) { out.push(sg.map(function (q) { return [q[0], q[1] + d]; })); }); });
    return out;
  }
  // Full route (faint) and trail (bright)
  var routeLine = L.polyline(copies(splitWrap(nodes.map(function (n) { return [n.lat, n.lon]; }))), {
    color: '#c92a2a', weight: 2, opacity: 0.5, dashArray: '2 7', interactive: false
  }).addTo(map);
  var trail = L.polyline([], { color: '#e03131', weight: 4, opacity: 0.9, interactive: false }).addTo(map);
  var nightPoly = L.polygon([], { stroke: false, fillColor: '#0b1d3a', fillOpacity: 0.35, interactive: false });

  // North Pole marker
  [-360, 0, 360].forEach(function (d) {
    L.marker([D.pole.lat, wrap(D.pole.lon) + d], {
      icon: L.divIcon({ className: '', html: '<div class="pole">🎄<small>North Pole</small></div>', iconSize: [70, 56], iconAnchor: [35, 40] }),
      interactive: false, keyboard: false
    }).addTo(map);
  });

  // Waypoint markers
  var wpMarkers = [];
  nodes.forEach(function (n, idx) {
    if (n.kind !== 'wp') return;
    [-360, 0, 360].forEach(function (d) {
    var m = L.circleMarker([n.lat, wrap(n.lon) + d], { radius: 6, color: '#fff', weight: 2, fillColor: '#adb5bd', fillOpacity: 1 }).addTo(map);
    m.bindPopup(function () {
      var local = fmt(tMs(n.t), undefined, dayOpts);
      var el = document.createElement('div');
      el.className = 'wp-pop';
      el.innerHTML = '<h3>' + (n.cookie ? '🍪 ' : '🎁 ') + esc(n.name) + '</h3><p><b>' + esc(n.hi) + '</b></p><p>' + esc(n.fact) + '</p>' +
        '<p><small>Santa visits at ' + esc(local) + ' (your time)</small></p>' + (n.cookie ? '<p><small>🍪 Cookie and milk stop!</small></p>' : '');
      return el;
    }, { maxWidth: 260 });
    wpMarkers.push({ node: n, marker: m });
    });
  });

  // House markers
  function houseIcon(h, offX) {
    var html = '<div class="house" style="--c:' + h.color + '"><div class="body" aria-hidden="true">' + iconHtml(h) + '</div><div class="lbl">' + esc(h.short) + '</div></div>';
    return L.divIcon({ className: '', html: html, iconSize: [48, 48], iconAnchor: [24 - offX, 44] });
  }
  function houseOffset(h) { return h.cluster && map.getZoom() < 9.5 ? (h.ci - 1.5) * (map.getZoom() >= 3.5 ? 108 : 54) : 0; }
  D.houses.forEach(function (h) {
    h.marker = L.marker([h.lat, h.lon], { icon: houseIcon(h, houseOffset(h)), zIndexOffset: 500, title: h.name, alt: h.name, keyboard: true }).addTo(map);
    h.marker.bindPopup(function () { h.popupEl = buildHousePopup(h); updateHousePopup(h); return h.popupEl; }, { maxWidth: 300, className: 'house-popup', autoPanPaddingTopLeft: [16, 110], autoPanPaddingBottomRight: [16, 110] });
    h.marker.on('popupopen', function () { state.openHouse = h; });
    h.marker.on('popupclose', function () { if (state.openHouse === h) state.openHouse = null; });
  });
  function refreshHouseIcons() {
    D.houses.forEach(function (h) { h.marker.setIcon(houseIcon(h, houseOffset(h))); });
    applyHouseClasses(true);
  }
  map.on('zoomend', function () { updateZoomClass(); refreshHouseIcons(); });
  updateZoomClass();

  // Santa
  var santa = L.marker([D.pole.lat, wrap(D.pole.lon)], {
    icon: L.divIcon({ className: '', html: '<div class="santa" role="img" aria-label="Santa and his sleigh"><span class="rd">🦌</span><span class="sl">🛷</span><span class="sa">🎅</span></div>', iconSize: [70, 50], iconAnchor: [35, 25] }),
    zIndexOffset: 2000, keyboard: false, interactive: false
  }).addTo(map);

  map.on('dragstart', function () { if (state.follow) setFollow(false); });

  /* ------------------------------------------------------------------ */
  /* House popup + list                                                  */
  /* ------------------------------------------------------------------ */
  function santaSays(h) { return h.msg || ('Ho ho ho, ' + h.short + '! My reindeer and I are on our way. Get ready for a merry Christmas! 🎁'); }
  function buildHousePopup(h) {
    var el = document.createElement('div');
    el.className = 'house-pop';
    el.innerHTML =
      '<h3>' + iconHtml(h) + ' ' + esc(h.name) + '</h3><div class="sub">' + esc(h.place) + '</div>' +
      '<div class="big" data-r="count"></div>' +
      '<p>📏 Santa is <b data-r="dist"></b> away</p>' +
      '<p>🕛 Santa arrives: <b data-r="at"></b></p>' +
      '<p>🛷 Stops before here: <b data-r="stops"></b></p>' +
      '<p>⭐ Nice List: <b>100% nice!</b></p>' +
      '<p>🍪 Cookie meter: <span data-r="cookie"></span></p><div class="meter"><i data-r="meter"></i></div>' +
      '<p class="say">' + esc(santaSays(h)) + '</p>';
    return el;
  }
  function houseStatus(h, t) {
    if (t < h.t) return { code: 'before', text: 'Arrives in ' + dur(h.t - t) };
    if (t <= h.node.dep + 0.02) return { code: 'here', text: "Santa is here right now! 🎅" };
    return { code: 'done', text: '✅ Santa visited at ' + fmt(tMs(h.t), h.tz, clockOpts) };
  }
  function updateHousePopup(h) {
    var el = h.popupEl; if (!el) return;
    var t = state.t, p = state.p || posAt(t), s = houseStatus(h, t);
    var q = function (r) { return el.querySelector('[data-r="' + r + '"]'); };
    q('count').textContent = s.text;
    var km = hav(p.lat, p.lon, h.lat, h.lon);
    q('dist').textContent = p.phase === 'home' ? 'back at the North Pole' : nf.format(Math.round(km * KM_TO_MI)) + ' mi (' + nf.format(Math.round(km)) + ' km)';
    q('at').textContent = fmt(tMs(h.t), h.tz, dayOpts) + ' (' + fmt(tMs(h.t), undefined, clockOpts) + ' your time)';
    var before = 0; nodes.forEach(function (n) { if (n.kind !== 'pole' && n.t < h.t && n.t > t) before++; });
    q('stops').textContent = s.code === 'before' ? before + ' more' : 'done';
    var ck = h.cookie || ['chocolate chip', 5], total = ck[1];
    var ready = s.code === 'before' ? Math.max(0, Math.min(total, Math.round(total * (1 - (h.t - t) / 6)))) : total;
    q('cookie').textContent = s.code === 'before' ? ready + ' of ' + total + ' ' + ck[0] + ' cookies baked 🍪' : 'Yum! Santa ate ' + total + ' ' + ck[0] + ' cookies. Rudolph got the carrots! 🥕';
    q('meter').style.width = Math.round(100 * ready / total) + '%';
  }

  var houseList = $('#houseList');
  housesByTime.forEach(function (h) {
    var li = document.createElement('li');
    var b = document.createElement('button');
    b.className = 'house-row'; b.style.setProperty('--c', h.color); b.type = 'button';
    b.innerHTML = '<span class="ic" aria-hidden="true">' + iconHtml(h) + '</span><span class="rt"><span class="nm">' + esc(h.name) + '</span><span class="sn">' + esc(h.short) + '</span><span class="st" data-r="st"></span></span>';
    b.addEventListener('click', function () {
      setFollow(false);
      $('#housesPanel').hidden = true; setPressed('houses', false);
      map.setView([h.lat, h.lon], Math.max(map.getZoom(), 6), { animate: true });
      h.marker.openPopup();
    });
    li.appendChild(b); houseList.appendChild(li);
    h.rowEl = b;
  });
  function updateHouseList() {
    var t = state.t;
    D.houses.forEach(function (h) {
      var s = houseStatus(h, t);
      h.rowEl.querySelector('[data-r="st"]').textContent = s.code === 'before' ? 'in ' + durShort(h.t - t) : (s.code === 'here' ? 'Here now! 🎅' : '✅ ' + fmt(tMs(h.t), h.tz, { hour: 'numeric', minute: '2-digit' }));
      h.rowEl.classList.toggle('done', s.code === 'done');
    });
  }
  function applyHouseClasses(force) {
    var t = state.t;
    D.houses.forEach(function (h) {
      var el = h.marker.getElement(); if (!el) return;
      var box = el.querySelector('.house'); if (!box) return;
      var s = houseStatus(h, t).code;
      box.classList.toggle('done', s === 'done');
      box.classList.toggle('here', s === 'here');
    });
  }

  /* ------------------------------------------------------------------ */
  /* HUD + status                                                        */
  /* ------------------------------------------------------------------ */
  function nearestWp(p) {
    var best = null, bd = 1e9;
    for (var i = 1; i < N - 1; i++) { var d = hav(p.lat, p.lon, nodes[i].lat, nodes[i].lon); if (d < bd) { bd = d; best = nodes[i]; } }
    return { node: best, km: bd };
  }
  function statusText(p, t) {
    if (p.phase === 'prelaunch') return state.mode === 'live' ? 'Santa is loading the sleigh at the North Pole. Takeoff in ' + dur(T_LAUNCH - t) : 'Santa is loading the sleigh at the North Pole';
    if (p.phase === 'home') return 'Santa is back at the North Pole. Merry Christmas! 🎄';
    var a = nodes[p.i], b = nodes[p.i + 1];
    if (p.phase === 'stop') {
      if (a.kind === 'house') return 'Santa is visiting ' + a.name + '! 🏠';
      if (a.cookie) return 'Cookie and milk break in ' + a.name + ' 🍪';
      return 'Santa is delivering presents in ' + a.name + ' 🎁';
    }
    if (p.i === 0) return 'Santa has lifted off from the North Pole!';
    if (p.i === N - 2) return 'Santa is flying home to the North Pole';
    if (b.pass && t >= passT(p.i + 1)) return b.pass.status;
    var near = nearestWp(p);
    if (near.km < 700) return 'Santa is flying near ' + near.node.name;
    return 'Santa is flying from ' + a.name.split(',')[0] + ' to ' + b.name.split(',')[0];
  }
  function updateHud(p, t) {
    var prog = Math.max(0, Math.min(1, (t - T_FIRST) / (T_LAST - T_FIRST)));
    var presents = Math.round(TOTAL_PRESENTS * prog);
    $('#sPresents').textContent = nf.format(presents);
    $('#sCookies').textContent = nf.format(Math.round(presents * 0.18));
    $('#sMiles').textContent = nf.format(Math.round(p.dist * KM_TO_MI));
    var mph = p.speed * KM_TO_MI;
    $('#sSpeed').textContent = p.moving ? nf.format(Math.round(mph)) + ' mph' : (p.phase === 'stop' ? 'Landed' : 'Parked');
    var local = tMs(t) + wrapLonHours(p.lon) * HR;
    $('#sLocal').textContent = p.phase === 'prelaunch' || p.phase === 'home' ? fmt(tMs(t), undefined, { hour: 'numeric', minute: '2-digit' }) + ' (you)' : fmt(local, 'UTC', { weekday: 'short', hour: 'numeric', minute: '2-digit' });
    var glow = Math.round(92 + 8 * Math.sin(t * 40));
    $('#sReindeer').textContent = p.phase === 'stop' ? (nodes[p.i].cookie ? 'Snack break 🥕' : 'Resting 🥕') : "Rudolph's nose " + glow + '% ✨';
    var next = null; for (var i = 0; i < housesByTime.length; i++) if (housesByTime[i].t > t) { next = housesByTime[i]; break; }
    $('#sNext').textContent = next ? next.icon + ' ' + next.short + ' in ' + durShort(next.t - t) : '🎄 All family stops done!';
    $('#rpNext').textContent = next ? 'Next: ' + next.icon + ' ' + next.short : '🎄 All family stops done!';
    var st = statusText(p, t);
    var el = $('#status'); if (el.textContent !== st) el.textContent = st;
    updateCta(p, t);
  }
  function wrapLonHours(l) { return wrap(l) / 15; }

  function updateCta(p, t) {
    var cta = $('#cta');
    if (state.mode === 'replay') { cta.hidden = true; return; }
    if (state.mode === 'live' && t < T_LAUNCH) {
      cta.hidden = false;
      cta.innerHTML = '<b>🚀 Takeoff in ' + dur(T_LAUNCH - t) + '</b><span>Santa leaves the North Pole ' + esc(fmt(tMs(T_LAUNCH), undefined, dayOpts)) + '.</span><br><button class="btn" data-act="replay">▶️ Preview the route</button>';
    } else if (p.phase === 'home' && state.mode !== 'replay') {
      cta.hidden = false;
      if (!cta.dataset.home) {
        cta.dataset.home = '1';
        cta.innerHTML = '<b>🎄 Santa finished his trip!</b><span>He delivered presents all around the world.</span><br><button class="btn" data-act="replay">▶️ Watch the whole trip</button> <button class="btn" data-act="recap">🏆 See the recap</button>';
      }
    } else { cta.hidden = true; delete cta.dataset.home; cta.innerHTML = ''; }
  }

  /* ------------------------------------------------------------------ */
  /* Render loop                                                         */
  /* ------------------------------------------------------------------ */
  function updateTrail(p) {
    var pts = [];
    if (p.phase !== 'prelaunch') {
      for (var i = 0; i <= Math.min(p.i, N - 1); i++) pts.push([nodes[i].lat, nodes[i].lon]);
      if (p.moving) pts.push([p.lat, p.lon]);
    }
    trail.setLatLngs(pts.length > 1 ? copies(splitWrap(pts)) : []);
  }
  function updateVisited() {
    var count = 0; nodes.forEach(function (n) { if (n.t <= state.t) count++; });
    if (count === state.lastVisited) return;
    state.lastVisited = count;
    wpMarkers.forEach(function (w) {
      var v = w.node.t <= state.t;
      w.marker.setStyle({ fillColor: v ? '#fcc419' : '#adb5bd', radius: v ? 7 : 6 });
    });
    applyHouseClasses();
  }

  /* Replay pacing: fast over the oceans, slow through the family houses so each name has time to be read. */
  var R_FAST = 2.2, R_SLOW = 0.3, R_LINGER = 0.06; // sim hours per real second
  var US_START = housesByTime[0].t - 0.9;
  var US_END = housesByTime[housesByTime.length - 1].node.dep + 0.2;
  function smooth(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }
  function nearHouse(t) {
    for (var i = 0; i < housesByTime.length; i++) { var h = housesByTime[i]; if (t > h.t - 0.12 && t < h.node.dep + 0.08) return true; }
    return false;
  }
  function replayRate(t) {
    if (t <= US_START - 1.5 || t >= US_END + 1.2) return R_FAST;
    var slow = nearHouse(t) ? R_LINGER : R_SLOW;
    if (t < US_START) return R_FAST + (slow - R_FAST) * smooth((t - (US_START - 1.5)) / 1.5);
    if (t > US_END) return slow + (R_FAST - slow) * smooth((t - US_END) / 1.2);
    return slow;
  }
  function replayZoom(t) {
    var r = replayRate(t), target;
    if (r >= R_SLOW) target = 3.25 + (R_FAST - r) / (R_FAST - R_SLOW) * (6 - 3.25);
    else target = 6 + (R_SLOW - r) / (R_SLOW - R_LINGER) * 0.5;
    state.camZ += (target - state.camZ) * 0.08;
    return state.camZ;
  }

  var last = performance.now(), lastSec = -1;
  function frame(now) {
    var dt = Math.min(0.25, (now - last) / 1000); last = now;
    if (state.mode === 'live') state.t = liveT();
    else if (state.mode === 'replay' && !state.paused) {
      state.t += dt * replayRate(state.t) * state.speedMul;
      if (state.t >= state.rEnd) { state.t = state.rEnd; state.paused = true; finishReplay(); }
    }
    render(now);
    requestAnimationFrame(frame);
  }
  function render(now) {
    var t = state.t, p = posAt(t); state.p = p;
    var ll = [p.lat, wrap(p.lon)];
    updateTrail(p);
    if (state.follow) {
      var zq = Math.round((state.mode === 'replay' && state.replayCam ? replayZoom(t) : state.followZoom) * 4) / 4;
      zq = Math.max(zq, map.getMinZoom());
      if (Math.abs(ll[0] - state.lastLat) > 0.005 || Math.abs(ll[1] - state.lastLon) > 0.005 || Math.abs(zq - map.getZoom()) > 0.01) {
        state.lastLat = ll[0]; state.lastLon = ll[1];
        map.setView(ll, zq, { animate: false });
      }
    }
    var cLng = map.getCenter().lng;
    ll = [ll[0], ll[1] + 360 * Math.round((cLng - ll[1]) / 360)];
    santa.setLatLng(ll);
    // house arrival celebration
    if (state.prevT !== null) {
      D.houses.forEach(function (h) { if (state.prevT < h.t && t >= h.t && t - state.prevT < 0.6) celebrate(h); });
      nodes.forEach(function (n, i) { if (n.pass && state.prevT < passT(i) && t >= passT(i) && t - state.prevT < 0.6) banner(n.pass.note); });
    }
    state.prevT = t;
    updateVisited();
    // 4 Hz HUD, 1 Hz popup/list
    var q = Math.floor(now / 250);
    if (q !== state.lastHud) { state.lastHud = q; updateHud(p, t); }
    var s = Math.floor(now / 1000);
    if (s !== lastSec) {
      lastSec = s; updateHouseList();
      if (state.openHouse) updateHousePopup(state.openHouse);
      if (state.night && s % 20 === 0) updateNight();
    }
    if (state.mode === 'replay') $('#rpFill').style.width = (100 * (t - state.rStart) / (state.rEnd - state.rStart)) + '%';
    // snow sparkle trail
    if (p.moving && !reducedMotion() && now - state.lastFlake > (state.mode === 'replay' ? 110 : 450) && !document.hidden) {
      state.lastFlake = now; spawnFlake(ll);
    }
  }
  function reducedMotion() { return state.a11y || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
  function spawnFlake(ll) {
    var m = L.marker([ll[0] + (Math.random() - 0.5) * 1.5, ll[1] + (Math.random() - 0.5) * 1.5], {
      icon: L.divIcon({ className: '', html: '<div class="flake">❄</div>', iconSize: [16, 16], iconAnchor: [8, 8] }), interactive: false, keyboard: false, zIndexOffset: 100
    }).addTo(map);
    setTimeout(function () { map.removeLayer(m); }, 2500);
  }

  /* ------------------------------------------------------------------ */
  /* Night overlay                                                       */
  /* ------------------------------------------------------------------ */
  function updateNight() {
    var ms = tMs(state.t), d = new Date(ms);
    var start = Date.UTC(d.getUTCFullYear(), 0, 0), day = (ms - start) / 86400000;
    var decl = -23.44 * Math.cos(2 * Math.PI / 365 * (day + 10)) * RAD;
    if (Math.abs(decl) < 0.01) decl = 0.01;
    var utcH = (ms % 86400000) / HR;
    var sunLon = (12 - utcH) * 15;
    var pts = [];
    for (var lo = -540; lo <= 540; lo += 3) {
      var H = (lo - sunLon) * RAD;
      pts.push([Math.atan(-Math.cos(H) / Math.tan(decl)) / RAD, lo]);
    }
    var pole = decl < 0 ? 85 : -85;
    pts.push([pole, 540], [pole, -540]);
    nightPoly.setLatLngs(pts);
  }

  /* ------------------------------------------------------------------ */
  /* Celebration, banner, confetti, sound                                */
  /* ------------------------------------------------------------------ */
  var bannerTimer;
  function banner(text) {
    var b = $('#banner'); b.textContent = text; b.classList.add('show');
    clearTimeout(bannerTimer); bannerTimer = setTimeout(function () { b.classList.remove('show'); }, 5000);
  }
  function celebrate(h) {
    banner('🎅 Santa just visited ' + h.name + '! 🎁');
    burst();
    if (state.sound) ding();
  }
  var cv = $('#confetti'), cx = cv.getContext('2d'), parts = [], confettiOn = false;
  function sizeCanvas() { cv.width = window.innerWidth; cv.height = window.innerHeight; }
  sizeCanvas();
  function burst() {
    if (reducedMotion()) return;
    var W = cv.width, H = cv.height, cols = ['#e03131', '#2f9e44', '#ffd43b', '#1c7ed6', '#fff', '#f783ac'];
    for (var i = 0; i < 150; i++) {
      parts.push({ x: W / 2 + (Math.random() - 0.5) * W * 0.3, y: H * 0.35, vx: (Math.random() - 0.5) * 12, vy: -Math.random() * 12 - 3, s: 5 + Math.random() * 6, c: cols[i % cols.length], r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, life: 150 + Math.random() * 60 });
    }
    if (!confettiOn) { confettiOn = true; requestAnimationFrame(confettiLoop); }
  }
  function confettiLoop() {
    cx.clearRect(0, 0, cv.width, cv.height);
    parts = parts.filter(function (p) { return p.life > 0; });
    parts.forEach(function (p) {
      p.vy += 0.25; p.x += p.vx; p.y += p.vy; p.r += p.vr; p.life--;
      cx.save(); cx.translate(p.x, p.y); cx.rotate(p.r); cx.fillStyle = p.c; cx.globalAlpha = Math.min(1, p.life / 40); cx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); cx.restore();
    });
    if (parts.length) requestAnimationFrame(confettiLoop); else { confettiOn = false; cx.clearRect(0, 0, cv.width, cv.height); }
  }

  var audio = null, bellTimer = null;
  function tone(freq, when, len, vol) {
    var o = audio.createOscillator(), g = audio.createGain(), now = audio.currentTime + when;
    o.type = 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(vol, now + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, now + len);
    o.connect(g); g.connect(audio.destination); o.start(now); o.stop(now + len + 0.05);
  }
  function jingle() { if (!audio) return; [1568, 2093, 1760, 2349, 2093].forEach(function (f, i) { tone(f, [0, 0.12, 0.24, 0.55, 0.67][i], 0.5, 0.08); }); }
  function ding() { if (!audio) return; [880, 1175, 1568].forEach(function (f, i) { tone(f, i * 0.12, 0.5, 0.15); }); }
  function setSound(on) {
    state.sound = on; setPressed('sound', on);
    if (on) {
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      audio = audio || new AC(); if (audio.resume) audio.resume();
      jingle(); bellTimer = setInterval(function () { if (state.p && state.p.moving) jingle(); }, 2600);
    } else { clearInterval(bellTimer); }
  }

  /* ------------------------------------------------------------------ */
  /* Controls                                                            */
  /* ------------------------------------------------------------------ */
  function setPressed(act, on) { document.querySelectorAll('[data-act="' + act + '"]').forEach(function (b) { if (b.hasAttribute('aria-pressed')) b.setAttribute('aria-pressed', String(!!on)); }); }
  function setFollow(on) {
    state.follow = on; setPressed('follow', on);
    if (on) { state.lastLat = 1e9; render(performance.now()); }
  }
  function setNight(on) {
    state.night = on; setPressed('night', on);
    if (on) { updateNight(); nightPoly.addTo(map); nightPoly.bringToBack(); } else map.removeLayer(nightPoly);
  }
  function setA11y(on) {
    state.a11y = on; document.body.classList.toggle('a11y', on); document.documentElement.classList.toggle('a11y-root', on); setPressed('a11y', on);
    try { localStorage.setItem('santa-a11y', on ? '1' : '0'); } catch (e) { /* ignore */ }
    if (on && state.night) setNight(false);
    setTimeout(function () { map.invalidateSize(); }, 50);
  }
  // One tap hides or shows every feature button. Whatever is switched on stays on.
  // During a replay the same button opens and closes the slim view (`body.slim`), which also tucks away
  // the title and stats. That choice lasts for the replay only and is not remembered.
  function setButtons(show) {
    var b = $('#btnToggle'), label = show ? 'Hide buttons' : 'Show buttons';
    var replaying = state.mode === 'replay';
    if (replaying) label = show ? 'Hide buttons and stats' : 'Show buttons and stats';
    document.body.classList.toggle('btns-hidden', !show);
    document.body.classList.toggle('replaying', replaying);
    document.body.classList.toggle('slim', replaying && !show);
    b.setAttribute('aria-expanded', String(show)); b.setAttribute('aria-label', label); b.title = label;
    $('.ic', b).textContent = show ? '✕' : '☰'; $('.t', b).textContent = show ? 'Hide' : 'Show';
    if (replaying) return;
    state.buttons = show;
    try { localStorage.setItem('santa-buttons', show ? '1' : '0'); } catch (e) { /* ignore */ }
  }
  var wakeLock = null;
  function requestWake() { try { if ('wakeLock' in navigator) navigator.wakeLock.request('screen').then(function (w) { wakeLock = w; }).catch(function () {}); } catch (e) { /* ignore */ } }
  document.addEventListener('visibilitychange', function () { if (!document.hidden && (state.tv || state.mode === 'replay')) requestWake(); });
  function setTV(on) {
    state.tv = on; document.body.classList.toggle('tv', on); document.documentElement.classList.toggle('tv-root', on); setPressed('tv', on);
    if (on) {
      state.followZoom = 3.5; setFollow(true); requestWake();
      try {
        var r = document.documentElement.requestFullscreen && document.documentElement.requestFullscreen();
        if (r && r.then) r.then(function () { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(function () {}); }).catch(function () {});
      } catch (e) { /* ignore */ }
    } else {
      state.followZoom = 4; setFollow(false);
      try { if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen(); } catch (e) { /* ignore */ }
      fitWorld();
    }
    setTimeout(function () { map.invalidateSize(); sizeCanvas(); }, 100);
  }

  // Replay
  function startReplay(seconds) {
    state.mode = 'replay'; state.paused = false; state.rSeconds = seconds || 45; state.prevT = null;
    state.rStart = T_LAUNCH - 0.25; state.rEnd = T_HOME + 0.3; state.t = state.rStart;
    state.camZ = 3.25; state.replayCam = true; state.speedMul = 1;
    $('#rpSlow').setAttribute('aria-pressed', 'false'); $('#rpFast').setAttribute('aria-pressed', 'false');
    $('#rpPause').textContent = '⏸️'; $('#replayBar').hidden = false; $('#tmBar').hidden = true; setPressed('time', false);
    closeModal(); $('#cta').hidden = true;
    setButtons(false);
    setFollow(true);
    requestWake();
  }
  function setReplaySpeed(mul) {
    state.speedMul = state.speedMul === mul ? 1 : mul;
    $('#rpSlow').setAttribute('aria-pressed', String(state.speedMul < 1)); $('#rpFast').setAttribute('aria-pressed', String(state.speedMul > 1));
  }
  function exitReplay() {
    state.mode = 'live'; state.paused = false; state.prevT = null; $('#replayBar').hidden = true; closeModal();
    state.replayCam = false;
    setButtons(state.buttons);
    var lt = liveT();
    if (lt > T_LAUNCH && lt < T_HOME) setFollow(true); else if (!state.tv) { setFollow(false); fitWorld(); }
    state.lastVisited = -1;
  }
  function finishReplay() { $('#rpPause').textContent = '🔁'; showRecap(true); }

  // Recap
  function recapHtml(replayJustEnded) {
    var rows = housesByTime.map(function (h) { return '<li><span>' + iconHtml(h) + ' ' + esc(h.name) + '</span><b>' + esc(fmt(tMs(h.t), h.tz, clockOpts)) + '</b></li>'; }).join('');
    return '<h2 id="mTitle">🎅 Santa\'s ' + D.year + ' Delivery</h2>' +
      '<p class="sub">' + (replayJustEnded ? 'That was the whole trip!' : 'Here is how Santa\'s trip went.') + '</p>' +
      '<div class="grid"><div><b>' + nf.format(Math.round(TOTAL_KM * KM_TO_MI)) + '</b><span>Miles flown</span></div>' +
      '<div><b>' + nf.format(TOTAL_PRESENTS) + '</b><span>Presents</span></div>' +
      '<div><b>' + STOP_COUNT + '</b><span>Stops</span></div>' +
      '<div><b>' + Math.round(T_LAST - T_FIRST) + ' hours</b><span>Time on the job</span></div></div>' +
      '<h3>Family visits (local time)</h3><ul>' + rows + '</ul>' +
      '<div class="row"><button class="btn" data-act="replay">▶️ Watch again</button><button class="btn alt" data-act="share">🔗 Share replay</button><button class="btn alt" data-act="close">Close</button></div>';
  }
  function showRecap(replayJustEnded) {
    var m = $('#modal'); $('#modalCard').innerHTML = recapHtml(replayJustEnded); m.hidden = false;
    var b = $('#modalCard .btn'); if (b) b.focus({ preventScroll: true }); $('#modalCard').scrollTop = 0;
  }
  function closeModal() { $('#modal').hidden = true; }
  function shareUrl() { return location.origin + location.pathname + '?replay=1'; }
  function share() {
    var url = shareUrl(), text = "Watch Santa's whole trip around the world!";
    if (navigator.share) { navigator.share({ title: 'Santa Tracker', text: text, url: url }).catch(function () {}); return; }
    if (navigator.clipboard) navigator.clipboard.writeText(url).then(function () { banner('🔗 Replay link copied!'); }, function () { prompt('Copy this link:', url); });
    else prompt('Copy this link:', url);
  }

  // Time machine
  function setTimeMachine(on) {
    setPressed('time', on); $('#tmBar').hidden = !on;
    if (on) {
      var tm = $('#tm'); tm.min = T_LAUNCH - 2; tm.max = T_HOME + 2; tm.value = state.t;
      state.mode = 'scrub'; state.prevT = null; $('#replayBar').hidden = true; tmUpdate();
    } else { state.mode = 'live'; state.prevT = null; }
    setButtons(state.buttons);
  }
  function tmUpdate() { state.t = parseFloat($('#tm').value); $('#tmText').textContent = fmt(tMs(state.t), undefined, dayOpts); }
  $('#tm').addEventListener('input', tmUpdate);
  $('#tmLive').addEventListener('click', function () { setTimeMachine(false); });

  // Button wiring
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]'); if (!b) return;
    var a = b.getAttribute('data-act');
    if (a === 'replay') startReplay(45);
    else if (a === 'follow') setFollow(!state.follow);
    else if (a === 'houses') { var pnl = $('#housesPanel'); pnl.hidden = !pnl.hidden; setPressed('houses', !pnl.hidden); }
    else if (a === 'night') setNight(!state.night);
    else if (a === 'sound') setSound(!state.sound);
    else if (a === 'a11y') setA11y(!state.a11y);
    else if (a === 'tv') setTV(!state.tv);
    else if (a === 'time') setTimeMachine($('#tmBar').hidden);
    else if (a === 'buttons') setButtons(document.body.classList.contains('btns-hidden'));
    else if (a === 'recap') showRecap(false);
    else if (a === 'share') share();
    else if (a === 'close') closeModal();
  });
  $('#rpPause').addEventListener('click', function () {
    if (state.t >= state.rEnd) { startReplay(state.rSeconds); return; }
    state.paused = !state.paused; this.textContent = state.paused ? '▶️' : '⏸️';
  });
  $('#rpSlow').addEventListener('click', function () { setReplaySpeed(0.6); });
  $('#rpFast').addEventListener('click', function () { setReplaySpeed(1.7); });
  $('#rpExit').addEventListener('click', exitReplay);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeModal(); });
  $('#modal').addEventListener('click', function (e) { if (e.target === this) closeModal(); });
  window.addEventListener('resize', function () { sizeCanvas(); map.invalidateSize(); var z = map.getBoundsZoom(WORLD, true); map.setMinZoom(z); });

  /* ------------------------------------------------------------------ */
  /* Start                                                               */
  /* ------------------------------------------------------------------ */
  state.t = liveT();
  var storedA11y = false; try { storedA11y = localStorage.getItem('santa-a11y') === '1'; } catch (e) { /* ignore */ }
  if (params.get('a11y') === '1' || storedA11y) setA11y(true);
  var storedButtons = null; try { storedButtons = localStorage.getItem('santa-buttons'); } catch (e) { /* ignore */ }
  setButtons(storedButtons !== '0');
  if (params.get('tv') === '1') setTV(true);
  if (params.get('t') !== null && !isNaN(parseFloat(params.get('t')))) {
    state.mode = 'scrub'; state.t = parseFloat(params.get('t')); setTimeMachine(true); $('#tm').value = state.t; tmUpdate();
  }
  if (params.get('replay') === '1') setTimeout(function () { startReplay(45); }, 700);
  // On a phone or in TV mode, follow Santa by default while he is out delivering.
  if (!state.tv && state.mode === 'live' && state.t > T_LAUNCH && state.t < T_HOME) setFollow(true);
  requestAnimationFrame(frame);

  // Debug handle (handy for testing in the console)
  window.__santa = { nodes: nodes, houses: D.houses, posAt: posAt, state: state };
})();
