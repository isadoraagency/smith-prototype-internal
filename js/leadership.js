/* =========================================================
   SMITH — Company / Leadership (Figma "About Us / Leadership", 3036:6467)
   Shared helpers, header, footer and overlays come from js/careers.js.
   ========================================================= */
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

/* ---------------------------------------------------------
   Leadership data — the four groups on smithweb.com/company/leadership
   (Dec 2026). Portraits: the real smithweb photos, cut out and
   re-lit on one studio backdrop (assets/img/leadership/people).
   --------------------------------------------------------- */
const LEADERS = { "exec": [ [ "Mark Bollinger", "Chief Administrative Officer" ], [ "Art Figueroa", "Chief Operating Officer" ], [ "Mike Pursley", "Chief Trading Officer" ], [ "Kent Pang", "Chief Trading Officer" ], [ "Todd Burke", "Chief Commercial Officer" ], [ "Choon Byun", "Chairman, APAC" ], [ "Todd Snow", "Chief Procurement Officer" ], [ "Mike Mercado", "Chief Information Officer" ], [ "Thuy Tran", "Chief Risk Officer" ], [ "Denise Halaska", "Chief People Officer" ] ], "pres": [ [ "Jennifer Kabbara", "President of Innovation, Systems, and Development" ], [ "Minji Hong", "President, APAC" ], [ "Cleat Kimbrough", "President of Global Trading" ], [ "Renato Souza", "President of Global Business Development" ] ], "trade": [ [ "Ned Davenport", "Vice President of Sales" ], [ "James Sherwood", "Vice President of Sales" ], [ "Jessica Ruiz", "Vice President, Americas" ], [ "Mike Sutter", "Vice President, North America" ], [ "Janos Boszormenyi", "Vice President, EMEA" ], [ "Rocky Xu", "Vice President of Global Purchasing" ], [ "Edvina Esslinger", "Vice President of Purchasing, EMEA" ], [ "Sean Kim", "Vice President, APAC" ], [ "Gordon Qiu", "Vice President, China" ], [ "Lindsey Garland", "Vice President of Global Account Management" ], [ "Anthony Chilelli", "Vice President of Business Development, North America" ], [ "Juline Longo", "Vice President of Enterprise Programs" ], [ "Parker Deardorff", "Vice President of Data Center Services" ], [ "Kaitlin Pollara", "Vice President of Data Center Services" ], [ "Adam Jordan", "Vice President of Solar Services" ] ], "biz": [ [ "Terry Fu", "Senior Vice President of Operations and Quality, APAC" ], [ "Chris Dang", "Vice President of Global Quality Control and QMS" ], [ "Ray Castaneda", "Vice President of Operations and Quality, NA and EMEA" ], [ "Dale Bahn", "Vice President of Operations – Data Center Services" ], [ "Fadi Bunni", "Vice President – Head of Global Accounting" ], [ "Jessie Lam", "Vice President of Trading Administration" ], [ "Adrian Burke", "Vice President of Global Facilities" ], [ "Tony Chavez", "Vice President of Global Security" ], [ "Megan Pedigo", "Vice President of Global Supply Chain Assurance" ], [ "Don Dao", "Vice President of Global Trading Support" ], [ "Kishore Gottumukkala", "Vice President of IT Engineering" ], [ "Lisa Cairns, PhD", "Vice President of Sustainability and Learning & Development" ], [ "Charlene Birkhoff", "Vice President of Credit" ], [ "Connie Chung", "Vice President of Accounting, APAC" ] ] };

/* ---------------------------------------------------------
   4. Hero → intro. On load the title rises line by line, the
      circuit draws itself, its diamonds pop and the leader
      bubbles pop on and bob. Scrolling pins the scene: the
      title lines lift and fade out, then the intro statement
      rises line by line into its place.
      Load and scroll drive different layers (.ln__in on load,
      .ln on scroll) so the two never fight over one transform.
   --------------------------------------------------------- */
// wrap each rendered line of `el` in a mask: <span.ln><span.ln__in>…</span></span>
function splitLines(el) {
  const words = splitWords(el);
  const rows = [];
  words.forEach((w) => { const top = w.offsetTop; const row = rows.find((r) => Math.abs(r.top - top) < 4); row ? row.words.push(w) : rows.push({ top, words: [w] }); });
  el.textContent = '';
  return rows.map((r) => {
    const ln = document.createElement('span'); ln.className = 'ln';
    const inner = document.createElement('span'); inner.className = 'ln__in';
    inner.textContent = r.words.map((w) => w.textContent).join(' ');
    ln.appendChild(inner); el.appendChild(ln);
    return ln;
  });
}
(async () => {
  const title = $('#heroTitle'), intro = $('#introText');
  if (document.fonts && document.fonts.ready) await document.fonts.ready;   // line breaks depend on Gilroy
  const tLines = splitLines(title), iLines = splitLines(intro);
  const tIn = tLines.map((l) => l.firstChild), iIn = iLines.map((l) => l.firstChild);
  const line = prepLine($('.lhero__line'));
  const nodes = $$('.lhero__node');
  const bubbles = $$('.lhero__bubble');
  gsap.set([title, intro], { visibility: 'visible' });

  if (reduceMotion) gsap.set(line, DRAWN);
  else {
    gsap.timeline({ delay: 0.1 })
      .from(tIn, { yPercent: 105, duration: 1.1, stagger: 0.09, ease: 'expo.out' }, 0)
      .to(line, { ...DRAWN, duration: 1.8, ease: 'power2.inOut' }, 0.25)
      .from(nodes, { scale: 0, rotation: -90, transformOrigin: '50% 50%', duration: 0.6, stagger: 0.25, ease: 'back.out(2.6)' }, 1)
      .from(bubbles, { scale: 0, autoAlpha: 0, duration: 1, stagger: 0.12, ease: 'back.out(1.6)' }, 0.5);
    // each bubble bobs on its own rhythm (on the inner image, so it never fights the entrance)
    const bobs = bubbles.map((b, i) => ({ set: gsap.quickSetter(b.firstElementChild, 'y', 'px'), ph: i * 1.7, amp: 4 + i * 1.5 }));
    gsap.ticker.add((t) => bobs.forEach((b) => b.set(Math.sin(t * 0.9 + b.ph) * b.amp)));
  }

  const mm = gsap.matchMedia();
  mm.add('(min-width: 901px)', () => {
    const tl = gsap.timeline({ scrollTrigger: { trigger: '#top', start: 'top top', end: '+=110%', pin: true, scrub: 0.5, anticipatePin: 1, refreshPriority: 1 } });
    tl.fromTo(tLines, { yPercent: 0, autoAlpha: 1 }, { yPercent: -40, autoAlpha: 0, duration: 0.3, stagger: 0.06, ease: 'power2.in' }, 0)
      .fromTo(iIn, { yPercent: 105 }, { yPercent: 0, duration: 0.35, stagger: 0.07, ease: 'power3.out' }, 0.42)
      .fromTo(bubbles.map((b) => b.firstElementChild), { scale: 1 }, { scale: (i) => 1 + 0.06 * parseFloat(bubbles[i].dataset.depth), duration: 0.5, ease: 'sine.inOut', yoyo: true, repeat: 1 }, 0)
      .to({}, { duration: 0.15 });
    ScrollTrigger.sort(); ScrollTrigger.refresh();
  });
  mm.add('(max-width: 900px)', () => { gsap.set(iIn, { yPercent: 0 }); });
})();

/* ---------------------------------------------------------
   5. Founders — "121 Scroll". The scene pins; the portraits
      form one centre column that scrolls up through a fixed
      slot. The portrait in focus opens to 413 × 526, the others
      wait at 288 × 367; portraits that have passed fade out.
      The name (left) and profile (right) change with the focus.
   --------------------------------------------------------- */
(() => {
  const items = $$('.lfound__item');
  const media = items.map((li) => $('.lfound__media', li));
  const n = items.length;
  const BIG = [413, 526], SMALL = [288, 367], GAP = 30;
  const texts = items.map((li) => [$('.lfound__name', li), $('.lfound__role', li), $('.lfound__link', li)]);
  const bioWords = items.map((li) => splitWords($('.lfound__bio', li), true));
  let active = 0;

  function layout(pos) {
    const size = media.map((_, i) => { const d = Math.min(Math.abs(i - pos), 1); return [lerp(BIG[0], SMALL[0], d), lerp(BIG[1], SMALL[1], d)]; });
    // top of each card if the column started at 0, then shift so card `pos` sits at the slot
    const tops = []; let acc = 0;
    size.forEach((s, i) => { tops[i] = acc; acc += s[1] + GAP; });
    const k = Math.min(Math.floor(pos), n - 1), f = pos - k;
    const shift = tops[k] + f * (size[k][1] + GAP);
    media.forEach((m, i) => {
      const d = i - pos;
      gsap.set(m, { width: size[i][0], height: size[i][1], marginLeft: -size[i][0] / 2, y: tops[i] - shift, opacity: d < 0 ? Math.max(0, 1 + d * 1.4) : 1 });
    });
    const next = clamp(Math.round(pos), 0, n - 1);
    if (next !== active) { active = next; enter(active); }
  }
  function enter(i) {
    items.forEach((li, k) => li.classList.toggle('is-active', k === i));
    if (reduceMotion) return;
    const [name, role, link] = texts[i];
    gsap.fromTo([name, role], { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.6, stagger: 0.06, ease: 'expo.out', overwrite: true });
    gsap.fromTo(bioWords[i], { yPercent: 105 }, { yPercent: 0, duration: 0.7, stagger: 0.012, ease: 'expo.out', overwrite: true });
    gsap.fromTo(link, { opacity: 0, x: -10 }, { opacity: 1, x: 0, duration: 0.5, delay: 0.2, ease: 'power2.out', overwrite: true });
  }

  const mm = gsap.matchMedia();
  mm.add('(min-width: 901px)', () => {
    const st = ScrollTrigger.create({
      trigger: '#founders', start: 'top top', end: () => '+=' + window.innerHeight * 0.9 * Math.max(1, n - 1),
      pin: true, scrub: true, anticipatePin: 1, invalidateOnRefresh: true,
      onUpdate: (self) => layout(self.progress * (n - 1)),
      onRefresh: (self) => layout(self.progress * (n - 1)),
    });
    layout(0);
    if (!reduceMotion) gsap.from('.lfound__title', { y: 60, opacity: 0, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '#founders', start: 'top 70%' } });
    // settle on the nearest founder once scrolling stops; a nudge of 12% carries on to the next
    let rest = 0;
    const settle = () => {
      if (reduceMotion || n < 2) return;
      if (!st.isActive) { rest = st.progress >= 1 ? n - 1 : 0; return; }
      const pos = st.progress * (n - 1), dlt = pos - rest;
      const step = dlt > 0.12 ? Math.ceil(pos - 0.001) : dlt < -0.12 ? Math.floor(pos + 0.001) : rest;
      rest = step;
      const y = st.start + (st.end - st.start) * step / (n - 1);
      if (Math.abs(window.scrollY - y) > 4) scrollToY(y);
    };
    ScrollTrigger.addEventListener('scrollEnd', settle);
    items.forEach((li, i) => li.addEventListener('focusin', () => { if (i !== active) scrollToY(st.start + (st.end - st.start) * (n > 1 ? i / (n - 1) : 0)); }));
    return () => { ScrollTrigger.removeEventListener('scrollEnd', settle); gsap.set(media, { clearProps: 'all' }); };
  });
})();

/* ---------------------------------------------------------
   6. CEO quote — the quote mark tips in, the quote lights up
      word by word as it crosses the screen, then Nick's card
      rises and its node spins in.
   --------------------------------------------------------- */
(() => {
  const words = splitWords($('#ceoQuote'));
  if (reduceMotion) return;
  gsap.from('#ceoIcon', { scale: 0, rotate: -45, duration: 0.7, ease: 'back.out(2.5)', scrollTrigger: { trigger: '#ceo', start: 'top 75%' } });
  gsap.fromTo(words, { opacity: 0.12 }, { opacity: 1, stagger: 0.1, ease: 'none', scrollTrigger: { trigger: '#ceoQuote', start: 'top 78%', end: 'bottom 45%', scrub: true } });
  gsap.timeline({ scrollTrigger: { trigger: '#ceoBy', start: 'top 88%' } })
    .from('#ceoBy .lcard__portrait', { scale: 0.6, opacity: 0, duration: 0.8, ease: 'back.out(1.8)' })
    .fromTo('#ceoBy .lcard__node', { rotate: -180, scale: 0 }, { rotate: 0, scale: 1, duration: 0.6, ease: 'back.out(3)' }, '-=0.4')
    .from('#ceoBy .ceo__meta > *', { y: 16, opacity: 0, duration: 0.6, stagger: 0.08, ease: 'power3.out' }, '-=0.5');
})();

/* ---------------------------------------------------------
   7. Leadership team — tabs switch the group; the cards rise
      in with a short stagger. Every card links to the person's
      profile: in the prototype when built, else on smithweb.com.
   --------------------------------------------------------- */
(() => {
  const grid = $('#teamGrid'), tabs = $$('.team__tab');
  const IMG = '../../assets/img/leadership/people/';
  const PROFILES = ['mark-bollinger'];
  const slug = (n) => n.toLowerCase().replace(/,/g, '').replace(/\s+/g, '-');
  const arrow = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 10h13M11 5l5 5-5 5" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>';
  function render(group, animate) {
    grid.innerHTML = LEADERS[group].map(([name, role]) => {
      const s = slug(name);
      const local = PROFILES.includes(s);   // profiles built in the prototype open in place
      const href = local ? `${s}/` : `https://smithweb.com/staff/${s}/`;
      return `<li><a class="lcard" href="${href}"${local ? '' : ' target="_blank" rel="noopener"'}>
        <span class="lcard__portrait"><span class="lcard__media"><img src="${IMG}${s}.jpg?v=2" alt="" loading="lazy" width="112" height="112" /></span><i class="lcard__node" aria-hidden="true"></i></span>
        <span class="lcard__meta"><span class="lcard__name">${name}</span><span class="lcard__role label">${role}</span></span>
        <span class="lcard__arrow">${arrow}</span></a></li>`;
    }).join('');
    if (animate && !reduceMotion) gsap.from($$('.lcard', grid), { y: 28, opacity: 0, duration: 0.7, ease: 'expo.out', stagger: 0.04, clearProps: 'transform,opacity' });
    ScrollTrigger.refresh();
  }
  function select(tab, focus) {
    tabs.forEach((t) => { const on = t === tab; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; });
    grid.setAttribute('aria-labelledby', tab.id);
    if (focus) tab.focus();
    render(tab.dataset.group, true);
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => { if (t.getAttribute('aria-selected') !== 'true') select(t); });
    t.addEventListener('keydown', (e) => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (d) { e.preventDefault(); select(tabs[(i + d + tabs.length) % tabs.length], true); }
    });
  });
  render('exec', false);
  if (!reduceMotion) {
    gsap.from('.team__title', { y: 30, opacity: 0, duration: 0.9, ease: 'expo.out', scrollTrigger: { trigger: '.team', start: 'top 75%' } });
    ScrollTrigger.batch('#teamGrid .lcard', { start: 'top 90%', once: true,
      onEnter: (els) => gsap.from(els, { y: 32, opacity: 0, duration: 0.8, ease: 'expo.out', stagger: 0.06, clearProps: 'transform,opacity' }) });
  }
})();

/* ---------------------------------------------------------
   8. Request a Speaker — the photo drifts; the button opens
      the chat
   --------------------------------------------------------- */
(() => {
  $('#ctaChat').addEventListener('click', () => { const b = $('#chatBtn'); if (b) b.click(); });
  if (reduceMotion) return;
  gsap.fromTo('.lspk__img', { y: -30 }, { y: 50, ease: 'none', scrollTrigger: { trigger: '.lspk', start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.from('.lspk__title', { y: 40, opacity: 0, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '.lspk', start: 'top 70%' } });
})();

/* ---------------------------------------------------------
   13. Footer circuit + chat lift (from the homepage)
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
