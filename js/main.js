const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const smooth = () => (reduced.matches ? 'auto' : 'smooth');

// ---- Header, phone menu and project details --------------------------------
const head = $('.site-head');
new IntersectionObserver(([e]) => head.classList.toggle('past', !e.isIntersecting), { rootMargin: '-73px 0px 0px' }).observe($('.hero'));

const menu = $('#menu');
$('.menu-btn').addEventListener('click', () => menu.showModal()); // a modal dialog traps focus and closes with Escape
menu.addEventListener('click', e => { if (e.target.closest('a')) menu.close(); });
matchMedia('(min-width: 768px)').addEventListener('change', e => { if (e.matches) menu.close(); });

$$('dialog').forEach(d => {
  $('[data-close]', d).addEventListener('click', () => d.close());
  d.addEventListener('click', e => { if (e.target === d) d.close(); });
});
$$('[data-details]').forEach(b => b.addEventListener('click', () => {
  const d = $(`#details-${b.dataset.details}`);
  d.showModal();
  $('.details-body', d).scrollTop = 0;
}));

// ---- Work slider -----------------------------------------------------------
const track = $('#track'), slides = $$('.slide', track), jumps = $$('[data-jump]'), status = $('#slide-status');
const prev = $('#prev'), next = $('#next');
const flat = matchMedia('(max-width: 767px)');
let shown = slides, current = -1, quiet = true;

const leftOf = s => s.offsetLeft - (track.clientWidth - s.offsetWidth) / 2;
function nearest() {
  let best = 0, gap = Infinity;
  shown.forEach((s, i) => { const d = Math.abs(leftOf(s) - track.scrollLeft); if (d < gap) { gap = d; best = i; } });
  return best;
}
function go(i, behavior = smooth()) {
  i = Math.max(0, Math.min(shown.length - 1, i));
  track.scrollTo({ left: leftOf(shown[i]), behavior });
}
function setCurrent(i) {
  if (i === current) return;
  current = i;
  slides.forEach(s => {
    const on = s === shown[i];
    s.classList.toggle('is-current', on);
    s.firstElementChild.inert = !on;
  });
  jumps.forEach(b => b.setAttribute('aria-current', String(`project-${b.dataset.jump}` === shown[i].id)));
  // aria-disabled, so a keyboard user does not lose focus at the last slide
  prev.classList.toggle('off', i === 0);
  next.classList.toggle('off', i === shown.length - 1);
  prev.setAttribute('aria-disabled', String(i === 0));
  next.setAttribute('aria-disabled', String(i === shown.length - 1));
  if (!quiet) status.textContent = `Project ${i + 1} of ${shown.length}: ${shown[i].dataset.name}`;
}
function tilt() {
  const still = flat.matches || reduced.matches;
  for (const s of shown) {
    const card = s.firstElementChild;
    const d = still ? 0 : Math.max(-1, Math.min(1, (leftOf(s) - track.scrollLeft) / s.offsetWidth));
    card.style.transformOrigin = d > 0 ? 'left center' : 'right center';
    card.style.transform = Math.abs(d) < 0.002 ? '' : `perspective(1500px) rotateY(${(-d * 26).toFixed(2)}deg) scale(${(1 - Math.abs(d) * 0.06).toFixed(3)})`;
  }
}
let ticking = false;
track.addEventListener('scroll', () => {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => { ticking = false; tilt(); setCurrent(nearest()); });
}, { passive: true });

const userGo = i => { quiet = false; go(i); };
prev.addEventListener('click', () => userGo(current - 1));
next.addEventListener('click', () => userGo(current + 1));
jumps.forEach(b => b.addEventListener('click', () => {
  userGo(shown.findIndex(s => s.id === `project-${b.dataset.jump}`));
  history.replaceState(null, '', `#project-${b.dataset.jump}`);
}));
$('#slider').addEventListener('keydown', e => {
  const i = { ArrowLeft: current - 1, ArrowRight: current + 1, Home: 0, End: shown.length - 1 }[e.key];
  if (i === undefined || e.altKey || e.ctrlKey || e.metaKey) return;
  e.preventDefault();
  // Keep focus when the focused card is about to become hidden
  if (document.activeElement.closest('.slide')) track.focus({ preventScroll: true });
  userGo(i);
});
track.addEventListener('pointerdown', () => { quiet = false; });
track.addEventListener('wheel', () => { quiet = false; }, { passive: true });

function filter(cat) {
  $$('[data-filter]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.filter === cat)));
  const keep = shown[current];
  shown = slides.filter(s => cat === 'all' || s.dataset.cat === cat);
  slides.forEach(s => { s.hidden = !shown.includes(s); });
  jumps.forEach(b => { b.hidden = cat !== 'all' && b.dataset.cat !== cat; });
  const i = Math.max(0, shown.indexOf(keep));
  current = -1;
  go(i, 'instant');
  setCurrent(i);
  tilt();
}
$$('[data-filter]').forEach(b => b.addEventListener('click', () => { quiet = false; filter(b.dataset.filter); }));

// Drag with the mouse. Touch and trackpad already scroll by themselves.
let drag = null;
const stopClick = e => { e.preventDefault(); e.stopPropagation(); };
track.addEventListener('pointerdown', e => {
  if (e.pointerType !== 'mouse' || e.button) return;
  drag = { x: e.clientX, left: track.scrollLeft, start: current, moved: false };
});
addEventListener('pointermove', e => {
  if (!drag) return;
  const dx = e.clientX - drag.x;
  if (!drag.moved && Math.abs(dx) < 6) return;
  if (!drag.moved) { drag.moved = true; track.classList.add('dragging'); }
  track.scrollLeft = drag.left - dx;
});
function endDrag(e) {
  if (!drag) return;
  const { moved, x, start } = drag;
  drag = null;
  if (!moved) return;
  const dx = e.clientX - x, at = nearest();
  go(at === start && Math.abs(dx) > 60 ? start - Math.sign(dx) : at);
  addEventListener('click', stopClick, { capture: true, once: true });
  setTimeout(() => removeEventListener('click', stopClick, true), 50);
  // Snap again only after the glide, or the browser jumps
  setTimeout(() => { if (!drag) track.classList.remove('dragging'); }, 700);
}
addEventListener('pointerup', endDrag);
addEventListener('pointercancel', endDrag);
track.addEventListener('dragstart', e => e.preventDefault());
track.addEventListener('click', e => {
  const s = e.target.closest('.slide');
  if (s && s !== shown[current]) userGo(shown.indexOf(s));
});

// Links such as #project-leakguard
function openHash(behavior) {
  const s = slides.find(x => `#${x.id}` === location.hash);
  if (!s) return;
  if (s.hidden) filter('all');
  go(shown.indexOf(s), 'instant');
  $('#projects').scrollIntoView({ behavior });
}
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#project-"]');
  if (!a) return;
  e.preventDefault();
  history.pushState(null, '', a.hash);
  openHash(smooth());
  track.focus({ preventScroll: true });
});
addEventListener('hashchange', () => openHash('instant'));
new ResizeObserver(() => { if (current >= 0) go(current, 'instant'); tilt(); }).observe(track);
setCurrent(0);
tilt();
if (location.hash.startsWith('#project-')) {
  openHash('instant');
  addEventListener('load', () => openHash('instant'), { once: true });
}

// ---- Contact form ----------------------------------------------------------
const form = $('#form'), send = $('button[type="submit"]', form), result = $('#form-status');
const fields = ['name', 'email', 'need', 'message'].map(n => form.elements[n]);
const MAIL = $('[data-copy]').dataset.copy;
form.noValidate = true;

$$('[data-need]').forEach(a => a.addEventListener('click', () => {
  form.elements.need.value = a.dataset.need;
  check(form.elements.need);
}));

function problem(f) {
  const v = f.value.trim();
  if (f.name === 'name' && !v) return 'Write your name.';
  if (f.name === 'email' && !v) return 'Write your email, so I can reply.';
  if (f.name === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return 'Check the email. It should look like name@example.com.';
  if (f.name === 'need' && !v) return 'Choose what you need.';
  if (f.name === 'message' && !v) return 'Write a short message.';
  return '';
}
function check(f) {
  const text = problem(f);
  $(`#e-${f.name}`).textContent = text;
  if (text) f.setAttribute('aria-invalid', 'true'); else f.removeAttribute('aria-invalid');
  return !text;
}
fields.forEach(f => {
  f.addEventListener('blur', e => {
    // Leaving an untouched field for something outside the form is not a mistake
    if (!f.value && !form.contains(e.relatedTarget)) return;
    check(f);
  });
  f.addEventListener('input', () => { if (f.hasAttribute('aria-invalid')) check(f); });
});

function failed(d) {
  const a = document.createElement('a');
  a.href = `mailto:${MAIL}?subject=${encodeURIComponent(`${d.need}: message from ${d.name}`)}&body=${encodeURIComponent(`${d.message}\n\n${d.name}\n${d.email}`)}`;
  a.textContent = 'send it with your email app';
  result.className = 'form-status bad';
  result.replaceChildren('Your message did not send. Everything you typed is still here. Try again, or ', a, '.');
}

form.addEventListener('submit', async e => {
  e.preventDefault();
  if (send.disabled) return;
  const wrong = fields.filter(f => !check(f));
  if (wrong.length) { result.textContent = ''; wrong[0].focus(); return; }
  const d = Object.fromEntries(fields.map(f => [f.name, f.value.trim()]));
  send.disabled = true;
  send.textContent = 'Sending...';
  result.className = 'form-status';
  result.textContent = '';
  let ok = false;
  try {
    const res = await fetch(form.action, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      signal: AbortSignal.timeout(20000),
      body: JSON.stringify({
        access_key: form.elements.access_key.value,
        subject: `${d.need}: message from ${d.name}`,
        from_name: 'anshukunwar.com.np',
        replyto: d.email,
        botcheck: form.elements.botcheck.checked,
        ...d,
      }),
    });
    ok = (await res.json()).success === true;
  } catch { /* no connection, too slow, or no JSON: not sent */ }
  send.disabled = false;
  send.textContent = 'Send message';
  if (!ok) { failed(d); return; }
  form.reset();
  result.textContent = 'Message sent. I will reply to your email.';
});

$('[data-copy]').addEventListener('click', async e => {
  const b = e.currentTarget;
  try { await navigator.clipboard.writeText(MAIL); b.textContent = 'Copied'; } catch { b.textContent = 'Select the email to copy it'; }
  setTimeout(() => { b.textContent = 'Copy email'; }, 2500);
});

// ---- 3D hero, loaded last --------------------------------------------------
const stage = $('#stage'), buttons = $('.switch'), note = $('#scene-note');
let pictured = false;
function still() {
  if (pictured) return;
  pictured = true;
  buttons.hidden = true;
  $('#tip').hidden = true;
  $('canvas', stage)?.remove();
  stage.parentElement.classList.add('still');
  const img = new Image(1400, 900);
  img.alt = '';
  img.src = 'assets/hero-still.webp';
  stage.prepend(img);
}
async function startScene() {
  if (!document.createElement('canvas').getContext('webgl2')) { still(); return; }
  try {
    const { mount } = await import('./hero.js');
    const scene = await mount({
      stage, tip: $('#tip'), reduced,
      phone: innerWidth < 768,
      onShape(name) {
        $$('button', buttons).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.shape === name)));
        note.classList.toggle('on', name === 'chart');
      },
    });
    buttons.hidden = false;
    $$('button', buttons).forEach(b => b.addEventListener('click', () => scene.show(b.dataset.shape)));
    stage.addEventListener('scenelost', still, { once: true });
  } catch (err) {
    console.warn('The 3D scene could not start.', err);
    still();
  }
}
const idle = window.requestIdleCallback || (fn => setTimeout(fn, 200));
if (document.readyState === 'complete') idle(startScene); else addEventListener('load', () => idle(startScene), { once: true });
