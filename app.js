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

  /* ---------- Welcome / setup screen ---------- */
  function showView() {
    setupEl.hidden = state.setup;
    playEl.hidden = !state.setup;
    if (!state.setup) setupGo.textContent = 'เริ่มผจญภัยเลย!';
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
