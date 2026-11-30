// viewer.js - the live 3D preview on the Bilbao Room card.
//
// Draws the room from bilbao-preview/room.json (exported from Unity with Bilbao > Export Web Preview).
// It turns slowly on its own; drag (or swipe sideways on a phone) to look around from the same spot.
// After a few seconds without touching it, it starts turning again.
// It only loads when the card is about to scroll into view, only draws while visible,
// and switches itself off once the full game is opened in the card.

import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

const frame = document.querySelector('.play-frame[data-preview]');
if (frame) {
  const base = frame.dataset.preview;                 // e.g. "bilbao-preview/"
  const canvas = frame.querySelector('canvas.preview3d');
  const hint = frame.querySelector('.preview-hint');

  // ---- The viewpoint: middle of the main room, eye height (Unity metres; Z is flipped for the web) ----
  const SPOT = new THREE.Vector3(1.25, 1.52, -4.3);
  const SPIN_DEG_PER_SEC = 12;                        // a full turn every 30 s
  const RESUME_AFTER_MS = 3500;                       // idle time before it starts turning again
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let yaw = -60, pitch = 6;                           // degrees; yaw 0 = toward the window, 90 = toward the bed
  let started = false, visible = false, stopped = false;

  // Load only when the card is close to the screen.
  new IntersectionObserver((entries) => {
    visible = entries[0].isIntersecting;
    if (visible && !started) { started = true; start().catch(fail); }
  }, { rootMargin: '300px' }).observe(frame);

  function fail(err) {
    console.warn('Bilbao Room preview unavailable:', err);
    canvas.remove();                                   // the still image stays as the cover
    if (hint) hint.remove();
  }

  async function start() {
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power' });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x2b2520);
    const camera = new THREE.PerspectiveCamera(62, 16 / 9, 0.05, 60);
    camera.position.copy(SPOT);

    const data = await (await fetch(base + 'room.json')).json();
    buildRoom(scene, data, renderer);
    addLights(scene, data);

    // ---- Size ----
    function resize() {
      const w = frame.clientWidth, h = frame.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    new ResizeObserver(resize).observe(frame);
    resize();

    // ---- Looking around ----
    let dragging = false, lastX = 0, lastY = 0, lastTouch = -Infinity, spin = reducedMotion ? 0 : 1;
    canvas.addEventListener('pointerdown', (e) => {
      dragging = true; lastX = e.clientX; lastY = e.clientY;
      canvas.setPointerCapture(e.pointerId);
      touched();
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      yaw   -= (e.clientX - lastX) * 0.25;           // drag the room: move right, view turns left
      pitch -= (e.clientY - lastY) * 0.2;
      lastX = e.clientX; lastY = e.clientY;
      touched();
    });
    const release = () => { dragging = false; lastTouch = performance.now(); };
    canvas.addEventListener('pointerup', release);
    canvas.addEventListener('pointercancel', release);   // e.g. the phone decided it was a page scroll
    canvas.addEventListener('keydown', (e) => {         // arrow keys work too
      const k = { ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, -6], ArrowDown: [0, 6] }[e.key];
      if (!k) return;
      e.preventDefault(); yaw += k[0]; pitch += k[1]; touched(); lastTouch = performance.now();
    });
    function touched() {
      spin = 0; lastTouch = performance.now();
      if (hint) hint.classList.add('gone');
    }

    // ---- Draw loop ----
    const dir = new THREE.Vector3();
    let prev = performance.now(), shown = false;
    renderer.setAnimationLoop((now) => {
      if (stopped) return;
      if (frame.querySelector('iframe')) {             // the full game was opened: free the GPU
        stopped = true; renderer.setAnimationLoop(null); renderer.dispose(); return;
      }
      const dt = Math.min((now - prev) / 1000, 0.1); prev = now;
      if (!visible || document.hidden) return;

      // Ease back into turning after a pause.
      if (!dragging && !reducedMotion && now - lastTouch > RESUME_AFTER_MS) spin = Math.min(1, spin + dt / 1.5);
      yaw += SPIN_DEG_PER_SEC * spin * dt;
      pitch = Math.max(-35, Math.min(45, pitch));

      const y = THREE.MathUtils.degToRad(yaw), p = THREE.MathUtils.degToRad(pitch);
      dir.set(Math.sin(y) * Math.cos(p), -Math.sin(p), -Math.cos(y) * Math.cos(p));
      camera.lookAt(SPOT.x + dir.x, SPOT.y + dir.y, SPOT.z + dir.z);
      renderer.render(scene, camera);

      if (!shown) {
        shown = true; frame.classList.add('preview-ready');
        renderer.shadowMap.autoUpdate = false;           // nothing in the room moves: the shadows drawn on the first frame are reused
      }
    });
  }

  function buildRoom(scene, data, renderer) {
    const loader = new THREE.TextureLoader();
    const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const texture = (name, m) => {
      const t = loader.load(base + 'tex/' + encodeURIComponent(name));
      t.colorSpace = THREE.SRGBColorSpace;
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      if (m.repeat) t.repeat.set(m.repeat[0], m.repeat[1]);
      if (m.offset) t.offset.set(m.offset[0], m.offset[1]);
      t.anisotropy = maxAniso;
      return t;
    };

    for (const m of data.materials) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(m.position, 3));
      g.setAttribute('normal',   new THREE.Float32BufferAttribute(m.normal, 3));
      g.setAttribute('uv',       new THREE.Float32BufferAttribute(m.uv, 2));
      g.setIndex(m.index);

      const transparent = m.opacity < 0.999;
      let mat;
      if (m.emissive && m.emissiveMap) {
        // A glowing picture (the view outside the window): show the photo as it is, unaffected by lights.
        mat = new THREE.MeshBasicMaterial({ map: texture(m.emissiveMap, m) });
      } else {
        mat = new THREE.MeshStandardMaterial({
          roughness: m.roughness,
          // Without the game's reflections, very metallic surfaces (mirror, steel) render nearly black on
          // the web, so keep them mostly non-metallic: they read as light grey / brushed metal instead.
          metalness: Math.min(m.metalness, 0.35),
          transparent, opacity: m.opacity, depthWrite: !transparent,
        });
        mat.color.setRGB(m.color[0], m.color[1], m.color[2], THREE.SRGBColorSpace);
        if (m.map) mat.map = texture(m.map, m);
        if (m.emissive) mat.emissive.setRGB(m.emissive[0], m.emissive[1], m.emissive[2]);
      }

      const mesh = new THREE.Mesh(g, mat);
      // Glowing things (the view outside, light strips) and glass shouldn't block light.
      mesh.castShadow = !m.emissive && !transparent;
      mesh.receiveShadow = !m.emissive;
      scene.add(mesh);
    }
  }

  function addLights(scene, data) {
    // Soft fill so corners aren't black (the game has baked bounce light; the preview fakes it).
    scene.add(new THREE.HemisphereLight(0xfff4e6, 0x5a4636, 1.1));
    const a = data.ambient || [0, 0, 0];
    if (a[0] + a[1] + a[2] > 0.01) scene.add(new THREE.AmbientLight(new THREE.Color().setRGB(a[0], a[1], a[2], THREE.SRGBColorSpace), 0.6));

    const roomCentre = new THREE.Vector3(1.35, 1.0, -2.75);
    for (const l of data.lights) {
      const color = new THREE.Color().setRGB(l.color[0], l.color[1], l.color[2], THREE.SRGBColorSpace);
      const pos = new THREE.Vector3(...l.position), dir = new THREE.Vector3(...l.direction).normalize();
      if (l.type === 'directional') {
        // The sun: placed outside so it shines in through the window, with shadows.
        const sun = new THREE.DirectionalLight(color, l.intensity * 2.6);
        sun.position.copy(roomCentre).addScaledVector(dir, -12);
        sun.target.position.copy(roomCentre);
        sun.castShadow = true;
        sun.shadow.mapSize.set(1024, 1024);
        Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 30 });
        sun.shadow.camera.updateProjectionMatrix();
        sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
        scene.add(sun, sun.target);
      } else if (l.type === 'spot') {
        const s = new THREE.SpotLight(color, l.intensity * 4, l.range * 1.5,
                                      THREE.MathUtils.degToRad(l.angle / 2), 0.5, 1.5);
        s.position.copy(pos); s.target.position.copy(pos).add(dir);
        scene.add(s, s.target);
      } else if (l.type === 'point') {
        const pl = new THREE.PointLight(color, l.intensity * 3, l.range * 1.5, 1.5);
        pl.position.copy(pos);
        scene.add(pl);
      }
    }
  }
}
