(function () {
  'use strict';

  var SWIPE_MIN = 50; // pixels to swipe before the photo changes

  var $ = function (id) { return document.getElementById(id); };
  var all = [], shown = [], activeTag = 'all';
  var lbList = [], current = 0, opener = null;
  var dlg = $('lb');

  // ---------- Load data ----------
  function getJSON(path) {
    // no-store: always take a fresh file, never an old cached one
    return fetch(path, { cache: 'no-store' }).then(function (r) {
      if (!r.ok) throw new Error(path);
      return r.json();
    });
  }

  Promise.all([getJSON('data/site.json'), getJSON('data/artworks.json')])
    .then(function (res) { fillSite(res[0]); all = res[1]; buildHero(); buildFilters(); renderGallery(); })
    .catch(function () {
      $('gallery').innerHTML = '<p class="empty">Не удалось загрузить данные. Откройте сайт через ' +
        'start.bat (Windows) или start.command (Mac/Linux), а не двойным кликом по index.html. ' +
        'Также проверьте, что в data/*.json нет опечаток.</p>';
    });

  // ---------- Site info and contacts ----------
  function fillSite(s) {
    // "title" is for the browser tab, "name" is for the page
    document.title = s.title || s.name || document.title;
    $('logo').textContent = s.name || '';
    $('name').textContent = s.name || '';
    $('tagline').textContent = s.tagline || '';
    $('contactTitle').textContent = s.contactTitle || 'Контакты';
    $('contactText').textContent = s.contactText || '';
    $('copy').textContent = '© ' + new Date().getFullYear() + ' ' + (s.name || '');
    var ul = $('contacts');
    if (s.email) addLink(ul, s.email, 'mailto:' + s.email);
    (s.links || []).forEach(function (l) { addLink(ul, l.label, l.url); });
  }
  function addLink(ul, text, href) {
    var li = document.createElement('li'), a = document.createElement('a');
    a.textContent = text; a.href = href;
    if (href.indexOf('mailto:') !== 0) { a.target = '_blank'; a.rel = 'noopener'; }
    li.appendChild(a); ul.appendChild(li);
  }

  // ---------- Hero: one featured work on the first screen ----------
  function buildHero() {
    if (!all.length) return;
    // Use the first work with "featured": true, or the first work in the list
    var f = all.filter(function (a) { return a.featured; })[0] || all[0];
    var btn = $('heroArt'), img = $('heroImg');
    img.alt = f.title || '';
    if (f.width && f.height) { img.width = f.width; img.height = f.height; }
    img.onload = function () { btn.hidden = false; };
    img.onerror = function () { btn.hidden = true; };
    img.src = f.thumbnail || f.image;
    $('heroCap').textContent = [f.title, f.year].filter(Boolean).join(', ');
    btn.onclick = function () { openLB(all, all.indexOf(f), btn); };
  }

  // ---------- Filters ----------
  function buildFilters() {
    var tags = [];
    all.forEach(function (a) {
      (a.tags || []).forEach(function (t) { if (tags.indexOf(t) < 0) tags.push(t); });
    });
    var box = $('filters');
    box.innerHTML = '';
    if (!tags.length) return;
    ['all'].concat(tags).forEach(function (t) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = t === 'all' ? 'Все' : t;
      b.setAttribute('aria-pressed', t === activeTag);
      b.onclick = function () {
        activeTag = t;
        Array.prototype.forEach.call(box.children, function (x) { x.setAttribute('aria-pressed', x === b); });
        renderGallery();
      };
      box.appendChild(b);
    });
  }

  // ---------- Gallery ----------
  function renderGallery() {
    shown = all.filter(function (a) { return activeTag === 'all' || (a.tags || []).indexOf(activeTag) >= 0; });
    var g = $('gallery');
    g.innerHTML = '';
    if (!shown.length) { g.innerHTML = '<p class="empty">Пока нет работ.</p>'; return; }
    shown.forEach(function (a, i) { g.appendChild(makeItem(a, i)); });
  }

  function makeItem(a, i) {
    var fig = document.createElement('figure'), btn = document.createElement('button'),
        frame = document.createElement('div'), img = document.createElement('img'),
        cap = document.createElement('span'), t = document.createElement('span'), y = document.createElement('span');
    fig.className = 'item'; btn.className = 'card'; btn.type = 'button';
    btn.setAttribute('aria-label', 'Открыть: ' + (a.title || 'работа'));
    frame.className = 'frame'; cap.className = 'cap';
    // Reserve the exact space before the image loads, so the gallery does not jump
    if (a.width && a.height) {
      frame.style.aspectRatio = a.width + ' / ' + a.height;
      img.width = a.width; img.height = a.height;
    }
    img.loading = 'lazy'; img.decoding = 'async'; img.alt = '';
    img.onload = function () { fig.classList.add('ready'); };
    // Show a placeholder if the file is missing
    img.onerror = function () {
      fig.classList.add('broken'); frame.style.aspectRatio = ''; frame.textContent = 'Изображение не найдено';
    };
    // Cards use the light thumbnail, the big picture loads only in the viewer
    img.src = a.thumbnail || a.image;
    frame.appendChild(img);
    t.textContent = a.title || ''; y.style.color = 'var(--muted)'; y.textContent = a.year || '';
    cap.appendChild(t); cap.appendChild(y);
    btn.appendChild(frame); btn.appendChild(cap);
    btn.onclick = function () { openLB(shown, i, btn); };
    fig.appendChild(btn);
    return fig;
  }

  // ---------- Lightbox ----------
  function openLB(list, i, fromEl) {
    lbList = list; current = i; opener = fromEl;
    showLB();
    document.body.style.overflow = 'hidden';
    dlg.showModal();
  }
  function step(d) { current = (current + d + lbList.length) % lbList.length; showLB(); }
  function showLB() {
    var a = lbList[current];
    $('lbImg').alt = a.title || '';
    $('lbImg').src = a.image;
    $('lbTitle').textContent = a.title || '';
    $('lbMeta').textContent = [a.year].concat(a.tags || []).filter(Boolean).join(', ');
    $('lbDesc').textContent = a.description || '';
    // Hide the arrows when there is only one work
    $('lbPrev').hidden = $('lbNext').hidden = lbList.length < 2;
  }

  // The "close" event fires for Escape, the X button and a click outside
  dlg.addEventListener('close', function () {
    document.body.style.overflow = '';
    if (opener) opener.focus(); // give the focus back to the card
  });
  $('lbClose').onclick = function () { dlg.close(); };
  $('lbPrev').onclick = function () { step(-1); };
  $('lbNext').onclick = function () { step(1); };
  // Click outside the image and text closes the viewer
  dlg.addEventListener('click', function (e) { if (e.target === dlg || e.target === $('lbFig')) dlg.close(); });
  dlg.addEventListener('keydown', function (e) {
    if (lbList.length < 2) return;
    if (e.key === 'ArrowLeft') step(-1);
    if (e.key === 'ArrowRight') step(1);
  });
  // Simple swipe for touch screens
  var x0 = null;
  dlg.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
  dlg.addEventListener('touchend', function (e) {
    if (x0 === null || lbList.length < 2) return;
    var dx = e.changedTouches[0].clientX - x0; x0 = null;
    if (Math.abs(dx) > SWIPE_MIN) step(dx < 0 ? 1 : -1);
  });

  // ---------- Theme ----------
  $('theme').onclick = function () {
    var t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = t;
    try { localStorage.setItem('theme', t); } catch (e) {}
  };
})();
