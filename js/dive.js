// The hero: a small scroll dives into the laptop, where the projects play one after another.
// Everything on screen is a function of the clock `t`, so the dive can turn back at any moment.
import { PROJECTS } from './projects.js';

const $ = s => document.querySelector(s);
const END = 1.75, SWAP = 0.45, BACK = END / 0.9; // seconds, and how much faster the way back is
const LID = { x: 666 / 1920, y: 590 / 1080 };   // middle of the lid in the photo (1920 x 1080)
const CROP = { x: 505, y: 45, w: 746 };         // the part of the photo that the hero picture shows
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const part = (t, a, b) => clamp((t - a) / (b - a));
const mix = (a, b, k) => a + (b - a) * k;
const inOut = k => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2);
const soft = k => 1 - (1 - k) ** 3;

export function startDive({ reduced, openDetails }) {
  const zone = $('.dive'), hero = $('.hero'), show = $('#show'), words = $('.hero-text');
  const me = $('.me'), photo = $('.me img'), fingers = $('.fingers'), canvas = $('#laptop');
  const name = $('.big-name'), hand = $('.hand'), badge = $('.badge'), hint = $('.hint');
  const lap = $('.lap'), shade = $('.lap-shade'), screen = $('.screen'), flash = $('.flash'), ticket = $('.ticket'), about = $('.show-text');
  const prev = $('#prev'), next = $('#next'), pause = $('#pause'), status = $('#show-status');

  let laptop = null, loading = null, solid = false; // solid: the 3D laptop is in use, else the still picture
  let t = 0, open = false, frame = 0, last = 0, box = null;
  let index = 0, spin = null, inView = true, paused = reduced.matches, hold = false;

  // ---- Videos: one element per project, made when it is needed ---------------
  const videos = PROJECTS.map(() => null);
  function video(i) {
    if (videos[i]) return videos[i];
    const v = document.createElement('video');
    v.muted = true; v.playsInline = true; v.preload = 'auto';
    v.width = 1280; v.height = 720;
    v.poster = `assets/screens/${PROJECTS[i].id}.webp`;
    v.src = `assets/screens/${PROJECTS[i].id}.mp4`;
    v.tabIndex = -1;
    v.setAttribute('aria-hidden', 'true');
    v.hidden = true;
    v.addEventListener('ended', () => {
      if (i !== index) return;
      if (hold || paused || reduced.matches) { v.currentTime = 0; play(); } else go((i + 1) % PROJECTS.length, 'auto');
    });
    $('.screen-in').prepend(v);
    videos[i] = v;
    return v;
  }
  const posters = PROJECTS.map(() => null);
  function poster(i) {
    if (!posters[i]) { posters[i] = new Image(); posters[i].src = `assets/screens/${PROJECTS[i].id}.webp`; }
    return posters[i];
  }
  const landed = () => open && t >= END && !spin;
  function play() {
    videos.forEach((v, i) => { if (v && i !== index) v.pause(); });
    const v = videos[index];
    if (!v) return;
    if (landed() && inView && !paused && !document.hidden && !document.querySelector('dialog[open]')) {
      v.play().catch(() => { if (landed() && v.paused && !document.hidden) setPaused(true); });
    } else v.pause();
  }
  function setPaused(on) {
    paused = on;
    pause.setAttribute('aria-label', on ? 'Play the videos' : 'Pause the videos');
    pause.classList.toggle('is-paused', on);
    screen.classList.toggle('waits', on);
  }

  // ---- One project ------------------------------------------------------------
  function fill(i) {
    const p = PROJECTS[i];
    index = i;
    $('.count').textContent = `${i + 1} / ${PROJECTS.length}`;
    $('.show-one').textContent = p.text;
    $('.ticket-name').textContent = p.ticket;
    $('.t-type').textContent = p.type;
    $('.t-tools').textContent = p.tools;
    $('.t-year').textContent = p.year;
    $('.bar span').textContent = p.bar;
    $('#live').hidden = !p.live;
    if (p.live) $('#live').href = p.live;
    $('.screen-btn').setAttribute('aria-label', `View details of ${p.name}`);
    $('#details-btn .sr-only').textContent = ` of ${p.name}`;
    prev.setAttribute('aria-disabled', String(i === 0));
    next.setAttribute('aria-disabled', String(i === PROJECTS.length - 1));
    prev.classList.toggle('off', i === 0);
    next.classList.toggle('off', i === PROJECTS.length - 1);
    const v = video(i);
    videos.forEach((x, j) => { if (x) x.hidden = j !== i; });
    if (v.readyState > 0) v.currentTime = 0;
  }
  const frameOf = i => (videos[i] && videos[i].readyState > 1 ? videos[i] : poster(i));

  function go(i, how) {
    if (i < 0 || i >= PROJECTS.length || i === index || !open) return;
    if (how !== 'auto') status.textContent = `Project ${i + 1} of ${PROJECTS.length}, ${PROJECTS[i].name}`;
    if (t < END) { fill(i); if (laptop) laptop.show(frameOf(i), PROJECTS[i].bar); return; }
    if (spin) { if (!spin.swapped) fill(spin.to); spin = null; }
    if (reduced.matches) { fill(i); play(); return; }
    poster(i);
    videos[index]?.pause();
    if (solid) laptop.show(frameOf(index), PROJECTS[index].bar);
    // The laptop makes one turn. The new project is there when the screen comes round again.
    spin = { to: i, k: 0, way: i > index && !(how === 'auto' && i === 0) ? -1 : 1, swapped: false };
    if (how === 'auto' && i === 0) spin.way = -1;
    show.classList.add('leaves');
    wake();
  }

  // ---- Drawing ------------------------------------------------------------------
  function measure() {
    const h = hero.getBoundingClientRect(), keep = [me.style.cssText, lap.style.cssText];
    me.style.cssText = ''; lap.style.cssText = '';
    const p = photo.getBoundingClientRect(), s = screen.getBoundingClientRect();
    [me.style.cssText, lap.style.cssText] = keep;
    const zoom = p.width / CROP.w;
    box = {
      w: hero.clientWidth, h: hero.clientHeight,
      tall: 1080 * zoom, left: p.left - h.left - CROP.x * zoom, top: p.top - h.top - CROP.y * zoom, zoom,
      sx: s.left - h.left + s.width / 2, sy: s.top - h.top + s.height / 2, sw: s.width,
    };
    Object.assign(fingers.style, { left: `${box.left + 610 * zoom}px`, top: `${box.top + 640 * zoom}px`, width: `${190 * zoom}px` });
    Object.assign(shade.style, { left: `${box.sx - box.sw * 0.72}px`, top: `${box.sy + box.sw * 0.53}px`, width: `${box.sw * 1.44}px`, height: `${box.sw * 0.1}px` });
    laptop?.size(box.w, box.h);
  }

  function paint() {
    const push = part(t, 0, SWAP) ** 2 * 0.24;             // the view moves in towards the lid
    const k = inOut(part(t, 0.4, 1.62));                   // 0 in the hand, 1 straight on
    const away = part(t, SWAP, 0.95);                      // I move back
    const still = !solid, gone = t >= 1;
    const lx = box.left + LID.x * box.tall * 16 / 9, ly = box.top + LID.y * box.tall;

    // Words, name and badge leave first
    const out = soft(part(t, 0, 0.36));
    name.style.opacity = 1 - part(t, 0.05, 0.4); name.style.translate = `0 ${-out * 18}svh`;
    hand.style.opacity = 1 - part(t, 0, 0.26); hand.style.translate = `${-out * 8}vw ${-out * 12}svh`;
    badge.style.translate = `0 ${-(part(t, 0.02, 0.42) ** 2) * 110}svh`;
    words.style.opacity = hint.style.opacity = 1 - part(t, 0.04, 0.32); words.style.translate = `0 ${part(t, 0.04, 0.34) ** 2 * 10}svh`;

    // The photo is pushed, then falls back behind the flying laptop
    const x = mix(lx, box.sx, k), y = mix(ly, box.sy, k) - Math.sin(Math.PI * k) * box.h * 0.05;
    const size = (1 + push) * (1 - 0.15 * soft(away));
    me.style.transformOrigin = `${lx - me.offsetLeft}px ${ly - me.offsetTop}px`;
    me.style.scale = size;
    me.style.translate = t > SWAP ? `${(x - lx) * 0.5}px ${(y - ly) * 0.5}px` : '0px 0px';
    me.style.opacity = 1 - part(t, SWAP, 0.86);
    me.style.filter = away > 0 && !gone ? `blur(${(away * 7).toFixed(1)}px)` : '';
    me.style.visibility = gone ? 'hidden' : '';
    const f = box.zoom;
    fingers.style.opacity = solid && t > 0.3 ? 1 - part(t, 0.47, 0.6) : 0;
    fingers.style.transformOrigin = `${lx - box.left - 610 * f}px ${ly - box.top - 640 * f}px`;
    fingers.style.scale = me.style.scale; fingers.style.translate = me.style.translate;

    // The laptop
    const turn = spin ? inOut(spin.k) : 0;
    if (solid) {
      lap.style.opacity = ''; lap.style.transform = '';
      canvas.style.opacity = part(t, 0.33, SWAP);
      canvas.style.visibility = t > 0.33 ? 'visible' : 'hidden';
      if (t > 0.33) {
        const start = box.tall * (1 + push), end = laptop.landingHeight(box.sw);
        const hx = box.left + laptop.held.x * box.tall * 16 / 9, hy = box.top + laptop.held.y * box.tall;
        const X = lx + (hx - lx) * (1 + push), Y = ly + (hy - ly) * (1 + push);
        laptop.draw({
          k, tall: start * (end / start) ** k,
          x: mix(X, box.sx, k), y: mix(Y, box.sy, k) - Math.sin(Math.PI * k) * box.h * 0.05,
          spin: spin ? turn * Math.PI * 2 * spin.way : 0,
          tip: spin ? Math.sin(Math.PI * turn) * 0.16 : 0,
          near: spin ? Math.sin(Math.PI * turn) * 0.9 : 0,
          lit: part(t, 1.38, 1.55),
        });
      }
    } else {
      canvas.style.visibility = 'hidden';
      const side = turn < 0.5 ? turn * 180 : turn * 180 - 180;
      const grow = 0.5 + 0.5 * soft(part(t, SWAP, END));
      lap.style.opacity = part(t, SWAP, 1);
      lap.style.transform = `perspective(1400px) rotateY(${(side * (spin ? spin.way : 1)).toFixed(1)}deg) scale(${grow.toFixed(3)})`;
    }
    lap.classList.toggle('flat', still);
    screen.style.visibility = still ? (t > SWAP ? 'visible' : 'hidden') : (t >= END && !spin ? 'visible' : 'hidden');
    show.style.visibility = t > 0.33 ? 'visible' : 'hidden';
    shade.style.opacity = part(t, 1.2, 1.7) * (1 - Math.sin(Math.PI * turn) * 0.6);
  }
  function wake() {
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }
  function tick(now) {
    frame = 0;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const before = t;
    if (open && t < END) t = Math.min(END, t + dt);
    if (!open && t > 0) t = Math.max(0, t - dt * BACK);
    if (spin) {
      spin.k = Math.min(1, spin.k + dt / 1.05);
      if (!spin.swapped && spin.k >= 0.5) {
        spin.swapped = true;
        fill(spin.to);
        if (solid) laptop.show(frameOf(index), PROJECTS[index].bar);
      }
      if (spin.k >= 1) { spin = null; arrive(); }
    }
    paint();
    if (before < END && t >= END) { arrive(); settle(); }
    if (before > 0 && t <= 0) settle();
    if (spin || (open ? t < END : t > 0)) frame = requestAnimationFrame(tick);
  }

  function arrive() {
    show.classList.remove('leaves');
    show.classList.add('here');
    if (!reduced.matches) { flash.classList.remove('on'); void flash.offsetWidth; flash.classList.add('on'); }
    video(index);
    play();
    if (index + 1 < PROJECTS.length) video(index + 1); // the next one loads early
  }
  let focusAfter = false;
  function settle() {
    const on = open && t >= END;
    show.inert = !on;
    words.inert = open;
    hero.classList.toggle('is-open', on);
    if (on && focusAfter) show.focus({ preventScroll: true });
    if (!on) { focusAfter = false; badge.classList.remove('again'); void badge.offsetWidth; if (t <= 0) badge.classList.add('again'); }
  }

  function setOpen(on, quick) {
    if (on === open && !quick) return;
    open = on;
    words.inert = on;
    if (!on) {
      show.inert = true;
      show.classList.remove('here', 'leaves');
      if (spin) { if (!spin.swapped) fill(spin.to); spin = null; }
      videos[index]?.pause();
      if (solid) laptop.show(frameOf(index), PROJECTS[index].bar);
      if (show.contains(document.activeElement)) document.activeElement.blur();
    } else {
      if (t === 0) { solid = !!laptop && !reduced.matches; if (!laptop) load(); measure(); }
      if (solid) laptop.show(frameOf(index), PROJECTS[index].bar);
      video(index);
    }
    if (quick || reduced.matches) {
      t = on ? END : 0;
      paint();
      if (on) arrive();
      settle();
    } else wake();
  }

  // ---- Scroll: a small move down dives, the top brings me back ------------------
  function read(first) {
    const y = scrollY, h = innerHeight, passed = y > zone.offsetTop + zone.offsetHeight - h * 0.5;
    if (!open && y > h * 0.06) setOpen(true, first === true || passed);
    else if (open && y < h * 0.02) setOpen(false);
    if (passed && open && t < END) setOpen(true, true); // already past it: nothing to wait for
  }
  addEventListener('scroll', read, { passive: true });
  new IntersectionObserver(([e]) => { inView = e.intersectionRatio > 0.35; play(); }, { threshold: [0, 0.35, 0.7] }).observe(hero);
  document.addEventListener('visibilitychange', play);
  document.addEventListener('close', () => play(), true); // a dialog closed

  // ---- Controls -------------------------------------------------------------------
  const step = (d, how = 'user') => { const from = spin ? spin.to : index; go(from + d, how); };
  prev.addEventListener('click', () => step(-1));
  next.addEventListener('click', () => step(1));
  pause.addEventListener('click', () => { setPaused(!paused); play(); });
  const details = () => {
    if (screen.classList.contains('waits') && reduced.matches && videos[index]?.paused) { setPaused(false); play(); return; }
    videos[index]?.pause(); openDetails(PROJECTS[index].id);
  };
  $('#details-btn').addEventListener('click', () => { videos[index]?.pause(); openDetails(PROJECTS[index].id); });
  $('.screen-btn').addEventListener('click', e => { if (swiped) { e.preventDefault(); return; } details(); });
  document.addEventListener('keydown', e => {
    if (!landed() && !spin) return;
    if (!inView || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || document.querySelector('dialog[open]') || e.target.closest('input, select, textarea')) return;
    if (e.key === 'ArrowRight') step(1); else if (e.key === 'ArrowLeft') step(-1); else return;
    e.preventDefault();
  });
  // Reading or using a control should not be interrupted by the next project
  for (const el of [about, ticket, screen]) {
    el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') hold = true; });
    el.addEventListener('pointerleave', () => { hold = false; });
  }
  show.addEventListener('focusin', e => { if (e.target !== show && e.target.matches(':focus-visible')) hold = true; });
  show.addEventListener('focusout', () => { hold = false; });
  // Sideways swipes. Vertical ones stay with the page (touch-action: pan-y)
  let from = null, swiped = false;
  hero.addEventListener('pointerdown', e => { swiped = false; from = open && e.isPrimary ? { x: e.clientX, y: e.clientY } : null; });
  hero.addEventListener('pointerup', e => {
    if (!from) return;
    const dx = e.clientX - from.x, dy = e.clientY - from.y;
    from = null;
    if (Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
    swiped = true;
    setTimeout(() => { swiped = false; }, 60);
    step(dx < 0 ? 1 : -1);
  });
  hero.addEventListener('pointercancel', () => { from = null; });
  $('#dive-btn').addEventListener('click', e => {
    e.preventDefault();
    e.stopImmediatePropagation();
    focusAfter = true;
    scrollTo({ top: innerHeight * 0.3, behavior: reduced.matches ? 'auto' : 'smooth' });
  });

  // ---- Loading the 3D laptop after the page -----------------------------------------
  function load() {
    loading ||= (async () => {
      if (reduced.matches || !document.createElement('canvas').getContext('webgl2')) return;
      try {
        const { mountLaptop } = await import('./laptop.js');
        const l = await mountLaptop(canvas);
        l.size(innerWidth, innerHeight);
        await l.ready();
        laptop = l;
        measure();
        poster(0).decode().then(() => l.show(frameOf(index), PROJECTS[index].bar)).catch(() => {});
        if (t === 0) { solid = true; l.draw({ k: 0, tall: box.tall, x: 0, y: 0 }); paint(); } // the first frame is the slow one
      } catch (err) { console.warn('The 3D laptop could not start, a picture is used.', err); }
    })();
    return loading;
  }
  canvas.addEventListener('webglcontextlost', () => { laptop = null; solid = false; if (box) paint(); });
  let size = '';
  new ResizeObserver(() => {
    const s = `${hero.clientWidth} ${hero.clientHeight}`;
    if (s === size) return;
    size = s;
    measure();
    paint();
  }).observe(hero);

  setPaused(paused);
  fill(0);
  measure();
  read(true);
  paint();
  const idle = window.requestIdleCallback || (fn => setTimeout(fn, 200));
  if (document.readyState === 'complete') idle(load); else addEventListener('load', () => idle(load), { once: true });
}
