/* =========================================================
   SMITH — Company / Careers (Figma "About Us / Careers V2", 3038:13148)
   Shared helpers, header, footer and overlays come from js/about.js.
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
   4. Hero — the title rises, the circuit draws itself and the
      photo bubbles pop on along it; leaving the hero, the small
      bubbles drift up at their own depths
   --------------------------------------------------------- */
const heroTitle = $('#heroTitle');
const heroWords = splitWords(heroTitle, true);
gsap.set(heroTitle, { visibility: 'visible' });
const heroLine = prepLine($('.chero__line'));
const bubbles = $$('.chero__bubble');
if (!reduceMotion) {
  gsap.timeline({ delay: 0.15 })
    .from(heroWords, { yPercent: 110, duration: 1.1, stagger: 0.05, ease: 'expo.out' }, 0.1)
    .to(heroLine, { ...DRAWN, duration: 1.6, ease: 'power2.inOut' }, 0.4)
    .from('.chero__node', { scale: 0, rotation: 45, duration: 0.6, stagger: 0.25, ease: 'back.out(2.6)' }, 0.9)
    .from(bubbles, { scale: 0, autoAlpha: 0, duration: 1, stagger: 0.14, ease: 'back.out(1.6)' }, 0.7)
    .from('.chero__foot > *', { autoAlpha: 0, y: 20, duration: 0.8, stagger: 0.08, ease: 'power3.out' }, 1);
  // the small bubbles drift up at their own depths as the page leaves the hero
  // (the big red-lockers bubble stays put: it grows into the video card)
  [['.chero__bubble--warehouse', -60], ['.chero__bubble--lab', -110]].forEach(([el, yp]) =>
    gsap.to(el, { yPercent: yp, ease: 'none', scrollTrigger: { trigger: '.chero', start: 'top top', end: 'bottom top', scrub: true } }));
  // bubbles bob gently, each on its own rhythm (the video bubble stops once it starts to morph)
  const bobs = bubbles.map((b, i) => ({ y: gsap.quickSetter(b, 'y', 'px'), ph: i * 1.7, amp: 6 + i * 2 }));
  gsap.ticker.add((t) => bobs.forEach((b) => b.y(Math.sin(t * 0.9 + b.ph) * b.amp)));
} else {
  gsap.set(heroLine, DRAWN);
}

/* ---------------------------------------------------------
   5. Bubble → video — the red-lockers bubble grows into the
      video card as the page scrolls into the next module
   --------------------------------------------------------- */
const morph = $('#morph');
const morphImg = $('img', morph);
const videoBubble = $('#heroVideoBubble');
const videoCard = $('#videoCard');
const videoPoster = $('.video__poster', videoCard);
const videoPlay = $('#videoPlay');
// the bubble's crop, as a share of the video frame (from the Figma masks)
const BUBBLE_IN_FRAME = { x: 0.1835, y: 0.0267, w: 0.4960, h: 0.8905 };
const FRAME_RATIO = 2016 / 1123;
function placeMorph(p) {
  videoCard.classList.toggle('is-empty', !reduceMotion && p < 0.999);
  if (p <= 0.001 || p >= 0.999 || reduceMotion) {
    morph.style.visibility = 'hidden';
    videoBubble.style.opacity = p <= 0.001 || reduceMotion ? 1 : 0;
    videoPoster.style.opacity = p >= 0.999 || reduceMotion ? 1 : 0;
    gsap.set(videoPlay, { autoAlpha: p >= 0.999 || reduceMotion ? 1 : 0, scale: 1 });
    return;
  }
  const e = easeInOut(p);
  const a = videoBubble.getBoundingClientRect();
  const b = videoCard.getBoundingClientRect();
  const W = lerp(a.width, b.width, e), H = lerp(a.height, b.height, e);
  const L = lerp(a.left, b.left, e), T = lerp(a.top, b.top, e);
  morph.style.cssText += `;visibility:visible;left:${L}px;top:${T}px;width:${W}px;height:${H}px;border-radius:${lerp(a.width / 2, 24 * SW(), easeOut3(p))}px`;
  morph.style.setProperty('--shade', (0.5 * e).toFixed(3));
  // the image keeps showing the same moment of the frame while the window grows
  const r = { x: lerp(BUBBLE_IN_FRAME.x, 0, e), y: lerp(BUBBLE_IN_FRAME.y, 0, e), w: lerp(BUBBLE_IN_FRAME.w, 1, e), h: lerp(BUBBLE_IN_FRAME.h, 1, e) };
  const dw = Math.max(W / r.w, (H / r.h) * FRAME_RATIO), dh = dw / FRAME_RATIO;
  morphImg.style.cssText = `width:${dw}px;height:${dh}px;left:${-r.x * dw + (W - r.w * dw) / 2}px;top:${-r.y * dh + (H - r.h * dh) / 2}px`;
  videoBubble.style.opacity = 0;
  videoPoster.style.opacity = 0;
  gsap.set(videoPlay, { autoAlpha: clamp01((p - 0.85) / 0.15), scale: 0.6 + 0.4 * clamp01((p - 0.85) / 0.15) });
}
const morphST = ScrollTrigger.create({
  trigger: '.video', start: 'top bottom', end: 'top top',
  onUpdate: (st) => placeMorph(st.progress), onRefresh: (st) => placeMorph(st.progress),
});
placeMorph(0);
// the bubble keeps bobbing, so keep the morph glued to it while it plays
gsap.ticker.add(() => { const p = morphST.progress; if (p > 0.001 && p < 0.999) placeMorph(p); });

// play opens the video in a lightbox
const lightbox = $('#lightbox');
const lightboxFrame = $('#lightboxFrame');
function openVideo() {
  lightboxFrame.innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/nNHVMHodc7A?autoplay=1&rel=0" title="Life at Smith" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>';
  lightbox.hidden = false;
  if (lenis) lenis.stop();
  gsap.fromTo(lightbox, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.35 });
  gsap.fromTo(lightboxFrame, { scale: 0.94, y: 20 }, { scale: 1, y: 0, duration: 0.6, ease: 'expo.out' });
  $('#lightboxClose').focus();
}
function closeVideo() {
  gsap.to(lightbox, { autoAlpha: 0, duration: 0.25, onComplete: () => { lightbox.hidden = true; lightboxFrame.innerHTML = ''; if (lenis) lenis.start(); videoPlay.focus(); } });
}
videoPlay.addEventListener('click', openVideo);
$('#lightboxClose').addEventListener('click', closeVideo);
lightbox.addEventListener('click', (e) => { if (e.target === lightbox) closeVideo(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !lightbox.hidden) closeVideo(); });

/* ---------------------------------------------------------
   6. Globe — pinned: the first line steps aside for the second,
      the globe rises and turns, and the office photos orbit it
      in depth before settling into place (CSS 3D, no WebGL needed)
   --------------------------------------------------------- */
(() => {
  const section = $('.globe');
  const ball = $('#globeBall');
  const photos = $$('.globe__photo');
  const wordsA = splitWords($('#globeLineA'), true);
  const wordsB = splitWords($('#globeLineB'), true);
  const GA = { x: 256, y: 200, w: 928, h: 663 }, GB = { x: 208, y: 279, w: 1024, h: 732 };
  const C = { x: 720, y: 610 }, SQUASH = 0.42;   // orbit centre and tilt of the ring
  const data = photos.map((el, i) => {
    const w = +el.dataset.w, h = +el.dataset.h, fx = +el.dataset.x + w / 2, fy = +el.dataset.y + h / 2;
    const u = fx - C.x, v = (fy - C.y) / SQUASH;
    el.style.width = w + 'px'; el.style.height = h + 'px';
    return { el, w, h, R: Math.hypot(u, v), th: Math.atan2(v, u), sweep: 2.6 + i * 0.45, i };
  });
  let target = 0, p = 0;
  const render = (t) => {
    p += (target - p) * 0.12;   // eased follow of the scroll position
    const g = easeInOut(clamp01(p / 0.6));
    ball.style.left = lerp(GA.x, GB.x, g) + 'px'; ball.style.top = lerp(GA.y, GB.y, g) + 'px';
    ball.style.width = lerp(GA.w, GB.w, g) + 'px'; ball.style.height = lerp(GA.h, GB.h, g) + 'px';
    ball.style.transform = `rotate(${lerp(-10, 0, g) + Math.sin(t * 0.15) * 0.6}deg)`;
    data.forEach((d) => {
      const e = easeOut3(clamp01((p - 0.1 - d.i * 0.06) / 0.62));
      const th = d.th - (1 - e) * d.sweep;
      const R = d.R * (1 + 0.35 * (1 - e));
      const depth = Math.sin(th);   // −1 behind the globe … 1 in front
      const k = 1 - e;              // depth matters while orbiting, not once settled
      const bob = Math.sin(t * 0.9 + d.i * 1.3) * 7 * e;
      const x = C.x + R * Math.cos(th) - d.w / 2, y = C.y + R * Math.sin(th) * SQUASH - d.h / 2 + bob;
      const s = 1 - k * (0.22 + 0.3 * (1 - depth) / 2);
      const rotY = Math.cos(th) * 34 * k, rotZ = (d.i % 2 ? 9 : -9) * k + Math.sin(t * 0.6 + d.i) * 1.1 * e;
      d.el.style.transform = `translate3d(${x}px, ${y}px, 0) perspective(900px) rotateY(${rotY}deg) rotateZ(${rotZ}deg) scale(${s})`;
      d.el.style.opacity = (Math.min(1, e * 2.4) * (1 - k * 0.55 * (1 - depth) / 2)).toFixed(3);
      d.el.style.filter = k > 0.02 && depth < 0 ? `blur(${(-depth * 3 * k).toFixed(2)}px)` : 'none';
      d.el.style.zIndex = depth < -0.1 && e < 0.8 ? 1 : 3;
    });
  };
  if (reduceMotion) { target = p = 1; render(0); gsap.set(wordsA, { autoAlpha: 0 }); return; }
  gsap.set(wordsB, { yPercent: 110 });
  const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: {
    trigger: section, start: 'top top', end: () => '+=' + Math.round(window.innerHeight * 1.8),
    pin: true, scrub: 0.6, invalidateOnRefresh: true, onUpdate: (st) => { target = st.progress; },
  } })
    .to(wordsA, { yPercent: -110, stagger: 0.02, duration: 0.14 }, 0.06)
    .to(wordsB, { yPercent: 0, stagger: 0.012, duration: 0.16 }, 0.24)
    .to({}, { duration: 0.3 }, 0.7);
  gsap.from(wordsA, { yPercent: 110, stagger: 0.03, duration: 0.9, ease: 'expo.out', scrollTrigger: { trigger: section, start: 'top 70%' } });
  gsap.ticker.add(render);
  render(0);
})();

/* ---------------------------------------------------------
   6b. Globe → Why Smith — the group photo grows out of the
       globe until it fills the screen as the first background
   --------------------------------------------------------- */
(() => {
  const group = $('#globeGroup');
  const layer = $('#groupMorph');
  const firstBg = $('.why__bg img');
  const place = (p) => {
    if (reduceMotion || p <= 0.001 || p >= 0.999) {
      layer.style.visibility = 'hidden';
      group.style.visibility = p <= 0.001 || reduceMotion ? '' : 'hidden';
      firstBg.style.visibility = p >= 0.999 || reduceMotion ? '' : 'hidden';
      return;
    }
    const e = easeInOut(p);
    const a = group.getBoundingClientRect();
    const vw = document.documentElement.clientWidth, vh = window.innerHeight;
    const L = lerp(a.left, 0, e), T = lerp(a.top, 0, e), W = lerp(a.width, vw, e), H = lerp(a.height, vh, e);
    layer.style.cssText = `visibility:visible;left:${L}px;top:${T}px;width:${W}px;height:${H}px;border-radius:${lerp(16 * S(), 0, e)}px`;
    layer.style.setProperty('--shade', (0.5 * e).toFixed(3));
    group.style.visibility = 'hidden';
    firstBg.style.visibility = 'hidden';
  };
  const st = ScrollTrigger.create({ trigger: '.why', start: 'top bottom', end: 'top top', onUpdate: (s) => place(s.progress), onRefresh: (s) => place(s.progress) });
  gsap.ticker.add(() => { const p = st.progress; if (p > 0.001 && p < 0.999) place(p); });
  place(0);
})();

/* ---------------------------------------------------------
   7. Why Smith — pinned: each benefit rises from below and tips
      flat at the centre while the last one leaves (Smith Solar)
   --------------------------------------------------------- */
(() => {
  const section = $('.why');
  const track = $('#whyTrack');
  const items = $$('.why__item', track);
  const H = 900, T = 333 + 159;   // canvas height and the resting centre of a card
  let centers = [], ch = 318;
  const measure = () => { centers = items.map((c) => c.offsetTop + c.offsetHeight / 2); ch = items[0].offsetHeight; };
  const set = items.map((c) => ({ rx: gsap.quickSetter(c, 'rotationX', 'deg'), rz: gsap.quickSetter(c, 'rotationZ', 'deg'), z: gsap.quickSetter(c, 'z', 'px'), s: gsap.quickSetter(c, 'scale'), o: gsap.quickSetter(c, 'opacity') }));
  gsap.set(items, { transformPerspective: 1400, transformOrigin: '50% 100%' });
  const travel = () => H + centers[centers.length - 1] - T;
  // the photo behind the cards changes with the card in focus
  const bgs = $$('.why__bg img');
  let active = 0, bgOn = 0;
  const setBg = (i) => {
    if (i === bgOn) return;
    const from = bgs[bgOn], to = bgs[i];
    bgOn = i;
    bgs.forEach((b) => { b.style.zIndex = b === to ? 2 : b === from ? 1 : 0; });
    to.classList.add('is-on');
    gsap.fromTo(to, { opacity: 0, scale: 1.08 }, { opacity: 1, scale: 1, duration: 1.2, ease: 'expo.out', overwrite: true, onComplete: () => bgs.forEach((b) => { if (b !== to) b.classList.toggle('is-on', false); }) });
  };
  const update = () => {
    const y = gsap.getProperty(track, 'y');
    const spanIn = H + ch / 2 - T, spanOut = T + ch / 2;
    items.forEach((card, i) => {
      const c = H + y + centers[i];
      const enter = clamp01((H + ch / 2 - c) / spanIn), leave = clamp01((T - c) / spanOut);
      const e = easeOut3(enter);
      set[i].rx(58 * (1 - e) - 14 * leave);
      set[i].rz(-5 * (1 - e) * (i % 2 ? -1 : 1));
      set[i].z(-220 * (1 - e) - 80 * leave);
      set[i].s(1 - 0.06 * leave);
      // a leaving card is gone by the time it reaches the "Why Smith" title above it
      set[i].o(Math.min(1, enter * 1.8) * (1 - clamp01(leave / 0.12)));
      card.style.setProperty('--dots', clamp01((enter - 0.8) / 0.2) * (1 - clamp01(leave * 4)));
      if (enter > 0.6 && leave < 0.4) active = i;
    });
    setBg(active);
  };
  ScrollTrigger.addEventListener('refreshInit', measure);
  measure();
  if (reduceMotion) { gsap.set(track, { y: -(H - T + ch / 2 - ch / 2) }); items.forEach((c) => c.style.setProperty('--dots', 1)); return; }
  update();
  gsap.timeline({ scrollTrigger: { trigger: section, start: 'top top', end: () => '+=' + Math.round(window.innerHeight * items.length * 0.9), pin: true, scrub: true, anticipatePin: 1, invalidateOnRefresh: true }, onUpdate: update })
    .to(track, { y: () => -travel(), duration: 1, ease: 'none' })
    .to({}, { duration: 0.1 });
})();

/* ---------------------------------------------------------
   8. People — pinned: the portraits turn like a carousel
      (left → centre → right), the speaker sharp in the centre;
      each quote takes its turn and the two squares turn with it
   --------------------------------------------------------- */
(() => {
  const section = $('.people');
  const photos = $$('.people__photo');
  const quote = $('#peopleQuote'), name = $('#peopleName'), role = $('#peopleRole');
  // portrait i ↔ quote i
  const QUOTES = [
    ['“There is a lot to learn, and it’s a wonderful company to work for.”', 'Daniel Cho', 'Assistant Manager, Commodity Program Services'],
    ['“Smith is a terrific company built on a foundation of excellence, a vibrant culture, and a team of committed individuals…”', 'Winnie Wong', 'Director of Human Resources, APAC · Hong Kong'],
    ['“Everyone knows each other, so there is this immediate sense of belonging and family.”', 'Fabio Gimondi', 'Managing Director, DACH · Berlin'],
  ];
  // slots from Figma 3355:16738: 0 centre (sharp), 1 right, 2 left (blurred); next up waits on the left
  const SLOTS = [{ x: 518, y: 247, d: 360, b: 0, o: 1 }, { x: 979, y: 323, d: 208, b: 4, o: 0.3 }, { x: 222, y: 329.5, d: 195, b: 4, o: 0.3 }];
  const N = photos.length;
  photos.forEach((p) => { p.style.width = p.style.height = '360px'; p.style.transformOrigin = '0 0'; });
  const placeAll = (k) => photos.forEach((el, i) => {
    const f = ((k - i) % N + N) % N;
    const ia = Math.floor(f) % N, ib = (ia + 1) % N;
    const t = easeInOut(f - Math.floor(f));
    const a = SLOTS[ia], b = SLOTS[ib];
    const d = lerp(a.d, b.d, t);
    let o = lerp(a.o, b.o, t);
    if (ia === 1 && ib === 2) o *= 1 - Math.sin(Math.PI * t);   // right → left: fades out behind the centre and back in
    el.style.transform = `translate3d(${lerp(a.x, b.x, t)}px, ${lerp(a.y, b.y, t)}px, 0) scale(${d / 360})`;
    el.style.filter = `blur(${lerp(a.b, b.b, t) * 360 / d}px)`;
    el.style.opacity = o;
    el.style.zIndex = ib === 0 ? 12 : ia === 0 ? 11 : 5;
  });
  let shown = 0;
  const show = (i) => {
    if (i === shown) return;
    shown = i;
    swap([quote, name, role], () => { [quote.textContent, name.textContent, role.textContent] = QUOTES[i]; });
  };
  placeAll(0);
  lightUp($('#peopleTitle'));
  if (reduceMotion) return;
  const enter = { trigger: section, start: 'top 60%' };
  // fade in only: placeAll owns the portraits' transforms
  gsap.from(photos, { autoAlpha: 0, duration: 1, stagger: 0.12, ease: 'power2.out', scrollTrigger: enter });
  gsap.from('.people__node', { scale: 0, rotate: -90, duration: 0.7, stagger: 0.25, delay: 0.6, ease: 'back.out(2.6)', scrollTrigger: enter });
  gsap.from('.people__text > *', { autoAlpha: 0, y: 20, duration: 0.8, stagger: 0.08, delay: 0.4, ease: 'power3.out', scrollTrigger: enter });
  const turnRed = gsap.quickSetter('.people__node--red', 'rotation', 'deg');
  const turnBlue = gsap.quickSetter('.people__node--blue', 'rotation', 'deg');
  ScrollTrigger.create({
    trigger: section, start: 'top top', end: () => '+=' + Math.round(window.innerHeight * (N - 1) * 1.1),
    pin: true, scrub: 0.6, invalidateOnRefresh: true,
    snap: { snapTo: 1 / (N - 1), duration: { min: 0.3, max: 0.8 }, ease: 'power2.inOut' },
    onUpdate: (s) => {
      const k = s.progress * (N - 1);
      placeAll(k); show(Math.round(k));
      turnRed(90 * k); turnBlue(-90 * k);   // a quarter turn per quote
    },
  });
})();

/* ---------------------------------------------------------
   9. Awards — pinned: the badges turn past like a carousel
   --------------------------------------------------------- */
(() => {
  const section = $('.awards');
  lightUp($('#awardsHeading'));
  const badges = $$('.awards__badge');
  const title = $('#awardTitle'), source = $('#awardSource'), year = $('#awardYear');
  const AWARDS = [
    ['Best Company Career Growth', 'Comparably', '2025'],
    ['Best Company Culture', 'Comparably', '2025'],
    ['Best Company for Women', 'Comparably', '2026'],
    ['Best Company for Diversity', 'Comparably', '2026'],
  ];
  const N = badges.length;
  const place = (k) => badges.forEach((b, i) => {
    const d = i - k, ad = Math.abs(d);
    gsap.set(b, { x: d * 380, z: -ad * 260, rotationY: -d * 32, scale: 1 - Math.min(ad, 2) * 0.12, opacity: ad > 2.2 ? 0 : 1 - Math.min(ad, 1.6) * 0.5, filter: `blur(${Math.min(ad, 2) * 2.5}px)`, zIndex: 10 - Math.round(ad * 3) });
  });
  let shown = 0;
  const show = (i) => {
    if (i === shown) return;
    shown = i;
    swap([title, source.parentElement], () => { [title.textContent, source.textContent, year.textContent] = AWARDS[i]; });
  };
  place(0);
  if (reduceMotion) return;
  gsap.from(badges[0], { y: 60, autoAlpha: 0, rotationY: -40, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: section, start: 'top 65%' } });
  ScrollTrigger.create({
    trigger: section, start: 'top top', end: () => '+=' + Math.round(window.innerHeight * (N - 1)),
    pin: true, scrub: 0.6, invalidateOnRefresh: true,
    snap: { snapTo: 1 / (N - 1), duration: { min: 0.3, max: 0.8 }, ease: 'power2.inOut' },
    onUpdate: (s) => { const k = s.progress * (N - 1); place(k); show(Math.round(k)); },
  });
})();

/* ---------------------------------------------------------
   10. Open positions — featured carousel (three live roles)
   --------------------------------------------------------- */
(() => {
  const root = $('#feature');
  const slides = $$('.feature__slide', root);
  const dots = $$('#featureDots button');
  const bars = dots.map((d) => $('span', d));
  const DWELL = 6;
  let cur = 0, timer = null, inView = false, paused = false;
  const go = (n, dir = 1) => {
    n = (n + slides.length) % slides.length;
    if (n === cur) return;
    const from = slides[cur], to = slides[n];
    cur = n;
    dots.forEach((d, i) => d.toggleAttribute('aria-current', i === n));
    to.classList.add('is-active');
    gsap.set(to, { zIndex: 2 }); gsap.set(from, { zIndex: 1 });
    if (reduceMotion) { from.classList.remove('is-active'); return restart(); }
    gsap.fromTo(to, { clipPath: dir > 0 ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0%)', duration: 1.1, ease: 'expo.inOut', onComplete: () => from.classList.remove('is-active') });
    gsap.fromTo($('img', to), { scale: 1.18, xPercent: dir * 4 }, { scale: 1, xPercent: 0, duration: 1.6, ease: 'expo.out' });
    gsap.to($('img', from), { scale: 1.06, xPercent: -dir * 6, duration: 1.1, ease: 'expo.inOut' });
    gsap.from($$('.feature__body > *', to), { y: 28, autoAlpha: 0, duration: 0.9, stagger: 0.07, delay: 0.35, ease: 'expo.out' });
    restart();
  };
  const restart = () => {
    if (timer) timer.kill();
    bars.forEach((b, i) => gsap.set(b, { scaleX: i < cur ? 1 : 0 }));
    if (reduceMotion || !inView || paused) return;
    timer = gsap.fromTo(bars[cur], { scaleX: 0 }, { scaleX: 1, duration: DWELL, ease: 'none', onComplete: () => go(cur + 1) });
  };
  $('#featureNext').addEventListener('click', () => go(cur + 1, 1));
  $('#featurePrev').addEventListener('click', () => go(cur - 1, -1));
  dots.forEach((d, i) => d.addEventListener('click', () => go(i, i > cur ? 1 : -1)));
  root.addEventListener('pointerenter', () => { paused = true; if (timer) timer.pause(); });
  root.addEventListener('pointerleave', () => { paused = false; if (timer) timer.resume(); else restart(); });
  root.addEventListener('focusin', () => { paused = true; if (timer) timer.pause(); });
  root.addEventListener('focusout', () => { paused = false; if (timer) timer.resume(); });
  ScrollTrigger.create({ trigger: root, start: 'top 85%', end: 'bottom 15%', onToggle: (s) => { inView = s.isActive; if (inView) restart(); else if (timer) timer.pause(); } });
  if (!reduceMotion) gsap.from(root, { clipPath: 'inset(6% 4% 6% 4% round 40px)', duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: root, start: 'top 85%' } });
})();

/* ---------------------------------------------------------
   11. Open positions — the full list from Smith's Workday site:
       search, department and location filters; ten roles at a
       time, the next ten loading as the end of the list arrives
   --------------------------------------------------------- */
(() => {
  const BASE = window.SMITH_JOBS_SOURCE || 'https://smithweb.wd108.myworkdayjobs.com/SMITH2';
  const jobs = (window.SMITH_JOBS || []).map(([title, loc, posted, req, path, dept, time]) => ({ title, loc, posted, req, url: BASE + path, dept: dept || 'Other', time }));
  const list = $('#jobsList'), empty = $('#jobsEmpty'), more = $('#jobsMore'), status = $('#jobsStatus');
  const search = $('#jobsSearch'), deptSel = $('#jobsDept'), locSel = $('#jobsLoc');
  const PER = 10;
  const uniq = (a) => [...new Set(a)].sort((x, y) => (x === 'Other') - (y === 'Other') || x.localeCompare(y));
  uniq(jobs.map((j) => j.dept)).forEach((d) => deptSel.add(new Option(d, d)));
  uniq(jobs.map((j) => j.loc)).forEach((l) => locSel.add(new Option(l, l)));
  let rows = jobs, shown = 0, loading = false, loadTimer = 0;
  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const rowHTML = (j) => `<li class="job"><a href="${esc(j.url)}" target="_blank" rel="noopener"><span class="job__title">${esc(j.title)}</span><span class="job__dept">${esc(j.dept)}</span><span class="job__loc">${esc(j.loc)}</span><svg aria-hidden="true"><use href="#i-arrow"/></svg></a></li>`;
  const setStatus = () => {
    const done = shown >= rows.length;
    more.hidden = rows.length === 0;
    more.classList.toggle('is-done', done);
    status.textContent = !rows.length ? '' : done ? `All ${rows.length} position${rows.length === 1 ? '' : 's'} shown` : `Showing ${shown} of ${rows.length} positions`;
  };
  // add the next ten rows under the ones already there
  const append = (animate) => {
    const next = rows.slice(shown, shown + PER);
    if (!next.length) return;
    const tmp = document.createElement('ul');
    tmp.innerHTML = next.map(rowHTML).join('');
    const added = [...tmp.children];
    added.forEach((li) => list.appendChild(li));
    shown += next.length;
    setStatus();
    if (animate && !reduceMotion) gsap.from(added, { y: 18, autoAlpha: 0, duration: 0.6, stagger: 0.035, ease: 'power3.out' });
    ScrollTrigger.refresh();
  };
  // the end of the list is in view: show the dots briefly, then the next ten
  const loadMore = () => {
    if (loading || shown >= rows.length) return;
    loading = true;
    more.classList.add('is-loading');
    loadTimer = setTimeout(() => {
      more.classList.remove('is-loading');
      append(true);
      loading = false;
      requestAnimationFrame(check);   // still at the end (a tall screen)? keep going
    }, reduceMotion ? 0 : 450);
  };
  const inView = () => { const r = more.getBoundingClientRect(); return r.top < window.innerHeight + 200 && r.bottom > -200; };
  const check = () => { if (!more.hidden && inView()) loadMore(); };
  new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) loadMore(); }, { rootMargin: '0px 0px 200px 0px' }).observe(more);
  const render = (animate) => {
    clearTimeout(loadTimer); loading = false; more.classList.remove('is-loading');
    list.innerHTML = ''; shown = 0;
    empty.hidden = rows.length > 0;
    append(animate);
    setStatus();
    requestAnimationFrame(check);
  };
  const filter = () => {
    const q = search.value.trim().toLowerCase(), d = deptSel.value, l = locSel.value;
    rows = jobs.filter((j) => (!d || j.dept === d) && (!l || j.loc === l) && (!q || `${j.title} ${j.loc} ${j.dept} ${j.req}`.toLowerCase().includes(q)));
    render(true);
  };
  let t = 0;
  search.addEventListener('input', () => { clearTimeout(t); t = setTimeout(filter, 160); });
  deptSel.addEventListener('change', filter);
  locSel.addEventListener('change', filter);
  render(false);
  lightUp($('#positionsTitle'));
  if (!reduceMotion) {
    gsap.from('.jobs-field', { y: 24, autoAlpha: 0, duration: 0.8, stagger: 0.08, ease: 'power3.out', scrollTrigger: { trigger: '#jobsFilters', start: 'top 90%' } });
    gsap.from('.job', { y: 18, autoAlpha: 0, duration: 0.7, stagger: 0.04, ease: 'power3.out', scrollTrigger: { trigger: '#jobsList', start: 'top 88%' } });
  }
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
