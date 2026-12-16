// The scene in Services: about 3,000 cubes that are a website or a bar chart.
// Loaded by main.js after the page is ready. See DESIGN.md, "3D scene".
import * as THREE from 'three';

const C = { ink: '#3A0A14', hot: '#821F2D', white: '#FFFFFF', cream: '#F8ECE4', slate: '#6F4248', rose: '#DAA493', blush: '#F0D6C6' };
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const rad = THREE.MathUtils.degToRad;
const clamp = THREE.MathUtils.clamp;
const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

// Same cloud on every visit
function randomFrom(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---- The two shapes -------------------------------------------------------
// A cube is { p: [x, y, z], s: [w, h, d], c: colour, bar?: number, layer?: number }

const WIN = { w: 8, h: 5.4 };

function buildWebsite(half) {
  const k = half ? 1.42 : 1;
  const out = [];
  // x and y are measured from the top left of the window, like on a screen
  const block = (x, y, w, h, z, cell, depth, colour, gap = 0.9) => {
    const nx = Math.max(1, Math.round(w / (cell * k)));
    const ny = Math.max(1, Math.round(h / (cell * k)));
    const cw = w / nx, ch = h / ny;
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const c = typeof colour === 'function' ? colour((i + 0.5) / nx, (j + 0.5) / ny) : colour;
      const [hex, lift] = Array.isArray(c) ? c : [c, 0];
      out.push({
        p: [x + (i + 0.5) * cw - WIN.w / 2, WIN.h - (y + (j + 0.5) * ch), z + lift],
        s: [cw * gap, ch * gap, depth], c: hex, layer: z,
      });
    }
  };
  block(0, 0, 8, 5.4, 0, 0.2, 0.2, C.white, 0.94);
  block(0, 0, 8, 0.5, 0.24, 0.25, 0.24, C.ink, 0.94);
  for (const [i, c] of [C.rose, C.cream, C.blush].entries()) block(0.22 + i * 0.3, 0.16, 0.19, 0.19, 0.44, 0.19, 0.14, c, 1);
  block(2.4, 0.15, 3.2, 0.2, 0.42, 0.2, 0.1, C.white);
  block(0.5, 1.0, 3.3, 0.36, 0.5, 0.12, 0.22, C.ink);
  block(0.5, 1.5, 2.5, 0.36, 0.5, 0.12, 0.22, C.ink);
  block(0.5, 2.08, 3.1, 0.11, 0.4, 0.11, 0.1, C.slate);
  block(0.5, 2.3, 2.6, 0.11, 0.4, 0.11, 0.1, C.slate);
  block(0.5, 2.62, 1.45, 0.46, 0.75, 0.115, 0.3, C.hot, 0.96);
  // The picture: sun, snow and mountains
  const ridge = u => 0.5 - 0.3 * Math.max(0, 1 - Math.abs(u - 0.62) / 0.34) - 0.16 * Math.max(0, 1 - Math.abs(u - 0.24) / 0.26) + 0.1;
  block(4.35, 0.95, 3.15, 2.2, 0.42, 0.1, 0.16, (u, v) => {
    const top = ridge(u);
    if (v > top) return v < top + 0.11 ? [C.white, 0.16] : v > 0.8 ? [C.slate, 0.26] : [C.ink, 0.16];
    if (Math.hypot((u - 0.2) * 1.43, v - 0.22) < 0.15) return [C.rose, 0.1];
    return C.blush;
  });
  for (let i = 0; i < 3; i++) {
    const x = 0.5 + i * 2.4;
    block(x, 3.5, 2.2, 1.5, 0.4, 0.15, 0.18, C.blush);
    block(x + 0.2, 3.7, 0.42, 0.42, 0.6, 0.14, 0.16, C.ink);
    block(x + 0.2, 4.35, 1.6, 0.12, 0.58, 0.12, 0.1, C.ink);
    block(x + 0.2, 4.6, 1.1, 0.12, 0.58, 0.12, 0.1, C.slate);
  }
  return out;
}

const BAR = { px: 0.43, pz: 0.8, w: 0.33, h: 4.7 };
// Rose for every state, a little deeper at the back, so the rows stay apart
const rowColour = i => `#${new THREE.Color('#B4705F').lerp(new THREE.Color(C.rose), i * 0.2).getHexString()}`;

function buildChart(data, half) {
  const out = [], bars = [];
  const perLayer = half ? 200 : 100; // 4 cubes a layer, so a cube is 50 or 25 orders
  const max = Math.max(...data.states.flatMap(s => s.orders));
  data.states.forEach((state, si) => state.orders.forEach((orders, mi) => {
    const shade = rowColour(si);
    const x = (mi - (data.months.length - 1) / 2) * BAR.px;
    const z = (si - (data.states.length - 1) / 2) * BAR.pz;
    const h = (orders / max) * BAR.h;
    const peak = orders === max;
    const [year, month] = data.months[mi].split('-');
    const bar = bars.length;
    bars.push({ x, z, h, peak, orders, state: state.name, month: `${MONTHS[month - 1]} ${year}` });
    const layers = Math.max(1, Math.round(orders / perLayer)), lh = h / layers, cw = BAR.w / 2;
    for (let l = 0; l < layers; l++) for (const a of [-0.5, 0.5]) for (const b of [-0.5, 0.5]) {
      out.push({
        p: [x + a * cw, (l + 0.5) * lh, z + b * cw],
        s: [cw * 0.95, lh * (l === layers - 1 ? 1 : 0.9), cw * 0.95],
        c: peak ? C.hot : shade, bar,
      });
    }
  }));
  return { cubes: out, bars };
}

// Give every cube a place in both shapes: button with peak bar, and left with left
function pairUp(web, chart, random) {
  const n = Math.max(web.length, chart.length);
  const fill = (list, pool) => {
    while (list.length < n) {
      const twin = pool[Math.floor(random() * pool.length)];
      list.push({ ...twin, s: twin.s.map(v => v * 0.8) }); // hidden inside its twin
    }
  };
  fill(web, web.filter(c => c.layer === 0));
  fill(chart, chart.filter(c => c.c !== C.hot));
  const order = list => {
    const hot = list.filter(c => c.c === C.hot);
    const rest = list.filter(c => c.c !== C.hot).map(c => [c.p[0] + random() * 1.6, c]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    return { hot, rest };
  };
  const w = order(web), c = order(chart), extra = c.hot.splice(w.hot.length);
  return { web: [...w.hot, ...w.rest], chart: [...c.hot, ...extra, ...c.rest], n };
}

// ---- The scene ------------------------------------------------------------

export async function mount({ stage, tip, onShape, reduced, phone }) {
  const data = await (await fetch('data/orders.json')).json();
  const random = randomFrom(20);
  const chart = buildChart(data, phone);
  const { web, chart: chartCubes, n } = pairUp(buildWebsite(phone), chart.cubes, random);
  const bars = chart.bars;
  const peak = bars.findIndex(b => b.peak);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  stage.prepend(canvas);

  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight('#ffffff', '#f6d9cb', 1.75));
  const sun = new THREE.DirectionalLight('#ffffff', 2.5);
  sun.position.set(-4, 11, 7);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(phone ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -6, near: 1, far: 30 });
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 4;
  scene.add(sun);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ color: '#5a1a14', opacity: 0.3 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const state = () => ({ p: new Float32Array(n * 3), s: new Float32Array(n * 3), c: new Float32Array(n * 3), q: new Float32Array(n) });
  const now = state(); // what is on screen
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial(), n);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  mesh.instanceColor = new THREE.InstancedBufferAttribute(now.c, 3);
  renderer.shadowMap.autoUpdate = false; // only when cubes move, not when the camera does
  scene.add(mesh);

  // Three states, each with a position, size, colour and turn per cube
  const colour = new THREE.Color();
  const fromCubes = cubes => {
    const st = state();
    cubes.forEach((cube, i) => { st.p.set(cube.p, i * 3); st.s.set(cube.s, i * 3); colour.set(cube.c).toArray(st.c, i * 3); });
    return st;
  };
  const shapes = { web: fromCubes(web), chart: fromCubes(chartCubes), cloud: state() };
  const axes = [], delay = new Float32Array(n), bulge = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const a = random() * Math.PI * 2, b = Math.acos(2 * random() - 1), r = Math.cbrt(0.12 + random() * 0.88);
    shapes.cloud.p.set([r * Math.sin(b) * Math.cos(a) * 4.2, 2.75 + r * Math.cos(b) * 2.6, r * Math.sin(b) * Math.sin(a) * 3.4], i * 3);
    shapes.cloud.s.set(Array(3).fill(0.07 + random() * 0.12), i * 3);
    shapes.cloud.c.set(shapes.web.c.subarray(i * 3, i * 3 + 3), i * 3);
    shapes.cloud.q[i] = 1 + random() * 4;
    axes.push(new THREE.Vector3(random() - 0.5, random() - 0.5, random() - 0.5).normalize());
    delay[i] = clamp((shapes.web.p[i * 3] + 4) / 8, 0, 1) * 0.3 + random() * 0.15; // a wave from left to right
    bulge.set([(random() - 0.5) * 1.6, 0.5 + random() * 1.5, (random() - 0.2) * 2.4], i * 3);
  }

  const VIEW = {
    cloud: { yaw: rad(-24), pitch: rad(9), at: new THREE.Vector3(0, 2.75, 0) },
    web: { yaw: rad(-30), pitch: rad(9), at: new THREE.Vector3(0, 2.6, 0) },
    chart: { yaw: rad(35), pitch: rad(27), at: new THREE.Vector3(0, 1.7, 0) },
  };
  const BOX = { web: [[-4, 4], [0, 5.4], [-0.1, 1]], chart: [[-4.3, 4.3], [0, 4.7], [-2.2, 2.2]] };
  BOX.cloud = BOX.web;

  const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 80);
  let shape = 'cloud', from = null, t = 1, duration = 1, travel = 0; // the move now in progress
  const copy = (to, st) => { for (const k of ['p', 's', 'c', 'q']) to[k].set(st[k]); };
  copy(now, shapes.cloud);
  const cam = { yaw: VIEW.cloud.yaw, pitch: VIEW.cloud.pitch, at: VIEW.cloud.at.clone(), dist: 20, x: 0, y: 0 };
  let camFrom = null;
  const lean = { x: 0, y: 0, tx: 0, ty: 0 }, turn = { x: 0, y: 0, tx: 0, ty: 0 };
  let spread = 0, spreadTo = 0, hover = -1, drift = 0;
  const lift = new Float32Array(bars.length);

  // How far back the camera has to be to fit the shape in the stage
  const dir = new THREE.Vector3(), probe = new THREE.Vector3();
  const place = (yaw, pitch, at, dist, x = 0, y = 0) => { // x and y slide the picture so the shape sits in the middle
    const w = 2 * stage.clientWidth / stage.clientHeight;
    camera.setViewOffset(w, 2, x * w / 2, -y, w, 2);
    dir.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
    camera.position.copy(at).addScaledVector(dir, dist);
    camera.lookAt(at);
    camera.updateMatrixWorld();
  };
  const fitted = {};
  function fit(name) {
    const v = VIEW[name], right = name === 'chart' ? 0.8 : 0.96; // the chart needs room for its shadow
    const top = name === 'chart' ? 1 - 124 / stage.clientHeight : 0.92; // room for the label above the peak
    let lo = 6, hi = 60;
    for (let i = 0; i < 18; i++) {
      const mid = (lo + hi) / 2;
      place(v.yaw, v.pitch, v.at, mid);
      let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
      for (const x of BOX[name][0]) for (const y of BOX[name][1]) for (const z of BOX[name][2]) {
        probe.set(x, y, z).project(camera);
        x0 = Math.min(x0, probe.x); x1 = Math.max(x1, probe.x);
        y0 = Math.min(y0, probe.y); y1 = Math.max(y1, probe.y);
      }
      fitted[name] = { dist: mid, x: (x0 + x1) / 2 - (right - 0.96) / 2, y: (y0 + y1) / 2 - (top - 0.92) / 2 };
      if (x1 - x0 <= right + 0.96 && y1 - y0 <= top + 0.92) hi = mid; else lo = mid;
    }
  }

  const m = new THREE.Matrix4(), pos = new THREE.Vector3(), scl = new THREE.Vector3(), quat = new THREE.Quaternion();
  function writeCubes() {
    const target = shapes[shape], done = t >= 1;
    if (!done) {
      for (let i = 0; i < n; i++) {
        const e = ease(clamp((t - delay[i]) / 0.55, 0, 1)), arc = Math.sin(Math.PI * e) * travel;
        for (let a = 0; a < 3; a++) {
          const j = i * 3 + a;
          now.p[j] = from.p[j] + (target.p[j] - from.p[j]) * e + bulge[j] * arc;
          now.s[j] = from.s[j] + (target.s[j] - from.s[j]) * e;
          now.c[j] = from.c[j] + (target.c[j] - from.c[j]) * e;
        }
        now.q[i] = from.q[i] * (1 - e);
      }
    } else copy(now, target);
    for (let i = 0; i < n; i++) {
      pos.fromArray(now.p, i * 3);
      scl.fromArray(now.s, i * 3);
      if (shape === 'cloud') pos.y += Math.sin(drift * 1.4 + i) * 0.1;
      if (shape === 'web') pos.z += web[i].layer * spread * 1.5;
      if (shape === 'chart') pos.y += lift[chartCubes[i].bar];
      if (now.q[i]) quat.setFromAxisAngle(axes[i], now.q[i]); else quat.identity();
      m.compose(pos, quat, scl).toArray(mesh.instanceMatrix.array, i * 16);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor.needsUpdate = true;
    renderer.shadowMap.needsUpdate = true;
  }

  function moveCamera(dt) {
    const v = VIEW[shape], e = camFrom ? ease(clamp(t, 0, 1)) : 1;
    const f = camFrom || cam;
    cam.yaw = THREE.MathUtils.lerp(f.yaw, v.yaw, e);
    cam.pitch = THREE.MathUtils.lerp(f.pitch, v.pitch, e);
    cam.at.lerpVectors(f.at, v.at, e);
    for (const key of ['dist', 'x', 'y']) cam[key] = THREE.MathUtils.lerp(f[key], fitted[shape][key], e);
    const k = 1 - Math.exp(-dt * 7);
    for (const o of [lean, turn]) { o.x += (o.tx - o.x) * k; o.y += (o.ty - o.y) * k; }
    place(cam.yaw + lean.x * 0.1 + turn.x, clamp(cam.pitch + lean.y * 0.05 + turn.y, rad(2), rad(58)), cam.at, cam.dist, cam.x, cam.y);
  }

  function writeTip() {
    const i = hover >= 0 ? hover : peak;
    const show = shape === 'chart' && t >= 1;
    tip.hidden = !show;
    if (!show) return;
    const b = bars[i];
    if (tip.dataset.bar !== String(i)) {
      tip.dataset.bar = i;
      tip.firstElementChild.textContent = `${b.state}, ${b.month}`;
      tip.lastElementChild.textContent = `${b.orders.toLocaleString('en')} orders`;
    }
    probe.set(b.x, b.h + lift[i], b.z).project(camera);
    const w = stage.clientWidth, half = tip.offsetWidth / 2 + 8;
    const visible = Math.min(w, innerWidth - stage.getBoundingClientRect().left);
    const x = clamp((probe.x + 1) / 2 * w, half, visible - half);
    const y = Math.max((1 - probe.y) / 2 * stage.clientHeight - 12, tip.offsetHeight + 4);
    tip.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`;
  }

  // ---- Drawing: only while something moves and the stage is on screen ------
  let frame = 0, last = 0, onScreen = true, ready = false;
  const settled = () => t >= 1 && shape !== 'cloud'
    && Math.abs(spread - spreadTo) < 0.002
    && [lean, turn].every(o => Math.abs(o.x - o.tx) + Math.abs(o.y - o.ty) < 0.0005)
    && lift.every((v, i) => Math.abs(v - (i === hover ? 0.3 : 0)) < 0.002);

  function draw(time) {
    frame = 0;
    const dt = Math.min((time - last) / 1000 || 0.016, 0.05);
    last = time;
    step(dt);
    if (!settled()) wake();
  }
  let written = false;
  function step(dt) {
    drift += dt;
    const moving = t < 1 || shape === 'cloud';
    if (t < 1) t = Math.min(1, t + dt / duration);
    const k = 1 - Math.exp(-dt * 10);
    let bend = Math.abs(spreadTo - spread);
    spread += (spreadTo - spread) * k;
    for (let i = 0; i < lift.length; i++) {
      const d = (i === hover ? 0.3 : 0) - lift[i];
      bend = Math.max(bend, Math.abs(d));
      lift[i] += d * k;
    }
    if (moving || bend > 0.0005 || !written) { writeCubes(); written = !moving; }
    moveCamera(dt);
    if (t >= 1) camFrom = null;
    renderer.render(scene, camera);
    writeTip();
    if (t >= 1 && after) { const fn = after; after = null; fn(); }
  }
  let after = null;
  function wake() {
    if (frame || !ready || !onScreen || document.hidden) return;
    if (!last || performance.now() - last > 200) last = performance.now() - 16;
    frame = requestAnimationFrame(draw);
  }
  new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; wake(); }).observe(stage);
  document.addEventListener('visibilitychange', wake);

  function go(next, seconds, then) {
    from = state();
    copy(from, now);
    camFrom = { yaw: cam.yaw, pitch: cam.pitch, at: cam.at.clone(), dist: cam.dist, x: cam.x, y: cam.y };
    travel = shape === 'cloud' ? 0.25 : 1;
    shape = next;
    t = reduced.matches ? 1 : 0;
    duration = seconds;
    written = false;
    hover = -1; spreadTo = 0; turn.tx = turn.ty = 0;
    lift.fill(0);
    after = then || null;
    tip.hidden = true;
    onShape(next);
    if (reduced.matches) { camFrom = null; spread = 0; turn.x = turn.y = lean.x = lean.y = 0; }
    wake();
  }

  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    for (const name of ['web', 'chart', 'cloud']) fit(name);
    if (t >= 1) Object.assign(cam, fitted[shape]);
    step(0);
  }

  // ---- Pointer --------------------------------------------------------------
  const ray = new THREE.Raycaster(), pointer = new THREE.Vector2(), box = new THREE.Box3(), hit = new THREE.Vector3();
  function pick(ev) {
    const r = canvas.getBoundingClientRect();
    pointer.set((ev.clientX - r.left) / r.width * 2 - 1, 1 - (ev.clientY - r.top) / r.height * 2);
    ray.setFromCamera(pointer, camera);
    if (shape === 'web') {
      box.min.set(-WIN.w / 2, 0, -0.1); box.max.set(WIN.w / 2, WIN.h, 1);
      return ray.ray.intersectBox(box, hit) ? 0 : -1;
    }
    let best = -1, near = Infinity;
    const half = BAR.w / 2 + 0.03;
    bars.forEach((b, i) => {
      box.min.set(b.x - half, 0, b.z - half); box.max.set(b.x + half, b.h + 0.06, b.z + half);
      if (ray.ray.intersectBox(box, hit)) {
        const d = hit.distanceTo(camera.position);
        if (d < near) { near = d; best = i; }
      }
    });
    return best;
  }
  function look(ev) {
    if (t < 1 || shape === 'cloud') return;
    const i = pick(ev);
    if (shape === 'chart') { hover = i; spreadTo = 0; } else { hover = -1; spreadTo = i >= 0 ? 1 : 0; }
    canvas.style.cursor = i >= 0 ? 'pointer' : 'grab';
    wake();
  }
  let drag = null;
  canvas.addEventListener('pointerdown', ev => {
    if (ev.button) return;
    drag = { x: ev.clientX, y: ev.clientY, tx: turn.tx, ty: turn.ty, moved: false };
    if (ev.pointerType === 'mouse') canvas.setPointerCapture(ev.pointerId);
  });
  canvas.addEventListener('pointermove', ev => {
    if (drag) {
      const dx = ev.clientX - drag.x, dy = ev.clientY - drag.y;
      if (Math.hypot(dx, dy) > 6) drag.moved = true;
      if (drag.moved) {
        canvas.style.cursor = 'grabbing';
        hover = -1;
        turn.tx = clamp(drag.tx - dx * 0.006, -0.7, 0.7);
        if (ev.pointerType === 'mouse') turn.ty = clamp(drag.ty + dy * 0.004, -0.2, 0.35);
        wake();
      }
    } else if (ev.pointerType === 'mouse') look(ev);
  });
  canvas.addEventListener('pointerup', ev => {
    if (drag && !drag.moved && ev.pointerType !== 'mouse') look(ev);
    drag = null;
  });
  canvas.addEventListener('pointercancel', () => { drag = null; });
  canvas.addEventListener('pointerleave', ev => {
    if (ev.pointerType !== 'mouse') return;
    hover = -1; spreadTo = 0; wake();
  });
  if (!reduced.matches && matchMedia('(hover: hover)').matches) {
    stage.closest('section').addEventListener('pointermove', ev => {
      lean.tx = (ev.clientX / innerWidth - 0.5) * 2;
      lean.ty = (ev.clientY / innerHeight - 0.5) * 2;
      wake();
    });
  }
  canvas.addEventListener('webglcontextlost', () => stage.dispatchEvent(new Event('scenelost')));

  // ---- The story: cloud, website, chart, stop -------------------------------
  writeCubes();
  await renderer.compileAsync(scene, camera); // shaders compile without blocking the page
  let pause = 0;
  new ResizeObserver(resize).observe(stage);
  resize();
  ready = true;
  if (reduced.matches) go('web', 1);
  else {
    wake();
    // The story waits until the visitor sees it
    new IntersectionObserver((es, o) => {
      if (!es.some(e => e.isIntersecting)) return;
      o.disconnect();
      if (shape === 'cloud') pause = setTimeout(() => go('web', 2.5, () => { pause = setTimeout(() => go('chart', 2.6), 1800); }), 300);
    }, { threshold: 0.35 }).observe(stage);
  }
  return {
    show(name) {
      clearTimeout(pause);
      after = null;
      if (name !== shape) go(name, 2.2);
    },
  };
}
