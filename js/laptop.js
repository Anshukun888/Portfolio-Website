// The laptop of the hero, seen by a camera that matches the photo. Used by dive.js.
// The lid is 1 wide. Its pose in the photo was measured from the lid corners in cut.png (1920 x 1080).
import * as THREE from 'three';
import { RoundedBoxGeometry } from '../vendor/RoundedBoxGeometry.js';

const LID = { h: 0.71, r: 0.04 }, BASE = { d: 0.73, t: 0.03 };
export const SCREEN = { w: 0.94, h: 0.5875, y: 0.381 }; // 16:10, y is its middle above the hinge
const FOV = 25, TAN = Math.tan(THREE.MathUtils.degToRad(FOV / 2)), FAR = 4;
const HELD = {
  turn: new THREE.Quaternion(-0.03065, 0.93342, 0.18005, 0.30881).normalize(),
  hinge: new THREE.Vector3(-0.8261, -0.4888, -7.3462),
  open: THREE.MathUtils.degToRad(106.5),
};
const SHOWN = { turn: new THREE.Quaternion(), middle: new THREE.Vector3(0, 0, -FAR), open: THREE.MathUtils.degToRad(96) };
// Light on the lid in the photo, 7 x 5 colours. The 3D lid wears them while it is in the hand, so nobody sees the swap
const TONE = '9c9890 9f9b93 a29e95 a6a199 aaa49c aea8a0 b1aba2 8e857c 8f867d 92897f 958b82 9a9086 9f948a a79c91 898076 8a7f74 8e8175 938679 98897c 9e8e80 a59486 877b6f 897b6d 8e7e6f 958475 988678 9c8a7c a39182 877666 8a7867 8f7c6a 968474 9b8476 9e8774 a68d77'.split(' ');
const mix = THREE.MathUtils.lerp;

function plate(w, h, r, depth, bevel) {
  const s = new THREE.Shape(), x = w / 2 - bevel, y = h / 2 - bevel, q = r - bevel;
  s.moveTo(-x + q, -y); s.lineTo(x - q, -y); s.absarc(x - q, -y + q, q, -Math.PI / 2, 0);
  s.lineTo(x, y - q); s.absarc(x - q, y - q, q, 0, Math.PI / 2);
  s.lineTo(-x + q, y); s.absarc(-x + q, y - q, q, Math.PI / 2, Math.PI);
  s.lineTo(-x, -y + q); s.absarc(-x + q, -y + q, q, Math.PI, Math.PI * 1.5);
  if (!depth) return new THREE.ShapeGeometry(s, 10);
  const g = new THREE.ExtrudeGeometry(s, { depth: depth - 2 * bevel, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 4, curveSegments: 12 });
  return g.translate(0, 0, bevel);
}

// The soft light of a studio on the metal: three.js's PMREM of its RoomEnvironment, saved as a picture
// (square roots, 1 = 8), because working it out in the browser froze the page for more than a second
async function studio() {
  const img = new Image();
  img.src = new URL('../assets/hero/studio-light.webp', import.meta.url).href;
  await img.decode();
  const c = document.createElement('canvas'), w = c.width = img.naturalWidth, h = c.height = img.naturalHeight;
  const pen = c.getContext('2d', { willReadFrequently: true });
  pen.drawImage(img, 0, 0);
  const from = pen.getImageData(0, 0, w, h).data, to = new Uint16Array(w * h * 4);
  const one = THREE.DataUtils.toHalfFloat(1), half = Uint16Array.from({ length: 256 }, (_, i) => THREE.DataUtils.toHalfFloat((i / 255) ** 2 * 8));
  for (let i = 0; i < to.length; i++) to[i] = i % 4 === 3 ? one : half[from[i]];
  const light = new THREE.DataTexture(to, w, h, THREE.RGBAFormat, THREE.HalfFloatType, THREE.CubeUVReflectionMapping);
  light.minFilter = light.magFilter = THREE.LinearFilter;
  light.needsUpdate = true;
  return light;
}

export async function mountLaptop(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.debug.checkShaderErrors = false; // asking for errors makes the page wait for the graphics card
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(FOV, 16 / 9, 0.5, 40);
  scene.environment = await studio();
  scene.environmentIntensity = 0.62;
  const key = new THREE.DirectionalLight('#fff3e8', 1.5);
  key.position.set(-2, 5, 6);
  scene.add(key);

  const silver = new THREE.MeshStandardMaterial({ color: '#bdb7ae', metalness: 0.55, roughness: 0.42 });
  const dark = new THREE.MeshBasicMaterial({ color: '#120e0e' });
  const deck = new THREE.MeshStandardMaterial({ color: '#b3ada4', metalness: 0.55, roughness: 0.42 });
  const pad = new THREE.MeshStandardMaterial({ color: '#9b948b', metalness: 0.3, roughness: 0.38 });
  const add = (to, geometry, material, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(geometry, material);
    m.position.set(x, y, z);
    to.add(m);
    return m;
  };

  // Everything turns around the middle of the screen
  const laptop = new THREE.Group(), body = new THREE.Group(), base = new THREE.Group();
  body.position.y = -SCREEN.y;
  laptop.add(body);
  scene.add(laptop);

  add(body, plate(1, LID.h, LID.r, 0.016, 0.004), silver, 0, LID.h / 2, 0);
  add(body, plate(0.985, LID.h - 0.015, LID.r - 0.007, 0, 0), dark, 0, LID.h / 2, 0.0166);
  const small = document.createElement('canvas');
  small.width = 7; small.height = 5;
  const dots = small.getContext('2d');
  TONE.forEach((c, i) => { dots.fillStyle = `#${c}`; dots.fillRect(i % 7, Math.floor(i / 7), 1, 1); });
  const tones = new THREE.CanvasTexture(small);
  tones.colorSpace = THREE.SRGBColorSpace;
  tones.generateMipmaps = false; tones.minFilter = THREE.LinearFilter;
  const tone = new THREE.MeshBasicMaterial({ map: tones, transparent: true });
  const skin = plate(1, LID.h, LID.r, 0, 0), uv = skin.attributes.uv, ps = skin.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, ps.getX(i) + 0.5, ps.getY(i) / LID.h + 0.5);
  add(body, skin.rotateY(Math.PI), tone, 0, LID.h / 2, -0.0006);
  const paint = document.createElement('canvas');
  paint.width = 1280; paint.height = 800;
  const pen = paint.getContext('2d');
  const picture = new THREE.CanvasTexture(paint);
  picture.colorSpace = THREE.SRGBColorSpace;
  picture.anisotropy = 4;
  const glow = new THREE.MeshBasicMaterial({ map: picture });
  add(body, new THREE.PlaneGeometry(SCREEN.w, SCREEN.h), glow, 0, SCREEN.y, 0.018);

  body.add(base);
  base.position.y = 0.02;
  add(base, plate(1, BASE.d, LID.r, BASE.t, 0.004).rotateX(Math.PI / 2), deck, 0, 0, BASE.d / 2);
  add(base, new THREE.CylinderGeometry(0.009, 0.009, 0.8, 12).rotateZ(Math.PI / 2), dark, 0, 0.001, 0.024);
  add(base, plate(0.86, 0.3, 0.012, 0, 0).rotateX(-Math.PI / 2), dark, 0, 0.0008, 0.24);
  add(base, plate(0.34, 0.23, 0.014, 0, 0).rotateX(-Math.PI / 2), pad, 0, 0.0009, 0.55);
  const rows = [14, 14, 14, 13, 12], keys = new THREE.InstancedMesh(new RoundedBoxGeometry(1, 1, 1, 2, 0.12), new THREE.MeshStandardMaterial({ color: '#141011', roughness: 0.8 }), 80);
  const at = new THREE.Matrix4();
  let n = 0;
  const cap = (x, z, w) => keys.setMatrixAt(n++, at.makeScale(w, 0.007, 0.044).setPosition(x, 0.0035, z));
  rows.forEach((count, r) => { const w = 0.83 / count; for (let i = 0; i < count; i++) cap(-0.415 + (i + 0.5) * w, 0.117 + r * 0.05, w - 0.009); });
  for (const [x, w] of [[-0.3, 0.2], [0, 0.36], [0.3, 0.2]]) cap(x, 0.117 + 5 * 0.05, w);
  keys.count = n;
  base.add(keys);
  for (const [z, w] of [[0.11, 0.05], [0.2, 0.03], [0.25, 0.03], [0.32, 0.045], [0.39, 0.012]]) add(base, new THREE.BoxGeometry(0.002, 0.01, w), dark, -0.5, -0.014, z);

  // ---- What is on the screen: a bar with the name, and the recording under it
  function show(media, name) {
    pen.fillStyle = '#080607'; pen.fillRect(0, 0, 1280, 800);
    if (media) {
      pen.fillStyle = '#F8ECE4'; pen.fillRect(0, 0, 1280, 80);
      pen.fillStyle = '#DAA493';
      for (const x of [36, 64, 92]) { pen.beginPath(); pen.arc(x, 40, 9, 0, 7); pen.fill(); }
      pen.fillStyle = '#3A0A14'; pen.font = '600 32px "Funnel Sans", system-ui'; pen.textBaseline = 'middle'; pen.fillText(name, 128, 42);
      try { pen.drawImage(media, 0, 80, 1280, 720); } catch { /* not loaded yet: stays dark */ }
    }
    picture.needsUpdate = true;
  }
  show(null);

  const heldMiddle = new THREE.Vector3(0, SCREEN.y, 0).applyQuaternion(HELD.turn).add(HELD.hinge);
  const spinner = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), probe = new THREE.Vector3(), spot = {};
  let width = 1, height = 1;

  return {
    show,
    // Height of the whole photo (or its landing twin) in px, so the screen is `px` wide at the end
    landingHeight: px => px * 2 * FAR * TAN / SCREEN.w,
    size(w, h) {
      width = w; height = h;
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
      renderer.setSize(w, h, false);
    },
    // k: 0 in the hand, 1 straight on. tall: height in px of the full picture. x, y: where the middle of the screen goes.
    draw({ k, tall, x, y, spin = 0, tip = 0, near = 0, lit = 1 }) {
      laptop.quaternion.slerpQuaternions(HELD.turn, SHOWN.turn, k);
      if (spin || tip) laptop.quaternion.premultiply(spinner.setFromAxisAngle(UP, spin)).multiply(spinner.setFromAxisAngle(probe.set(1, 0, 0), tip));
      laptop.position.lerpVectors(heldMiddle, SHOWN.middle, k);
      laptop.position.z -= near;
      base.rotation.x = mix(HELD.open, SHOWN.open, k) - Math.PI / 2;
      key.intensity = 1.5 - Math.abs(Math.sin(spin / 2)) * 1.15; // the back of the lid would be pure white
      glow.color.setScalar(lit);
      tone.opacity = Math.max(0, 1 - k * 4);
      tone.visible = tone.opacity > 0;
      const wide = tall * 16 / 9;
      probe.copy(laptop.position);
      const u = wide / 2 + probe.x / -probe.z / TAN * tall / 2, v = tall / 2 - probe.y / -probe.z / TAN * tall / 2;
      camera.setViewOffset(wide, tall, u - x, v - y, width, height);
      renderer.render(scene, camera);
    },
    // Where the middle of the screen is in the photo, as a part of its 1920 x 1080
    held: (() => { const z = -heldMiddle.z * TAN; spot.x = 0.5 + heldMiddle.x / z / 2 * 9 / 16; spot.y = 0.5 - heldMiddle.y / z / 2; return spot; })(),
    ready: () => renderer.compileAsync(scene, camera),
    clear: () => renderer.clear(),
  };
}
