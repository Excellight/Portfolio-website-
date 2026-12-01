import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const host = document.querySelector('#scene');
const loading = document.querySelector('#loading');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x030916);
scene.fog = new THREE.FogExp2(0x071326, 0.012);

const camera = new THREE.PerspectiveCamera(53, 1, 0.1, 450);
camera.position.set(0, 8.2, 25);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
host.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 5.2, -8);
controls.enableDamping = true;
controls.dampingFactor = 0.055;
controls.enablePan = false;
controls.minDistance = 13;
controls.maxDistance = 34;
controls.minPolarAngle = 0.78;
controls.maxPolarAngle = 1.48;
controls.minAzimuthAngle = -0.72;
controls.maxAzimuthAngle = 0.72;
controls.update();
const initialCamera = camera.position.clone();
const initialTarget = controls.target.clone();

const mat = (color, metalness = 0.5, roughness = 0.35, extra = {}) => new THREE.MeshStandardMaterial({ color, metalness, roughness, ...extra });
const darkMetal = mat(0x101c2b, 0.82, 0.29);
const edgeMetal = mat(0x34465a, 0.78, 0.24);
const goldMetal = mat(0x9c7445, 0.78, 0.26);
const floorMat = mat(0x17283a, 0.88, 0.2);
const cyanGlow = new THREE.MeshStandardMaterial({ color: 0x19bfff, emissive: 0x087dbb, emissiveIntensity: 2.6, metalness: 0.3, roughness: 0.2 });
const warmGlow = new THREE.MeshStandardMaterial({ color: 0xffc77c, emissive: 0x9d4e14, emissiveIntensity: 1.9, metalness: 0.35, roughness: 0.24 });

scene.add(new THREE.HemisphereLight(0x9fcaff, 0x101522, 1.45));
const key = new THREE.DirectionalLight(0xffd6a1, 2.3); key.position.set(-9, 18, 10); scene.add(key);
const blueFill = new THREE.PointLight(0x168dff, 95, 65, 2); blueFill.position.set(0, 8, 4); scene.add(blueFill);
const warmFill = new THREE.PointLight(0xffa94d, 55, 45, 2); warmFill.position.set(0, 9, -15); scene.add(warmFill);

function box(parent, name, size, position, material, bevel = false) {
  const geometry = new THREE.BoxGeometry(...size);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name; mesh.position.set(...position); mesh.castShadow = false; mesh.receiveShadow = true;
  parent.add(mesh); return mesh;
}
function tube(parent, points, radius, material, segments = 64) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, segments, radius, 8, false), material);
  parent.add(mesh); return mesh;
}

// Main arrival-hall shell and layered polished floor.
box(scene, 'Foundation', [42, 1.1, 48], [0, -0.75, -5], darkMetal);
box(scene, 'Reflective floor', [39.5, 0.16, 45], [0, -0.12, -5], floorMat);
for (let x of [-18, -12, -6, 0, 6, 12, 18]) {
  box(scene, 'Floor inlay', [0.035, 0.018, 40], [x, -0.025, -5], x === 0 ? warmGlow : edgeMetal);
}
for (let z of [14, 8, 2, -4, -10, -16, -22]) {
  box(scene, 'Floor cross inlay', [38, 0.02, 0.035], [0, -0.018, z], edgeMetal);
}
// Concentric arrival insignia on the floor.
for (const r of [3.2, 4.1, 5.0]) {
  const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.035, 8, 120), r === 4.1 ? warmGlow : cyanGlow);
  ring.rotation.x = -Math.PI / 2; ring.position.set(0, -0.005, 4); scene.add(ring);
}

// Side walls and architectural ribs.
box(scene, 'Left side wall', [1.2, 12, 42], [-20, 5.2, -5], darkMetal);
box(scene, 'Right side wall', [1.2, 12, 42], [20, 5.2, -5], darkMetal);
for (const side of [-1, 1]) {
  for (let z = 13; z >= -22; z -= 7) {
    box(scene, 'Wall pilaster', [1.0, 11.2, 1.25], [side * 19.1, 5.2, z], edgeMetal);
    box(scene, 'Pilaster cyan seam', [0.08, 8.5, 0.08], [side * 18.55, 5.2, z], cyanGlow);
    box(scene, 'Pilaster gold cap', [1.2, 0.12, 1.5], [side * 19.1, 10.8, z], warmGlow);
  }
}
// Overhead structure: deep ceiling panels and repeated cross ribs.
box(scene, 'Ceiling core', [40, 1.2, 43], [0, 13, -5], darkMetal);
for (let z = 15; z >= -24; z -= 5.5) {
  const rib = new THREE.Mesh(new THREE.TorusGeometry(19.1, 0.34, 10, 96, Math.PI), edgeMetal);
  rib.rotation.z = Math.PI; rib.position.set(0, 11.9, z); scene.add(rib);
  box(scene, 'Ceiling light strip', [35, 0.08, 0.13], [0, 12.35, z - 0.55], warmGlow);
}
for (const side of [-1, 1]) {
  box(scene, 'Ceiling side light', [0.16, 0.12, 38], [side * 15.5, 12.28, -5], cyanGlow);
}

// Panoramic space window: generated starfield, nebula and planets (no external image dependency).
function makeSpaceTexture() {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 768;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 768);
  g.addColorStop(0, '#020611'); g.addColorStop(.5, '#091b3b'); g.addColorStop(1, '#07101f');
  ctx.fillStyle = g; ctx.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i < 16; i++) {
    const x = 400 + Math.random() * 1500, y = 100 + Math.random() * 520;
    const r = 60 + Math.random() * 190;
    const ng = ctx.createRadialGradient(x, y, 0, x, y, r);
    ng.addColorStop(0, `rgba(${i % 2 ? '90,75,190' : '25,120,190'},0.16)`); ng.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = ng; ctx.fillRect(x-r, y-r, r*2, r*2);
  }
  for (let i = 0; i < 1700; i++) {
    const x = Math.random() * c.width, y = Math.random() * c.height;
    const r = Math.random() * 1.6 + .25;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(210,230,255,${.2 + Math.random() * .8})`; ctx.fill();
  }
  // Distant blue planet on the left.
  const px = 250, py = 360, pr = 245;
  const pg = ctx.createRadialGradient(px-90, py-100, 10, px, py, pr);
  pg.addColorStop(0, '#b8d9ef'); pg.addColorStop(.35, '#3978a8'); pg.addColorStop(.72, '#12304f'); pg.addColorStop(1, '#020713');
  ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI*2); ctx.fillStyle = pg; ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI*2); ctx.clip();
  for (let i=0;i<30;i++) { ctx.strokeStyle = `rgba(190,220,255,${Math.random()*.12})`; ctx.lineWidth=2+Math.random()*8; ctx.beginPath(); ctx.moveTo(px-pr, py-pr+i*18); ctx.bezierCurveTo(px-80,py-150+i*10,px+100,py+100-i*8,px+pr,py-pr+i*18); ctx.stroke(); }
  ctx.restore();
  // Distant violet spiral galaxy on the right.
  ctx.save(); ctx.translate(1540, 340); ctx.rotate(-.3);
  for (let i=0;i<9;i++) {
    ctx.beginPath(); ctx.ellipse(0,0, 280-i*19, 105-i*7, i*.09, 0, Math.PI*2);
    ctx.strokeStyle = `rgba(${i%2?130:65},${i%2?105:150},255,${.08+i*.012})`; ctx.lineWidth=16-i; ctx.shadowBlur=30; ctx.shadowColor='#9b6cff'; ctx.stroke();
  }
  const core=ctx.createRadialGradient(0,0,2,0,0,85); core.addColorStop(0,'#fff5df'); core.addColorStop(.18,'#c8b5ff'); core.addColorStop(1,'rgba(112,78,210,0)');
  ctx.fillStyle=core; ctx.beginPath(); ctx.arc(0,0,100,0,Math.PI*2); ctx.fill(); ctx.restore();
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; return tex;
}
const spaceTexture = makeSpaceTexture();
const windowMesh = new THREE.Mesh(new THREE.PlaneGeometry(39, 13.2), new THREE.MeshBasicMaterial({ map: spaceTexture }));
windowMesh.position.set(0, 8.0, -26.8); scene.add(windowMesh);
// Window frame and vertical mullions.
box(scene, 'Window lower frame', [40, .45, .7], [0, 1.35, -26.3], edgeMetal);
box(scene, 'Window upper frame', [40, .55, .8], [0, 14.45, -26.3], edgeMetal);
for (let x of [-19.5, -13, -6.5, 0, 6.5, 13, 19.5]) box(scene, 'Window mullion', [.22, 13.2, .5], [x, 8, -26.25], edgeMetal);

// Two portal plinths and large luminous portal rings. Their travel effects are a later milestone.
function makePortal(x, label, hue = 'blue') {
  const group = new THREE.Group(); group.position.set(x, 0, -7.5); scene.add(group);
  const glow = hue === 'violet' ? new THREE.MeshStandardMaterial({ color: 0x9e80ff, emissive: 0x673cff, emissiveIntensity: 2.3, metalness: .3, roughness: .2 }) : cyanGlow;
  const base = new THREE.Mesh(new THREE.CylinderGeometry(4.3, 4.55, .48, 64), darkMetal); base.position.y = .15; group.add(base);
  const baseRing = new THREE.Mesh(new THREE.TorusGeometry(4.05, .075, 10, 100), glow); baseRing.rotation.x = Math.PI/2; baseRing.position.y = .42; group.add(baseRing);
  const outer = new THREE.Mesh(new THREE.TorusGeometry(3.0, .22, 16, 100), edgeMetal); outer.position.y = 4.45; group.add(outer);
  const inner = new THREE.Mesh(new THREE.TorusGeometry(2.75, .105, 12, 100), glow); inner.position.y = 4.45; group.add(inner);
  const fieldMat = new THREE.MeshBasicMaterial({ color: hue === 'violet' ? 0x39207a : 0x075b9c, transparent: true, opacity: .32, side: THREE.DoubleSide, depthWrite: false });
  const field = new THREE.Mesh(new THREE.CircleGeometry(2.67, 64), fieldMat); field.position.set(0,4.45,.02); group.add(field);
  const arc = new THREE.Mesh(new THREE.TorusGeometry(3.25, .045, 8, 100), warmGlow); arc.position.y=4.45; group.add(arc);
  for (let y of [1.1, 1.5, 1.9]) box(group, 'Portal pedestal light', [4.8,.045,.12], [0,y,0], glow);
  const light = new THREE.PointLight(hue === 'violet' ? 0x8765ff : 0x20aaff, 28, 16, 2); light.position.set(0,4.4,1); group.add(light);
  return group;
}
makePortal(-12.4, 'QUICK ACCESS', 'blue');
makePortal(12.4, 'EXPLORE THE UNIVERSE', 'violet');

// Central physical doorway and the visible beginning of the corridor beyond it.
const doorZ = -12.5;
box(scene, 'Central doorway left pier', [1.25, 9.4, 1.5], [-4.0, 4.65, doorZ], edgeMetal);
box(scene, 'Central doorway right pier', [1.25, 9.4, 1.5], [4.0, 4.65, doorZ], edgeMetal);
box(scene, 'Central doorway lintel', [9.2, 1.1, 1.5], [0, 9.25, doorZ], edgeMetal);
tube(scene, [[-3.35,8.9,doorZ-.82],[-2.5,9.85,doorZ-.82],[0,10.15,doorZ-.82],[2.5,9.85,doorZ-.82],[3.35,8.9,doorZ-.82]], .11, warmGlow, 48);
for (const side of [-1,1]) box(scene, 'Doorway blue edge', [.1,7.4,.12], [side*3.32,4.7,doorZ-.82], cyanGlow);
// Corridor depth beyond the doorway.
box(scene, 'Corridor floor', [7.2,.12,22], [0,-.02,-23], floorMat);
for (const side of [-1,1]) {
  box(scene, 'Corridor wall', [.35,7.5,22], [side*3.65,3.7,-23], darkMetal);
  box(scene, 'Corridor light', [.08,5.7,.1], [side*3.43,3.8,-23], cyanGlow);
}
for (let z=-15;z>=-32;z-=4.5) {
  box(scene, 'Corridor ceiling rib', [7.4,.32,.42], [0,7.2,z], edgeMetal);
  box(scene, 'Corridor ceiling light', [4.2,.07,.08], [0,7.0,z-.2], warmGlow);
}
const farGlow = new THREE.PointLight(0x168dff, 34, 30, 2); farGlow.position.set(0,4,-31); scene.add(farGlow);

// Decorative side display pylons (the content panels are deliberately placeholders at this stage).
for (const side of [-1,1]) {
  const x=side*18.2;
  box(scene, 'Side information plinth', [1.5,4.2,5.8], [x,2.1,-1], darkMetal);
  box(scene, 'Side information light', [.08,3.6,4.9], [x-side*.78,2.2,-1], cyanGlow);
}

// Gentle ambient particles in the hall.
const particleCount = 280;
const positions = new Float32Array(particleCount*3);
for (let i=0;i<particleCount;i++) { positions[i*3]=(Math.random()-.5)*38; positions[i*3+1]=1+Math.random()*10; positions[i*3+2]=-25+Math.random()*39; }
const particleGeo = new THREE.BufferGeometry(); particleGeo.setAttribute('position',new THREE.BufferAttribute(positions,3));
const particles = new THREE.Points(particleGeo,new THREE.PointsMaterial({ color:0x9ddcff,size:.055,transparent:true,opacity:.55,sizeAttenuation:true })); scene.add(particles);

function resize() {
  const w = host.clientWidth, h = host.clientHeight;
  if (!w || !h) return;
  camera.aspect = w/h; camera.updateProjectionMatrix(); renderer.setSize(w,h,false);
}
window.addEventListener('resize', resize); resize();
document.querySelector('#reset-view').addEventListener('click', () => {
  camera.position.copy(initialCamera); controls.target.copy(initialTarget); controls.update();
});

const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const t = clock.getElapsedTime();
  particles.rotation.y = Math.sin(t*.08)*.025;
  blueFill.intensity = 88 + Math.sin(t*1.1)*5;
  controls.update(); renderer.render(scene,camera);
}
renderer.render(scene,camera);
loading.classList.add('hidden');
setTimeout(()=>loading.remove(),800);
animate();
