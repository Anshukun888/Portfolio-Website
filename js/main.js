import { startDive } from './dive.js';
import { startMotion } from './motion.js';
import { startWork } from './work.js';
import { startFilm } from './film.js';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const smooth = () => (reduced.matches ? 'auto' : 'smooth');

// ---- Header, phone menu and project details --------------------------------
const head = $('.site-head');
new IntersectionObserver(([e]) => head.classList.toggle('past', !e.isIntersecting), { rootMargin: '-65px 0px 0px' }).observe($('.dive'));

const menu = $('#menu');
$('.menu-btn').addEventListener('click', () => menu.showModal()); // a modal dialog traps focus and closes with Escape
menu.addEventListener('click', e => { if (e.target.closest('a')) menu.close(); });
matchMedia('(min-width: 768px)').addEventListener('change', e => { if (e.matches) menu.close(); });

$$('dialog').forEach(d => {
  $('[data-close]', d).addEventListener('click', () => d.close());
  d.addEventListener('click', e => { if (e.target === d) d.close(); });
});
function openDetails(id) {
  const d = $(`#details-${id}`);
  d.showModal();
  $('.details-body', d).scrollTop = 0;
}
$$('[data-details]').forEach(b => b.addEventListener('click', () => openDetails(b.dataset.details)));
startDive({ reduced, openDetails });
startMotion(reduced);
startFilm(reduced);

// ---- Work slider ---------------------------------------------------------------
const work = startWork({ reduced, openDetails });
const named = document.getElementById(location.hash.slice(1));
if (named?.matches('.item')) work.show(named);
$$('[data-filter]').forEach(b => b.addEventListener('click', () => {
  $$('[data-filter]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
  work.filter(b.dataset.filter);
}));

// ---- Links inside the page: no # in the address, so a reload starts at the top ----
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]');
  if (!a || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
  const to = document.getElementById(a.hash.slice(1));
  if (!to) return;
  e.preventDefault();
  if (to.matches('.item') && !work.show(to)) { $('[data-filter="all"]').click(); work.show(to); }
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  if (!to.matches('a, button, input')) to.tabIndex = -1;
  to.focus({ preventScroll: true });
  if (to.id === 'home' || to.id === 'main') scrollTo({ top: 0, behavior: smooth() });
  else to.scrollIntoView({ behavior: smooth() });
});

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

// ---- The cubes in Services, loaded when they come near --------------------------------------------------
const stage = $('#stage'), buttons = $('.switch'), note = $('#scene-note');
let pictured = false;
function still() {
  if (pictured) return;
  pictured = true;
  buttons.hidden = true;
  $('#tip').hidden = true;
  $('canvas', stage)?.remove();
  stage.closest('.cubes').classList.add('still');
  const img = new Image(1400, 900);
  img.alt = '';
  img.src = 'assets/cubes-still.webp';
  stage.prepend(img);
}
async function startScene() {
  if (!document.createElement('canvas').getContext('webgl2')) { still(); return; }
  try {
    const { mount } = await import('./cubes.js');
    const scene = await mount({
      stage, tip: $('#tip'), reduced,
      phone: innerWidth < 768,
      onShape(name) {
        $$('button', buttons).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.shape === name)));
        note.classList.toggle('on', name === 'chart');
      },
    });
    buttons.classList.remove('wait');
    $$('button', buttons).forEach(b => b.addEventListener('click', () => scene.show(b.dataset.shape)));
    stage.addEventListener('scenelost', still, { once: true });
  } catch (err) {
    console.warn('The 3D scene could not start.', err);
    still();
  }
}
new IntersectionObserver((es, o) => {
  if (es.some(e => e.isIntersecting)) { o.disconnect(); startScene(); }
}, { rootMargin: '600px 0px' }).observe(stage);
