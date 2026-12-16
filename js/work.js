// "My work": the project pictures stand in a half circle and move on by themselves.
// `pos` is where the circle is now, `goal` where it goes. Each picture is placed by its distance to the front.
const SHOW = 5500; // ms for one project
const $ = s => document.querySelector(s);
const mod = (a, n) => ((a % n) + n) % n;

export function startWork({ reduced, openDetails }) {
  const list = $('.items'), all = [...list.children], count = $('#work-count'), status = $('#work-status'), pause = $('#work-pause');
  const prev = $('#work-prev'), next = $('#work-next');
  let items = all, pos = 0, goal = 0, spread = reduced.matches ? 1 : 0;
  let frame = 0, last = 0, timer = 0, inView = false, hold = false, paused = reduced.matches, drag = null, dragged = false, front = -1;

  // Two projects go there and back, more of them go round
  const round = () => items.length > 2;
  const away = i => { const n = items.length; return round() ? mod(i - pos + n / 2, n) - n / 2 : i - pos; };
  const current = () => (round() ? mod(Math.round(goal), items.length) : goal);

  function paint() {
    const w = list.clientWidth, phone = w < 700;
    items.forEach((li, i) => {
      const d = away(i), far = Math.abs(d), side = Math.sign(d), near = Math.min(far, 1), rest = Math.max(0, far - 1);
      const [pic, text] = li.children;
      const x = side * (near * (phone ? 0.6 : 0.46) + rest * (phone ? 0.2 : 0.15)) * w * spread;
      pic.style.transform = far < 0.001 ? '' : `translateX(${x.toFixed(1)}px) translateZ(${(-(near * 260 + rest * 200)).toFixed(1)}px) rotateY(${(-side * (near * 46 + rest * 8) * spread).toFixed(2)}deg)`;
      pic.style.opacity = round() ? Math.min(1, Math.max(0, (items.length / 2 - far) / 0.4)) : 1; // it changes sides at the back, unseen
      li.style.zIndex = 20 - Math.round(far * 4);
      pic.style.setProperty('--shade', Math.min(0.5, far * 0.3).toFixed(3));
      text.style.opacity = Math.max(0, 1 - far * 2.4);
      text.style.translate = `${(d * 60).toFixed(1)}px 0`;
      text.style.visibility = far < 0.42 ? 'visible' : 'hidden';
    });
  }
  function tick(now) {
    frame = 0;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!drag) pos += (goal - pos) * (1 - Math.exp(-dt * 5.2));
    if (inView || reduced.matches) spread += (1 - spread) * (1 - Math.exp(-dt * 4));
    if (!drag && Math.abs(goal - pos) < 0.0015) pos = goal;
    if (spread > 0.998) spread = 1;
    paint();
    if (pos !== goal && !drag || (inView && spread < 1)) wake();
  }
  function wake() { if (!frame) { last = last && performance.now() - last < 100 ? last : performance.now(); frame = requestAnimationFrame(tick); } }

  function settle(say) {
    const i = current();
    if (i !== front) {
      front = i;
      items.forEach((li, j) => { li.lastElementChild.inert = j !== i; li.setAttribute('aria-hidden', String(j !== i)); });
      count.textContent = `${i + 1} / ${items.length}`;
    }
    if (say) status.textContent = `Project ${i + 1} of ${items.length}, ${items[i].querySelector('h3').textContent}`;
    prev.classList.toggle('off', !round() && i === 0);
    next.classList.toggle('off', !round() && i === items.length - 1);
    for (const b of [prev, next]) b.setAttribute('aria-disabled', String(b.classList.contains('off')));
    if (reduced.matches) { pos = goal; paint(); } else wake();
    clock();
  }
  function move(by, say) {
    const to = Math.round(goal) + by;
    if (!round() && (to < 0 || to >= items.length)) return;
    goal = to;
    settle(say);
  }
  const moves = () => inView && !hold && !paused && !drag && !document.hidden && !document.querySelector('dialog[open]');
  function clock() {
    clearTimeout(timer);
    if (moves()) timer = setTimeout(() => move(!round() && goal === items.length - 1 ? -goal : 1), SHOW);
  }
  function setPaused(on) {
    paused = on;
    pause.classList.toggle('is-paused', on);
    pause.setAttribute('aria-label', on ? 'Let the projects move on by themselves' : 'Stop the projects from moving');
    clock();
  }

  prev.addEventListener('click', () => move(-1, true));
  next.addEventListener('click', () => move(1, true));
  pause.addEventListener('click', () => setPaused(!paused));
  $('#projects').addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (e.key === 'ArrowRight') move(1, true); else if (e.key === 'ArrowLeft') move(-1, true); else return;
    e.preventDefault();
    e.stopPropagation();
  });

  // It waits while somebody reads or uses it. Moving counts, not resting: a mouse often just lies there after scrolling
  const area = $('#work-show');
  for (const el of [...all.map(li => li.lastElementChild), $('.work-controls')]) {
    el.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && !hold) { hold = true; clock(); } });
    el.addEventListener('pointerleave', () => { if (hold) { hold = false; clock(); } });
  }
  area.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) { hold = true; clock(); } });
  area.addEventListener('focusout', () => { hold = false; clock(); });
  document.addEventListener('visibilitychange', clock);
  document.addEventListener('close', clock, true);
  new IntersectionObserver(([e]) => { inView = e.isIntersecting; if (inView) wake(); clock(); }, { threshold: 0.3 }).observe(list);

  // The pictures follow a sideways drag. Vertical swipes stay with the page (touch-action: pan-y)
  list.addEventListener('pointerdown', e => {
    dragged = false;
    if (e.isPrimary && !e.button && e.target.closest('.item-pic')) drag = { x: e.clientX, pos, id: e.pointerId, on: false };
  });
  addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    if (!drag.on && Math.abs(dx) < 8) return;
    drag.on = dragged = true;
    clearTimeout(timer);
    pos = drag.pos - dx / (list.clientWidth * 0.5);
    if (!round()) pos = Math.min(items.length - 0.7, Math.max(-0.3, pos));
    paint();
  });
  const drop = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const was = drag, dx = e.clientX - was.x;
    drag = null;
    if (!was.on) { clock(); return; }
    const by = e.type === 'pointercancel' ? 0 : Math.round(pos - goal) || (Math.abs(dx) > 40 ? -Math.sign(dx) : 0);
    if (by) move(by, true); else settle();
    wake();
    setTimeout(() => { dragged = false; }, 60);
  };
  addEventListener('pointerup', drop);
  addEventListener('pointercancel', drop);
  list.addEventListener('dragstart', e => e.preventDefault());
  // A click on a picture at the side brings it to the front, a click on the front one opens the details
  list.addEventListener('click', e => {
    const pic = e.target.closest('.item-pic');
    if (!pic || dragged) return;
    const i = items.indexOf(pic.parentElement);
    if (i === current()) openDetails(pic.parentElement.id.replace('project-', ''));
    else move(Math.round(away(i) + pos - goal), true);
  });

  // The buttons stand right under the picture, so they can always be seen
  const place = () => {
    const pic = items[0].firstElementChild;
    area.style.setProperty('--under', `${list.offsetTop + pic.offsetTop + pic.offsetHeight}px`);
    paint();
  };
  new ResizeObserver(place).observe(list);
  reduced.addEventListener('change', () => { setPaused(reduced.matches); spread = 1; settle(); });
  setPaused(paused);
  settle();
  place();

  return {
    filter(kind) {
      const now = items[current()];
      all.forEach(li => { li.hidden = kind !== 'all' && li.dataset.cat !== kind; });
      items = all.filter(li => !li.hidden);
      pos = goal = Math.max(0, items.indexOf(now));
      front = -1;
      if (!reduced.matches) spread = 0; // the new set opens like a hand of cards
      settle();
    },
    // Brings a project to the front, for links to #project-...
    show(li) {
      if (li.hidden) return false;
      move(Math.round(away(items.indexOf(li)) + pos - goal));
      return true;
    },
  };
}
