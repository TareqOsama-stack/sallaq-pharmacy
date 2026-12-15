/* المشهد ثلاثي الأبعاد في الواجهة: صليب صيدلية مضيء تدور حوله كبسولات.
   المصدر هنا، والنسخة المجمّعة في assets/js/scene.js (npm run build). */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const canvas = document.querySelector('.hero__gl');
const hero = document.querySelector('.hero');
const shared = window.__sallaq || { hero: 0, mouse: { x: 0, y: 0 }, ready: true };
const reduced = document.documentElement.classList.contains('reduced');

function cssColor(name, fallback) {
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  try { return new THREE.Color(v || fallback); } catch { return new THREE.Color(fallback); }
}

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
} catch (e) {
  document.documentElement.classList.add('no-webgl');
}

if (renderer) {
  const ACCENT = cssColor('--c-accent', '#F96B16');
  const PRIMARY = cssColor('--c-primary', '#013661');
  const WHITE = new THREE.Color('#ffffff');

  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.45;

  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  camera.position.set(0, 0, 14);

  const world = new THREE.Group();
  scene.add(world);

  /* ---------- الصليب ---------- */
  const s = 1, w = 0.42, r = 0.12; // نصف العرض والطول ونصف قطر الحواف
  const shape = new THREE.Shape();
  const pts = [[w, s], [w, w], [s, w], [s, -w], [w, -w], [w, -s], [-w, -s], [-w, -w], [-s, -w], [-s, w], [-w, w], [-w, s]];
  pts.forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
  shape.closePath();
  const crossGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.42, bevelEnabled: true, bevelThickness: r, bevelSize: r, bevelSegments: 6, curveSegments: 8 });
  crossGeo.center();

  const crossMat = new THREE.MeshPhysicalMaterial({
    color: ACCENT, emissive: ACCENT, emissiveIntensity: 0, roughness: 0.35, metalness: 0.05,
    clearcoat: 0.6, clearcoatRoughness: 0.25
  });
  const cross = new THREE.Mesh(crossGeo, crossMat);
  cross.scale.setScalar(1.55);

  // غلاف زجاجي خلف الصليب (كاللافتة)
  const housing = new THREE.Mesh(
    new THREE.ExtrudeGeometry(shape, { depth: 0.2, bevelEnabled: true, bevelThickness: 0.2, bevelSize: 0.28, bevelSegments: 6 }).center(),
    new THREE.MeshPhysicalMaterial({ color: PRIMARY, roughness: 0.15, metalness: 0.4, transmission: 0.2, thickness: 1, clearcoat: 1 })
  );
  housing.scale.setScalar(1.55);
  housing.position.z = -0.45;

  // هالة الضوء
  const haloTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d');
    const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    grd.addColorStop(0, 'rgba(255,255,255,0.9)'); grd.addColorStop(0.25, 'rgba(255,255,255,0.35)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 256, 256);
    return new THREE.CanvasTexture(c);
  })();
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, color: ACCENT, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  halo.scale.setScalar(11);
  halo.position.z = -1;

  const glowLight = new THREE.PointLight(ACCENT, 0, 20, 1.6);
  glowLight.position.set(0, 0, 2);

  const sign = new THREE.Group();
  sign.add(halo, housing, cross, glowLight);
  world.add(sign);

  /* ---------- الكبسولات ---------- */
  const capGeo = new THREE.CapsuleGeometry(0.16, 0.36, 8, 16);
  // نلوّن نصف الكبسولة بلون التمييز والنصف الآخر أبيض
  const pos = capGeo.attributes.position, colors = [];
  for (let i = 0; i < pos.count; i++) {
    const c = pos.getY(i) > 0 ? ACCENT : WHITE;
    colors.push(c.r, c.g, c.b);
  }
  capGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const capMat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.1 });
  const COUNT = innerWidth < 700 ? 10 : 16;
  const caps = new THREE.InstancedMesh(capGeo, capMat, COUNT);
  const capData = [];
  for (let i = 0; i < COUNT; i++) {
    const ring = i % 2;
    capData.push({
      radius: 2.5 + ring * 0.9 + Math.random() * 0.4,
      angle: (i / COUNT) * Math.PI * 2 + Math.random() * 0.4,
      speed: (0.05 + Math.random() * 0.05) * (ring ? -1 : 1),
      y: (Math.random() - 0.5) * 1.8,
      tilt: Math.random() * Math.PI,
      spin: (Math.random() - 0.5) * 0.6,
      scale: 0.75 + Math.random() * 0.4,
      bob: Math.random() * Math.PI * 2
    });
  }
  sign.add(caps);

  /* ---------- غبار ضوئي ---------- */
  const dustN = 220, dustPos = new Float32Array(dustN * 3);
  for (let i = 0; i < dustN; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 30;
    dustPos[i * 3 + 1] = (Math.random() - 0.5) * 18;
    dustPos[i * 3 + 2] = (Math.random() - 0.5) * 12 - 3;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: WHITE, size: 0.03, transparent: true, opacity: 0.28, depthWrite: false }));
  scene.add(dust);

  /* ---------- الإضاءة ---------- */
  scene.add(new THREE.AmbientLight(0xffffff, 0.35));
  const key = new THREE.DirectionalLight(0xffffff, 1.6);
  key.position.set(4, 6, 8);
  scene.add(key);
  const rim = new THREE.DirectionalLight(PRIMARY.clone().lerp(WHITE, 0.5), 1.2);
  rim.position.set(-6, -2, -4);
  scene.add(rim);

  /* ---------- القياس والتموضع ---------- */
  let mobile = false;
  function resize() {
    const wdt = hero.clientWidth, hgt = hero.clientHeight;
    renderer.setSize(wdt, hgt, false);
    camera.aspect = wdt / hgt;
    camera.updateProjectionMatrix();
    mobile = wdt < 700;
    // على الكمبيوتر: الصليب على اليسار (النص على اليمين). على الجوال: في الأعلى.
    const visW = 2 * Math.tan((camera.fov * Math.PI) / 360) * camera.position.z * camera.aspect;
    sign.userData.baseX = mobile ? 0 : -visW * 0.27;
    sign.userData.baseY = mobile ? 2.4 : 0;
    sign.userData.baseS = mobile ? 0.72 : 1;
  }
  resize();
  addEventListener('resize', resize);

  /* ---------- الحلقة ---------- */
  const clock = new THREE.Clock();
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3();
  let glow = reduced ? 1 : 0, onAt = -1, rotX = 0, rotY = 0;
  const lerp = (a, b, t) => a + (b - a) * t;

  // وميض التشغيل مثل لافتة نيون (كما في المسودة)
  const flicker = t => {
    const k = [[0, 0], [0.12, 0.8], [0.16, 0.1], [0.26, 1], [0.3, 0.4], [0.4, 1]];
    if (t >= 0.4) return 1;
    for (let i = 1; i < k.length; i++) if (t < k[i][0]) {
      const [t0, v0] = k[i - 1], [t1, v1] = k[i];
      return v0 + ((t - t0) / (t1 - t0)) * (v1 - v0);
    }
    return 1;
  };

  function frame() {
    const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
    const p = shared.hero; // 0 → 1 مع التمرير عبر الواجهة

    if (!reduced) {
      if (shared.ready && onAt < 0) onAt = t;
      if (onAt >= 0) glow = flicker((t - onAt) / 1.6);
    }
    crossMat.emissiveIntensity = glow * 0.55;
    halo.material.opacity = glow * 0.55;
    glowLight.intensity = glow * 25;

    // الميلان مع الماوس + الدوران مع التمرير
    rotY = lerp(rotY, shared.mouse.x * 0.3 + p * Math.PI * 0.9, 0.035);
    rotX = lerp(rotX, -shared.mouse.y * 0.2 + p * 0.4, 0.035);
    sign.rotation.set(rotX, rotY + Math.sin(t * 0.4) * 0.08, Math.sin(t * 0.3) * 0.04);
    const bs = sign.userData.baseS * (1 - p * 0.25);
    sign.scale.setScalar(bs);
    sign.position.set(sign.userData.baseX + p * (mobile ? 0 : 1.5), sign.userData.baseY + Math.sin(t * 0.8) * 0.12 + p * 2.2, -p * 3);

    // الكبسولات تدور، وتنتشر بعيدًا مع التمرير
    const spread = 1 + p * 1.1;
    for (let i = 0; i < COUNT; i++) {
      const d = capData[i];
      if (!reduced) d.angle += d.speed * dt;
      v.set(Math.cos(d.angle) * d.radius * spread, d.y * spread + Math.sin(t + d.bob) * 0.2, Math.sin(d.angle) * d.radius * 0.6);
      e.set(d.tilt + t * d.spin * (reduced ? 0 : 1), d.tilt * 0.5, d.angle);
      q.setFromEuler(e);
      sc.setScalar(d.scale);
      m.compose(v, q, sc);
      caps.setMatrixAt(i, m);
    }
    caps.instanceMatrix.needsUpdate = true;

    dust.rotation.y = t * 0.01 + shared.mouse.x * 0.05;
    dust.position.y = p * 3;

    camera.position.x = lerp(camera.position.x, shared.mouse.x * 0.6, 0.04);
    camera.position.y = lerp(camera.position.y, shared.mouse.y * 0.4, 0.04);
    camera.lookAt(0, 0, 0);

    renderer.render(scene, camera);
  }

  // نرسم فقط عندما تكون الواجهة ظاهرة لتوفير البطارية
  let visible = true;
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; }, { threshold: 0 }).observe(hero);
  if (reduced) {
    frame();
    addEventListener('resize', () => frame());
  } else {
    renderer.setAnimationLoop(() => { if (visible && !document.hidden) frame(); else clock.getDelta(); });
  }
}
