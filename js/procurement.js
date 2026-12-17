/* =========================================================
   SMITH — Services / Procurement v3
   GSAP + ScrollTrigger + Lenis, three.js for one scene. No build.

   01  the page opens on the component-testing photo among six
       capability cards; scrolling flies the camera through the field
   01b the capabilities strip pins and slides sideways under its title
       (sm-module--built-differently, as on Smith Advantage)
   01c Todd's portrait opens from a card into the quote layout
   02  the live clock tilts up out of the dark
   03  Earth at night holds behind the five lifecycle stages
       stage; it plays on its own and follows hover / focus
   04  the background turns to paper; the photo is revealed by a mask
       rising from the bottom and the numbers count up
   05  the quality timeline slides under a fixed centre
   06  the market note and the next steps float out of depth
   ========================================================= */

gsap.registerPlugin(ScrollTrigger);
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smoother = (t) => t * t * t * (t * (t * 6 - 15) + 10);
const vw = () => document.documentElement.clientWidth;
const vh = () => window.innerHeight;

/* ---------- smooth scrolling ---------- */
let lenis = null;
if (!reduceMotion) {
  lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
} else {
  document.documentElement.classList.add('sv-static');
}

/* ---------- canvas scale ---------- */
function fit() {
  const w = vw(), h = vh();
  const root = document.documentElement.style;
  root.setProperty('--s', Math.min(w / 1440, h / 900).toFixed(4));
  root.setProperty('--sw', (w / 1440).toFixed(4));
  root.setProperty('--sy', clamp(h / 900, 0.72, 1.2).toFixed(4));
  root.setProperty('--sp', Math.min(w / 1440, h / 1088).toFixed(4));    // the capabilities strip's 1440 × 1088 frame
  // the dial is 497px in the 1440 × 900 frame
  const dial = w <= 900 ? Math.min(w * 0.82, h * 0.5) : 497 * Math.min(w / 1440, h / 900);
  root.setProperty('--dk', (dial / 640).toFixed(4));
}
fit();
window.addEventListener('resize', fit);

/* ---------- header theme follows what is under the logo ---------- */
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

/* ---------- helpers ---------- */
function splitWords(el, mask = false) {
  const words = el.textContent.trim().split(/\s+/);
  el.textContent = '';
  words.forEach((w, i) => {
    const wd = document.createElement('span'); wd.className = 'wd'; wd.textContent = w;
    if (mask) { const wm = document.createElement('span'); wm.className = 'wm'; wm.appendChild(wd); el.appendChild(wm); } else el.appendChild(wd);
    if (i < words.length - 1) el.appendChild(document.createTextNode(' '));
  });
  return $$('.wd', el);
}
function prepLine(el) {
  el.setAttribute('pathLength', '1');
  el.setAttribute('stroke-dasharray', '1 1');
  el.setAttribute('stroke-dashoffset', '1');
  return el;
}
// crossfade a text block to new content
function swap(els, apply) {
  gsap.to(els, { autoAlpha: 0, y: -8, duration: 0.16, ease: 'power1.in', overwrite: true, onComplete: () => {
    apply();
    gsap.fromTo(els, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.45, stagger: 0.05, ease: 'power2.out' });
  } });
}
const fromTemplate = (id) => $$('li', $(id).content).map((li) => ({ title: $('b', li).textContent, text: $('span', li).textContent }));
const bg = $('#svBg');
const NAVY = getComputedStyle(document.documentElement).getPropertyValue('--navy').trim() || '#00253e';
const PAPER = getComputedStyle(document.documentElement).getPropertyValue('--paper').trim() || '#f0f1eb';

/* ---------- live clock data (02) ---------- */
const tzSec = $('#time-zones');
const offices = $$('.tz-office', tzSec);
const arcs = $$('.tz__hours', tzSec);
const hand = $('#tzHand');
const tzParts = (zone, d) => {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: zone, hour: '2-digit', minute: '2-digit', weekday: 'short', hourCycle: 'h23' }).formatToParts(d).map((x) => [x.type, x.value]));
  return { h: +p.hour, m: +p.minute, wd: p.weekday };
};
function clockState(d = new Date()) {
  const utcH = d.getUTCHours() + d.getUTCMinutes() / 60;
  const desks = offices.map((o) => {
    const { h, m, wd } = tzParts(o.dataset.tz, d);
    let off = (h + m / 60) - utcH; if (off > 12) off -= 24; if (off < -12) off += 24;
    const open = !['Sat', 'Sun'].includes(wd) && h >= 8 && h < 18;
    return { time: `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`, open, startUtc: (8 - off + 24) % 24 };
  });
  return { utcH, utc: `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`, desks };
}
// the visitor's nearest Smith office, picked from the browser's time zone (no IP
// lookup): same zone first, then the closest UTC offset on the same continent.
// ?tz=Europe/London previews another visitor. The live site can use the CDN's
// country header instead.
const SMITH_OFFICES = [
  ['Houston', 'America/Chicago'], ['Austin', 'America/Chicago'], ['New York', 'America/New_York'], ['Tampa', 'America/New_York'],
  ['Guadalajara', 'America/Mexico_City'], ['São Paulo', 'America/Sao_Paulo'],
  ['Amsterdam', 'Europe/Amsterdam'], ['London', 'Europe/London'], ['Munich', 'Europe/Berlin'], ['Berlin', 'Europe/Berlin'], ['Cluj-Napoca', 'Europe/Bucharest'],
  ['Hong Kong', 'Asia/Hong_Kong'], ['Singapore', 'Asia/Singapore'], ['Shenzhen', 'Asia/Shanghai'], ['Shanghai', 'Asia/Shanghai'], ['Taipei', 'Asia/Taipei'],
  ['Seoul', 'Asia/Seoul'], ['Tokyo', 'Asia/Tokyo'], ['Penang', 'Asia/Kuala_Lumpur'], ['Bengaluru', 'Asia/Kolkata'],
];
const d0 = () => new Date();
const utcOffset = (zone, d) => { const { h, m } = tzParts(zone, d); let o = h + m / 60 - (d.getUTCHours() + d.getUTCMinutes() / 60); if (o > 12) o -= 24; if (o < -12) o += 24; return o; };
const nearest = (() => {
  let zone = new URLSearchParams(location.search).get('tz');
  try { if (zone) new Intl.DateTimeFormat('en', { timeZone: zone }); } catch (e) { zone = null; }
  zone = zone || Intl.DateTimeFormat().resolvedOptions().timeZone;
  if (!zone) return null;
  const exact = SMITH_OFFICES.find((o) => o[1] === zone);
  if (exact) return exact;
  const d = new Date(), mine = utcOffset(zone, d), area = zone.split('/')[0];
  const pool = SMITH_OFFICES.filter((o) => o[1].split('/')[0] === area);
  return (pool.length ? pool : SMITH_OFFICES).reduce((best, o) => (Math.abs(utcOffset(o[1], d) - mine) < Math.abs(utcOffset(best[1], d) - mine) ? o : best));
})();
const nearEl = $('#tzNear');
function paintNear(d) {
  if (!nearest || !nearEl) return;
  const { h, m, wd } = tzParts(nearest[1], d);
  nearEl.hidden = false;
  nearEl.classList.toggle('is-open', !['Sat', 'Sun'].includes(wd) && h >= 8 && h < 18);
  $('#tzNearName').textContent = nearest[0];
  $('#tzNearTime').textContent = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}
const handAngle = (utcH) => (utcH / 24) * 360;
function paintText(st) {
  $('#tzUtc').textContent = `${st.utc} UTC`;
  $('#tzDesks').textContent = `${st.desks.filter((x) => x.open).length} of ${offices.length} hubs open`;
  paintNear(d0());
  st.desks.forEach((x, i) => {
    offices[i].classList.toggle('is-open', x.open);
    $('time', offices[i]).textContent = x.time;
    arcs[i].classList.toggle('is-closed', !x.open);
  });
}
const tzNow = clockState();
paintText(tzNow);
tzNow.desks.forEach((x, i) => {
  const a = arcs[i], r = +a.getAttribute('r'), C = 2 * Math.PI * r;
  a.dataset.len = (10 / 24) * C; a.dataset.c = C;
  a.setAttribute('transform', `rotate(${(x.startUtc / 24) * 360 - 90} 320 320)`);
  a.setAttribute('stroke-dasharray', `${reduceMotion ? a.dataset.len : 0} ${C}`);
  // the hub's name, level, in a small navy chip that sits on its ring (Figma sv3 / 05):
  // placed at a set angle past the start of its working day, so it follows the arc
  // through daylight-saving changes; drawn above the hand
  const LAB = [{ deg: 78, dr: 11.4 }, { deg: 54.4, dr: -18.8 }, { deg: 34.1, dr: 3.2 }][i];
  const name = $('span', offices[i]).textContent.toUpperCase();
  const phi = ((x.startUtc / 24) * 360 - 90 + LAB.deg) * Math.PI / 180, lr = r + LAB.dr;
  const lx = 320 + lr * Math.cos(phi), ly = 320 + lr * Math.sin(phi);
  const w = name.length * 13 * 0.68 - 13 * 0.08, h = 16, pad = 2.6;
  const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  g.setAttribute('class', 'tz__lab');
  const bgRect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
  bgRect.setAttribute('x', (lx - w / 2 - pad).toFixed(1));
  bgRect.setAttribute('y', (ly - h / 2 - pad).toFixed(1));
  bgRect.setAttribute('width', (w + 2 * pad).toFixed(1));
  bgRect.setAttribute('height', (h + 2 * pad).toFixed(1));
  const t = document.createElementNS('http://www.w3.org/2000/svg', 'text');
  t.setAttribute('x', lx.toFixed(1));
  t.setAttribute('y', ly.toFixed(1));
  t.setAttribute('text-anchor', 'middle');
  t.textContent = name;
  g.append(bgRect, t);
  a.parentNode.appendChild(g);
});
hand.setAttribute('transform', `rotate(${handAngle(tzNow.utcH) - (reduceMotion ? 0 : 140)} 320 320)`);
setInterval(() => paintText(clockState()), 30000);

/* ---------- metric counters (04) ---------- */
const metrics = $$('.sv-metric b');
function paintMetrics(t) {
  metrics.forEach((b, i) => {
    const to = +b.dataset.to, from = b.dataset.from ? +b.dataset.from : 0;
    const k = clamp(t * 2.2 - i * 0.45, 0, 1);
    const v = Math.round(lerp(from, to, gsap.parseEase('power2.out')(k)));
    b.textContent = `${b.dataset.pre || ''}${to === 1 ? Math.max(1, v) : v}${b.dataset.post || ''}`;
  });
}

/* =========================================================
   03 — the lifecycle: Earth at night holds behind the stages;
   the stage crossing the middle of the screen is marked red.
   ========================================================= */
// set up after the pinned scenes above it, so its triggers include their pin spacing
function initCycle() {
  // the stage crossing the middle of the screen gets the red marker
  $$('.sv-cycle__item').forEach((li) => ScrollTrigger.create({ trigger: li, start: 'top 55%', end: 'bottom 55%', toggleClass: 'is-on' }));
  if (reduceMotion) return;
  // the globe settles in from a slight zoom as the section arrives,
  // then drifts up a touch while the stages are read
  const globe = $('#svGlobe');
  gsap.fromTo(globe, { scale: 1.14, autoAlpha: 0 }, {
    scale: 1.02, autoAlpha: 1, ease: 'none',
    scrollTrigger: { trigger: '#lifecycle', start: 'top 85%', end: 'top 0%', scrub: 0.8 },
  });
  gsap.fromTo(globe, { yPercent: 0 }, {
    yPercent: -4, ease: 'none', immediateRender: false,
    scrollTrigger: { trigger: '#lifecycle', start: 'top 0%', end: 'bottom bottom', scrub: true },
  });
}

if (!reduceMotion) {
  /* =======================================================
     01 — the field → each capability → Todd
     ======================================================= */
  const intro = $('#top');
  const world = $('#svWorld');
  const cards = $$('.sv-card', world);
  const hero = $('.sv-card--hero');
  const titleWords = splitWords($('#svTitle'), true);

  /* geometry, measured from the Figma frame (1440 × 900):
     a card's width there gives its depth (perspective P), its centre
     gives its place in the world */
  const P = 1000, HERO_W = 438, THROUGH = 9400;              // camera depth that has passed every card
  let G = {};
  function measure() {
    const W = vw(), H = vh();
    const small = W < 720;
    const sx = small ? W / 820 : W / 1440, sy = H / 900;
    const s = small ? sx : Math.min(sx, sy);
    G.w0 = HERO_W * s;
    world.style.setProperty('--w0', `${G.w0}px`);
    cards.forEach((c) => {
      const fw = +c.dataset.fw, k = fw / HERO_W;
      c._z = c === hero ? 0 : P * (1 - 1 / k);
      c._x = ((+c.dataset.fx - 720) * sx) / k;
      c._y = ((+c.dataset.fy - 450) * sy) / k;
      c.style.transform = `translate3d(${c._x.toFixed(1)}px, ${c._y.toFixed(1)}px, ${c._z.toFixed(1)}px)`;
    });
  }
  // desktop: the camera flies through the field (pinned). Phones: Figma mobile V3, a still
  // composition on one screen (css places the cards); they settle in and drift apart as it scrolls away
  const heroMM = gsap.matchMedia();
  heroMM.add('(min-width: 721px)', () => {
    measure();

    // scroll pushes the camera through the field (cam.f 0 → 1): the cards rush past and are gone
    const cam = { f: 0, reveal: 0, introZ: -2600 };
    function paintWorld() {
      const z = THROUGH * smoother(cam.f) + cam.introZ;
      world.style.transform = `translate3d(0, 0, ${z.toFixed(1)}px)`;
      cards.forEach((card) => {
        const eff = card._z + z;                                    // > 0: in front of the screen plane
        let o = clamp((eff + 15000) / 3000, 0, 1);                  // out of the distance
        o *= clamp((760 - eff) / 360, 0, 1);                        // gone before it reaches the camera
        if (card !== hero) o *= cam.reveal;
        card.style.opacity = o.toFixed(3);
        card.style.visibility = o < 0.01 ? 'hidden' : 'visible';
      });
    }

    // arrival: the field drifts in out of depth, the headline rises
    gsap.to(cam, { introZ: 0, reveal: 1, duration: 2.4, ease: 'expo.out', delay: 0.1, onUpdate: paintWorld });
    paintWorld();

    gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: intro, start: 'top top', end: '+=140%', pin: true, scrub: 0.6, invalidateOnRefresh: true, onRefresh: () => { measure(); paintWorld(); } },
    })
      .to('#svTitle', { autoAlpha: 0, y: -60, duration: 0.25, ease: 'power2.in' }, 0)
      .to(cam, { f: 1, duration: 1, onUpdate: paintWorld }, 0.05);
    return () => { gsap.set(cards, { clearProps: 'transform,opacity,visibility' }); world.style.transform = ''; };
  });
  heroMM.add('(max-width: 720px)', () => {
    gsap.from(cards, { autoAlpha: 0, scale: 0.85, duration: 1.4, stagger: 0.07, ease: 'expo.out', delay: 0.1 });
    cards.forEach((c) => {
      const w = parseFloat(getComputedStyle(c).getPropertyValue('--mw')) || 60;   // nearer (bigger) cards move more
      gsap.to(c, { y: -w * 0.8, ease: 'none', scrollTrigger: { trigger: intro, start: 'top top', end: 'bottom top', scrub: true } });
    });
    gsap.to('#svTitle', { y: -60, autoAlpha: 0, ease: 'none', scrollTrigger: { trigger: intro, start: 'top top', end: '55% top', scrub: true } });
  });
  gsap.from(titleWords, { yPercent: 110, duration: 1.1, stagger: 0.035, ease: 'expo.out', delay: 0.5 });

  /* =======================================================
     01b — the capabilities strip: the section pins and the six
     columns slide sideways under the title; photos drift inside
     their frames and the dotted visuals turn slightly.
     Phones: a swipeable row (css), the columns rise in.
     ======================================================= */
  const builtWords = splitWords($('#svBuiltTitle'));
  gsap.fromTo(builtWords, { opacity: 0.15 }, { opacity: 1, stagger: 0.1, ease: 'none', scrollTrigger: { trigger: '#svBuiltTitle', start: 'top 85%', end: 'top 35%', scrub: true } });
  gsap.from('.sv-pcol', { y: 60, autoAlpha: 0, duration: 1, stagger: 0.08, ease: 'power3.out', scrollTrigger: { trigger: '.sv-built', start: 'top 70%' } });
  gsap.matchMedia().add('(min-width: 721px)', () => {
    const track = $('#svBuiltTrack');
    const SP = () => Math.min(vw() / 1440, vh() / 1088);
    // canvas px: travel until the last column ends 48px in from the viewport's right edge
    const travel = () => Math.max(0, 48 + track.scrollWidth - (vw() - 48) / SP());
    gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: {
      trigger: '.sv-built', start: 'top top', end: () => '+=' + Math.round(travel() * 1.6 * SP()),
      pin: true, scrub: 0.8, invalidateOnRefresh: true,
    } })
      .to(track, { x: () => -travel(), duration: 1 }, 0)
      .fromTo('.sv-pcol__photo img', { xPercent: -6, scale: 1.12 }, { xPercent: 6, scale: 1.12, duration: 1 }, 0)
      .fromTo('.sv-pcol__dots', { rotate: -4, scale: 1.04 }, { rotate: 3, scale: 1, duration: 1 }, 0);
  });

  /* =======================================================
     01c — Todd: his portrait card opens out into the landscape
     layout of sv3 / 04, the quote lights up word by word
     ======================================================= */
  const quoteWords = splitWords($('#svQuote'));
  // a portrait card in the centre, the size the last card of the field had
  const cardBox = () => { const s = Math.min(vw() / 1440, vh() / 900), w = (vw() < 720 ? 0.62 * vw() : 300 * s), h = w * 1.25; return { left: (vw() - w) / 2, top: (vh() - h) / 2, width: w, height: h }; };
  // where it settles: the landscape portrait of sv2 / 04, read from the css layout
  const toddBox = () => {
    const m = $('#svVoiceMedia'), keep = ['left', 'top', 'width', 'height'].map((k) => m.style[k]);
    m.style.left = m.style.top = m.style.width = m.style.height = '';
    const b = { left: m.offsetLeft, top: m.offsetTop, width: m.offsetWidth, height: m.offsetHeight };
    ['left', 'top', 'width', 'height'].forEach((k, i) => { m.style[k] = keep[i]; });
    return b;
  };
  const mm = gsap.matchMedia();
  mm.add('(min-width: 721px)', () => {
  gsap.set('#svVoiceContent figcaption, .sv-pill, #svQuote', { autoAlpha: 0 });
  gsap.set(quoteWords, { opacity: 0.12 });
  gsap.timeline({ scrollTrigger: { trigger: '#leader', start: 'top 80%', end: 'top top', scrub: 0.6, invalidateOnRefresh: true } })
    .set('#svVoiceMedia', { left: () => cardBox().left, top: () => cardBox().top, width: () => cardBox().width, height: () => cardBox().height }, 0)
    .fromTo('#svVoiceMedia', { clipPath: 'inset(100% 0% 0% 0% round 16px)' }, { clipPath: 'inset(0% 0% 0% 0% round 16px)', duration: 1, ease: 'power2.out' }, 0);
  gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: { trigger: '#leader', start: 'top top', end: '+=160%', pin: true, scrub: 0.6, invalidateOnRefresh: true },
  })
    .fromTo('#svVoiceMedia', {
      left: () => cardBox().left, top: () => cardBox().top, width: () => cardBox().width, height: () => cardBox().height,
    }, { left: () => toddBox().left, top: () => toddBox().top, width: () => toddBox().width, height: () => toddBox().height, duration: 1.4, ease: 'power2.inOut', immediateRender: false }, 0)
    .fromTo('#svVoiceMedia img', { objectPosition: '50% 50%' }, { objectPosition: '50% 33%', duration: 1.4, ease: 'power2.inOut', immediateRender: false }, 0)
    .fromTo('#svVoiceShade', { opacity: 0 }, { opacity: 1, duration: 1, immediateRender: false }, 0.5)
    .fromTo('#svQuote', { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.5, immediateRender: false }, 0.8)
    .fromTo(quoteWords, { opacity: 0.12 }, { opacity: 1, stagger: 0.06, duration: 0.3, immediateRender: false }, 1.1)
    .fromTo('#svVoiceContent figcaption, .sv-pill', { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, stagger: 0.15, duration: 0.5, immediateRender: false }, 2.7)
    .to({}, { duration: 0.6 });
  });
  // phones (Figma mobile V3): no pin; the portrait rises in from a mask and the quote lights up as it is read
  mm.add('(max-width: 720px)', () => {
    gsap.fromTo('#svVoiceMedia', { clipPath: 'inset(100% 0% 0% 0% round 16px)' }, { clipPath: 'inset(0% 0% 0% 0% round 16px)', ease: 'power2.out', scrollTrigger: { trigger: '#svVoiceMedia', start: 'top 90%', end: 'top 45%', scrub: 0.6 } });
    gsap.fromTo('#svVoiceMedia img', { scale: 1.2 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '#svVoiceMedia', start: 'top bottom', end: 'bottom top', scrub: true } });
    gsap.fromTo(quoteWords, { opacity: 0.12 }, { opacity: 1, stagger: 0.06, ease: 'none', scrollTrigger: { trigger: '#svQuote', start: 'top 85%', end: 'bottom 55%', scrub: true } });
    gsap.from('#svVoiceContent figcaption', { autoAlpha: 0, y: 16, duration: 0.6, ease: 'power2.out', scrollTrigger: { trigger: '#svVoiceContent figcaption', start: 'top 92%' } });
  });

  /* =======================================================
     02 — the live clock
     ======================================================= */
  const dial = $('#svDialWrap');
  const rings = $$('.tz__ring', tzSec).map(prepLine);
  const tzTitle = splitWords($('#tzTitle'));
  const checks = $$('.sv-checks li', tzSec);
  const rot = { a: handAngle(tzNow.utcH) - 140 };
  mm.add('(min-width: 721px)', () => {
  gsap.set(dial, { rotateX: 58, scale: 0.72, z: -300, autoAlpha: 0, transformOrigin: '50% 60%' });
  gsap.set(['.tz__readout', '.tz__hour', '.tz__lab'], { autoAlpha: 0 });
  gsap.set([...offices, nearEl, ...checks], { autoAlpha: 0, y: 24 });
  gsap.timeline({ scrollTrigger: { trigger: tzSec, start: 'top bottom', end: 'top top', scrub: 0.6 } })
    .fromTo(tzTitle, { opacity: 0.12 }, { opacity: 1, stagger: 0.1, ease: 'none' }, 0.3)
    // explicit from/to values on both timelines: they share the dial, so neither may
    // record its start from whatever the other left behind (that left it squashed)
    .fromTo(dial, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.6, immediateRender: false }, 0.3)
    .fromTo(dial, { rotateX: 58, scale: 0.72, z: -300 }, { rotateX: 30, scale: 0.86, z: -120, duration: 0.7, ease: 'none', immediateRender: false }, 0.3)
    .to([...offices, nearEl], { autoAlpha: 1, y: 0, stagger: 0.06, duration: 0.4 }, 0.6);
  gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: tzSec, start: 'top top', end: '+=260%', pin: true, scrub: 0.6 } })
    .fromTo(dial, { rotateX: 30, scale: 0.86, z: -120, autoAlpha: 1 }, { rotateX: 0, scale: 1, z: 0, autoAlpha: 1, duration: 1, ease: 'power2.out', immediateRender: false }, 0)
    .to(rings, { attr: { 'stroke-dashoffset': 0 }, stagger: 0.08, duration: 0.8 }, 0)
    .to(arcs, { attr: { 'stroke-dasharray': (i, a) => `${a.dataset.len} ${a.dataset.c}` }, stagger: 0.1, duration: 0.7 }, 0.6)
    .to(rot, { a: handAngle(tzNow.utcH), duration: 1.2, ease: 'power3.out', onUpdate: () => hand.setAttribute('transform', `rotate(${rot.a} 320 320)`) }, 0.7)
    .to(['.tz__readout', '.tz__hour', '.tz__lab'], { autoAlpha: 1, stagger: 0.05, duration: 0.4 }, 1)
    .to(checks, { autoAlpha: 1, y: 0, stagger: 0.12, duration: 0.5 }, 1.1)
    .to({}, { duration: 0.8 })
    // out: the load animation runs backwards (labels go, working days retract,
    // the hand swings back, the rings undraw) and the dial fades, no zoom, while
    // the lifecycle already slides up over the clock (the pin's last screen, css)
    .to(['.sv-clock__title', '.sv-offices', '.sv-checks'], { autoAlpha: 0, y: -50, duration: 0.35, ease: 'power2.in' }, 3.0)
    .to(['.tz__readout', '.tz__hour', '.tz__lab'], { autoAlpha: 0, duration: 0.2 }, 3.3)
    .to(arcs, { attr: { 'stroke-dasharray': (i, a) => `0 ${a.dataset.c}` }, stagger: { each: 0.04, from: 'end' }, duration: 0.3, ease: 'power2.in' }, 3.32)
    .to(rot, { a: handAngle(tzNow.utcH) - 140, duration: 0.35, ease: 'power2.in', onUpdate: () => hand.setAttribute('transform', `rotate(${rot.a} 320 320)`) }, 3.32)
    .to(rings, { attr: { 'stroke-dashoffset': 1 }, stagger: { each: 0.04, from: 'end' }, duration: 0.35, ease: 'power2.in' }, 3.4)
    .to(dial, { autoAlpha: 0, duration: 0.25, ease: 'power1.in' }, 3.65)
    .to({}, { duration: 1.7 }, 2.7);
  document.body.classList.add('sv-clock-overlap');
  return () => document.body.classList.remove('sv-clock-overlap');
  });
  // phones: a reading section, no pin. The dial lies back and stands up as it
  // scrolls in, its rings and working days draw, the hand swings to now
  mm.add('(max-width: 720px)', () => {
    gsap.fromTo(tzTitle, { opacity: 0.12 }, { opacity: 1, stagger: 0.1, ease: 'none', scrollTrigger: { trigger: '#tzTitle', start: 'top 85%', end: 'top 40%', scrub: true } });
    gsap.from(offices, { autoAlpha: 0, y: 16, stagger: 0.06, duration: 0.6, ease: 'power2.out', scrollTrigger: { trigger: '.sv-offices', start: 'top 90%' } });
    gsap.set(['.tz__readout', '.tz__hour', '.tz__lab'], { autoAlpha: 0 });
    gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: dial, start: 'top 95%', end: 'center 50%', scrub: 0.6 } })
      .fromTo(dial, { rotateX: 50, scale: 0.8, autoAlpha: 0, transformOrigin: '50% 60%' }, { rotateX: 0, scale: 1, autoAlpha: 1, duration: 1, ease: 'power2.out' }, 0)
      .to(rings, { attr: { 'stroke-dashoffset': 0 }, stagger: 0.08, duration: 0.8 }, 0.1)
      .to(arcs, { attr: { 'stroke-dasharray': (i, a) => `${a.dataset.len} ${a.dataset.c}` }, stagger: 0.1, duration: 0.7 }, 0.5)
      .to(rot, { a: handAngle(tzNow.utcH), duration: 1, ease: 'power3.out', onUpdate: () => hand.setAttribute('transform', `rotate(${rot.a} 320 320)`) }, 0.6)
      .to(['.tz__readout', '.tz__hour', '.tz__lab'], { autoAlpha: 1, stagger: 0.05, duration: 0.4 }, 0.9);
    checks.forEach((li) => gsap.from(li, { autoAlpha: 0, y: 24, duration: 0.7, ease: 'power3.out', scrollTrigger: { trigger: li, start: 'top 92%' } }));
  });

  /* =======================================================
     03 — lifecycle copy rises in with the board
     ======================================================= */
  gsap.fromTo('#svCycleTitle', { autoAlpha: 0, y: 40 }, {
    autoAlpha: 1, y: 0, ease: 'power2.out',
    scrollTrigger: { trigger: '#lifecycle', start: 'top 70%', end: 'top 20%', scrub: 0.6 },
  });
  // each stage rises in once as it reaches the screen, then stays put to be read
  $$('.sv-cycle__item').forEach((li) => gsap.fromTo(li, { autoAlpha: 0, y: 48 }, {
    autoAlpha: 1, y: 0, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: li, start: 'top 90%', once: true },
  }));

  /* =======================================================
     04 — proof on paper: the video rises in full screen (mask from
     the bottom), then masks down into its place left of the metrics
     ======================================================= */
  const proof = $('#business');
  const bizTitle = splitWords($('#bizTitle'));
  const proofMedia = $('#svProofMedia');
  const proofSlot = $('#svProofSlot');
  const proofInner = $('.sv-proof__inner', proof);
  const metricRows = $$('.sv-metric', proof);
  const fullBox = () => ({ left: 0, top: 0, width: proofInner.clientWidth, height: proofInner.clientHeight });
  const slotBox = () => ({ left: proofSlot.offsetLeft, top: proofSlot.offsetTop, width: proofSlot.offsetWidth, height: proofSlot.offsetHeight });
  mm.add('(min-width: 721px)', () => {
  proof.classList.add('is-fly');
  document.body.classList.add('sv-overlap');      // the proof screen overlaps the lifecycle's last screen (css)
  gsap.set(metricRows, { autoAlpha: 0, y: 40 });
  gsap.set(bizTitle, { opacity: 0.12 });
  gsap.set('#bizTitle', { autoAlpha: 0 });                  // hidden until the video has settled into its card
  paintMetrics(0);
  gsap.timeline({ scrollTrigger: { trigger: proof, start: 'top 75%', end: 'top top', scrub: 0.6 } })
    .fromTo(proofMedia, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1, ease: 'power2.out' }, 0)
    .fromTo('#svProofMedia video', { scale: 1.3, yPercent: 8 }, { scale: 1, yPercent: 0, duration: 1.2, ease: 'power2.out' }, 0);
  const mc = { t: 0 };
  gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: proof, start: 'top top', end: '+=230%', pin: true, scrub: 0.6, invalidateOnRefresh: true } })
    // the page turns to paper behind the full-screen video, where the change can't be seen
    .fromTo(bg, { backgroundColor: NAVY }, { backgroundColor: PAPER, duration: 0.3, immediateRender: false }, 0)
    // a beat of full-screen video, then it masks down into the slot on the left
    .fromTo(proofMedia, {
      left: () => fullBox().left, top: () => fullBox().top, width: () => fullBox().width, height: () => fullBox().height, borderRadius: 0,
    }, {
      left: () => slotBox().left, top: () => slotBox().top, width: () => slotBox().width, height: () => slotBox().height, borderRadius: 16,
      duration: 1.2, ease: 'power2.inOut', immediateRender: false,
    }, 0.35)
    .fromTo('#svProofMedia video', { objectPosition: '50% 50%' }, { objectPosition: '62% 50%', duration: 1.2, ease: 'power2.inOut', immediateRender: false }, 0.35)
    .fromTo('#bizTitle', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.15, immediateRender: false }, 1.0)
    .to(bizTitle, { opacity: 1, stagger: 0.08, duration: 0.5 }, 1.05)
    .to(metricRows, { autoAlpha: 1, y: 0, stagger: 0.25, duration: 0.5, ease: 'power2.out' }, 1.4)
    .to(mc, { t: 1, duration: 1.4, onUpdate: () => paintMetrics(mc.t) }, 1.4)
    .to({}, { duration: 0.5 })
    .to(proofInner, { autoAlpha: 0, y: -60, duration: 0.6, ease: 'power2.in' }, 3.3);
  return () => { proof.classList.remove('is-fly'); document.body.classList.remove('sv-overlap'); };
  });
  // phones: the section is paper (css), the video rises in from a mask,
  // the title lights up and each figure counts up as its row arrives
  mm.add('(max-width: 720px)', () => {
    paintMetrics(0);
    gsap.fromTo(proofMedia, { clipPath: 'inset(100% 0% 0% 0% round 16px)' }, { clipPath: 'inset(0% 0% 0% 0% round 16px)', ease: 'power2.out', scrollTrigger: { trigger: proofMedia, start: 'top 90%', end: 'top 40%', scrub: 0.6 } });
    gsap.fromTo(bizTitle, { opacity: 0.12 }, { opacity: 1, stagger: 0.1, ease: 'none', scrollTrigger: { trigger: '#bizTitle', start: 'top 85%', end: 'top 45%', scrub: true } });
    const mt = { t: 0 };
    metricRows.forEach((row) => gsap.from(row, { autoAlpha: 0, y: 32, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: row, start: 'top 90%' } }));
    ScrollTrigger.create({ trigger: '.sv-metrics', start: 'top 85%', once: true, onEnter: () => gsap.to(mt, { t: 1, duration: 2.2, ease: 'none', onUpdate: () => paintMetrics(mt.t) }) });
  });

  /* =======================================================
     05 — confidence: the timeline slides under a fixed centre
     ======================================================= */
  const q = $('#quality');
  const confTitle = splitWords($('#confTitle'));
  const track = $('#svTrack');
  const lit = $('#svTrackLit');
  const stepEls = $$('.sv-step', q);
  const steps = fromTemplate('#svSteps');
  const stepText = $('#svStepText');
  // phones: the steps sit 120px apart (Figma mobile V3), so the neighbours either side stay on screen
  const GAP = () => (vw() <= 720 ? 120 : clamp(vw() * 0.34, 260, 500));
  stepEls.forEach((el, i) => el.style.setProperty('--i', i));
  const setGap = () => track.style.setProperty('--gap', `${GAP()}px`);
  setGap(); window.addEventListener('resize', setGap);
  const xFor = (p) => vw() / 2 - p * GAP();               // track x that puts step p at the centre
  let stepOn = -1;
  function alignText(i) {
    if (vw() <= 720) { stepText.style.left = ''; return; }   // centred under the line (css)
    const em = $('em', stepEls[i]);
    const left = vw() / 2 - em.offsetWidth / 2;
    stepText.style.left = `${Math.max(24, Math.min(left, vw() - stepText.offsetWidth - 24))}px`;
  }
  function paintTrack() {
    const x = gsap.getProperty(track, 'x');
    const p = (vw() / 2 - x) / GAP();                     // which step sits at the centre (fractional)
    // the lit line runs from the screen's left edge (or the first step) to the centre
    const from = Math.max(-x, 0);                        // in track units: screen edge or step 1
    lit.style.left = `${from}px`;
    lit.style.width = `${Math.max(0, vw() / 2 - x - from)}px`;
    const k = clamp(Math.round(p), 0, stepEls.length - 1);
    stepEls.forEach((el, i) => { el.classList.toggle('is-on', i === k); el.classList.toggle('is-past', i < k); });
    if (k !== stepOn) {
      const first = stepOn < 0; stepOn = k;
      const apply = () => { stepText.textContent = steps[stepOn].text; alignText(stepOn); };
      if (first) apply(); else swap([stepText], apply);
    }
  }
  gsap.set(track, { x: () => xFor(0) });
  gsap.set(['.sv-line', stepText, '#svQualityBtn'], { autoAlpha: 0 });
  // only desktop turns the page to paper behind the proof, so only desktop turns it back
  mm.add('(min-width: 721px)', () => {
    gsap.fromTo(bg, { backgroundColor: PAPER }, { backgroundColor: NAVY, ease: 'none', immediateRender: false, scrollTrigger: { trigger: q, start: 'top 95%', end: 'top 35%', scrub: true } });
  });
  gsap.timeline({ scrollTrigger: { trigger: q, start: 'top bottom', end: 'top top', scrub: 0.6 } })
    .fromTo(confTitle, { opacity: 0.12 }, { opacity: 1, stagger: 0.1, ease: 'none' }, 0.4)
    .to('.sv-line', { autoAlpha: 1, duration: 0.4 }, 0.6)
    .fromTo(track, { x: () => xFor(-1.2) }, { x: () => xFor(0), duration: 0.6, ease: 'power2.out', onUpdate: paintTrack, immediateRender: false }, 0.5)
    .to([stepText, '#svQualityBtn'], { autoAlpha: 1, stagger: 0.1, duration: 0.3 }, 0.8);
  // step to step with a pause at each, so every step reads at the centre
  const qt = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: q, start: 'top top', end: () => (vw() <= 720 ? '+=300%' : '+=420%'), pin: true, scrub: 0.6, invalidateOnRefresh: true } });
  for (let i = 1; i < stepEls.length; i++) {
    qt.to({}, { duration: 0.35 })
      .to(track, { x: () => xFor(i), duration: 0.65, ease: 'power2.inOut', onUpdate: paintTrack });
  }
  qt.to({}, { duration: 0.5 });
  paintTrack();
  window.addEventListener('resize', () => stepOn >= 0 && alignText(stepOn));

  /* =======================================================
     06 + 07 — the market note and next steps come forward
     ======================================================= */
  const watch = $('#watching');
  const watchTitle = splitWords($('#watchTitle'));
  gsap.fromTo('#svWatchMedia', { clipPath: 'inset(18% 14% 18% 14% round 24px)' }, { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none', scrollTrigger: { trigger: watch, start: 'top bottom', end: 'top top', scrub: true } });
  gsap.fromTo('#svWatchMedia img', { scale: 1.25 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: watch, start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.fromTo(watchTitle, { opacity: 0.12 }, { opacity: 1, stagger: 0.1, ease: 'none', scrollTrigger: { trigger: watch, start: 'top 40%', end: 'top -10%', scrub: true } });
  gsap.fromTo('#svByte', { rotateX: 32, z: -400, y: 160, autoAlpha: 0 }, { rotateX: 0, z: 0, y: 0, autoAlpha: 1, ease: 'power2.out', scrollTrigger: { trigger: watch, start: 'top 30%', end: 'top -30%', scrub: 0.6 } });
  $$('.sv-cta .cta__card').forEach((card, i) => {
    gsap.fromTo(card, { rotateX: 28, y: 140, z: -300, autoAlpha: 0, transformOrigin: '50% 100%' }, { rotateX: 0, y: 0, z: 0, autoAlpha: 1, ease: 'power2.out', scrollTrigger: { trigger: '#contact', start: `top ${95 - i * 6}%`, end: `top ${45 - i * 6}%`, scrub: 0.6 } });
  });
  gsap.fromTo('.sv-cta .cta__dots', { autoAlpha: 0 }, { autoAlpha: 1, scrollTrigger: { trigger: '#contact', start: 'top 60%', end: 'top 40%', scrub: true } });
} else {
  paintMetrics(1);
}
initCycle();

/* ---------- chat lifts above the footer ---------- */
const chatEl = $('#chatBtn');
ScrollTrigger.create({
  trigger: '.footer__meta', start: 'top bottom', end: 'max',
  onUpdate: (st) => chatEl.classList.toggle('is-lifted', st.progress > 0),
  onRefresh: (st) => chatEl.classList.toggle('is-lifted', st.progress > 0),
});

/* ---------- chat panel ---------- */
function reveal(el, from) { el.hidden = false; gsap.fromTo(el, from, { autoAlpha: 1, y: 0, scale: 1, duration: 0.35, ease: 'power3.out', clearProps: 'transform' }); }
function conceal(el, to, done) { gsap.to(el, { ...to, autoAlpha: 0, duration: 0.2, ease: 'power2.in', onComplete: () => { el.hidden = true; done && done(); } }); }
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
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !chatPanel.hidden) setChat(false); });

/* ---------- in-page anchors glide with Lenis ---------- */
$$('a[href^="#"]').forEach((a) => {
  const id = a.getAttribute('href');
  if (id.length < 2 || !document.querySelector(id)) return;
  a.addEventListener('click', (e) => { e.preventDefault(); if (lenis) lenis.scrollTo(id, { duration: 1.6 }); else document.querySelector(id).scrollIntoView({ behavior: 'smooth' }); });
});

/* ---------- Electronics / Solar switch ---------- */
$$('[data-site-switch]').forEach((link) => {
  link.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    document.body.classList.add('is-leaving');
    setTimeout(() => { window.location.href = link.href; }, reduceMotion ? 0 : 350);
  });
});
window.addEventListener('pageshow', () => document.body.classList.remove('is-leaving'));

/* ---------- header hides on the way down, returns on the way up ---------- */
(() => {
  const bar = $('.header');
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
    if (y < 120) return setHidden(false);
    setHidden(dy > 0);
  };
  if (lenis) lenis.on('scroll', onScroll); else window.addEventListener('scroll', onScroll, { passive: true });
  bar.addEventListener('focusin', () => setHidden(false));
})();

window.addEventListener('resize', () => ScrollTrigger.refresh());
if (document.fonts) document.fonts.ready.then(() => ScrollTrigger.refresh());
// late layout changes (photos, the video, the live clock times, fonts) push the
// sections down after the pins were measured; on phones that left the pinned
// confidence screen fixed on top of the lifecycle. Re-measure whenever the page
// height changes (refresh keeps the same spacer sizes, so this settles at once).
window.addEventListener('load', () => ScrollTrigger.refresh());
if ('ResizeObserver' in window) {
  let lastH = 0, roT = 0;
  new ResizeObserver(([e]) => {
    const h = Math.round(e.contentRect.height);
    if (Math.abs(h - lastH) < 2) return;
    lastH = h; clearTimeout(roT); roT = setTimeout(() => ScrollTrigger.refresh(), 150);
  }).observe(document.querySelector('main'));
}
