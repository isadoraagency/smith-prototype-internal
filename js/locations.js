/* =========================================================
   SMITH — Company / Locations (Figma "About Us / Locations V2", 3036:6277)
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
   4. Locations data — every office listed on
      smithweb.com/company/locations (Nov 2026). The Americas
      copy follows the Figma comp (lat/lon kept from the globe version).
   --------------------------------------------------------- */
const REGIONS = {
  americas: {
    label: 'Americas', view: [24, -88],
    card: { title: 'Houston (HQ)', img: 'region-americas-wide.jpg?v=1', alt: 'A Texas city and its river at dusk', pos: '50% 98%',
      addr: ['5306 Hollister Street,', 'Houston, TX 77040, US'], phone: '+1 713.430.3000', mail: 'houston@nfsmith.com',
      lat: 29.85, lon: -95.5, tz: 'America/Chicago' },
    offices: [
      { name: 'Houston · Operational HQ', hub: true, lat: 29.84, lon: -95.53, tz: 'America/Chicago', addr: ['8820 Clay Road, Suite 200,', 'Houston, TX 77080'] },
      { name: 'Houston · Global Services Hub', hub: true, lat: 29.83, lon: -95.57, tz: 'America/Chicago', addr: ['10350 Clay Road, Suite 200,', 'Houston, TX 77041'] },
      { name: 'Albany, NY', lat: 42.71, lon: -73.84, tz: 'America/New_York', addr: ['401 New Karner Road, Suite 301,', 'Albany, NY 12205'], phone: '+1 518.738.2192' },
      { name: 'Austin, TX', lat: 30.39, lon: -97.75, tz: 'America/Chicago', addr: ['Arboretum Plaza One,', '9442 Capital of Texas Hwy N, Suite 900,', 'Austin, TX 78759'], phone: '+1 512.730.2969' },
      { name: 'Boston, MA', lat: 42.36, lon: -71.05, tz: 'America/New_York', addr: ['Oliver Street Tower', '125 High Street, Suite 2115,', 'Boston, MA 02110'], phone: '+1 857.287.3849' },
      { name: 'Guadalajara, MX', lat: 20.66, lon: -103.4, tz: 'America/Mexico_City', addr: ['Av. Adolfo López Mateos 2405, Torre Corporativa Midtown,', 'Floor 19, Office 2, Guadalajara, JAL 44648'], phone: '+52 333.767.2862' },
      { name: 'New York, NY', lat: 40.75, lon: -73.99, tz: 'America/New_York', addr: ['One Penn Plaza,', '250 West 34th Street, Suite 4516,', 'New York, NY 10119'], phone: '+1 212.402.0523' },
      { name: 'São Paulo, BR', lat: -23.62, lon: -46.7, tz: 'America/Sao_Paulo', addr: ['Av. Dr. Chucri Zaidan 1649, Tower B, 24th Floor,', 'Vila São Francisco, São Paulo, SP 04711-130'], phone: '+55 11.98964.0880' },
      { name: 'Tampa, FL', lat: 27.96, lon: -82.57, tz: 'America/New_York', addr: ['2701 N. Rocky Point Drive, Suite 1045,', 'Tampa, FL 33607'], phone: '+1 813.644.8266' },
    ],
  },
  apac: {
    label: 'Asia Pacific', view: [22, 112],
    card: { title: 'Hong Kong (Asia HQ)', img: 'region-apac.jpg', alt: 'Hong Kong skyline at dusk',
      addr: ['Suites 3605-11, Tower Two, Times Square,', '1 Matheson Street, Causeway Bay, HK'], phone: '+852 2854.3232', mail: 'hongkong@nfsmith.com',
      lat: 22.28, lon: 114.18, tz: 'Asia/Hong_Kong' },
    offices: [
      { name: 'Hong Kong · Operational Hub', hub: true, lat: 22.32, lon: 114.21, tz: 'Asia/Hong_Kong', addr: ['Continental Electric Industrial Building, Floors 1-3, 7D & 9,', '17 Wang Chiu Road, Kowloon Bay, HK'] },
      { name: 'Singapore · Operational Hub', hub: true, lat: 1.32, lon: 103.69, tz: 'Asia/Singapore', addr: ['West Park BizCentral, Units 02-08,', '24 Pioneer Crescent, SG 628557'] },
      { name: 'Bangalore, IN', lat: 12.98, lon: 77.73, tz: 'Asia/Kolkata', addr: ['Innovator Building, Units 14-16, 8th Floor,', 'International Tech Park, Whitefield Road, Bangalore, IN 560066'], phone: '+91 804.667.7800' },
      { name: 'Penang, MY', lat: 5.45, lon: 100.31, tz: 'Asia/Kuala_Lumpur', addr: ['Block 3J, Floor 13, Units 2, 3 & 3A,', 'Jalan Seri Tanjung Pinang, Tanjung Tokong, Penang, MY 10470'], phone: '+60 4.255.5888' },
      { name: 'Seoul, KR', lat: 37.51, lon: 127.06, tz: 'Asia/Seoul', addr: ['SEMA Tower, 6F,', '509 Teheran-ro, Gangnam-gu, Seoul, KR 06169'], phone: '+82 2.554.4466' },
      { name: 'Shanghai, CN', lat: 31.23, lon: 121.46, tz: 'Asia/Shanghai', addr: ['One Museum Place, Units 06-07, 38F,', '669 Xinzha Road, Jing’an District, Shanghai, CN 200041'], phone: '+86 21.6031.6600' },
      { name: 'Shenzhen, CN', lat: 22.54, lon: 114.06, tz: 'Asia/Shanghai', addr: ['Gemdale Center, Units 1806-09,', 'Jintian Road, Futian District, Shenzhen, CN 518048'], phone: '+86 755.2151.8666' },
      { name: 'Tokyo, JP', lat: 35.67, lon: 139.74, tz: 'Asia/Tokyo', addr: ['Akasaka Intercity 3F,', '1-11-44 Akasaka, Minato-ku, Tokyo, JP 107-0052'], phone: '+81 3.3568.7500' },
    ],
  },
  emea: {
    label: 'EMEA', view: [44, 10],
    card: { title: 'Amsterdam (Europe HQ)', img: 'region-emea.jpg', alt: 'Canal houses in Amsterdam',
      addr: ['Alpha Tower, 22nd Floor, De Entree 45,', 'Amsterdam, NL 1101 BH'], phone: '+31 23.750.4000', mail: 'amsterdam@nfsmith.com',
      lat: 52.31, lon: 4.95, tz: 'Europe/Amsterdam' },
    offices: [
      { name: 'Haarlem · Operational Hub', hub: true, lat: 52.39, lon: 4.66, tz: 'Europe/Amsterdam', addr: ['Nijverheidsweg 2,', 'Haarlem, NL 2031 CP'] },
      { name: 'Berlin, DE', lat: 52.51, lon: 13.39, tz: 'Europe/Berlin', addr: ['Taubenstraße 20, 4th Floor,', 'Berlin, DE 10117'], phone: '+49 30.915.8051' },
      { name: 'Cluj-Napoca, RO', lat: 46.77, lon: 23.6, tz: 'Europe/Bucharest', addr: ['The Office, Building C-D, Ground Floor,', 'Bd. 21 Decembrie 1989 No. 77, Cluj-Napoca, RO 400604'], phone: '+40 364.413.701' },
      { name: 'Maidenhead, UK', lat: 51.52, lon: -0.72, tz: 'Europe/London', addr: ['Park House, 2nd Floor, Park Street,', 'Maidenhead, UK SL6 1SL'], phone: '+44 20.4520.2855' },
      { name: 'Munich, DE', lat: 48.12, lon: 11.6, tz: 'Europe/Berlin', addr: ['Balanstraße 73, Building 20,', 'Munich, DE 81541'], phone: '+49 30.9158.0555' },
    ],
  },
};
const REGION_ORDER = ['americas', 'apac', 'emea'];
const VIEW_ALL = [18, -30];

// local time, abbreviated the way the Figma comp shows it (6:01 AM CDT)
const TZ_ABBR = { 'America/Sao_Paulo': 'BRT', 'America/Mexico_City': 'CST', 'Asia/Hong_Kong': 'HKT', 'Asia/Singapore': 'SGT', 'Asia/Kolkata': 'IST',
  'Asia/Kuala_Lumpur': 'MYT', 'Asia/Seoul': 'KST', 'Asia/Shanghai': 'CST', 'Asia/Tokyo': 'JST' };
const clockFmt = {};
function localTime(tz) {
  if (!clockFmt[tz]) {
    const us = tz.startsWith('America/') && !TZ_ABBR[tz];
    clockFmt[tz] = {
      t: new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: tz }),
      z: TZ_ABBR[tz] || new Intl.DateTimeFormat(us ? 'en-US' : 'en-GB', { timeZone: tz, timeZoneName: 'short' }),
    };
  }
  const f = clockFmt[tz], now = new Date();
  const zone = typeof f.z === 'string' ? f.z : (f.z.formatToParts(now).find((p) => p.type === 'timeZoneName') || {}).value || '';
  return `${f.t.format(now)} ${zone}`;
}

/* ---------------------------------------------------------
   5. Global reach — region tabs; per region a wide HQ card,
      then its offices in three columns (Figma 3086:9520).
      Rows rise in when a region opens; the card photo eases in
      and drifts as it passes.
   --------------------------------------------------------- */
(() => {
  const section = $('.reach');
  const list = $('#offices');
  const tabs = $$('.reach__tab');
  const tel = (s) => 'tel:' + s.replace(/[^\d+]/g, '');
  const esc = (l) => l.replace(/&/g, '&amp;');
  const addr = (lines) => lines.map(esc).join('<br />');

  function officeHTML(o) {
    return `<article class="office">
        <div class="office__head"><h3 class="office__name">${o.name}</h3><time class="office__time" data-tz="${o.tz}"></time></div>
        <p class="office__addr">${addr(o.addr)}</p>
        ${o.phone ? `<a class="office__phone" href="${tel(o.phone)}">${o.phone}</a>` : ''}
      </article>`;
  }
  function regionHTML(r) {
    const R = REGIONS[r], c = R.card;
    // offices fill the three columns top to bottom, in order (as in Figma)
    const per = Math.ceil(R.offices.length / 3);
    const cols = [0, 1, 2].map((k) => R.offices.slice(k * per, (k + 1) * per));
    return `<div class="region" data-region="${r}">
      <article class="region-card" aria-label="${c.title}">
        <div class="region-card__img"><img src="../../assets/img/locations/${c.img}" alt="${c.alt}" loading="lazy"${c.pos ? ` style="object-position:${c.pos}"` : ''} /></div>
        <div class="region-card__body">
          <h2 class="region-card__title">${c.title}</h2>
          <p class="region-card__addr">${esc(c.addr.join(' ').replace(/,\s*$/, ''))}</p>
          <p class="region-card__contact"><a href="${tel(c.phone)}">${c.phone}</a><a href="mailto:${c.mail}">${c.mail}</a></p>
        </div>
      </article>
      <div class="offices">${cols.map((col) => `<div class="offices__col">${col.map(officeHTML).join('')}</div>`).join('')}</div>
    </div>`;
  }
  const tickClocks = () => $$('.office__time', list).forEach((t) => { t.textContent = localTime(t.dataset.tz); });
  setInterval(tickClocks, 15000);

  let region = null, fx = [];
  function renderList(r) {
    fx.forEach((t) => t.kill()); fx = [];
    list.innerHTML = (r === 'all' ? REGION_ORDER : [r]).map(regionHTML).join('');
    tickClocks();
    ScrollTrigger.refresh();
    if (reduceMotion) return;
    $$('.region', list).forEach((reg, k) => {
      const card = $('.region-card', reg), img = $('.region-card__img img', reg);
      const body = $$('.region-card__body > *', reg), rows = $$('.office', reg);
      const first = k === 0;   // the first region is on screen: play now; the others play as they arrive
      const st = (el) => (first ? {} : { scrollTrigger: { trigger: el, start: 'top 85%' } });
      fx.push(gsap.fromTo(card, { autoAlpha: 0, y: 32 }, { autoAlpha: 1, y: 0, duration: 0.8, ease: 'power3.out', ...st(card) }));
      fx.push(gsap.fromTo(img, { scale: 1.12 }, { scale: 1, duration: 1.6, ease: 'expo.out', ...st(card) }));
      fx.push(gsap.fromTo(body, { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.7, stagger: 0.07, delay: 0.25, ease: 'power3.out', ...st(card) }));
      // the photo drifts inside its frame as the card passes
      fx.push(gsap.fromTo(img, { yPercent: -4 }, { yPercent: 4, ease: 'none', scrollTrigger: { trigger: card, start: 'top bottom', end: 'bottom top', scrub: true } }));
      // offices rise in column by column, row by row
      fx.push(gsap.fromTo(rows, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.6, ease: 'power3.out', stagger: 0.05,
        scrollTrigger: { trigger: $('.offices', reg), start: 'top 88%' } }));
    });
  }

  function setRegion(r, { scroll = false } = {}) {
    if (r === region) return;
    region = r;
    tabs.forEach((t) => {
      const on = t.dataset.region === r;
      t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1;
    });
    list.setAttribute('aria-labelledby', `tab-${r}`);
    const apply = () => renderList(r);
    if (reduceMotion || !list.children.length) apply();
    else gsap.to(list.children, { autoAlpha: 0, y: -12, duration: 0.2, ease: 'power1.in', overwrite: true, onComplete: apply });
    // bring the top of the list back into view if the reader was further down
    const top = section.getBoundingClientRect().top + window.scrollY;
    if (scroll && window.scrollY > top + 200) scrollToY(top);
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => setRegion(t.dataset.region, { scroll: true }));
    t.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      const n = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
      n.focus(); setRegion(n.dataset.region);
    });
  });

  // title: words rise in
  const words = splitWords($('.reach__title'), true);
  if (!reduceMotion) {
    gsap.from(words, { yPercent: 110, duration: 1, ease: 'expo.out', stagger: 0.06, delay: 0.15 });
    gsap.from(tabs, { autoAlpha: 0, y: 12, duration: 0.6, ease: 'power3.out', stagger: 0.06, delay: 0.5 });
  }

  const start = (location.hash || '').slice(1);
  setRegion(REGIONS[start] || start === 'all' ? start : 'americas');
})();

/* ---------------------------------------------------------
   6. Conversion — the photo drifts; the button opens the chat
   --------------------------------------------------------- */
(() => {
  if (!reduceMotion) gsap.fromTo('.lcta__img', { yPercent: 6 }, { yPercent: -6, ease: 'none', scrollTrigger: { trigger: '.lcta', start: 'top bottom', end: 'bottom top', scrub: true } });
  $('#ctaChat').addEventListener('click', () => { const b = $('#chatBtn'); if (b) b.click(); });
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
