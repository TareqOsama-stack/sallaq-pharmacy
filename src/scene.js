/* المشهد ثلاثي الأبعاد في الواجهة: كبسولة كبيرة، نصفها ملوّن ونصفها زجاجي فيه حبيبات.
   مع التمرير ينفصل النصفان بهدوء وتنساب الحبيبات خارج الكبسولة.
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
  const ACCENT = cssColor('--c-accent', '#F67624');
  const PRIMARY = cssColor('--c-primary', '#0C406A');
  const WHITE = new THREE.Color('#ffffff');

  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.6;

  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  camera.position.set(0, 0, 14);

  /* ---------- الكبسولة ---------- */
  const R = 1.05, L = 1.25; // نصف القطر، وطول الجزء الأسطواني لكل نصف
  const profile = [];
  for (let i = 0; i <= 24; i++) {
    const a = -Math.PI / 2 + (i / 24) * (Math.PI / 2);
    profile.push(new THREE.Vector2(Math.max(0.0001, R * Math.cos(a)), -L + R * Math.sin(a)));
  }
  profile.push(new THREE.Vector2(R, 0));
  const halfGeo = new THREE.LatheGeometry(profile, 96);

  const solidMat = new THREE.MeshPhysicalMaterial({ color: ACCENT, roughness: 0.32, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.12, side: THREE.DoubleSide });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: WHITE, roughness: 0.06, metalness: 0, transmission: 1, thickness: 0.6, ior: 1.45,
    attenuationColor: PRIMARY.clone().lerp(WHITE, 0.7), attenuationDistance: 4,
    clearcoat: 1, clearcoatRoughness: 0.05, side: THREE.DoubleSide, transparent: true
  });

  const capsule = new THREE.Group();
  const halfA = new THREE.Group(), halfB = new THREE.Group();
  halfA.add(new THREE.Mesh(halfGeo, solidMat));
  const cap = new THREE.Mesh(new THREE.CircleGeometry(R * 0.985, 96), new THREE.MeshStandardMaterial({ color: ACCENT.clone().multiplyScalar(0.55), roughness: 0.8 }));
  cap.rotation.x = -Math.PI / 2;
  halfA.add(cap);
  const glass = new THREE.Mesh(halfGeo, glassMat);
  glass.rotation.x = Math.PI; // النصف العلوي
  halfB.add(glass);
  capsule.add(halfA, halfB);

  /* ---------- الحبيبات داخل النصف الزجاجي ---------- */
  const GN = innerWidth < 700 ? 70 : 120;
  const granuleGeo = new THREE.IcosahedronGeometry(0.075, 2);
  const granuleMat = new THREE.MeshPhysicalMaterial({ color: WHITE, roughness: 0.45, clearcoat: 0.4 });
  const granules = new THREE.InstancedMesh(granuleGeo, granuleMat, GN);
  const gData = [];
  for (let i = 0; i < GN; i++) {
    const ang = Math.random() * Math.PI * 2, rr = Math.sqrt(Math.random()) * R * 0.72;
    const y = 0.15 + Math.random() * (L + R * 0.45);
    const dir = new THREE.Vector3(Math.cos(ang), 0.6 + Math.random() * 0.8, Math.sin(ang)).normalize();
    gData.push({ base: new THREE.Vector3(Math.cos(ang) * rr, y, Math.sin(ang) * rr), dir, dist: 2 + Math.random() * 4.5, s: 0.6 + Math.random() * 0.8, ph: Math.random() * 6.28 });
    granules.setColorAt(i, i % 5 === 0 ? ACCENT : WHITE);
  }
  capsule.add(granules);

  const signature = new THREE.Group();
  signature.add(capsule);
  scene.add(signature);

  /* ---------- غبار ضوئي ---------- */
  const dustN = 200, dustPos = new Float32Array(dustN * 3);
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
  scene.add(new THREE.AmbientLight(0xffffff, 0.4));
  const key = new THREE.DirectionalLight(0xffffff, 2);
  key.position.set(4, 6, 8);
  scene.add(key);
  const rim = new THREE.DirectionalLight(PRIMARY.clone().lerp(WHITE, 0.55), 1.6);
  rim.position.set(-6, -2, -4);
  scene.add(rim);
  const warm = new THREE.PointLight(ACCENT, 18, 14, 1.8);
  warm.position.set(-2.5, -2, 3);
  scene.add(warm);

  /* ---------- القياس والتموضع ---------- */
  let mobile = false;
  function resize() {
    const w = hero.clientWidth, h = hero.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    mobile = w < 700;
    // على الكمبيوتر: الكبسولة على اليسار (النص على اليمين). على الجوال: في الأعلى.
    const visW = 2 * Math.tan((camera.fov * Math.PI) / 360) * camera.position.z * camera.aspect;
    signature.userData.baseX = mobile ? 0 : -visW * 0.25;
    signature.userData.baseY = mobile ? 2.5 : 0;
    signature.userData.baseS = mobile ? 0.75 : 1.15;
  }
  resize();
  addEventListener('resize', resize);

  /* ---------- الحلقة ---------- */
  const clock = new THREE.Clock();
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3();
  let rotX = 0, rotY = 0, intro = reduced ? 1 : 0, startAt = -1;
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => 1 - Math.pow(1 - t, 4);

  function frame() {
    const t = clock.getElapsedTime();
    const p = shared.hero; // 0 → 1 مع التمرير عبر الواجهة

    // دخول الكبسولة بعد رسم الشعار
    if (!reduced) {
      if (shared.ready && startAt < 0) startAt = t;
      intro = startAt < 0 ? 0 : ease(Math.min(1, (t - startAt) / 1.8));
    }

    rotY = lerp(rotY, shared.mouse.x * 0.3 + p * 0.8, 0.035);
    rotX = lerp(rotX, -shared.mouse.y * 0.2, 0.035);
    signature.rotation.set(rotX, rotY, 0);
    signature.scale.setScalar(signature.userData.baseS * (0.6 + 0.4 * intro) * (1 - p * 0.2));
    signature.position.set(
      signature.userData.baseX + p * (mobile ? 0 : 1.2),
      signature.userData.baseY + Math.sin(t * 0.8) * 0.1 + p * 1.8 - (1 - intro) * 1.5,
      -p * 2
    );

    // ميلان الكبسولة ودورانها البطيء حول محورها
    capsule.rotation.set(0.25, reduced ? 0.6 : t * 0.18, -0.62 + p * 0.5 + (1 - intro) * 0.6);

    // ينفصل النصفان مع التمرير
    const open = p * 1.1;
    halfA.position.y = -open * 0.5;
    halfB.position.y = open * 0.5;

    // الحبيبات: داخل الزجاج، ثم تنساب خارجه مع التمرير
    for (let i = 0; i < GN; i++) {
      const g = gData[i];
      v.copy(g.base).addScaledVector(g.dir, g.dist * p * p);
      v.y += halfB.position.y + (reduced ? 0 : Math.sin(t * 0.9 + g.ph) * 0.03);
      q.setFromAxisAngle(g.dir, t * 0.3 + g.ph);
      sc.setScalar(g.s * intro);
      m.compose(v, q, sc);
      granules.setMatrixAt(i, m);
    }
    granules.instanceMatrix.needsUpdate = true;

    dust.rotation.y = t * 0.01 + shared.mouse.x * 0.05;
    dust.position.y = p * 3;

    camera.position.x = lerp(camera.position.x, shared.mouse.x * 0.5, 0.04);
    camera.position.y = lerp(camera.position.y, shared.mouse.y * 0.35, 0.04);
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
    renderer.setAnimationLoop(() => { if (visible && !document.hidden) frame(); });
  }
}
