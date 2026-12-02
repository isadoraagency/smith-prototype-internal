/* SMITH — Company / Newsroom. Built from careers.js shared helpers. */
gsap.registerPlugin(ScrollTrigger);
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/* ---------------------------------------------------------
   1. Smooth scrolling
   --------------------------------------------------------- */
let lenis = null;
if (!reduceMotion) {
  lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
}
const scrollToY = (y) => (lenis ? lenis.scrollTo(y, { duration: 1.2 }) : window.scrollTo({ top: y, behavior: 'smooth' }));

/* ---------------------------------------------------------
   2. Canvas scaling — pinned scenes fit 1440 × 900 into the
      viewport (--s); regular modules scale to the page width (--sw)
   --------------------------------------------------------- */
function fit() {
  const w = document.documentElement.clientWidth, h = window.innerHeight;
  document.documentElement.style.setProperty('--s', Math.min(w / 1440, h / 900).toFixed(4));
  document.documentElement.style.setProperty('--sw', (w / 1440).toFixed(4));
  document.documentElement.style.setProperty('--sp', Math.min(w / 1440, h / 1088).toFixed(4));
}
fit();
window.addEventListener('resize', fit);
const S = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--s')) || 1;

/* ---------------------------------------------------------
   3. Header: nav theme follows the section under the logo
   --------------------------------------------------------- */
const navHeader = $('.header');
let navRaf = 0;
function syncNavTheme() {
  navRaf = 0;
  const logo = $('.logo', navHeader).getBoundingClientRect();
  const under = document.elementsFromPoint(logo.left + logo.width / 2, logo.top + logo.height / 2).find((el) => !navHeader.contains(el));
  const zone = under && under.closest('[data-nav]');
  navHeader.classList.toggle('is-on-light', !!zone && zone.dataset.nav === 'light');
}
const queueNavTheme = () => { if (!navRaf) navRaf = requestAnimationFrame(syncNavTheme); };
window.addEventListener('scroll', queueNavTheme, { passive: true });
window.addEventListener('resize', queueNavTheme);
if (lenis) lenis.on('scroll', queueNavTheme);
queueNavTheme();

/* ---------------------------------------------------------
   Helpers
   --------------------------------------------------------- */
function prepLine(el) {
  el.setAttribute('pathLength', '1');
  el.setAttribute('stroke-dasharray', '1 1');
  el.setAttribute('stroke-dashoffset', '1');
  return el;
}
const DRAWN = { attr: { 'stroke-dashoffset': 0 } };
// split a title into words; `mask` wraps each in an overflow box so it can rise
function splitWords(el, mask = false) {
  // keeps authored <br> line breaks: split per line, then per word
  const tmp = document.createElement('div');
  const lines = el.innerHTML.split(/<br\s*\/?>/i).map((h) => { tmp.innerHTML = h; return tmp.textContent.trim().split(/\s+/).filter(Boolean); });
  el.textContent = '';
  lines.forEach((words, l) => {
    if (l) el.appendChild(document.createElement('br'));
    words.forEach((w, i) => {
      const wd = document.createElement('span'); wd.className = 'wd'; wd.textContent = w;
      if (mask) { const wm = document.createElement('span'); wm.className = 'wm'; wm.appendChild(wd); el.appendChild(wm); } else el.appendChild(wd);
      if (i < words.length - 1) el.appendChild(document.createTextNode(' '));
    });
  });
  return $$('.wd', el);
}
// section title that lights up word by word as it scrolls into view (A&D / homepage pattern)
function lightUp(el, start = 'top 85%', end = 'top 35%') {
  const words = splitWords(el);
  if (reduceMotion) return words;
  gsap.fromTo(words, { opacity: 0.15 }, { opacity: 1, stagger: 0.1, ease: 'none', scrollTrigger: { trigger: el, start, end, scrub: true } });
  return words;
}
// swap the text of a detail block with a short crossfade
function swap(els, apply) {
  if (reduceMotion) return apply();
  gsap.to(els, { autoAlpha: 0, y: -8, duration: 0.18, ease: 'power1.in', overwrite: true, onComplete: () => {
    apply();
    gsap.fromTo(els, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.4, stagger: 0.05, ease: 'power2.out' });
  } });
}
// scroll to the point of a pinned ScrollTrigger where step i of n is centred
const scrollToStep = (st, from, i, n) => scrollToY(st.start + (st.end - st.start) * (from + (1 - from) * (i + 0.5) / n));

const SW = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sw')) || 1;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = (v) => clamp(v, 0, 1);
const easeOut3 = (t) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

const NEWS = [
{
"date": "2026-09-30",
"title": "Smith Will Exhibit at the 2026 New York Solar + Storage Summit, Booth 20",
"cat": "Company",
"url": "https://smithweb.com/general/smith-will-exhibit-at-the-2026-new-york-solar-storage-summit-booth-20/"
},
{
"date": "2026-09-14",
"title": "Smith Will Exhibit at Yotta 2026, Booth 235",
"cat": "Company",
"url": "https://smithweb.com/general/smith-will-exhibit-at-yotta-2026-booth-235/"
},
{
"date": "2026-09-08",
"title": "Smith Will Exhibit at embedded world North America, Exhibit Hall B, Booth 6426",
"cat": "Company",
"url": "https://smithweb.com/general/smith-will-exhibit-at-embedded-world-north-america-exhibit-hall-b-booth-6426/"
},
{
"date": "2026-08-18",
"title": "Smith Will Exhibit at electronica India, Booth H5.C55",
"cat": "Company",
"url": "https://smithweb.com/general/smith-will-exhibit-at-electronica-india-booth-h5-c55/"
},
{
"date": "2026-08-10",
"title": "Smith Relocates Its Munich Office",
"cat": "Company",
"url": "https://smithweb.com/general/smith-relocates-its-munich-office/"
},
{
"date": "2026-08-03",
"title": "Smith Surpasses Its Previous Record-High Annual Revenue With Its Customer-First Approach",
"cat": "Company",
"url": "https://smithweb.com/general/smith-surpasses-its-previous-record-high-annual-revenue-with-its-customer-first-approach/"
},
{
"date": "2026-07-29",
"title": "Smith Opens New Sales Office in Tampa, Florida",
"cat": "Company",
"url": "https://smithweb.com/general/smith-opens-new-sales-office-in-tampa-florida/"
},
{
"date": "2026-07-16",
"title": "Smith Names Tony Chavez Vice President of Global Security",
"cat": "Leadership",
"url": "https://smithweb.com/general/smith-names-tony-chavez-vice-president-of-global-security/"
},
{
"date": "2026-07-09",
"title": "Smith Names Adrian Burke Vice President of Global Facilities",
"cat": "Leadership",
"url": "https://smithweb.com/general/smith-names-adrian-burke-vice-president-of-global-facilities/"
}
];

/* ---------------------------------------------------------
   4. Hero — the title rises word by word, the lead fades up,
      the featured card unmasks from the bottom while its photo
      settles from a slight zoom, then the two recent cards
      stagger in. The featured photo drifts as the page scrolls.
   --------------------------------------------------------- */
(async () => {
  const title = $('.nhero__title'), lead = $('.nhero__lead');
  const feat = $('.ncard--featured'), recent = $$('.nfeat__recent .ncard');
  if (document.fonts && document.fonts.ready) await document.fonts.ready;
  const words = splitWords(title, true);
  if (reduceMotion) return;
  gsap.timeline({ delay: 0.1 })
    .from(words, { yPercent: 110, duration: 1.1, stagger: 0.08, ease: 'expo.out' }, 0)
    .from(lead, { y: 24, autoAlpha: 0, duration: 0.9, ease: 'power3.out' }, 0.25)
    .fromTo(feat, { clipPath: 'inset(100% 0% 0% 0% round 24px)' }, { clipPath: 'inset(0% 0% 0% 0% round 24px)', duration: 1.3, ease: 'expo.inOut' }, 0.3)
    .from($('img', feat), { scale: 1.18, duration: 1.8, ease: 'expo.out' }, 0.45)
    .from($$('.ncard__meta, .ncard__title, .ncard__link', feat), { y: 24, autoAlpha: 0, duration: 0.8, stagger: 0.08, ease: 'power3.out' }, 1)
    .from(recent, { y: 60, autoAlpha: 0, duration: 1, stagger: 0.12, ease: 'expo.out' }, 0.7);
  gsap.fromTo($('.ncard__media', feat), { yPercent: 0 }, { yPercent: 8, ease: 'none',
    scrollTrigger: { trigger: '.nhero', start: 'top top', end: 'bottom top', scrub: true } });
})();

/* ---------------------------------------------------------
   5. News archive — rendered from NEWS. Search + category
      chips filter the list, the count is live, Load More pages
      8 at a time with a short loading state.
   --------------------------------------------------------- */
(() => {
  const list = $('#newsList'), empty = $('#newsEmpty'), count = $('#newsCount');
  const more = $('#newsMore'), clear = $('#newsClear'), input = $('#newsSearch');
  const chips = $$('.chip--filter');
  const PAGE = 8;
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const ARROW = '<svg class="nrow__arrow" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 8h11M9 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>';
  const fmt = (iso) => { const [y, m, d] = iso.split('-'); return `${MONTHS[+m - 1]} ${+d}, ${y}`; };
  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let cat = 'all', q = '', shown = PAGE;

  const matches = () => NEWS.filter((n) => (cat === 'all' || n.cat === cat) && (!q || n.title.toLowerCase().includes(q)));

  function row(n) {
    const li = document.createElement('li'); li.className = 'nrow';
    li.innerHTML = `<a class="nrow__link" href="${n.url}" target="_blank" rel="noopener">`
      + `<time class="nrow__date" datetime="${n.date}">${fmt(n.date)}</time>`
      + `<span class="nrow__title">${esc(n.title)}</span>`
      + `<span class="nrow__cat"><span class="chip"><i class="chip__dot"></i>${n.cat}</span></span>${ARROW}</a>`;
    return li;
  }

  function render(animateFrom = 0) {
    const all = matches(), items = all.slice(0, shown);
    list.textContent = '';
    items.forEach((n) => list.appendChild(row(n)));
    count.textContent = `${all.length} ${all.length === 1 ? 'result' : 'results'}`;
    empty.hidden = all.length > 0;
    list.hidden = all.length === 0;
    more.hidden = all.length <= shown;
    clear.disabled = cat === 'all' && !q;
    const fresh = [...list.children].slice(animateFrom);
    if (!reduceMotion && fresh.length) gsap.from(fresh, { y: 24, autoAlpha: 0, duration: 0.6, stagger: 0.05, ease: 'power3.out', clearProps: 'all' });
    ScrollTrigger.refresh();
  }

  chips.forEach((c) => c.addEventListener('click', () => {
    cat = c.dataset.cat; shown = PAGE;
    chips.forEach((o) => o.setAttribute('aria-pressed', String(o === c)));
    render();
  }));
  let t;
  input.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { q = input.value.trim().toLowerCase(); shown = PAGE; render(); }, 180); });
  clear.addEventListener('click', () => {
    cat = 'all'; q = ''; shown = PAGE; input.value = '';
    chips.forEach((o) => o.setAttribute('aria-pressed', String(o.dataset.cat === 'all')));
    render();
  });
  more.addEventListener('click', () => {
    if (more.classList.contains('is-loading')) return;
    const label = $('.loadmore__label', more), from = list.children.length;
    more.classList.add('is-loading'); more.setAttribute('aria-busy', 'true'); label.textContent = 'Loading';
    setTimeout(() => {
      more.classList.remove('is-loading'); more.removeAttribute('aria-busy'); label.textContent = 'Load More';
      shown += PAGE; render(from);
    }, reduceMotion ? 0 : 650);
  });
  render();

  if (!reduceMotion) {
    gsap.from(['.narch__title', '.nsearch', '.nfilters'], { y: 32, autoAlpha: 0, duration: 0.9, stagger: 0.08, ease: 'power3.out',
      scrollTrigger: { trigger: '.narch', start: 'top 80%', once: true } });
  }
})();

/* ---------------------------------------------------------
   6. About Smith / press — the photo drifts behind the copy,
      the copy and the two cards rise in.
   --------------------------------------------------------- */
(() => {
  if (reduceMotion) return;
  gsap.fromTo('.npress__img', { yPercent: -4 }, { yPercent: 4, ease: 'none',
    scrollTrigger: { trigger: '.npress', start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.from(['.npress__copy > *', '.npress__card'], { y: 32, autoAlpha: 0, duration: 0.9, stagger: 0.08, ease: 'power3.out',
    scrollTrigger: { trigger: '.npress', start: 'top 75%', once: true } });
})();

/* ---------------------------------------------------------
   7. Footer circuit + chat lift (from the homepage)
   --------------------------------------------------------- */
const footLine = $('.footer__circuit-line');
if (footLine) {
  prepLine(footLine);
  const markers = $$('.footer__circuit .marker');
  markers.forEach((m) => (m.tagName === 'circle'
    ? (m.dataset.r = m.getAttribute('r'), m.setAttribute('r', 0))
    : gsap.set(m, { scale: 0, transformOrigin: '50% 50%' })));
  gsap.timeline({ scrollTrigger: { trigger: '.footer__circuit', start: 'top 90%', toggleActions: 'play none none reverse' } })
    .to(footLine, { ...DRAWN, duration: 2.5, ease: 'power2.out' })
    .to(markers, { attr: { r: (i, m) => +(m.dataset.r || 0) }, scale: 1, duration: 0.45, stagger: 0.25, ease: 'back.out(2.2)' }, 1);
}
const chatEl = $('#chatBtn');
ScrollTrigger.create({
  trigger: '.footer__meta', start: 'top bottom', end: 'max',
  onUpdate: (st) => chatEl.classList.toggle('is-lifted', st.progress > 0),
  onRefresh: (st) => chatEl.classList.toggle('is-lifted', st.progress > 0),
});

/* ---------------------------------------------------------
   14. Overlays — Industries dropdown, chat panel
   --------------------------------------------------------- */
function reveal(el, from) {
  el.hidden = false;
  gsap.fromTo(el, from, { autoAlpha: 1, y: 0, scale: 1, duration: 0.35, ease: 'power3.out', clearProps: 'transform' });
}
function conceal(el, to, done) {
  gsap.to(el, { ...to, autoAlpha: 0, duration: 0.2, ease: 'power2.in', onComplete: () => { el.hidden = true; done && done(); } });
}
const indBtn = $('#industriesBtn');
const indMenu = $('#industriesMenu');
function setDropdown(open) {
  if (open === (indBtn.getAttribute('aria-expanded') === 'true')) return;
  indBtn.setAttribute('aria-expanded', String(open));
  if (open) reveal(indMenu, { autoAlpha: 0, y: -8 }); else conceal(indMenu, { y: -8 });
}
if (indBtn) indBtn.addEventListener('click', (e) => { e.stopPropagation(); setDropdown(indBtn.getAttribute('aria-expanded') !== 'true'); });
if (indMenu) document.addEventListener('click', (e) => { if (!indMenu.hidden && !indMenu.contains(e.target)) setDropdown(false); });
const selfLink = $('.nav__menu a[aria-current="page"]');
if (selfLink) selfLink.addEventListener('click', (e) => { e.preventDefault(); scrollToY(0); });

const chatBtn = $('#chatBtn');
const chatPanel = $('#chatPanel');
const chatThread = $('#chatThread');
const chatInput = $('#chatInput');
function setChat(open) {
  chatBtn.setAttribute('aria-expanded', String(open));
  if (open) { reveal(chatPanel, { autoAlpha: 0, y: 24, scale: 0.96 }); setTimeout(() => chatInput.focus(), 200); }
  else conceal(chatPanel, { y: 24, scale: 0.96 }, () => chatBtn.focus());
}
chatBtn.addEventListener('click', () => setChat(true));
$('#chatClose').addEventListener('click', () => setChat(false));
function sendChat(text) {
  if (!text.trim()) return;
  const msg = document.createElement('p');
  msg.className = 'msg msg--me';
  msg.textContent = text.trim();
  chatThread.appendChild(msg);
  gsap.from(msg, { y: 12, autoAlpha: 0, duration: 0.3, ease: 'power2.out' });
  chatThread.scrollTop = chatThread.scrollHeight;
}
$('#chatQuick').addEventListener('click', (e) => { if (e.target.closest('button')) sendChat(e.target.closest('button').textContent); });
$('#chatForm').addEventListener('submit', (e) => { e.preventDefault(); sendChat(chatInput.value); chatInput.value = ''; });
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (!chatPanel.hidden) return setChat(false);
  if (indMenu && !indMenu.hidden) { setDropdown(false); indBtn.focus(); }
});

// in-page anchors glide with Lenis
$$('a[href^="#"]').forEach((a) => {
  const id = a.getAttribute('href');
  if (id.length < 2 || !document.querySelector(id)) return;
  a.addEventListener('click', (e) => { e.preventDefault(); if (lenis) lenis.scrollTo(id, { duration: 1.4 }); else document.querySelector(id).scrollIntoView({ behavior: 'smooth' }); });
});

/* ---------------------------------------------------------
   15. Electronics / Solar switch — fade out, then go
   --------------------------------------------------------- */
$$('[data-site-switch]').forEach((link) => {
  link.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    document.body.classList.add('is-leaving');
    setTimeout(() => { window.location.href = link.href; }, reduceMotion ? 0 : 350);
  });
});
window.addEventListener('pageshow', () => document.body.classList.remove('is-leaving'));

/* ---------------------------------------------------------
   Header hides while scrolling down and slides back in on the
   way up (stays near the top and while the menu is open)
   --------------------------------------------------------- */
(() => {
  const bar = $('.header');
  const menu = $('#industriesMenu');
  let lastY = window.scrollY, hidden = false;
  const setHidden = (h) => {
    if (h === hidden) return;
    hidden = h;
    gsap.to(bar, { yPercent: h ? -130 : 0, duration: h ? 0.45 : 0.6, ease: h ? 'power2.in' : 'expo.out', overwrite: 'auto' });
  };
  const onScroll = () => {
    const y = window.scrollY, dy = y - lastY;
    if (Math.abs(dy) < 4) return;
    lastY = y;
    if (y < 120 || (menu && !menu.hidden)) return setHidden(false);
    setHidden(dy > 0);
  };
  if (lenis) lenis.on('scroll', onScroll); else window.addEventListener('scroll', onScroll, { passive: true });
  bar.addEventListener('focusin', () => setHidden(false));
})();

window.addEventListener('resize', () => ScrollTrigger.refresh());
if (document.fonts) document.fonts.ready.then(() => ScrollTrigger.refresh());
