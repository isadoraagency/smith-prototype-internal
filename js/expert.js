/* =========================================================
   SMITH — Talk to an Expert (Figma page "Talk to an expert", 3331:15515)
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
   4. Talk to an Expert — steps, fields and validation
      (Figma page 3331:15515: sm-form components + rules table)
      Step 1 intent → step 2 details for that intent → step 3
      contact → step 4 confirmation. Fields are checked on blur;
      once a field shows an error it is re-checked as you type.
      Continue / Submit checks the whole step, shows an error
      summary with links to each field, and moves focus to it.
   --------------------------------------------------------- */
(() => {
  const form = $('#inquiry');
  const inner = $('#xInner');
  const title = $('#xTitle'), lead = $('#xLead'), badge = $('#xBadge');
  const back = $('#backBtn'), stepsBar = $('#steps'), count = $('#stepCount');
  const summary = $('#errSummary'), errTitle = $('#errTitle'), errList = $('#errList');
  const offices = $('#xOffices'), sumAside = $('#xSummary'), officeLine = $('#officeLine');

  const COPY = {
    1: ['Start a conversation with a Smith specialist.', 'Tell us what you need and the right team will follow up within one business day.'],
    quote: ['What are your component requirements?', 'Add part numbers, upload a BOM, or both.'],
    sell: ['Which components do you wish to sell?', 'Add part numbers, upload a BOM, or both.'],
    supply: ['What can we help with?', 'Select all that apply and tell us a little about your needs.'],
    general: ['What would you like to discuss?', 'Choose a topic and send us a message.'],
    3: ['How should we reach you?', 'A specialist will reply within one business day.'],
    done: {
      quote: 'We’ve received your quote request.', sell: 'We’ve received your inventory details.',
      supply: 'We’ve received your request.', general: 'We’ve received your message.',
    },
  };
  const INTENT_NAME = { quote: 'Request a Quote', supply: 'Supply Chain Need', general: 'General Inquiry', sell: 'Sell Inventory' };
  const COUNTRIES = ['Australia', 'Austria', 'Belgium', 'Brazil', 'Canada', 'China', 'Czech Republic', 'Denmark', 'Finland', 'France', 'Germany', 'Hong Kong', 'Hungary', 'India', 'Ireland', 'Israel', 'Italy', 'Japan', 'Malaysia', 'Mexico', 'Netherlands', 'New Zealand', 'Norway', 'Philippines', 'Poland', 'Portugal', 'Singapore', 'South Korea', 'Spain', 'Sweden', 'Switzerland', 'Taiwan', 'Thailand', 'Turkey', 'United Arab Emirates', 'United Kingdom', 'United States', 'Vietnam'];
  const countrySel = $('#country');
  COUNTRIES.forEach((c) => countrySel.add(new Option(c, c)));
  countrySel.addEventListener('change', () => countrySel.classList.toggle('is-empty', !countrySel.value));

  let step = 1, intent = null;

  /* ---------- field rules (Figma: Validation & error messages) ---------- */
  const PERSONAL = /@(gmail|yahoo|hotmail|outlook|icloud|aol|live|msn|proton(mail)?|qq|163)\./i;
  const labelOf = (f) => (f.querySelector('.field__label')?.firstChild?.textContent || '').trim();
  function checkField(field) {
    const el = field.querySelector('input, select, textarea');
    const v = el.value.trim();
    const name = labelOf(field);
    if (field.dataset.optionalPart === 'true') return '';
    if (el.required && !v) {
      if (el.tagName === 'SELECT') return `Select a ${name.toLowerCase().replace(' / ', ' or ')}.`;
      if (el.dataset.rule === 'part') return 'Enter a part number.';
      if (el.dataset.rule === 'qty') return 'Enter a quantity.';
      return el.tagName === 'TEXTAREA' ? 'Add a few details (at least 20 characters).' : `Enter your ${name.toLowerCase()}.`;
    }
    if (!v) return '';
    switch (el.dataset.rule) {
      case 'email':
        if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v)) return 'Enter a valid work email, like name@company.com.';
        if (PERSONAL.test(v)) return 'Use your work email, like name@company.com.';
        break;
      case 'phone': { const d = v.replace(/\D/g, ''); if (!/^[+\d\s().-]+$/.test(v) || d.length < 7 || d.length > 15) return 'Enter a valid phone number, including country code.'; break; }
      case 'qty': if (!/^\d{1,3}(,?\d{3})*$/.test(v) || +v.replace(/,/g, '') <= 0) return 'Enter a whole number greater than 0.'; break;
      case 'part': if (!/^[A-Za-z0-9][A-Za-z0-9\-/.#]{0,38}[A-Za-z0-9]$/.test(v)) return 'Enter a valid part number.'; break;
    }
    const min = +el.dataset.min || 0, max = +el.dataset.max || 0;
    if (min && v.length < min) return `Add a few more details (at least ${min} characters).`;
    if (max && v.length > max) return `Keep it under ${max.toLocaleString()} characters.`;
    return '';
  }
  function show(field, msg, { valid = false } = {}) {
    const txt = field.querySelector('.field__msg-text');
    const el = field.querySelector('input, select, textarea');
    field.classList.toggle('is-error', !!msg);
    field.classList.toggle('is-valid', !msg && valid);
    txt.textContent = msg || txt.dataset.help || '';
    el.setAttribute('aria-invalid', msg ? 'true' : 'false');
    syncMsg(field);
  }
  const syncMsg = (field) => { const p = field.querySelector('.field__msg'); p.hidden = !p.querySelector('.field__msg-text').textContent && !p.querySelector('.field__count'); };
  const validOk = (field) => { const el = field.querySelector('input'); return !!el && !!el.value.trim() && ['email', 'part'].includes(el.dataset.rule); };

  // blur → check; after an error, re-check while typing
  form.addEventListener('focusout', (e) => {
    const field = e.target.closest('[data-field]');
    if (!field || !e.target.matches('input, select, textarea')) return;
    if (e.target.closest('.part')) return syncParts(false);
    if (!e.target.value.trim() && !field.classList.contains('is-error')) return show(field, '');
    const m = checkField(field); show(field, m, { valid: !m && validOk(field) });
  });
  form.addEventListener('input', (e) => {
    const field = e.target.closest('[data-field]');
    if (field) {
      const cnt = field.querySelector('.field__count');
      if (cnt) { const n = e.target.value.length, max = +e.target.dataset.max || 1000; cnt.textContent = `${n.toLocaleString()} / ${max.toLocaleString()}`; cnt.classList.toggle('is-over', n > max); }
      if (field.classList.contains('is-error')) { if (e.target.closest('.part')) syncParts(false); else { const m = checkField(field); show(field, m); } }
    }
    const grp = e.target.closest('[data-group]');
    if (grp && grp.classList.contains('is-error')) checkGroup(grp);
    if (e.target.id === 'consent' && $('#consentRow').classList.contains('is-error')) checkConsent();
  });
  $$('[data-field]').forEach(syncMsg);

  /* ---------- choice groups: intent cards, chips, topic radios ---------- */
  function checkGroup(grp) {
    const ok = !!grp.querySelector('input:checked');
    grp.classList.toggle('is-error', !ok);
    const msg = $('#' + grp.dataset.group + '-msg'); msg.hidden = ok;
    grp.querySelectorAll('input').forEach((i) => i.setAttribute('aria-invalid', ok ? 'false' : 'true'));
    return ok ? '' : msg.textContent;
  }
  function checkConsent() {
    const ok = $('#consent').checked;
    $('#consentRow').classList.toggle('is-error', !ok); $('#consent-msg').hidden = ok;
    $('#consent').setAttribute('aria-invalid', ok ? 'false' : 'true');
    return ok ? '' : 'Check the box to continue.';
  }
  // A–D picks an intent on step 1
  document.addEventListener('keydown', (e) => {
    if (step !== 1 || e.metaKey || e.ctrlKey || e.altKey || e.target.matches('input[type=text], input[type=email], textarea, select')) return;
    const i = 'abcd'.indexOf(e.key.toLowerCase());
    if (i < 0) return;
    const r = $$('#intents input')[i]; r.checked = true; r.focus(); r.dispatchEvent(new Event('input', { bubbles: true }));
  });
  $('#intents').addEventListener('change', () => {
    if ($('#intents').classList.contains('is-error')) checkGroup($('#intents'));
  });

  /* ---------- part rows (sm-part-row) ---------- */
  const partsEl = $('#parts'), tpl = $('#partTpl');
  let partSeq = 0;
  function addPart(focus) {
    const n = ++partSeq;
    const row = tpl.content.firstElementChild.cloneNode(true);
    $$('[data-id]', row).forEach((inp) => { const id = `part${n}-${inp.dataset.id}`; inp.id = id; inp.name = id; inp.setAttribute('aria-describedby', id + '-msg'); });
    $$('[data-for]', row).forEach((l) => { l.htmlFor = `part${n}-${l.dataset.for}`; });
    $$('[data-msg]', row).forEach((m) => { m.id = `part${n}-${m.dataset.msg}-msg`; });
    $('.part__remove', row).addEventListener('click', () => {
      const next = row.nextElementSibling || row.previousElementSibling;
      if (reduceMotion) { row.remove(); renumber(); } else gsap.to(row, { autoAlpha: 0, height: 0, marginBottom: -24, duration: 0.3, ease: 'power2.in', onComplete: () => { row.remove(); renumber(); } });
      setTimeout(() => (next ? $('input', next) : $('#addPart')).focus(), reduceMotion ? 0 : 320);
    });
    partsEl.appendChild(row);
    $$('[data-field]', row).forEach(syncMsg);
    renumber();
    if (!reduceMotion && focus) gsap.from(row, { autoAlpha: 0, y: 16, duration: 0.45, ease: 'power3.out' });
    if (focus) $('input', row).focus();
  }
  function renumber() {
    $$('.part', partsEl).forEach((p, i) => {
      $('.part__title', p).textContent = `Part ${i + 1}`;
      $('.part__remove', p).hidden = i === 0;
      $('.part__remove', p).setAttribute('aria-label', `Remove part ${i + 1}`);
    });
  }
  $('#addPart').addEventListener('click', () => addPart(true));
  addPart(false);

  // a row needs part number + quantity once anything in it is filled;
  // the step needs one complete row or an uploaded BOM
  function syncParts(strict) {
    const errs = [];
    const rows = $$('.part', partsEl);
    const hasBom = bom.state === 'done';
    const filled = rows.filter((r) => $$('input', r).some((i) => i.value.trim()));
    rows.forEach((r, k) => {
      const [num, qty] = $$('[data-field]', r);
      const touched = filled.includes(r);
      [num, qty].forEach((f) => {
        const inp = $('input', f);
        inp.required = touched || (!hasBom && k === 0 && !filled.length && f === num);
        if (!strict && !inp.value.trim() && !f.classList.contains('is-error')) return;
        let m = (touched || (strict && inp.required)) ? checkField(f) : '';
        if (m && k === 0 && !filled.length && !hasBom && f === num) m = 'Add a part number or upload a BOM to continue.';
        if (!touched && !strict) m = '';
        show(f, m, { valid: !m && validOk(f) });
        if (m) errs.push([inp.id, `Part ${k + 1} · ${labelOf(f)}`]);
      });
    });
    if (hasBom) rows.forEach((r) => { if (!filled.includes(r)) $$('[data-field]', r).slice(0, 2).forEach((f) => show(f, '')); });
    return errs;
  }

  /* ---------- BOM upload (sm-file-upload) ---------- */
  const bom = { state: 'empty', file: null, timer: null };
  const fileIn = $('#bomFile'), drop = $('#bomDrop'), card = $('#bomCard'), bar = $('#bomBar'), barFill = $('#bomBar i');
  const OK_EXT = /\.(xls|xlsx|csv)$/i;
  const fmtSize = (b) => (b > 1e6 ? (b / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1e3)) + ' KB');
  const action = $('#bomAction');
  const ICON_X = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
  const ICON_TRASH = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 4h11M6 4V2.5h4V4M3.75 4l.75 9.5h7l.75-9.5"/></svg>';
  const ICON_UP = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V4M7.5 8.5 12 4l4.5 4.5M4 14v6h16v-6"/></svg>';
  function setBom(state, file, msg) {
    bom.state = state; bom.file = file || null;
    clearInterval(bom.timer);
    drop.hidden = state !== 'empty'; card.hidden = state === 'empty';
    card.classList.toggle('is-done', state === 'done'); card.classList.toggle('is-error', state === 'error');
    bar.hidden = state !== 'uploading';
    if (file) $('#bomName').textContent = file.name;
    const status = $('#bomStatus');
    if (state === 'uploading') {
      action.innerHTML = ICON_X + 'Cancel';
      let p = 0;
      barFill.style.width = '0%';
      bom.timer = setInterval(() => {
        p = Math.min(100, p + 8 + Math.random() * 14);
        barFill.style.width = p + '%';
        status.textContent = `${fmtSize(file.size)} · Uploading… ${Math.round(p)}%`;
        if (p >= 100) { setBom('done', file); syncParts(false); }
      }, 140);
      status.textContent = `${fmtSize(file.size)} · Uploading… 0%`;
    } else if (state === 'done') { action.innerHTML = ICON_TRASH + 'Remove'; status.textContent = `${fmtSize(file.size)} · Uploaded`; }
    else if (state === 'error') { action.innerHTML = ICON_UP + 'Replace'; status.textContent = msg; }
    action.setAttribute('aria-label', `${action.textContent} ${file ? file.name : ''}`.trim());
    if (state === 'empty') fileIn.value = '';
  }
  function takeFile(file) {
    if (!file) return;
    if (!OK_EXT.test(file.name)) return setBom('error', file, 'This file type isn’t supported. Upload an .XLS, .XLSX or .CSV file.');
    if (file.size > 10e6) return setBom('error', file, 'This file is larger than 10 MB. Split it or remove unused sheets.');
    setBom('uploading', file);
    if (!reduceMotion) gsap.from(card, { autoAlpha: 0, y: 8, duration: 0.35, ease: 'power2.out' });
  }
  fileIn.addEventListener('change', () => takeFile(fileIn.files[0]));
  action.addEventListener('click', () => {
    if (bom.state === 'error') return fileIn.click();
    setBom('empty'); syncParts(false); drop.focus?.(); fileIn.focus();
  });
  ['dragenter', 'dragover'].forEach((t) => drop.addEventListener(t, (e) => { e.preventDefault(); drop.classList.add('is-over'); $('#bomTitle').textContent = 'Drop your file to upload'; }));
  ['dragleave', 'drop'].forEach((t) => drop.addEventListener(t, (e) => {
    e.preventDefault(); drop.classList.remove('is-over');
    $('#bomTitle').innerHTML = 'Drag and drop your BOM or <u>select a file</u>';
    if (t === 'drop') takeFile(e.dataTransfer.files[0]);
  }));
  // a file dropped outside the zone shouldn't open in the tab
  window.addEventListener('dragover', (e) => e.preventDefault());
  window.addEventListener('drop', (e) => e.preventDefault());

  /* ---------- step checks + error summary ---------- */
  function stepErrors() {
    const errs = [];
    const panel = currentPanel();
    if (step === 1) { if (checkGroup($('#intents'))) errs.push([$('#intents input').id || 'intents', 'What can we help you with?']); return errs; }
    $$('[data-group]', panel).forEach((g) => { if (checkGroup(g)) errs.push([g.querySelector('input').id || g.dataset.group, g.dataset.label]); });
    if (step === 2 && (intent === 'quote' || intent === 'sell')) {
      errs.push(...syncParts(true));
      if (bom.state === 'uploading') errs.push(['bomFile', 'BOM upload (still uploading)']);
      if (bom.state === 'error') errs.push(['bomFile', 'BOM file']);
    }
    $$('[data-field]', panel).forEach((f) => {
      if (f.closest('.part')) return;
      const m = checkField(f); show(f, m, { valid: !m && validOk(f) });
      if (m) errs.push([f.querySelector('input, select, textarea').id, labelOf(f)]);
    });
    if (step === 3 && checkConsent()) errs.push(['consent', 'Consent']);
    return errs;
  }
  function showSummary(errs) {
    if (!errs.length) { summary.hidden = true; return; }
    errTitle.textContent = errs.length === 1 ? '1 field needs your attention' : `${errs.length} fields need your attention`;
    errList.innerHTML = '';
    errs.forEach(([id, label]) => {
      const a = document.createElement('a'); a.href = '#' + id; a.textContent = label;
      a.addEventListener('click', (e) => { e.preventDefault(); const el = document.getElementById(id) || $(`[data-group] input`, currentPanel()); if (el) { el.focus({ preventScroll: true }); el.scrollIntoView({ block: 'center', behavior: reduceMotion ? 'auto' : 'smooth' }); } });
      errList.appendChild(a);
    });
    summary.hidden = false;
    summary.focus({ preventScroll: true });
    scrollToY(summary.getBoundingClientRect().top + window.scrollY - 140);
    if (!reduceMotion) gsap.fromTo(summary, { x: -6 }, { x: 0, duration: 0.5, ease: 'elastic.out(1, .35)' });
  }

  /* ---------- moving between steps ---------- */
  const currentPanel = () => $$('.panel', form).find((p) => !p.hidden);
  function panelFor(s) { return $$('.panel', form).find((p) => +p.dataset.step === s && (!p.dataset.intent || p.dataset.intent.split(' ').includes(intent))); }
  function setHero(s) {
    const [t, l] = s === 4 ? [COPY.done[intent], 'A Smith specialist will review your request and follow up within one business day.'] : COPY[s === 2 ? intent : s];
    const apply = () => {
      title.textContent = t; lead.textContent = l; badge.hidden = s !== 4;
      if (reduceMotion) return;
      const words = splitWords(title, true);
      gsap.fromTo(words, { yPercent: 110 }, { yPercent: 0, duration: 0.9, ease: 'expo.out', stagger: 0.04 });
      gsap.fromTo([lead, badge], { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.6, delay: 0.2, ease: 'power3.out' });
    };
    if (reduceMotion) apply(); else gsap.to([title, lead, badge], { autoAlpha: 0, y: -10, duration: 0.2, ease: 'power1.in', onComplete: () => { gsap.set([title, lead, badge], { autoAlpha: 1, y: 0 }); apply(); } });
  }
  function go(s, { push = true } = {}) {
    const from = currentPanel(), to = panelFor(s);
    if (!to) return;
    step = s; form.dataset.step = s;
    summary.hidden = true;
    // chrome for this step
    back.classList.toggle('is-hidden', s === 1);
    stepsBar.hidden = s === 4;
    count.textContent = `Step ${Math.min(s, 3)} of 3`;
    $$('.steps__track i').forEach((i, k) => i.classList.toggle('is-on', k < s));
    inner.classList.toggle('is-centred', s === 2 || s === 3);
    offices.hidden = s !== 1; sumAside.hidden = s !== 4;
    officeLine.hidden = s === 1 || s === 4;
    if (s === 2) {
      $('#bomTemplate').hidden = intent !== 'sell';
      $('#partsSub').textContent = intent === 'sell' ? 'Add each part number you’d like to sell.' : 'Add each part number you need quoted.';
      $('#reqNotes').placeholder = intent === 'sell' ? 'Include any other information.' : 'Include any date code, target price, delivery, testing, or other requirements.';
    }
    if (s === 4) fillSummary();
    setHero(s);
    const swap = () => {
      if (from) from.hidden = true;
      to.hidden = false;
      const q = $('.panel__q', to);
      if (q) q.focus({ preventScroll: true });
      if (!reduceMotion) gsap.fromTo($$(':scope > *', to), { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.55, stagger: 0.05, ease: 'power3.out' });
      if (!reduceMotion && !sumAside.hidden) gsap.fromTo(sumAside, { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.6, delay: 0.15, ease: 'power3.out' });
      ScrollTrigger.refresh();
    };
    if (from && from !== to && !reduceMotion) gsap.to(from, { autoAlpha: 0, y: -12, duration: 0.2, ease: 'power1.in', onComplete: () => { gsap.set(from, { clearProps: 'all' }); swap(); } });
    else swap();
    if (window.scrollY > 200) scrollToY(0);
    if (push) history.pushState({ step: s, intent }, '', s === 1 ? location.pathname : `#${s === 4 ? 'done' : 'step-' + s}`);
  }
  function next() {
    const errs = stepErrors();
    if (errs.length) return showSummary(errs);
    if (step === 1) intent = $('#intents input:checked').value;
    go(step + 1);
  }
  $$('[data-next]', form).forEach((b) => b.addEventListener('click', next));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const errs = stepErrors();
    if (errs.length) return showSummary(errs);
    const btn = $('#submitBtn'); btn.classList.add('is-busy'); btn.textContent = 'Sending…';
    setTimeout(() => { btn.classList.remove('is-busy'); btn.textContent = 'Submit request'; go(4); }, reduceMotion ? 0 : 700);
  });
  // Enter in a single-line field moves on instead of submitting early
  form.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || !e.target.matches('input[type=text], input[type=email], input[type=tel]') || step === 3) return;
    e.preventDefault(); next();
  });
  back.addEventListener('click', () => history.back());
  window.addEventListener('popstate', (e) => {
    const s = e.state && e.state.step;
    if (!s) return go(1, { push: false });
    if (s === 4 || step === 4) return go(1, { push: false });
    intent = e.state.intent || intent;
    go(s, { push: false });
  });
  history.replaceState({ step: 1 }, '', location.pathname + location.search);

  /* ---------- confirmation ---------- */
  function fillSummary() {
    const fd = new FormData(form);
    const ref = (intent === 'quote' ? 'SQ-' : intent === 'sell' ? 'SI-' : intent === 'supply' ? 'SC-' : 'GI-') + String(Math.floor(100000 + Math.random() * 900000));
    const rows = [['Reference', ref, true], ['Type', INTENT_NAME[intent]]];
    if (intent === 'quote' || intent === 'sell') {
      const parts = $$('.part', partsEl).filter((r) => $('input', r).value.trim());
      if (parts.length) rows.push(['Parts', parts.length === 1 ? $('input', parts[0]).value.trim() : `${parts.length} part numbers`]);
      if (bom.state === 'done') rows.push(['BOM', bom.file.name]);
    }
    if (intent === 'supply') rows.push(['Needs', fd.getAll('needs').join(', ')]);
    if (intent === 'general') rows.push(['Topic', fd.get('topic')]);
    rows.push(['Reply to', fd.get('email')]);
    const dl = $('#summaryList'); dl.innerHTML = '';
    rows.forEach(([k, v, mono]) => { const d = document.createElement('div'); d.className = 'xsum'; d.innerHTML = `<dt></dt><dd${mono ? ' class="is-mono"' : ''}></dd>`; d.firstChild.textContent = k; d.lastChild.textContent = v; dl.appendChild(d); });
    const quoteish = intent === 'quote' || intent === 'sell';
    $('#next1').textContent = quoteish ? 'A commodity specialist checks availability across Smith’s global network and qualified sources.' : 'The right team at Smith reads your request and picks a specialist for it.';
    $('#next2h').textContent = intent === 'quote' ? 'Quote' : intent === 'sell' ? 'Offer' : 'Reply';
    $('#next2').textContent = intent === 'quote' ? 'You’ll get pricing, lead times and date codes by email — usually within 24 hours.'
      : intent === 'sell' ? 'You’ll get an offer for your inventory by email — usually within two business days.'
      : 'You’ll hear back by email within one business day.';
  }
  $('#restartBtn').addEventListener('click', () => {
    form.reset(); intent = null;
    $$('.part', partsEl).forEach((p) => p.remove()); partSeq = 0; addPart(false);
    setBom('empty');
    $$('[data-field]', form).forEach((f) => { show(f, ''); const c = f.querySelector('.field__count'); if (c) c.textContent = '0 / 1000'; });
    $$('[data-group]', form).forEach((g) => { g.classList.remove('is-error'); $('#' + g.dataset.group + '-msg').hidden = true; });
    $('#consentRow').classList.remove('is-error'); $('#consent-msg').hidden = true;
    countrySel.classList.add('is-empty');
    go(1);
  });

  // ?intent=quote|supply|general|sell preselects a card (e.g. from a service page)
  const pre = new URLSearchParams(location.search).get('intent');
  const preIn = pre && $(`#intents input[value="${pre}"]`);
  if (preIn) preIn.checked = true;

  /* ---------- hero circuit: full viewport width, step at 900/1440 ---------- */
  const circuit = $('#xCircuit'), cLine = $('.xhero__line', circuit), cNodes = $$('.xhero__node-at', circuit);
  function drawCircuit() {
    const W = Math.max(circuit.getBoundingClientRect().width, 320);
    const s = Math.round(W * 900 / 1440);
    circuit.setAttribute('viewBox', `0 0 ${W} 60`);
    cLine.setAttribute('d', `M0 12H${s}C${s + 34} 12 ${s + 26} 48 ${s + 60} 48H${W}`);
    cNodes[0].setAttribute('transform', `translate(${Math.round(W * 646 / 1440)} 12)`);
    cNodes[1].setAttribute('transform', `translate(${Math.round(W * 1218 / 1440)} 48)`);
  }
  drawCircuit();
  window.addEventListener('resize', drawCircuit);

  /* ---------- entrance: title rises, the circuit draws, nodes pop ---------- */
  if (!reduceMotion) {
    const words = splitWords(title, true);
    const line = prepLine($('.xhero__line'));
    gsap.timeline({ delay: 0.15 })
      .from(words, { yPercent: 110, duration: 1, ease: 'expo.out', stagger: 0.05 })
      .from(lead, { autoAlpha: 0, y: 16, duration: 0.7, ease: 'power3.out' }, 0.35)
      .to(line, { ...DRAWN, duration: 1.8, ease: 'power2.inOut' }, 0.2)
      .from('.xhero__node-at', { scale: 0, duration: 0.6, stagger: 0.3, ease: 'back.out(2.4)', svgOrigin: undefined, transformOrigin: '50% 50%' }, 1.0)
      .from($$('.panel[data-step="1"] > *, .steps'), { autoAlpha: 0, y: 20, duration: 0.6, stagger: 0.06, ease: 'power3.out' }, 0.5)
      .from('.choice', { autoAlpha: 0, y: 16, duration: 0.5, stagger: 0.06, ease: 'power3.out' }, 0.65)
      .from('#xOffices', { autoAlpha: 0, y: 24, duration: 0.7, ease: 'power3.out' }, 0.7);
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
