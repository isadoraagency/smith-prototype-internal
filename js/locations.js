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
      copy follows the Figma comp; lat/lon place the globe dots.
   --------------------------------------------------------- */
const REGIONS = {
  americas: {
    label: 'Americas', view: [24, -88],
    card: { title: 'Houston (HQ)', img: 'region-americas.jpg', alt: 'Engineers at work in Smith’s Houston test lab',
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
   5. Global reach — sticky dot globe (three.js, same engine as
      the globe prototype) beside the scrolling office list
   --------------------------------------------------------- */
(() => {
  const section = $('.reach');
  const wrap = $('#globeWrap');
  const canvas = $('#globe');
  const markerLayer = $('#markers');
  const list = $('#offices');
  const tabs = $$('.reach__tab');
  const deg = Math.PI / 180;
  const tel = (s) => 'tel:' + s.replace(/[^\d+]/g, '');

  // every place on the globe: region HQ cards first, then the offices
  const PLACES = [];
  REGION_ORDER.forEach((r) => {
    const R = REGIONS[r];
    PLACES.push({ ...R.card, name: R.card.title, region: r, hub: true, card: true });
    R.offices.forEach((o) => PLACES.push({ ...o, region: r }));
  });

  /* ---------- list ---------- */
  const addr = (lines) => lines.map((l) => l.replace(/&/g, '&amp;')).join('<br />');
  function regionHTML(r) {
    const R = REGIONS[r], c = R.card, ci = PLACES.findIndex((p) => p.card && p.region === r);
    let h = `<div class="region" data-region="${r}">
      <article class="region-card" data-place="${ci}" tabindex="0" aria-label="${c.title}">
        <div class="region-card__img"><img src="../../assets/img/locations/${c.img}" alt="${c.alt}" loading="lazy" /></div>
        <div class="region-card__body">
          <h2 class="region-card__title">${c.title}</h2>
          <div class="region-card__info"><p>${addr(c.addr)}</p><a href="${tel(c.phone)}">${c.phone}</a><a class="is-mail" href="mailto:${c.mail}">${c.mail}</a></div>
        </div>
      </article>`;
    R.offices.forEach((o) => {
      const i = PLACES.findIndex((p) => p.region === r && p.name === o.name);
      h += `<article class="office" data-place="${i}" tabindex="0">
        <div class="office__head"><h3 class="office__name">${o.name}</h3><time class="office__time" data-tz="${o.tz}"></time></div>
        <p class="office__addr">${addr(o.addr)}</p>
        ${o.phone ? `<a class="office__phone" href="${tel(o.phone)}">${o.phone}</a>` : ''}
      </article>`;
    });
    return h + '</div>';
  }
  const tickClocks = () => $$('.office__time', list).forEach((t) => { t.textContent = localTime(t.dataset.tz); });
  setInterval(tickClocks, 15000);

  /* ---------- globe ---------- */
  let globeApi = null;
  try { globeApi = makeGlobe(); } catch (e) { wrap.classList.add('is-fallback'); }

  function makeGlobe() {
    const MASK_W = 720, MASK_H = 360;
    const mask = Uint8Array.from(atob(window.SMITH_LAND), (c) => c.charCodeAt(0));
    const isLand = (lat, lon) => {
      const u = Math.min(MASK_W - 1, Math.max(0, Math.floor((lon + 180) / 360 * MASK_W)));
      const v = Math.min(MASK_H - 1, Math.max(0, Math.floor((90 - lat) / 180 * MASK_H)));
      const i = v * MASK_W + u;
      return (mask[i >> 3] >> (7 - (i & 7))) & 1;
    };
    const toVec = (lat, lon) => new THREE.Vector3(Math.cos(lat * deg) * Math.sin(lon * deg), Math.sin(lat * deg), Math.cos(lat * deg) * Math.cos(lon * deg));

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
    camera.position.set(0, 0, 4.1);
    const globe = new THREE.Group();
    scene.add(globe);

    // latitude rows of dots: dense bright land, sparse faint ocean (as the Figma globe)
    const pos = [], size = [], alpha = [];
    const phone = window.matchMedia('(max-width: 600px)').matches;
    const STEP = phone ? 1.6 : 1.1, ROW = phone ? 220 : 330;
    for (let lat = -84; lat <= 84; lat += STEP) {
      const n = Math.max(1, Math.round(Math.cos(lat * deg) * ROW));
      const off = (Math.round(lat / STEP) % 2) * 0.5;
      for (let k = 0; k < n; k++) {
        const lon = ((k + off) / n) * 360 - 180;
        const land = isLand(lat, lon);
        if (!land && k % 3) continue;
        const p = toVec(lat, lon);
        pos.push(p.x, p.y, p.z); size.push(land ? 1 : 0.5); alpha.push(land ? 1 : 0.22);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('aSize', new THREE.Float32BufferAttribute(size, 1));
    geo.setAttribute('aAlpha', new THREE.Float32BufferAttribute(alpha, 1));
    const dotMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { uScale: { value: 3 }, uIntro: { value: 0 } },
      vertexShader: `
        attribute float aSize; attribute float aAlpha;
        uniform float uScale; uniform float uIntro;
        varying float vAlpha;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vec3 n = normalize(wp.xyz);
          float facing = dot(n, normalize(cameraPosition - wp.xyz));
          // intro: dots light up from the top of the globe down
          float sweep = smoothstep(uIntro * 2.4 - 1.2, uIntro * 2.4 - 1.0, -position.y);
          vAlpha = aAlpha * smoothstep(-0.1, 0.35, facing) * (0.4 + 0.6 * facing) * (1.0 - sweep);
          gl_PointSize = aSize * uScale * (0.55 + 0.45 * max(facing, 0.0));
          gl_Position = projectionMatrix * viewMatrix * wp;
        }`,
      fragmentShader: `
        varying float vAlpha;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          gl_FragColor = vec4(1.0, 1.0, 1.0, vAlpha * smoothstep(0.5, 0.3, d));
        }`,
    });
    globe.add(new THREE.Points(geo, dotMat));

    // markers are HTML so they keep the design-system look (16px, 1px white ring)
    const label = document.createElement('div');
    label.className = 'gm-label'; label.setAttribute('aria-hidden', 'true');
    const markers = PLACES.map((p, i) => {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'gm' + (p.hub ? ' gm--hub' : '');
      el.setAttribute('aria-label', `${p.name}: show in the list`);
      el.addEventListener('click', () => goToPlace(i));
      el.addEventListener('mouseenter', () => preview(i));
      el.addEventListener('mouseleave', () => preview(-1));
      markerLayer.appendChild(el);
      return { el, v: toVec(p.lat, p.lon), place: p };
    });
    markerLayer.appendChild(label);

    let rotX = VIEW_ALL[0] * deg, rotY = -VIEW_ALL[1] * deg, tX = rotX, tY = rotY, vX = 0, vY = 0;
    let dragging = false, lx = 0, ly = 0, lastInteract = -1e9, spin = true;
    const clampX = (x) => clamp(x, -55 * deg, 65 * deg);
    const near = (from, to) => from + ((((to - from) % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI)) - Math.PI;
    const look = (lat, lon) => { tY = near(rotY, -lon * deg); tX = clampX(lat * deg); vX = vY = 0; };

    wrap.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.gm')) return;
      dragging = true; lx = e.clientX; ly = e.clientY; wrap.setPointerCapture(e.pointerId); wrap.classList.add('is-dragging');
    });
    wrap.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const s = 3.2 / wrap.clientWidth;
      const dx = (e.clientX - lx) * s, dy = e.pointerType === 'touch' ? 0 : (e.clientY - ly) * s;
      lx = e.clientX; ly = e.clientY;
      tY += dx; tX = clampX(tX + dy); vY = dx; vX = dy; lastInteract = performance.now();
    });
    const end = () => { dragging = false; wrap.classList.remove('is-dragging'); };
    wrap.addEventListener('pointerup', end); wrap.addEventListener('pointercancel', end);
    canvas.addEventListener('keydown', (e) => {
      const k = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[e.key];
      if (!k) return;
      e.preventDefault(); tX = clampX(tX + k[0] * 12 * deg); tY += k[1] * 12 * deg; lastInteract = performance.now();
    });

    function resize() {
      const w = wrap.clientWidth, h = wrap.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      // keep the whole sphere in frame whatever the column's shape
      camera.fov = w < h ? 2 * Math.atan(Math.tan(15 * deg) / camera.aspect) / deg : 30;
      camera.updateProjectionMatrix();
      dotMat.uniforms.uScale.value = Math.max(phone ? 2.2 : 1.6, (Math.min(w, h) / 640) * 3.1) * renderer.getPixelRatio();
    }
    new ResizeObserver(resize).observe(wrap);
    resize();

    let active = -1, hover = -1, region = 'all', visible = true, prev = performance.now();
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(wrap);
    const tmp = new THREE.Vector3(), cam = new THREE.Vector3();
    function frame(now) {
      requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - prev) / 1000); prev = now;
      if (!visible) return;
      if (!dragging) {
        tY += vY; tX = clampX(tX + vX); vY *= 0.92; vX *= 0.92;
        if (!reduceMotion && spin && active < 0 && now - lastInteract > 3500) tY += dt * 0.1;
      }
      const k = reduceMotion ? 1 : 1 - Math.pow(0.0025, dt);
      rotX += (tX - rotX) * k; rotY += (tY - rotY) * k;
      globe.rotation.set(rotX, rotY, 0);
      globe.updateMatrixWorld();
      renderer.render(scene, camera);

      const w = wrap.clientWidth, h = wrap.clientHeight;
      const shown = hover >= 0 ? hover : active;
      markers.forEach((m, i) => {
        tmp.copy(m.v).applyMatrix4(globe.matrixWorld);
        const facing = tmp.clone().normalize().dot(cam.copy(camera.position).sub(tmp).normalize());
        tmp.project(camera);
        m.x = (tmp.x * 0.5 + 0.5) * w; m.y = (-tmp.y * 0.5 + 0.5) * h;
        m.el.style.transform = `translate(${m.x}px, ${m.y}px) scale(var(--k))`;
        m.el.classList.toggle('is-back', facing < 0.1);
        m.el.classList.toggle('is-dim', region !== 'all' && m.place.region !== region);
        m.el.classList.toggle('is-active', i === shown);
        m.facing = facing;
      });
      if (shown >= 0 && markers[shown].facing > 0.25) {
        const m = markers[shown];
        label.textContent = m.place.name.replace(/ \(.*\)$/, '');
        label.style.transform = `translate(${m.x}px, ${m.y}px) translate(-50%, calc(-100% - 20px))`;
        label.classList.add('is-on');
      } else label.classList.remove('is-on');
    }
    requestAnimationFrame(frame);

    // intro: the dots sweep on from the north pole, then the markers pop
    if (reduceMotion) dotMat.uniforms.uIntro.value = 1;
    else {
      markers.forEach((m) => m.el.style.setProperty('--k', 0));
      ScrollTrigger.create({ trigger: wrap, start: 'top 85%', once: true, onEnter: () => {
        gsap.to(dotMat.uniforms.uIntro, { value: 1, duration: 2.2, ease: 'power2.inOut' });
        markers.forEach((m, i) => setTimeout(() => m.el.style.removeProperty('--k'), 1100 + i * 40));
      } });
    }

    return {
      look,
      setRegion(r) { region = r; spin = r === 'all'; },
      setActive(i) { active = i; },
      setHover(i) { hover = i; },
    };
  }

  /* ---------- state: region tab + office in focus ---------- */
  let region = null, activePlace = -1, rowTriggers = [];
  const focusView = () => {
    if (!globeApi) return;
    if (activePlace >= 0) { const p = PLACES[activePlace]; globeApi.look(p.lat, p.lon); }
    else { const v = region === 'all' ? VIEW_ALL : REGIONS[region].view; globeApi.look(v[0], v[1]); }
  };
  function setActive(i) {
    if (i === activePlace) return;
    activePlace = i;
    $$('[data-place]', list).forEach((el) => el.classList.toggle('is-active', +el.dataset.place === i));
    if (globeApi) globeApi.setActive(i);
    focusView();
  }
  function preview(i) { if (globeApi) globeApi.setHover(i); }

  function renderList(r) {
    rowTriggers.forEach((t) => t.kill()); rowTriggers = [];
    list.innerHTML = (r === 'all' ? REGION_ORDER : [r]).map(regionHTML).join('');
    tickClocks();
    const rows = $$('[data-place]', list);
    rows.forEach((el) => {
      const i = +el.dataset.place;
      el.addEventListener('mouseenter', () => preview(i));
      el.addEventListener('mouseleave', () => preview(-1));
      el.addEventListener('focus', () => setActive(i));
      el.addEventListener('click', (e) => { if (!e.target.closest('a')) setActive(i); });
      // dual scroll: the row crossing the middle of the screen turns the globe
      rowTriggers.push(ScrollTrigger.create({ trigger: el, start: 'top 55%', end: 'bottom 55%',
        onToggle: (s) => { if (s.isActive) setActive(i); } }));
    });
    // above or below the list, the globe goes back to the region view
    rowTriggers.push(ScrollTrigger.create({ trigger: list, start: 'top 55%', end: 'bottom 55%',
      onLeave: () => setActive(-1), onLeaveBack: () => setActive(-1) }));
    ScrollTrigger.refresh();
    if (!reduceMotion) gsap.fromTo(rows, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.6, ease: 'power3.out', stagger: 0.04, overwrite: true });
  }

  function setRegion(r, { scroll = false } = {}) {
    if (r === region) return;
    region = r;
    tabs.forEach((t) => {
      const on = t.dataset.region === r;
      t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1;
    });
    list.setAttribute('aria-labelledby', `tab-${r}`);
    if (globeApi) globeApi.setRegion(r);
    const apply = () => { activePlace = -2; renderList(r); setActive(-1); };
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

  // a marker on the globe scrolls the list to its office
  function goToPlace(i) {
    const p = PLACES[i];
    if (region !== 'all' && p.region !== region) setRegion(p.region);
    requestAnimationFrame(() => setTimeout(() => {
      const el = $(`[data-place="${i}"]`, list);
      if (!el) return;
      const r = el.getBoundingClientRect();
      scrollToY(window.scrollY + r.top - window.innerHeight * 0.45 + 10);
      setActive(i);
    }, region === p.region || region === 'all' ? 0 : 260));
  }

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
