/* ตามล่า 3 ฐาน! — app logic */
(function () {
  'use strict';

  var BASES = [
    {
      place: 'อนุสาวรีย์พ่อขุนรามคำแหง', short: 'พ่อขุนรามฯ',
      game: 'เกมถ่ายรูปเช็กอิน',
      color: 'var(--pink)', icon: 'i-camera',
      lat: 17.0199519, lng: 99.7046818, pid: 'ChIJHWNt4jZY3jARBFRExMqmqLo',
      left: 76, top: 9
    },
    {
      place: 'วัดมหาธาตุ', short: 'วัดมหาธาตุ',
      game: 'เกมซ่อนของ',
      color: 'var(--orange)', icon: 'i-search',
      lat: 17.0168768, lng: 99.7036978, pid: 'ChIJrZB6nDZY3jARBA19KxN4GGY',
      left: 57.5, top: 82
    },
    {
      place: 'วัดสระศรี (เกาะกลางสระ)', short: 'วัดสระศรี',
      game: 'เกมตอบคำถาม',
      color: 'var(--purple)', icon: 'i-question',
      lat: 17.0197252, lng: 99.7014273, pid: 'ChIJAb-nLDZY3jARLNc-K5LZKSo',
      left: 15.5, top: 10
    }
  ];

  // Walking paths between bases (from OpenStreetMap foot routing), as [lat, lng].
  // LEGS[k] goes from base k+1 to the next base (base 3 wraps to base 1).
  var LEGS = [
    /* 1 to 2, 478 m */ [[17.0199519,99.7046818],[17.019643,99.704773],[17.019662,99.704843],[17.018828,99.704961],[17.018845,99.704825],[17.018411,99.704901],[17.018063,99.703434],[17.017981,99.703452],[17.017861,99.703478],[17.017845,99.703481],[17.01751,99.703562],[17.017528,99.703643],[17.017407,99.703672],[17.017317,99.703693],[17.017246,99.70371],[17.017206,99.703687],[17.017122,99.703695],[17.017098,99.703719],[17.017014,99.703726],[17.017024,99.703797],[17.016895,99.703818],[17.0168768,99.7036978]],
    /* 2 to 3, 588 m */ [[17.0168768,99.7036978],[17.016895,99.703818],[17.017024,99.703797],[17.017014,99.703726],[17.017098,99.703719],[17.017122,99.703695],[17.017206,99.703687],[17.017246,99.70371],[17.017317,99.703693],[17.017407,99.703672],[17.017528,99.703643],[17.01751,99.703562],[17.017845,99.703481],[17.017861,99.703478],[17.017981,99.703452],[17.018063,99.703434],[17.017824,99.702427],[17.018174,99.702395],[17.018163,99.702085],[17.018731,99.701962],[17.018859,99.701891],[17.018947,99.701824],[17.018984,99.701727],[17.018911,99.701489],[17.018967,99.701479],[17.019332,99.701424],[17.0194,99.701414],[17.019334,99.701172],[17.019702,99.701139],[17.0197252,99.7014273]],
    /* 3 to 1, 588 m */ [[17.0197252,99.7014273],[17.019702,99.701139],[17.019334,99.701172],[17.0194,99.701414],[17.019332,99.701424],[17.018967,99.701479],[17.018911,99.701489],[17.018984,99.701727],[17.018947,99.701824],[17.018859,99.701891],[17.018731,99.701962],[17.018806,99.702442],[17.018944,99.703097],[17.019013,99.70356],[17.018983,99.704],[17.018867,99.704683],[17.019637,99.704587],[17.019628,99.704717],[17.019643,99.704773],[17.0199519,99.7046818]]
  ];

  // Full walking route through all 3 bases in the group's order
  function routeUrl(o) {
    var a = BASES[o[0]], b = BASES[o[1]], c = BASES[o[2]];
    return 'https://www.google.com/maps/dir/?api=1' +
      '&origin=' + a.lat + ',' + a.lng + '&origin_place_id=' + encodeURIComponent(a.pid) +
      '&waypoints=' + b.lat + ',' + b.lng + '&waypoint_place_ids=' + encodeURIComponent(b.pid) +
      '&destination=' + c.lat + ',' + c.lng + '&destination_place_id=' + encodeURIComponent(c.pid) +
      '&travelmode=walking';
  }

  function navUrl(b) {
    return 'https://www.google.com/maps/dir/?api=1&destination=' + b.lat + ',' + b.lng +
      '&destination_place_id=' + encodeURIComponent(b.pid) + '&travelmode=walking';
  }

  // A base's own page in Google Maps (photos, details)
  function placeUrl(b) {
    return 'https://www.google.com/maps/search/?api=1&query=' + b.lat + ',' + b.lng +
      '&query_place_id=' + encodeURIComponent(b.pid);
  }

  function icon(id, size) {
    size = size || 26;
    return '<svg width="' + size + '" height="' + size + '" aria-hidden="true" focusable="false"><use href="#' + id + '"/></svg>';
  }

  function reducedMotion() {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  /* ---------- State + storage ---------- */
  var KEY = 'sukhothai-3bases-v1';

  function defaults() {
    return { name: '', start: null, setup: false };
  }

  function clean(s) {
    s = s || {};
    return {
      name: typeof s.name === 'string' ? s.name.slice(0, 20) : '',
      start: [0, 1, 2].indexOf(s.start) >= 0 ? s.start : null,
      // Saves from before the welcome screen existed count as set up if they have a name
      setup: !!s.setup || (typeof s.name === 'string' && s.name.trim() !== '' && [0, 1, 2].indexOf(s.start) >= 0)
    };
  }

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      return raw ? clean(JSON.parse(raw)) : defaults();
    } catch (e) {
      return defaults();
    }
  }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* storage unavailable */ }
  }

  var state = load();

  // Visiting order: start at the chosen base, then wrap around (e.g. 2 → 3 → 1)
  function order() {
    var s = state.start == null ? 0 : state.start;
    return [s, (s + 1) % 3, (s + 2) % 3];
  }

  /* ---------- Elements ---------- */
  var $ = function (id) { return document.getElementById(id); };
  var mapEl = $('map'), basesEl = $('bases');
  var nameInput = $('nickname');
  var sheet = $('sheet'), sheetContent = $('sheetContent');
  var routeBtn = $('routeBtn'), routeLabel = $('routeLabel');
  var startOptsEl = $('startOpts'), startNote = $('startNote');
  var setupEl = $('setup'), playEl = $('play'), setupError = $('setupError'), setupGo = $('setupGo');
  var teamName = $('teamName'), teamRoute = $('teamRoute');
  var liveMapEl = $('liveMap'), locateBtn = $('locateBtn'), gmapsBtn = $('gmapsBtn'), mapStatus = $('mapStatus');

  /* ---------- Build pins, cards and start options once ---------- */
  var pins = [], cards = [], startBtns = [];

  BASES.forEach(function (b, i) {
    var pin = document.createElement('button');
    pin.type = 'button';
    pin.className = 'pin';
    pin.style.left = b.left + '%';
    pin.style.top = b.top + '%';
    pin.style.setProperty('--c', b.color);
    pin.setAttribute('aria-label', 'ฐาน ' + (i + 1) + ' ' + b.place + ' · ' + b.game);
    pin.innerHTML = '<span class="pin-dot" aria-hidden="true"><span class="pin-num">' + (i + 1) + '</span></span>';
    pin.addEventListener('click', function () { openSheet(i); });
    mapEl.appendChild(pin);
    pins.push(pin);

    var li = document.createElement('li');
    var card = document.createElement('button');
    card.type = 'button';
    card.className = 'base-card';
    card.innerHTML =
      '<span class="chip" style="--c:' + b.color + '">' + icon(b.icon, 28) + '</span>' +
      '<span class="base-text">' +
        '<span class="base-game">' + b.game + '</span>' +
        '<span class="base-place">ฐาน ' + (i + 1) + ' · ' + b.place + '</span>' +
      '</span>' +
      '<span class="pill"></span>';
    card.addEventListener('click', function () { openSheet(i); });
    li.appendChild(card);
    basesEl.appendChild(li);
    cards.push(card);

    var opt = document.createElement('button');
    opt.type = 'button';
    opt.className = 'start-opt';
    opt.style.setProperty('--c', b.color);
    opt.innerHTML = '<span class="n">' + (i + 1) + '</span>ฐาน ' + (i + 1) + '<small>' + b.short + '</small>';
    opt.setAttribute('aria-label', 'เริ่มที่ฐาน ' + (i + 1) + ' ' + b.place);
    opt.addEventListener('click', function () {
      if (state.start === i) return;
      state.start = i;
      save();
      setupError.textContent = '';
      render();
    });
    startOptsEl.appendChild(opt);
    startBtns.push(opt);
  });

  var shownOrder = '';

  /* ---------- Render ---------- */
  function render() {
    var o = order();
    var seq = o.map(function (i) { return i + 1; }).join(' → ');

    startBtns.forEach(function (btn, i) { btn.setAttribute('aria-pressed', String(i === state.start)); });
    startNote.textContent = state.start == null
      ? 'ถามพี่ ๆ ได้ว่ากลุ่มเราเริ่มที่ฐานไหน'
      : 'ลำดับการเดินของกลุ่มเรา: ฐาน ' + seq;

    teamRoute.innerHTML = 'เริ่มที่ฐาน ' + (o[0] + 1) + ' · <span class="nw">เดิน ' + seq + '</span>';
    routeBtn.href = routeUrl(o);
    gmapsBtn.href = routeUrl(o);
    drawRoute();
    routeLabel.textContent = 'ดูเส้นทางรวม ' + seq + ' ใน Google Maps';

    // Cards follow the group's walking order, each labelled with its step
    o.forEach(function (i, k) { cards[i].querySelector('.pill').textContent = 'ลำดับที่ ' + (k + 1); });
    if (shownOrder !== seq) {
      shownOrder = seq;
      o.forEach(function (i) { basesEl.appendChild(cards[i].parentNode); });
    }
    renderName();
  }

  function renderName() {
    var n = state.name.trim();
    teamName.textContent = n ? 'น้อง' + n : 'น้อง ๆ';
  }

  /* ---------- Nickname ---------- */
  nameInput.addEventListener('input', function () {
    state.name = nameInput.value.slice(0, 20);
    save();
    renderName();
    if (nameInput.value.trim()) setupError.textContent = '';
  });

  /* ---------- Live map (Leaflet + OpenStreetMap) ---------- */
  var map = null, routeLayer = null, meDot = null, meRing = null, watchId = null, liveFailed = false;
  var baseBounds = null;

  function setStatus(msg) { mapStatus.textContent = msg || ''; }

  // Switch back to the picture map (no internet, or the map library didn't load)
  function usePictureMap(msg) {
    liveFailed = true;
    stopLocating();
    liveMapEl.hidden = true;
    mapEl.hidden = false;
    locateBtn.hidden = true;
    if (msg) setStatus(msg);
  }

  function drawRoute() {
    if (!map) return;
    var o = order();
    var path = LEGS[o[0]].concat(LEGS[o[1]].slice(1));
    routeLayer.clearLayers();
    L.polyline(path, { color: '#fff', weight: 10, opacity: .9, lineCap: 'round', lineJoin: 'round', interactive: false }).addTo(routeLayer);
    L.polyline(path, { color: '#4F8CF7', weight: 6, lineCap: 'round', lineJoin: 'round', interactive: false }).addTo(routeLayer);
  }

  // Build the map the first time the game screen is shown (it needs a visible size)
  function ensureMap() {
    if (liveFailed) return;
    if (map) { map.invalidateSize(); return; }
    if (typeof L === 'undefined' || navigator.onLine === false) {
      usePictureMap();
      return;
    }

    liveMapEl.hidden = false;
    mapEl.hidden = true;
    locateBtn.hidden = false;

    map = L.map(liveMapEl, { zoomControl: false, maxZoom: 20, minZoom: 13 });
    baseBounds = L.latLngBounds(BASES.map(function (b) { return [b.lat, b.lng]; }));
    fitBases(); // the map needs a view before any route or pin can be drawn

    var street = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxNativeZoom: 19, maxZoom: 20,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    });
    var satellite = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
      maxNativeZoom: 19, maxZoom: 20,
      attribution: 'ภาพดาวเทียม &copy; Esri, Maxar, Earthstar Geographics'
    });
    street.addTo(map);

    // If no map tiles arrive at all, fall back to the picture map
    var tilesLoaded = false;
    street.on('tileload', function () { tilesLoaded = true; });
    satellite.on('tileload', function () { tilesLoaded = true; });
    setTimeout(function () {
      if (!tilesLoaded) usePictureMap('โหลดแผนที่ออนไลน์ไม่ได้ เลยแสดงแผนที่แบบภาพแทนนะ');
    }, 12000);

    L.control.zoom({ position: 'topleft', zoomInTitle: 'ซูมเข้า', zoomOutTitle: 'ซูมออก' }).addTo(map);

    // "Show all 3 bases" button under the zoom buttons
    var FitControl = L.Control.extend({
      options: { position: 'topleft' },
      onAdd: function () {
        var box = L.DomUtil.create('div', 'leaflet-bar');
        box.innerHTML = '<button type="button" aria-label="ดูทั้ง 3 ฐาน" title="ดูทั้ง 3 ฐาน">' + icon('i-fit', 22) + '</button>';
        L.DomEvent.disableClickPropagation(box);
        box.firstChild.addEventListener('click', fitBases);
        return box;
      }
    });
    new FitControl().addTo(map);

    // Map / satellite switch
    var LayerControl = L.Control.extend({
      options: { position: 'topright' },
      onAdd: function () {
        var box = L.DomUtil.create('div', 'layer-switch');
        box.setAttribute('role', 'group');
        box.setAttribute('aria-label', 'รูปแบบแผนที่');
        box.innerHTML = '<button type="button" data-layer="street" aria-pressed="true">แผนที่</button>' +
          '<button type="button" data-layer="satellite" aria-pressed="false">ดาวเทียม</button>';
        L.DomEvent.disableClickPropagation(box);
        box.addEventListener('click', function (e) {
          var btn = e.target.closest('button');
          if (!btn) return;
          var sat = btn.getAttribute('data-layer') === 'satellite';
          if (sat === map.hasLayer(satellite)) return;
          map.removeLayer(sat ? street : satellite);
          (sat ? satellite : street).addTo(map);
          box.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === btn)); });
        });
        return box;
      }
    });
    new LayerControl().addTo(map);

    routeLayer = L.layerGroup().addTo(map);
    drawRoute();

    BASES.forEach(function (b, i) {
      var marker = L.marker([b.lat, b.lng], {
        icon: L.divIcon({
          className: 'lpin',
          html: '<span class="pin-dot" style="--c:' + b.color + '"><span class="pin-num">' + (i + 1) + '</span></span>',
          iconSize: [48, 48], iconAnchor: [24, 24]
        }),
        keyboard: true,
        riseOnHover: true
      }).addTo(map);
      marker.bindTooltip(b.short, { permanent: true, direction: 'bottom', offset: [0, 16], className: 'pin-label', interactive: false });
      marker.on('click', function () { openSheet(i); });
      var el = marker.getElement();
      el.setAttribute('role', 'button');
      el.setAttribute('aria-label', 'ฐาน ' + (i + 1) + ' ' + b.place + ' · ' + b.game);
    });
  }

  function fitBases() {
    if (map) map.fitBounds(baseBounds, { padding: [56, 56], maxZoom: 18 });
  }

  /* ---------- "Where am I" (GPS) ---------- */
  function stopLocating() {
    if (watchId !== null && navigator.geolocation) navigator.geolocation.clearWatch(watchId);
    watchId = null;
    locateBtn.removeAttribute('aria-busy');
  }

  locateBtn.addEventListener('click', function () {
    if (!map) return;
    if (!navigator.geolocation) {
      setStatus('มือถือเครื่องนี้หาตำแหน่งไม่ได้');
      return;
    }
    // Already tracking: just bring the blue dot back into view
    if (watchId !== null && meDot) {
      map.setView(meDot.getLatLng(), Math.max(map.getZoom(), 17));
      return;
    }
    var first = true;
    locateBtn.setAttribute('aria-busy', 'true');
    setStatus('กำลังหาตำแหน่งของเรา…');
    watchId = navigator.geolocation.watchPosition(function (pos) {
      var ll = L.latLng(pos.coords.latitude, pos.coords.longitude);
      var acc = Math.min(pos.coords.accuracy || 0, 300);
      if (!meDot) {
        meRing = L.circle(ll, { radius: acc, color: '#4F8CF7', weight: 1, fillColor: '#4F8CF7', fillOpacity: .12, interactive: false }).addTo(map);
        meDot = L.circleMarker(ll, { radius: 9, color: '#fff', weight: 3, fillColor: '#2F6FE0', fillOpacity: 1, interactive: false }).addTo(map);
      } else {
        meDot.setLatLng(ll);
        meRing.setLatLng(ll).setRadius(acc);
      }
      if (first) {
        first = false;
        locateBtn.removeAttribute('aria-busy');
        var far = map.distance(ll, baseBounds.getCenter());
        if (far > 3000) {
          setStatus('ตอนนี้ยังอยู่ไกลจากอุทยาน ประมาณ ' + (far / 1000).toFixed(1) + ' กม.');
          map.fitBounds(baseBounds.extend(ll), { padding: [40, 40] });
          baseBounds = L.latLngBounds(BASES.map(function (b) { return [b.lat, b.lng]; }));
        } else {
          setStatus('จุดสีฟ้าคือตำแหน่งของเรา');
          map.setView(ll, Math.max(map.getZoom(), 17));
        }
      }
    }, function (err) {
      stopLocating();
      setStatus(err.code === 1
        ? 'ยังไม่ได้อนุญาตให้ใช้ตำแหน่ง ลองกดอนุญาตในการตั้งค่าของเบราว์เซอร์นะ'
        : 'หาตำแหน่งไม่เจอ ลองกดใหม่อีกครั้งนะ');
    }, { enableHighAccuracy: true, maximumAge: 10000, timeout: 20000 });
  });

  /* ---------- Welcome / setup screen ---------- */
  function showView() {
    setupEl.hidden = state.setup;
    playEl.hidden = !state.setup;
    if (!state.setup) setupGo.textContent = 'เริ่มผจญภัยเลย!';
    if (state.setup) ensureMap();
  }

  function openSetup() {
    setupEl.hidden = false;
    playEl.hidden = true;
    setupGo.textContent = 'บันทึก แล้วเล่นต่อ';
    setupError.textContent = '';
    window.scrollTo(0, 0);
    nameInput.focus({ preventScroll: true });
  }

  setupEl.addEventListener('submit', function (e) {
    e.preventDefault();
    var n = nameInput.value.trim();
    if (!n) {
      setupError.textContent = 'อย่าลืมกรอกชื่อเล่นนะ';
      nameInput.focus();
      return;
    }
    if (state.start == null) {
      setupError.textContent = 'เลือกฐานที่กลุ่มเราเริ่มก่อนนะ';
      startBtns[0].focus();
      return;
    }
    state.name = n.slice(0, 20);
    nameInput.value = state.name;
    state.setup = true;
    save();
    render();
    showView();
    window.scrollTo(0, 0);
    teamName.focus({ preventScroll: true });
  });

  $('editSetup').addEventListener('click', openSetup);

  /* ---------- Bottom sheet ---------- */
  var closing = false;

  function renderSheet(i) {
    var b = BASES[i];
    sheetContent.innerHTML =
      '<div class="sheet-head">' +
        '<span class="chip" style="--c:' + b.color + '">' + icon(b.icon, 34) + '</span>' +
        '<div><p class="sheet-eyebrow">ฐาน ' + (i + 1) + ' · ' + b.place + '</p>' +
        '<h2 id="sheetTitle">' + b.game + '</h2></div>' +
      '</div>' +
      '<div class="actions">' +
        '<a class="btn btn-blue" href="' + navUrl(b) + '" target="_blank" rel="noopener">' + icon('i-nav', 24) +
          '<span>นำทางไปฐานนี้<span class="vh"> (เปิด Google Maps ในแท็บใหม่)</span></span></a>' +
        '<a class="btn btn-outline" href="' + placeUrl(b) + '" target="_blank" rel="noopener">' + icon('i-map', 24) +
          '<span>ดูฐานนี้ใน Google Maps<span class="vh"> (เปิดในแท็บใหม่)</span></span></a>' +
      '</div>';
  }

  function openSheet(i) {
    if (sheet.open) return;
    renderSheet(i);
    sheet.classList.remove('closing');
    sheet.showModal();
    sheet.querySelector('.sheet-body').scrollTop = 0;
  }

  function closeSheet() {
    if (!sheet.open || closing) return;
    if (reducedMotion()) { sheet.close(); return; }
    closing = true;
    sheet.classList.add('closing');
    setTimeout(function () {
      if (sheet.open) sheet.close();
    }, 240);
  }

  sheet.addEventListener('close', function () {
    closing = false;
    sheet.classList.remove('closing');
  });

  sheet.addEventListener('cancel', function (e) {
    e.preventDefault();
    closeSheet();
  });

  sheet.addEventListener('click', function (e) {
    if (e.target === sheet) closeSheet(); // tap on backdrop
  });

  $('sheetClose').addEventListener('click', closeSheet);

  /* ---------- Boot ---------- */
  /* Keep the group's setup when the page is reloaded by a new version (also covers browsers without localStorage) */
  function start(data) {
    if (data && data.s) { state = clean(data.s); save(); }
    nameInput.value = state.name;
    render();
    showView();
  }
  var hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) hot.snapshot(function () { return { s: state }; });
  if (hot && hot.ready) hot.ready(start); else start(hot && hot.data);
})();
