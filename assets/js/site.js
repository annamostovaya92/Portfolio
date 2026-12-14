// Fade sections in as they scroll into view
(function () {
  var items = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  // Only items below the first screen get hidden and animated; everything visible on load stays put
  items.forEach(function (el) { if (el.getBoundingClientRect().top > window.innerHeight) el.classList.add('is-armed'); });
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
  items.forEach(function (el) { if (el.classList.contains('is-armed')) io.observe(el); });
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
