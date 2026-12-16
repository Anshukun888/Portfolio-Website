// 3D motion tied to the scroll. Every kind of thing moves in its own way, and lies flat before you read it.
// Nothing is ever hidden: without JavaScript, or with reduced motion, the page is simply flat.
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const MOVES = {
  // a heading stands up from the floor
  'main h2': { to: 0.82, at: '50% 100%', fn: q => `perspective(900px) rotateX(${62 * q}deg)` },
  // project pictures swing in like doors, from alternating sides
  '.item-pic': { to: 0.5, at: i => (i % 2 ? '100% 50%' : '0% 50%'), fn: (q, i) => `perspective(1400px) translateZ(${-140 * q}px) rotateY(${(i % 2 ? -1 : 1) * 48 * q}deg)` },
  // service pictures open like a laptop
  '.half-pic img': { to: 0.5, at: '50% 100%', fn: q => `perspective(1300px) rotateX(${-58 * q}deg)` },
  // the blocks of each step fall into place, one after another
  '.stack i': { to: 0.5, at: '50% 50%', late: i => i * 0.045, fn: (q, i) => `perspective(700px) translateY(${-Math.min(56, innerWidth * 0.05) * q}px) rotateX(${200 * q}deg) rotateZ(${(i % 2 ? -1 : 1) * 70 * q}deg)` },
  // the portrait turns towards you, and I stand in front of my card
  '.portrait': { to: 0.42, at: '50% 50%', fn: q => `perspective(1200px) rotateY(${32 * q}deg) rotateX(${8 * q}deg) scale(${1 - 0.06 * q})` },
  '.skills dl > div': { to: 0.66, at: i => (i ? '0% 50%' : '100% 50%'), fn: (q, i) => `perspective(1100px) rotateY(${(i ? 1 : -1) * 55 * q}deg)` },
  // certificates hang from their top edge
  '.awards li': { to: 0.72, at: '50% 0%', late: i => i * 0.07, fn: q => `perspective(800px) rotateX(${-75 * q}deg)` },
  // the form is a sheet of paper that gets up
  '.form': { to: 0.5, at: '50% 100%', fn: q => `perspective(1600px) translateZ(${-120 * q}px) rotateX(${34 * q}deg)` },
};

export function startMotion(reduced) {
  let list = [], frame = 0;
  const page = el => { let y = 0; for (let e = el; e; e = e.offsetParent) y += e.offsetTop; return y; };

  function collect() {
    const h = innerHeight, end = document.documentElement.scrollHeight - h;
    for (const o of list) {
      if (!o.el.offsetParent) { o.off = true; continue; }
      o.off = false;
      const y = page(o.el) + (o.foot ? o.el.offsetHeight : 0);
      // moves while the top goes from the bottom edge of the screen up to `to`
      o.a = y - h;
      o.b = Math.min(y - h * o.m.to, end - 4);
      if (o.b <= o.a) o.a = o.b - h * 0.2;
    }
  }
  function draw() {
    frame = 0;
    let busy = false;
    for (const o of list) {
      if (o.off) continue;
      const late = o.late * innerHeight;
      const goal = reduced.matches ? 0 : 1 - clamp((scrollY - o.a - late) / (o.b - o.a), 0, 1);
      const want = goal * goal * (3 - 2 * goal);
      o.q += (want - o.q) * (o.fresh ? 1 : 0.22);
      if (Math.abs(want - o.q) < 0.002) o.q = want; else busy = true;
      o.fresh = false;
      if (o.q === o.was) continue;
      o.was = o.q;
      o.el.style.transform = o.q ? o.m.fn(o.q, o.i) : '';
    }
    if (busy) wake();
  }
  const wake = () => { frame ||= requestAnimationFrame(draw); };

  for (const [select, m] of Object.entries(MOVES)) {
    document.querySelectorAll(select).forEach(el => {
      const i = [...el.parentElement.children].indexOf(el);
      const n = select === '.item-pic' ? [...document.querySelectorAll('.item')].indexOf(el.parentElement) : i;
      el.style.transformOrigin = typeof m.at === 'function' ? m.at(n) : m.at;
      const step = select === '.stack i' ? [...document.querySelectorAll('.steps li')].indexOf(el.closest('li')) : 0;
      list.push({ el, m, i: n, q: 0, was: 0, fresh: true, late: m.late ? m.late(n + step) : 0, foot: select === '.stack i' });
    });
  }
  collect();
  draw();
  addEventListener('scroll', wake, { passive: true });
  new ResizeObserver(() => { collect(); wake(); }).observe(document.body);
  reduced.addEventListener('change', wake);
}
