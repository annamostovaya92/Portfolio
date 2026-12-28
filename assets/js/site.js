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
    var on = wide.matches && !reduce.matches;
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
