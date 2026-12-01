// Sky dome, sun and moon, stars, fog and the light rig. Keyframes for the hour of the day are
// blended and then shifted by season and weather.
import * as THREE from 'three';

const K = [
  { h: 0, top: '#08111f', hor: '#17253d', sun: '#7c95c8', si: 0.18, hs: '#24344f', hg: '#0f141c', hi: 0.35, glow: 1, stars: 1 },
  { h: 4.6, top: '#0b1830', hor: '#2a3550', sun: '#8096c4', si: 0.15, hs: '#2a3958', hg: '#10151d', hi: 0.38, glow: 1, stars: 0.9 },
  { h: 5.8, top: '#4f6f9e', hor: '#f0a77e', sun: '#ffb38a', si: 1.3, hs: '#9fabc6', hg: '#4f4033', hi: 0.55, glow: 0.4, stars: 0.1 },
  { h: 7.5, top: '#6d9bd0', hor: '#f7d5ad', sun: '#ffdcb0', si: 2.6, hs: '#c2d4e4', hg: '#8a7558', hi: 0.82, glow: 0, stars: 0 },
  { h: 12, top: '#5a93d2', hor: '#cde2ec', sun: '#fff3df', si: 3.1, hs: '#cadced', hg: '#8f785c', hi: 0.86, glow: 0, stars: 0 },
  { h: 16.5, top: '#6597cf', hor: '#ead9b8', sun: '#ffe0b0', si: 3.0, hs: '#c8d5e4', hg: '#8c7459', hi: 0.82, glow: 0, stars: 0 },
  { h: 18.4, top: '#6f86b8', hor: '#f6b877', sun: '#ffaa5e', si: 2.5, hs: '#c2b6c0', hg: '#7f5e46', hi: 0.76, glow: 0.3, stars: 0 },
  { h: 19.6, top: '#33406e', hor: '#e07b5c', sun: '#ff8c5e', si: 0.7, hs: '#7d7a98', hg: '#4b3a33', hi: 0.6, glow: 0.8, stars: 0.2 },
  { h: 20.8, top: '#121d36', hor: '#3a3a5c', sun: '#8a98c8', si: 0.2, hs: '#2d3a58', hg: '#12161e', hi: 0.4, glow: 1, stars: 0.8 },
  { h: 24, top: '#08111f', hor: '#17253d', sun: '#7c95c8', si: 0.18, hs: '#24344f', hg: '#0f141c', hi: 0.35, glow: 1, stars: 1 }
];
const c1 = new THREE.Color(), c2 = new THREE.Color();
function lerpHex(a, b, t, out = new THREE.Color()) { return out.copy(c1.set(a)).lerp(c2.set(b), t); }

export function lightAt(hour, season = 1, weather = 'clear') {
  hour = ((hour % 24) + 24) % 24;
  let i = 0; while (i < K.length - 2 && K[i + 1].h <= hour) i++;
  const a = K[i], b = K[i + 1], t = (hour - a.h) / (b.h - a.h || 1);
  const L = {
    top: lerpHex(a.top, b.top, t), hor: lerpHex(a.hor, b.hor, t), sun: lerpHex(a.sun, b.sun, t),
    hs: lerpHex(a.hs, b.hs, t), hg: lerpHex(a.hg, b.hg, t),
    si: a.si + (b.si - a.si) * t, hi: a.hi + (b.hi - a.hi) * t, glow: a.glow + (b.glow - a.glow) * t, stars: a.stars + (b.stars - a.stars) * t
  };
  // The sun travels from east to west; low in winter, high in summer.
  const day = (hour - 6) / 13.5, elev = [0.95, 1.15, 0.85, 0.62][season];
  const ang = Math.PI * day;
  L.sunDir = new THREE.Vector3(Math.cos(ang) * 0.9, Math.sin(ang) * elev, -0.35 + Math.sin(ang) * 0.1).normalize();
  if (L.sunDir.y < 0.05) L.sunDir.set(-0.3, 0.75, 0.45).normalize(); // moonlight from high in the south
  const grey = new THREE.Color('#9aa3ab');
  const overcast = weather === 'rain' ? 0.55 : weather === 'snow' ? 0.45 : season === 3 ? 0.18 : 0;
  if (overcast) {
    for (const k of ['top', 'hor', 'hs']) L[k].lerp(grey.clone().multiplyScalar(L.si > 0.5 ? 1 : 0.35), overcast);
    L.si *= 1 - overcast * 0.65; L.hi *= 1 + overcast * 0.1; L.stars *= 1 - overcast;
  }
  if (season === 2) { L.hor.lerp(c1.set('#f2c79a'), 0.12); L.sun.lerp(c1.set('#ffd29a'), 0.15); }
  L.fog = L.hor.clone().lerp(L.top, 0.15);
  L.night = Math.min(1, Math.max(0, L.glow));
  return L;
}

export function buildSky() {
  const group = new THREE.Group();
  const uniforms = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3() }, sunColor: { value: new THREE.Color() }, glow: { value: 0 } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(4200, 32, 16), new THREE.ShaderMaterial({
    uniforms, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `uniform vec3 top, hor, sunColor, sunDir; uniform float glow; varying vec3 vDir;
      void main(){ float h = clamp(vDir.y, -0.2, 1.0); vec3 col = mix(hor, top, pow(max(h,0.0), 0.55));
        if (h < 0.0) col = hor * (1.0 + h);
        float s = max(dot(normalize(vDir), normalize(sunDir)), 0.0);
        col += sunColor * (pow(s, 600.0) * 4.0 + pow(s, 12.0) * 0.25 * (1.0 - glow * 0.6));
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }));
  dome.renderOrder = -10;
  dome.frustumCulled = false;
  group.add(dome);
  // Stars fade in after sunset.
  const n = 900, pts = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const u = Math.random() * Math.PI * 2, v = Math.acos(1 - Math.random() * 0.95);
    pts.set([Math.sin(v) * Math.cos(u) * 3900, Math.cos(v) * 3900, Math.sin(v) * Math.sin(u) * 3900], i * 3);
  }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pts, 3));
  const stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: '#fffbe8', size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false }));
  stars.frustumCulled = false;
  group.add(stars);
  const moon = new THREE.Mesh(new THREE.CircleGeometry(60, 24), new THREE.MeshBasicMaterial({ color: '#fdf6dc', fog: false, transparent: true }));
  group.add(moon);
  group.userData = { uniforms, stars, moon };
  return group;
}

export class LightRig {
  constructor(scene, engine) {
    this.hemi = new THREE.HemisphereLight('#d6e6f2', '#857158', 1);
    this.sun = new THREE.DirectionalLight('#fff6e6', 2.5);
    this.sun.castShadow = engine.renderer.shadowMap.enabled;
    const size = engine.quality === 'high' ? 2048 : 1024;
    this.sun.shadow.mapSize.set(size, size);
    const cam = this.sun.shadow.camera;
    cam.left = -150; cam.right = 150; cam.top = 150; cam.bottom = -150; cam.near = 10; cam.far = 900;
    this.sun.shadow.bias = -0.0006;
    this.sun.shadow.normalBias = 0.6;
    scene.add(this.hemi, this.sun, this.sun.target);
    engine.sun = this.sun;
    this.sky = buildSky();
    scene.add(this.sky);
    this.scene = scene;
    this.engine = engine;
    scene.fog = new THREE.Fog('#cfe4ee', 300, 1350);
  }
  apply(L, focus) {
    const { uniforms, stars, moon } = this.sky.userData;
    uniforms.top.value.copy(L.top); uniforms.hor.value.copy(L.hor); uniforms.sunColor.value.copy(L.sun);
    uniforms.sunDir.value.copy(L.sunDir); uniforms.glow.value = L.glow;
    stars.material.opacity = L.stars;
    moon.visible = L.night > 0.3;
    moon.position.copy(L.sunDir).multiplyScalar(3600);
    moon.lookAt(0, 0, 0);
    this.hemi.color.copy(L.hs); this.hemi.groundColor.copy(L.hg); this.hemi.intensity = L.hi;
    this.sun.color.copy(L.sun); this.sun.intensity = L.si;
    this.scene.fog.color.copy(L.fog);
    // Keep the shadow frustum centred on what the player is looking at, snapped to texels.
    const size = this.sun.shadow.mapSize.x, unit = 300 / size;
    const fx = Math.round(focus.x / unit) * unit, fz = Math.round(focus.z / unit) * unit;
    this.sun.target.position.set(fx, focus.y, fz);
    this.sun.position.set(fx + L.sunDir.x * 400, focus.y + Math.max(0.15, L.sunDir.y) * 400, fz + L.sunDir.z * 400);
    this.sun.target.updateMatrixWorld();
  }
}
