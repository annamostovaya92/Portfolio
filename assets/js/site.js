// Scroll animation, same as the Tilda site: every block fades in and rises 100px,
// 1s, cubic-bezier(.19,1,.22,1), each block on its own when it enters the screen.
// Like Tilda's default, it runs on screens 980px and wider only.
(function () {
  if (!('IntersectionObserver' in window)) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!matchMedia('(min-width: 980px)').matches) return;
  var selector = [
    '.reveal', 'main h1:not(.sr-only)', 'main h2', 'main h3', 'main p', 'main ul', 'main ol',
    'main .stat', 'main figure', 'main .shot', 'main .hyp', 'main .project', 'main img', 'main .contact',
    '.site-footer h2', '.site-footer p', '.site-footer .contact'
  ].join(',');
  var picked = Array.prototype.slice.call(document.querySelectorAll(selector));
  // Animate the outer block only, never a block inside one that already moves
  var items = picked.filter(function (el) {
    if (!el.getClientRects().length) return false; // hidden on this screen size
    for (var p = el.parentElement; p; p = p.parentElement) if (picked.indexOf(p) !== -1) return false;
    return true;
  });
  items.forEach(function (el) { el.classList.add('reveal', 'is-armed'); });
  // When the block has arrived, drop the animation classes so its own hover effects work again
  function done(e) {
    if (e.target !== e.currentTarget || e.propertyName !== 'transform') return;
    e.currentTarget.classList.remove('is-armed', 'is-in');
    e.currentTarget.removeEventListener('transitionend', done);
  }
  items.forEach(function (el) { el.addEventListener('transitionend', done); });
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
  }, { threshold: 0 }); // the block is drawn 100px lower while hidden, so it starts once its real place is ~100px into the screen
  // Wait one frame so the hidden state is painted before the first blocks start moving
  requestAnimationFrame(function () { requestAnimationFrame(function () {
    items.forEach(function (el) { io.observe(el); });
  }); });
})();


// Click an image to see it full size
(function () {
  var zoomables = document.querySelectorAll('img.zoomable');
  if (!zoomables.length) return;
  var box = document.createElement('div');
  box.className = 'lightbox'; box.id = 'lightbox'; box.hidden = true;
  box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Enlarged image');
  box.innerHTML = '<button class="lightbox__close" type="button" aria-label="Close">×</button><img alt="">';
  document.body.appendChild(box);
  var big = box.querySelector('img');
  function close() { box.classList.remove('is-open'); box.hidden = true; document.body.style.overflow = ''; }
  zoomables.forEach(function (img) {
    img.tabIndex = 0;
    function open() {
      big.src = img.currentSrc || img.src; big.alt = img.alt;
      box.hidden = false; box.classList.add('is-open'); box.scrollTop = 0; document.body.style.overflow = 'hidden';
      box.querySelector('.lightbox__close').focus();
    }
    img.addEventListener('click', open);
    img.addEventListener('keydown', function (e) { if (e.key === 'Enter') open(); });
  });
  box.addEventListener('click', close);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && box.classList.contains('is-open')) close(); });
})();


// Mobile menu: burger opens the panel with links, cross / Escape / a link closes it
(function () {
  var header = document.querySelector('.site-header');
  var btn = header && header.querySelector('.menu-btn');
  if (!btn) return;
  function set(open) {
    header.classList.toggle('is-open', open);
    btn.setAttribute('aria-expanded', String(open));
    btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  btn.addEventListener('click', function () { set(btn.getAttribute('aria-expanded') !== 'true'); });
  header.querySelectorAll('.nav a').forEach(function (a) { a.addEventListener('click', function () { set(false); }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && header.classList.contains('is-open')) { set(false); btn.focus(); } });
  matchMedia('(min-width: 761px)').addEventListener('change', function (m) { if (m.matches) set(false); });
})();

// Home: case folders stack while the page scrolls.
// The next folder slides up tilted and lands straight; the folder it covers sinks back a little and dims.
(function () {
  var cards = [].slice.call(document.querySelectorAll('.sf'));
  if (!cards.length) return;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)');
  var wide = matchMedia('(min-width: 761px)');
  var parts = cards.map(function (c) {
    return { el: c, inner: c.querySelector('.sf__inner'), img: c.querySelector('.sf__media img') };
  });
  var queued = false;
  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function ease(t) { return 1 - Math.pow(1 - t, 3); }
  function update() {
    queued = false;
    var on = wide.matches && !reduce.matches && !cards[0].parentElement.classList.contains('is-tabs');
    var vh = window.innerHeight;
    parts.forEach(function (p, i) {
      if (!on) { p.inner.style.transform = ''; p.inner.style.filter = ''; p.img.style.translate = ''; return; }
      var stick = parseFloat(getComputedStyle(p.el).top) || 0;
      var r = p.el.getBoundingClientRect();
      var enter = i === 0 ? 0 : clamp((r.top - stick) / (vh * 0.75));
      var cover = 0;
      if (parts[i + 1]) {
        var nr = parts[i + 1].el.getBoundingClientRect();
        cover = ease(clamp(1 - (nr.top - stick) / r.height));
      }
      var scale = 1 - cover * 0.04;
      p.inner.style.transform = 'translateY(' + (enter * 40).toFixed(1) + 'px) rotate(' + (enter * 2.5).toFixed(2) + 'deg) scale(' + scale.toFixed(4) + ')';
      p.inner.style.filter = cover > 0.001 ? 'brightness(' + (1 - cover * 0.08).toFixed(3) + ')' : '';
      p.img.style.translate = '0 ' + (enter * 24 - cover * 16).toFixed(1) + 'px';
    });
  }
  function queue() { if (!queued) { queued = true; requestAnimationFrame(update); } }
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  reduce.addEventListener && reduce.addEventListener('change', queue);
  update();
})();

// Home: one wheel step moves straight to the next folder (or back), with a short eased glide.
(function () {
  var cards = [].slice.call(document.querySelectorAll('.sf'));
  if (cards.length < 2) return;
  var section = cards[0].parentElement;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)');
  var wide = matchMedia('(min-width: 761px)');
  var busy = false, quietUntil = 0;
  function targets() {
    // Scroll positions where each folder rests in its sticky place
    var stick = parseFloat(getComputedStyle(cards[0]).top) || 0;
    var y = section.getBoundingClientRect().top + window.scrollY + (parseFloat(getComputedStyle(section).paddingTop) || 0);
    var max = document.documentElement.scrollHeight - window.innerHeight;
    return cards.map(function (c) {
      var t = Math.max(0, Math.min(max, Math.round(y - stick)));
      y += c.offsetHeight + (parseFloat(getComputedStyle(c).marginBottom) || 0);
      return t;
    }).map(function (t, i) { return i === 0 ? 0 : t; });
  }
  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function glide(to) {
    var from = window.scrollY, d = to - from, start = performance.now(), dur = 620;
    busy = true;
    (function step(now) {
      var k = Math.min(1, (now - start) / dur);
      window.scrollTo(0, from + d * ease(k));
      if (k < 1) requestAnimationFrame(step);
      else { busy = false; quietUntil = performance.now() + 260; }
    })(start);
  }
  addEventListener('wheel', function (e) {
    if (section.classList.contains('is-tabs')) return;
    if (!wide.matches || reduce.matches || e.ctrlKey || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
    // Swallow the tail of a trackpad swipe while gliding and just after
    if (busy || performance.now() < quietUntil) { e.preventDefault(); return; }
    var t = targets(), cur = window.scrollY, next = null;
    if (e.deltaY > 0) { for (var i = 0; i < t.length; i++) if (t[i] > cur + 2) { next = t[i]; break; } }
    else if (e.deltaY < 0) { for (var j = t.length - 1; j >= 0; j--) if (t[j] < cur - 2) { next = t[j]; break; } }
    if (next === null) return;
    e.preventDefault();
    glide(next);
  }, { passive: false });
})();

// Home: once the visitor has scrolled through the folders, they stay stacked and the tabs switch between them (until the next visit).
(function () {
  var cards = [].slice.call(document.querySelectorAll('.sf'));
  if (cards.length < 2) return;
  var section = cards[0].parentElement;
  var wide = matchMedia('(min-width: 761px)');
  function setActive(i) {
    cards.forEach(function (c, k) { c.classList.toggle('is-active', k === i); c.setAttribute('aria-current', k === i ? 'true' : 'false'); });
  }
  function enterTabs(active) {
    if (section.classList.contains('is-tabs')) return;
    cards.forEach(function (c) {
      var inner = c.querySelector('.sf__inner'), img = c.querySelector('.sf__media img');
      inner.style.transform = ''; inner.style.filter = ''; if (img) img.style.translate = '';
    });
    section.classList.add('is-tabs');
    setActive(active);
    window.scrollTo(0, 0);
  }
  function check() {
    if (!wide.matches || section.classList.contains('is-tabs')) return;
    var last = cards[cards.length - 1];
    var stick = parseFloat(getComputedStyle(last).top) || 0;
    if (last.getBoundingClientRect().top <= stick + 1) enterTabs(cards.length - 1);
  }
  addEventListener('scroll', function () { requestAnimationFrame(check); }, { passive: true });
  // Every visit starts with the scroll again, also when the browser restores the page from its back/forward cache
  addEventListener('pageshow', function (e) {
    if (!e.persisted || !section.classList.contains('is-tabs')) return;
    section.classList.remove('is-tabs');
    cards.forEach(function (c) { c.classList.remove('is-active'); c.removeAttribute('aria-current'); });
    window.scrollTo(0, 0);
    dispatchEvent(new Event('scroll'));
  });
  // In tab mode a click on a folder behind brings it to the front instead of opening the case
  cards.forEach(function (c, i) {
    c.addEventListener('click', function (e) {
      if (!section.classList.contains('is-tabs') || !wide.matches || c.classList.contains('is-active')) return;
      e.preventDefault();
      setActive(i);
    });
  });
})();
