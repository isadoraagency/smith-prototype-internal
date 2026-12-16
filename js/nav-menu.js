/* =========================================================
   SMITH — full-screen menu behind the header's Menu button
   (Figma sm-nav-desktop v2, state=open)
   · Menu opens it, Close / Esc / a menu link closes it
   · hovering, focusing or clicking a top-level item shows its links
   · the page stops scrolling and focus stays inside while it is open
   · phones (Figma sm-nav-mobile): one column; a section with links opens
     below its item as an accordion (plus → minus); toggle, EN + account and
     CTA live in the menu
   ========================================================= */
(() => {
  const btn = document.getElementById('menuBtn');
  const menu = document.getElementById('siteMenu');
  if (!btn || !menu) return;
  const header = document.querySelector('.header');
  const label = btn.querySelector('.menu-btn__label');
  const items = [...menu.querySelectorAll('.site-menu__item')];
  const panels = [...menu.querySelectorAll('.site-menu__panel')];
  const hasGsap = typeof gsap !== 'undefined';
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const smooth = () => (typeof lenis !== 'undefined' && lenis) ? lenis : null;   // the page's Lenis instance, if any
  let lastFocus = null;
  const phone = window.matchMedia('(max-width: 720px)');
  const inner = menu.querySelector('.site-menu__inner');
  const primary = menu.querySelector('.site-menu__primary');

  // phone-only parts, copied from the header bar so every page gets them without new markup
  const top = document.createElement('div');
  top.className = 'site-menu__mobile-top';
  const sw = header.querySelector('.switch');
  if (sw) top.appendChild(sw.cloneNode(true));
  const foot = document.createElement('div');
  foot.className = 'site-menu__mobile-foot';
  const util = document.createElement('div');
  util.className = 'site-menu__utility';
  ['.nav__lang', '.nav__login'].forEach((sel) => { const el = header.querySelector('.nav__right ' + sel); if (el) util.appendChild(el.cloneNode(true)); });
  foot.appendChild(util);
  const cta = header.querySelector('.nav__right .cta');
  if (cta) foot.appendChild(cta.cloneNode(true));
  // phones: items that open a submenu get a plus (shown by CSS on phones only)
  items.filter((i) => i.dataset.panel).forEach((i) => i.insertAdjacentHTML('beforeend', '<svg class="site-menu__plus" viewBox="0 0 24 24" aria-hidden="true"><path class="site-menu__plus-v" d="M12 5v14"/><path d="M5 12h14"/></svg>'));
  inner.insertBefore(top, primary);
  inner.appendChild(foot);

  // phones: each section's links sit inside its <li>, under the item (accordion);
  // wider screens: back in the right-hand column
  const panelHome = menu.querySelector('.site-menu__panels');
  function placePanels() {
    panels.forEach((p) => {
      const it = items.find((i) => i.dataset.panel === p.dataset.panel);
      if (phone.matches && it) it.parentElement.appendChild(p);
      else panelHome.appendChild(p);
      if (it) { if (phone.matches) it.setAttribute('aria-expanded', String(!p.hidden)); else it.removeAttribute('aria-expanded'); }
    });
  }
  placePanels();
  function toggle(key) {
    const it = items.find((i) => i.dataset.panel === key);
    const wasOpen = it.classList.contains('is-active');
    const prev = panels.find((p) => !p.hidden);
    const next = wasOpen ? null : panels.find((p) => p.dataset.panel === key);
    items.forEach((i) => { i.classList.toggle('is-active', !wasOpen && i === it); if (i.dataset.panel) i.setAttribute('aria-expanded', String(!wasOpen && i === it)); });
    const anim = hasGsap && !reduce;
    if (prev) {
      if (anim) gsap.to(prev, { height: 0, duration: 0.35, ease: 'power3.inOut', overwrite: true, onComplete: () => { prev.hidden = true; gsap.set(prev, { clearProps: 'height' }); } });
      else prev.hidden = true;
    }
    if (next) {
      next.hidden = false;
      if (anim) {
        gsap.fromTo(next, { height: 0 }, { height: 'auto', duration: 0.45, ease: 'power3.out', overwrite: true, onComplete: () => gsap.set(next, { clearProps: 'height' }) });
        gsap.fromTo(next.querySelectorAll('li, .site-menu__group-title'), { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.35, stagger: 0.02, ease: 'power3.out', delay: 0.05 });
      }
    }
  }
  phone.addEventListener('change', () => { show(phone.matches || !isOpen ? null : (items.find((i) => i.dataset.panel) || {}).dataset?.panel); placePanels(); });
  // the page re-applies .is-on-light as it scrolls; keep the header dark while the menu is open
  const keepDark = new MutationObserver(() => { if (header.classList.contains('is-on-light')) header.classList.remove('is-on-light'); });

  function show(key) {
    items.forEach((it) => it.classList.toggle('is-active', !!key && it.dataset.panel === key));
    panels.forEach((p) => {
      const on = !!key && p.dataset.panel === key;
      if (on && p.hidden) {
        p.hidden = false;
        if (hasGsap && !reduce) gsap.fromTo(p.querySelectorAll('.site-menu__title, li'), { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.45, stagger: 0.025, ease: 'power3.out', overwrite: true });
      } else if (!on) p.hidden = true;
    });
  }

  let isOpen = false;
  function open() {
    if (isOpen) return;
    isOpen = true;
    lastFocus = document.activeElement;
    header.classList.remove('is-on-light');
    keepDark.observe(header, { attributes: true, attributeFilter: ['class'] });
    header.classList.add('is-menu-open');
    // a transformed header would make the fixed menu size to the header, not the screen
    if (hasGsap) { gsap.killTweensOf(header); gsap.set(header, { yPercent: 0, clearProps: 'transform' }); }
    header.style.transform = 'none';
    if (hasGsap) gsap.killTweensOf(menu);
    btn.setAttribute('aria-expanded', 'true');
    label.textContent = 'Close';
    menu.hidden = false;
    document.documentElement.classList.add('menu-lock');
    const s = smooth(); if (s) s.stop();
    const start = items.find((i) => i.classList.contains('is-current')) || items[0];
    show(phone.matches ? null : start.dataset.panel);
    placePanels();
    if (hasGsap && !reduce) {
      gsap.fromTo(menu, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.35, ease: 'power2.out' });
      gsap.fromTo(menu.querySelectorAll('.site-menu__primary > li'), { yPercent: 60, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.7, stagger: 0.05, ease: 'expo.out', delay: 0.05 });
    }
    setTimeout(() => { if (isOpen) start.focus({ preventScroll: true }); }, 50);
  }

  function close() {
    if (!isOpen) return;
    isOpen = false;
    btn.setAttribute('aria-expanded', 'false');
    label.textContent = 'Menu';
    const done = () => {
      if (isOpen) return;   // reopened before the fade finished
      menu.hidden = true;
      header.classList.remove('is-menu-open');
      header.style.transform = '';
      keepDark.disconnect();
      document.documentElement.classList.remove('menu-lock');
      const s = smooth(); if (s) s.start();
      window.dispatchEvent(new Event('scroll'));   // let the page re-check the header theme
    };
    if (hasGsap && !reduce) gsap.to(menu, { autoAlpha: 0, duration: 0.25, ease: 'power2.in', onComplete: done }); else done();
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }

  btn.addEventListener('click', () => (isOpen ? close() : open()));
  items.forEach((it) => {
    const key = it.dataset.panel || null;   // direct links (no panel) clear the right side
    it.addEventListener('mouseenter', () => { if (!phone.matches) show(key); });
    it.addEventListener('focus', () => { if (!phone.matches) show(key); });
    if (key) it.addEventListener('click', () => (phone.matches ? toggle(key) : show(key)));
  });
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) close(); });
  document.addEventListener('keydown', (e) => {
    if (!isOpen) return;
    if (e.key === 'Escape') { e.preventDefault(); close(); btn.focus(); return; }
    if (e.key !== 'Tab') return;
    // keep focus inside the header bar + menu while open
    const focusables = [...header.querySelectorAll('a[href], button:not([disabled])')].filter((el) => el.offsetParent !== null && !el.closest('[hidden]'));
    const first = focusables[0], last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
})();
