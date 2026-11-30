// world.js - the floating 3D objects behind Kimberly's portfolio.
//
// Little cel-shaded, outlined objects (like drawings come to life) for the things I do:
// a game controller and a pixel heart (games), </> (code), a pencil (drawing), a camera (filming),
// and sparkles. They're scattered down the page beside the sections they belong to, so scrolling
// moves through them. As each one passes it turns with the scroll; it also bobs gently, follows the
// mouse a little, wobbles when hovered and spins when clicked.
//
// Everything is modelled in code (no model files). Draws on <canvas id="world">, which sits behind
// the page. Respects "reduce motion", pauses in background tabs, and stays out of the way on phones.

import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

const canvas = document.getElementById('world');
if (canvas) {
  try { start(); } catch (err) { console.warn('3D world unavailable:', err); canvas.remove(); }
}

function start() {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.25));   // full-screen canvas: keep the pixel count modest

  const scene = new THREE.Scene();
  const FOV = 35, DIST = 14;
  const camera = new THREE.PerspectiveCamera(FOV, innerWidth / innerHeight, 0.1, 100);
  camera.position.set(0, 0, DIST);

  const sky = new THREE.HemisphereLight(0xffffff, 0xd8c6ae, 1.7);
  const sun = new THREE.DirectionalLight(0xffffff, 2.3);
  sun.position.set(4, 6, 8);
  scene.add(sky, sun);

  // ---------- the drawn look: 3-step toon shading + an ink outline ----------
  const steps = new THREE.DataTexture(new Uint8Array([110, 110, 110, 255, 185, 185, 185, 255, 255, 255, 255, 255]), 3, 1);
  steps.minFilter = steps.magFilter = THREE.NearestFilter;
  steps.needsUpdate = true;
  const ink = new THREE.MeshBasicMaterial({ color: 0x3b2f27, side: THREE.BackSide });
  const paints = new Map();
  const paint = (hex) => {
    if (!paints.has(hex)) paints.set(hex, new THREE.MeshToonMaterial({ color: hex, gradientMap: steps }));
    return paints.get(hex);
  };

  const C = {
    lav: 0xb9a5e6, sage: 0x9cc193, butter: 0xf2cf6f, rose: 0xec9f9a, sky: 0x9cc4e4, cream: 0xfff4e2,
    cocoa: 0x6e5444, wood: 0xf2d3a6, graphite: 0x4a3d35, metal: 0xcfc8be, eraser: 0xf0a8b5, heart: 0xe8808c,
  };

  // Adds one solid part plus its outline (the same shape, slightly bigger, drawn inside-out in ink).
  function part(group, geo, color, pos = [0, 0, 0], rot = [0, 0, 0]) {
    const m = new THREE.Mesh(geo, paint(color));
    m.position.set(...pos); m.rotation.set(...rot);
    const o = new THREE.Mesh(geo, ink);
    o.position.copy(m.position); o.rotation.copy(m.rotation); o.scale.setScalar(1.06);
    group.add(m, o);
    return m;
  }
  function roundedRect(w, h, r) {
    const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    return s;
  }
  function extrude(shape, depth, bevel = 0.06) {
    const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 4, curveSegments: 12 });
    g.center();
    return g;
  }

  // ---------- the objects ----------
  const MAKERS = {
    controller() {
      const g = new THREE.Group();
      part(g, extrude(roundedRect(2.2, 1.1, 0.5), 0.45, 0.08), C.lav);
      part(g, new THREE.CapsuleGeometry(0.42, 0.5, 6, 16), C.lav, [-0.85, -0.45, 0], [0, 0, 0.5]);
      part(g, new THREE.CapsuleGeometry(0.42, 0.5, 6, 16), C.lav, [0.85, -0.45, 0], [0, 0, -0.5]);
      part(g, new THREE.BoxGeometry(0.42, 0.13, 0.12), C.cream, [-0.6, 0.08, 0.33]);
      part(g, new THREE.BoxGeometry(0.13, 0.42, 0.12), C.cream, [-0.6, 0.08, 0.33]);
      for (const [x, y, c] of [[0.6, 0.28, C.rose], [0.6, -0.12, C.sage], [0.4, 0.08, C.butter], [0.8, 0.08, C.sky]])
        part(g, new THREE.CylinderGeometry(0.09, 0.09, 0.12, 16), c, [x, y, 0.33], [Math.PI / 2, 0, 0]);
      return g;
    },
    code() {                                    // </>
      const g = new THREE.Group();
      const chev = new THREE.Shape([[0.3, 0.6], [-0.35, 0], [0.3, -0.6], [0.42, -0.42], [-0.08, 0], [0.42, 0.42]].map(([x, y]) => new THREE.Vector2(x, y)));
      const slash = new THREE.Shape([[-0.32, -0.65], [-0.1, -0.65], [0.32, 0.65], [0.1, 0.65]].map(([x, y]) => new THREE.Vector2(x, y)));
      const cg = extrude(chev, 0.3, 0.05);
      part(g, cg, C.sage, [-0.95, 0, 0]);
      part(g, extrude(slash, 0.3, 0.05), C.rose, [0, 0, 0]);
      part(g, cg, C.sage, [0.95, 0, 0], [0, Math.PI, 0]);
      return g;
    },
    pencil() {
      const g = new THREE.Group();
      part(g, new THREE.CylinderGeometry(0.2, 0.2, 1.6, 6), C.butter);
      part(g, new THREE.CylinderGeometry(0.205, 0.205, 0.22, 16), C.metal, [0, 0.91, 0]);
      part(g, new THREE.CylinderGeometry(0.2, 0.2, 0.26, 16), C.eraser, [0, 1.15, 0]);
      part(g, new THREE.ConeGeometry(0.2, 0.42, 6), C.wood, [0, -1.01, 0], [Math.PI, 0, 0]);
      part(g, new THREE.ConeGeometry(0.075, 0.16, 12), C.graphite, [0, -1.17, 0], [Math.PI, 0, 0]);
      return g;
    },
    camera() {
      const g = new THREE.Group();
      part(g, extrude(roundedRect(1.9, 1.25, 0.25), 0.6, 0.08), C.rose);
      part(g, extrude(roundedRect(0.6, 0.25, 0.08), 0.4, 0.04), C.cocoa, [-0.45, 0.72, 0]);
      part(g, new THREE.CylinderGeometry(0.46, 0.5, 0.35, 32), C.cocoa, [0.1, -0.03, 0.5], [Math.PI / 2, 0, 0]);
      part(g, new THREE.CylinderGeometry(0.3, 0.3, 0.1, 32), C.sky, [0.1, -0.03, 0.7], [Math.PI / 2, 0, 0]);
      part(g, new THREE.CylinderGeometry(0.11, 0.11, 0.12, 16), C.butter, [0.62, 0.7, 0]);
      part(g, new THREE.BoxGeometry(0.28, 0.18, 0.08), C.cream, [-0.62, 0.32, 0.38]);
      return g;
    },
    heart() {                                   // a pixel-art heart
      const g = new THREE.Group();
      const pts = [[1, 0], [3, 0], [3, -1], [5, -1], [5, 0], [7, 0], [7, -1], [8, -1], [8, -3], [7, -3], [7, -4], [6, -4],
                   [6, -5], [5, -5], [5, -6], [3, -6], [3, -5], [2, -5], [2, -4], [1, -4], [1, -3], [0, -3], [0, -1], [1, -1]];
      const shape = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x * 0.24, y * 0.24)));
      part(g, extrude(shape, 0.36, 0.02), C.heart);
      part(g, new THREE.BoxGeometry(0.22, 0.22, 0.05), C.cream, [-0.55, 0.22, 0.2]);   // the shine pixel
      return g;
    },
    sparkle() {                                 // a soft four-point star
      const g = new THREE.Group();
      const s = new THREE.Shape(), r = 0.55, k = 0.1;
      const tip = (a) => [Math.cos(a) * r, Math.sin(a) * r];
      s.moveTo(...tip(Math.PI / 2));
      for (let i = 1; i <= 4; i++) {
        const a = Math.PI / 2 - i * Math.PI / 2, mid = a + Math.PI / 4;
        s.quadraticCurveTo(Math.cos(mid) * r * k, Math.sin(mid) * r * k, ...tip(a));
      }
      part(g, extrude(s, 0.14, 0.04), C.butter);
      return g;
    },
  };

  // Where things float: beside which part of the page, which side, how far down it (0-1), size.
  const LAYOUT = [
    ['controller', '.hero2', 1, 0.22, 1.0], ['sparkle', '.hero2', 1, 0.7, 0.45], ['pencil', '.hero2', -1, 0.72, 0.9],
    ['sparkle', '.hero2', -1, 0.2, 0.35],
    ['code', '#work', 1, 0.25, 0.85], ['pencil', '#work', -1, 0.7, 0.8],
    ['heart', '#games', 1, 0.08, 0.75], ['controller', '#games', -1, 0.32, 0.9], ['sparkle', '#games', 1, 0.55, 0.4],
    ['code', '#games', -1, 0.82, 0.75], ['camera', '#bilbao-sec', 1, 0.2, 0.8], ['sparkle', '#bilbao-sec', -1, 0.7, 0.45],
    ['code', '#skills', 1, 0.3, 0.7], ['sparkle', '#skills', -1, 0.75, 0.45],
    ['camera', '#creative', -1, 0.12, 0.9], ['sparkle', '#creative', 1, 0.35, 0.45], ['heart', '#creative', 1, 0.8, 0.6],
    ['camera', '#rir', 1, 0.3, 0.8], ['pencil', '#path', 1, 0.35, 0.85], ['sparkle', '#path', -1, 0.85, 0.4],
    ['heart', '#contact', -1, 0.4, 0.7], ['sparkle', '#contact', 1, 0.5, 0.5],
  ];

  const things = [];
  LAYOUT.forEach(([kind, sel, side, along, size], i) => {
    const anchor = document.querySelector(sel);
    if (!anchor) return;
    const obj = MAKERS[kind]();
    const box = new THREE.Box3().setFromObject(obj), dims = box.getSize(new THREE.Vector3());
    const holder = new THREE.Group();
    holder.add(obj);
    scene.add(holder);
    const t = {
      kind, anchor, side, along, size, holder, obj, width: Math.max(dims.x, dims.y),
      phase: i * 1.7, spinDir: i % 2 ? 1 : -1,
      baseRot: new THREE.Euler(0.2 * Math.sin(i * 2.1), 0.5 * Math.cos(i * 1.3), (kind === 'pencil' ? 0.7 : 0.25) * (i % 2 ? 1 : -1)),
      spin: 0, spinVel: 0, hover: 0, wobble: 0, homeY: 0,
    };
    obj.traverse((m) => { if (m.isMesh) m.userData.thing = t; });
    things.push(t);
  });

  // ---------- layout: page pixels -> 3D units ----------
  let k = 0, W = innerWidth, H = innerHeight;   // k = 3D units per screen pixel (at the objects' depth)
  let sizedW = 0, sizedH = 0;
  function layout() {
    W = innerWidth; H = innerHeight;
    if (W !== sizedW || H !== sizedH) {       // resizing the canvas reallocates it, so only do it when the window changed
      sizedW = W; sizedH = H;
      renderer.setSize(W, H, false);
      camera.aspect = W / H; camera.updateProjectionMatrix();
    }
    k = (2 * DIST * Math.tan(THREE.MathUtils.degToRad(FOV / 2))) / H;
    const contentHalf = Math.min(540, W / 2);
    const margin = (W / 2 - contentHalf);                    // empty space beside the content
    const xPx = margin > 120 ? contentHalf + margin / 2 : W / 2 - Math.min(90, W * 0.14);
    const sizePx = margin > 120 ? Math.min(margin * 0.85, 200) : (W < 700 ? 90 : 130);
    for (const t of things) {
      const r = t.anchor.getBoundingClientRect();
      const pageY = r.top + scrollY + r.height * t.along;
      t.homeY = -(pageY - H / 2) * k;
      t.holder.position.x = t.side * xPx * k;
      const s = (sizePx * t.size * k) / t.width;
      t.holder.scale.setScalar(s);
      t.scale = s;
    }
  }
  layout();
  let layoutQueued = false;
  const layoutSoon = () => { if (!layoutQueued) { layoutQueued = true; requestAnimationFrame(() => { layoutQueued = false; layout(); }); } };
  addEventListener('resize', layoutSoon);
  new ResizeObserver(layoutSoon).observe(document.body);   // images loading change the page height

  // ---------- mouse, hover, click ----------
  const mouse = new THREE.Vector2(0, 0), ndc = new THREE.Vector2(9, 9), ray = new THREE.Raycaster();
  let hovered = null, pointerMoved = false;
  addEventListener('pointermove', (e) => {
    pointerMoved = true;
    mouse.set(e.clientX / W - 0.5, e.clientY / H - 0.5);
    ndc.set((e.clientX / W) * 2 - 1, -(e.clientY / H) * 2 + 1);
  }, { passive: true });
  addEventListener('pointerdown', () => {
    if (hovered && !reduce) hovered.spinVel += 14;          // a happy spin
  });

  // ---------- theme ----------
  function applyTheme() {
    const dark = document.documentElement.dataset.theme === 'dark';
    ink.color.set(dark ? 0x120e0b : 0x3b2f27);
    sky.intensity = dark ? 1.25 : 1.7;
    sky.groundColor.set(dark ? 0x3a2f27 : 0xd8c6ae);
  }
  applyTheme();
  addEventListener('themechange', applyTheme);

  // ---------- animate ----------
  let lastScroll = scrollY, prev = performance.now(), smoothX = 0, smoothY = 0, drewEmpty = false;
  const visibleHolders = [];
  const halfView = () => (H * k) / 2;
  renderer.setAnimationLoop((now) => {
    if (document.hidden) return;
    const dt = Math.min((now - prev) / 1000, 0.05); prev = now;
    const time = now / 1000;
    const sY = scrollY, scrollVel = sY - lastScroll; lastScroll = sY;
    camera.position.y = -sY * k;

    // follow the mouse a little
    smoothX += (mouse.x - smoothX) * Math.min(1, dt * 3);
    smoothY += (mouse.y - smoothY) * Math.min(1, dt * 3);

    visibleHolders.length = 0;
    for (const t of things) {
      const onScreen = (t.homeY - camera.position.y) / halfView();   // -1 (bottom) .. 1 (top) while visible
      t.onScreen = onScreen;
      t.holder.visible = Math.abs(onScreen) <= 1.6;
      if (t.holder.visible) visibleHolders.push(t.holder);
    }

    // nothing nearby: clear once, then skip drawing until something comes back into view
    if (!visibleHolders.length) {
      hovered = null;
      if (!drewEmpty) { renderer.render(scene, camera); drewEmpty = true; }
      return;
    }
    drewEmpty = false;

    // what's under the pointer? (only worth asking when the pointer or the page moved)
    if (pointerMoved || scrollVel !== 0) {
      pointerMoved = false;
      ray.setFromCamera(ndc, camera);
      const hit = ray.intersectObjects(visibleHolders, true)[0];
      hovered = hit ? hit.object.userData.thing : null;
    }

    for (const t of things) {
      if (!t.holder.visible) continue;
      const onScreen = t.onScreen;

      if (reduce) {
        t.holder.position.y = t.homeY;
        t.obj.rotation.copy(t.baseRot);
        continue;
      }
      // float + parallax
      t.holder.position.y = t.homeY + Math.sin(time * 0.9 + t.phase) * 0.12 - smoothY * 0.35;
      t.holder.position.z = Math.sin(time * 0.6 + t.phase) * 0.3;
      // spin: a slow drift, a kick from scrolling, plus clicks
      t.spinVel += scrollVel * 0.004 * t.spinDir;
      t.spinVel *= Math.pow(0.04, dt);
      t.spin += (0.25 * t.spinDir + t.spinVel) * dt;
      // hover: grow a touch and wobble
      t.hover += ((hovered === t ? 1 : 0) - t.hover) * Math.min(1, dt * 8);
      t.wobble += dt * 9;
      t.holder.scale.setScalar(t.scale * (1 + 0.15 * t.hover));
      // turn with the scroll as it passes through the screen
      t.obj.rotation.set(
        t.baseRot.x + onScreen * 0.35 + smoothY * 0.4,
        t.baseRot.y + t.spin + onScreen * 0.9 + smoothX * 0.6,
        t.baseRot.z + Math.sin(t.wobble) * 0.12 * t.hover,
      );
    }
    renderer.render(scene, camera);
  });

  canvas.classList.add('on');
}
