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
    return { name: '', start: null, setup: false, done: [false, false, false] };
  }

  function clean(s) {
    var d = defaults();
    s = s || {};
    return {
      name: typeof s.name === 'string' ? s.name.slice(0, 20) : '',
      start: [0, 1, 2].indexOf(s.start) >= 0 ? s.start : null,
      // Saves from before the welcome screen existed count as set up if they have a name
      setup: !!s.setup || (typeof s.name === 'string' && s.name.trim() !== '' && [0, 1, 2].indexOf(s.start) >= 0),
      done: d.done.map(function (_, i) { return !!(s.done && s.done[i]); })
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
  function nextIndex() {
    var o = order();
    for (var k = 0; k < o.length; k++) if (!state.done[o[k]]) return o[k];
    return -1;
  }
  function allDone() { return nextIndex() === -1; }
  function statusOf(i) {
    if (state.done[i]) return 'done';
    return i === nextIndex() ? 'next' : 'wait';
  }
  var STATUS_TEXT = { done: 'ผ่านแล้ว', next: 'ไปต่อเลย!', wait: 'รอก่อนนะ' };

  /* ---------- Elements ---------- */
  var $ = function (id) { return document.getElementById(id); };
  var mapEl = $('map'), basesEl = $('bases'), progressEl = $('progress');
  var celebrateEl = $('celebrate'), celebNameEl = $('celebName');
  var nameInput = $('nickname');
  var sheet = $('sheet'), sheetContent = $('sheetContent');
  var toast = $('toast'), toastText = $('toastText'), toastUndo = $('toastUndo');

  var routeBtn = $('routeBtn'), routeLabel = $('routeLabel');
  var startOptsEl = $('startOpts'), startNote = $('startNote');
  var setupEl = $('setup'), playEl = $('play'), setupError = $('setupError'), setupGo = $('setupGo');
  var teamName = $('teamName'), teamRoute = $('teamRoute');

  /* ---------- Build pins + cards once ---------- */
  var pins = [], cards = [], startBtns = [];

  BASES.forEach(function (b, i) {
    var pin = document.createElement('button');
    pin.type = 'button';
    pin.className = 'pin';
    pin.style.left = b.left + '%';
    pin.style.top = b.top + '%';
    pin.style.setProperty('--c', b.color);
    pin.innerHTML =
      '<span class="pin-dot" aria-hidden="true">' +
        '<span class="pin-num">' + (i + 1) + '</span>' +
        '<span class="ico-check">' + icon('i-check', 22) + '</span>' +
        '<span class="pin-badge">' + (i + 1) + '</span>' +
      '</span>';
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

  /* ---------- Render main screen ---------- */
  function render() {
    var doneCount = 0;
    BASES.forEach(function (b, i) {
      var st = statusOf(i);
      if (st === 'done') doneCount++;

      var pin = pins[i];
      pin.classList.toggle('is-done', st === 'done');
      pin.classList.toggle('is-next', st === 'next');
      pin.setAttribute('aria-label', 'ฐาน ' + (i + 1) + ' ' + b.place + ' · ' + b.game + ' · ' + STATUS_TEXT[st]);

      var card = cards[i];
      card.classList.toggle('is-next', st === 'next');
      var pill = card.querySelector('.pill');
      pill.className = 'pill' + (st === 'wait' ? '' : ' ' + st);
      pill.innerHTML = (st === 'done' ? icon('i-check', 14) : '') + STATUS_TEXT[st];
    });
    progressEl.textContent = 'ผ่านแล้ว ' + doneCount + '/3';

    var o = order();
    var seq = o.map(function (i) { return i + 1; }).join(' → ');
    startBtns.forEach(function (btn, i) { btn.setAttribute('aria-pressed', String(i === state.start)); });
    startNote.textContent = state.start == null
      ? 'ถามพี่ ๆ ได้ว่ากลุ่มเราเริ่มที่ฐานไหน'
      : 'ลำดับการเดินของกลุ่มเรา: ฐาน ' + seq;
    teamRoute.innerHTML = 'เริ่มที่ฐาน ' + (o[0] + 1) + ' · <span class="nw">เดิน ' + seq + '</span>';
    routeBtn.href = routeUrl(o);
    routeLabel.textContent = 'ดูเส้นทางรวม ' + seq + ' ใน Google Maps';
    if (shownOrder !== seq) {
      shownOrder = seq;
      o.forEach(function (i) { basesEl.appendChild(cards[i].parentNode); });
    }
    celebrateEl.hidden = !allDone();
    renderName();
  }

  function renderName() {
    var n = state.name.trim();
    celebNameEl.textContent = n ? 'น้อง' + n : 'น้อง ๆ';
    teamName.textContent = n ? 'น้อง' + n : 'น้อง ๆ';
  }

  /* ---------- Nickname ---------- */
  nameInput.value = state.name;
  nameInput.addEventListener('input', function () {
    state.name = nameInput.value.slice(0, 20);
    save();
    renderName();
  });
  nameInput.addEventListener('input', function () {
    if (nameInput.value.trim()) setupError.textContent = '';
  });

  /* ---------- Welcome / setup screen ---------- */
  function showView() {
    setupEl.hidden = state.setup;
    playEl.hidden = !state.setup;
    if (!state.setup) setupGo.textContent = 'เริ่มผจญภัยเลย!';
  }

  function openSetup() {
    hideToast();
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
  var currentBase = -1;
  var closing = false;
  var passTimer = null;
  var pendingPass = null; // {i, completed}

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
        '<div>' +
          '<button type="button" class="btn btn-pink" id="passBtn" data-action="pass"></button>' +
          '<button type="button" class="linkish" id="undoLink" data-action="undo">กดผิด? ยกเลิกการผ่านฐานนี้</button>' +
        '</div>' +
      '</div>';
    syncPassButton();
  }

  function syncPassButton() {
    var btn = $('passBtn'), undo = $('undoLink');
    if (!btn) return;
    var done = state.done[currentBase];
    btn.classList.toggle('is-passed', done);
    btn.innerHTML = done ? 'ผ่านแล้ว ' + icon('i-check', 22) : 'ผ่านฐานนี้แล้ว';
    if (done) btn.setAttribute('aria-disabled', 'true'); else btn.removeAttribute('aria-disabled');
    undo.hidden = !done;
  }

  function openSheet(i) {
    hideToast();
    if (sheet.open) return;
    currentBase = i;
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
    clearTimeout(passTimer);
    passTimer = null;
    currentBase = -1;
    if (pendingPass) {
      var p = pendingPass;
      pendingPass = null;
      showToast(p.i);
      if (p.completed) celebrate();
    }
  });

  sheet.addEventListener('cancel', function (e) {
    e.preventDefault();
    closeSheet();
  });

  sheet.addEventListener('click', function (e) {
    if (e.target === sheet) closeSheet(); // tap on backdrop
  });

  $('sheetClose').addEventListener('click', closeSheet);

  sheetContent.addEventListener('click', function (e) {
    var el = e.target.closest('[data-action]');
    if (!el || currentBase < 0) return;
    var action = el.getAttribute('data-action');

    if (action === 'pass') {
      var i = currentBase;
      if (state.done[i] || closing) return; // already passed: do nothing
      var wasComplete = allDone();
      state.done[i] = true;
      save();
      render();
      syncPassButton();
      pendingPass = { i: i, completed: !wasComplete && allDone() };
      clearTimeout(passTimer);
      passTimer = setTimeout(closeSheet, reducedMotion() ? 400 : 750);
    }
    else if (action === 'undo') {
      undoBase(currentBase);
      syncPassButton();
      $('passBtn').focus();
    }
  });

  function undoBase(i) {
    if (i < 0 || !state.done[i]) return;
    state.done[i] = false;
    save();
    if (pendingPass && pendingPass.i === i) {
      pendingPass = null;
      clearTimeout(passTimer);
      passTimer = null;
    }
    if (toastBase === i) hideToast();
    render();
  }

  /* ---------- Toast ---------- */
  var toastTimer = null, toastBase = -1;

  function showToast(i) {
    toastBase = i;
    toastText.textContent = 'ผ่านฐาน ' + (i + 1) + ' แล้ว';
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(hideToast, 6000);
  }

  function hideToast() {
    clearTimeout(toastTimer);
    toastTimer = null;
    var hadFocus = toast.contains(document.activeElement);
    toast.hidden = true;
    toastBase = -1;
    if (hadFocus) {
      var n = nextIndex();
      (n >= 0 ? cards[n] : routeBtn).focus();
    }
  }

  toastUndo.addEventListener('click', function () {
    var i = toastBase;
    hideToast();
    undoBase(i);
    cards[i].focus();
  });

  // Keep the toast up while someone is focused on it
  toast.addEventListener('focusin', function () { clearTimeout(toastTimer); });
  toast.addEventListener('focusout', function () {
    if (!toast.hidden) toastTimer = setTimeout(hideToast, 3000);
  });

  /* ---------- Celebration ---------- */
  function celebrate() {
    celebrateEl.hidden = false;
    celebrateEl.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'center' });
    confetti();
  }

  function confetti() {
    if (reducedMotion()) return;
    var colors = ['#FF7AA2', '#2FAF86', '#FFD166', '#4F8CF7', '#A585F5', '#FF9F45'];
    var box = document.createElement('div');
    box.className = 'confetti';
    box.setAttribute('aria-hidden', 'true');
    for (var k = 0; k < 80; k++) {
      var p = document.createElement('i');
      p.style.left = (Math.random() * 100).toFixed(1) + '%';
      p.style.background = colors[k % colors.length];
      if (k % 3 === 0) { p.style.borderRadius = '50%'; }
      else { p.style.width = '8px'; p.style.height = '14px'; }
      p.style.setProperty('--d', (2.6 + Math.random() * 2).toFixed(2) + 's');
      p.style.setProperty('--delay', (Math.random() * 0.9).toFixed(2) + 's');
      p.style.setProperty('--x', Math.round(Math.random() * 140 - 70) + 'px');
      p.style.setProperty('--r', Math.round(Math.random() * 900 - 450) + 'deg');
      box.appendChild(p);
    }
    document.body.appendChild(box);
    setTimeout(function () { box.remove(); }, 5800);
  }

  render();

  /* Keep progress when the page is reloaded by a new version (also covers browsers without localStorage) */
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
